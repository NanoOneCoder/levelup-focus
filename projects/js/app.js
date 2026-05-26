/* ==========================================
   APP.JS - Main Orchestration and DOM Logic
   ========================================== */

import {
  loadState,
  saveState,
  getTasks,
  getCategories,
  getUser,
  isSoundEnabled,
  toggleSound,
  getLocalDateString,
  addTask,
  updateTask,
  deleteTask,
  toggleTaskComplete,
  addCategory,
  deleteCategory,
  getCategoryName
} from './state.js';

import {
  t,
  setLanguage,
  getLanguage,
  translatePage,
  formatDate
} from './localization.js';

import { playClickSound, playCompleteSound, playLevelUpSound } from './audio.js';
import { initParticles, startCelebration } from './particles.js';
import { renderAnalyticsChart } from './analytics.js';

// Application state for UI filters
let activeView = 'today'; // 'today' | 'week'
let selectedCategoryId = 'all'; // 'all' | category ID
let isEditing = false;
let editingTaskId = null;

// Motivational quotes database
const QUOTES = {
  ru: [
    { text: "«Ваше время ограничено, не тратьте его, живя чужой жизнью.»", author: "— Стив Джобс" },
    { text: "«Неважно, как медленно вы идете, пока вы не остановитесь.»", author: "— Конфуций" },
    { text: "«Лучший способ предсказать будущее — создать его.»", author: "— Питер Друкер" },
    { text: "«Сложнее всего начать действовать, все остальное зависит только от упорства.»", author: "— Амелия Эрхарт" },
    { text: "«Успех — это способность идти от одной неудачи к другой, не теряя энтузиазма.»", author: "— Уинстон Черчилль" },
    { text: "«Делайте то, что можете, с тем, что у вас есть, там, где вы находитесь.»", author: "— Теодор Рузвельт" }
  ],
  en: [
    { text: "\"Your time is limited, don't waste it living someone else's life.\"", author: "— Steve Jobs" },
    { text: "\"It does not matter how slowly you go as long as you do not stop.\"", author: "— Confucius" },
    { text: "\"The best way to predict the future is to create it.\"", author: "— Peter Drucker" },
    { text: "\"The most difficult thing is the decision to act, the rest is merely tenacity.\"", author: "— Amelia Earhart" },
    { text: "\"Success is stumbling from failure to failure with no loss of enthusiasm.\"", author: "— Winston Churchill" },
    { text: "\"Do what you can, with what you have, where you are.\"", author: "— Theodore Roosevelt" }
  ]
};

// ==========================================
// INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize State and Engines
  loadState();
  initParticles();
  
  // Set default form date to today
  const dateInput = document.getElementById('task-date-input');
  if (dateInput) {
    dateInput.min = getLocalDateString();
  }

  // 2. Setup Page Language
  translatePage();
  updateUIStrings();
  showDailyQuote();
  
  // 3. Render Everything
  renderAll();

  // 4. Attach Listeners
  setupEventListeners();
  
  // Initialize Lucide Icons
  lucide.createIcons();
});

// ==========================================
// RENDER PIPELINE
// ==========================================
function renderAll() {
  renderStats();
  renderCategories();
  renderFilters();
  renderTasks();
  renderAnalyticsChart();
  
  // Trigger Lucide refresh to render dynamically added icons
  lucide.createIcons();
}

