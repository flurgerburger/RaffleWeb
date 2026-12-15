window.createRaffleTool = function createRaffleTool(ctxApp) {
  const SLOT_ITEM_HEIGHT = 64;
  const {
    secureRandom,
    easeOutQuart,
    wrapIndex,
    parseInput,
    getSliceColors,
    getContrastTextColor
  } = window.CoinFlipUtils;

  const entriesInput = document.getElementById("entries-input");
  const poolCount = document.getElementById("pool-count");
  const poolList = document.getElementById("pool-list");
  const raffleSubTabs = document.querySelectorAll("[data-raffle-mode]");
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
  const winnerBannerValue = document.getElementById("winner-banner-value");
  const removeWinnerKeepBtn = document.getElementById("remove-winner-keep-btn");

  let entries = [];
  let inputDirty = false;
  let mode = "wheel";
  let wheelRotation = 0;
  let slotIndex = 0;
  let lastWinnerIndex = -1;
  let lastWinnerRemoved = false;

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

    wheelCtx.clearRect(0, 0, size, size);

    if (entries.length === 0) {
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

    const count = entries.length;
    const sliceAngle = (Math.PI * 2) / count;
    const colors = getSliceColors(count);

    for (let i = 0; i < count; i++) {
      const startAngle = wheelRotation + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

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

      if (count <= 72) {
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
        let label = entries[i];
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
    const pos = typeof scrollPos === "number" ? scrollPos : slotIndex;
    if (entries.length === 0) {
      slotStrip.style.transform = "translateY(0px)";
      slotStrip.innerHTML =
        '<div class="slot-item is-empty"></div>' +
        '<div class="slot-item is-empty">No entries loaded</div>' +
        '<div class="slot-item is-empty"></div>';
      return;
    }

    const count = entries.length;
    const baseIndex = Math.floor(pos);
    const frac = pos - baseIndex;

    slotStrip.innerHTML = "";
    for (let offset = -2; offset <= 2; offset++) {
      const div = document.createElement("div");
      div.className = "slot-item";
      div.textContent = entries[wrapIndex(baseIndex + offset, count)];
      slotStrip.appendChild(div);
    }

    const translateY = -(1 + frac) * SLOT_ITEM_HEIGHT;
    slotStrip.style.transform = `translateY(${translateY}px)`;
  }

  function renderPool() {
    poolCount.textContent = String(entries.length);
    poolList.innerHTML = "";

    if (entries.length === 0) {
      const empty = document.createElement("li");
      empty.className = "pool-empty";
      empty.textContent = "No active entries.";
      poolList.appendChild(empty);
      return;
    }

    const busy = ctxApp.isBusy();
    entries.forEach((name, idx) => {
      const li = document.createElement("li");
      li.className = "pool-item";

      const span = document.createElement("span");
      span.className = "pool-item-name";
      span.textContent = name;
      span.title = name;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pool-remove";
      btn.textContent = "×";
      btn.setAttribute("aria-label", `Remove ${name}`);
      btn.disabled = busy;
      btn.addEventListener("click", () => {
        if (ctxApp.isBusy()) return;
        entries.splice(idx, 1);
        wheelRotation = 0;
        slotIndex = 0;
        drawWheel();
        renderSlot();
        renderPool();
        updateUI();
      });

      li.appendChild(span);
      li.appendChild(btn);
      poolList.appendChild(li);
    });
  }

  function updateUI() {
    const busy = ctxApp.isBusy();
    const hasPending = parseInput(entriesInput.value).length > 0;
    const canSpin = entries.length > 0 || (inputDirty && hasPending);
    const hasAnything = entries.length > 0 || entriesInput.value.trim().length > 0;

    raffleSpinBtn.disabled = !canSpin || busy;
    raffleSpinBtn.textContent = mode === "card" ? "Draw" : "Spin";
    raffleResetBtn.disabled = !hasAnything || busy;
    entriesInput.disabled = busy;
    raffleSubTabs.forEach((t) => (t.disabled = busy));
    removeWinnerKeepBtn.disabled = busy || lastWinnerRemoved || lastWinnerIndex < 0;

    poolList.querySelectorAll(".pool-remove").forEach((btn) => {
      btn.disabled = busy;
    });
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
    entries = parseInput(entriesInput.value);
    inputDirty = false;
    wheelRotation = 0;
    slotIndex = 0;
    drawWheel();
    renderSlot();
    renderPool();
    updateUI();
  }

  function restorePool() {
    syncFromInput();
    winnerBanner.classList.remove("is-visible");
    lastWinnerIndex = -1;
    lastWinnerRemoved = false;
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
    lastWinnerIndex = -1;
    lastWinnerRemoved = false;
    winnerBanner.classList.remove("is-visible");
    drawCardValue.textContent = "Ready";
    drawWheel();
    renderSlot();
    renderPool();
    updateUI();
    entriesInput.focus();
  }

  function showWinner(winnerIndex) {
    const winner = entries[winnerIndex];
    lastWinnerIndex = winnerIndex;
    lastWinnerRemoved = false;
    winnerBannerValue.textContent = winner;
    winnerBanner.classList.add("is-visible");
    removeWinnerKeepBtn.textContent = "Remove Winner & Keep Open";
    ctxApp.addHistory("RAFFLE", winner);
    ctxApp.setBusy(false);
  }

  function spinWheelTo(winnerIndex) {
    const count = entries.length;
    const sliceAngle = (Math.PI * 2) / count;
    const offset = (0.15 + secureRandom() * 0.7) * sliceAngle;
    const desiredMod = -Math.PI / 2 - (winnerIndex * sliceAngle + offset);
    const twoPi = Math.PI * 2;
    const currentMod = ((wheelRotation % twoPi) + twoPi) % twoPi;
    const targetMod = ((desiredMod % twoPi) + twoPi) % twoPi;
    let deltaMod = targetMod - currentMod;
    if (deltaMod <= 0) deltaMod += twoPi;

    const extraSpins = (5 + Math.floor(secureRandom() * 3)) * twoPi;
    const startRot = wheelRotation;
    const totalDelta = extraSpins + deltaMod;
    const duration = 3800 + Math.floor(secureRandom() * 600);
    const startTime = performance.now();

    function frame(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      wheelRotation = startRot + totalDelta * easeOutQuart(progress);
      drawWheel();
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        wheelRotation = startRot + totalDelta;
        drawWheel();
        showWinner(winnerIndex);
      }
    }
    requestAnimationFrame(frame);
  }

  function spinSlotTo(winnerIndex) {
    const count = entries.length;
    const currentMod = wrapIndex(slotIndex, count);
    let deltaMod = winnerIndex - currentMod;
    if (deltaMod <= 0) deltaMod += count;

    const minItems = Math.max(26, count * 4);
    const extraCycles = Math.ceil(minItems / count) * count;
    const startIdx = slotIndex;
    const totalDelta = extraCycles + deltaMod;
    const duration = 3400 + Math.floor(secureRandom() * 600);
    const startTime = performance.now();

    function frame(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      renderSlot(startIdx + totalDelta * easeOutQuart(progress));
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        slotIndex = wrapIndex(startIdx + totalDelta, count);
        renderSlot(slotIndex);
        showWinner(winnerIndex);
      }
    }
    requestAnimationFrame(frame);
  }

  function drawCardTo(winnerIndex) {
    drawCard.classList.add("is-flipping");
    drawCardValue.textContent = "Drawing...";
    setTimeout(() => {
      drawCard.classList.remove("is-flipping");
      drawCardValue.textContent = entries[winnerIndex];
      showWinner(winnerIndex);
    }, 260);
  }

  raffleSubTabs.forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.raffleMode));
  });

  raffleSpinBtn.addEventListener("click", () => {
    if (ctxApp.isBusy()) return;
    if (inputDirty) syncFromInput();
    if (entries.length === 0) return;

    ctxApp.setBusy(true);
    const winnerIndex = Math.floor(secureRandom() * entries.length);

    if (mode === "wheel") {
      spinWheelTo(winnerIndex);
    } else if (mode === "slot") {
      spinSlotTo(winnerIndex);
    } else {
      drawCardTo(winnerIndex);
    }
  });

  removeWinnerKeepBtn.addEventListener("click", () => {
    if (ctxApp.isBusy() || lastWinnerRemoved || lastWinnerIndex < 0 || lastWinnerIndex >= entries.length) return;
    entries.splice(lastWinnerIndex, 1);
    lastWinnerRemoved = true;
    lastWinnerIndex = -1;
    wheelRotation = 0;
    slotIndex = 0;
    drawWheel();
    renderSlot();
    renderPool();
    removeWinnerKeepBtn.textContent = "Removed from Pool";
    updateUI();
  });

  raffleResetBtn.addEventListener("click", resetAll);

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
    onActivate() {
      if (mode === "wheel") resizeWheel();
    }
  };
};
