/**
 * ==========================================================================
 * Kanban System - Storage Module (JSON Simulation & LocalStorage API)
 * ==========================================================================
 */

const STORAGE_KEY = 'kanban_system_data_v1';

/**
 * Seed data for initial execution or data reset simulation
 */
const DEFAULT_INITIAL_DATA = {
  activeKanbanId: 'k-default-1',
  kanbans: [
    {
      id: 'k-default-1',
      name: 'Projeto Sistema Kanban',
      color: '#6366f1',
      icon: '🚀',
      createdAt: new Date().toISOString()
    },
    {
      id: 'k-default-2',
      name: 'Lançamento do Produto',
      color: '#10b981',
      icon: '📈',
      createdAt: new Date().toISOString()
    }
  ],
  columns: [
    /* Default columns for Kanban 1 */
    { id: 'col-todo-1', kanbanId: 'k-default-1', title: 'A Fazer', isFixed: true, type: 'todo', order: 0 },
    { id: 'col-doing-1', kanbanId: 'k-default-1', title: 'Fazendo', isFixed: true, type: 'in_progress', order: 1 },
    { id: 'col-done-1', kanbanId: 'k-default-1', title: 'Feitas', isFixed: true, type: 'done', order: 2 },
    { id: 'col-custom-1', kanbanId: 'k-default-1', title: 'Em Revisão', isFixed: false, type: 'custom', order: 3 },

    /* Default columns for Kanban 2 */
    { id: 'col-todo-2', kanbanId: 'k-default-2', title: 'A Fazer', isFixed: true, type: 'todo', order: 0 },
    { id: 'col-doing-2', kanbanId: 'k-default-2', title: 'Fazendo', isFixed: true, type: 'in_progress', order: 1 },
    { id: 'col-done-2', kanbanId: 'k-default-2', title: 'Feitas', isFixed: true, type: 'done', order: 2 }
  ],
  tasks: [
    /* Sample Tasks with various dates (past, future, done) */
    {
      id: 'task-1',
      kanbanId: 'k-default-1',
      columnId: 'col-todo-1',
      title: 'Elaborar especificação funcional',
      description: 'Documentar requisitos de usabilidade, formulários e integração JSON.',
      dueDate: new Date(Date.now() - 86400000 * 2).toISOString(), // Atrasada (2 dias atrás)
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      completedAt: null
    },
    {
      id: 'task-2',
      kanbanId: 'k-default-1',
      columnId: 'col-doing-1',
      title: 'Desenvolver layout Vanilla CSS',
      description: 'Criar tema escuro responsivo com suporte a variáveis CSS e componentes flexbox.',
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(), // No prazo (3 dias no futuro)
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      completedAt: null
    },
    {
      id: 'task-3',
      kanbanId: 'k-default-1',
      columnId: 'col-done-1',
      title: 'Definir arquitetura dos módulos JS',
      description: 'Estruturar os arquivos storage, kanban, columns, tasks, dragdrop e dashboard.',
      dueDate: new Date(Date.now() - 86400000 * 1).toISOString(),
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      completedAt: new Date(Date.now() - 86400000 * 2).toISOString() // Concluída no prazo
    },
    {
      id: 'task-4',
      kanbanId: 'k-default-1',
      columnId: 'col-custom-1',
      title: 'Revisar responsividade dos Canvas',
      description: 'Garantir bom dimensionamento dos gráficos em telas menores.',
      dueDate: new Date(Date.now() - 86400000 * 1).toISOString(), // Atrasada (1 dia atrás)
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      completedAt: null
    }
  ]
};

const StorageModule = {
  /**
   * Loads current app state from LocalStorage or sets default seed
   */
  loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.saveData(DEFAULT_INITIAL_DATA);
        return JSON.parse(JSON.stringify(DEFAULT_INITIAL_DATA));
      }
      return JSON.parse(raw);
    } catch (e) {
      console.error('Erro ao ler dados do LocalStorage:', e);
      return JSON.parse(JSON.stringify(DEFAULT_INITIAL_DATA));
    }
  },

  /**
   * Persists entire app state back to LocalStorage
   */
  saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Erro ao salvar dados no LocalStorage:', e);
    }
  },

  /**
   * Resets stored data to initial mock JSON dataset
   */
  resetToDefault() {
    this.saveData(DEFAULT_INITIAL_DATA);
    return JSON.parse(JSON.stringify(DEFAULT_INITIAL_DATA));
  },

  /**
   * Exports current JSON state as a downloadable .json file
   */
  exportJSON() {
    const data = this.loadData();
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `kanban-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  /**
   * Imports a valid JSON string to replace app state
   */
  importJSON(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed && Array.isArray(parsed.kanbans) && Array.isArray(parsed.columns) && Array.isArray(parsed.tasks)) {
        this.saveData(parsed);
        return { success: true, data: parsed };
      } else {
        return { success: false, message: 'Estrutura JSON inválida! Certifique-se de ter kanbans, columns e tasks.' };
      }
    } catch (e) {
      return { success: false, message: 'Arquivo JSON corrompido ou malformatado.' };
    }
  }
};
