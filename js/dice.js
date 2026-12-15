window.createDiceTool = function createDiceTool(ctxApp) {
  const { randInt, formatPct } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const diceTypeBtns = document.querySelectorAll("[data-die]");
  const diceCustomInput = document.getElementById("dice-custom");
  const diceQtyInput = document.getElementById("dice-qty");
  const diceModInput = document.getElementById("dice-mod");
  const diceExprInput = document.getElementById("dice-expr");
  const advBtns = document.querySelectorAll("[data-adv]");
  const diceTray = document.getElementById("dice-tray");
  const diceRollBtn = document.getElementById("dice-roll-btn");
  const diceSummary = document.getElementById("dice-summary");

  let selectedDie = 20;
  let advMode = "normal"; // "normal" | "adv" | "dis"
  let totalRollsCount = 0;
  let totalDiceSum = 0;
  let lastSidesUsed = 20;

  function getActiveDieSides() {
    const custom = parseInt(diceCustomInput.value, 10);
    if (!Number.isNaN(custom) && custom >= 2) return Math.min(10000, custom);
    return selectedDie;
  }

  function getDiceQty() {
    if (advMode !== "normal") return 2;
    const q = parseInt(diceQtyInput.value, 10);
    if (Number.isNaN(q) || q < 1) return 1;
    return Math.min(20, q);
  }

  function getModifier() {
    const m = parseInt(diceModInput.value, 10);
    return Number.isNaN(m) ? 0 : m;
  }

  function parseExpression(raw) {
    const cleaned = raw.replace(/\s+/g, "").toLowerCase();
    if (!cleaned) return null;
    const match = cleaned.match(/^(\d*)d(\d+)([+-]\d+)?$/);
    if (!match) return null;
    const qty = match[1] ? Math.max(1, Math.min(20, parseInt(match[1], 10))) : 1;
    const sides = Math.max(2, Math.min(10000, parseInt(match[2], 10)));
    const mod = match[3] ? parseInt(match[3], 10) : 0;
    return { qty, sides, mod };
  }

  function formatMod(mod) {
    if (mod > 0) return `+${mod}`;
    if (mod < 0) return `${mod}`;
    return "";
  }

  function renderDiceTray(values, sides, rolling, chosenIdx) {
    diceTray.innerHTML = "";
    values.forEach((v, i) => {
      let extraClass = "";
      if (rolling) {
        extraClass = " is-rolling";
      } else if (typeof chosenIdx === "number") {
        extraClass = i === chosenIdx ? " is-chosen" : " is-dropped";
      } else if (v === sides) {
        extraClass = " is-crit";
      }

      const box = document.createElement("div");
      box.className = "die-box" + extraClass;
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

  function updateReadyText() {
    const sides = advMode !== "normal" ? 20 : getActiveDieSides();
    const qty = getDiceQty();
    const mod = getModifier();
    const advTag = advMode === "adv" ? " (Advantage)" : advMode === "dis" ? " (Disadvantage)" : "";
    diceSummary.textContent = `Ready to roll ${qty}d${sides}${formatMod(mod)}${advTag}.`;
  }

  diceTypeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy()) return;
      selectedDie = parseInt(btn.dataset.die, 10);
      diceCustomInput.value = "";
      diceExprInput.value = "";
      diceTypeBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      const qty = getDiceQty();
      renderDiceTray(Array(qty).fill("—"), advMode !== "normal" ? 20 : selectedDie, false);
      updateReadyText();
    });
  });

  advBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy()) return;
      advMode = btn.dataset.adv;
      advBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      if (advMode !== "normal") {
        selectedDie = 20;
        diceCustomInput.value = "";
        diceExprInput.value = "";
        diceTypeBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.die === "20"));
        diceQtyInput.value = "2";
      }
      const qty = getDiceQty();
      renderDiceTray(Array(qty).fill("—"), advMode !== "normal" ? 20 : getActiveDieSides(), false);
      updateReadyText();
    });
  });

  diceCustomInput.addEventListener("input", () => {
    if (diceCustomInput.value.trim() !== "") {
      diceTypeBtns.forEach((b) => b.classList.remove("is-active"));
      diceExprInput.value = "";
    }
    updateReadyText();
  });

  diceQtyInput.addEventListener("input", () => {
    diceExprInput.value = "";
    const sides = advMode !== "normal" ? 20 : getActiveDieSides();
    const qty = getDiceQty();
    renderDiceTray(Array(qty).fill("—"), sides, false);
    updateReadyText();
  });

  diceModInput.addEventListener("input", () => {
    diceExprInput.value = "";
    updateReadyText();
  });

  diceExprInput.addEventListener("input", () => {
    const parsed = parseExpression(diceExprInput.value);
    if (parsed) {
      advMode = "normal";
      advBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.adv === "normal"));
      diceQtyInput.value = String(parsed.qty);
      diceModInput.value = String(parsed.mod);
      selectedDie = parsed.sides;
      diceCustomInput.value = [4, 6, 8, 10, 12, 20].includes(parsed.sides) ? "" : String(parsed.sides);
      diceTypeBtns.forEach((b) => b.classList.toggle("is-active", Number(b.dataset.die) === parsed.sides));
      renderDiceTray(Array(parsed.qty).fill("—"), parsed.sides, false);
      updateReadyText();
    }
  });

  diceRollBtn.addEventListener("click", () => {
    if (ctxApp.isBusy()) return;

    const exprParsed = parseExpression(diceExprInput.value);
    let sides = advMode !== "normal" ? 20 : getActiveDieSides();
    let qty = getDiceQty();
    let mod = getModifier();

    if (exprParsed) {
      sides = exprParsed.sides;
      qty = exprParsed.qty;
      mod = exprParsed.mod;
    }

    diceQtyInput.value = String(qty);
    lastSidesUsed = sides;
    ctxApp.setBusy(true);

    let ticks = 0;
    const timer = setInterval(() => {
      ticks++;
      Sound.tick();
      const preview = Array.from({ length: qty }, () => randInt(1, sides));
      renderDiceTray(preview, sides, true);

      if (ticks >= 7) {
        clearInterval(timer);
        const finalRolls = Array.from({ length: qty }, () => randInt(1, sides));
        let chosenIdx;
        let baseTotal;

        if (advMode === "adv") {
          chosenIdx = finalRolls[0] >= finalRolls[1] ? 0 : 1;
          baseTotal = finalRolls[chosenIdx];
        } else if (advMode === "dis") {
          chosenIdx = finalRolls[0] <= finalRolls[1] ? 0 : 1;
          baseTotal = finalRolls[chosenIdx];
        } else {
          baseTotal = finalRolls.reduce((a, b) => a + b, 0);
        }

        const total = baseTotal + mod;
        finalRolls.forEach((r) => {
          totalRollsCount++;
          totalDiceSum += r;
        });

        renderDiceTray(finalRolls, sides, false, chosenIdx);

        const modStr = formatMod(mod);
        const labelPrefix =
          advMode === "adv"
            ? `2d20 (Adv)${modStr}`
            : advMode === "dis"
            ? `2d20 (Dis)${modStr}`
            : `${qty}d${sides}${modStr}`;

        diceSummary.innerHTML = `${labelPrefix} Total: <strong>${total}</strong>`;
        const detail =
          qty === 1 && mod === 0
            ? `${labelPrefix} → ${total}`
            : `${labelPrefix} [${finalRolls.join(", ")}] = ${total}`;

        ctxApp.addHistory("dice", "Dice", detail, `1 of ${sides} (${formatPct(1, sides)}) per die`);
        Sound.chime();
        ctxApp.setBusy(false);
      }
    }, 45);
  });

  renderDiceTray(["—"], 20, false);
  updateReadyText();

  return {
    updateUI() {
      const busy = ctxApp.isBusy();
      diceRollBtn.disabled = busy;
      diceTypeBtns.forEach((b) => (b.disabled = busy));
      advBtns.forEach((b) => (b.disabled = busy));
      diceCustomInput.disabled = busy;
      diceQtyInput.disabled = busy || advMode !== "normal";
      diceModInput.disabled = busy;
      diceExprInput.disabled = busy;
    },
    getFairnessStats() {
      const expectedAvg = ((lastSidesUsed + 1) / 2).toFixed(2);
      const observedAvg = totalRollsCount > 0 ? (totalDiceSum / totalRollsCount).toFixed(2) : "—";
      return [
        { label: "RNG Source", value: "crypto.getRandomValues() (Unbiased)" },
        { label: `Theoretical Avg (d${lastSidesUsed})`, value: expectedAvg },
        { label: "Observed Avg (All Dice)", value: totalRollsCount > 0 ? `${observedAvg} (${totalRollsCount} dice)` : "0 dice" }
      ];
    },
    resetStats() {
      totalRollsCount = 0;
      totalDiceSum = 0;
    }
  };
};
