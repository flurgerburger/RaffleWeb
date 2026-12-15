window.createCoinTool = function createCoinTool(ctxApp) {
  const { secureRandom } = window.CoinFlipUtils;

  const coinQtyBtns = document.querySelectorAll("[data-coin-qty]");
  const coinsTray = document.getElementById("coins-tray");
  const coinFlipBtn = document.getElementById("coin-flip-btn");
  const coinSummary = document.getElementById("coin-summary");

  let coinQty = 1;

  function renderCoins(results, flipping) {
    coinsTray.innerHTML = "";
    for (let i = 0; i < coinQty; i++) {
      const val = results ? results[i] : i % 2 === 0 ? "H" : "T";
      const div = document.createElement("div");
      div.className = "coin " + (val === "H" ? "is-heads" : "is-tails") + (flipping ? " is-flipping" : "");
      const face = document.createElement("span");
      face.className = "coin-face";
      face.textContent = val;
      const sub = document.createElement("span");
      sub.className = "coin-sub";
      sub.textContent = val === "H" ? "Heads" : "Tails";
      div.appendChild(face);
      div.appendChild(sub);
      coinsTray.appendChild(div);
    }
  }

  coinQtyBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy()) return;
      coinQty = parseInt(btn.dataset.coinQty, 10);
      coinQtyBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      renderCoins(null, false);
    });
  });

  coinFlipBtn.addEventListener("click", () => {
    if (ctxApp.isBusy()) return;
    ctxApp.setBusy(true);
    const results = [];
    for (let i = 0; i < coinQty; i++) {
      results.push(secureRandom() < 0.5 ? "H" : "T");
    }

    renderCoins(results, true);
    setTimeout(() => {
      renderCoins(results, false);
      const heads = results.filter((r) => r === "H").length;
      const tails = results.length - heads;
      const label = results.map((r) => (r === "H" ? "Heads" : "Tails")).join(", ");
      coinSummary.innerHTML = `<strong>${heads} Heads</strong> · <strong>${tails} Tails</strong>`;
      ctxApp.addHistory("COIN", coinQty === 1 ? label : `${heads}H / ${tails}T (${results.join("")})`);
      ctxApp.setBusy(false);
    }, 420);
  });

  renderCoins(null, false);

  return {
    updateUI() {
      const busy = ctxApp.isBusy();
      coinFlipBtn.disabled = busy;
      coinQtyBtns.forEach((b) => (b.disabled = busy));
    }
  };
};
