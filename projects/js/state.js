/* ==========================================
   STATE.JS - Application State & LocalStorage
   ========================================== */

import { t } from './localization.js';

// Default categories configuration
const DEFAULT_CATEGORIES = [
  { id: 'work', name: 'Work', nameKey: 'defaultCategoryWork', color: '#a855f7' },
  { id: 'personal', name: 'Personal', nameKey: 'defaultCategoryPersonal', color: '#00f0ff' },
  { id: 'health', name: 'Health', nameKey: 'defaultCategoryHealth', color: '#10b981' }
];

// In-memory state structure
let state = {
  tasks: [],
  categories: [],
  user: {
    xp: 0,
    level: 1,
    streak: 0,
    lastActiveDate: null, // YYYY-MM-DD
  },
  soundEnabled: true
};

// Retrieve a date string in local timezone (YYYY-MM-DD)
export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Load state from LocalStorage or initialize defaults
export function loadState() {
  try {
    const savedState = localStorage.getItem('levelup_state');
    if (savedState) {
      state = JSON.parse(savedState);
    } else {
      // Setup defaults
      state.categories = [...DEFAULT_CATEGORIES];
      state.tasks = [];
      state.user = { xp: 0, level: 1, streak: 0, lastActiveDate: null };
      state.soundEnabled = true;
      saveState();
    }
  } catch (e) {
    console.error("Failed to load state from localStorage:", e);
  }
  
  // Verify streak integrity on load
  checkStreakIntegrity();
  return state;
}

// Save state to LocalStorage
export function saveState() {
  try {
    localStorage.setItem('levelup_state', JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save state to localStorage:", e);
  }
}

// Getters
export function getTasks() { return state.tasks; }
export function getCategories() { return state.categories; }
export function getUser() { return state.user; }
export function isSoundEnabled() { return state.soundEnabled; }

// Toggle sound setting
export function toggleSound() {
  state.soundEnabled = !state.soundEnabled;
  saveState();
  return state.soundEnabled;
}

// Streak Calculation Logic
function checkStreakIntegrity() {
  if (!state.user.lastActiveDate) return;
  
  const todayStr = getLocalDateString();
  const lastActiveStr = state.user.lastActiveDate;
  
  if (todayStr === lastActiveStr) return; // Streak is active for today
  
  // Calculate difference in days
  const today = new Date(todayStr);
  const lastActive = new Date(lastActiveStr);
  const diffTime = Math.abs(today - lastActive);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  // If user missed a whole day, reset streak to 0
  if (diffDays > 1) {
    state.user.streak = 0;
    saveState();
  }
}

function updateStreakAfterCompletion() {
  const todayStr = getLocalDateString();
  const lastActiveStr = state.user.lastActiveDate;
  
  if (!lastActiveStr) {
    // First task ever
    state.user.streak = 1;
  } else if (todayStr !== lastActiveStr) {
    const today = new Date(todayStr);
    const lastActive = new Date(lastActiveStr);
    const diffTime = Math.abs(today - lastActive);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      // Completed consecutive day! Increment streak
      state.user.streak += 1;
    } else if (diffDays > 1) {
      // Broke streak, reset to 1
      state.user.streak = 1;
    }
  }
  
  state.user.lastActiveDate = todayStr;
  saveState();
}

// Add experience points and handle levels
export function addXP(amount) {
  let leveledUp = false;
  const oldLevel = state.user.level;
  
  state.user.xp += amount;
  
  // 100 XP per level-up
  while (state.user.xp >= 100) {
    state.user.xp -= 100;
    state.user.level += 1;
    leveledUp = true;
  }
  
  // If XP goes negative (uncompleting tasks)
  while (state.user.xp < 0) {
    if (state.user.level > 1) {
      state.user.level -= 1;
      state.user.xp += 100;
    } else {
      state.user.xp = 0;
      break;
    }
  }
  
  saveState();
  return { leveledUp, oldLevel, newLevel: state.user.level };
}

// Tasks Operations
export function addTask(title, description, categoryId, priority, dueDate, dueTime) {
  const newTask = {
    id: Date.now().toString(),
    title,
    description,
    categoryId,
    priority, // 'low' | 'medium' | 'high'
    dueDate, // YYYY-MM-DD
    dueTime, // HH:MM
    completed: false,
    completedDate: null
  };
  
  state.tasks.push(newTask);
  saveState();
  return newTask;
}

export function updateTask(id, updatedFields) {
  const taskIndex = state.tasks.findIndex(t => t.id === id);
  if (taskIndex !== -1) {
    state.tasks[taskIndex] = { ...state.tasks[taskIndex], ...updatedFields };
    saveState();
    return state.tasks[taskIndex];
  }
  return null;
}

export function deleteTask(id) {
  const initialLength = state.tasks.length;
  state.tasks = state.tasks.filter(t => t.id !== id);
  const success = state.tasks.length < initialLength;
  if (success) saveState();
  return success;
}

export function toggleTaskComplete(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return null;
  
  task.completed = !task.completed;
  
  let xpAwarded = 0;
  if (task.completed) {
    task.completedDate = getLocalDateString();
    
    // XP mapping: low = 15, medium = 20, high = 30
    if (task.priority === 'low') xpAwarded = 15;
    else if (task.priority === 'medium') xpAwarded = 20;
    else if (task.priority === 'high') xpAwarded = 30;
    
    updateStreakAfterCompletion();
  } else {
    task.completedDate = null;
    
    // Deduct XP
    if (task.priority === 'low') xpAwarded = -15;
    else if (task.priority === 'medium') xpAwarded = -20;
    else if (task.priority === 'high') xpAwarded = -30;
  }
  
  const xpResult = addXP(xpAwarded);
  saveState();
  
  return {
    task,
    xpAwarded,
    leveledUp: xpResult.leveledUp,
    level: xpResult.newLevel
  };
}

// Categories Operations
export function addCategory(name, color) {
  // Check duplicates
  const exists = state.categories.some(c => c.name.toLowerCase() === name.toLowerCase());
  if (exists) return null;
  
  const newCategory = {
    id: Date.now().toString(),
    name,
    color
  };
  
  state.categories.push(newCategory);
  saveState();
  return newCategory;
}

export function deleteCategory(id) {
  // Prevent deleting default categories if they are locked, or let them delete and reassign tasks
  // Unassign tasks with this category
  state.tasks.forEach(t => {
    if (t.categoryId === id) {
      t.categoryId = null;
    }
  });
  
  const initialLength = state.categories.length;
  state.categories = state.categories.filter(c => c.id !== id);
  
  const success = state.categories.length < initialLength;
  if (success) saveState();
  return success;
}

// Resolve category name (handles translated defaults)
export function getCategoryName(category) {
  if (!category) return '';
  if (category.nameKey) {
    return t(category.nameKey);
  }
  return category.name;
}
