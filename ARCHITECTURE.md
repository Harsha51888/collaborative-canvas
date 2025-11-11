# Project Architecture

This file explains the technical decisions I made for the collaborative canvas.

---

## 1. Data Flow Diagram (How a Drawing Works)

Here is the life of a single drawing stroke from User A's mouse to User B's screen:

1.  **User A (Client)**: `mousedown` + `mousemove` events are captured by `CanvasManager.js`.
2.  **User A (Client)**: The `draw()` function draws the line *only* on User A's local canvas for a smooth, lag-free experience. All points are stored in the `currentStroke` array.
3.  **User A (Client)**: `mouseup` event fires.
4.  **User A (Client)**: The `stopDrawing()` function bundles the `currentStroke` array (and color, width) into a `strokeData` object.
5.  **User A (Client)**: `ConnectionManager.js` sends this object to the server using the `client-new-stroke` message.
6.  **Server**: `server.js` receives the `client-new-stroke` message.
7.  **Server**: It passes the `strokeData` to `drawing-state.js`, which pushes it onto the main `historyStack`.
8.  **Server**: `server.js` broadcasts a `server-new-stroke` message to *all other* connected clients (like User B).
9.  **User B (Client)**: `ConnectionManager.js` receives the `server-new-stroke` message.
10. **User B (Client)**: It calls `CanvasManager.js`'s `renderStroke()` function, which draws the complete line on User B's canvas.

---

## 2. WebSocket Protocol (My "API")

I designed a set of custom event names to handle all communication.

### Client to Server (C2S)
* `client-new-stroke` (data: `strokeData`): Sent on `mouseup` with the full array of points for a new line.
* `client-mouse-move` (data: `position`): Sent on *every* `mousemove` to broadcast the cursor position.
* `client-request-undo`: Sent when the user clicks "Undo". No data is needed.
* `client-request-redo`: Sent when the user clicks "Redo". No data is needed.
* `client-mouse-left`: Sent on `mouseout` so the server can tell others to hide my cursor.

### Server to Client (S2C)
* `server-load-history` (data: `historyStack`): Sent *only* to a new user when they first connect.
* `server-new-stroke` (data: `strokeData`): Broadcast to *all other* clients when someone finishes a drawing.
* `server-undo-stroke` (data: `newHistoryStack`): Broadcast to *everyone* when an undo happens.
* `server-redo-stroke` (data: `newHistoryStack`): Broadcast to *everyone* when a redo happens.
* `server-user-list` (data: `connectedUsers`): Sent to *everyone* when a user joins or leaves.
* `server-mouse-move` (data: `mouseData`): Broadcast to *all other* clients with the position and color of a user's cursor.
* `server-mouse-left` (data: `socket.id`): Broadcast to *all other* clients to tell them to remove a user's cursor.

---

## 3. Undo/Redo Strategy

This was the trickiest part. A local undo is easy, but a global one is hard.

My strategy is **Server-Authoritative**. The server is the "single source of truth."

1.  **State Stacks:** The server (`drawing-state.js`) maintains two arrays:
    * `historyStack`: The "master list" of all drawings that are currently on the canvas.
    * `redoStack`: A list of drawings that have been "undone."

2.  **The "Undo" Flow:**
    * A client (User A) clicks "Undo".
    * It sends *one* simple `client-request-undo` message to the server.
    * The server's `undoLast()` function `pop()`s the last drawing from `historyStack` and `push()`es it onto `redoStack`.
    * The server then **broadcasts** the *entire*, new, shorter `historyStack` to **everyone** (including User A) using the `server-undo-stroke` message.
    * All clients receive this new list, completely clear their canvas, and redraw the new history.

3.  **The "Redo" Flow:** This is the reverse. The server's `redoLast()` `pop()`s from `redoStack` and `push()`es it onto `historyStack`, then broadcasts the new, longer list.

This strategy prevents conflicts. It doesn't matter who clicks undo; everyone gets the same new state directly from the server.

---

## 4. Performance Decisions

* **Batching Drawings:** As mentioned in the `README`, I chose to **batch** drawing data. Instead of streaming hundreds of `mousemove` events per second for *drawings*, I only send one `client-new-stroke` message on `mouseup`. This keeps the server light and prevents network lag.
* **Streaming Cursors:** To compromise, I *do* stream the `client-mouse-move` event. This is a very small data packet (just `{x, y}`) and is cheap to broadcast, but it provides the "live" feeling that users are there.
* **Efficient Redraws:** The clients *only* redraw their entire canvas when they have to (on join, undo, or redo). For all new drawings, they just call `renderStroke()` once to draw the new line on top, which is very fast.

---

## 5. Conflict Resolution

**Simultaneous Drawing:** What if User A and User B both finish drawing at the *exact* same time?

**My Solution:** This is handled automatically by Node.js.
* Node.js is single-threaded, so it can only process one message at a time.
* Whichever `client-new-stroke` message arrives at the server's event loop *first* will be added to the `historyStack`.
* The other user's message will be processed a millisecond later and added right after.
* This means there is no "conflict" or data merging. It's "first-come, first-served." One drawing will simply appear on top of the other, which is the expected behavior.