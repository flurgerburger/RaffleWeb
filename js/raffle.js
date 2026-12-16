window.createRaffleTool = function createRaffleTool(ctxApp) {
  const SLOT_ITEM_HEIGHT = 64;
  const {
    secureRandom,
    randInt,
    shuffleArray,
    easeOutQuart,
    wrapIndex,
    parseInput,
    parseWeightedInput,
    getSliceColors,
    getContrastTextColor,
    formatPct
  } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const entriesInput = document.getElementById("entries-input");
  const populateBtn = document.getElementById("raffle-populate-btn");
  const clearInputBtn = document.getElementById("raffle-clear-input-btn");
  const poolCount = document.getElementById("pool-count");
  const poolShuffleBtn = document.getElementById("pool-shuffle-btn");
  const sendToBtn = document.getElementById("send-to-btn");
  const sendToMenu = document.getElementById("send-to-menu");
  const poolList = document.getElementById("pool-list");
  const raffleSubTabs = document.querySelectorAll("[data-raffle-mode]");
  const drawCountInput = document.getElementById("raffle-draw-count");
  const autoElimCheckbox = document.getElementById("raffle-auto-elim");
  const suspenseToggle = document.getElementById("raffle-suspense-toggle");
  const wheelWrapper = document.getElementById("wheel-wrapper");
  const wheelCanvas = document.getElementById("wheel-canvas");
  const wheelCtx = wheelCanvas.getContext("2d");
  const slotWrapper = document.getElementById("slot-wrapper");
  const slotStrip = document.getElementById("slot-strip");
  const drawCardWrapper = document.getElementById("draw-card-wrapper");
  const drawCard = document.getElementById("draw-card");
  const drawCardValue = document.getElementById("draw-card-value");
  const raffleResetBtn = document.getElementById("raffle-reset-btn");
  const raffleSpinBtn = document.getElementById("raffle-spin-btn");
  const winnerBanner = document.getElementById("winner-banner");
  const winnerBannerLabel = winnerBanner.querySelector(".winner-banner-label");
  const winnerBannerValue = document.getElementById("winner-banner-value");
  const removeWinnerKeepBtn = document.getElementById("remove-winner-keep-btn");
  const pinPodiumBtn = document.getElementById("pin-podium-btn");
  const podiumBox = document.getElementById("podium-box");
  const podiumClearBtn = document.getElementById("podium-clear-btn");

  const turnOrderBackdrop = document.getElementById("turn-order-backdrop");
  const turnOrderList = document.getElementById("turn-order-list");
  const turnOrderCloseBtn = document.getElementById("turn-order-close-btn");
  const turnOrderReshuffleBtn = document.getElementById("turn-order-reshuffle-btn");
  const turnOrderCopyBtn = document.getElementById("turn-order-copy-btn");

  let entries = []; // { name: string, paused: boolean }
  let inputDirty = false;
  let mode = "wheel";
  let wheelRotation = 0;
  let slotIndex = 0;
  let lastWinners = [];
  let lastWinnersRemoved = false;
  let lastWinnerName = "";
  const podium = ["", "", ""];
  let currentTurnOrder = [];
  const observedRaffleCounts = new Map();

  function getActiveEntries() {
    return entries.filter((e) => !e.paused);
  }

  function getTotalWeight(list) {
    return list.reduce((sum, e) => sum + (e.weight || 1), 0);
  }

  function pickWeightedIndex(list) {
    const total = getTotalWeight(list);
    if (total <= 0) return 0;
    const allInts = list.every((e) => Number.isInteger(e.weight || 1));
    let target = allInts ? randInt(0, total - 1) + 0.5 : secureRandom() * total;
    let acc = 0;
    for (let i = 0; i < list.length; i++) {
      acc += list[i].weight || 1;
      if (target < acc) return i;
    }
    return list.length - 1;
  }

  function resizeWheel() {
    const size = wheelWrapper.clientWidth;
    if (size <= 0) return;
    const dpr = window.devicePixelRatio || 1;
    wheelCanvas.width = Math.floor(size * dpr);
    wheelCanvas.height = Math.floor(size * dpr);
    wheelCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawWheel(size);
  }

  function drawWheel(displaySize) {
    const size = displaySize || wheelWrapper.clientWidth;
    if (size <= 0) return;
    const cx = size / 2;
    const cy = size / 2;
    const radius = Math.max(10, size / 2 - 8);
    const active = getActiveEntries();

    wheelCtx.clearRect(0, 0, size, size);

    if (active.length === 0) {
      wheelCtx.beginPath();
      wheelCtx.arc(cx, cy, radius, 0, Math.PI * 2);
      wheelCtx.fillStyle = "#0f0f12";
      wheelCtx.fill();
      wheelCtx.lineWidth = 2;
      wheelCtx.strokeStyle = "#27272f";
      wheelCtx.stroke();

      wheelCtx.beginPath();
      wheelCtx.arc(cx, cy, 8, 0, Math.PI * 2);
      wheelCtx.fillStyle = "#27272f";
      wheelCtx.fill();
      return;
    }

    const count = active.length;
    const totalWeight = getTotalWeight(active);
    const colors = getSliceColors(count);
    let angleCursor = wheelRotation;

    for (let i = 0; i < count; i++) {
      const sliceAngle = (Math.PI * 2) * ((active[i].weight || 1) / totalWeight);
      const startAngle = angleCursor;
      const endAngle = startAngle + sliceAngle;
      angleCursor = endAngle;

      wheelCtx.beginPath();
      wheelCtx.moveTo(cx, cy);
      wheelCtx.arc(cx, cy, radius, startAngle, endAngle);
      wheelCtx.closePath();
      wheelCtx.fillStyle = colors[i];
      wheelCtx.fill();

      if (count > 1 && count <= 180) {
        wheelCtx.lineWidth = count > 60 ? 0.75 : 1.5;
        wheelCtx.strokeStyle = "#0b0b0d";
        wheelCtx.stroke();
      }

      if (count <= 72 && sliceAngle > 0.045) {
        wheelCtx.save();
        wheelCtx.translate(cx, cy);
        wheelCtx.rotate(startAngle + sliceAngle / 2);

        const fontSize = Math.max(
          9,
          Math.min(14, Math.floor((radius * 0.42) / Math.max(1, count * 0.16)))
        );
        wheelCtx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        wheelCtx.fillStyle = getContrastTextColor(colors[i]);
        wheelCtx.textAlign = "right";
        wheelCtx.textBaseline = "middle";

        const maxTextWidth = radius * 0.68;
        let label = active[i].name;
        if (wheelCtx.measureText(label).width > maxTextWidth) {
          while (label.length > 1 && wheelCtx.measureText(label + "...").width > maxTextWidth) {
            label = label.slice(0, -1);
          }
          label += "...";
        }
        wheelCtx.fillText(label, radius - 14, 0);
        wheelCtx.restore();
      }
    }

    wheelCtx.beginPath();
    wheelCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    wheelCtx.lineWidth = 2;
    wheelCtx.strokeStyle = "#3a3a46";
    wheelCtx.stroke();

    wheelCtx.beginPath();
    wheelCtx.arc(cx, cy, 9, 0, Math.PI * 2);
    wheelCtx.fillStyle = "#0b0b0d";
    wheelCtx.fill();
    wheelCtx.lineWidth = 2;
    wheelCtx.strokeStyle = "#e11d48";
    wheelCtx.stroke();
  }

  function renderSlot(scrollPos) {
    const active = getActiveEntries();
    const pos = typeof scrollPos === "number" ? scrollPos : slotIndex;
    if (active.length === 0) {
      slotStrip.style.transform = "translateY(0px)";
      slotStrip.innerHTML =
        '<div class="slot-item is-empty"></div>' +
        '<div class="slot-item is-empty">No active entries</div>' +
        '<div class="slot-item is-empty"></div>';
      return;
    }

    const count = active.length;
    const baseIndex = Math.floor(pos);
    const frac = pos - baseIndex;

    slotStrip.innerHTML = "";
    for (let offset = -2; offset <= 2; offset++) {
      const div = document.createElement("div");
      div.className = "slot-item";
      div.textContent = active[wrapIndex(baseIndex + offset, count)].name;
      slotStrip.appendChild(div);
    }

    const translateY = -(1 + frac) * SLOT_ITEM_HEIGHT;
    slotStrip.style.transform = `translateY(${translateY}px)`;
  }

  function renderPool() {
    const activeCount = getActiveEntries().length;
    poolCount.textContent =
      activeCount === entries.length
        ? String(entries.length)
        : `${activeCount}/${entries.length}`;
    poolList.innerHTML = "";

    if (entries.length === 0) {
      const empty = document.createElement("li");
      empty.className = "pool-empty";
      empty.textContent =
        "Tip: Paste comma-separated names or type a single number like 50 to auto-generate 1–50.";
      poolList.appendChild(empty);
      return;
    }

    const busy = ctxApp.isBusy();
    entries.forEach((item, idx) => {
      const li = document.createElement("li");
      li.className = "pool-item" + (item.paused ? " is-paused" : "");

      const span = document.createElement("span");
      span.className = "pool-item-name";
      span.textContent = item.name;
      span.title = item.paused ? `${item.name} (Paused)` : item.name;

      const actions = document.createElement("div");
      actions.className = "pool-item-actions";

      if (item.weight > 1) {
        const wBadge = document.createElement("span");
        wBadge.className = "badge";
        wBadge.textContent = `${item.weight}x`;
        actions.appendChild(wBadge);
      }

      const wDecBtn = document.createElement("button");
      wDecBtn.type = "button";
      wDecBtn.className = "pool-action-btn";
      wDecBtn.textContent = "−";
      wDecBtn.title = "Decrease weight";
      wDecBtn.disabled = busy || item.weight <= 1;
      wDecBtn.addEventListener("click", () => {
        if (ctxApp.isBusy() || item.weight <= 1) return;
        item.weight = Math.max(1, item.weight - 1);
        wheelRotation = 0;
        drawWheel();
        renderPool();
        ctxApp.refreshFairness();
      });

      const wIncBtn = document.createElement("button");
      wIncBtn.type = "button";
      wIncBtn.className = "pool-action-btn";
      wIncBtn.textContent = "+";
      wIncBtn.title = "Increase weight";
      wIncBtn.disabled = busy;
      wIncBtn.addEventListener("click", () => {
        if (ctxApp.isBusy()) return;
        item.weight = (item.weight || 1) + 1;
        wheelRotation = 0;
        drawWheel();
        renderPool();
        ctxApp.refreshFairness();
      });

      actions.appendChild(wDecBtn);
      actions.appendChild(wIncBtn);

      const pauseBtn = document.createElement("button");
      pauseBtn.type = "button";
      pauseBtn.className = "pool-action-btn";
      pauseBtn.textContent = item.paused ? "▶" : "⏸";
      pauseBtn.title = item.paused ? "Resume entry" : "Pause / Bench entry";
      pauseBtn.setAttribute("aria-label", item.paused ? `Resume ${item.name}` : `Pause ${item.name}`);
      pauseBtn.disabled = busy;
      pauseBtn.addEventListener("click", () => {
        if (ctxApp.isBusy()) return;
        item.paused = !item.paused;
        wheelRotation = 0;
        slotIndex = 0;
        drawWheel();
        renderSlot();
        renderPool();
        updateUI();
        ctxApp.refreshFairness();
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "pool-action-btn";
      removeBtn.textContent = "×";
      removeBtn.title = "Remove";
      removeBtn.setAttribute("aria-label", `Remove ${item.name}`);
      removeBtn.disabled = busy;
      removeBtn.addEventListener("click", () => {
        if (ctxApp.isBusy()) return;
        const [removed] = entries.splice(idx, 1);
        ctxApp.pushRemovalUndo({ type: "raffle", items: [{ index: idx, entry: removed }] });
        wheelRotation = 0;
        slotIndex = 0;
        drawWheel();
        renderSlot();
        renderPool();
        updateUI();
        ctxApp.refreshFairness();
      });

      actions.appendChild(pauseBtn);
      actions.appendChild(removeBtn);
      li.appendChild(span);
      li.appendChild(actions);
      poolList.appendChild(li);
    });
  }

  function updateUI() {
    const busy = ctxApp.isBusy();
    const activeCount = getActiveEntries().length;
    const hasPending = parseInput(entriesInput.value).length > 0;
    const canSpin = activeCount > 0 || (inputDirty && hasPending);
    const hasAnything = entries.length > 0 || entriesInput.value.trim().length > 0;

    raffleSpinBtn.disabled = !canSpin || busy;
    raffleSpinBtn.textContent = mode === "card" ? "Draw" : "Spin";
    raffleResetBtn.disabled = !hasAnything || busy;
    populateBtn.disabled = !hasPending || busy;
    clearInputBtn.disabled = !hasAnything || busy;
    poolShuffleBtn.disabled = entries.length < 2 || busy;
    sendToBtn.disabled = activeCount === 0 || busy;
    entriesInput.disabled = busy;
    drawCountInput.disabled = busy;
    autoElimCheckbox.disabled = busy;
    suspenseToggle.disabled = busy;
    raffleSubTabs.forEach((t) => (t.disabled = busy));
    removeWinnerKeepBtn.disabled = busy || lastWinnersRemoved || lastWinners.length === 0;
    pinPodiumBtn.disabled = busy || !lastWinnerName;

    poolList.querySelectorAll(".pool-action-btn").forEach((btn) => {
      btn.disabled = busy;
    });
  }

  function renderPodium() {
    const hasAny = podium.some((n) => n !== "");
    podiumBox.classList.toggle("is-hidden", !hasAny);
    podium.forEach((name, idx) => {
      const slotEl = podiumBox.querySelector(`[data-podium-slot="${idx}"]`);
      if (!slotEl) return;
      slotEl.classList.toggle("is-filled", name !== "");
      const nameEl = slotEl.querySelector(".podium-name");
      nameEl.textContent = name || "—";
      nameEl.title = name || "";
    });
  }

  function suspenseEase(t) {
    // Smooth, continuous deceleration with a long, tense slow-mo finish (no abrupt speed jumps)
    return 1 - Math.pow(1 - t, 3);
  }

  function setMode(next) {
    if (ctxApp.isBusy() || mode === next) return;
    mode = next;
    raffleSubTabs.forEach((btn) => {
      const match = btn.dataset.raffleMode === next;
      btn.classList.toggle("is-active", match);
      btn.setAttribute("aria-selected", String(match));
    });
    wheelWrapper.classList.toggle("is-hidden", next !== "wheel");
    slotWrapper.classList.toggle("is-hidden", next !== "slot");
    drawCardWrapper.classList.toggle("is-hidden", next !== "card");

    if (next === "wheel") resizeWheel();
    if (next === "slot") renderSlot();
    updateUI();
  }

  function syncFromInput() {
    const parsed = parseWeightedInput(entriesInput.value);
    entries = parsed.map((item) => ({ name: item.name, weight: item.weight, paused: false }));
    inputDirty = false;
    wheelRotation = 0;
    slotIndex = 0;
    drawWheel();
    renderSlot();
    renderPool();
    updateUI();
    ctxApp.refreshFairness();
  }

  function restorePool() {
    syncFromInput();
    winnerBanner.classList.remove("is-visible");
    lastWinners = [];
    lastWinnersRemoved = false;
    drawCardValue.textContent = "Ready";
    updateUI();
  }

  function resetAll() {
    if (ctxApp.isBusy()) return;
    entries = [];
    inputDirty = false;
    entriesInput.value = "";
    wheelRotation = 0;
    slotIndex = 0;
    lastWinners = [];
    lastWinnersRemoved = false;
    winnerBanner.classList.remove("is-visible");
    drawCardValue.textContent = "Ready";
    drawWheel();
    renderSlot();
    renderPool();
    updateUI();
    ctxApp.refreshFairness();
    entriesInput.focus();
  }

  function eliminateWinners(winnerRefs) {
    // winnerRefs: array of entry object references
    const removedRecords = [];
    for (let i = entries.length - 1; i >= 0; i--) {
      if (winnerRefs.includes(entries[i])) {
        const [removed] = entries.splice(i, 1);
        removedRecords.unshift({ index: i, entry: removed });
      }
    }
    if (removedRecords.length > 0) {
      ctxApp.pushRemovalUndo({ type: "raffle", items: removedRecords });
    }
    wheelRotation = 0;
    slotIndex = 0;
    drawWheel();
    renderSlot();
    renderPool();
    ctxApp.refreshFairness();
  }

  function finishDraw(pickedEntries, totalWeightBefore) {
    const names = pickedEntries.map((e) => e.name);
    const display = names.join(", ");
    const w = pickedEntries[0] ? pickedEntries[0].weight || 1 : 1;
    const odds = formatPct(w, totalWeightBefore);

    names.forEach((n) => {
      observedRaffleCounts.set(n, (observedRaffleCounts.get(n) || 0) + 1);
    });

    lastWinners = pickedEntries.slice();
    lastWinnersRemoved = false;
    lastWinnerName = names[0] || "";

    winnerBannerValue.textContent = display;
    winnerBanner.classList.add("is-visible");

    if (autoElimCheckbox.checked) {
      eliminateWinners(pickedEntries);
      lastWinnersRemoved = true;
      removeWinnerKeepBtn.textContent = "Auto-Removed from Pool";
    } else {
      removeWinnerKeepBtn.textContent =
        pickedEntries.length > 1 ? "Remove Winners & Keep Open" : "Remove Winner & Keep Open";
    }

    const remaining = getActiveEntries().length;
    ctxApp.addHistory(
      "raffle",
      "Raffle",
      display,
      `${remaining} active · ${w} of ${totalWeightBefore} (${odds})`
    );
    Sound.chime();
    ctxApp.setBusy(false);
  }

  function spinWheelTo(activeIndex, onDone, isMulti) {
    const active = getActiveEntries();
    const count = active.length;
    const totalWeight = getTotalWeight(active);
    let sliceStart = 0;
    for (let i = 0; i < activeIndex; i++) {
      sliceStart += (Math.PI * 2) * ((active[i].weight || 1) / totalWeight);
    }
    const sliceSpan = (Math.PI * 2) * ((active[activeIndex].weight || 1) / totalWeight);
    const offset = (0.15 + secureRandom() * 0.7) * sliceSpan;
    const desiredMod = -Math.PI / 2 - (sliceStart + offset);
    const twoPi = Math.PI * 2;
    const avgSliceAngle = twoPi / count;
    const currentMod = ((wheelRotation % twoPi) + twoPi) % twoPi;
    const targetMod = ((desiredMod % twoPi) + twoPi) % twoPi;
    let deltaMod = targetMod - currentMod;
    if (deltaMod <= 0) deltaMod += twoPi;

    const extraSpins = (isMulti ? 3 + randInt(0, 1) : 5 + randInt(0, 2)) * twoPi;
    const startRot = wheelRotation;
    const totalDelta = extraSpins + deltaMod;
    const isSuspense = suspenseToggle.checked;
    const duration = (isMulti ? (isSuspense ? 4200 : 2300) : isSuspense ? 7600 : 3600) + randInt(0, 400);
    const startTime = performance.now();
    let lastSliceTick = -1;

    function frame(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = isSuspense ? suspenseEase(progress) : easeOutQuart(progress);
      wheelRotation = startRot + totalDelta * eased;
      drawWheel();

      const currentSlice = Math.floor(wheelRotation / avgSliceAngle);
      if (currentSlice !== lastSliceTick) {
        lastSliceTick = currentSlice;
        Sound.tick();
      }

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        wheelRotation = startRot + totalDelta;
        drawWheel();
        onDone();
      }
    }
    requestAnimationFrame(frame);
  }

  function spinSlotTo(activeIndex, onDone, isMulti) {
    const active = getActiveEntries();
    const count = active.length;
    const currentMod = wrapIndex(slotIndex, count);
    let deltaMod = activeIndex - currentMod;
    if (deltaMod <= 0) deltaMod += count;

    const minItems = isMulti ? Math.max(14, count * 2) : Math.max(24, count * 4);
    const extraCycles = Math.ceil(minItems / count) * count;
    const startIdx = slotIndex;
    const totalDelta = extraCycles + deltaMod;
    const isSuspense = suspenseToggle.checked;
    const duration = (isMulti ? (isSuspense ? 3800 : 2100) : isSuspense ? 7000 : 3200) + randInt(0, 400);
    const startTime = performance.now();
    let lastRowTick = -1;

    function frame(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = isSuspense ? suspenseEase(progress) : easeOutQuart(progress);
      const pos = startIdx + totalDelta * eased;
      renderSlot(pos);

      const row = Math.floor(pos);
      if (row !== lastRowTick) {
        lastRowTick = row;
        Sound.tick();
      }

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        slotIndex = wrapIndex(startIdx + totalDelta, count);
        renderSlot(slotIndex);
        onDone();
      }
    }
    requestAnimationFrame(frame);
  }

  function drawCardTo(label, onDone) {
    const isSuspense = suspenseToggle.checked;
    drawCard.classList.add("is-flipping");
    drawCardValue.textContent = isSuspense ? "Revealing..." : "Drawing...";
    Sound.flip();
    setTimeout(() => {
      drawCard.classList.remove("is-flipping");
      drawCardValue.textContent = label;
      onDone();
    }, isSuspense ? 1050 : 260);
  }

  raffleSubTabs.forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.raffleMode));
  });

  raffleSpinBtn.addEventListener("click", () => {
    if (ctxApp.isBusy()) return;
    if (inputDirty) syncFromInput();
    const active = getActiveEntries();
    if (active.length === 0) return;

    const rawK = parseInt(drawCountInput.value, 10);
    const k = Math.max(1, Math.min(active.length, Number.isNaN(rawK) ? 1 : rawK));
    drawCountInput.value = String(k);

    ctxApp.setBusy(true);
    winnerBannerLabel.textContent = "Selected Winner";

    if (k === 1) {
      const totalWeightBefore = getTotalWeight(active);
      const winnerIdx = pickWeightedIndex(active);
      const picked = [active[winnerIdx]];
      if (mode === "wheel") {
        spinWheelTo(winnerIdx, () => finishDraw(picked, totalWeightBefore), false);
      } else if (mode === "slot") {
        spinSlotTo(winnerIdx, () => finishDraw(picked, totalWeightBefore), false);
      } else {
        drawCardTo(picked[0].name, () => finishDraw(picked, totalWeightBefore));
      }
      return;
    }

    const pickedBatch = [];

    function runStep(stepNum) {
      const currentActive = getActiveEntries();
      const eligible = autoElimCheckbox.checked
        ? currentActive
        : currentActive.filter((e) => !pickedBatch.includes(e));

      if (eligible.length === 0 || stepNum > k) {
        lastWinners = autoElimCheckbox.checked ? [] : pickedBatch.slice();
        lastWinnersRemoved = autoElimCheckbox.checked;
        removeWinnerKeepBtn.textContent = autoElimCheckbox.checked
          ? "Auto-Removed from Pool"
          : "Remove Winners & Keep Open";
        ctxApp.setBusy(false);
        return;
      }

      const totalWeightBefore = getTotalWeight(eligible);
      const chosen = eligible[pickWeightedIndex(eligible)];
      const activeIdx = currentActive.indexOf(chosen);

      function onLand() {
        pickedBatch.push(chosen);
        lastWinnerName = chosen.name;
        observedRaffleCounts.set(chosen.name, (observedRaffleCounts.get(chosen.name) || 0) + 1);
        winnerBannerLabel.textContent =
          stepNum < k ? `Drawing ${stepNum} of ${k}` : `All ${k} Winners Selected`;
        winnerBannerValue.textContent = pickedBatch.map((e) => e.name).join(", ");
        winnerBanner.classList.add("is-visible");

        if (autoElimCheckbox.checked) {
          eliminateWinners([chosen]);
        }

        const w = chosen.weight || 1;
        ctxApp.addHistory(
          "raffle",
          "Raffle",
          chosen.name,
          `Draw ${stepNum}/${k} · ${getActiveEntries().length} active · ${w} of ${totalWeightBefore} (${formatPct(w, totalWeightBefore)})`
        );
        Sound.chime();

        if (stepNum < k) {
          setTimeout(() => runStep(stepNum + 1), 850);
        } else {
          lastWinners = autoElimCheckbox.checked ? [] : pickedBatch.slice();
          lastWinnersRemoved = autoElimCheckbox.checked;
          removeWinnerKeepBtn.textContent = autoElimCheckbox.checked
            ? "Auto-Removed from Pool"
            : "Remove Winners & Keep Open";
          ctxApp.setBusy(false);
        }
      }

      if (mode === "wheel") {
        spinWheelTo(activeIdx, onLand, true);
      } else if (mode === "slot") {
        spinSlotTo(activeIdx, onLand, true);
      } else {
        drawCardTo(chosen.name, onLand);
      }
    }

    runStep(1);
  });

  removeWinnerKeepBtn.addEventListener("click", () => {
    if (ctxApp.isBusy() || lastWinnersRemoved || lastWinners.length === 0) return;
    eliminateWinners(lastWinners);
    lastWinnersRemoved = true;
    lastWinners = [];
    removeWinnerKeepBtn.textContent = "Removed from Pool";
    updateUI();
  });

  raffleResetBtn.addEventListener("click", resetAll);
  clearInputBtn.addEventListener("click", resetAll);
  populateBtn.addEventListener("click", () => {
    if (!ctxApp.isBusy()) {
      syncFromInput();
      Sound.tick();
    }
  });

  poolShuffleBtn.addEventListener("click", () => {
    if (ctxApp.isBusy() || entries.length < 2) return;
    entries = shuffleArray(entries);
    wheelRotation = 0;
    slotIndex = 0;
    drawWheel();
    renderSlot();
    renderPool();
    updateUI();
    Sound.tick();
  });

  sendToBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (ctxApp.isBusy() || getActiveEntries().length === 0) return;
    sendToMenu.classList.toggle("is-open");
  });

  document.addEventListener("click", () => {
    sendToMenu.classList.remove("is-open");
  });

  sendToMenu.addEventListener("click", (e) => {
    const item = e.target.closest("[data-send-target]");
    if (!item) return;
    sendToMenu.classList.remove("is-open");
    const target = item.dataset.sendTarget;
    const activeNames = getActiveEntries().map((en) => en.name);
    if (activeNames.length === 0) return;

    if (target === "teams") {
      ctxApp.sendToTeams(activeNames);
    } else if (target === "tournament") {
      ctxApp.sendToTournament(activeNames);
    } else if (target === "turn-order") {
      openTurnOrderModal(activeNames);
    }
  });

  function renderTurnOrderList() {
    turnOrderList.innerHTML = "";
    currentTurnOrder.forEach((name) => {
      const li = document.createElement("li");
      li.style.padding = "0.25rem 0";
      li.textContent = name;
      turnOrderList.appendChild(li);
    });
  }

  function openTurnOrderModal(names) {
    currentTurnOrder = shuffleArray(names);
    renderTurnOrderList();
    turnOrderBackdrop.classList.add("is-open");
  }

  turnOrderCloseBtn.addEventListener("click", () => turnOrderBackdrop.classList.remove("is-open"));
  turnOrderBackdrop.addEventListener("click", (e) => {
    if (e.target === turnOrderBackdrop) turnOrderBackdrop.classList.remove("is-open");
  });
  turnOrderReshuffleBtn.addEventListener("click", () => {
    currentTurnOrder = shuffleArray(currentTurnOrder);
    renderTurnOrderList();
    Sound.tick();
  });
  turnOrderCopyBtn.addEventListener("click", () => {
    const text = currentTurnOrder.map((n, i) => `${i + 1}. ${n}`).join("\n");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        turnOrderCopyBtn.textContent = "Copied!";
        setTimeout(() => (turnOrderCopyBtn.textContent = "Copy Order"), 1400);
      }).catch(() => {});
    }
  });

  pinPodiumBtn.addEventListener("click", () => {
    if (!lastWinnerName) return;
    const emptyIdx = podium.findIndex((x) => x === "");
    const targetIdx = emptyIdx >= 0 ? emptyIdx : 2;
    podium[targetIdx] = lastWinnerName;
    renderPodium();
  });

  podiumClearBtn.addEventListener("click", () => {
    podium[0] = "";
    podium[1] = "";
    podium[2] = "";
    renderPodium();
  });

  podiumBox.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-podium-clear]");
    if (!btn) return;
    const idx = parseInt(btn.dataset.podiumClear, 10);
    if (idx >= 0 && idx < 3) {
      podium[idx] = "";
      renderPodium();
    }
  });

  entriesInput.addEventListener("input", () => {
    inputDirty = true;
    updateUI();
  });

  entriesInput.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      syncFromInput();
    }
  });

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(() => {
      if (ctxApp.getActiveTool() === "raffle" && mode === "wheel") {
        resizeWheel();
      }
    });
    observer.observe(wheelWrapper);
  } else {
    window.addEventListener("resize", () => {
      if (ctxApp.getActiveTool() === "raffle" && mode === "wheel") {
        resizeWheel();
      }
    });
  }

  resizeWheel();
  renderSlot();
  renderPool();
  updateUI();

  return {
    updateUI,
    restorePool,
    getActiveNames() {
      return getActiveEntries().map((e) => e.name);
    },
    triggerPrimary() {
      if (!raffleSpinBtn.disabled) raffleSpinBtn.click();
    },
    onActivate() {
      if (mode === "wheel") resizeWheel();
    },
    undoRemoval(items) {
      // Re-insert sorted by original index
      items
        .slice()
        .sort((a, b) => a.index - b.index)
        .forEach(({ index, entry }) => {
          const pos = Math.min(index, entries.length);
          entries.splice(pos, 0, entry);
        });
      wheelRotation = 0;
      slotIndex = 0;
      drawWheel();
      renderSlot();
      renderPool();
      updateUI();
    },
    getFairnessStats() {
      const active = getActiveEntries();
      const total = entries.length;
      const totalWeight = getTotalWeight(active);
      const isWeighted = active.some((e) => (e.weight || 1) !== 1);
      return [
        { label: "RNG Source", value: "crypto.getRandomValues()" },
        { label: "Active / Total Pool", value: `${active.length} / ${total}` },
        {
          label: isWeighted ? "Total Active Weight" : "Odds per Active Entry",
          value:
            active.length === 0
              ? "—"
              : isWeighted
              ? `${totalWeight} (weighted)`
              : `1 of ${active.length} (${formatPct(1, active.length)})`
        }
      ];
    },
    getDistributionData(simCount) {
      const active = getActiveEntries();
      if (active.length === 0 || active.length > 30) return null;
      const totalWeight = getTotalWeight(active);
      const counts = new Map();
      if (simCount) {
        for (let i = 0; i < simCount; i++) {
          const pick = active[pickWeightedIndex(active)].name;
          counts.set(pick, (counts.get(pick) || 0) + 1);
        }
      } else {
        active.forEach((e) => counts.set(e.name, observedRaffleCounts.get(e.name) || 0));
      }
      const totalObs = Array.from(counts.values()).reduce((a, b) => a + b, 0);
      return active.map((e) => {
        const obs = counts.get(e.name) || 0;
        const w = e.weight || 1;
        return {
          label: w > 1 ? `${e.name} (${w}x)` : e.name,
          obs,
          obsPct: totalObs > 0 ? formatPct(obs, totalObs) : "0.00%",
          expPct: formatPct(w, totalWeight)
        };
      });
    },
    exportState() {
      return {
        rawInput: entriesInput.value,
        entries: entries.map((e) => ({ name: e.name, weight: e.weight || 1, paused: e.paused }))
      };
    },
    importState(data) {
      if (!data) return;
      if (typeof data.rawInput === "string") {
        entriesInput.value = data.rawInput;
      }
      if (Array.isArray(data.entries)) {
        entries = data.entries.map((e) =>
          typeof e === "string"
            ? { name: e, weight: 1, paused: false }
            : { name: String(e.name), weight: Math.max(0.1, Number(e.weight) || 1), paused: Boolean(e.paused) }
        );
        inputDirty = false;
      } else {
        syncFromInput();
      }
      wheelRotation = 0;
      slotIndex = 0;
      drawWheel();
      renderSlot();
      renderPool();
      updateUI();
    }
  };
};
