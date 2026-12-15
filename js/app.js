(function () {
  let activeTool = "raffle";
  let busy = false;
  const sessionHistory = [];

  const navTabs = document.querySelectorAll(".nav-tab");
  const toolPanels = document.querySelectorAll(".tool-panel");
  const historyList = document.getElementById("history-list");
  const historyCount = document.getElementById("history-count");
  const undoBtn = document.getElementById("undo-btn");
  const clearHistoryBtn = document.getElementById("clear-history-btn");
  const resetPoolBtn = document.getElementById("reset-pool-btn");

  const ctxApp = {
    isBusy: () => busy,
    getActiveTool: () => activeTool,
    setBusy,
    addHistory
  };

  const raffleTool = window.createRaffleTool(ctxApp);
  const coinTool = window.createCoinTool(ctxApp);
  const diceTool = window.createDiceTool(ctxApp);
  const bingoTool = window.createBingoTool(ctxApp);

  function setBusy(nextBusy) {
    busy = nextBusy;
    navTabs.forEach((btn) => (btn.disabled = busy));
    undoBtn.disabled = busy || sessionHistory.length === 0;
    clearHistoryBtn.disabled = busy || sessionHistory.length === 0;
    resetPoolBtn.disabled = busy;
    raffleTool.updateUI();
    coinTool.updateUI();
    diceTool.updateUI();
    bingoTool.updateUI();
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
    if (tool === "raffle") {
      raffleTool.onActivate();
    }
  }

  function addHistory(tag, value, undoData) {
    const now = new Date();
    const time = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    sessionHistory.unshift({ tag, value, time, undoData: undoData || null });
    renderHistory();
  }

  function renderHistory() {
    historyCount.textContent = String(sessionHistory.length);
    undoBtn.disabled = sessionHistory.length === 0 || busy;
    clearHistoryBtn.disabled = sessionHistory.length === 0 || busy;

    historyList.innerHTML = "";
    if (sessionHistory.length === 0) {
      const empty = document.createElement("li");
      empty.className = "history-empty";
      empty.textContent = "No outputs recorded yet.";
      historyList.appendChild(empty);
      return;
    }

    sessionHistory.forEach((entry) => {
      const li = document.createElement("li");
      li.className = "history-item";

      const meta = document.createElement("div");
      meta.className = "history-meta";
      const tagSpan = document.createElement("span");
      tagSpan.className = "history-tag";
      tagSpan.textContent = entry.tag;
      const timeSpan = document.createElement("span");
      timeSpan.textContent = entry.time;
      meta.appendChild(tagSpan);
      meta.appendChild(timeSpan);

      const val = document.createElement("div");
      val.className = "history-value";
      val.textContent = entry.value;

      li.appendChild(meta);
      li.appendChild(val);
      historyList.appendChild(li);
    });
  }

  navTabs.forEach((btn) => {
    btn.addEventListener("click", () => setActiveTool(btn.dataset.tool));
  });

  undoBtn.addEventListener("click", () => {
    if (busy || sessionHistory.length === 0) return;
    const last = sessionHistory.shift();
    if (last && last.undoData && last.undoData.type === "bingo") {
      bingoTool.undoNumber(last.undoData.num);
    }
    renderHistory();
  });

  clearHistoryBtn.addEventListener("click", () => {
    if (busy) return;
    sessionHistory.length = 0;
    renderHistory();
  });

  resetPoolBtn.addEventListener("click", () => {
    if (busy) return;
    if (activeTool === "bingo") {
      bingoTool.resetPool();
    } else {
      raffleTool.restorePool();
    }
  });

  renderHistory();
})();