// 1. Render User Stats in Header
function renderStats() {
  const user = getUser();
  const streakCounter = document.getElementById('streak-counter');
  const userLevel = document.getElementById('user-level');
  const xpBarFill = document.getElementById('xp-bar-fill');
  const xpText = document.getElementById('xp-text');
  
  // Set streak
  if (streakCounter) streakCounter.textContent = user.streak;
  
  // Set Flame Active Animation
  const streakBadge = document.querySelector('.streak-badge');
  const flameIcon = document.querySelector('.streak-icon');
  if (user.streak > 0) {
    flameIcon?.classList.add('streak-active');
    streakBadge?.classList.add('shimmer-effect');
  } else {
    flameIcon?.classList.remove('streak-active');
    streakBadge?.classList.remove('shimmer-effect');
  }

  // Set Level & XP
  if (userLevel) userLevel.textContent = user.level;
  
  if (xpBarFill) xpBarFill.style.width = `${user.xp}%`;
  if (xpText) xpText.textContent = `${user.xp} / 100 XP`;
  
  // Sound Icon state
  const soundIcon = document.getElementById('sound-icon');
  if (soundIcon) {
    if (isSoundEnabled()) {
      soundIcon.setAttribute('data-lucide', 'volume-2');
    } else {
      soundIcon.setAttribute('data-lucide', 'volume-x');
    }
  }
}

// 2. Render Categories in Sidebar & Modal Selector
function renderCategories() {
  const categories = getCategories();
  const tasks = getTasks();
  const listContainer = document.getElementById('categories-list');
  const selectElement = document.getElementById('task-category-select');
  
  if (!listContainer) return;
  listContainer.innerHTML = '';
  
  // Dynamic Option List for Form
  if (selectElement) {
    selectElement.innerHTML = `<option value="">-- ${t('categoryAll')} --</option>`;
  }

  categories.forEach(cat => {
    // Count active tasks in this category
    const catTasksCount = tasks.filter(t => t.categoryId === cat.id && !t.completed).length;
    const catName = getCategoryName(cat);
    
    // Add to Sidebar
    const item = document.createElement('div');
    item.className = `category-item ${selectedCategoryId === cat.id ? 'active-border' : ''}`;
    item.dataset.id = cat.id;
    
    // Check if default category to prevent deleting
    const isDefault = ['work', 'personal', 'health'].includes(cat.id);
    const deleteButtonHTML = !isDefault 
      ? `<button class="delete-category-btn" data-id="${cat.id}" title="Delete Category">
          <i data-lucide="trash-2"></i>
         </button>`
      : '';

    item.innerHTML = `
      <div class="category-info">
        <span class="category-color-dot" style="color: ${cat.color}; background-color: ${cat.color}"></span>
        <span class="category-name">${catName}</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px;">
        <span class="category-count">${catTasksCount}</span>
        ${deleteButtonHTML}
      </div>
    `;
    
    listContainer.appendChild(item);
    
    // Add option to Add Task Select dropdown
    if (selectElement) {
      const option = document.createElement('option');
      option.value = cat.id;
      option.textContent = catName;
      selectElement.appendChild(option);
    }
  });
}

// 3. Render Horizontal Filter Pills in Task Board
function renderFilters() {
  const container = document.getElementById('category-filter-pills');
  if (!container) return;
  container.innerHTML = '';
  
  // "All" Pill
  const allPill = document.createElement('button');
  allPill.className = `filter-pill ${selectedCategoryId === 'all' ? 'active' : ''}`;
  allPill.dataset.id = 'all';
  allPill.innerHTML = `<i data-lucide="grid"></i> <span>${t('categoryAll')}</span>`;
  container.appendChild(allPill);
  
  // Custom Category Pills
  const categories = getCategories();
  categories.forEach(cat => {
    const pill = document.createElement('button');
    pill.className = `filter-pill ${selectedCategoryId === cat.id ? 'active' : ''}`;
    pill.dataset.id = cat.id;
    pill.innerHTML = `
      <span class="category-color-dot" style="color: ${cat.color}; background-color: ${cat.color}; width: 6px; height: 6px;"></span>
      <span>${getCategoryName(cat)}</span>
    `;
    container.appendChild(pill);
  });
}

