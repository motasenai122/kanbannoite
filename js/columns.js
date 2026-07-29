/**
 * ==========================================================================
 * Kanban System - Columns Module (Fixed & Custom Board Columns)
 * ==========================================================================
 */

const ColumnsModule = {
  /**
   * Get all columns belonging to the current active Kanban sorted by order
   */
  getColumnsForKanban(state, kanbanId) {
    return state.columns
      .filter(c => c.kanbanId === kanbanId)
      .sort((a, b) => a.order - b.order);
  },

  /**
   * Adds a new custom column to the active Kanban
   */
  addCustomColumn(state, kanbanId, title) {
    if (!title || !title.trim()) return null;

    const existingColumns = this.getColumnsForKanban(state, kanbanId);
    const maxOrder = existingColumns.reduce((max, c) => (c.order > max ? c.order : max), 0);

    const newColumn = {
      id: 'col-custom-' + Date.now(),
      kanbanId: kanbanId,
      title: title.trim(),
      isFixed: false,
      type: 'custom',
      order: maxOrder + 1
    };

    state.columns.push(newColumn);
    StorageModule.saveData(state);
    return newColumn;
  },

  /**
   * Renames a custom column
   */
  renameColumn(state, columnId, newTitle) {
    const col = state.columns.find(c => c.id === columnId);
    if (!col) return false;

    if (col.isFixed) {
      alert('Quadros fixos ("A Fazer", "Fazendo", "Feitas") não podem ter o nome alterado.');
      return false;
    }

    if (newTitle && newTitle.trim()) {
      col.title = newTitle.trim();
      StorageModule.saveData(state);
      return true;
    }
    return false;
  },

  /**
   * Deletes a custom column and relocates associated tasks to "A Fazer"
   */
  deleteColumn(state, columnId) {
    const col = state.columns.find(c => c.id === columnId);
    if (!col) return false;

    if (col.isFixed) {
      alert('Os quadros fixos não podem ser removidos.');
      return false;
    }

    // Find the default "A Fazer" column for this Kanban to relocate tasks
    const todoColumn = state.columns.find(c => c.kanbanId === col.kanbanId && c.type === 'todo') || state.columns.find(c => c.kanbanId === col.kanbanId && c.isFixed);

    // Relocate tasks to "A Fazer" or remove if no fallback column exists
    state.tasks.forEach(task => {
      if (task.columnId === columnId) {
        if (todoColumn) {
          task.columnId = todoColumn.id;
        }
      }
    });

    // Remove column
    state.columns = state.columns.filter(c => c.id !== columnId);
    StorageModule.saveData(state);
    return true;
  }
};
