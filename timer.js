(function () {
  const RING_CIRCUMFERENCE = 2 * Math.PI * 54;
  const RING_CIRCUMFERENCE_FS = 2 * Math.PI * 92;

  const state = {
    focusMode: "timer",
    fsMode: "timer",
    timer: {
      totalMs: 25 * 60 * 1000,
      remainingMs: 25 * 60 * 1000,
      running: false,
      endAt: null,
      raf: null,
      finished: false,
    },
    stopwatch: {
      elapsedMs: 0,
      running: false,
      startedAt: null,
      raf: null,
      laps: [],
    },
  };

  const els = {
    focusModeTabs: document.querySelectorAll(".focus-mode-tab"),
    focusTimerPanel: document.getElementById("focus-timer-panel"),
    focusStopwatchPanel: document.getElementById("focus-stopwatch-panel"),
    timerDisplayCompact: document.getElementById("timer-display-compact"),
    timerDisplayFs: document.getElementById("timer-display-fs"),
    timerStatus: document.getElementById("timer-status"),
    timerStatusFs: document.getElementById("timer-status-fs"),
    timerRing: document.getElementById("timer-ring"),
    timerRingFs: document.getElementById("timer-ring-fs"),
    timerMin: document.getElementById("timer-min"),
    timerSec: document.getElementById("timer-sec"),
    timerMinFs: document.getElementById("timer-min-fs"),
    timerSecFs: document.getElementById("timer-sec-fs"),
    presetBtns: document.querySelectorAll(".preset-btn"),
    fsPresetBtns: document.querySelectorAll(".fs-preset"),
    stopwatchDisplayCompact: document.getElementById("stopwatch-display-compact"),
    stopwatchDisplayFs: document.getElementById("stopwatch-display-fs"),
    stopwatchStatus: document.getElementById("stopwatch-status"),
    stopwatchStatusFs: document.getElementById("stopwatch-status-fs"),
    lapListCompact: document.getElementById("lap-list-compact"),
    lapListFs: document.getElementById("lap-list-fs"),
    fullscreen: document.getElementById("focus-fullscreen"),
    fsModeTabs: document.querySelectorAll(".fs-mode-tab"),
    fsTimerPanel: document.getElementById("fs-timer-panel"),
    fsStopwatchPanel: document.getElementById("fs-stopwatch-panel"),
  };

  function pad(n, len = 2) {
    return String(n).padStart(len, "0");
  }

  function formatTimer(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${pad(m)}:${pad(s)}`;
  }

  function formatStopwatch(ms) {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${pad(mins)}:${pad(secs)}.${pad(cs)}`;
  }

  function setRingProgress(circle, circumference, remaining, total) {
    if (!circle) return;
    const progress = total > 0 ? remaining / total : 0;
    circle.style.strokeDasharray = `${circumference}`;
    circle.style.strokeDashoffset = `${circumference * (1 - progress)}`;
  }

  function syncTimerInputs(minutes, seconds) {
    els.timerMin.value = minutes;
    els.timerSec.value = seconds;
    els.timerMinFs.value = minutes;
    els.timerSecFs.value = seconds;
  }

  function setTimerDuration(ms, updateInputs = true) {
    if (state.timer.running) return;

    state.timer.totalMs = ms;
    state.timer.remainingMs = ms;
    state.timer.finished = false;

    if (updateInputs) {
      const totalSec = Math.floor(ms / 1000);
      syncTimerInputs(Math.floor(totalSec / 60), totalSec % 60);
    }

    updateTimerUI();
  }

  function updatePresetActive(minutes) {
    els.presetBtns.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.minutes) === minutes);
    });
    els.fsPresetBtns.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.minutes) === minutes);
    });
  }

  function updateTimerUI() {
    const { remainingMs, totalMs, running, finished } = state.timer;
    const text = formatTimer(remainingMs);

    els.timerDisplayCompact.textContent = text;
    els.timerDisplayCompact.classList.toggle("focus-time--finished", finished);
    els.timerDisplayFs.textContent = text;
    els.timerDisplayFs.classList.toggle("fs-time--finished", finished);

    setRingProgress(els.timerRing, RING_CIRCUMFERENCE, remainingMs, totalMs);
    setRingProgress(els.timerRingFs, RING_CIRCUMFERENCE_FS, remainingMs, totalMs);

    const status = finished
      ? "Time's up!"
      : running
        ? "Focus session in progress"
        : "Ready to focus";

    els.timerStatus.textContent = status;
    els.timerStatusFs.textContent = status;

    document.querySelectorAll("#timer-toggle, #timer-toggle-fs").forEach((btn) => {
      btn.textContent = running ? "Pause" : finished ? "Restart" : "Start";
    });

    els.fullscreen?.classList.toggle("fs-timer-running", running);
    els.fullscreen?.classList.toggle("fs-timer-done", finished);
  }

  function renderLaps(container) {
    if (!container) return;
    container.innerHTML = "";

    if (state.stopwatch.laps.length === 0) {
      container.innerHTML = `<li class="lap-empty">No laps yet</li>`;
      return;
    }

    state.stopwatch.laps.forEach((lap, i) => {
      const li = document.createElement("li");
      li.className = "lap-item";
      li.innerHTML = `
        <span class="lap-num">Lap ${state.stopwatch.laps.length - i}</span>
        <span class="lap-split">${formatStopwatch(lap.split)}</span>
        <span class="lap-total">${formatStopwatch(lap.total)}</span>
      `;
      container.appendChild(li);
    });
  }

  function updateStopwatchUI() {
    const { elapsedMs, running } = state.stopwatch;
    const text = formatStopwatch(elapsedMs);

    els.stopwatchDisplayCompact.textContent = text;
    els.stopwatchDisplayFs.textContent = text;

    const status = running ? "Running" : elapsedMs > 0 ? "Paused" : "Ready";
    els.stopwatchStatus.textContent = status;
    els.stopwatchStatusFs.textContent = status;

    document.querySelectorAll("#stopwatch-toggle, #stopwatch-toggle-fs").forEach((btn) => {
      btn.textContent = running ? "Pause" : "Start";
    });

    document.querySelectorAll("#stopwatch-lap, #stopwatch-lap-fs").forEach((btn) => {
      btn.disabled = !running;
    });

    els.fullscreen?.classList.toggle("fs-stopwatch-running", running);

    renderLaps(els.lapListCompact);
    renderLaps(els.lapListFs);
  }

  function timerTick() {
    const t = state.timer;
    if (!t.running || t.endAt === null) return;

    t.remainingMs = Math.max(0, t.endAt - Date.now());

    if (t.remainingMs <= 0) {
      t.running = false;
      t.finished = true;
      t.endAt = null;
      cancelAnimationFrame(t.raf);
      t.raf = null;
      playTimerDone();
    }

    updateTimerUI();

    if (t.running) {
      t.raf = requestAnimationFrame(timerTick);
    }
  }

  function stopwatchTick() {
    const sw = state.stopwatch;
    if (!sw.running || sw.startedAt === null) return;

    sw.elapsedMs = Date.now() - sw.startedAt;
    updateStopwatchUI();
    sw.raf = requestAnimationFrame(stopwatchTick);
  }

  function playTimerDone() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.15, 0.3].forEach((delay) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.value = 0.08;
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.12);
      });
    } catch {
      /* audio optional */
    }
  }

  function startTimer() {
    const t = state.timer;
    if (t.finished) {
      t.remainingMs = t.totalMs;
      t.finished = false;
    }
    if (t.remainingMs <= 0) return;

    t.running = true;
    t.endAt = Date.now() + t.remainingMs;
    cancelAnimationFrame(t.raf);
    t.raf = requestAnimationFrame(timerTick);
    updateTimerUI();
  }

  function pauseTimer() {
    const t = state.timer;
    if (!t.running) return;

    t.remainingMs = Math.max(0, t.endAt - Date.now());
    t.running = false;
    t.endAt = null;
    cancelAnimationFrame(t.raf);
    t.raf = null;
    updateTimerUI();
  }

  function toggleTimer() {
    if (state.timer.running) pauseTimer();
    else startTimer();
  }

  function resetTimer() {
    const t = state.timer;
    t.running = false;
    t.finished = false;
    t.endAt = null;
    cancelAnimationFrame(t.raf);
    t.raf = null;
    t.remainingMs = t.totalMs;
    updateTimerUI();
  }

  function applyCustomTimer(fromFs) {
    if (state.timer.running) return;

    const minEl = fromFs ? els.timerMinFs : els.timerMin;
    const secEl = fromFs ? els.timerSecFs : els.timerSec;
    const mins = Math.min(180, Math.max(0, Number(minEl.value) || 0));
    const secs = Math.min(59, Math.max(0, Number(secEl.value) || 0));
    const ms = (mins * 60 + secs) * 1000 || 1000;

    syncTimerInputs(mins, secs);
    updatePresetActive(-1);
    setTimerDuration(ms, false);
  }

  function startStopwatch() {
    const sw = state.stopwatch;
    sw.running = true;
    sw.startedAt = Date.now() - sw.elapsedMs;
    cancelAnimationFrame(sw.raf);
    sw.raf = requestAnimationFrame(stopwatchTick);
    updateStopwatchUI();
  }

  function pauseStopwatch() {
    const sw = state.stopwatch;
    if (!sw.running) return;

    sw.elapsedMs = Date.now() - sw.startedAt;
    sw.running = false;
    sw.startedAt = null;
    cancelAnimationFrame(sw.raf);
    sw.raf = null;
    updateStopwatchUI();
  }

  function toggleStopwatch() {
    if (state.stopwatch.running) pauseStopwatch();
    else startStopwatch();
  }

  function resetStopwatch() {
    const sw = state.stopwatch;
    sw.running = false;
    sw.elapsedMs = 0;
    sw.laps = [];
    sw.startedAt = null;
    cancelAnimationFrame(sw.raf);
    sw.raf = null;
    updateStopwatchUI();
  }

  function addLap() {
    const sw = state.stopwatch;
    if (!sw.running) return;

    const total = Date.now() - sw.startedAt;
    const prevTotal = sw.laps.length > 0 ? sw.laps[0].total : 0;
    sw.laps.unshift({ total, split: total - prevTotal });
    updateStopwatchUI();
  }

  function switchFocusMode(mode) {
    state.focusMode = mode;
    els.focusModeTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.focusMode === mode);
    });
    els.focusTimerPanel.hidden = mode !== "timer";
    els.focusStopwatchPanel.hidden = mode !== "stopwatch";
  }

  function switchFsMode(mode) {
    state.fsMode = mode;
    els.fsModeTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.fsMode === mode);
    });
    els.fsTimerPanel.hidden = mode !== "timer";
    els.fsStopwatchPanel.hidden = mode !== "stopwatch";
  }

  function openFullscreen(mode) {
    switchFsMode(mode);
    els.fullscreen.hidden = false;
    document.body.classList.add("fs-open");

    if (els.fullscreen.requestFullscreen) {
      els.fullscreen.requestFullscreen().catch(() => {});
    }
  }

  function closeFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    els.fullscreen.hidden = true;
    document.body.classList.remove("fs-open");
  }

  els.focusModeTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchFocusMode(tab.dataset.focusMode));
  });

  els.fsModeTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchFsMode(tab.dataset.fsMode));
  });

  function bindPresets(buttons) {
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const minutes = Number(btn.dataset.minutes);
        updatePresetActive(minutes);
        setTimerDuration(minutes * 60 * 1000);
      });
    });
  }

  bindPresets(els.presetBtns);
  bindPresets(els.fsPresetBtns);

  [els.timerMin, els.timerSec].forEach((input) => {
    input.addEventListener("change", () => applyCustomTimer(false));
  });

  [els.timerMinFs, els.timerSecFs].forEach((input) => {
    input.addEventListener("change", () => applyCustomTimer(true));
  });

  document.getElementById("timer-toggle").addEventListener("click", toggleTimer);
  document.getElementById("timer-toggle-fs").addEventListener("click", toggleTimer);
  document.getElementById("timer-reset").addEventListener("click", resetTimer);
  document.getElementById("timer-reset-fs").addEventListener("click", resetTimer);
  document.getElementById("timer-fullscreen").addEventListener("click", () => openFullscreen("timer"));
  document.getElementById("stopwatch-fullscreen").addEventListener("click", () => openFullscreen("stopwatch"));

  document.getElementById("stopwatch-toggle").addEventListener("click", toggleStopwatch);
  document.getElementById("stopwatch-toggle-fs").addEventListener("click", toggleStopwatch);
  document.getElementById("stopwatch-reset").addEventListener("click", resetStopwatch);
  document.getElementById("stopwatch-reset-fs").addEventListener("click", resetStopwatch);
  document.getElementById("stopwatch-lap").addEventListener("click", addLap);
  document.getElementById("stopwatch-lap-fs").addEventListener("click", addLap);
  document.getElementById("fs-exit").addEventListener("click", closeFullscreen);

  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && !els.fullscreen.hidden) {
      els.fullscreen.hidden = true;
      document.body.classList.remove("fs-open");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.fullscreen.hidden) {
      closeFullscreen();
    }
    if (els.fullscreen.hidden) return;
    if (e.key === " ") {
      e.preventDefault();
      if (state.fsMode === "timer") toggleTimer();
      else toggleStopwatch();
    }
  });

  window.initFocusView = function () {
    setRingProgress(els.timerRing, RING_CIRCUMFERENCE, state.timer.remainingMs, state.timer.totalMs);
    setRingProgress(els.timerRingFs, RING_CIRCUMFERENCE_FS, state.timer.remainingMs, state.timer.totalMs);
    updateTimerUI();
    updateStopwatchUI();
  };

  window.initFocusView();
})();
