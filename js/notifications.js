/**
 * ==========================================================================
 * Kanban System - Notifications Module (Overdue Bell & Popover List)
 * ==========================================================================
 */

const NotificationsModule = {
  /**
   * Updates notification bell badge and list content based on state
   */
  update(state, onFocusTask) {
    const kanban = KanbanModule.getActiveKanban(state);
    const tasks = TasksModule.getTasksForKanban(state, kanban.id);
    const columns = ColumnsModule.getColumnsForKanban(state, kanban.id);

    // Filter tasks that are overdue
    const overdueTasks = tasks.filter(t => {
      const col = columns.find(c => c.id === t.columnId);
      return TasksModule.getDeadlineStatus(t, col) === 'overdue';
    });

    const badgeEl = document.getElementById('notification-badge');
    const listEl = document.getElementById('notification-list');

    // Update Badge
    if (badgeEl) {
      if (overdueTasks.length > 0) {
        badgeEl.textContent = overdueTasks.length;
        badgeEl.style.display = 'flex';
      } else {
        badgeEl.style.display = 'none';
      }
    }

    // Update List
    if (listEl) {
      if (overdueTasks.length === 0) {
        listEl.innerHTML = `
          <div class="notification-empty">
            <span>🎉 Nenhuma tarefa em atraso!</span>
          </div>
        `;
      } else {
        listEl.innerHTML = overdueTasks.map(task => {
          const dueDate = new Date(task.dueDate);
          const diffDays = Math.ceil((new Date() - dueDate) / (1000 * 60 * 60 * 24));
          const delayText = diffDays === 1 ? '1 dia de atraso' : `${diffDays} dias de atraso`;

          return `
            <div class="notification-item">
              <div class="notification-item-title">${this.escapeHtml(task.title)}</div>
              <div class="notification-item-meta">
                <span>Venceu em: ${TasksModule.formatDate(task.dueDate)} (${delayText})</span>
                <button class="notification-item-btn" data-focus-task="${task.id}">
                  Ir para a tarefa
                </button>
              </div>
            </div>
          `;
        }).join('');

        // Attach focus event listeners
        listEl.querySelectorAll('[data-focus-task]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            const taskId = e.target.getAttribute('data-focus-task');
            if (onFocusTask) onFocusTask(taskId);
            this.togglePopover(false);
          });
        });
      }
    }
  },

  /**
   * Toggles notification popover visibility
   */
  togglePopover(forceState) {
    const popover = document.getElementById('notification-popover');
    if (!popover) return;

    if (forceState !== undefined) {
      popover.classList.toggle('active', forceState);
    } else {
      popover.classList.toggle('active');
    }
  },

  /**
   * Utility to sanitize HTML strings
   */
  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
};
