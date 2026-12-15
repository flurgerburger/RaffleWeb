(function () {
  const { parseInput, secureRandom } = window.RaffleUtils;

  const entriesInput = document.getElementById("entries-input");
  const resetBtn = document.getElementById("reset-btn");
  const spinBtn = document.getElementById("spin-btn");

  const tabWheel = document.getElementById("tab-wheel");
  const tabSlot = document.getElementById("tab-slot");
  const wheelWrapper = document.getElementById("wheel-wrapper");
  const slotWrapper = document.getElementById("slot-wrapper");
  const slotStrip = document.getElementById("slot-strip");
  const wheelCanvas = document.getElementById("wheel-canvas");

  const participantList = document.getElementById("participant-list");
  const participantCount = document.getElementById("participant-count");

  const winnerModal = document.getElementById("winner-modal");
  const winnerText = document.getElementById("winner-text");
  const modalSpinBtn = document.getElementById("modal-spin-btn");
  const modalRemoveBtn = document.getElementById("modal-remove-btn");
  const modalResetBtn = document.getElementById("modal-reset-btn");

  const wheel = window.createRaffleWheel(wheelCanvas, wheelWrapper);
  const slot = window.createRaffleSlot(slotStrip);

  let entries = [];
  let inputDirty = false;
  let lastWinnerIndex = -1;
  let mode = "wheel";
  let isSpinning = false;

  function hasPendingInput() {
    return parseInput(entriesInput.value).length > 0;
  }

  function updateUIState() {
    const canSpin = entries.length > 0 || (inputDirty && hasPendingInput());
    const hasAnything = entries.length > 0 || entriesInput.value.trim().length > 0;

    spinBtn.disabled = !canSpin || isSpinning;
    resetBtn.disabled = !hasAnything || isSpinning;
    entriesInput.disabled = isSpinning;
    tabWheel.disabled = isSpinning;
    tabSlot.disabled = isSpinning;

    const removeButtons = participantList.querySelectorAll(".participant-remove");
    removeButtons.forEach((btn) => {
      btn.disabled = isSpinning;
    });
  }

  function renderSidebar() {
    participantCount.textContent = String(entries.length);
    participantList.innerHTML = "";

    if (entries.length === 0) {
      const empty = document.createElement("li");
      empty.className = "participant-empty";
      empty.textContent = "No participants yet.";
      participantList.appendChild(empty);
      return;
    }

    entries.forEach((name, index) => {
      const li = document.createElement("li");
      li.className = "participant-item";

      const span = document.createElement("span");
      span.className = "participant-name";
      span.textContent = name;
      span.title = name;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "participant-remove";
      removeBtn.textContent = "×";
      removeBtn.setAttribute("aria-label", `Remove ${name}`);
      removeBtn.title = "Remove";
      removeBtn.disabled = isSpinning;
      removeBtn.addEventListener("click", () => {
        if (isSpinning) return;
        entries.splice(index, 1);
        wheel.resetRotation();
        slot.resetPosition();
        wheel.draw(entries);
        slot.render(entries);
        renderSidebar();
        updateUIState();
      });

      li.appendChild(span);
      li.appendChild(removeBtn);
      participantList.appendChild(li);
    });
  }

  function setMode(nextMode) {
    if (isSpinning || mode === nextMode) return;
    mode = nextMode;

    const isWheel = mode === "wheel";
    tabWheel.classList.toggle("is-active", isWheel);
    tabWheel.setAttribute("aria-selected", String(isWheel));
    tabSlot.classList.toggle("is-active", !isWheel);
    tabSlot.setAttribute("aria-selected", String(!isWheel));

    wheelWrapper.classList.toggle("is-hidden", !isWheel);
    slotWrapper.classList.toggle("is-hidden", isWheel);

    if (isWheel) {
      wheel.resize(entries);
    } else {
      slot.render(entries);
    }
  }

  function openWinnerModal(winnerIndex) {
    lastWinnerIndex = winnerIndex;
    winnerText.textContent = entries[winnerIndex];
    winnerModal.classList.add("is-open");
    modalSpinBtn.focus();
  }

  function closeWinnerModal() {
    winnerModal.classList.remove("is-open");
  }

  function syncEntriesFromInput() {
    entries = parseInput(entriesInput.value);
    inputDirty = false;
    wheel.resetRotation();
    slot.resetPosition();
    wheel.draw(entries);
    slot.render(entries);
    renderSidebar();
    updateUIState();
  }

  function removeLastWinner() {
    if (isSpinning || lastWinnerIndex < 0 || lastWinnerIndex >= entries.length) return;
    entries.splice(lastWinnerIndex, 1);
    lastWinnerIndex = -1;
    wheel.resetRotation();
    slot.resetPosition();
    closeWinnerModal();
    wheel.draw(entries);
    slot.render(entries);
    renderSidebar();
    updateUIState();
  }

  function resetAll() {
    if (isSpinning) return;
    entries = [];
    inputDirty = false;
    lastWinnerIndex = -1;
    entriesInput.value = "";
    wheel.resetRotation();
    slot.resetPosition();
    closeWinnerModal();
    wheel.draw(entries);
    slot.render(entries);
    renderSidebar();
    updateUIState();
    entriesInput.focus();
  }

  function onSpinComplete(winnerIndex) {
    isSpinning = false;
    updateUIState();
    openWinnerModal(winnerIndex);
  }

  function startSpin() {
    if (isSpinning) return;

    if (inputDirty) {
      syncEntriesFromInput();
    }

    if (entries.length === 0) return;

    closeWinnerModal();
    isSpinning = true;
    updateUIState();

    const winnerIndex = Math.floor(secureRandom() * entries.length);
    if (mode === "wheel") {
      wheel.spin(entries, winnerIndex, onSpinComplete);
    } else {
      slot.spin(entries, winnerIndex, onSpinComplete);
    }
  }

  resetBtn.addEventListener("click", resetAll);
  spinBtn.addEventListener("click", startSpin);
  modalSpinBtn.addEventListener("click", startSpin);
  modalRemoveBtn.addEventListener("click", removeLastWinner);
  modalResetBtn.addEventListener("click", resetAll);

  tabWheel.addEventListener("click", () => setMode("wheel"));
  tabSlot.addEventListener("click", () => setMode("slot"));

  entriesInput.addEventListener("input", () => {
    inputDirty = true;
    updateUIState();
  });

  entriesInput.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      syncEntriesFromInput();
    }
  });

  winnerModal.addEventListener("click", (event) => {
    if (event.target === winnerModal) {
      closeWinnerModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && winnerModal.classList.contains("is-open")) {
      closeWinnerModal();
    }
  });

  if (typeof ResizeObserver !== "undefined") {
    const wheelObserver = new ResizeObserver(() => {
      if (mode === "wheel") {
        wheel.resize(entries);
      }
    });
    wheelObserver.observe(wheelWrapper);
  } else {
    window.addEventListener("resize", () => {
      if (mode === "wheel") {
        wheel.resize(entries);
      }
    });
  }

  window.initSnowflakes("snow-layer");
  wheel.resize(entries);
  slot.render(entries);
  renderSidebar();
  updateUIState();
})();