// 4. Filter and Render Tasks
function renderTasks() {
  const tasks = getTasks();
  const categories = getCategories();
  
  const activeList = document.getElementById('active-tasks-list');
  const completedList = document.getElementById('completed-tasks-list');
  
  if (!activeList || !completedList) return;
  
  activeList.innerHTML = '';
  completedList.innerHTML = '';
  
  // Filter Tasks by Time (Today vs Week)
  const todayStr = getLocalDateString();
  
  // Find date for 6 days from now (to cover a full rolling week)
  const weekLimitDate = new Date();
  weekLimitDate.setDate(weekLimitDate.getDate() + 6);
  const weekLimitStr = getLocalDateString(weekLimitDate);

  const timeFilteredTasks = tasks.filter(task => {
    if (!task.dueDate) return true; // Tasks without deadlines show up always
    
    if (activeView === 'today') {
      // Today View: scheduled for today or overdue
      return task.dueDate <= todayStr;
    } else {
      // Weekly View: scheduled up to next 7 days, or overdue
      return task.dueDate <= weekLimitStr;
    }
  });

  // Filter Tasks by Category Pill selection
  const categoryFilteredTasks = timeFilteredTasks.filter(task => {
    if (selectedCategoryId === 'all') return true;
    return task.categoryId === selectedCategoryId;
  });

  // Split into Active and Completed
  const activeTasks = categoryFilteredTasks.filter(t => !t.completed);
  const completedTasks = categoryFilteredTasks.filter(t => t.completed);

  // Update Counters
  const activeCounter = document.getElementById('active-task-count');
  const completedCounter = document.getElementById('completed-task-count');
  const totalXPEarnedLabel = document.getElementById('completed-xp-earned');
  
  if (activeCounter) activeCounter.textContent = activeTasks.length;
  if (completedCounter) completedCounter.textContent = completedTasks.length;
  
  // Calculate total XP earned from completed tasks shown
  let totalXPEarned = 0;
  completedTasks.forEach(task => {
    if (task.priority === 'low') totalXPEarned += 15;
    else if (task.priority === 'medium') totalXPEarned += 20;
    else if (task.priority === 'high') totalXPEarned += 30;
  });
  if (totalXPEarnedLabel) totalXPEarnedLabel.textContent = t('totalXPEarned', { xp: totalXPEarned });

  // Render Active List
  if (activeTasks.length === 0) {
    activeList.innerHTML = `
      <div class="empty-state">
        <i data-lucide="inbox"></i>
        <div class="empty-state-title">${t('emptyActiveTitle')}</div>
        <div class="empty-state-desc">${t('emptyActiveDesc')}</div>
      </div>
    `;
  } else {
    // Sort Active Tasks: Overdue first, then by priority (high > medium > low), then by date
    activeTasks.sort((a, b) => {
      // Overdue priority
      const aOverdue = a.dueDate && a.dueDate < todayStr;
      const bOverdue = b.dueDate && b.dueDate < todayStr;
      
      if (aOverdue && !bOverdue) return -1;
      if (!aOverdue && bOverdue) return 1;
      
      // Priority sorting
      const prioWeight = { high: 3, medium: 2, low: 1 };
      const weightDiff = prioWeight[b.priority] - prioWeight[a.priority];
      if (weightDiff !== 0) return weightDiff;
      
      // Date sorting
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });

    activeTasks.forEach(task => {
      const category = categories.find(c => c.id === task.categoryId);
      const isOverdue = task.dueDate && task.dueDate < todayStr;
      
      const card = createTaskCardMarkup(task, category, isOverdue);
      activeList.appendChild(card);
    });
  }

  // Render Completed List
  const completedWrapper = document.getElementById('completed-wrapper');
  if (completedTasks.length === 0) {
    completedWrapper?.classList.add('collapsed');
    completedList.innerHTML = `
      <div class="empty-state">
        <i data-lucide="check-circle-2"></i>
        <div class="empty-state-title">${t('emptyCompletedTitle')}</div>
        <div class="empty-state-desc">${t('emptyCompletedDesc')}</div>
      </div>
    `;
  } else {
    // Sort completed tasks by completion date/time (most recent first)
    completedTasks.sort((a, b) => b.id.localeCompare(a.id));
    
    completedTasks.forEach(task => {
      const category = categories.find(c => c.id === task.categoryId);
      const card = createTaskCardMarkup(task, category, false);
      completedList.appendChild(card);
    });
  }
}

