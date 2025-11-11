// This class handles all communication with the server.
class ConnectionManager {
    constructor() {
        this.socket = io(); // Connect to the server
        this.canvas = null; // Will be linked from main.js
        this.ui = null; // Will be linked from main.js
    }

    // --- Linkage Methods (called by main.js) ---

    linkCanvas(canvasManager) {
        this.canvas = canvasManager;
    }
    
    linkUI(uiManager) {
        this.ui = uiManager;
    }

    // --- Setup ---

    // Initialize all event listeners for things *from* the server
    setupListeners() {
        this.socket.on('connect', () => {
            console.log('Connected to server! My ID is:', this.socket.id);
        });

        // --- Syncing Listeners ---
        this.socket.on('server-load-history', this.onLoadHistory.bind(this));
        this.socket.on('server-new-stroke', this.onNewStroke.bind(this));
        this.socket.on('server-undo-stroke', this.onUndo.bind(this));
        this.socket.on('server-redo-stroke', this.onRedo.bind(this));
        
        // --- UI Listeners ---
        this.socket.on('server-user-list', this.onUserUpdate.bind(this));
        this.socket.on('server-mouse-move', this.onCursorMove.bind(this));
        this.socket.on('server-mouse-left', this.onCursorRemove.bind(this));
    }

    // --- Event Handlers (called by server) ---

    onLoadHistory(history) {
        console.log('Got history from server');
        this.canvas.renderFullHistory(history);
    }

    onNewStroke(strokeData) {
        this.canvas.renderStroke(strokeData);
        // Use the new variable name from canvas.js
        this.canvas.strokeHistory.push(strokeData);
    }

    onUndo(history) {
        console.log('Got global undo');
    
        this.canvas.renderFullHistory(history);
    }

    onRedo(history) {
        console.log('Got global redo');
       
        this.canvas.renderFullHistory(history);
    }

    onUserUpdate(users) {
        this.ui.updateUserList(users);
    }
    
    onCursorMove(data) {
        this.ui.updateRemoteCursor(data);
    }

    onCursorRemove(socketId) {
        this.ui.removeRemoteCursor(socketId);
    }

    // --- Emitters (sending to server) ---
    // These are called by canvas.js or main.js

    sendStroke(strokeData) {
        this.socket.emit('client-new-stroke', strokeData);
    }
    
    sendCursor(position) {
        this.socket.emit('client-mouse-move', position);
    }

    requestUndo() {
        this.socket.emit('client-request-undo');
    }
   
    requestRedo() {
        this.socket.emit('client-request-redo');
    }

    sendCursorLeave() {
        this.socket.emit('client-mouse-left');
    }
}