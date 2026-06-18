const STORAGE_KEY = "todos";
const HISTORY_KEY = "todo-history";
const MAX_HISTORY = 100;

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const footer = document.getElementById("footer");
const itemsLeft = document.getElementById("items-left");
const clearCompletedBtn = document.getElementById("clear-completed");
const filterBtns = document.querySelectorAll(".filter-btn");
const viewTabs = document.querySelectorAll(".view-tab");
const todosView = document.getElementById("todos-view");
const historyView = document.getElementById("history-view");
const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history");

let todos = loadTodos();
let history = loadHistory();
let filter = "all";
let view = "todos";

const ACTION_LABELS = {
  added: "Added",
  completed: "Completed",
  uncompleted: "Reopened",
  deleted: "Deleted",
  cleared: "Cleared",
};

function loadFromStorage(key) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function loadTodos() {
  return loadFromStorage(STORAGE_KEY);
}

function loadHistory() {
  return loadFromStorage(HISTORY_KEY);
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function createId() {
  return crypto.randomUUID();
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function logHistory(type, text) {
  history.unshift({
    id: createId(),
    type,
    text,
    timestamp: new Date().toISOString(),
  });

  if (history.length > MAX_HISTORY) {
    history = history.slice(0, MAX_HISTORY);
  }

  saveHistory();
}

function getFilteredTodos() {
  if (filter === "active") return todos.filter((t) => !t.completed);
  if (filter === "completed") return todos.filter((t) => t.completed);
  return todos;
}

function formatTimestamp(iso) {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    hour: "numeric",
    minute: "2-digit",
  });
}

function renderTodos() {
  const filtered = getFilteredTodos();
  const activeCount = todos.filter((t) => !t.completed).length;

  list.innerHTML = "";

  if (filtered.length === 0) {
    const message =
      todos.length === 0
        ? "No todos yet. Add one above!"
        : filter === "active"
          ? "No active todos."
          : "No completed todos.";
    list.innerHTML = `<li class="empty-state">${message}</li>`;
  } else {
    filtered.forEach((todo) => {
      const li = document.createElement("li");
      li.className = `todo-item${todo.completed ? " completed" : ""}`;
      li.dataset.id = todo.id;

      const meta = todo.createdAt
        ? `<span class="todo-meta">${formatTimestamp(todo.createdAt)}</span>`
        : "";

      li.innerHTML = `
        <input type="checkbox" ${todo.completed ? "checked" : ""} aria-label="Toggle todo">
        <div class="todo-content">
          <span class="todo-text">${escapeHtml(todo.text)}</span>
          ${meta}
        </div>
        <button type="button" class="delete-btn" aria-label="Delete todo">&times;</button>
      `;

      list.appendChild(li);
    });
  }

  footer.hidden = todos.length === 0;
  itemsLeft.textContent = `${activeCount} item${activeCount === 1 ? "" : "s"} left`;
  clearCompletedBtn.hidden = !todos.some((t) => t.completed);
}

function renderHistory() {
  historyList.innerHTML = "";

  if (history.length === 0) {
    historyList.innerHTML = `<li class="empty-state">No activity yet. Your actions will appear here.</li>`;
    clearHistoryBtn.hidden = true;
    return;
  }

  clearHistoryBtn.hidden = false;

  history.forEach((entry) => {
    const li = document.createElement("li");
    li.className = `history-item history-${entry.type}`;

    li.innerHTML = `
      <span class="history-badge">${ACTION_LABELS[entry.type]}</span>
      <div class="history-content">
        <span class="history-text">${escapeHtml(entry.text)}</span>
        <time class="history-time" datetime="${entry.timestamp}">${formatTimestamp(entry.timestamp)}</time>
      </div>
    `;

    historyList.appendChild(li);
  });
}

const focusView = document.getElementById("focus-view");
const calendarView = document.getElementById("calendar-view");

function render() {
  if (view === "history") {
    renderHistory();
  } else if (view === "calendar") {
    if (typeof window.renderCalendarView === "function") {
      window.renderCalendarView();
    }
  } else if (view === "focus") {
    if (typeof window.initFocusView === "function") {
      window.initFocusView();
    }
  } else {
    renderTodos();
  }
}

function switchView(nextView) {
  view = nextView;
  viewTabs.forEach((tab) => {
    const isActive = tab.dataset.view === view;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-selected", isActive);
  });
  todosView.hidden = view !== "todos";
  historyView.hidden = view !== "history";
  calendarView.hidden = view !== "calendar";
  focusView.hidden = view !== "focus";
  render();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  const now = new Date();
  todos.unshift({
    id: createId(),
    text,
    completed: false,
    createdAt: now.toISOString(),
    dueDate: toDateKey(now),
  });
  logHistory("added", text);
  saveTodos();
  render();
  input.value = "";
  input.focus();
});

list.addEventListener("click", (e) => {
  const item = e.target.closest(".todo-item");
  if (!item) return;

  const id = item.dataset.id;

  if (e.target.matches('input[type="checkbox"]')) {
    const todo = todos.find((t) => t.id === id);
    if (todo) {
      todo.completed = e.target.checked;
      logHistory(todo.completed ? "completed" : "uncompleted", todo.text);
      saveTodos();
      render();
    }
  }

  if (e.target.closest(".delete-btn")) {
    const todo = todos.find((t) => t.id === id);
    if (todo) {
      logHistory("deleted", todo.text);
    }
    todos = todos.filter((t) => t.id !== id);
    saveTodos();
    render();
  }
});

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filter = btn.dataset.filter;
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    render();
  });
});

viewTabs.forEach((tab) => {
  tab.addEventListener("click", () => switchView(tab.dataset.view));
});

clearCompletedBtn.addEventListener("click", () => {
  const completed = todos.filter((t) => t.completed);
  if (completed.length === 0) return;

  const summary =
    completed.length === 1
      ? completed[0].text
      : `${completed.length} completed todos`;

  logHistory("cleared", summary);
  todos = todos.filter((t) => !t.completed);
  saveTodos();
  render();
});

clearHistoryBtn.addEventListener("click", () => {
  if (history.length === 0) return;
  if (!confirm("Clear all history? This cannot be undone.")) return;

  history = [];
  saveHistory();
  render();
});

switchView("todos");

window.todoApp = {
  getTodos: () => todos,
  setTodos: (next) => {
    todos = next;
  },
  getHistory: () => history,
  createId,
  toDateKey,
  logHistory,
  saveTodos,
  saveHistory,
  escapeHtml,
  formatTimestamp,
  renderTodos,
  renderHistory,
};
