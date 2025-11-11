// This object handles all DOM updates *outside* of the canvas
const PageUI = {
    userList: document.getElementById('user-list'),
    cursorOverlay: document.getElementById('cursor-overlay'),
    // holds the <div> elements for other users' cursors
    remoteCursors: {}, 

    updateUserList: (users) => {
        PageUI.userList.innerHTML = ''; // Clear list
        for (const id in users) {
            const user = users[id];
            const li = document.createElement('li');
            
            // Style the list item as a colored circle
            li.style.backgroundColor = user.color;
            li.style.width = '15px';
            li.style.height = '15px';
            li.style.borderRadius = '50%';
            li.style.display = 'inline-block';
            li.style.margin = '0 5px';
            li.title = `User ${user.id.substring(0, 6)}`; // Show ID on hover
            
            PageUI.userList.appendChild(li);
        }
    },
    
    updateRemoteCursor: (data) => {
        const { id, x, y, color } = data;
        
        // Create a cursor div if this is a new user
        if (!PageUI.remoteCursors[id]) {
            const cursorEl = document.createElement('div');
            cursorEl.className = 'remote-cursor';
            cursorEl.style.backgroundColor = color;
            cursorEl.style.borderColor = color;
            PageUI.cursorOverlay.appendChild(cursorEl);
            PageUI.remoteCursors[id] = cursorEl;
        }
        
        // Update the cursor's position
        const cursorEl = PageUI.remoteCursors[id];
        cursorEl.style.left = `${x}px`;
        cursorEl.style.top = `${y}px`;
    },
    
    removeRemoteCursor: (id) => {
        if (PageUI.remoteCursors[id]) {
            PageUI.remoteCursors[id].remove();
            delete PageUI.remoteCursors[id];
        }
    }
};

// Main app initialization
// Waits for the page to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
    
    // 1. Initialize the connection manager
    const connection = new ConnectionManager();

    // 2. Initialize the canvas manager
    const canvasElement = document.getElementById('drawing-canvas');
    // (This uses the new 'CanvasManager' class from canvas.js)
    const canvasManager = new CanvasManager(canvasElement, connection);
    
    // 3. Link all the modules together
    connection.linkCanvas(canvasManager);
    connection.linkUI(PageUI); // Link to our UI object
    
    // 4. Start listening for server events
    connection.setupListeners();

    // 5. Set up local toolbar listeners
    const colorPicker = document.getElementById('color-picker');
    const strokeWidth = document.getElementById('stroke-width');
    const brushBtn = document.getElementById('brush-btn');
    const eraserBtn = document.getElementById('eraser-btn');
    const undoBtn = document.getElementById('undo-btn');
    const redoBtn = document.getElementById('redo-btn');

    
    // Set brush as active by default
    brushBtn.classList.add('active');
    

    colorPicker.addEventListener('change', (e) => {
        canvasManager.setColor(e.target.value);
    });

    strokeWidth.addEventListener('input', (e) => {
        canvasManager.setWidth(e.target.value);
    });

    brushBtn.addEventListener('click', () => {
        canvasManager.setTool('brush');
      
        brushBtn.classList.add('active');
        eraserBtn.classList.remove('active');
        
    });

    eraserBtn.addEventListener('click', () => {
        canvasManager.setTool('eraser');
       
        eraserBtn.classList.add('active');
        brushBtn.classList.remove('active');
     
    });

    undoBtn.addEventListener('click', () => {
        connection.requestUndo();
    });
    
    redoBtn.addEventListener('click', () => {
        connection.requestRedo();
    });
});