// Generate the task card element
function createTaskCardMarkup(task, category, isOverdue) {
  const card = document.createElement('div');
  card.className = `task-card fade-slide-in ${task.completed ? 'completed' : ''}`;
  card.dataset.id = task.id;
  
  // Set priority color variable dynamically
  let priorityColor = 'var(--priority-low)';
  if (task.priority === 'medium') priorityColor = 'var(--priority-medium)';
  else if (task.priority === 'high') priorityColor = 'var(--priority-high)';
  card.style.setProperty('--priority-color', priorityColor);
  
  // XP badge value
  const xpValue = task.priority === 'low' ? 15 : task.priority === 'medium' ? 20 : 30;

  // Compile tags
  let tagsHTML = '';
  
  // Category Tag
  if (category) {
    tagsHTML += `
      <span class="task-tag" style="border-color: rgba(${hexToRgb(category.color)}, 0.2); background: rgba(${hexToRgb(category.color)}, 0.06); color: ${category.color}">
        <span class="category-color-dot" style="background-color: ${category.color}; width: 6px; height: 6px;"></span>
        ${getCategoryName(category)}
      </span>
    `;
  }

  // Deadline Tag
  if (task.dueDate && !task.completed) {
    const formattedD = formatDate(task.dueDate, task.dueTime);
    if (isOverdue) {
      tagsHTML += `
        <span class="task-tag tag-overdue">
          <i data-lucide="alert-triangle"></i>
          ${t('overdueTag')} (${formattedD})
        </span>
      `;
    } else {
      tagsHTML += `
        <span class="task-tag">
          <i data-lucide="clock"></i>
          ${formattedD}
        </span>
      `;
    }
  }

  // XP Reward Tag
  if (!task.completed) {
    tagsHTML += `
      <span class="task-tag" style="border-color: rgba(157, 78, 221, 0.2); background: rgba(157, 78, 221, 0.05); color: var(--accent-purple); font-weight: 700;">
        ${t('xpHintText', { xp: xpValue })}
      </span>
    `;
  }

  card.innerHTML = `
    <div class="checkbox-container">
      <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} aria-label="Complete task">
    </div>
    
    <div class="task-info-block">
      <div class="task-card-header">
        <h4 class="task-card-title">${escapeHTML(task.title)}</h4>
      </div>
      ${task.description ? `<p class="task-card-desc">${escapeHTML(task.description)}</p>` : ''}
      <div class="task-meta-tags">
        ${tagsHTML}
      </div>
    </div>

    <div class="task-actions">
      ${!task.completed ? `
        <button class="task-action-btn btn-edit" title="Edit Task">
          <i data-lucide="edit-3"></i>
        </button>
      ` : ''}
      <button class="task-action-btn btn-delete" title="Delete Task">
        <i data-lucide="trash-2"></i>
      </button>
    </div>
  `;

  return card;
}

