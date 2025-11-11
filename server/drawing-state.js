

// The main list of all strokes, in order
let historyStack = [];

// When a stroke is "undone", it moves from historyStack to here.
// This is a "redo" stack.
let redoStack = [];

/**
 * Adds a new stroke to the main history.
 */
function addStroke(strokeData) {
    historyStack.push(strokeData);
    // When a user draws something new, they can't "redo"
    // past actions anymore.
    redoStack = [];
    console.log(`History items: ${historyStack.length}`);
}

/**
 * Moves the last stroke from history to the redo stack.
 */
function undoLast() {
    if (historyStack.length > 0) {
        const undoneStroke = historyStack.pop();
        redoStack.push(undoneStroke);
        console.log(`Undo. History: ${historyStack.length}, Redo: ${redoStack.length}`);
    }
    return historyStack;
}

/**
 * Moves the last "undone" stroke back to the history.
 */
function redoLast() {
    if (redoStack.length > 0) {
        const redoneStroke = redoStack.pop();
        historyStack.push(redoneStroke);
        console.log(`Redo. History: ${historyStack.length}, Redo: ${redoStack.length}`);
    }
    return historyStack;
}

/**
 * Gets the complete, current history.
 */
function getAllStrokes() {
    return historyStack;
}
module.exports = {
    addOperation: addStroke,     
    performUndo: undoLast,      
    performRedo: redoLast,       
    getHistory: getAllStrokes, 
    addStroke,
    undoLast,
    redoLast,
    getAllStrokes,
};