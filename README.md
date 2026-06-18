# Todos

A minimal, fast todo app that runs entirely in the browser. No build step, no backend, no signup — open `index.html` and go. Includes a calendar view for date-wise planning, an activity history log, and a built-in focus timer/stopwatch.

## Features

**Todos**
Add, complete, and delete tasks. Filter by All, Active, or Done. A footer shows how many items are left and lets you clear everything that's completed in one click.

**Calendar**
A month-grid view for planning date-wise. Each day shows small status dots: gray for active todos, green once everything on that day is done, and yellow if there was any activity. Click a day to add todos directly to that date, check them off, or delete them. Todos added from the main Todos tab are automatically stamped with today's date, so they show up on the calendar without extra steps.

**History**
Every action — added, completed, reopened, deleted, cleared — is logged with a relative timestamp ("5m ago", "2d ago", etc.), up to the most recent 100 entries. The Calendar view's day panel also shows history filtered to that specific date, so you can see exactly what happened on any given day.

**Focus**
A built-in Pomodoro-style timer with preset durations (5/10/25/45 min) and a custom input, plus a stopwatch with lap tracking. Both have a distraction-free fullscreen mode with ambient visuals, keyboard shortcuts (spacebar to start/pause, Esc to exit), and a sound cue when the timer finishes.

## Getting started

No installation required.

1. Download or clone the project files.
2. Open `index.html` in any modern browser.

That's it — there's no server, no dependencies to install, and no account to create.

> Note: data is stored in the browser's `localStorage`, so it's tied to the specific browser/device you use. Clearing site data or browser storage will erase your todos and history.

## Project structure

```
.
├── index.html      # Page structure and markup for all views
├── style.css        # All styling (dark theme, layout, animations)
├── app.js            # Core todo logic: add/complete/delete, filters, history log
├── calendar.js      # Calendar view: month grid, date-wise todos and history
├── timer.js           # Focus view: timer and stopwatch, including fullscreen mode
└── README.md
```

### How the pieces fit together

- `app.js` owns the core todo and history state (stored under the `todos` and `todo-history` keys in `localStorage`) and renders the Todos and History tabs.
- `app.js` exposes a small `window.todoApp` interface (`getTodos`, `setTodos`, `logHistory`, `saveTodos`, `escapeHtml`, `formatTimestamp`, etc.) so other scripts can read and update the same data without duplicating logic.
- `calendar.js` uses that shared interface to build the month grid and the per-day todo/history panel. It doesn't keep its own copy of the data — it always reads live from `app.js`.
- `timer.js` is fully self-contained and doesn't touch todo data; it only manages timer/stopwatch state and the fullscreen overlay.
- `index.html` ties everything together with four tabs — Todos, History, Calendar, Focus — toggled via `switchView()` in `app.js`.

## Tech

Vanilla HTML, CSS, and JavaScript — no frameworks, no build tools, no npm packages. Fonts are loaded from Google Fonts (DM Sans, JetBrains Mono); everything else is dependency-free.

## Browser support

Works in any modern browser with support for `localStorage`, `crypto.randomUUID()`, and the Fullscreen API (Chrome, Firefox, Safari, Edge — all recent versions). The Fullscreen API gracefully no-ops if unavailable, and the timer's completion sound is skipped silently if the Web Audio API isn't supported.

## Known limitations

- Data is local to one browser; there's no sync across devices.
- History keeps only the most recent 100 entries.
- No way to edit existing todo text — delete and re-add instead.
