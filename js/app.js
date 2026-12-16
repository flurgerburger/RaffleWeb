(function () {
  const Sound = window.CoinFlipSound;
  const TOOL_ORDER = ["raffle", "coin", "dice", "bingo", "teams", "host", "party"];

  let activeTool = "raffle";
  let historyScope = "current"; // "current" | "all"
  let busy = false;
  let drawSeq = 0;
  const sessionHistory = [];
  const removalUndoStack = [];

  const navTabs = document.querySelectorAll(".nav-tab");
  const toolPanels = document.querySelectorAll(".tool-panel");
  const stageModeBtn = document.getElementById("stage-mode-btn");
  const soundToggleBtn = document.getElementById("sound-toggle-btn");
  const helpBtn = document.getElementById("help-btn");

  const historyScopeTabs = document.querySelectorAll("[data-history-scope]");
  const historyList = document.getElementById("history-list");
  const historyCount = document.getElementById("history-count");
  const undoRemovalBtn = document.getElementById("undo-removal-btn");
  const resetSeriesBtn = document.getElementById("history-reset-series-btn");
  const copyTeamsBtn = document.getElementById("history-copy-teams-btn");
  const clearHistoryBtn = document.getElementById("clear-history-btn");
  const exportBtn = document.getElementById("export-btn");
  const importBtn = document.getElementById("import-btn");
  const importFileInput = document.getElementById("import-file-input");

  const fairnessToggleBtn = document.getElementById("fairness-toggle-btn");
  const fairnessBody = document.getElementById("fairness-body");
  const fairnessChevron = document.getElementById("fairness-chevron");

  const tools = {};

  const ctxApp = {
    isBusy: () => busy,
    getActiveTool: () => activeTool,
    setBusy,
    addHistory,
    pushRemovalUndo,
    refreshFairness,
    refreshContextControls,
    getRaffleActiveNames: () => (tools.raffle ? tools.raffle.getActiveNames() : []),
    getTeamNamesList: () => (tools.teams ? tools.teams.getTeamNamesList() : []),
    getTeamScoreEntries: () => (tools.teams ? tools.teams.getTeamScores() : null),
    sendToTeams(names) {
      if (busy) return;
      tools.teams.loadFromRaffle(names, false);
      setActiveTool("teams");
    },
    sendToTournament(names) {
      if (busy) return;
      tools.teams.loadFromRaffle(names, true);
      setActiveTool("teams");
    }
  };

  tools.raffle = window.createRaffleTool(ctxApp);
  tools.coin = window.createCoinTool(ctxApp);
  tools.dice = window.createDiceTool(ctxApp);
  tools.bingo = window.createBingoTool(ctxApp);
  tools.teams = window.createTeamsTool(ctxApp);
  tools.host = window.createHostTool(ctxApp);
  tools.party = window.createPartyTool(ctxApp);

  function refreshContextControls() {
    const showUndo = activeTool === "raffle" || activeTool === "bingo";
    const showResetSeries = activeTool === "coin" && tools.coin.isSeriesMode();
    const showCopyTeams = activeTool === "teams";

    undoRemovalBtn.classList.toggle("is-hidden", !showUndo);
    undoRemovalBtn.disabled = busy || removalUndoStack.length === 0;

    resetSeriesBtn.classList.toggle("is-hidden", !showResetSeries);
    resetSeriesBtn.disabled = busy;

    copyTeamsBtn.classList.toggle("is-hidden", !showCopyTeams);
    copyTeamsBtn.disabled = busy || !tools.teams.hasTeams();
  }

  function setBusy(nextBusy) {
    busy = nextBusy;
    navTabs.forEach((btn) => (btn.disabled = busy));
    historyScopeTabs.forEach((btn) => (btn.disabled = busy));
    clearHistoryBtn.disabled = busy || getVisibleHistory().length === 0;
    exportBtn.disabled = busy;
    importBtn.disabled = busy;
    Object.values(tools).forEach((t) => t.updateUI());
    refreshContextControls();
  }

  function setActiveTool(tool) {
    if (busy || activeTool === tool) return;
    activeTool = tool;
    navTabs.forEach((btn) => {
      const match = btn.dataset.tool === tool;
      btn.classList.toggle("is-active", match);
      btn.setAttribute("aria-selected", String(match));
    });
    toolPanels.forEach((panel) => {
      panel.classList.toggle("is-active", panel.id === `panel-${tool}`);
    });
    if (tools[tool] && typeof tools[tool].onActivate === "function") {
      tools[tool].onActivate();
    }
    if (tool === "teams") {
      tools.teams.refreshRaffleImportButton();
    }
    renderHistory();
    refreshFairness();
    refreshContextControls();
  }

  function toggleStageMode(forceVal) {
    const next = typeof forceVal === "boolean" ? forceVal : !document.body.classList.contains("is-stage-mode");
    document.body.classList.toggle("is-stage-mode", next);
    stageModeBtn.classList.toggle("is-on", next);
    stageModeBtn.setAttribute("aria-pressed", String(next));
    stageModeBtn.textContent = next ? "Exit Stage" : "Stage Mode";
    if (activeTool === "raffle") {
      tools.raffle.onActivate();
    }
  }

  stageModeBtn.addEventListener("click", () => toggleStageMode());

  function addHistory(toolKey, badgeLabel, value, auditInfo) {
    drawSeq++;
    const now = new Date();
    const time = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    sessionHistory.unshift({
      seq: drawSeq,
      toolKey,
      badgeLabel,
      value,
      time,
      auditInfo: auditInfo || ""
    });
    renderHistory();
    refreshFairness();
  }

  function pushRemovalUndo(action) {
    removalUndoStack.push(action);
    refreshContextControls();
  }

  function getVisibleHistory() {
    if (historyScope === "all") return sessionHistory;
    return sessionHistory.filter((item) => item.toolKey === activeTool);
  }

  function renderHistory() {
    const visible = getVisibleHistory();
    historyCount.textContent = String(visible.length);
    clearHistoryBtn.disabled = busy || visible.length === 0;
    clearHistoryBtn.textContent = historyScope === "current" ? "Clear Tab" : "Clear All";

    historyList.innerHTML = "";
    if (visible.length === 0) {
      const empty = document.createElement("li");
      empty.className = "history-empty";
      empty.textContent =
        historyScope === "current"
          ? "No outputs in this tab yet."
          : "No session outputs recorded yet.";
      historyList.appendChild(empty);
      return;
    }

    visible.forEach((entry) => {
      const li = document.createElement("li");
      li.className = "history-item";

      const meta = document.createElement("div");
      meta.className = "history-meta";

      const leftSpan = document.createElement("span");
      leftSpan.innerHTML = `#${entry.seq} · <span class="history-badge">[${entry.badgeLabel}]</span>`;

      const timeSpan = document.createElement("span");
      timeSpan.textContent = entry.time;

      meta.appendChild(leftSpan);
      meta.appendChild(timeSpan);

      const val = document.createElement("div");
      val.className = "history-value";
      val.textContent = entry.value;

      li.appendChild(meta);
      li.appendChild(val);

      if (entry.auditInfo) {
        const audit = document.createElement("div");
        audit.className = "history-audit";
        audit.textContent = entry.auditInfo;
        li.appendChild(audit);
      }

      historyList.appendChild(li);
    });
  }

  function renderDistributionSection(distRows, isSimulated) {
    const wrap = document.createElement("div");
    wrap.className = "dist-table-wrap";
    const table = document.createElement("table");
    table.className = "dist-table";
    table.innerHTML =
      "<thead><tr><th>Outcome</th><th>Obs</th><th>Obs %</th><th>Exp %</th></tr></thead>";
    const tbody = document.createElement("tbody");
    distRows.forEach((r) => {
      const tr = document.createElement("tr");
      const tdLabel = document.createElement("td");
      tdLabel.textContent = r.label;
      const tdObs = document.createElement("td");
      tdObs.textContent = String(r.obs);
      const tdObsPct = document.createElement("td");
      tdObsPct.textContent = r.obsPct;
      const tdExpPct = document.createElement("td");
      tdExpPct.textContent = r.expPct;
      tr.appendChild(tdLabel);
      tr.appendChild(tdObs);
      tr.appendChild(tdObsPct);
      tr.appendChild(tdExpPct);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    if (isSimulated) {
      const note = document.createElement("div");
      note.className = "hint";
      note.style.marginTop = "0.35rem";
      note.textContent = "Simulated 10,000 uniform draws via crypto.getRandomValues().";
      fairnessBody.appendChild(note);
    }
    fairnessBody.appendChild(wrap);
  }

  function refreshFairness(simCount) {
    const tool = tools[activeTool];
    if (!tool || typeof tool.getFairnessStats !== "function") return;
    const rows = tool.getFairnessStats();
    fairnessBody.innerHTML = "";
    rows.forEach((r) => {
      const div = document.createElement("div");
      div.className = "stat-row";
      const label = document.createElement("span");
      label.textContent = r.label;
      const strong = document.createElement("strong");
      strong.textContent = r.value;
      div.appendChild(label);
      div.appendChild(strong);
      fairnessBody.appendChild(div);
    });

    if (typeof tool.getDistributionData === "function") {
      const distRows = tool.getDistributionData(simCount);
      if (distRows && distRows.length > 0) {
        const simBtn = document.createElement("button");
        simBtn.type = "button";
        simBtn.className = "btn-secondary btn-sm";
        simBtn.textContent = "Simulate 10,000 Draws";
        simBtn.addEventListener("click", () => refreshFairness(10000));
        fairnessBody.appendChild(simBtn);
        renderDistributionSection(distRows, Boolean(simCount));
      }
    }
  }

  navTabs.forEach((btn) => {
    btn.addEventListener("click", () => setActiveTool(btn.dataset.tool));
  });

  historyScopeTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (busy || historyScope === btn.dataset.historyScope) return;
      historyScope = btn.dataset.historyScope;
      historyScopeTabs.forEach((b) => {
        const match = b.dataset.historyScope === historyScope;
        b.classList.toggle("is-active", match);
        b.setAttribute("aria-selected", String(match));
      });
      renderHistory();
    });
  });

  undoRemovalBtn.addEventListener("click", () => {
    if (busy || removalUndoStack.length === 0) return;
    const action = removalUndoStack.pop();
    if (action.type === "raffle") {
      tools.raffle.undoRemoval(action.items);
    } else if (action.type === "bingo") {
      tools.bingo.undoNumber(action.num);
    }
    refreshContextControls();
    refreshFairness();
  });

  resetSeriesBtn.addEventListener("click", () => {
    if (!busy) tools.coin.resetSeries();
  });

  copyTeamsBtn.addEventListener("click", () => {
    tools.teams.copyTeams(copyTeamsBtn);
  });

  clearHistoryBtn.addEventListener("click", () => {
    if (busy) return;
    if (historyScope === "all") {
      sessionHistory.length = 0;
      if (tools.coin.resetStats) tools.coin.resetStats();
      if (tools.dice.resetStats) tools.dice.resetStats();
    } else {
      for (let i = sessionHistory.length - 1; i >= 0; i--) {
        if (sessionHistory[i].toolKey === activeTool) {
          sessionHistory.splice(i, 1);
        }
      }
      if (activeTool === "coin" && tools.coin.resetStats) tools.coin.resetStats();
      if (activeTool === "dice" && tools.dice.resetStats) tools.dice.resetStats();
    }
    renderHistory();
    refreshFairness();
  });

  soundToggleBtn.addEventListener("click", () => {
    const next = !Sound.isEnabled();
    Sound.setEnabled(next);
    soundToggleBtn.classList.toggle("is-on", next);
    soundToggleBtn.textContent = next ? "Sound: On" : "Sound: Off";
    soundToggleBtn.setAttribute("aria-pressed", String(next));
    if (next) Sound.tick();
  });

  fairnessToggleBtn.addEventListener("click", () => {
    const isOpen = fairnessBody.classList.toggle("is-open");
    fairnessToggleBtn.setAttribute("aria-expanded", String(isOpen));
    fairnessChevron.textContent = isOpen ? "▲" : "▼";
    if (isOpen) refreshFairness();
  });

  exportBtn.addEventListener("click", () => {
    if (busy) return;
    const payload = {
      app: "CoinFlip",
      exportedAt: new Date().toISOString(),
      raffle: tools.raffle.exportState(),
      bingo: tools.bingo.exportState(),
      teams: tools.teams.exportState(),
      history: getVisibleHistory()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `coinflip-session-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  importBtn.addEventListener("click", () => {
    if (!busy) importFileInput.click();
  });

  importFileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || "");
        if (file.name.toLowerCase().endsWith(".json")) {
          const data = JSON.parse(text);
          if (data.raffle) tools.raffle.importState(data.raffle);
          if (data.bingo) tools.bingo.importState(data.bingo);
          if (data.teams) tools.teams.importState(data.teams);
          if (Array.isArray(data.history)) {
            sessionHistory.length = 0;
            data.history.forEach((h) => sessionHistory.push(h));
            drawSeq = sessionHistory.reduce((m, h) => Math.max(m, h.seq || 0), 0);
            renderHistory();
          }
        } else {
          tools.raffle.importState({ rawInput: text });
          setActiveTool("raffle");
        }
        refreshFairness();
      } catch (_) {}
      importFileInput.value = "";
    };
    reader.readAsText(file);
  });

  // Global keyboard shortcuts (1-5 switch tabs, Space triggers primary action, F toggles Stage Mode)
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement ? document.activeElement.tagName : "";
    const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (isTyping) return;

    if (e.key === "Escape" && document.body.classList.contains("is-stage-mode")) {
      toggleStageMode(false);
      return;
    }

    if (document.querySelector(".modal-backdrop.is-open")) return;

    if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      toggleStageMode();
      return;
    }

    if ((e.key === "p" || e.key === "P") && activeTool === "host") {
      e.preventDefault();
      if (tools.host && typeof tools.host.togglePause === "function") {
        tools.host.togglePause();
      }
      return;
    }

    if (e.key >= "1" && e.key <= "7") {
      const idx = parseInt(e.key, 10) - 1;
      if (TOOL_ORDER[idx]) {
        e.preventDefault();
        setActiveTool(TOOL_ORDER[idx]);
      }
      return;
    }

    if (e.code === "Space" && tag !== "BUTTON") {
      e.preventDefault();
      const tool = tools[activeTool];
      if (tool && typeof tool.triggerPrimary === "function") {
        tool.triggerPrimary();
      }
    }
  });

  renderHistory();
  refreshFairness();
  refreshContextControls();
  window.initOnboardingTour(helpBtn);
})();