// ==========================================
// INTERACTIVE EVENT LISTENERS
// ==========================================
function setupEventListeners() {
  
  // 1. Language Toggle
  const langBtn = document.getElementById('toggle-lang-btn');
  langBtn?.addEventListener('click', () => {
    playClickSound();
    const nextLang = getLanguage() === 'ru' ? 'en' : 'ru';
    setLanguage(nextLang);
    translatePage();
    updateUIStrings();
    showDailyQuote();
    renderAll();
  });

  // 2. Sound Toggle
  const soundBtn = document.getElementById('toggle-sound-btn');
  soundBtn?.addEventListener('click', () => {
    toggleSound();
    playClickSound();
    renderStats();
  });

  // 3. Switch Tabs (Today / Week)
  const tabToday = document.getElementById('tab-today');
  const tabWeek = document.getElementById('tab-week');
  
  tabToday?.addEventListener('click', () => {
    playClickSound();
    activeView = 'today';
    tabToday.classList.add('active');
    tabWeek?.classList.remove('active');
    renderTasks();
  });

  tabWeek?.addEventListener('click', () => {
    playClickSound();
    activeView = 'week';
    tabWeek.classList.add('active');
    tabToday?.classList.remove('active');
    renderTasks();
  });

  // 4. Category Filters Pill Row
  const pillsContainer = document.getElementById('category-filter-pills');
  pillsContainer?.addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    
    playClickSound();
    selectedCategoryId = pill.dataset.id;
    
    // Toggle active classes
    const pills = pillsContainer.querySelectorAll('.filter-pill');
    pills.forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    
    renderTasks();
  });

  // 5. Sidebar Categories List (filtering & deleting)
  const sidebarCatsList = document.getElementById('categories-list');
  sidebarCatsList?.addEventListener('click', (e) => {
    const deleteBtn = e.target.closest('.delete-category-btn');
    const catItem = e.target.closest('.category-item');
    
    if (deleteBtn) {
      e.stopPropagation(); // prevent triggering select
      const id = deleteBtn.dataset.id;
      
      if (confirm(t('confirmDeleteCategory'))) {
        playClickSound();
        deleteCategory(id);
        if (selectedCategoryId === id) {
          selectedCategoryId = 'all';
        }
        renderAll();
      }
      return;
    }
    
    if (catItem) {
      playClickSound();
      const id = catItem.dataset.id;
      selectedCategoryId = id;
      
      // Update the pill filter state
      const pillToSelect = document.querySelector(`.filter-pill[data-id="${id}"]`);
      if (pillToSelect) {
        const pills = document.querySelectorAll('.filter-pill');
        pills.forEach(p => p.classList.remove('active'));
        pillToSelect.classList.add('active');
        // Scroll filter view into sight if off screen
        pillToSelect.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
      
      renderTasks();
    }
  });

  // 6. Task Complete checkbox triggering & Action buttons
  setupTaskInteractionListeners();

  // 7. Modals Controls
  setupModalControls();
}

// Task checkbox clicking, editing, and deleting inside list
function setupTaskInteractionListeners() {
  const activeList = document.getElementById('active-tasks-list');
  const completedList = document.getElementById('completed-tasks-list');
  
  const handleTaskAction = (e) => {
    const card = e.target.closest('.task-card');
    if (!card) return;
    
    const taskId = card.dataset.id;
    
    // Checkbox clicked
    if (e.target.classList.contains('task-checkbox')) {
      const checkboxRect = e.target.getBoundingClientRect();
      const clickX = checkboxRect.left + checkboxRect.width / 2;
      const clickY = checkboxRect.top + checkboxRect.height / 2;
      
      // Trigger Completion animation on card
      card.classList.add('completing');
      
      setTimeout(() => {
        const result = toggleTaskComplete(taskId);
        if (!result) return;
        
        if (result.task.completed) {
          // Play satisfaction sound and emit sparks
          playCompleteSound();
          startCelebration(clickX, clickY);
          
          // Level Up float notification
          if (result.leveledUp) {
            triggerLevelUpAnimation(clickX, clickY);
          }
        } else {
          // Normal click sound for un-checking
          playClickSound();
        }
        
        renderAll();
      }, 200);
      return;
    }
    
    // Edit Button clicked
    const editBtn = e.target.closest('.btn-edit');
    if (editBtn) {
      playClickSound();
      openEditTaskModal(taskId);
      return;
    }
    
    // Delete Button clicked
    const deleteBtn = e.target.closest('.btn-delete');
    if (deleteBtn) {
      if (confirm(t('confirmDeleteTask'))) {
        playClickSound();
        deleteTask(taskId);
        renderAll();
      }
    }
  };

  activeList?.addEventListener('click', handleTaskAction);
  completedList?.addEventListener('click', handleTaskAction);
  
  // Completed Tasks Accordion toggle
  const completedToggle = document.getElementById('completed-toggle');
  const completedWrapper = document.getElementById('completed-wrapper');
  
  completedToggle?.addEventListener('click', () => {
    playClickSound();
    completedWrapper?.classList.toggle('collapsed');
  });
}

