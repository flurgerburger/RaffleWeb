window.createPartyTool = function createPartyTool(ctxApp) {
  const { parseInput, shuffleArray, randInt, formatPct } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const WORD_PAIRS = [
    { crew: "Space Station", impostor: "Submarine" },
    { crew: "Coffee Shop", impostor: "Tea House" },
    { crew: "Hospital", impostor: "Pharmacy" },
    { crew: "Airport", impostor: "Train Station" },
    { crew: "Tropical Beach", impostor: "Desert Oasis" },
    { crew: "Winter Cabin", impostor: "Summer Camp" },
    { crew: "Castle", impostor: "Dungeon" },
    { crew: "Library", impostor: "Bookstore" },
    { crew: "Bakery", impostor: "Ice Cream Shop" },
    { crew: "Cinema", impostor: "Broadway Theater" },
    { crew: "Pirate Ship", impostor: "Cruise Ship" },
    { crew: "Museum", impostor: "Art Gallery" },
    { crew: "Aquarium", impostor: "Zoo" },
    { crew: "Bowling Alley", impostor: "Arcade" },
    { crew: "Mountain Peak", impostor: "Deep Valley" },
    { crew: "Night Market", impostor: "Supermarket" },
    { crew: "Fire Station", impostor: "Police Station" },
    { crew: "Hotel Lobby", impostor: "Hostel" },
    { crew: "University", impostor: "High School" },
    { crew: "Theme Park", impostor: "Circus" },
    { crew: "Pizza", impostor: "Burger" },
    { crew: "Sushi", impostor: "Tacos" },
    { crew: "Pancakes", impostor: "Waffles" },
    { crew: "Chocolate", impostor: "Vanilla" },
    { crew: "Espresso", impostor: "Matcha" },
    { crew: "Donut", impostor: "Croissant" },
    { crew: "Popcorn", impostor: "Nachos" },
    { crew: "Ramen", impostor: "Pho" },
    { crew: "Guitar", impostor: "Piano" },
    { crew: "Drums", impostor: "Violin" },
    { crew: "Camera", impostor: "Telescope" },
    { crew: "Compass", impostor: "Hourglass" },
    { crew: "Lantern", impostor: "Flashlight" },
    { crew: "Umbrella", impostor: "Raincoat" },
    { crew: "Backpack", impostor: "Suitcase" },
    { crew: "Headphones", impostor: "Speaker" },
    { crew: "Keyboard", impostor: "Typewriter" },
    { crew: "Skateboard", impostor: "Bicycle" },
    { crew: "Helicopter", impostor: "Hot Air Balloon" },
    { crew: "Motorcycle", impostor: "Scooter" },
    { crew: "Sailboat", impostor: "Kayak" },
    { crew: "Wolf", impostor: "Fox" },
    { crew: "Penguin", impostor: "Flamingo" },
    { crew: "Octopus", impostor: "Jellyfish" },
    { crew: "Eagle", impostor: "Owl" },
    { crew: "Tiger", impostor: "Panther" },
    { crew: "Dolphin", impostor: "Shark" },
    { crew: "Chameleon", impostor: "Peacock" },
    { crew: "Astronaut", impostor: "Diver" },
    { crew: "Detective", impostor: "Magician" },
    { crew: "Chef", impostor: "Bartender" },
    { crew: "Ninja", impostor: "Samurai" },
    { crew: "Vampire", impostor: "Werewolf" },
    { crew: "Robot", impostor: "Cyborg" },
    { crew: "Wizard", impostor: "Alchemist" },
    { crew: "Sunrise", impostor: "Midnight" },
    { crew: "Thunderstorm", impostor: "Blizzard" },
    { crew: "Volcano", impostor: "Glacier" },
    { crew: "Waterfall", impostor: "Geyser" },
    { crew: "Meteor", impostor: "Comet" },
    { crew: "Rainbow", impostor: "Aurora" },
    { crew: "Chess", impostor: "Checkers" },
    { crew: "Poker", impostor: "Uno" },
    { crew: "Karaoke", impostor: "Trivia Night" },
    { crew: "Camping", impostor: "Road Trip" },
    { crew: "Surfing", impostor: "Snowboarding" },
    { crew: "Marathon", impostor: "Sprint" },
    { crew: "Diamond", impostor: "Emerald" },
    { crew: "Crown", impostor: "Helmet" },
    { crew: "Sword", impostor: "Shield" },
    { crew: "Key", impostor: "Padlock" },
    { crew: "Mirror", impostor: "Window" },
    { crew: "Candle", impostor: "Fireplace" },
    { crew: "Pillow", impostor: "Blanket" },
    { crew: "Clock", impostor: "Calendar" },
    { crew: "Notebook", impostor: "Sketchbook" },
    { crew: "Sunglasses", impostor: "Goggles" },
    { crew: "Sneakers", impostor: "Boots" },
    { crew: "Cactus", impostor: "Bonsai" },
    { crew: "Lighthouse", impostor: "Windmill" }
  ];

  const SAMPLE_PROMPTS = [
    "What is your most-used emoji and why?",
    "Share an unpopular food opinion.",
    "What skill would you learn overnight if you could?",
    "Tell a 15-second story about your worst travel moment.",
    "Coffee, tea, or neither — defend your choice.",
    "What movie can you quote word-for-word?",
    "If you had to rename yourself, what name would you pick?",
    "What is the best gift you have ever received?",
    "Dogs, cats, or exotic pets — and why?",
    "Describe your morning routine in three words.",
    "What song instantly puts you in a good mood?",
    "Would you rather explore deep space or the deep ocean?"
  ];

  const partyViewTabs = document.querySelectorAll("[data-party-view]");
  const deckPanel = document.getElementById("party-view-deck");
  const rolesPanel = document.getElementById("party-view-roles");

  // Card Deck elements
  const deckModeBtns = document.querySelectorAll("[data-deck-mode]");
  const deckStandardControls = document.getElementById("deck-standard-controls");
  const deckPromptControls = document.getElementById("deck-prompt-controls");
  const deckJokersCheck = document.getElementById("deck-jokers-toggle");
  const deckDrawQtyBtns = document.querySelectorAll("[data-deck-qty]");
  const deckPromptInput = document.getElementById("deck-prompt-input");
  const deckSampleBtn = document.getElementById("deck-sample-btn");
  const deckImportRaffleBtn = document.getElementById("deck-import-raffle-btn");
  const deckRemainingEl = document.getElementById("deck-remaining");
  const deckTray = document.getElementById("deck-tray");
  const deckDrawBtn = document.getElementById("deck-draw-btn");
  const deckShuffleBtn = document.getElementById("deck-shuffle-btn");

  // Secret Roles elements
  const rolesInput = document.getElementById("roles-input");
  const rolesSyncRaffleBtn = document.getElementById("roles-sync-raffle-btn");
  const rolesImpostorCount = document.getElementById("roles-impostor-count");
  const rolesSecretWord = document.getElementById("roles-secret-word");
  const rolesImpostorWord = document.getElementById("roles-impostor-word");
  const rolesRandomWordBtn = document.getElementById("roles-random-word-btn");
  const rolesDealBtn = document.getElementById("roles-deal-btn");
  const rolesGrid = document.getElementById("roles-grid");

  let activePartyView = "deck";

  /* ===== CARD DECK ===== */
  let deckMode = "standard"; // "standard" | "prompts"
  let deckDrawQty = 1;
  let deck = [];
  let deckTotal = 52;

  function buildStandardDeck() {
    const suits = [
      { sym: "♠", red: false },
      { sym: "♥", red: true },
      { sym: "♦", red: true },
      { sym: "♣", red: false }
    ];
    const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    const cards = [];
    suits.forEach((s) => {
      ranks.forEach((r) => {
        cards.push({ type: "standard", rank: r, suit: s.sym, red: s.red, label: `${r}${s.sym}` });
      });
    });
    if (deckJokersCheck.checked) {
      cards.push({ type: "standard", rank: "JOKER", suit: "★", red: true, label: "Joker (Red)" });
      cards.push({ type: "standard", rank: "JOKER", suit: "★", red: false, label: "Joker (Black)" });
    }
    return shuffleArray(cards);
  }

  function resetDeck() {
    if (deckMode === "standard") {
      deck = buildStandardDeck();
      deckTotal = deck.length;
    } else {
      const prompts = parseInput(deckPromptInput.value);
      deck = shuffleArray(prompts.map((p) => ({ type: "prompt", text: p })));
      deckTotal = deck.length;
    }
    deckTray.innerHTML = '<div class="pool-empty">Deck shuffled and ready.</div>';
    updateDeckUI();
  }

  function updateDeckUI() {
    deckRemainingEl.textContent = `${deck.length} / ${deckTotal} left`;
    deckDrawBtn.disabled = deck.length === 0;
    deckImportRaffleBtn.disabled = ctxApp.getRaffleActiveNames().length === 0;
  }

  function drawFromDeck() {
    if (deck.length === 0) return;
    const count = deckMode === "standard" ? Math.min(deckDrawQty, deck.length) : 1;
    const beforeCount = deck.length;
    const drawn = deck.splice(0, count);

    deckTray.innerHTML = "";
    drawn.forEach((card) => {
      const el = document.createElement("div");
      if (card.type === "standard") {
        el.className = "playing-card" + (card.red ? " is-red" : "");
        el.innerHTML =
          `<span class="card-corner">${card.rank}${card.suit}</span>` +
          `<span class="card-center">${card.suit}</span>` +
          `<span class="card-corner card-corner-bot">${card.rank}${card.suit}</span>`;
      } else {
        el.className = "prompt-card";
        el.textContent = card.text;
      }
      deckTray.appendChild(el);
    });

    const summary = drawn.map((c) => (c.type === "standard" ? c.label : c.text)).join(", ");
    ctxApp.addHistory(
      "party",
      "Deck",
      summary,
      `${deck.length} left · ${formatPct(1, beforeCount)} odds`
    );
    Sound.flip();
    updateDeckUI();
    ctxApp.refreshFairness();
  }

  deckModeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      deckMode = btn.dataset.deckMode;
      deckModeBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      deckStandardControls.classList.toggle("is-hidden", deckMode !== "standard");
      deckPromptControls.classList.toggle("is-hidden", deckMode !== "prompts");
      resetDeck();
    });
  });

  deckJokersCheck.addEventListener("change", resetDeck);

  deckDrawQtyBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      deckDrawQty = parseInt(btn.dataset.deckQty, 10);
      deckDrawQtyBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
    });
  });

  deckPromptInput.addEventListener("input", () => {
    if (deckMode === "prompts") resetDeck();
  });

  deckSampleBtn.addEventListener("click", () => {
    deckPromptInput.value = SAMPLE_PROMPTS.join("\n");
    resetDeck();
    Sound.tick();
  });

  deckImportRaffleBtn.addEventListener("click", () => {
    const names = ctxApp.getRaffleActiveNames();
    if (names.length === 0) return;
    deckPromptInput.value = names.join("\n");
    resetDeck();
  });

  deckDrawBtn.addEventListener("click", drawFromDeck);
  deckShuffleBtn.addEventListener("click", () => {
    resetDeck();
    Sound.tick();
  });

  /* ===== SECRET ROLE / IMPOSTOR ASSIGNER ===== */
  let dealtRoles = []; // { name, role: "CREWMATE" | "IMPOSTOR", word, impostorWord, state }

  function renderRolesGrid() {
    rolesGrid.innerHTML = "";
    if (dealtRoles.length === 0) {
      rolesGrid.innerHTML =
        '<div class="pool-empty">Enter player names, set Impostor count &amp; Secret Words, and click Deal Roles.</div>';
      return;
    }

    dealtRoles.forEach((player) => {
      const card = document.createElement("div");
      card.className = "role-card" + (player.state === "locked" ? " is-locked" : "");

      const nameEl = document.createElement("div");
      nameEl.className = "role-player-name";
      nameEl.textContent = player.name;
      card.appendChild(nameEl);

      if (player.state === "hidden") {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-secondary btn-sm";
        btn.textContent = "Tap to Reveal";
        btn.addEventListener("click", () => {
          player.state = "revealed";
          Sound.flip();
          renderRolesGrid();
        });
        card.appendChild(btn);
      } else if (player.state === "revealed") {
        const roleBadge = document.createElement("div");
        roleBadge.className = "role-reveal " + (player.role === "IMPOSTOR" ? "is-impostor" : "is-crew");
        roleBadge.textContent = player.role;
        card.appendChild(roleBadge);

        if (player.role === "CREWMATE" && player.word) {
          const wordEl = document.createElement("div");
          wordEl.className = "role-secret-word";
          wordEl.textContent = `Word: ${player.word}`;
          card.appendChild(wordEl);
        } else if (player.role === "IMPOSTOR" && player.impostorWord) {
          const impWordEl = document.createElement("div");
          impWordEl.className = "role-secret-word";
          impWordEl.textContent = `Word: ${player.impostorWord}`;
          card.appendChild(impWordEl);
        }

        const hideBtn = document.createElement("button");
        hideBtn.type = "button";
        hideBtn.className = "btn-primary btn-sm";
        hideBtn.textContent = "Hide & Pass";
        hideBtn.addEventListener("click", () => {
          player.state = "locked";
          Sound.tick();
          renderRolesGrid();
        });
        card.appendChild(hideBtn);
      } else {
        const lockedEl = document.createElement("div");
        lockedEl.className = "hint";
        lockedEl.textContent = "✓ Passed";
        card.appendChild(lockedEl);
      }

      rolesGrid.appendChild(card);
    });
  }

  function updateRolesUI() {
    const names = parseInput(rolesInput.value);
    rolesDealBtn.disabled = names.length < 2;
    rolesSyncRaffleBtn.disabled = ctxApp.getRaffleActiveNames().length === 0;
  }

  rolesInput.addEventListener("input", updateRolesUI);

  rolesSyncRaffleBtn.addEventListener("click", () => {
    const names = ctxApp.getRaffleActiveNames();
    if (names.length === 0) return;
    rolesInput.value = names.join("\n");
    updateRolesUI();
  });

  rolesRandomWordBtn.addEventListener("click", () => {
    const pair = WORD_PAIRS[randInt(0, WORD_PAIRS.length - 1)];
    rolesSecretWord.value = pair.crew;
    rolesImpostorWord.value = pair.impostor;
  });

  rolesDealBtn.addEventListener("click", () => {
    const names = parseInput(rolesInput.value);
    if (names.length < 2) return;

    const rawImp = parseInt(rolesImpostorCount.value, 10);
    const impCount = Math.max(1, Math.min(names.length - 1, Number.isNaN(rawImp) ? 1 : rawImp));
    rolesImpostorCount.value = String(impCount);

    let word = rolesSecretWord.value.trim();
    let impostorWord = rolesImpostorWord.value.trim();
    if (!word) {
      const pair = WORD_PAIRS[randInt(0, WORD_PAIRS.length - 1)];
      word = pair.crew;
      if (!impostorWord) impostorWord = pair.impostor;
      rolesSecretWord.value = word;
      rolesImpostorWord.value = impostorWord;
    }

    const rolePool = Array.from({ length: names.length }, (_, i) =>
      i < impCount ? "IMPOSTOR" : "CREWMATE"
    );
    const shuffledRoles = shuffleArray(rolePool);

    dealtRoles = names.map((n, i) => ({
      name: n,
      role: shuffledRoles[i],
      word,
      impostorWord,
      state: "hidden"
    }));

    renderRolesGrid();
    ctxApp.addHistory("party", "Roles", `Dealt ${names.length} roles (${impCount} Impostor)`);
    Sound.chime();
  });

  partyViewTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      activePartyView = btn.dataset.partyView;
      partyViewTabs.forEach((b) => {
        const match = b.dataset.partyView === activePartyView;
        b.classList.toggle("is-active", match);
        b.setAttribute("aria-selected", String(match));
      });
      deckPanel.classList.toggle("is-hidden", activePartyView !== "deck");
      rolesPanel.classList.toggle("is-hidden", activePartyView !== "roles");
    });
  });

  resetDeck();
  renderRolesGrid();
  updateRolesUI();

  return {
    updateUI() {
      updateDeckUI();
      updateRolesUI();
    },
    onActivate() {
      updateDeckUI();
      updateRolesUI();
    },
    triggerPrimary() {
      if (activePartyView === "deck" && !deckDrawBtn.disabled) {
        deckDrawBtn.click();
      } else if (activePartyView === "roles" && !rolesDealBtn.disabled) {
        rolesDealBtn.click();
      }
    },
    getFairnessStats() {
      if (activePartyView === "deck") {
        return [
          { label: "RNG Source", value: "Fisher-Yates + crypto.getRandomValues()" },
          { label: "Cards Remaining", value: `${deck.length} / ${deckTotal}` },
          { label: "Next Card Odds", value: deck.length > 0 ? formatPct(1, deck.length) : "Empty" }
        ];
      }
      return [
        { label: "Role Shuffle", value: "Fisher-Yates + crypto.getRandomValues()" },
        { label: "Players Dealt", value: String(dealtRoles.length) }
      ];
    }
  };
};
