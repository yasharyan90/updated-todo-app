(function () {
  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  const els = {
    monthLabel: document.getElementById("cal-month-label"),
    grid: document.getElementById("calendar-grid"),
    prevBtn: document.getElementById("cal-prev"),
    nextBtn: document.getElementById("cal-next"),
    todayBtn: document.getElementById("cal-today"),
    dayTitle: document.getElementById("cal-day-title"),
    dayForm: document.getElementById("cal-day-form"),
    dayInput: document.getElementById("cal-day-input"),
    dayTodos: document.getElementById("cal-day-todos"),
    dayHistory: document.getElementById("cal-day-history"),
  };

  const today = new Date();
  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth(); // 0-indexed
  let selectedKey = toKey(today);

  function toKey(date) {
    return window.todoApp.toDateKey(date);
  }

  function keyToDate(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function isSameKey(a, b) {
    return a === b;
  }

  function getTodosForKey(key) {
    return window.todoApp.getTodos().filter((t) => {
      const due = t.dueDate || (t.createdAt ? toKey(new Date(t.createdAt)) : null);
      return due === key;
    });
  }

  function getHistoryForKey(key) {
    return window.todoApp.getHistory().filter((h) => {
      if (!h.timestamp) return false;
      return toKey(new Date(h.timestamp)) === key;
    });
  }

  function countsForKey(key) {
    const dayTodos = getTodosForKey(key);
    const dayHistory = getHistoryForKey(key);
    return {
      total: dayTodos.length,
      active: dayTodos.filter((t) => !t.completed).length,
      hasHistory: dayHistory.length > 0,
    };
  }

  function formatDayTitle(key) {
    const date = keyToDate(key);
    const isToday = isSameKey(key, toKey(new Date()));
    const label = date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
    });
    return isToday ? `Today · ${label}` : label;
  }

  function renderGrid() {
    els.monthLabel.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
    els.grid.innerHTML = "";

    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = firstOfMonth.getDay(); // 0 = Sunday
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();
    const todayKey = toKey(new Date());

    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - startOffset + 1;
      let cellDate, otherMonth;

      if (dayNum < 1) {
        cellDate = new Date(viewYear, viewMonth - 1, daysInPrevMonth + dayNum);
        otherMonth = true;
      } else if (dayNum > daysInMonth) {
        cellDate = new Date(viewYear, viewMonth + 1, dayNum - daysInMonth);
        otherMonth = true;
      } else {
        cellDate = new Date(viewYear, viewMonth, dayNum);
        otherMonth = false;
      }

      const key = toKey(cellDate);
      const counts = countsForKey(key);

      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cal-cell";
      if (otherMonth) cell.classList.add("cal-cell--muted");
      if (key === todayKey) cell.classList.add("cal-cell--today");
      if (key === selectedKey) cell.classList.add("cal-cell--selected");
      cell.dataset.key = key;

      const dots = [];
      if (counts.active > 0) dots.push(`<span class="cal-dot cal-dot--active"></span>`);
      else if (counts.total > 0) dots.push(`<span class="cal-dot cal-dot--done"></span>`);
      if (counts.hasHistory) dots.push(`<span class="cal-dot cal-dot--history"></span>`);

      cell.innerHTML = `
        <span class="cal-cell-num">${cellDate.getDate()}</span>
        <span class="cal-cell-dots">${dots.join("")}</span>
      `;

      cell.addEventListener("click", () => {
        selectedKey = key;
        if (otherMonth) {
          viewYear = cellDate.getFullYear();
          viewMonth = cellDate.getMonth();
        }
        renderGrid();
        renderDayPanel();
      });

      els.grid.appendChild(cell);
    }
  }

  function renderDayPanel() {
    els.dayTitle.textContent = formatDayTitle(selectedKey);

    const dayTodos = getTodosForKey(selectedKey);
    const dayHistory = getHistoryForKey(selectedKey);
    const { escapeHtml, formatTimestamp } = window.todoApp;

    if (dayTodos.length === 0) {
      els.dayTodos.innerHTML = `<li class="empty-state">No todos for this day.</li>`;
    } else {
      els.dayTodos.innerHTML = "";
      dayTodos.forEach((todo) => {
        const li = document.createElement("li");
        li.className = `todo-item${todo.completed ? " completed" : ""}`;
        li.dataset.id = todo.id;
        li.innerHTML = `
          <input type="checkbox" ${todo.completed ? "checked" : ""} aria-label="Toggle todo">
          <div class="todo-content">
            <span class="todo-text">${escapeHtml(todo.text)}</span>
          </div>
          <button type="button" class="delete-btn" aria-label="Delete todo">&times;</button>
        `;
        els.dayTodos.appendChild(li);
      });
    }

    const ACTION_LABELS = {
      added: "Added",
      completed: "Completed",
      uncompleted: "Reopened",
      deleted: "Deleted",
      cleared: "Cleared",
    };

    if (dayHistory.length === 0) {
      els.dayHistory.innerHTML = `<li class="empty-state">No activity on this day.</li>`;
    } else {
      els.dayHistory.innerHTML = "";
      dayHistory.forEach((entry) => {
        const li = document.createElement("li");
        li.className = `history-item history-${entry.type}`;
        li.innerHTML = `
          <span class="history-badge">${ACTION_LABELS[entry.type] || entry.type}</span>
          <div class="history-content">
            <span class="history-text">${escapeHtml(entry.text)}</span>
            <time class="history-time" datetime="${entry.timestamp}">${formatTimestamp(entry.timestamp)}</time>
          </div>
        `;
        els.dayHistory.appendChild(li);
      });
    }
  }

  els.dayTodos.addEventListener("click", (e) => {
    const item = e.target.closest(".todo-item");
    if (!item) return;
    const id = item.dataset.id;
    const todos = window.todoApp.getTodos();

    if (e.target.matches('input[type="checkbox"]')) {
      const todo = todos.find((t) => t.id === id);
      if (todo) {
        todo.completed = e.target.checked;
        window.todoApp.logHistory(todo.completed ? "completed" : "uncompleted", todo.text);
        window.todoApp.saveTodos();
        renderGrid();
        renderDayPanel();
      }
    }

    if (e.target.closest(".delete-btn")) {
      const todo = todos.find((t) => t.id === id);
      if (todo) {
        window.todoApp.logHistory("deleted", todo.text);
      }
      window.todoApp.setTodos(todos.filter((t) => t.id !== id));
      window.todoApp.saveTodos();
      renderGrid();
      renderDayPanel();
    }
  });

  els.dayForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = els.dayInput.value.trim();
    if (!text) return;

    const todos = window.todoApp.getTodos();
    todos.unshift({
      id: window.todoApp.createId(),
      text,
      completed: false,
      createdAt: new Date().toISOString(),
      dueDate: selectedKey,
    });
    window.todoApp.setTodos(todos);
    window.todoApp.logHistory("added", text);
    window.todoApp.saveTodos();

    els.dayInput.value = "";
    els.dayInput.focus();
    renderGrid();
    renderDayPanel();
  });

  els.prevBtn.addEventListener("click", () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderGrid();
  });

  els.nextBtn.addEventListener("click", () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderGrid();
  });

  els.todayBtn.addEventListener("click", () => {
    const now = new Date();
    viewYear = now.getFullYear();
    viewMonth = now.getMonth();
    selectedKey = toKey(now);
    renderGrid();
    renderDayPanel();
  });

  window.renderCalendarView = function () {
    renderGrid();
    renderDayPanel();
  };
})();
