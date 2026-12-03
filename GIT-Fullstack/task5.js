// ---------- Constants & state ----------
const TASKS_KEY = 'focusboard_tasks';
const THEME_KEY = 'focusboard_theme';

const form = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const prioritySelect = document.getElementById('priority-select');
const filterBar = document.getElementById('filter-bar');
const taskList = document.getElementById('task-list');
const counter = document.getElementById('task-counter');
const clearBtn = document.getElementById('clear-completed');
const themeToggle = document.getElementById('theme-toggle');

let tasks = loadTasks();
let currentFilter = 'all';

// ---------- Persistence ----------
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(TASKS_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (err) {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  } catch (err) {
    console.error('Could not save tasks:', err);
  }
}

// ---------- Rendering (textContent only: XSS-safe) ----------
function renderTasks() {
  taskList.innerHTML = ''; // clearing only; no user data is ever inserted via innerHTML

  const visible = tasks.filter(t => {
    if (currentFilter === 'active') return !t.completed;
    if (currentFilter === 'completed') return t.completed;
    return true;
  });

  if (visible.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = tasks.length === 0
      ? 'No tasks yet. Add one above.'
      : 'No tasks match this filter.';
    taskList.appendChild(empty);
  }

  visible.forEach(task => taskList.appendChild(createTaskElement(task)));

  const left = tasks.filter(t => !t.completed).length;
  counter.textContent = `${left} ${left === 1 ? 'task' : 'tasks'} remaining`;
}

function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = `task-item priority-${task.priority}${task.completed ? ' completed' : ''}`;
  li.dataset.id = task.id;

  const check = document.createElement('input');
  check.type = 'checkbox';
  check.className = 'task-check';
  check.checked = task.completed;
  check.setAttribute('aria-label', 'Mark task complete');
  check.addEventListener('change', () => toggleTask(task.id));

  const text = document.createElement('span');
  text.className = 'task-text';
  text.textContent = task.text;
  text.addEventListener('dblclick', () => startEdit(task.id, text));

  const pill = document.createElement('span');
  pill.className = 'pill';
  pill.textContent = task.priority;

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'delete-btn';
  del.textContent = '✕';
  del.setAttribute('aria-label', 'Delete task');
  del.addEventListener('click', () => deleteTask(task.id));

  li.append(check, text, pill, del);
  return li;
}

// ---------- Actions ----------
function addTask(text, priority) {
  tasks.push({ id: Date.now(), text, priority, completed: false });
  saveTasks();
  renderTasks();
}

function toggleTask(id) {
  tasks = tasks.map(t => (t.id === id ? { ...t, completed: !t.completed } : t));
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
}

function startEdit(id, textEl) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-edit';
  input.value = task.text;
  textEl.replaceWith(input);
  input.focus();
  input.select();

  let done = false;
  const finish = commit => {
    if (done) return;
    done = true;
    const value = input.value.trim();
    if (commit && value) {
      tasks = tasks.map(t => (t.id === id ? { ...t, text: value } : t));
      saveTasks();
    }
    renderTasks();
  };

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') finish(true);
    else if (e.key === 'Escape') finish(false);
  });
  input.addEventListener('blur', () => finish(true));
}

// ---------- Events ----------
form.addEventListener('submit', e => {
  e.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;
  addTask(text, prioritySelect.value);
  form.reset(); // priority returns to its default "medium"
  taskInput.focus();
});

filterBar.addEventListener('click', e => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;
  currentFilter = btn.dataset.filter;
  filterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b === btn));
  renderTasks();
});

clearBtn.addEventListener('click', () => {
  tasks = tasks.filter(t => !t.completed);
  saveTasks();
  renderTasks();
});

// ---------- Theme ----------
function applyTheme(theme) {
  const dark = theme === 'dark';
  document.body.classList.toggle('dark-theme', dark);
  themeToggle.textContent = dark ? '☀ Light Mode' : '🌙 Dark Mode';
}

themeToggle.addEventListener('click', () => {
  const dark = !document.body.classList.contains('dark-theme');
  applyTheme(dark ? 'dark' : 'light');
  try {
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  } catch (err) {
    console.error('Could not save theme:', err);
  }
});

// ---------- Init ----------
let savedTheme = 'light';
try {
  savedTheme = localStorage.getItem(THEME_KEY) || 'light';
} catch (err) { /* storage unavailable */ }
applyTheme(savedTheme);
renderTasks();