window.createDiceTool = function createDiceTool(ctxApp) {
  const { randInt, shuffleArray, formatPct } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const MACROS_STORAGE_KEY = "coinflip_dice_macros";
  const DEFAULT_MACROS = [
    { id: "m1", name: "Initiative", formula: "1d20+3", dropLowest: false, dropHighest: false, exploding: false },
    { id: "m2", name: "Attack / Check", formula: "1d20", dropLowest: false, dropHighest: false, exploding: false },
    { id: "m3", name: "Greatsword", formula: "2d6+4", dropLowest: false, dropHighest: false, exploding: false },
    { id: "m4", name: "Ability Stats", formula: "4d6", dropLowest: true, dropHighest: false, exploding: false }
  ];

  const macrosBar = document.getElementById("dice-macros-bar");
  const addMacroBtn = document.getElementById("dice-add-macro-btn");
  const resetMacrosBtn = document.getElementById("dice-reset-macros-btn");
  const moreToggleBtn = document.getElementById("dice-more-toggle-btn");
  const moreOptionsBox = document.getElementById("dice-more-options");
  const moreChevron = document.getElementById("dice-more-chevron");
  const diceTypeGroup = document.getElementById("dice-type-group");
  const diceOpenCustomBtn = document.getElementById("dice-open-custom-btn");
  const diceQtyInput = document.getElementById("dice-qty");
  const diceQtyDecBtn = document.getElementById("dice-qty-dec");
  const diceQtyIncBtn = document.getElementById("dice-qty-inc");
  const diceModInput = document.getElementById("dice-mod");
  const diceExprInput = document.getElementById("dice-expr");
  const advBtns = document.querySelectorAll("[data-adv]");
  const dropLowestCheck = document.getElementById("dice-drop-lowest");
  const dropHighestCheck = document.getElementById("dice-drop-highest");
  const explodingCheck = document.getElementById("dice-exploding");
  const diceTray = document.getElementById("dice-tray");
  const diceRollBtn = document.getElementById("dice-roll-btn");
  const diceSummary = document.getElementById("dice-summary");

  // Custom Die Builder modal
  const customBackdrop = document.getElementById("custom-die-backdrop");
  const customNameInput = document.getElementById("custom-die-name");
  const customFacesCountInput = document.getElementById("custom-die-faces-count");
  const customFillBtn = document.getElementById("custom-die-fill-btn");
  const customShuffleBtn = document.getElementById("custom-die-shuffle-btn");
  const customFacesGrid = document.getElementById("custom-die-faces-grid");
  const customCancelBtn = document.getElementById("custom-die-cancel-btn");
  const customSaveBtn = document.getElementById("custom-die-save-btn");

  // Macro Editor modal
  const macroBackdrop = document.getElementById("macro-editor-backdrop");
  const macroTitleEl = document.getElementById("macro-editor-title");
  const macroNameInput = document.getElementById("macro-name-input");
  const macroFormulaInput = document.getElementById("macro-formula-input");
  const macroDropLowCheck = document.getElementById("macro-drop-low");
  const macroDropHighCheck = document.getElementById("macro-drop-high");
  const macroExplodingCheck = document.getElementById("macro-exploding");
  const macroDeleteBtn = document.getElementById("macro-delete-btn");
  const macroCancelBtn = document.getElementById("macro-cancel-btn");
  const macroSaveBtn = document.getElementById("macro-save-btn");

  let macros = loadMacros();
  let editingMacroId = null;

  let selectedDie = 20;
  let activeCustomDie = null;
  const customDice = [];
  let customCounter = 0;

  let savedNormalQty = 1;
  let advMode = "normal"; // "normal" | "adv" | "dis"
  let totalRollsCount = 0;
  let totalDiceSum = 0;
  const observedFaceCounts = new Map();

  function loadMacros() {
    try {
      const raw = localStorage.getItem(MACROS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return DEFAULT_MACROS.map((m) => ({ ...m }));
  }

  function saveMacros() {
    try {
      localStorage.setItem(MACROS_STORAGE_KEY, JSON.stringify(macros));
    } catch (_) {}
  }

  function formatFormulaDisplay(formula) {
    const parsed = parseExpression(formula);
    if (!parsed) return formula;
    return `${parsed.qty} × [${parsed.sides}-sided]${formatMod(parsed.mod)}`;
  }

  function renderMacrosBar() {
    macrosBar.innerHTML = "";
    const busy = ctxApp.isBusy();

    if (macros.length === 0) {
      const empty = document.createElement("div");
      empty.className = "pool-empty";
      empty.textContent = "No saved macros. Click + Macro to add one.";
      macrosBar.appendChild(empty);
    }

    macros.forEach((macro) => {
      const row = document.createElement("div");
      row.className = "macro-sidebar-item";

      const runBtn = document.createElement("button");
      runBtn.type = "button";
      runBtn.className = "macro-sidebar-run";
      runBtn.disabled = busy;
      const tags = [];
      if (macro.dropLowest) tags.push("Drop Low");
      if (macro.dropHighest) tags.push("Drop High");
      if (macro.exploding) tags.push("Exploding !");
      const displayFormula = formatFormulaDisplay(macro.formula);
      const metaText = tags.length ? `${displayFormula} · ${tags.join(", ")}` : displayFormula;

      const nameSpan = document.createElement("span");
      nameSpan.className = "macro-sidebar-name";
      nameSpan.textContent = macro.name;

      const metaSpan = document.createElement("span");
      metaSpan.className = "macro-sidebar-meta";
      metaSpan.textContent = metaText;

      runBtn.appendChild(nameSpan);
      runBtn.appendChild(metaSpan);
      runBtn.title = `Roll ${macro.name} (${metaText})`;
      runBtn.addEventListener("click", () => applyAndRollMacro(macro));

      const actions = document.createElement("div");
      actions.className = "macro-sidebar-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "macro-edit-btn";
      editBtn.textContent = "✎";
      editBtn.title = "Edit macro";
      editBtn.setAttribute("aria-label", `Edit ${macro.name}`);
      editBtn.disabled = busy;
      editBtn.addEventListener("click", () => openMacroEditor(macro));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "macro-delete-btn";
      delBtn.textContent = "×";
      delBtn.title = "Delete macro";
      delBtn.setAttribute("aria-label", `Delete ${macro.name}`);
      delBtn.disabled = busy;
      delBtn.addEventListener("click", () => {
        macros = macros.filter((m) => m.id !== macro.id);
        saveMacros();
        renderMacrosBar();
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      row.appendChild(runBtn);
      row.appendChild(actions);
      macrosBar.appendChild(row);
    });
  }

  addMacroBtn.addEventListener("click", () => openMacroEditor(null));
  resetMacrosBtn.addEventListener("click", () => {
    macros = DEFAULT_MACROS.map((m) => ({ ...m }));
    saveMacros();
    renderMacrosBar();
  });

  function updateMoreOptionsIndicator() {
    const hasActive =
      advMode !== "normal" ||
      dropLowestCheck.checked ||
      dropHighestCheck.checked ||
      explodingCheck.checked ||
      diceExprInput.value.trim().length > 0;
    moreToggleBtn.classList.toggle("has-active-options", hasActive);
  }

  moreToggleBtn.addEventListener("click", () => {
    const isHidden = moreOptionsBox.classList.toggle("is-hidden");
    const isOpen = !isHidden;
    moreToggleBtn.setAttribute("aria-expanded", String(isOpen));
    moreChevron.textContent = isOpen ? "▲" : "▼";
  });

  [dropLowestCheck, dropHighestCheck, explodingCheck].forEach((chk) => {
    chk.addEventListener("change", updateMoreOptionsIndicator);
  });
  diceExprInput.addEventListener("input", updateMoreOptionsIndicator);

  function applyAndRollMacro(macro) {
    if (ctxApp.isBusy()) return;
    const parsed = parseExpression(macro.formula);
    if (!parsed) return;

    advMode = "normal";
    advBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.adv === "normal"));
    savedNormalQty = parsed.qty;
    diceQtyInput.value = String(parsed.qty);
    diceModInput.value = String(parsed.mod);
    diceExprInput.value = macro.formula;
    dropLowestCheck.checked = Boolean(macro.dropLowest);
    dropHighestCheck.checked = Boolean(macro.dropHighest);
    explodingCheck.checked = Boolean(macro.exploding);
    selectStandardDie(parsed.sides);
    updateUI();
    updateReadyText();
    diceRollBtn.click();
  }

  function openMacroEditor(macro) {
    if (ctxApp.isBusy()) return;
    editingMacroId = macro ? macro.id : null;
    macroTitleEl.textContent = macro ? "Edit Dice Macro" : "New Dice Macro";
    macroNameInput.value = macro ? macro.name : "";
    macroFormulaInput.value = macro ? macro.formula : `${getDiceQty()}d${activeCustomDie ? activeCustomDie.faces.length : selectedDie}${formatMod(getModifier())}`;
    macroDropLowCheck.checked = macro ? Boolean(macro.dropLowest) : dropLowestCheck.checked;
    macroDropHighCheck.checked = macro ? Boolean(macro.dropHighest) : dropHighestCheck.checked;
    macroExplodingCheck.checked = macro ? Boolean(macro.exploding) : explodingCheck.checked;
    macroDeleteBtn.classList.toggle("is-hidden", !macro);
    macroBackdrop.classList.add("is-open");
    macroNameInput.focus();
  }

  function closeMacroEditor() {
    macroBackdrop.classList.remove("is-open");
  }

  macroCancelBtn.addEventListener("click", closeMacroEditor);
  macroBackdrop.addEventListener("click", (e) => {
    if (e.target === macroBackdrop) closeMacroEditor();
  });

  macroDeleteBtn.addEventListener("click", () => {
    if (!editingMacroId) return;
    macros = macros.filter((m) => m.id !== editingMacroId);
    saveMacros();
    renderMacrosBar();
    closeMacroEditor();
  });

  macroSaveBtn.addEventListener("click", () => {
    const name = macroNameInput.value.trim() || "Custom Macro";
    const formula = macroFormulaInput.value.trim() || "1d20";
    if (!parseExpression(formula)) {
      macroFormulaInput.focus();
      return;
    }
    const payload = {
      id: editingMacroId || `m-${Date.now()}`,
      name,
      formula,
      dropLowest: macroDropLowCheck.checked,
      dropHighest: macroDropHighCheck.checked,
      exploding: macroExplodingCheck.checked
    };
    if (editingMacroId) {
      const idx = macros.findIndex((m) => m.id === editingMacroId);
      if (idx >= 0) macros[idx] = payload;
    } else {
      macros.push(payload);
    }
    saveMacros();
    renderMacrosBar();
    closeMacroEditor();
  });

  /* ===== Core Die State & Helpers ===== */
  function getDieButtons() {
    return diceTypeGroup.querySelectorAll(".pill-btn");
  }

  function getActiveDieLabel() {
    if (activeCustomDie) return activeCustomDie.name;
    return `${selectedDie}-sided`;
  }

  function getActiveFaces() {
    if (activeCustomDie) return activeCustomDie.faces;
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

  function renderDiceTray(dieItems, dieLabel, rolling) {
    diceTray.innerHTML = "";
    dieItems.forEach((item) => {
      let extraClass = "";
      if (rolling) {
        extraClass = " is-rolling";
      } else if (item.dropped) {
        extraClass = " is-dropped";
      } else if (item.chosen) {
        extraClass = " is-chosen";
      } else if (item.exploded) {
        extraClass = " is-exploded";
      } else if (item.crit) {
        extraClass = " is-crit";
      }

      const box = document.createElement("div");
      box.className = "die-box" + extraClass;
      const valSpan = document.createElement("span");
      valSpan.className = "die-val";
      valSpan.textContent = String(item.val) + (item.exploded ? "!" : "");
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
    const prefix = `${qty} × [${dieLabel}]`;
    diceSummary.textContent = `Ready to roll ${prefix}${formatMod(mod)}${advTag}.`;
  }

  function setNormalQty(nextQty) {
    const clamped = Math.max(1, Math.min(50, nextQty));
    savedNormalQty = clamped;
    if (advMode === "normal") {
      diceQtyInput.value = String(clamped);
      diceExprInput.value = "";
      renderDiceTray(Array.from({ length: clamped }, () => ({ val: "—" })), getActiveDieLabel(), false);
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
    if (current.length > 1) renderFacesEditor(shuffleArray(current));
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
    const customObj = { id: `custom-${customCounter}`, name, faces };
    customDice.push(customObj);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill-btn";
    btn.dataset.customId = customObj.id;
    btn.textContent = name;
    diceTypeGroup.appendChild(btn);

    diceExprInput.value = "";
    selectCustomDie(customObj);
    observedFaceCounts.clear();
    const qty = getDiceQty();
    renderDiceTray(Array.from({ length: qty }, () => ({ val: "—" })), getActiveDieLabel(), false);
    updateUI();
    updateReadyText();
    ctxApp.refreshFairness();
    closeCustomModal();
  });

  /* ===== Standard Die, Adv/Dis (FIXED: preserves selected die!), Qty, Notation ===== */
  diceOpenCustomBtn.addEventListener("click", openCustomModal);

  diceTypeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".pill-btn");
    if (!btn || ctxApp.isBusy()) return;

    diceExprInput.value = "";
    if (btn.dataset.customId) {
      const found = customDice.find((d) => d.id === btn.dataset.customId);
      if (found) selectCustomDie(found);
    } else if (btn.dataset.die) {
      selectStandardDie(parseInt(btn.dataset.die, 10));
    }

    observedFaceCounts.clear();
    const qty = getDiceQty();
    renderDiceTray(Array.from({ length: qty }, () => ({ val: "—" })), getActiveDieLabel(), false);
    updateUI();
    updateReadyText();
    ctxApp.refreshFairness();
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

      // Keep whichever die is currently selected (do NOT reset to d20!)
      diceExprInput.value = "";
      diceQtyInput.value = advMode !== "normal" ? "2" : String(savedNormalQty);

      const qty = getDiceQty();
      renderDiceTray(Array.from({ length: qty }, () => ({ val: "—" })), getActiveDieLabel(), false);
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
    if (!Number.isNaN(q) && q >= 1) savedNormalQty = Math.min(50, q);
    diceExprInput.value = "";
    const qty = getDiceQty();
    renderDiceTray(Array.from({ length: qty }, () => ({ val: "—" })), getActiveDieLabel(), false);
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
      renderDiceTray(Array.from({ length: parsed.qty }, () => ({ val: "—" })), `${parsed.sides}-sided`, false);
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
      dieLabel = `${exprParsed.sides}-sided`;
      qty = exprParsed.qty;
      mod = exprParsed.mod;
    }

    const numericFaces = faces.map((f) => Number(f)).filter((n) => !Number.isNaN(n));
    const allNumeric = numericFaces.length === faces.length;
    const maxNumericFace = allNumeric ? Math.max(...numericFaces) : undefined;
    const canExplode = explodingCheck.checked && allNumeric && new Set(numericFaces).size > 1;

    diceQtyInput.value = String(qty);
    ctxApp.setBusy(true);

    let ticks = 0;
    const timer = setInterval(() => {
      ticks++;
      Sound.tick();
      const preview = Array.from({ length: qty }, () => ({
        val: faces[randInt(0, faces.length - 1)]
      }));
      renderDiceTray(preview, dieLabel, true);

      if (ticks >= 7) {
        clearInterval(timer);

        const items = [];
        for (let i = 0; i < qty; i++) {
          let val = faces[randInt(0, faces.length - 1)];
          items.push({ val, exploded: false, dropped: false, chosen: false, crit: allNumeric && Number(val) === maxNumericFace });
          if (canExplode) {
            let chain = 0;
            while (Number(val) === maxNumericFace && chain < 20) {
              chain++;
              val = faces[randInt(0, faces.length - 1)];
              items.push({ val, exploded: true, dropped: false, chosen: false, crit: Number(val) === maxNumericFace });
            }
          }
        }

        // Record observed face counts
        items.forEach((it) => {
          const key = String(it.val);
          observedFaceCounts.set(key, (observedFaceCounts.get(key) || 0) + 1);
        });

        let baseTotal = 0;
        if (advMode === "adv" && items.length >= 2 && allNumeric) {
          const idx = Number(items[0].val) >= Number(items[1].val) ? 0 : 1;
          items.forEach((it, idx2) => {
            if (idx2 === idx) it.chosen = true;
            else it.dropped = true;
          });
          baseTotal = Number(items[idx].val);
        } else if (advMode === "dis" && items.length >= 2 && allNumeric) {
          const idx = Number(items[0].val) <= Number(items[1].val) ? 0 : 1;
          items.forEach((it, idx2) => {
            if (idx2 === idx) it.chosen = true;
            else it.dropped = true;
          });
          baseTotal = Number(items[idx].val);
        } else if (allNumeric) {
          // Drop Lowest / Drop Highest
          if (dropLowestCheck.checked && items.length > 1) {
            let minIdx = 0;
            items.forEach((it, idx) => {
              if (!it.dropped && Number(it.val) < Number(items[minIdx].val)) minIdx = idx;
            });
            items[minIdx].dropped = true;
          }
          if (dropHighestCheck.checked && items.filter((it) => !it.dropped).length > 1) {
            let maxIdx = items.findIndex((it) => !it.dropped);
            items.forEach((it, idx) => {
              if (!it.dropped && Number(it.val) > Number(items[maxIdx].val)) maxIdx = idx;
            });
            if (maxIdx >= 0) items[maxIdx].dropped = true;
          }
          baseTotal = items.reduce((sum, it) => (it.dropped ? sum : sum + Number(it.val)), 0);
        }

        if (allNumeric) {
          items.forEach((it) => {
            if (!it.dropped) {
              totalRollsCount++;
              totalDiceSum += Number(it.val);
            }
          });
        }

        const total = allNumeric ? baseTotal + mod : items.map((i) => i.val).join(", ");
        renderDiceTray(items, dieLabel, false);

        const modStr = allNumeric ? formatMod(mod) : "";
        const advStr = advMode === "adv" ? " (Adv)" : advMode === "dis" ? " (Dis)" : "";
        const labelPrefix = `${qty} × [${dieLabel}]${advStr}${modStr}`;

        diceSummary.innerHTML = `${labelPrefix} Total: <strong>${total}</strong>`;
        const rollVals = items.map((i) => (i.dropped ? `(${i.val})` : String(i.val) + (i.exploded ? "!" : "")));
        const detail =
          items.length === 1 && (!allNumeric || mod === 0)
            ? `${labelPrefix} → ${total}`
            : `${labelPrefix} [${rollVals.join(", ")}] = ${total}`;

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
    dropLowestCheck.disabled = busy;
    dropHighestCheck.disabled = busy;
    explodingCheck.disabled = busy;
    addMacroBtn.disabled = busy;
    resetMacrosBtn.disabled = busy;
    updateMoreOptionsIndicator();
    renderMacrosBar();
  }

  renderMacrosBar();
  renderDiceTray([{ val: "—" }], "20-sided", false);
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
          label: "Observed Avg",
          value: totalRollsCount > 0 ? `${observedAvg} (${totalRollsCount} dice)` : "0 dice"
        }
      ];
    },
    getDistributionData(simCount) {
      const faces = getActiveFaces();
      const totalFaces = faces.length;
      const uniqueFaces = Array.from(new Set(faces.map(String)));
      if (uniqueFaces.length > 30) return null; // keep table compact

      const faceFreq = new Map();
      faces.forEach((f) => {
        const k = String(f);
        faceFreq.set(k, (faceFreq.get(k) || 0) + 1);
      });

      const counts = new Map();
      if (simCount) {
        for (let i = 0; i < simCount; i++) {
          const k = String(faces[randInt(0, totalFaces - 1)]);
          counts.set(k, (counts.get(k) || 0) + 1);
        }
      } else {
        uniqueFaces.forEach((k) => counts.set(k, observedFaceCounts.get(k) || 0));
      }

      const totalObs = Array.from(counts.values()).reduce((a, b) => a + b, 0);
      return uniqueFaces.map((k) => {
        const obs = counts.get(k) || 0;
        const expPct = formatPct(faceFreq.get(k) || 0, totalFaces);
        return {
          label: k,
          obs,
          obsPct: totalObs > 0 ? formatPct(obs, totalObs) : "0.00%",
          expPct
        };
      });
    },
    resetStats() {
      totalRollsCount = 0;
      totalDiceSum = 0;
      observedFaceCounts.clear();
    }
  };
};
