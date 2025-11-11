

class CanvasManager {
    constructor(canvas, socket) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d');
        this.socket = socket; // Our websocket connection

        this.isDrawing = false;
        this.currentTool = 'brush';
        this.strokeWidth = 5;
        this.strokeColor = '#000000';

        // Holds points for the line I'm drawing *right now*
        this.currentStroke = [];
        
        // Holds all drawings from the server
        // This MUST be defined before resizeCanvas() is called
        this.strokeHistory = [];

        this.resizeCanvas();
        this.addListeners();
    }

    addListeners() {
        window.addEventListener('resize', () => this.resizeCanvas());

        this.canvas.addEventListener('mousedown', (evt) => this.startDrawing(evt));
        
       
        // This is now the ONLY mousemove listener.
        this.canvas.addEventListener('mousemove', (evt) => this.draw(evt));
        // --- END OF CHANGE ---

        this.canvas.addEventListener('mouseup', () => {
            this.stopDrawing();
          
            // Hide cursor on mouse-up
            this.socket.sendCursorLeave(); 
            
        });
        
        // When mouse leaves, stop drawing and hide cursor on other clients
        this.canvas.addEventListener('mouseout', () => {
            this.stopDrawing();
            this.socket.sendCursorLeave(); // This function is in websocket.js
        });

       
    }

    resizeCanvas() {
        // Set a fixed canvas size
        this.canvas.width = 800;
        this.canvas.height = 600;
        // Redraw everything if the canvas size changes
        this.renderFullHistory(this.strokeHistory);
    }

    startDrawing(evt) {
        this.isDrawing = true;
        this.currentStroke = []; // Start a new stroke
        
        const coords = this.getCoords(evt);
        this.currentStroke.push(coords); // Add first point

        // Start the path
        this.context.beginPath();
        this.context.moveTo(coords.x, coords.y);
        this.applyBrushSettings();
    }

    draw(evt) {
        if (!this.isDrawing) return;

        const coords = this.getCoords(evt);
        this.currentStroke.push(coords); // Add new point

        // Draw locally for a smooth feel
        this.context.lineTo(coords.x, coords.y);
        this.context.stroke();
        
       
        // We now send our cursor position *only* while drawing.
        this.sendCursorPos(evt);
        
    }

    stopDrawing() {
        if (!this.isDrawing) return;
        this.isDrawing = false;
        
        this.context.beginPath(); // a new path for next time

        // Only send the stroke if it's more than just a dot
        if (this.currentStroke.length > 1) {
            const strokeData = {
                tool: this.currentTool,
                color: this.strokeColor,
                width: this.strokeWidth,
                path: this.currentStroke, // The array of {x, y} points
            };
            
            // Send our completed stroke to the server
            this.socket.sendStroke(strokeData); // Renamed emitDrawing
            
            // Add to our local history to stay in sync
            this.strokeHistory.push(strokeData);
        }
        
        this.currentStroke = []; // Clear for next line
    }

    // Helper to get mouse coords relative to the canvas
    getCoords(evt) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: evt.clientX - rect.left,
            y: evt.clientY - rect.top
        };
    }
    
    // This function sends the cursor position to the server
    sendCursorPos(evt) {
        const coords = this.getCoords(evt);
        this.socket.sendCursor(coords); // Renamed emitCursor
    }

    applyBrushSettings() {
        if (this.currentTool === 'eraser') {
            // Eraser mode
            this.context.globalCompositeOperation = 'destination-out';
        } else {
            // Normal brush mode
            this.context.globalCompositeOperation = 'source-over';
            this.context.strokeStyle = this.strokeColor;
        }
        this.context.lineWidth = this.strokeWidth;
        this.context.lineCap = 'round';
        this.context.lineJoin = 'round';
    }

    // --- Public Methods for UI ---

    setTool(tool) {
        this.currentTool = tool;
    }

    setColor(color) {
        this.strokeColor = color;
    }

    setWidth(width) {
        this.strokeWidth = width;
    }

    // --- History & Sync Methods ---

    // Wipes the canvas and redraws everything from the history stack.
    // Called by undo/redo or when a new user joins.
    renderFullHistory(history) {
        // Fix for the race condition bug
        this.strokeHistory = history || [];
        
        this.clearCanvas();

        // Just loop over the history and draw each stroke
        this.strokeHistory.forEach(stroke => {
            this.renderStroke(stroke);
        });
    }

    // Helper function to draw one complete stroke object
    renderStroke(strokeData) {
        const { tool, color, width, path } = strokeData;

        if (!path || path.length < 2) return;

        // save the user's current settings
        const oldTool = this.currentTool;
        const oldColor = this.strokeColor;
        const oldWidth = this.strokeWidth;

        // Apply the settings for *this* stroke
        this.currentTool = tool;
        this.strokeColor = color;
        this.strokeWidth = width;
        this.applyBrushSettings();

        // Draw the path
        this.context.beginPath();
        this.context.moveTo(path[0].x, path[0].y);
        for (let i = 1; i < path.length; i++) {
            this.context.lineTo(path[i].x, path[i].y);
        }
        this.context.stroke();

        // !!IMPORTANT!! restore user's settings so they can keep drawing
        this.currentTool = oldTool;
        this.strokeColor = oldColor;
        this.strokeWidth = oldWidth;
        this.applyBrushSettings();
        
        this.context.beginPath(); // Reset path
    }

    clearCanvas() {
        this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
}