// Modal dialog actions and submit forms
function setupModalControls() {
  // Modals overlays
  const taskModal = document.getElementById('task-modal');
  const categoryModal = document.getElementById('category-modal');
  
  // Triggers
  const addTaskTrigger = document.getElementById('add-task-trigger');
  const addCatTrigger = document.getElementById('add-category-trigger');
  
  // Closers
  const taskClose = document.getElementById('task-modal-close');
  const taskCancel = document.getElementById('task-cancel-btn');
  const catClose = document.getElementById('category-modal-close');
  const catCancel = document.getElementById('category-cancel-btn');
  
  // 1. Open Add Task modal
  addTaskTrigger?.addEventListener('click', () => {
    playClickSound();
    openAddTaskModal();
  });

  // 2. Open Add Category modal
  addCatTrigger?.addEventListener('click', () => {
    playClickSound();
    categoryModal?.classList.add('active');
  });

  // 3. Close Modals helpers
  const closeTaskModal = () => {
    playClickSound();
    taskModal?.classList.remove('active');
  };
  
  const closeCatModal = () => {
    playClickSound();
    categoryModal?.classList.remove('active');
    document.getElementById('category-form')?.reset();
  };

  taskClose?.addEventListener('click', closeTaskModal);
  taskCancel?.addEventListener('click', closeTaskModal);
  
  catClose?.addEventListener('click', closeCatModal);
  catCancel?.addEventListener('click', closeCatModal);

  // Close when clicking outside content area
  [taskModal, categoryModal].forEach(modal => {
    modal?.addEventListener('mousedown', (e) => {
      if (e.target === modal) {
        if (modal === taskModal) closeTaskModal();
        else closeCatModal();
      }
    });
  });

  // Form Submissions
  // Task submit
  const taskForm = document.getElementById('task-form');
  taskForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    playClickSound();
    
    const title = document.getElementById('task-title-input').value.trim();
    const desc = document.getElementById('task-desc-input').value.trim();
    const catId = document.getElementById('task-category-select').value;
    const prio = document.getElementById('task-priority-select').value;
    const dDate = document.getElementById('task-date-input').value;
    const dTime = document.getElementById('task-time-input').value;
    
    if (isEditing && editingTaskId) {
      updateTask(editingTaskId, {
        title,
        description: desc,
        categoryId: catId || null,
        priority: prio,
        dueDate: dDate || null,
        dueTime: dTime || null
      });
    } else {
      addTask(title, desc, catId || null, prio, dDate || null, dTime || null);
    }
    
    taskModal?.classList.remove('active');
    renderAll();
  });

  // Category submit
  const catForm = document.getElementById('category-form');
  catForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    playClickSound();
    
    const name = document.getElementById('category-name-input').value.trim();
    
    // Get checked color radio button
    const checkedColorInput = document.querySelector('input[name="cat-color"]:checked');
    const color = checkedColorInput ? checkedColorInput.value : '#a855f7';
    
    const newCat = addCategory(name, color);
    if (!newCat) {
      alert("Category name already exists!");
      return;
    }
    
    closeCatModal();
    renderAll();
  });
}

// Prepare and open Task Modal for creating a new task
function openAddTaskModal() {
  isEditing = false;
  editingTaskId = null;
  
  // Set modal texts
  const titleEl = document.getElementById('task-modal-title');
  const submitBtnSpan = document.querySelector('#task-submit-btn span');
  
  if (titleEl) titleEl.textContent = t('modalAddTaskTitle');
  if (submitBtnSpan) submitBtnSpan.textContent = t('addTaskBtn');
  
  // Reset Form
  document.getElementById('task-form').reset();
  document.getElementById('task-id').value = '';
  
  // Set default date to today
  const dateInput = document.getElementById('task-date-input');
  if (dateInput) dateInput.value = getLocalDateString();
  
  // Open modal
  document.getElementById('task-modal').classList.add('active');
}

