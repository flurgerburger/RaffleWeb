window.createHostTool = function createHostTool(ctxApp) {
  const Sound = window.CoinFlipSound;

  // Sub-tabs: Timer vs Scoreboard
  const hostViewTabs = document.querySelectorAll("[data-host-view]");
  const timerPanel = document.getElementById("host-view-timer");
  const scoreboardPanel = document.getElementById("host-view-scoreboard");

  // Timer elements
  const timerModeBtns = document.querySelectorAll("[data-timer-mode]");
  const timerPresetBtns = document.querySelectorAll("[data-timer-preset]");
  const timerMinInput = document.getElementById("timer-min");
  const timerSecInput = document.getElementById("timer-sec");
  const timerApplyBtn = document.getElementById("timer-apply-btn");
  const timerPresetsRow = document.getElementById("timer-presets-row");
  const chessPaddingRow = document.getElementById("chess-padding-row");
  const chessPadBtns = document.querySelectorAll("[data-chess-pad]");
  const timerSingleWrap = document.getElementById("timer-single-wrap");
  const timerDisplay = document.getElementById("timer-display");
  const timerChessWrap = document.getElementById("timer-chess-wrap");
  const chessP1Pad = document.getElementById("chess-p1-pad");
  const chessP2Pad = document.getElementById("chess-p2-pad");
  const chessP1Time = document.getElementById("chess-p1-time");
  const chessP2Time = document.getElementById("chess-p2-time");
  const chessP1Status = document.getElementById("chess-p1-status");
  const chessP2Status = document.getElementById("chess-p2-status");
  const chessSwitchBtn = document.getElementById("chess-switch-btn");
  const chessHint = document.getElementById("chess-hint");
  const timerStartBtn = document.getElementById("timer-start-btn");
  const timerFlagBtn = document.getElementById("timer-flag-btn");
  const stopwatchLapsEl = document.getElementById("stopwatch-laps");
  const timerResetBtn = document.getElementById("timer-reset-btn");

  // Scoreboard elements
  const scoreNameInput = document.getElementById("score-add-input");
  const scoreAddBtn = document.getElementById("score-add-btn");
  const scoreSyncTeamsBtn = document.getElementById("score-sync-teams-btn");
  const scoreSyncRaffleBtn = document.getElementById("score-sync-raffle-btn");
  const scoreResetBtn = document.getElementById("score-reset-btn");
  const scoreCopyBtn = document.getElementById("score-copy-btn");
  const scoreGrid = document.getElementById("score-grid");

  let activeHostView = "timer";

  /* ===== TIMER / STOPWATCH / CHESS CLOCK ===== */
  let timerMode = "countdown"; // "countdown" | "stopwatch" | "chess"
  let running = false;
  let intervalId = null;
  let lastTickMs = 0;

  let countdownDurationMs = 60000;
  let countdownMs = 60000;
  let stopwatchMs = 0;
  const stopwatchLaps = [];
  let chessP1Ms = 300000;
  let chessP2Ms = 300000;
  let chessPadSec = 0;
  let chessActivePlayer = 1; // 1 | 2

  function formatMs(ms) {
    const clamped = Math.max(0, ms);
    const totalSec = Math.ceil(clamped / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function formatStopwatchMs(ms) {
    const totalSec = Math.floor(ms / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const tenths = Math.floor((ms % 1000) / 100);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  }

  function renderTimer() {
    timerDisplay.classList.remove("is-alarm");
    chessP1Pad.classList.remove("is-alarm", "is-active-turn");
    chessP2Pad.classList.remove("is-alarm", "is-active-turn");

    const isChess = timerMode === "chess";
    const isStopwatch = timerMode === "stopwatch";
    chessSwitchBtn.classList.toggle("is-hidden", !isChess);
    chessHint.classList.toggle("is-hidden", !isChess);
    timerFlagBtn.classList.toggle("is-hidden", !isStopwatch);
    stopwatchLapsEl.classList.toggle("is-hidden", !isStopwatch || stopwatchLaps.length === 0);
    timerFlagBtn.disabled = stopwatchMs <= 0 && !running;

    if (timerMode === "countdown") {
      timerDisplay.textContent = formatMs(countdownMs);
      if (countdownMs === 0 && !running) timerDisplay.classList.add("is-alarm");
      timerStartBtn.className = "btn-primary";
      timerStartBtn.textContent = running ? "Pause (P)" : "Start";
    } else if (timerMode === "stopwatch") {
      timerDisplay.textContent = formatStopwatchMs(stopwatchMs);
      timerStartBtn.className = "btn-primary";
      timerStartBtn.textContent = running ? "Pause (P)" : "Start";
    } else {
      chessP1Time.textContent = formatMs(chessP1Ms);
      chessP2Time.textContent = formatMs(chessP2Ms);
      timerStartBtn.className = "btn-secondary";
      timerStartBtn.textContent = running ? "Pause (P)" : "Resume (P)";

      if (running) {
        (chessActivePlayer === 1 ? chessP1Pad : chessP2Pad).classList.add("is-active-turn");
        chessP1Status.textContent = chessActivePlayer === 1 ? "Active Turn" : "Waiting";
        chessP2Status.textContent = chessActivePlayer === 2 ? "Active Turn" : "Waiting";
        chessSwitchBtn.textContent =
          chessActivePlayer === 1 ? "End P1 → Start P2 (Space)" : "End P2 → Start P1 (Space)";
      } else {
        chessP1Status.textContent = chessActivePlayer === 1 ? "Next Up" : "Paused";
        chessP2Status.textContent = chessActivePlayer === 2 ? "Next Up" : "Paused";
        chessSwitchBtn.textContent = `Start Player ${chessActivePlayer} (Space)`;
      }

      if (chessP1Ms === 0) chessP1Pad.classList.add("is-alarm");
      if (chessP2Ms === 0) chessP2Pad.classList.add("is-alarm");
      chessSwitchBtn.disabled = chessP1Ms <= 0 || chessP2Ms <= 0;
    }
  }

  function stopTimer() {
    running = false;
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    renderTimer();
  }

  function triggerAlarm() {
    stopTimer();
    Sound.chime();
    if (timerMode === "countdown") {
      timerDisplay.classList.add("is-alarm");
      ctxApp.addHistory("host", "Timer", "Countdown finished (00:00)");
    } else if (timerMode === "chess") {
      const winner = chessP1Ms === 0 ? "Player 2" : "Player 1";
      ctxApp.addHistory("host", "Clock", `Time expired — ${winner} wins`);
    }
  }

  function startTimer() {
    if (running) {
      stopTimer();
      return;
    }
    if (timerMode === "countdown" && countdownMs <= 0) {
      countdownMs = countdownDurationMs;
    }
    if (timerMode === "chess" && (chessP1Ms <= 0 || chessP2Ms <= 0)) {
      return;
    }

    running = true;
    lastTickMs = performance.now();
    renderTimer();

    intervalId = setInterval(() => {
      const now = performance.now();
      const dt = now - lastTickMs;
      lastTickMs = now;

      if (timerMode === "countdown") {
        countdownMs = Math.max(0, countdownMs - dt);
        renderTimer();
        if (countdownMs <= 0) triggerAlarm();
      } else if (timerMode === "stopwatch") {
        stopwatchMs += dt;
        renderTimer();
      } else {
        if (chessActivePlayer === 1) {
          chessP1Ms = Math.max(0, chessP1Ms - dt);
          renderTimer();
          if (chessP1Ms <= 0) triggerAlarm();
        } else {
          chessP2Ms = Math.max(0, chessP2Ms - dt);
          renderTimer();
          if (chessP2Ms <= 0) triggerAlarm();
        }
      }
    }, 100);
  }

  function renderLaps() {
    stopwatchLapsEl.innerHTML = "";
    stopwatchLapsEl.classList.toggle("is-hidden", timerMode !== "stopwatch" || stopwatchLaps.length === 0);
    stopwatchLaps.forEach((lap) => {
      const li = document.createElement("li");
      li.className = "stopwatch-lap-item";
      li.innerHTML = `<span class="hint">Flag #${lap.num}</span><strong>${formatStopwatchMs(lap.totalMs)}</strong><span class="hint">+${formatStopwatchMs(lap.splitMs)}</span>`;
      stopwatchLapsEl.appendChild(li);
    });
  }

  function resetTimer() {
    stopTimer();
    countdownMs = countdownDurationMs;
    stopwatchMs = 0;
    stopwatchLaps.length = 0;
    renderLaps();
    chessP1Ms = countdownDurationMs + chessPadSec * 1000;
    chessP2Ms = countdownDurationMs + chessPadSec * 1000;
    chessActivePlayer = 1;
    renderTimer();
  }

  function setTimerDurationSec(sec) {
    stopTimer();
    countdownDurationMs = Math.max(1000, sec * 1000);
    countdownMs = countdownDurationMs;
    chessP1Ms = countdownDurationMs + chessPadSec * 1000;
    chessP2Ms = countdownDurationMs + chessPadSec * 1000;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    timerMinInput.value = String(m);
    timerSecInput.value = String(s);
    renderTimer();
  }

  timerModeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      stopTimer();
      timerMode = btn.dataset.timerMode;
      timerModeBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      const isChess = timerMode === "chess";
      const isStopwatch = timerMode === "stopwatch";
      timerSingleWrap.classList.toggle("is-hidden", isChess);
      timerChessWrap.classList.toggle("is-hidden", !isChess);
      timerPresetsRow.classList.toggle("is-hidden", isStopwatch);
      chessPaddingRow.classList.toggle("is-hidden", !isChess);
      if (isChess && countdownDurationMs < 60000) {
        setTimerDurationSec(300);
      } else {
        renderTimer();
      }
    });
  });

  chessPadBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      chessPadSec = parseInt(btn.dataset.chessPad, 10) || 0;
      chessPadBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      if (!running && timerMode === "chess") {
        chessP1Ms = countdownDurationMs + chessPadSec * 1000;
        chessP2Ms = countdownDurationMs + chessPadSec * 1000;
        renderTimer();
      }
    });
  });

  timerPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      setTimerDurationSec(parseInt(btn.dataset.timerPreset, 10));
    });
  });

  timerApplyBtn.addEventListener("click", () => {
    const m = Math.max(0, parseInt(timerMinInput.value, 10) || 0);
    const s = Math.max(0, Math.min(59, parseInt(timerSecInput.value, 10) || 0));
    const total = Math.max(1, m * 60 + s);
    setTimerDurationSec(total);
  });

  function switchChessTurn() {
    if (timerMode !== "chess") return;
    if (chessP1Ms <= 0 || chessP2Ms <= 0) return;
    if (!running) {
      startTimer();
    } else {
      if (chessPadSec > 0) {
        if (chessActivePlayer === 1) chessP1Ms += chessPadSec * 1000;
        else chessP2Ms += chessPadSec * 1000;
      }
      chessActivePlayer = chessActivePlayer === 1 ? 2 : 1;
      Sound.tick();
      renderTimer();
    }
  }

  timerFlagBtn.addEventListener("click", () => {
    if (timerMode !== "stopwatch") return;
    const prevTotal = stopwatchLaps.length > 0 ? stopwatchLaps[0].totalMs : 0;
    stopwatchLaps.unshift({
      num: stopwatchLaps.length + 1,
      totalMs: stopwatchMs,
      splitMs: Math.max(0, stopwatchMs - prevTotal)
    });
    Sound.tick();
    renderLaps();
  });

  chessSwitchBtn.addEventListener("click", switchChessTurn);
  timerStartBtn.addEventListener("click", startTimer);
  timerResetBtn.addEventListener("click", resetTimer);

  /* ===== LIVE SCOREBOARD ===== */
  let scores = []; // { id, name, score }
  let scoreIdCounter = 0;

  function renderScoreboard() {
    scoreGrid.innerHTML = "";
    const hasScores = scores.length > 0;
    scoreResetBtn.disabled = !hasScores;
    scoreCopyBtn.disabled = !hasScores;

    if (!hasScores) {
      scoreGrid.innerHTML =
        '<div class="pool-empty">Add players/teams manually, or sync from Team Splitter / Raffle Pool.</div>';
      return;
    }

    const maxScore = Math.max(...scores.map((s) => s.score));
    scores.forEach((item, idx) => {
      const isLeader = maxScore > 0 && item.score === maxScore;
      const card = document.createElement("div");
      card.className = "score-card" + (isLeader ? " is-leader" : "");

      const top = document.createElement("div");
      top.className = "score-card-top";
      const nameEl = document.createElement("span");
      nameEl.className = "score-name";
      nameEl.textContent = item.name;
      nameEl.title = item.name;

      const rightWrap = document.createElement("div");
      rightWrap.className = "pool-item-actions";
      if (isLeader) {
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.style.color = "var(--accent)";
        badge.textContent = "LEADER";
        rightWrap.appendChild(badge);
      }
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "pool-action-btn";
      delBtn.textContent = "×";
      delBtn.title = "Remove";
      delBtn.addEventListener("click", () => {
        scores.splice(idx, 1);
        renderScoreboard();
      });
      rightWrap.appendChild(delBtn);

      top.appendChild(nameEl);
      top.appendChild(rightWrap);

      const valEl = document.createElement("div");
      valEl.className = "score-value";
      valEl.textContent = String(item.score);

      const btns = document.createElement("div");
      btns.className = "score-btns";

      [-1, 1, 5].forEach((delta) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn-secondary btn-sm";
        b.textContent = delta > 0 ? `+${delta}` : String(delta);
        b.addEventListener("click", () => {
          item.score += delta;
          Sound.tick();
          renderScoreboard();
        });
        btns.appendChild(b);
      });

      const customInp = document.createElement("input");
      customInp.type = "number";
      customInp.className = "num-input";
      customInp.placeholder = "+N";
      customInp.style.width = "54px";
      customInp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const val = parseInt(customInp.value, 10);
          if (!Number.isNaN(val)) {
            item.score += val;
            customInp.value = "";
            Sound.tick();
            renderScoreboard();
          }
        }
      });
      btns.appendChild(customInp);

      card.appendChild(top);
      card.appendChild(valEl);
      card.appendChild(btns);
      scoreGrid.appendChild(card);
    });
  }

  function addScoreEntry(name) {
    const clean = name.trim();
    if (!clean) return;
    scoreIdCounter++;
    scores.push({ id: scoreIdCounter, name: clean, score: 0 });
    renderScoreboard();
  }

  scoreAddBtn.addEventListener("click", () => {
    addScoreEntry(scoreNameInput.value);
    scoreNameInput.value = "";
    scoreNameInput.focus();
  });

  scoreNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      scoreAddBtn.click();
    }
  });

  scoreSyncTeamsBtn.addEventListener("click", () => {
    const simScores = ctxApp.getTeamScoreEntries();
    if (simScores && simScores.length > 0) {
      scores = simScores.map((entry) => {
        scoreIdCounter++;
        return { id: scoreIdCounter, name: entry.name, score: entry.score };
      });
      renderScoreboard();
      Sound.tick();
      return;
    }

    const names = ctxApp.getTeamNamesList();
    if (names.length === 0) return;
    scores = names.map((n) => {
      scoreIdCounter++;
      return { id: scoreIdCounter, name: n, score: 0 };
    });
    renderScoreboard();
    Sound.tick();
  });

  scoreSyncRaffleBtn.addEventListener("click", () => {
    const names = ctxApp.getRaffleActiveNames();
    if (names.length === 0) return;
    scores = names.map((n) => {
      scoreIdCounter++;
      return { id: scoreIdCounter, name: n, score: 0 };
    });
    renderScoreboard();
    Sound.tick();
  });

  scoreResetBtn.addEventListener("click", () => {
    scores.forEach((s) => (s.score = 0));
    renderScoreboard();
  });

  scoreCopyBtn.addEventListener("click", () => {
    if (scores.length === 0) return;
    const sorted = scores.slice().sort((a, b) => b.score - a.score);
    const text = sorted.map((s, i) => `${i + 1}. ${s.name}: ${s.score}`).join("\n");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        scoreCopyBtn.textContent = "Copied!";
        setTimeout(() => (scoreCopyBtn.textContent = "Copy Standings"), 1400);
      }).catch(() => {});
    }
  });

  hostViewTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeHostView = btn.dataset.hostView;
      hostViewTabs.forEach((b) => {
        const match = b.dataset.hostView === activeHostView;
        b.classList.toggle("is-active", match);
        b.setAttribute("aria-selected", String(match));
      });
      timerPanel.classList.toggle("is-hidden", activeHostView !== "timer");
      scoreboardPanel.classList.toggle("is-hidden", activeHostView !== "scoreboard");
    });
  });

  function refreshSyncButtons() {
    scoreSyncTeamsBtn.disabled = ctxApp.getTeamNamesList().length === 0;
    scoreSyncRaffleBtn.disabled = ctxApp.getRaffleActiveNames().length === 0;
  }

  renderTimer();
  renderScoreboard();
  refreshSyncButtons();

  return {
    updateUI() {
      refreshSyncButtons();
    },
    onActivate() {
      refreshSyncButtons();
    },
    triggerPrimary() {
      if (activeHostView === "timer") {
        if (timerMode === "chess") {
          switchChessTurn();
        } else {
          startTimer();
        }
      }
    },
    togglePause() {
      if (activeHostView === "timer") {
        startTimer();
      }
    },
    getFairnessStats() {
      return [
        { label: "Host Mode", value: activeHostView === "timer" ? timerMode.toUpperCase() : "Scoreboard" },
        { label: "Tracked Entries", value: String(scores.length) }
      ];
    }
  };
};
