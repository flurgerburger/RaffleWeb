window.createDiceTool = function createDiceTool(ctxApp) {
  const { randInt, shuffleArray, formatPct } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const diceTypeGroup = document.getElementById("dice-type-group");
  const diceOpenCustomBtn = document.getElementById("dice-open-custom-btn");
  const diceQtyInput = document.getElementById("dice-qty");
  const diceQtyDecBtn = document.getElementById("dice-qty-dec");
  const diceQtyIncBtn = document.getElementById("dice-qty-inc");
  const diceModInput = document.getElementById("dice-mod");
  const diceExprInput = document.getElementById("dice-expr");
  const advBtns = document.querySelectorAll("[data-adv]");
  const diceTray = document.getElementById("dice-tray");
  const diceRollBtn = document.getElementById("dice-roll-btn");
  const diceSummary = document.getElementById("dice-summary");

  // Custom Die Builder modal elements
  const customBackdrop = document.getElementById("custom-die-backdrop");
  const customNameInput = document.getElementById("custom-die-name");
  const customFacesCountInput = document.getElementById("custom-die-faces-count");
  const customFillBtn = document.getElementById("custom-die-fill-btn");
  const customShuffleBtn = document.getElementById("custom-die-shuffle-btn");
  const customFacesGrid = document.getElementById("custom-die-faces-grid");
  const customCancelBtn = document.getElementById("custom-die-cancel-btn");
  const customSaveBtn = document.getElementById("custom-die-save-btn");

  let selectedDie = 20;
  let activeCustomDie = null; // { id, name, faces: string[] } | null
  const customDice = [];
  let customCounter = 0;

  let savedNormalQty = 1;
  let advMode = "normal"; // "normal" | "adv" | "dis"
  let totalRollsCount = 0;
  let totalDiceSum = 0;
  let lastSidesUsed = 20;

  function getDieButtons() {
    return diceTypeGroup.querySelectorAll(".pill-btn");
  }

  function getActiveDieLabel() {
    if (advMode !== "normal") return "d20";
    if (activeCustomDie) return activeCustomDie.name;
    return `d${selectedDie}`;
  }

  function getActiveFaces() {
    if (advMode !== "normal") {
      return Array.from({ length: 20 }, (_, i) => i + 1);
    }
    if (activeCustomDie) {
      return activeCustomDie.faces;
    }
    return Array.from({ length: selectedDie }, (_, i) => i + 1);
  }

  function getDiceQty() {
    if (advMode !== "normal") return 2;
    const q = parseInt(diceQtyInput.value, 10);
    if (Number.isNaN(q) || q < 1) return 1;
    return Math.min(50, q);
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
    const qty = match[1] ? Math.max(1, Math.min(50, parseInt(match[1], 10))) : 1;
    const sides = Math.max(2, Math.min(10000, parseInt(match[2], 10)));
    const mod = match[3] ? parseInt(match[3], 10) : 0;
    return { qty, sides, mod };
  }

  function formatMod(mod) {
    if (mod > 0) return `+${mod}`;
    if (mod < 0) return `${mod}`;
    return "";
  }

  function selectStandardDie(sides) {
    selectedDie = sides;
    activeCustomDie = null;
    getDieButtons().forEach((b) => {
      b.classList.toggle("is-active", !b.dataset.customId && Number(b.dataset.die) === sides);
    });
  }

  function selectCustomDie(customObj) {
    activeCustomDie = customObj;
    getDieButtons().forEach((b) => {
      b.classList.toggle("is-active", b.dataset.customId === customObj.id);
    });
  }

  function renderDiceTray(values, dieLabel, rolling, chosenIdx, maxNumericFace) {
    diceTray.innerHTML = "";
    values.forEach((v, i) => {
      let extraClass = "";
      if (rolling) {
        extraClass = " is-rolling";
      } else if (typeof chosenIdx === "number") {
        extraClass = i === chosenIdx ? " is-chosen" : " is-dropped";
      } else if (typeof maxNumericFace === "number" && Number(v) === maxNumericFace) {
        extraClass = " is-crit";
      }

      const box = document.createElement("div");
      box.className = "die-box" + extraClass;
      const valSpan = document.createElement("span");
      valSpan.className = "die-val";
      valSpan.textContent = String(v);
      const tagSpan = document.createElement("span");
      tagSpan.className = "die-tag";
      tagSpan.textContent = dieLabel;
      box.appendChild(valSpan);
      box.appendChild(tagSpan);
      diceTray.appendChild(box);
    });
  }

  function updateReadyText() {
    const dieLabel = getActiveDieLabel();
    const qty = getDiceQty();
    const mod = getModifier();
    const advTag = advMode === "adv" ? " (Advantage)" : advMode === "dis" ? " (Disadvantage)" : "";
    const prefix = activeCustomDie && advMode === "normal" ? `${qty}× ${dieLabel}` : `${qty}${dieLabel}`;
    diceSummary.textContent = `Ready to roll ${prefix}${formatMod(mod)}${advTag}.`;
  }

  function setNormalQty(nextQty) {
    const clamped = Math.max(1, Math.min(50, nextQty));
    savedNormalQty = clamped;
    if (advMode === "normal") {
      diceQtyInput.value = String(clamped);
      diceExprInput.value = "";
      renderDiceTray(Array(clamped).fill("—"), getActiveDieLabel(), false);
      updateReadyText();
    }
  }

  /* ===== Custom Die Builder Modal ===== */
  function readEditorFaces() {
    return Array.from(customFacesGrid.querySelectorAll("input")).map((inp) => inp.value.trim());
  }

  function renderFacesEditor(faceValues) {
    customFacesGrid.innerHTML = "";
    faceValues.forEach((val, idx) => {
      const cell = document.createElement("div");
      cell.className = "face-cell";
      const lbl = document.createElement("label");
      lbl.className = "face-cell-label";
      lbl.textContent = `Face ${idx + 1}`;
      const inp = document.createElement("input");
      inp.type = "text";
      inp.value = String(val);
      inp.maxLength = 12;
      cell.appendChild(lbl);
      cell.appendChild(inp);
      customFacesGrid.appendChild(cell);
    });
  }

  function openCustomModal() {
    if (ctxApp.isBusy()) return;
    customNameInput.value = "";
    const count = 6;
    customFacesCountInput.value = String(count);
    renderFacesEditor(Array.from({ length: count }, (_, i) => String(i + 1)));
    customBackdrop.classList.add("is-open");
    customNameInput.focus();
  }

  function closeCustomModal() {
    customBackdrop.classList.remove("is-open");
  }

  customFacesCountInput.addEventListener("input", () => {
    const raw = parseInt(customFacesCountInput.value, 10);
    if (Number.isNaN(raw)) return;
    const count = Math.max(2, Math.min(100, raw));
    const current = readEditorFaces();
    const next = Array.from({ length: count }, (_, i) =>
      i < current.length && current[i] !== "" ? current[i] : String(i + 1)
    );
    renderFacesEditor(next);
  });

  customFillBtn.addEventListener("click", () => {
    const raw = parseInt(customFacesCountInput.value, 10);
    const count = Math.max(2, Math.min(100, Number.isNaN(raw) ? 6 : raw));
    customFacesCountInput.value = String(count);
    renderFacesEditor(Array.from({ length: count }, (_, i) => String(i + 1)));
  });

  customShuffleBtn.addEventListener("click", () => {
    const current = readEditorFaces();
    if (current.length > 1) {
      renderFacesEditor(shuffleArray(current));
    }
  });

  customCancelBtn.addEventListener("click", closeCustomModal);

  customBackdrop.addEventListener("click", (e) => {
    if (e.target === customBackdrop) closeCustomModal();
  });

  customSaveBtn.addEventListener("click", () => {
    const faces = readEditorFaces().map((v, i) => (v === "" ? String(i + 1) : v));
    if (faces.length < 2) return;

    customCounter++;
    const rawName = customNameInput.value.trim();
    const name = rawName || `Custom d${faces.length}`;
    const customObj = {
      id: `custom-${customCounter}`,
      name,
      faces
    };
    customDice.push(customObj);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill-btn";
    btn.dataset.customId = customObj.id;
    btn.textContent = name;
    diceTypeGroup.appendChild(btn);

    if (advMode !== "normal") {
      advMode = "normal";
      advBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.adv === "normal"));
      diceQtyInput.value = String(savedNormalQty);
    }

    diceExprInput.value = "";
    selectCustomDie(customObj);
    const qty = getDiceQty();
    renderDiceTray(Array(qty).fill("—"), getActiveDieLabel(), false);
    updateUI();
    updateReadyText();
    closeCustomModal();
  });

  /* ===== Standard Die, Adv/Dis, Qty, Notation ===== */
  diceOpenCustomBtn.addEventListener("click", openCustomModal);

  diceTypeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".pill-btn");
    if (!btn || ctxApp.isBusy()) return;

    diceExprInput.value = "";
    if (btn.dataset.customId) {
      const found = customDice.find((d) => d.id === btn.dataset.customId);
      if (found) {
        if (advMode !== "normal") {
          advMode = "normal";
          advBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.adv === "normal"));
          diceQtyInput.value = String(savedNormalQty);
        }
        selectCustomDie(found);
      }
    } else if (btn.dataset.die) {
      selectStandardDie(parseInt(btn.dataset.die, 10));
    }

    const qty = getDiceQty();
    renderDiceTray(Array(qty).fill("—"), getActiveDieLabel(), false);
    updateUI();
    updateReadyText();
  });

  advBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy()) return;
      const nextMode = btn.dataset.adv;
      if (advMode === "normal" && nextMode !== "normal") {
        savedNormalQty = getDiceQty();
      }
      advMode = nextMode;
      advBtns.forEach((b) => b.classList.toggle("is-active", b === btn));

      if (advMode !== "normal") {
        selectStandardDie(20);
        diceExprInput.value = "";
        diceQtyInput.value = "2";
      } else {
        diceQtyInput.value = String(savedNormalQty);
      }

      const qty = getDiceQty();
      renderDiceTray(Array(qty).fill("—"), getActiveDieLabel(), false);
      updateUI();
      updateReadyText();
    });
  });

  diceQtyDecBtn.addEventListener("click", () => {
    if (ctxApp.isBusy() || advMode !== "normal") return;
    setNormalQty(getDiceQty() - 1);
  });

  diceQtyIncBtn.addEventListener("click", () => {
    if (ctxApp.isBusy() || advMode !== "normal") return;
    setNormalQty(getDiceQty() + 1);
  });

  diceQtyInput.addEventListener("input", () => {
    const q = parseInt(diceQtyInput.value, 10);
    if (!Number.isNaN(q) && q >= 1) {
      savedNormalQty = Math.min(50, q);
    }
    diceExprInput.value = "";
    const qty = getDiceQty();
    renderDiceTray(Array(qty).fill("—"), getActiveDieLabel(), false);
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
      savedNormalQty = parsed.qty;
      diceQtyInput.value = String(parsed.qty);
      diceModInput.value = String(parsed.mod);
      selectStandardDie(parsed.sides);
      renderDiceTray(Array(parsed.qty).fill("—"), `d${parsed.sides}`, false);
      updateUI();
      updateReadyText();
    }
  });

  diceRollBtn.addEventListener("click", () => {
    if (ctxApp.isBusy()) return;

    const exprParsed = parseExpression(diceExprInput.value);
    let faces = getActiveFaces();
    let dieLabel = getActiveDieLabel();
    let qty = getDiceQty();
    let mod = getModifier();

    if (exprParsed) {
      faces = Array.from({ length: exprParsed.sides }, (_, i) => i + 1);
      dieLabel = `d${exprParsed.sides}`;
      qty = exprParsed.qty;
      mod = exprParsed.mod;
    }

    const numericFaces = faces.map((f) => Number(f)).filter((n) => !Number.isNaN(n));
    const allNumeric = numericFaces.length === faces.length;
    const maxNumericFace = allNumeric ? Math.max(...numericFaces) : undefined;

    diceQtyInput.value = String(qty);
    lastSidesUsed = faces.length;
    ctxApp.setBusy(true);

    let ticks = 0;
    const timer = setInterval(() => {
      ticks++;
      Sound.tick();
      const preview = Array.from({ length: qty }, () => faces[randInt(0, faces.length - 1)]);
      renderDiceTray(preview, dieLabel, true);

      if (ticks >= 7) {
        clearInterval(timer);
        const finalRolls = Array.from({ length: qty }, () => faces[randInt(0, faces.length - 1)]);
        let chosenIdx;
        let baseTotal = 0;

        if (advMode === "adv") {
          chosenIdx = Number(finalRolls[0]) >= Number(finalRolls[1]) ? 0 : 1;
          baseTotal = Number(finalRolls[chosenIdx]);
        } else if (advMode === "dis") {
          chosenIdx = Number(finalRolls[0]) <= Number(finalRolls[1]) ? 0 : 1;
          baseTotal = Number(finalRolls[chosenIdx]);
        } else if (allNumeric) {
          baseTotal = finalRolls.reduce((a, b) => a + Number(b), 0);
        }

        if (allNumeric) {
          finalRolls.forEach((r) => {
            totalRollsCount++;
            totalDiceSum += Number(r);
          });
        }

        const total = allNumeric ? baseTotal + mod : finalRolls.join(", ");
        renderDiceTray(finalRolls, dieLabel, false, chosenIdx, maxNumericFace);

        const modStr = allNumeric ? formatMod(mod) : "";
        const labelPrefix =
          advMode === "adv"
            ? `2d20 (Adv)${modStr}`
            : advMode === "dis"
            ? `2d20 (Dis)${modStr}`
            : activeCustomDie && !exprParsed
            ? `${qty}× ${dieLabel}${modStr}`
            : `${qty}${dieLabel}${modStr}`;

        diceSummary.innerHTML = `${labelPrefix} Total: <strong>${total}</strong>`;
        const detail =
          qty === 1 && (!allNumeric || mod === 0)
            ? `${labelPrefix} → ${total}`
            : `${labelPrefix} [${finalRolls.join(", ")}] = ${total}`;

        ctxApp.addHistory(
          "dice",
          "Dice",
          detail,
          `1 of ${faces.length} (${formatPct(1, faces.length)}) per face`
        );
        Sound.chime();
        ctxApp.setBusy(false);
      }
    }, 45);
  });

  function updateUI() {
    const busy = ctxApp.isBusy();
    diceRollBtn.disabled = busy;
    getDieButtons().forEach((b) => (b.disabled = busy));
    advBtns.forEach((b) => (b.disabled = busy));
    diceOpenCustomBtn.disabled = busy;
    diceQtyInput.disabled = busy || advMode !== "normal";
    diceQtyDecBtn.disabled = busy || advMode !== "normal";
    diceQtyIncBtn.disabled = busy || advMode !== "normal";
    diceModInput.disabled = busy;
    diceExprInput.disabled = busy;
  }

  renderDiceTray(["—"], "d20", false);
  updateReadyText();

  return {
    updateUI,
    triggerPrimary() {
      if (!diceRollBtn.disabled) diceRollBtn.click();
    },
    getFairnessStats() {
      const faces = getActiveFaces();
      const nums = faces.map(Number).filter((n) => !Number.isNaN(n));
      const expectedAvg =
        nums.length === faces.length
          ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2)
          : "—";
      const observedAvg = totalRollsCount > 0 ? (totalDiceSum / totalRollsCount).toFixed(2) : "—";
      return [
        { label: "RNG Source", value: "crypto.getRandomValues() (Unbiased)" },
        { label: `Theoretical Avg (${getActiveDieLabel()})`, value: expectedAvg },
        {
          label: "Observed Avg (All Dice)",
          value: totalRollsCount > 0 ? `${observedAvg} (${totalRollsCount} dice)` : "0 dice"
        }
      ];
    },
    resetStats() {
      totalRollsCount = 0;
      totalDiceSum = 0;
    }
  };
};