// Prepare and open Task Modal for editing an existing task
function openEditTaskModal(id) {
  const tasks = getTasks();
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  
  isEditing = true;
  editingTaskId = id;
  
  // Set modal texts
  const titleEl = document.getElementById('task-modal-title');
  const submitBtnSpan = document.querySelector('#task-submit-btn span');
  
  if (titleEl) titleEl.textContent = t('modalEditTaskTitle');
  if (submitBtnSpan) submitBtnSpan.textContent = t('btnSaveTask');
  
  // Populate Form Fields
  document.getElementById('task-id').value = task.id;
  document.getElementById('task-title-input').value = task.title;
  document.getElementById('task-desc-input').value = task.description || '';
  document.getElementById('task-category-select').value = task.categoryId || '';
  document.getElementById('task-priority-select').value = task.priority;
  document.getElementById('task-date-input').value = task.dueDate || '';
  document.getElementById('task-time-input').value = task.dueTime || '';
  
  // Open modal
  document.getElementById('task-modal').classList.add('active');
}

// ==========================================
// UTILITIES AND DECORATIONS
// ==========================================

// Translate attributes and placeholders dynamically
function updateUIStrings() {
  // Setup standard placeholders
  const titleInput = document.getElementById('task-title-input');
  const descInput = document.getElementById('task-desc-input');
  const catInput = document.getElementById('category-name-input');
  
  if (titleInput) titleInput.setAttribute('placeholder', getLanguage() === 'ru' ? 'Например: Сделать зарядку' : 'e.g. Morning Workout');
  if (descInput) descInput.setAttribute('placeholder', getLanguage() === 'ru' ? 'Дополнительные детали...' : 'Additional details...');
  if (catInput) catInput.setAttribute('placeholder', getLanguage() === 'ru' ? 'Работа, Спорт...' : 'Work, Sports...');
}

// Show quote of the day based on day of year
function showDailyQuote() {
  const quoteText = document.getElementById('motivational-quote');
  const quoteAuthor = document.getElementById('motivational-author');
  
  if (!quoteText || !quoteAuthor) return;
  
  const lang = getLanguage();
  const quotesList = QUOTES[lang] || QUOTES['en'];
  
  // Get index based on current day of year
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now - start;
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  
  const quoteIndex = dayOfYear % quotesList.length;
  const quote = quotesList[quoteIndex];
  
  quoteText.textContent = quote.text;
  quoteAuthor.textContent = quote.author;
}

// Trigger floating level up text animation and sound
function triggerLevelUpAnimation(x, y) {
  // Play triumphant sound
  playLevelUpSound();
  
  // Create animated floating element
  const levelUpText = document.createElement('div');
  levelUpText.className = 'level-up-float';
  levelUpText.textContent = t('levelUpAlert');
  
  // Absolute positioning near checkbox or center screen if mobile
  const screenX = x !== undefined ? x : window.innerWidth / 2;
  const screenY = y !== undefined ? y : window.innerHeight / 3;
  
  levelUpText.style.left = `${screenX - 100}px`; // center width
  levelUpText.style.top = `${screenY - 30}px`;
  
  document.body.appendChild(levelUpText);
  
  // Cleanup after animation finishes (2s)
  setTimeout(() => {
    levelUpText.remove();
  }, 2000);
}

// Helper to escape HTML characters
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Helper to convert hex colors to rgb for rgba transparency styles
function hexToRgb(hex) {
  // Remove hash if exists
  hex = hex.replace('#', '');
  
  // Parse r, g, b
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  
  return `${r}, ${g}, ${b}`;
}
