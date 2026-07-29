/**
 * ==========================================================================
 * Kanban System - Kanban Projects Module
 * ==========================================================================
 */

const KanbanModule = {
  /**
   * Returns current active Kanban object from state
   */
  getActiveKanban(state) {
    return state.kanbans.find(k => k.id === state.activeKanbanId) || state.kanbans[0];
  },

  /**
   * Sets active Kanban ID
   */
  setActiveKanban(state, kanbanId) {
    if (state.kanbans.some(k => k.id === kanbanId)) {
      state.activeKanbanId = kanbanId;
      StorageModule.saveData(state);
      return true;
    }
    return false;
  },

  /**
   * Creates a new Kanban project with default 3 fixed columns
   */
  createKanban(state, { name, color, icon }) {
    const newKanbanId = 'k-' + Date.now();
    const newKanban = {
      id: newKanbanId,
      name: name || 'Novo Kanban',
      color: color || '#6366f1',
      icon: icon || '📋',
      createdAt: new Date().toISOString()
    };

    state.kanbans.push(newKanban);
    state.activeKanbanId = newKanbanId;

    // Automatically create the 3 mandatory fixed columns for this new Kanban
    const fixedColumns = [
      { id: `col-todo-${newKanbanId}`, kanbanId: newKanbanId, title: 'A Fazer', isFixed: true, type: 'todo', order: 0 },
      { id: `col-doing-${newKanbanId}`, kanbanId: newKanbanId, title: 'Fazendo', isFixed: true, type: 'in_progress', order: 1 },
      { id: `col-done-${newKanbanId}`, kanbanId: newKanbanId, title: 'Feitas', isFixed: true, type: 'done', order: 2 }
    ];

    state.columns.push(...fixedColumns);
    StorageModule.saveData(state);
    return newKanban;
  },

  /**
   * Updates active Kanban metadata
   */
  updateKanban(state, kanbanId, { name, color, icon }) {
    const kanban = state.kanbans.find(k => k.id === kanbanId);
    if (!kanban) return false;

    if (name) kanban.name = name;
    if (color) kanban.color = color;
    if (icon) kanban.icon = icon;

    StorageModule.saveData(state);
    return true;
  },

  /**
   * Deletes a Kanban and all associated columns & tasks
   */
  deleteKanban(state, kanbanId) {
    if (state.kanbans.length <= 1) {
      alert('Não é possível excluir o único Kanban existente.');
      return false;
    }

    // Filter out kanban, columns and tasks
    state.kanbans = state.kanbans.filter(k => k.id !== kanbanId);
    state.columns = state.columns.filter(c => c.kanbanId !== kanbanId);
    state.tasks = state.tasks.filter(t => t.kanbanId !== kanbanId);

    // Switch active kanban to first remaining
    state.activeKanbanId = state.kanbans[0].id;
    StorageModule.saveData(state);
    return true;
  }
};
