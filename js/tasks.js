/**
 * ==========================================================================
 * Kanban System - Tasks Module (CRUD, Deadlines & Business Rules)
 * ==========================================================================
 */

const TasksModule = {
  /**
   * Get all tasks for a specific Kanban
   */
  getTasksForKanban(state, kanbanId) {
    return state.tasks.filter(t => t.kanbanId === kanbanId);
  },

  /**
   * Get tasks belonging to a specific column
   */
  getTasksForColumn(state, columnId) {
    return state.tasks.filter(t => t.columnId === columnId);
  },

  /**
   * Creates a new task
   */
  addTask(state, { kanbanId, columnId, title, description, dueDate }) {
    if (!title || !title.trim()) return null;

    const newTask = {
      id: 'task-' + Date.now(),
      kanbanId,
      columnId,
      title: title.trim(),
      description: description ? description.trim() : '',
      dueDate: dueDate ? new Date(dueDate).toISOString() : new Date(Date.now() + 86400000).toISOString(),
      createdAt: new Date().toISOString(),
      completedAt: null
    };

    // Check if added directly into Done column
    const column = state.columns.find(c => c.id === columnId);
    if (column && (column.type === 'done' || column.title.toLowerCase() === 'feitas')) {
      newTask.completedAt = new Date().toISOString();
    }

    state.tasks.push(newTask);
    StorageModule.saveData(state);
    return newTask;
  },

  /**
   * Updates an existing task
   */
  updateTask(state, taskId, { title, description, dueDate, columnId }) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return false;

    if (title !== undefined) task.title = title.trim();
    if (description !== undefined) task.description = description.trim();
    if (dueDate !== undefined) task.dueDate = new Date(dueDate).toISOString();

    if (columnId !== undefined && columnId !== task.columnId) {
      this.moveTaskToColumn(state, taskId, columnId);
    } else {
      StorageModule.saveData(state);
    }

    return true;
  },

  /**
   * Deletes a task by ID
   */
  deleteTask(state, taskId) {
    state.tasks = state.tasks.filter(t => t.id !== taskId);
    StorageModule.saveData(state);
    return true;
  },

  /**
   * Moves task between columns and manages automatic completion timestamp
   */
  moveTaskToColumn(state, taskId, targetColumnId) {
    const task = state.tasks.find(t => t.id === taskId);
    const targetCol = state.columns.find(c => c.id === targetColumnId);

    if (!task || !targetCol) return false;

    task.columnId = targetColumnId;

    const isDoneColumn = targetCol.type === 'done' || targetCol.title.toLowerCase() === 'feitas';

    if (isDoneColumn) {
      // If moving to Done, automatically register completion date if not already set
      if (!task.completedAt) {
        task.completedAt = new Date().toISOString();
      }
    } else {
      // If moved out of Done, reset completedAt to null
      task.completedAt = null;
    }

    StorageModule.saveData(state);
    return true;
  },

  /**
   * Determines status of deadline for color coding
   * Returns:
   * - 'overdue': Prazo expirado e ainda não concluída (Vermelho)
   * - 'ontime': Concluída no prazo ou em andamento dentro do prazo (Verde para concluída no prazo)
   * - 'normal': Em andamento sem ter vencido
   */
  getDeadlineStatus(task, column) {
    const now = new Date();
    const dueDate = new Date(task.dueDate);

    const isDone = task.completedAt || (column && (column.type === 'done' || column.title.toLowerCase() === 'feitas'));

    if (isDone) {
      const completedDate = task.completedAt ? new Date(task.completedAt) : now;
      if (completedDate <= dueDate) {
        return 'ontime'; // Concluída dentro do prazo (Verde)
      } else {
        return 'done-late'; // Concluída com atraso
      }
    }

    // Não concluída
    if (now > dueDate) {
      return 'overdue'; // Atrasada (Vermelho)
    }

    return 'normal';
  },

  /**
   * Format ISO date string into friendly PT-BR date time (DD/MM/YYYY HH:mm)
   */
  formatDate(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '';

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${day}/${month}/${year} ${hours}:${minutes}`;
  },

  /**
   * Format input date for datetime-local form inputs (YYYY-MM-DDTHH:mm)
   */
  formatForInput(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '';

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }
};
