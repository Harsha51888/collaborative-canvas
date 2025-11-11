const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const historyManager = require('./drawing-state');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Serve the static client files
const clientPath = path.join(__dirname, '..', 'client');
app.use(express.static(clientPath));

// Store user data
let connectedUsers = {};

// Handle new socket connections
io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);
    
    // Add new user and assign a color
    connectedUsers[socket.id] = { id: socket.id, color: generateRandomColor() };
    // Emit the new user list to *everyone*
    io.emit('server-user-list', connectedUsers); // Renamed event

    // Send the full drawing history to *just* the new user
  
    socket.emit('server-load-history', historyManager.getAllStrokes()); // Renamed event

    // --- Listeners for Client Events ---

    // Listen for a new drawing from a client
    socket.on('client-new-stroke', (strokeData) => { // Renamed event
        // Add stroke to our server's history
        
        historyManager.addStroke(strokeData);
        // Broadcast it to all *other* clients
        socket.broadcast.emit('server-new-stroke', strokeData); // Renamed event
    });

    // Listen for a mouse move from a client
    socket.on('client-mouse-move', (mousePos) => {
        // Add user's ID and color to the mouse data
        const mouseData = { 
            ...mousePos, 
            id: socket.id, 
            color: connectedUsers[socket.id].color 
        };
        // Broadcast cursor position to *other* clients
        socket.broadcast.emit('server-mouse-move', mouseData); 
    });

    // Listen for an undo request
    socket.on('client-request-undo', () => { 
       
        const newHistory = historyManager.undoLast();
        // Broadcast the new (shorter) history to *everyone*
        io.emit('server-undo-stroke', newHistory); 
    });
    
    // Listen for a redo request
    socket.on('client-request-redo', () => { 
        
        const newHistory = historyManager.redoLast();
        // Broadcast the new (longer) history to *everyone*
        io.emit('server-redo-stroke', newHistory); 
    });

    // Listen for when a user's mouse leaves the canvas
    socket.on('client-mouse-left', () => { // Renamed event
        // Tell other clients to remove this user's cursor
        socket.broadcast.emit('server-mouse-left', socket.id);
    });

    // Handle user disconnection
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
        delete connectedUsers[socket.id];
        // Update user list for everyone
        io.emit('server-user-list', connectedUsers); 
        // Also remove their cursor from other screens
        socket.broadcast.emit('server-mouse-left', socket.id);
    });
});

server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

// Helper function
function generateRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}