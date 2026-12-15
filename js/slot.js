window.createRaffleSlot = function createRaffleSlot(slotStrip) {
  const SLOT_ITEM_HEIGHT = 68;
  const { secureRandom, easeOutQuart, wrapIndex } = window.RaffleUtils;

  let currentSlotIndex = 0;

  function resetPosition() {
    currentSlotIndex = 0;
  }

  function render(entries, scrollPos) {
    const pos = typeof scrollPos === "number" ? scrollPos : currentSlotIndex;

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

  function spin(entries, winnerIndex, onComplete) {
    const count = entries.length;
    const currentMod = wrapIndex(currentSlotIndex, count);
    let deltaMod = winnerIndex - currentMod;
    if (deltaMod <= 0) {
      deltaMod += count;
    }

    const minItemsToCycle = Math.max(28, count * 4);
    const extraCycles = Math.ceil(minItemsToCycle / count) * count;
    const startIndex = currentSlotIndex;
    const totalDelta = extraCycles + deltaMod;
    const duration = 3800 + Math.floor(secureRandom() * 700);
    const startTime = performance.now();

    function frame(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const pos = startIndex + totalDelta * easeOutQuart(progress);
      render(entries, pos);

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        currentSlotIndex = wrapIndex(startIndex + totalDelta, count);
        render(entries, currentSlotIndex);
        onComplete(winnerIndex);
      }
    }

    requestAnimationFrame(frame);
  }

  return {
    render,
    resetPosition,
    spin
  };
};
