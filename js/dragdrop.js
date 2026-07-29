/**
 * ==========================================================================
 * Kanban System - Drag & Drop Module (HTML5 Native Drag and Drop API)
 * ==========================================================================
 */

const DragDropModule = {
  draggedTaskId: null,

  /**
   * Initializes drag & drop listeners on column elements and task cards
   */
  init(onDropCallback) {
    this.onDropCallback = onDropCallback;
  },

  /**
   * Makes a card element draggable and attaches listeners
   */
  makeDraggable(cardElement, taskId) {
    cardElement.setAttribute('draggable', 'true');

    cardElement.addEventListener('dragstart', (e) => {
      this.draggedTaskId = taskId;
      cardElement.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', taskId);
    });

    cardElement.addEventListener('dragend', () => {
      cardElement.classList.remove('dragging');
      this.draggedTaskId = null;
      document.querySelectorAll('.kanban-column').forEach(col => col.classList.remove('drag-over'));
    });
  },

  /**
   * Sets up drop zone listeners on a column element
   */
  setupDropZone(columnElement, columnId) {
    columnElement.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      columnElement.classList.add('drag-over');
    });

    columnElement.addEventListener('dragleave', (e) => {
      // Only remove if leaving column boundary
      if (!columnElement.contains(e.relatedTarget)) {
        columnElement.classList.remove('drag-over');
      }
    });

    columnElement.addEventListener('drop', (e) => {
      e.preventDefault();
      columnElement.classList.remove('drag-over');

      const taskId = e.dataTransfer.getData('text/plain') || this.draggedTaskId;
      if (taskId && this.onDropCallback) {
        this.onDropCallback(taskId, columnId);
      }
    });
  }
};
