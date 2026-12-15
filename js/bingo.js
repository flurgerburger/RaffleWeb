window.createBingoTool = function createBingoTool(ctxApp) {
  const { randInt, formatPct } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const BINGO_LETTERS = ["B", "I", "N", "G", "O"];

  const bingoMinInput = document.getElementById("bingo-min");
  const bingoMaxInput = document.getElementById("bingo-max");
  const bingoApplyBtn = document.getElementById("bingo-apply-btn");
  const bingoAutoElim = document.getElementById("bingo-auto-elim");
  const bingoLettersToggle = document.getElementById("bingo-letters-toggle");
  const bingoCurrentNum = document.getElementById("bingo-current-num");
  const bingoRemaining = document.getElementById("bingo-remaining");
  const bingoResetBtn = document.getElementById("bingo-reset-btn");
  const bingoDrawBtn = document.getElementById("bingo-draw-btn");
  const bingoBoard = document.getElementById("bingo-board");

  let bingoMin = 1;
  let bingoMax = 75;
  let bingoPool = [];
  const bingoCalled = new Set();

  function isClassicBingoRange() {
    return bingoMin === 1 && bingoMax === 75;
  }

  function formatBingoLabel(n) {
    if (bingoLettersToggle.checked && isClassicBingoRange()) {
      const idx = Math.floor((n - 1) / 15);
      return `${BINGO_LETTERS[idx]}-${n}`;
    }
    return String(n);
  }

  function renderBoard() {
    bingoBoard.innerHTML = "";
    const useCols = bingoLettersToggle.checked && isClassicBingoRange();
    bingoBoard.classList.toggle("is-bingo-cols", useCols);

    if (useCols) {
      for (let colIdx = 0; colIdx < 5; colIdx++) {
        const col = document.createElement("div");
        col.className = "bingo-col";

        const header = document.createElement("div");
        header.className = "bingo-col-header";
        header.textContent = BINGO_LETTERS[colIdx];
        col.appendChild(header);

        const start = colIdx * 15 + 1;
        const end = start + 14;
        for (let n = start; n <= end; n++) {
          const cell = document.createElement("div");
          cell.className = "bingo-cell" + (bingoCalled.has(n) ? " is-called" : "");
          cell.textContent = String(n);
          col.appendChild(cell);
        }
        bingoBoard.appendChild(col);
      }
      return;
    }

    for (let n = bingoMin; n <= bingoMax; n++) {
      const cell = document.createElement("div");
      cell.className = "bingo-cell" + (bingoCalled.has(n) ? " is-called" : "");
      cell.textContent = String(n);
      bingoBoard.appendChild(cell);
    }
  }

  function updateUI() {
    const total = bingoMax - bingoMin + 1;
    bingoRemaining.textContent = `${bingoPool.length} / ${total} remaining`;
    bingoDrawBtn.disabled = ctxApp.isBusy() || bingoPool.length === 0;
    bingoLettersToggle.disabled = ctxApp.isBusy() || !isClassicBingoRange();
  }

  function resetPool() {
    let min = parseInt(bingoMinInput.value, 10);
    let max = parseInt(bingoMaxInput.value, 10);
    if (Number.isNaN(min)) min = 1;
    if (Number.isNaN(max)) max = 75;
    if (min > max) [min, max] = [max, min];
    if (max - min + 1 > 500) max = min + 499;

    bingoMin = min;
    bingoMax = max;
    bingoMinInput.value = String(min);
    bingoMaxInput.value = String(max);

    bingoPool = [];
    for (let n = min; n <= max; n++) bingoPool.push(n);
    bingoCalled.clear();
    bingoCurrentNum.textContent = "—";
    renderBoard();
    updateUI();
    ctxApp.refreshFairness();
  }

  function undoNumber(num) {
    if (!bingoPool.includes(num)) {
      bingoPool.push(num);
      bingoPool.sort((a, b) => a - b);
    }
    bingoCalled.delete(num);
    bingoCurrentNum.textContent = "—";
    renderBoard();
    updateUI();
    ctxApp.refreshFairness();
  }

  bingoApplyBtn.addEventListener("click", () => {
    if (!ctxApp.isBusy()) resetPool();
  });

  bingoResetBtn.addEventListener("click", () => {
    if (!ctxApp.isBusy()) resetPool();
  });

  bingoLettersToggle.addEventListener("change", () => {
    renderBoard();
  });

  bingoDrawBtn.addEventListener("click", () => {
    if (ctxApp.isBusy() || bingoPool.length === 0) return;
    const beforeCount = bingoPool.length;
    const idx = randInt(0, beforeCount - 1);
    const drawn = bingoPool[idx];
    const displayLabel = formatBingoLabel(drawn);

    bingoCurrentNum.textContent = displayLabel;
    bingoCalled.add(drawn);

    if (bingoAutoElim.checked) {
      bingoPool.splice(idx, 1);
      ctxApp.pushRemovalUndo({ type: "bingo", num: drawn });
    }

    renderBoard();
    updateUI();
    ctxApp.refreshFairness();
    ctxApp.addHistory(
      "bingo",
      "Bingo",
      displayLabel,
      `${bingoPool.length} left · ${formatPct(1, beforeCount)} draw odds`
    );
    Sound.chime();
  });

  resetPool();

  return {
    updateUI,
    resetPool,
    undoNumber,
    triggerPrimary() {
      if (!bingoDrawBtn.disabled) bingoDrawBtn.click();
    },
    getFairnessStats() {
      const total = bingoMax - bingoMin + 1;
      const rem = bingoPool.length;
      return [
        { label: "RNG Source", value: "crypto.getRandomValues()" },
        { label: "Pool Remaining", value: `${rem} / ${total}` },
        { label: "Next Draw Odds", value: rem > 0 ? `1 of ${rem} (${formatPct(1, rem)})` : "Pool Empty" }
      ];
    },
    getDistributionData(simCount) {
      const rem = bingoPool.length;
      if (rem === 0 || rem > 30) return null;
      const counts = new Map();
      if (simCount) {
        for (let i = 0; i < simCount; i++) {
          const val = bingoPool[randInt(0, rem - 1)];
          counts.set(val, (counts.get(val) || 0) + 1);
        }
      } else {
        bingoPool.forEach((n) => counts.set(n, 0));
      }
      const totalObs = Array.from(counts.values()).reduce((a, b) => a + b, 0);
      const expPct = formatPct(1, rem);
      return bingoPool.map((n) => {
        const obs = counts.get(n) || 0;
        return {
          label: formatBingoLabel(n),
          obs,
          obsPct: totalObs > 0 ? formatPct(obs, totalObs) : "0.00%",
          expPct
        };
      });
    },
    exportState() {
      return {
        min: bingoMin,
        max: bingoMax,
        pool: bingoPool.slice(),
        called: Array.from(bingoCalled)
      };
    },
    importState(data) {
      if (!data) return;
      if (typeof data.min === "number") bingoMinInput.value = String(data.min);
      if (typeof data.max === "number") bingoMaxInput.value = String(data.max);
      resetPool();
      if (Array.isArray(data.pool)) {
        bingoPool = data.pool.filter((n) => typeof n === "number");
      }
      if (Array.isArray(data.called)) {
        bingoCalled.clear();
        data.called.forEach((n) => bingoCalled.add(n));
      }
      renderBoard();
      updateUI();
    }
  };
};
