/* ==========================================
   LOCALIZATION.JS - Language Dictionary & Core
   ========================================== */

export const TRANSLATIONS = {
  ru: {
    // Header
    appTitle: "LevelUp Focus",
    streakDays: "дней",
    levelShort: "Ур.",
    streakTooltip: "Серия активности! Выполняйте задачи каждый день.",
    xpTooltip: "Очки опыта (XP). Набирайте 100 XP для повышения уровня!",
    soundTooltip: "Включить/выключить звуки",
    langTooltip: "Переключить язык (RU/EN)",
    
    // Sidebar
    categoriesTitle: "Категории",
    analyticsTitle: "Аналитика",
    legendCompleted: "Выполнено",
    motivationTag: "Мотивация дня",
    
    // Main Board
    tabToday: "На сегодня",
    tabWeek: "На неделю",
    addTaskBtn: "Новая задача",
    activeTasksTitle: "Текущие задачи",
    completedTasksTitle: "Выполненные задачи",
    
    // Modals
    modalAddTaskTitle: "Создать задачу",
    modalEditTaskTitle: "Редактировать задачу",
    modalAddCategoryTitle: "Создать категорию",
    labelTitle: "Название задачи *",
    labelDesc: "Описание",
    labelCategory: "Категория",
    labelPriority: "Приоритет",
    priorityLow: "Низкий",
    priorityMedium: "Средний",
    priorityHigh: "Высокий",
    labelDeadlineDate: "Срок (Дата)",
    labelDeadlineTime: "Время",
    btnCancel: "Отмена",
    btnSaveTask: "Сохранить",
    labelCategoryName: "Название категории *",
    labelCategoryColor: "Цвет категории",
    btnSaveCategory: "Создать",
    
    // Dynamic text generated in JS
    emptyActiveTitle: "Нет текущих задач",
    emptyActiveDesc: "Нажмите «Новая задача» выше, чтобы запланировать свой день!",
    emptyCompletedTitle: "Нет выполненных задач",
    emptyCompletedDesc: "Выполненные задачи появятся здесь после завершения.",
    categoryAll: "Все",
    overdueTag: "Просрочено!",
    dueTodayTag: "Сегодня",
    dueTomorrowTag: "Завтра",
    daysRemainingTag: "осталось {n} дн.",
    daysOverdueTag: "просрочено на {n} дн.",
    xpHintText: "+{xp} XP за выполнение",
    totalXPEarned: "+{xp} XP всего",
    levelUpAlert: "НОВЫЙ УРОВЕНЬ!",
    confirmDeleteCategory: "Вы уверены, что хотите удалить эту категорию? Все её задачи станут неклассифицированными.",
    confirmDeleteTask: "Удалить эту задачу?",
    defaultCategoryWork: "Работа",
    defaultCategoryPersonal: "Личное",
    defaultCategoryHealth: "Здоровье"
  },
  en: {
    // Header
    appTitle: "LevelUp Focus",
    streakDays: "days",
    levelShort: "Lvl.",
    streakTooltip: "Activity streak! Complete tasks daily to keep it up.",
    xpTooltip: "Experience points (XP). Earn 100 XP to level up!",
    soundTooltip: "Toggle sound effects",
    langTooltip: "Change language (RU/EN)",
    
    // Sidebar
    categoriesTitle: "Categories",
    analyticsTitle: "Analytics",
    legendCompleted: "Completed",
    motivationTag: "Daily Motivation",
    
    // Main Board
    tabToday: "Today",
    tabWeek: "This Week",
    addTaskBtn: "New Task",
    activeTasksTitle: "Current Tasks",
    completedTasksTitle: "Completed Tasks",
    
    // Modals
    modalAddTaskTitle: "Create Task",
    modalEditTaskTitle: "Edit Task",
    modalAddCategoryTitle: "Create Category",
    labelTitle: "Task Title *",
    labelDesc: "Description",
    labelCategory: "Category",
    labelPriority: "Priority",
    priorityLow: "Low",
    priorityMedium: "Medium",
    priorityHigh: "High",
    labelDeadlineDate: "Deadline Date",
    labelDeadlineTime: "Time",
    btnCancel: "Cancel",
    btnSaveTask: "Save",
    labelCategoryName: "Category Name *",
    labelCategoryColor: "Category Color",
    btnSaveCategory: "Create",
    
    // Dynamic text generated in JS
    emptyActiveTitle: "No current tasks",
    emptyActiveDesc: "Click 'New Task' above to start scheduling your day!",
    emptyCompletedTitle: "No completed tasks",
    emptyCompletedDesc: "Completed tasks will be shown here.",
    categoryAll: "All",
    overdueTag: "Overdue!",
    dueTodayTag: "Today",
    dueTomorrowTag: "Tomorrow",
    daysRemainingTag: "{n}d left",
    daysOverdueTag: "{n}d overdue",
    xpHintText: "+{xp} XP on completion",
    totalXPEarned: "+{xp} XP total",
    levelUpAlert: "LEVEL UP!",
    confirmDeleteCategory: "Are you sure you want to delete this category? All its tasks will become uncategorized.",
    confirmDeleteTask: "Delete this task?",
    defaultCategoryWork: "Work",
    defaultCategoryPersonal: "Personal",
    defaultCategoryHealth: "Health"
  }
};

