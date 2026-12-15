window.createDiceTool = function createDiceTool(ctxApp) {
  const { randInt } = window.CoinFlipUtils;

  const diceTypeBtns = document.querySelectorAll("[data-die]");
  const diceCustomInput = document.getElementById("dice-custom");
  const diceQtyInput = document.getElementById("dice-qty");
  const diceTray = document.getElementById("dice-tray");
  const diceRollBtn = document.getElementById("dice-roll-btn");
  const diceSummary = document.getElementById("dice-summary");

  let selectedDie = 20;

  function getActiveDieSides() {
    const custom = parseInt(diceCustomInput.value, 10);
    if (!Number.isNaN(custom) && custom >= 2) return Math.min(10000, custom);
    return selectedDie;
  }

  function getDiceQty() {
    const q = parseInt(diceQtyInput.value, 10);
    if (Number.isNaN(q) || q < 1) return 1;
    return Math.min(20, q);
  }

  function renderDiceTray(values, sides, rolling) {
    diceTray.innerHTML = "";
    values.forEach((v) => {
      const box = document.createElement("div");
      box.className =
        "die-box" +
        (rolling ? " is-rolling" : "") +
        (!rolling && v === sides ? " is-crit" : "");
      const valSpan = document.createElement("span");
      valSpan.className = "die-val";
      valSpan.textContent = String(v);
      const tagSpan = document.createElement("span");
      tagSpan.className = "die-tag";
      tagSpan.textContent = `d${sides}`;
      box.appendChild(valSpan);
      box.appendChild(tagSpan);
      diceTray.appendChild(box);
    });
  }

  diceTypeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy()) return;
      selectedDie = parseInt(btn.dataset.die, 10);
      diceCustomInput.value = "";
      diceTypeBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      const qty = getDiceQty();
      renderDiceTray(Array(qty).fill("—"), selectedDie, false);
      diceSummary.textContent = `Ready to roll ${qty}d${selectedDie}.`;
    });
  });

  diceCustomInput.addEventListener("input", () => {
    if (diceCustomInput.value.trim() !== "") {
      diceTypeBtns.forEach((b) => b.classList.remove("is-active"));
    }
    const sides = getActiveDieSides();
    const qty = getDiceQty();
    diceSummary.textContent = `Ready to roll ${qty}d${sides}.`;
  });

  diceQtyInput.addEventListener("input", () => {
    const sides = getActiveDieSides();
    const qty = getDiceQty();
    renderDiceTray(Array(qty).fill("—"), sides, false);
    diceSummary.textContent = `Ready to roll ${qty}d${sides}.`;
  });

  diceRollBtn.addEventListener("click", () => {
    if (ctxApp.isBusy()) return;
    const sides = getActiveDieSides();
    const qty = getDiceQty();
    diceQtyInput.value = String(qty);
    ctxApp.setBusy(true);

    let ticks = 0;
    const timer = setInterval(() => {
      ticks++;
      const preview = Array.from({ length: qty }, () => randInt(1, sides));
      renderDiceTray(preview, sides, true);

      if (ticks >= 7) {
        clearInterval(timer);
        const finalRolls = Array.from({ length: qty }, () => randInt(1, sides));
        const total = finalRolls.reduce((a, b) => a + b, 0);
        renderDiceTray(finalRolls, sides, false);
        diceSummary.innerHTML = `${qty}d${sides} Total: <strong>${total}</strong>`;
        const detail =
          qty === 1
            ? `${qty}d${sides} → ${total}`
            : `${qty}d${sides} [${finalRolls.join(", ")}] = ${total}`;
        ctxApp.addHistory("DICE", detail);
        ctxApp.setBusy(false);
      }
    }, 45);
  });

  renderDiceTray(["—"], 20, false);

  return {
    updateUI() {
      const busy = ctxApp.isBusy();
      diceRollBtn.disabled = busy;
      diceTypeBtns.forEach((b) => (b.disabled = busy));
      diceCustomInput.disabled = busy;
      diceQtyInput.disabled = busy;
    }
  };
};
