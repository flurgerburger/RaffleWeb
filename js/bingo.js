window.createBingoTool = function createBingoTool(ctxApp) {
  const { secureRandom } = window.CoinFlipUtils;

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
  }

  bingoApplyBtn.addEventListener("click", () => {
    if (!ctxApp.isBusy()) resetPool();
  });

  bingoResetBtn.addEventListener("click", () => {
    if (!ctxApp.isBusy()) resetPool();
  });

  bingoDrawBtn.addEventListener("click", () => {
    if (ctxApp.isBusy() || bingoPool.length === 0) return;
    const idx = Math.floor(secureRandom() * bingoPool.length);
    const drawn = bingoPool[idx];

    bingoCurrentNum.textContent = String(drawn);
    bingoCalled.add(drawn);

    let undoData = null;
    if (bingoAutoElim.checked) {
      bingoPool.splice(idx, 1);
      undoData = { type: "bingo", num: drawn };
    }

    renderBoard();
    updateUI();
    ctxApp.addHistory("NUMBER", `#${drawn}`, undoData);
  });

  resetPool();

  return {
    updateUI,
    resetPool,
    undoNumber
  };
};