// Current active language code
let currentLanguage = localStorage.getItem("levelup_lang") || "ru";

// Get translations helper
export function t(key, params = {}) {
  let text = TRANSLATIONS[currentLanguage][key] || TRANSLATIONS["en"][key] || key;
  
  // Replace params
  Object.keys(params).forEach(paramKey => {
    text = text.replace(`{${paramKey}}`, params[paramKey]);
  });
  
  return text;
}

// Set current language and save to storage
export function setLanguage(lang) {
  if (TRANSLATIONS[lang]) {
    currentLanguage = lang;
    localStorage.setItem("levelup_lang", lang);
    document.documentElement.setAttribute("lang", lang);
  }
}

// Get active language
export function getLanguage() {
  return currentLanguage;
}

// Translate all elements with 'data-i18n' attributes
export function translatePage() {
  // Translate static text content
  const elements = document.querySelectorAll("[data-i18n]");
  elements.forEach(el => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });

  // Translate placeholders
  const inputs = document.querySelectorAll("input[data-i18n-placeholder], textarea[data-i18n-placeholder]");
  inputs.forEach(el => {
    const key = el.getAttribute("data-i18n-placeholder");
    el.setAttribute("placeholder", t(key));
  });

  // Translate tooltips
  const tooltipped = document.querySelectorAll("[data-i18n-tooltip]");
  tooltipped.forEach(el => {
    const key = el.getAttribute("data-i18n-tooltip");
    el.setAttribute("data-i18n-tooltip", t(key));
  });

  // Update button language display
  const langBtn = document.getElementById("toggle-lang-btn");
  if (langBtn) {
    langBtn.textContent = currentLanguage === "ru" ? "EN" : "RU";
  }
}

// Format date relative to current locale
export function formatDate(dateString, timeString) {
  if (!dateString) return "";
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const targetDate = new Date(dateString);
  targetDate.setHours(0, 0, 0, 0);
  
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  let dateText = "";
  
  if (diffDays === 0) {
    dateText = t("dueTodayTag");
  } else if (diffDays === 1) {
    dateText = t("dueTomorrowTag");
  } else {
    // Format full date in locale
    const options = { month: 'short', day: 'numeric' };
    dateText = targetDate.toLocaleDateString(currentLanguage === "ru" ? "ru-RU" : "en-US", options);
  }
  
  if (timeString) {
    dateText += ` ${timeString}`;
  }
  
  return dateText;
}
