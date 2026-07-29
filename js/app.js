/**
 * ==========================================================================
 * Kanban System - Main App Controller (app.js)
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

const App = {
  state: null,
  activeView: 'kanban', // 'kanban' or 'dashboard'
  editingTaskId: null,
  editingKanbanId: null,

  /**
   * Initializes application state and event listeners
   */
  init() {
    this.state = StorageModule.loadData();
    
    // Initialize Drag and Drop module callback
    DragDropModule.init((taskId, targetColumnId) => {
      this.handleTaskDrop(taskId, targetColumnId);
    });

    this.bindEvents();
    this.render();
  },

  /**
   * Main render function - refreshes UI according to active state and view
   */
  render() {
    this.renderHeader();

    if (this.activeView === 'kanban') {
      this.renderKanbanView();
    } else {
      this.renderDashboardView();
    }

    // Always update notification counter and list
    NotificationsModule.update(this.state, (taskId) => this.focusTask(taskId));
  },

  /**
   * Render Top Header, Kanban Selector and Active View Tabs
   */
  renderHeader() {
    const activeKanban = KanbanModule.getActiveKanban(this.state);
    
    // Update Kanban Select Button Display
    const selectBtn = document.getElementById('kanban-select-btn-text');
    const selectIcon = document.getElementById('kanban-select-btn-icon');
    if (selectBtn) selectBtn.textContent = activeKanban.name;
    if (selectIcon) {
      selectIcon.textContent = activeKanban.icon || '📋';
      selectIcon.style.backgroundColor = activeKanban.color || 'var(--primary-600)';
    }

    // Populate Kanban Selector Dropdown Menu
    const menuEl = document.getElementById('kanban-dropdown-menu');
    if (menuEl) {
      menuEl.innerHTML = `
        <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-subtle); padding: 0.4rem 0.75rem;">
          MEUS KANBANS
        </div>
        ${this.state.kanbans.map(k => `
          <button class="dropdown-item ${k.id === activeKanban.id ? 'active' : ''}" data-select-kanban="${k.id}">
            <span style="display: flex; align-items: center; gap: 0.5rem;">
              <span class="kanban-badge-icon" style="background: ${k.color}">${k.icon || '📋'}</span>
              <span>${this.escapeHtml(k.name)}</span>
            </span>
            ${k.id === activeKanban.id ? '✓' : ''}
          </button>
        `).join('')}
        <div class="dropdown-divider"></div>
        <button class="dropdown-item" id="btn-open-create-kanban" style="color: var(--primary-500); font-weight: 600;">
          <span>➕ Novo Kanban</span>
        </button>
      `;

      // Attach dropdown selection events
      menuEl.querySelectorAll('[data-select-kanban]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = btn.getAttribute('data-select-kanban');
          KanbanModule.setActiveKanban(this.state, id);
          this.toggleDropdown('kanban-dropdown-menu', false);
          this.render();
        });
      });

      const btnCreate = document.getElementById('btn-open-create-kanban');
      if (btnCreate) {
        btnCreate.addEventListener('click', () => {
          this.toggleDropdown('kanban-dropdown-menu', false);
          this.openKanbanModal();
        });
      }
    }
  },

  /**
   * Render the Kanban Board (Columns & Tasks)
   */
  renderKanbanView() {
    const activeKanban = KanbanModule.getActiveKanban(this.state);
    const columns = ColumnsModule.getColumnsForKanban(this.state, activeKanban.id);
    const tasks = TasksModule.getTasksForKanban(this.state, activeKanban.id);

    const titleEl = document.getElementById('active-kanban-title');
    if (titleEl) {
      titleEl.innerHTML = `
        <span class="kanban-badge-icon" style="background: ${activeKanban.color}">${activeKanban.icon || '📋'}</span>
        <span>${this.escapeHtml(activeKanban.name)}</span>
      `;
    }

    const boardEl = document.getElementById('kanban-board');
    if (!boardEl) return;

    boardEl.innerHTML = '';

    // Render Columns
    columns.forEach(col => {
      const colTasks = tasks.filter(t => t.columnId === col.id);

      const colEl = document.createElement('div');
      colEl.className = 'kanban-column';
      colEl.dataset.columnId = col.id;

      colEl.innerHTML = `
        <div class="column-header">
          <div class="column-title-area">
            <span class="column-indicator ${col.type}"></span>
            <span class="column-title">${this.escapeHtml(col.title)}</span>
            <span class="column-task-count">${colTasks.length}</span>
          </div>
          <div class="column-actions">
            <button class="btn-icon" data-add-task-col="${col.id}" title="Adicionar Tarefa nesta coluna">➕</button>
            ${!col.isFixed ? `
              <button class="btn-icon" data-rename-col="${col.id}" title="Renomear Coluna">✏️</button>
              <button class="btn-icon" data-delete-col="${col.id}" title="Excluir Coluna">🗑️</button>
            ` : ''}
          </div>
        </div>
        <div class="column-tasks-container" data-drop-zone="${col.id}">
          ${colTasks.length === 0 ? `
            <div style="text-align: center; color: var(--text-subtle); padding: 1.5rem 0; font-size: 0.8rem;">
              Nenhuma tarefa aqui
            </div>
          ` : ''}
        </div>
      `;

      boardEl.appendChild(colEl);

      // Render Task Cards into Column Container
      const container = colEl.querySelector(`[data-drop-zone="${col.id}"]`);
      colTasks.forEach(task => {
        const card = this.createTaskCardElement(task, col);
        container.appendChild(card);
        DragDropModule.makeDraggable(card, task.id);
      });

      // Setup Column Drop Zone
      DragDropModule.setupDropZone(colEl, col.id);
    });

    // Add Column Button at the end of the board
    const addColBtn = document.createElement('button');
    addColBtn.className = 'add-column-btn';
    addColBtn.innerHTML = `
      <span style="font-size: 1.5rem;">➕</span>
      <span>Adicionar Coluna</span>
    `;
    addColBtn.addEventListener('click', () => this.openAddColumnPrompt());
    boardEl.appendChild(addColBtn);

    this.bindKanbanActionEvents();
  },

  /**
   * Creates DOM element for a task card
   */
  createTaskCardElement(task, column) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.id = `card-${task.id}`;
    card.dataset.taskId = task.id;

    // Determine status for highlight colors
    const deadlineStatus = TasksModule.getDeadlineStatus(task, column);
    if (deadlineStatus === 'overdue') {
      card.classList.add('status-overdue');
    } else if (deadlineStatus === 'ontime') {
      card.classList.add('status-ontime');
    }

    const isDone = task.completedAt || (column && (column.type === 'done' || column.title.toLowerCase() === 'feitas'));

    card.innerHTML = `
      <div class="task-header">
        <div class="task-title">${this.escapeHtml(task.title)}</div>
        <div class="task-actions">
          <button class="btn-icon" data-edit-task="${task.id}" title="Editar Tarefa">✏️</button>
          <button class="btn-icon" data-delete-task="${task.id}" title="Excluir Tarefa">🗑️</button>
        </div>
      </div>
      ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
      <div class="task-footer">
        <div class="task-date-info">
          <div class="task-due-date">
            <span>📅</span>
            <span>${TasksModule.formatDate(task.dueDate)}</span>
          </div>
          ${task.completedAt ? `
            <div class="task-completed-date">
              <span>✅ Concluída em: ${TasksModule.formatDate(task.completedAt)}</span>
            </div>
          ` : ''}
        </div>
        ${deadlineStatus === 'overdue' ? `<span class="badge badge-overdue">Atrasada</span>` : ''}
        ${deadlineStatus === 'ontime' ? `<span class="badge badge-ontime">No Prazo</span>` : ''}
      </div>
    `;

    return card;
  },

  /**
   * Render Analytical Dashboard View
   */
  renderDashboardView() {
    DashboardModule.render(this.state);
  },

  /**
   * Handle task move via Drag & Drop or manual move
   */
  handleTaskDrop(taskId, targetColumnId) {
    const success = TasksModule.moveTaskToColumn(this.state, taskId, targetColumnId);
    if (success) {
      this.render();
    }
  },

  /**
   * Bind DOM Event Listeners across app controls
   */
  bindEvents() {
    // View Switcher Tabs (Kanban vs Dashboard)
    document.querySelectorAll('[data-view-tab]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const view = btn.getAttribute('data-view-tab');
        this.switchView(view);
      });
    });

    // Toggle Kanban Selector Dropdown
    const selectBtn = document.getElementById('kanban-select-btn');
    if (selectBtn) {
      selectBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleDropdown('kanban-dropdown-menu');
      });
    }

    // Toggle Notification Popover Bell
    const notifBtn = document.getElementById('notification-btn');
    if (notifBtn) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        NotificationsModule.togglePopover();
      });
    }

    // Close Dropdowns & Popovers when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#kanban-selector-wrapper')) {
        this.toggleDropdown('kanban-dropdown-menu', false);
      }
      if (!e.target.closest('#notification-wrapper')) {
        NotificationsModule.togglePopover(false);
      }
    });

    // Top Header Buttons
    const btnNewTask = document.getElementById('btn-header-new-task');
    if (btnNewTask) {
      btnNewTask.addEventListener('click', () => this.openTaskModal());
    }

    const btnBoardNewTask = document.getElementById('btn-board-new-task');
    if (btnBoardNewTask) {
      btnBoardNewTask.addEventListener('click', () => this.openTaskModal());
    }

    const btnEditKanban = document.getElementById('btn-header-edit-kanban');
    if (btnEditKanban) {
      btnEditKanban.addEventListener('click', () => {
        const activeKanban = KanbanModule.getActiveKanban(this.state);
        this.openKanbanModal(activeKanban);
      });
    }

    const btnDeleteKanban = document.getElementById('btn-header-delete-kanban');
    if (btnDeleteKanban) {
      btnDeleteKanban.addEventListener('click', () => {
        const activeKanban = KanbanModule.getActiveKanban(this.state);
        if (confirm(`Deseja realmente excluir o Kanban "${activeKanban.name}" e todas as suas tarefas?`)) {
          KanbanModule.deleteKanban(this.state, activeKanban.id);
          this.render();
        }
      });
    }

    // JSON Import / Export / Reset Buttons
    const btnExportJSON = document.getElementById('btn-export-json');
    if (btnExportJSON) {
      btnExportJSON.addEventListener('click', () => StorageModule.exportJSON());
    }

    const btnImportJSON = document.getElementById('btn-import-json');
    const inputImportJSON = document.getElementById('input-import-json');
    if (btnImportJSON && inputImportJSON) {
      btnImportJSON.addEventListener('click', () => inputImportJSON.click());
      inputImportJSON.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
          const res = StorageModule.importJSON(event.target.result);
          if (res.success) {
            this.state = res.data;
            this.render();
            alert('Dados JSON importados com sucesso!');
          } else {
            alert('Erro ao importar JSON: ' + res.message);
          }
        };
        reader.readAsText(file);
      });
    }

    const btnResetData = document.getElementById('btn-reset-data');
    if (btnResetData) {
      btnResetData.addEventListener('click', () => {
        if (confirm('Deseja restaurar os dados de exemplo padrão? Todas as alterações locais serão substituídas.')) {
          this.state = StorageModule.resetToDefault();
          this.render();
        }
      });
    }

    // Modal Form Submissions
    const taskForm = document.getElementById('form-task-modal');
    if (taskForm) {
      taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleTaskFormSubmit();
      });
    }

    const kanbanForm = document.getElementById('form-kanban-modal');
    if (kanbanForm) {
      kanbanForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleKanbanFormSubmit();
      });
    }

    // Close Modals
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = btn.closest('.modal-overlay');
        if (modal) modal.classList.remove('active');
      });
    });
  },

  /**
   * Bind event handlers on dynamic column & card elements
   */
  bindKanbanActionEvents() {
    // Add task from column button
    document.querySelectorAll('[data-add-task-col]').forEach(btn => {
      btn.addEventListener('click', () => {
        const colId = btn.getAttribute('data-add-task-col');
        this.openTaskModal(null, colId);
      });
    });

    // Edit task button
    document.querySelectorAll('[data-edit-task]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const taskId = btn.getAttribute('data-edit-task');
        const task = this.state.tasks.find(t => t.id === taskId);
        if (task) this.openTaskModal(task);
      });
    });

    // Delete task button
    document.querySelectorAll('[data-delete-task]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const taskId = btn.getAttribute('data-delete-task');
        if (confirm('Deseja realmente excluir esta tarefa?')) {
          TasksModule.deleteTask(this.state, taskId);
          this.render();
        }
      });
    });

    // Rename Custom Column
    document.querySelectorAll('[data-rename-col]').forEach(btn => {
      btn.addEventListener('click', () => {
        const colId = btn.getAttribute('data-rename-col');
        const col = this.state.columns.find(c => c.id === colId);
        if (!col) return;
        const newTitle = prompt('Novo nome para a coluna:', col.title);
        if (newTitle !== null) {
          ColumnsModule.renameColumn(this.state, colId, newTitle);
          this.render();
        }
      });
    });

    // Delete Custom Column
    document.querySelectorAll('[data-delete-col]').forEach(btn => {
      btn.addEventListener('click', () => {
        const colId = btn.getAttribute('data-delete-col');
        const col = this.state.columns.find(c => c.id === colId);
        if (!col) return;
        if (confirm(`Deseja excluir a coluna "${col.title}"? As tarefas serão movidas para a coluna "A Fazer".`)) {
          ColumnsModule.deleteColumn(this.state, colId);
          this.render();
        }
      });
    });
  },

  /**
   * Switches active main view (Kanban or Dashboard)
   */
  switchView(viewName) {
    this.activeView = viewName;

    document.querySelectorAll('[data-view-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view-tab') === viewName);
    });

    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });

    this.render();
  },

  /**
   * Opens prompt to add a new custom column
   */
  openAddColumnPrompt() {
    const activeKanban = KanbanModule.getActiveKanban(this.state);
    const title = prompt('Digite o nome da nova coluna customizada:');
    if (title) {
      ColumnsModule.addCustomColumn(this.state, activeKanban.id, title);
      this.render();
    }
  },

  /**
   * Opens Task Modal for Create or Edit
   */
  openTaskModal(task = null, defaultColumnId = null) {
    const activeKanban = KanbanModule.getActiveKanban(this.state);
    const columns = ColumnsModule.getColumnsForKanban(this.state, activeKanban.id);

    const modalTitle = document.getElementById('modal-task-title');
    const inputTitle = document.getElementById('task-input-title');
    const inputDesc = document.getElementById('task-input-desc');
    const inputDueDate = document.getElementById('task-input-due-date');
    const selectCol = document.getElementById('task-input-column');

    // Populate Column Select Options
    selectCol.innerHTML = columns.map(c => `<option value="${c.id}">${this.escapeHtml(c.title)}</option>`).join('');

    if (task) {
      this.editingTaskId = task.id;
      modalTitle.textContent = 'Editar Tarefa';
      inputTitle.value = task.title;
      inputDesc.value = task.description || '';
      inputDueDate.value = TasksModule.formatForInput(task.dueDate);
      selectCol.value = task.columnId;
    } else {
      this.editingTaskId = null;
      modalTitle.textContent = 'Nova Tarefa';
      inputTitle.value = '';
      inputDesc.value = '';
      
      // Default due date: tomorrow at 18:00
      const tomorrow = new Date(Date.now() + 86400000);
      tomorrow.setHours(18, 0, 0, 0);
      inputDueDate.value = TasksModule.formatForInput(tomorrow.toISOString());

      if (defaultColumnId) selectCol.value = defaultColumnId;
    }

    const modal = document.getElementById('modal-task-overlay');
    if (modal) modal.classList.add('active');
  },

  /**
   * Handles Task Modal Form Submit
   */
  handleTaskFormSubmit() {
    const activeKanban = KanbanModule.getActiveKanban(this.state);
    const title = document.getElementById('task-input-title').value;
    const description = document.getElementById('task-input-desc').value;
    const dueDate = document.getElementById('task-input-due-date').value;
    const columnId = document.getElementById('task-input-column').value;

    if (this.editingTaskId) {
      TasksModule.updateTask(this.state, this.editingTaskId, {
        title,
        description,
        dueDate,
        columnId
      });
    } else {
      TasksModule.addTask(this.state, {
        kanbanId: activeKanban.id,
        columnId,
        title,
        description,
        dueDate
      });
    }

    document.getElementById('modal-task-overlay').classList.remove('active');
    this.render();
  },

  /**
   * Opens Kanban Modal for Create or Edit
   */
  openKanbanModal(kanban = null) {
    const modalTitle = document.getElementById('modal-kanban-title');
    const inputName = document.getElementById('kanban-input-name');
    const inputIcon = document.getElementById('kanban-input-icon');
    const colorPickerContainer = document.getElementById('kanban-color-picker');

    const colors = ['#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#10b981', '#06b6d4', '#3b82f6'];

    if (kanban) {
      this.editingKanbanId = kanban.id;
      modalTitle.textContent = 'Editar Kanban';
      inputName.value = kanban.name;
      inputIcon.value = kanban.icon || '📋';
    } else {
      this.editingKanbanId = null;
      modalTitle.textContent = 'Novo Kanban';
      inputName.value = '';
      inputIcon.value = '🚀';
    }

    // Render Color Picker Grid
    let selectedColor = kanban ? kanban.color : colors[0];
    colorPickerContainer.innerHTML = colors.map(c => `
      <div class="color-option ${c === selectedColor ? 'selected' : ''}" style="background: ${c}" data-color="${c}"></div>
    `).join('');

    colorPickerContainer.querySelectorAll('.color-option').forEach(opt => {
      opt.addEventListener('click', () => {
        colorPickerContainer.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        selectedColor = opt.getAttribute('data-color');
      });
    });

    this.selectedKanbanColor = selectedColor;

    const modal = document.getElementById('modal-kanban-overlay');
    if (modal) modal.classList.add('active');
  },

  /**
   * Handles Kanban Modal Form Submit
   */
  handleKanbanFormSubmit() {
    const name = document.getElementById('kanban-input-name').value;
    const icon = document.getElementById('kanban-input-icon').value;
    
    // Find selected color from picker
    const selectedOpt = document.querySelector('#kanban-color-picker .color-option.selected');
    const color = selectedOpt ? selectedOpt.getAttribute('data-color') : '#6366f1';

    if (this.editingKanbanId) {
      KanbanModule.updateKanban(this.state, this.editingKanbanId, { name, icon, color });
    } else {
      KanbanModule.createKanban(this.state, { name, icon, color });
    }

    document.getElementById('modal-kanban-overlay').classList.remove('active');
    this.render();
  },

  /**
   * Focuses and highlights a task card on notification click
   */
  focusTask(taskId) {
    const task = this.state.tasks.find(t => t.id === taskId);
    if (!task) return;

    // Switch to Kanban view and set active Kanban
    KanbanModule.setActiveKanban(this.state, task.kanbanId);
    this.switchView('kanban');

    setTimeout(() => {
      const card = document.getElementById(`card-${taskId}`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.style.transition = 'all 0.3s ease';
        card.style.boxShadow = '0 0 20px rgba(239, 68, 68, 0.8)';
        card.style.transform = 'scale(1.03)';
        setTimeout(() => {
          card.style.boxShadow = '';
          card.style.transform = '';
        }, 1800);
      }
    }, 150);
  },

  /**
   * Helper to toggle dropdown elements
   */
  toggleDropdown(dropdownId, forceState) {
    const menu = document.getElementById(dropdownId);
    if (!menu) return;
    if (forceState !== undefined) {
      menu.classList.toggle('active', forceState);
    } else {
      menu.classList.toggle('active');
    }
  },

  /**
   * Utility to escape HTML
   */
  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
};
