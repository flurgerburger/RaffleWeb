window.createBingoTool = function createBingoTool(ctxApp) {
  const { randInt, formatPct } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const bingoMinInput = document.getElementById("bingo-min");
  const bingoMaxInput = document.getElementById("bingo-max");
  const bingoApplyBtn = document.getElementById("bingo-apply-btn");
  const bingoAutoElim = document.getElementById("bingo-auto-elim");
  const bingoCurrentNum = document.getElementById("bingo-current-num");
  const bingoRemaining = document.getElementById("bingo-remaining");
  const bingoResetBtn = document.getElementById("bingo-reset-btn");
  const bingoDrawBtn = document.getElementById("bingo-draw-btn");
  const bingoBoard = document.getElementById("bingo-board");

  let bingoMin = 1;
  let bingoMax = 75;
  let bingoPool = [];
  const bingoCalled = new Set();

  function renderBoard() {
    bingoBoard.innerHTML = "";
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

  bingoDrawBtn.addEventListener("click", () => {
    if (ctxApp.isBusy() || bingoPool.length === 0) return;
    const beforeCount = bingoPool.length;
    const idx = randInt(0, beforeCount - 1);
    const drawn = bingoPool[idx];

    bingoCurrentNum.textContent = String(drawn);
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
      `#${drawn}`,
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
