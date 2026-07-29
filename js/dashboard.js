/**
 * ==========================================================================
 * Kanban System - Analytical Dashboard Module (Vanilla JS Canvas Graphics)
 * ==========================================================================
 */

const DashboardModule = {
  /**
   * Main render function for dashboard KPI metrics and Canvas charts
   */
  render(state) {
    const kanban = KanbanModule.getActiveKanban(state);
    const tasks = TasksModule.getTasksForKanban(state, kanban.id);
    const columns = ColumnsModule.getColumnsForKanban(state, kanban.id);

    this.renderKPIs(tasks, columns);
    this.renderStatusDonutChart(tasks, columns);
    this.renderDeadlineBarChart(tasks, columns);
    this.renderTimelineLineChart(tasks);
  },

  /**
   * Render top KPI summary cards
   */
  renderKPIs(tasks, columns) {
    const total = tasks.length;
    
    // Find doing and done columns
    const doingCol = columns.find(c => c.type === 'in_progress' || c.title.toLowerCase() === 'fazendo');
    const doneCol = columns.find(c => c.type === 'done' || c.title.toLowerCase() === 'feitas');

    const doingCount = tasks.filter(t => t.columnId === (doingCol ? doingCol.id : '')).length;
    const doneCount = tasks.filter(t => t.columnId === (doneCol ? doneCol.id : '') || t.completedAt).length;
    
    const overdueCount = tasks.filter(t => {
      const col = columns.find(c => c.id === t.columnId);
      return TasksModule.getDeadlineStatus(t, col) === 'overdue';
    }).length;

    const elTotal = document.getElementById('kpi-total-tasks');
    const elDoing = document.getElementById('kpi-doing-tasks');
    const elDone = document.getElementById('kpi-done-tasks');
    const elOverdue = document.getElementById('kpi-overdue-tasks');

    if (elTotal) elTotal.textContent = total;
    if (elDoing) elDoing.textContent = doingCount;
    if (elDone) elDone.textContent = doneCount;
    if (elOverdue) elOverdue.textContent = overdueCount;
  },

  /**
   * Helper to set high-DPI canvas dimensions
   */
  setupCanvas(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { canvas, ctx, width: rect.width, height: rect.height };
  },

  /**
   * Chart 1: Donut/Pizza Chart of Tasks per Column
   */
  renderStatusDonutChart(tasks, columns) {
    const canvasObj = this.setupCanvas('chart-donut-status');
    if (!canvasObj) return;

    const { ctx, width, height } = canvasObj;
    ctx.clearRect(0, 0, width, height);

    if (tasks.length === 0) {
      this.drawEmptyMessage(ctx, width, height, 'Nenhuma tarefa cadastrada');
      return;
    }

    // Colors mapping
    const colColors = {
      todo: '#3b82f6',
      in_progress: '#f59e0b',
      done: '#10b981',
      custom: '#8b5cf6'
    };

    // Calculate count per column
    const data = columns.map(col => {
      const count = tasks.filter(t => t.columnId === col.id).length;
      let color = colColors[col.type] || colColors.custom;
      return { label: col.title, count, color };
    }).filter(item => item.count > 0);

    if (data.length === 0) {
      this.drawEmptyMessage(ctx, width, height, 'Sem dados no quadro');
      return;
    }

    const total = tasks.length;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2.6;
    const innerRadius = radius * 0.58;

    let startAngle = -Math.PI / 2;

    data.forEach(slice => {
      const sliceAngle = (slice.count / total) * (2 * Math.PI);
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.arc(centerX, centerY, innerRadius, endAngle, startAngle, true);
      ctx.closePath();

      ctx.fillStyle = slice.color;
      ctx.fill();

      // Subtle stroke separator
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.stroke();

      startAngle = endAngle;
    });

    // Center Text (Total count)
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(total, centerX, centerY - 8);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 12px Inter, sans-serif';
    ctx.fillText('Tarefas', centerX, centerY + 14);

    // Update legend UI below canvas
    const legendEl = document.getElementById('donut-legend');
    if (legendEl) {
      legendEl.innerHTML = data.map(d => `
        <div class="legend-item">
          <span class="legend-color" style="background: ${d.color}"></span>
          <span>${d.label}: <strong>${d.count}</strong></span>
        </div>
      `).join('');
    }
  },

  /**
   * Chart 2: Bar Chart of On-Time vs Overdue Tasks
   */
  renderDeadlineBarChart(tasks, columns) {
    const canvasObj = this.setupCanvas('chart-bar-deadlines');
    if (!canvasObj) return;

    const { ctx, width, height } = canvasObj;
    ctx.clearRect(0, 0, width, height);

    if (tasks.length === 0) {
      this.drawEmptyMessage(ctx, width, height, 'Nenhuma tarefa cadastrada');
      return;
    }

    let onTimeCount = 0;
    let overdueCount = 0;

    tasks.forEach(task => {
      const col = columns.find(c => c.id === task.columnId);
      const status = TasksModule.getDeadlineStatus(task, col);
      if (status === 'overdue') {
        overdueCount++;
      } else {
        onTimeCount++;
      }
    });

    const data = [
      { label: 'No Prazo / Em Andamento', count: onTimeCount, color: '#10b981' },
      { label: 'Atrasadas', count: overdueCount, color: '#ef4444' }
    ];

    const maxVal = Math.max(onTimeCount, overdueCount, 1);
    const padding = 40;
    const barWidth = Math.min((width - padding * 3) / 2, 80);
    const chartHeight = height - padding * 2;

    // Draw baseline
    ctx.beginPath();
    ctx.moveTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    data.forEach((item, idx) => {
      const barHeight = (item.count / maxVal) * (chartHeight - 30);
      const x = padding * 1.5 + idx * (barWidth + padding * 2);
      const y = height - padding - barHeight;

      // Draw Bar with rounded top
      ctx.fillStyle = item.color;
      this.drawRoundedRect(ctx, x, y, barWidth, barHeight, 6);
      ctx.fill();

      // Count label above bar
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.count, x + barWidth / 2, y - 8);

      // Category label below bar
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 12px Inter, sans-serif';
      ctx.fillText(item.label, x + barWidth / 2, height - padding + 20);
    });
  },

  /**
   * Chart 3: Line Chart of Completed Tasks over Time (Last 7 days)
   */
  renderTimelineLineChart(tasks) {
    const canvasObj = this.setupCanvas('chart-line-timeline');
    if (!canvasObj) return;

    const { ctx, width, height } = canvasObj;
    ctx.clearRect(0, 0, width, height);

    // Build timeline data for last 7 days
    const days = [];
    const counts = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayLabel = `${d.getDate()}/${d.getMonth() + 1}`;

      // Count completed tasks on this date
      const count = tasks.filter(t => {
        if (!t.completedAt) return false;
        return t.completedAt.slice(0, 10) === dateStr;
      }).length;

      days.push(dayLabel);
      counts.push(count);
    }

    const padding = 45;
    const maxVal = Math.max(...counts, 3);
    const stepX = (width - padding * 2) / (days.length - 1);
    const chartHeight = height - padding * 2;

    const points = counts.map((cnt, idx) => {
      const x = padding + idx * stepX;
      const y = height - padding - (cnt / maxVal) * chartHeight;
      return { x, y, value: cnt, label: days[idx] };
    });

    // Draw horizontal grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const y = height - padding - (i / 3) * chartHeight;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    // Draw area gradient under line
    const gradient = ctx.createLinearGradient(0, padding, 0, height - padding);
    gradient.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
    gradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');

    ctx.beginPath();
    ctx.moveTo(points[0].x, height - padding);
    points.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, height - padding);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw line
    ctx.beginPath();
    points.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw data points & labels
    points.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, 2 * Math.PI);
      ctx.fillStyle = '#818cf8';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Date label below
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, p.x, height - padding + 20);

      // Value tooltip if value > 0
      if (p.value > 0) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.fillText(p.value, p.x, p.y - 10);
      }
    });
  },

  /**
   * Helper to draw empty state message on canvas
   */
  drawEmptyMessage(ctx, width, height, msg) {
    ctx.fillStyle = '#64748b';
    ctx.font = '500 14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(msg, width / 2, height / 2);
  },

  /**
   * Helper to draw rounded rectangle
   */
  drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
};
