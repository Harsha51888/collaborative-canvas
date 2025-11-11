# Real-Time Drawing App

This was a class project to build a multi-user drawing app. It's built with Node.js and Socket.io on the backend, and just plain vanilla JS and HTML5 Canvas on the front (no React!).

It lets multiple people draw on the same canvas and see each other's cursors moving around.

---

## How to Run

1.  Make sure you have Node.js installed.
2.  Open your terminal in this folder.
3.  Run `npm install` to get all the dependencies (express, socket.io, etc.).
4.  Run `npm start` to boot up the server.
    * (I also added an `npm run dev` script that uses nodemon, which is way easier for development since it auto-restarts).
5.  Open **http://localhost:3000** in your browser.

---

## Testing with Multiple Users

This is the fun part:

1.  Open **http://localhost:3000** in your browser.
2.  Open an **incognito window** and open **http://localhost:3000** there too.
3.  Put them side-by-side.

You'll see the "Online Users" list update with a new colored dot, and you can draw in one window and see it pop up in the other.

---

## Notes & Design Decisions

I ran into a few tricky problems and had to make some design calls.

* **"Real-time" Sync - Batching vs. Streaming**
    * The assignment said "see drawings as they draw." My first thought was to send a socket message on *every single mouse move*. I tried it, and it was a terrible idea. It completely flooded the network with thousands of messages a second and was super laggy.
    * **My Solution:** I decided to **batch** the drawings. It works like this:
        1.  When you draw, it renders *locally* on your screen instantly (so it feels fast).
        2.  When you lift the mouse, it sends the *entire line* (as one array of points) to the server.
        3.  The server then broadcasts that line to everyone else.
    * To keep the "live" feel, I *do* stream the **cursor position** on every move, which is a tiny packet. This feels like a good compromise: you see where people are, and their lines appear instantly when they're done.

* **The Global Undo/Redo Was a Headache**
    * This was the hardest part. My first attempts to build an undo/redo were a disaster because my client-side history would get out of sync with the server's.
    * **My Solution:** I made the server the **single source of truth**. When anyone (User A) clicks "Undo", their client just sends a simple `client-request-undo` message. The server (in `drawing-state.js`) moves the last drawing from the main `historyStack` to a `redoStack`, and then *broadcasts the entire new, shorter history* to **everyone**. Every client, including User A, just gets the new list, wipes their canvas, and redraws it. It's not the most efficient for *huge* drawings, but it's 100% consistent and prevents all conflicts.

* **Bug Fix: The Race Condition**
    * I found a really weird bug: if you opened a new window *at the exact millisecond* someone else was drawing, the new window would sometimes *only* get the new line and miss the entire history.
    * **The Fix:** It was a classic race condition. The `server-new-stroke` message was arriving *before* the `server-load-history` message. I fixed this by adding a simple check in `canvas.js` (`renderFullHistory`) to make sure the history variable wasn't `null` or `undefined` before trying to loop over it (`this.strokeHistory = history || []`). This prevents the client from crashing and lets it sync up correctly on the next undo/redo.

---

## Time Spent

* **Total Time:** About **12 hours**.
* **Breakdown:**
    * **~3 hours:** Getting the server set up and drawing on a single-player canvas.
    * **~4 hours:** Figuring out the Socket.io logic, sending/receiving data, and broadcasting.
    * **~3 hours:** Debugging the global undo/redo. This took way longer than I thought it would.
    * **~2 hours:** Polishing the UI, finding and fixing the race condition, and writing these docs.