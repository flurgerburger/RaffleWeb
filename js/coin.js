window.createCoinTool = function createCoinTool(ctxApp) {
  const { randInt, formatPct } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const labelAInput = document.getElementById("coin-label-a");
  const labelBInput = document.getElementById("coin-label-b");
  const presetBtns = document.querySelectorAll("[data-coin-preset]");
  const coinQtyBtns = document.querySelectorAll("[data-coin-qty]");
  const seriesBtns = document.querySelectorAll("[data-coin-series]");
  const callBtns = document.querySelectorAll("[data-coin-call]");
  const callABtn = document.getElementById("coin-call-a-btn");
  const callBBtn = document.getElementById("coin-call-b-btn");
  const scoreboardEl = document.getElementById("coin-scoreboard");
  const coinsTray = document.getElementById("coins-tray");
  const coinFlipBtn = document.getElementById("coin-flip-btn");
  const coinSummary = document.getElementById("coin-summary");

  let coinQty = 1;
  let savedSingleQty = 1;
  let seriesTarget = 1; // 1 = Single Flip, 3 = Best of 3, 5 = Best of 5
  let seriesScoreA = 0;
  let seriesScoreB = 0;
  let seriesOver = false;

  let callPrediction = "off"; // "off" | "A" | "B"
  let currentStreak = 0;
  let longestStreak = 0;

  let totalA = 0;
  let totalB = 0;

  function getLabels() {
    const a = labelAInput.value.trim() || "HEADS";
    const b = labelBInput.value.trim() || "TAILS";
    return { a, b };
  }

  function getShortFace(label) {
    if (label.length <= 4) return label.toUpperCase();
    return label.slice(0, 1).toUpperCase();
  }

  function syncLabelUI() {
    const { a, b } = getLabels();
    callABtn.textContent = a;
    callBBtn.textContent = b;
    renderScoreboard();
  }

  function renderScoreboard() {
    if (seriesTarget === 1) {
      scoreboardEl.classList.add("is-hidden");
      return;
    }
    scoreboardEl.classList.remove("is-hidden");
    const winsNeeded = Math.ceil(seriesTarget / 2);
    const { a, b } = getLabels();

    const pipsA = "●".repeat(seriesScoreA) + "○".repeat(Math.max(0, winsNeeded - seriesScoreA));
    const pipsB = "●".repeat(seriesScoreB) + "○".repeat(Math.max(0, winsNeeded - seriesScoreB));

    scoreboardEl.innerHTML =
      `<div class="coin-score-side"><span>${escapeHtml(a)}</span><span class="coin-pips">${pipsA}</span></div>` +
      `<span class="hint">Best of ${seriesTarget}</span>` +
      `<div class="coin-score-side"><span class="coin-pips">${pipsB}</span><span>${escapeHtml(b)}</span></div>`;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderCoins(results, flipping) {
    const { a, b } = getLabels();
    const qtyToRender = seriesTarget > 1 ? 1 : coinQty;
    coinsTray.innerHTML = "";
    for (let i = 0; i < qtyToRender; i++) {
      const div = document.createElement("div");
      const face = document.createElement("span");
      face.className = "coin-face";
      const sub = document.createElement("span");
      sub.className = "coin-sub";

      if (flipping) {
        div.className = "coin is-tossing";
        face.textContent = "?";
        sub.textContent = "TOSSING";
      } else {
        const side = results ? results[i] : i % 2 === 0 ? "A" : "B";
        const label = side === "A" ? a : b;
        div.className = "coin " + (side === "A" ? "is-heads" : "is-tails");
        face.textContent = getShortFace(label);
        sub.textContent = label;
      }

      div.appendChild(face);
      div.appendChild(sub);
      coinsTray.appendChild(div);
    }
  }

  function resetSeries() {
    seriesScoreA = 0;
    seriesScoreB = 0;
    seriesOver = false;
    renderScoreboard();
    coinSummary.textContent = seriesTarget > 1 ? `Best of ${seriesTarget} ready.` : "Ready to flip.";
    ctxApp.refreshContextControls();
  }

  labelAInput.addEventListener("input", () => {
    syncLabelUI();
    renderCoins(null, false);
  });

  labelBInput.addEventListener("input", () => {
    syncLabelUI();
    renderCoins(null, false);
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy()) return;
      const [a, b] = btn.dataset.coinPreset.split("|");
      labelAInput.value = a;
      labelBInput.value = b;
      syncLabelUI();
      renderCoins(null, false);
    });
  });

  coinQtyBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy() || seriesTarget > 1) return;
      coinQty = parseInt(btn.dataset.coinQty, 10);
      savedSingleQty = coinQty;
      coinQtyBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      renderCoins(null, false);
    });
  });

  seriesBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy()) return;
      const next = parseInt(btn.dataset.coinSeries, 10);
      if (seriesTarget === 1 && next > 1) {
        savedSingleQty = coinQty;
        coinQty = 1;
      } else if (seriesTarget > 1 && next === 1) {
        coinQty = savedSingleQty;
      }
      seriesTarget = next;
      seriesBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      coinQtyBtns.forEach((b) => b.classList.toggle("is-active", Number(b.dataset.coinQty) === coinQty));
      resetSeries();
      renderCoins(null, false);
      updateUI();
      ctxApp.refreshContextControls();
    });
  });

  callBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy()) return;
      callPrediction = btn.dataset.coinCall;
      callBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
    });
  });

  coinFlipBtn.addEventListener("click", () => {
    if (ctxApp.isBusy()) return;
    if (seriesTarget > 1 && seriesOver) {
      resetSeries();
    }

    ctxApp.setBusy(true);
    Sound.flip();

    const activeQty = seriesTarget > 1 ? 1 : coinQty;
    const results = [];
    for (let i = 0; i < activeQty; i++) {
      results.push(randInt(0, 1) === 0 ? "A" : "B");
    }

    renderCoins(results, true);
    setTimeout(() => {
      renderCoins(results, false);
      const { a, b } = getLabels();
      const countA = results.filter((r) => r === "A").length;
      const countB = results.length - countA;
      totalA += countA;
      totalB += countB;

      let summaryText = "";
      let historyValue = "";

      if (seriesTarget > 1) {
        const winnerSide = results[0];
        const winnerLabel = winnerSide === "A" ? a : b;
        if (winnerSide === "A") seriesScoreA++;
        else seriesScoreB++;

        const winsNeeded = Math.ceil(seriesTarget / 2);
        if (seriesScoreA >= winsNeeded || seriesScoreB >= winsNeeded) {
          seriesOver = true;
          summaryText = `<strong>${escapeHtml(winnerLabel)} wins the Best of ${seriesTarget} series</strong> (${seriesScoreA}–${seriesScoreB})!`;
          historyValue = `${winnerLabel} won Best of ${seriesTarget} (${seriesScoreA}-${seriesScoreB})`;
        } else {
          summaryText = `Round: <strong>${escapeHtml(winnerLabel)}</strong> · Score ${seriesScoreA}–${seriesScoreB}`;
          historyValue = `${winnerLabel} (${seriesScoreA}-${seriesScoreB})`;
        }
        renderScoreboard();
      } else if (activeQty === 1) {
        const winnerLabel = results[0] === "A" ? a : b;
        summaryText = `Result: <strong>${escapeHtml(winnerLabel)}</strong>`;
        historyValue = winnerLabel;
      } else {
        summaryText = `<strong>${countA} ${escapeHtml(a)}</strong> · <strong>${countB} ${escapeHtml(b)}</strong>`;
        historyValue = `${countA} ${a} / ${countB} ${b}`;
      }

      if (callPrediction !== "off") {
        const majoritySide = countA >= countB ? "A" : "B";
        if (countA === countB) {
          summaryText += ` · Call tied`;
        } else if (majoritySide === callPrediction) {
          currentStreak++;
          if (currentStreak > longestStreak) longestStreak = currentStreak;
          summaryText += ` · Correct call! (Streak: ${currentStreak})`;
        } else {
          currentStreak = 0;
          summaryText += ` · Missed call`;
        }
      }

      coinSummary.innerHTML = summaryText;
      ctxApp.addHistory(
        "coin",
        "Coin",
        historyValue,
        `50.00% per coin · ${activeQty} flipped`
      );
      Sound.chime();
      ctxApp.setBusy(false);
    }, 620);
  });

  function updateUI() {
    const busy = ctxApp.isBusy();
    coinFlipBtn.disabled = busy;
    coinQtyBtns.forEach((b) => (b.disabled = busy || seriesTarget > 1));
    seriesBtns.forEach((b) => (b.disabled = busy));
    callBtns.forEach((b) => (b.disabled = busy));
    presetBtns.forEach((b) => (b.disabled = busy));
    labelAInput.disabled = busy;
    labelBInput.disabled = busy;
  }

  syncLabelUI();
  renderCoins(null, false);

  return {
    updateUI,
    resetSeries,
    isSeriesMode: () => seriesTarget > 1,
    triggerPrimary() {
      if (!coinFlipBtn.disabled) coinFlipBtn.click();
    },
    getFairnessStats() {
      const { a, b } = getLabels();
      const total = totalA + totalB;
      return [
        { label: "RNG Source", value: "crypto.getRandomValues()" },
        { label: "Theoretical Odds", value: `50.00% ${a} / 50.00% ${b}` },
        {
          label: `Observed ${a}`,
          value: total > 0 ? `${totalA} / ${total} (${formatPct(totalA, total)})` : "0 / 0"
        },
        {
          label: `Observed ${b}`,
          value: total > 0 ? `${totalB} / ${total} (${formatPct(totalB, total)})` : "0 / 0"
        },
        {
          label: "Call-It Streak",
          value: `${currentStreak} current · ${longestStreak} best`
        }
      ];
    },
    getDistributionData(simCount) {
      const { a, b } = getLabels();
      let obsA = totalA;
      let obsB = totalB;
      if (simCount) {
        obsA = 0;
        obsB = 0;
        for (let i = 0; i < simCount; i++) {
          if (randInt(0, 1) === 0) obsA++;
          else obsB++;
        }
      }
      const total = obsA + obsB;
      return [
        { label: a, obs: obsA, obsPct: total > 0 ? formatPct(obsA, total) : "0.00%", expPct: "50.00%" },
        { label: b, obs: obsB, obsPct: total > 0 ? formatPct(obsB, total) : "0.00%", expPct: "50.00%" }
      ];
    },
    resetStats() {
      totalA = 0;
      totalB = 0;
      currentStreak = 0;
      longestStreak = 0;
    }
  };
};
