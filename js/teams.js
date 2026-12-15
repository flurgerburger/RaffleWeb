window.createTeamsTool = function createTeamsTool(ctxApp) {
  const { parseInput, shuffleArray, randInt, formatPct } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const COLOR_NAMES = [
    "Crimson",
    "Obsidian",
    "Gold",
    "Silver",
    "Ember",
    "Onyx",
    "Scarlet",
    "Slate",
    "Cobalt",
    "Ash"
  ];
  const SQUAD_NAMES = [
    "Vanguard",
    "Apex",
    "Phantom",
    "Shadow",
    "Titan",
    "Nova",
    "Pulse",
    "Specter",
    "Raptors",
    "Helios"
  ];

  const importRaffleBtn = document.getElementById("teams-import-raffle-btn");
  const teamsInput = document.getElementById("teams-input");
  const teamsModeSelect = document.querySelectorAll("[data-team-mode]");
  const teamsValueInput = document.getElementById("teams-value");
  const teamsValueLabel = document.getElementById("teams-value-label");
  const namingSelect = document.getElementById("teams-naming-select");
  const captainToggle = document.getElementById("teams-captain-toggle");
  const keepApartInput = document.getElementById("teams-keep-apart");
  const teamsGenerateBtn = document.getElementById("teams-generate-btn");
  const teamsCopyBtn = document.getElementById("teams-copy-btn");
  const teamsOutput = document.getElementById("teams-output");

  let splitMode = "count";
  let currentTeams = []; // Array of { name: string, members: { name: string, isCaptain: boolean }[] }
  let selectedSwap = null; // { teamIdx, memberIdx } | null
  let lastTeamSummary = { people: 0, teams: 0 };

  function getTeamNames(numTeams) {
    const style = namingSelect.value;
    if (style === "colors") {
      return Array.from({ length: numTeams }, (_, i) =>
        i < COLOR_NAMES.length ? COLOR_NAMES[i] : `Team ${i + 1}`
      );
    }
    if (style === "squads") {
      const combos = [];
      COLOR_NAMES.forEach((color) => {
        SQUAD_NAMES.forEach((squad) => {
          combos.push(`${color} ${squad}`);
        });
      });
      const shuffled = shuffleArray(combos);
      return Array.from({ length: numTeams }, (_, i) =>
        i < shuffled.length ? shuffled[i] : `Squad ${i + 1}`
      );
    }
    return Array.from({ length: numTeams }, (_, i) => `Team ${i + 1}`);
  }

  function renderEmpty() {
    teamsOutput.innerHTML =
      '<div class="pool-empty">Tip: Paste comma- or newline-separated names (or import from Raffle) and click Split Teams.</div>';
  }

  function renderTeams() {
    if (currentTeams.length === 0) {
      renderEmpty();
      teamsCopyBtn.disabled = true;
      ctxApp.refreshContextControls();
      return;
    }

    teamsOutput.innerHTML = "";
    currentTeams.forEach((team, tIdx) => {
      const box = document.createElement("div");
      box.className = "team-box";

      const title = document.createElement("div");
      title.className = "team-title";
      title.textContent = `${team.name} (${team.members.length})`;

      const ul = document.createElement("ul");
      ul.className = "team-members";

      team.members.forEach((member, mIdx) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        const isSelected =
          selectedSwap && selectedSwap.teamIdx === tIdx && selectedSwap.memberIdx === mIdx;
        btn.className = "team-member-btn" + (isSelected ? " is-selected" : "");

        const nameSpan = document.createElement("span");
        nameSpan.textContent = member.name;
        btn.appendChild(nameSpan);

        if (member.isCaptain) {
          const cap = document.createElement("span");
          cap.className = "captain-badge";
          cap.textContent = "★";
          cap.title = "Team Captain";
          btn.appendChild(cap);
        }

        btn.addEventListener("click", () => handleMemberClick(tIdx, mIdx));
        li.appendChild(btn);
        ul.appendChild(li);
      });

      box.appendChild(title);
      box.appendChild(ul);
      teamsOutput.appendChild(box);
    });

    teamsCopyBtn.disabled = false;
    ctxApp.refreshContextControls();
  }

  function handleMemberClick(tIdx, mIdx) {
    if (ctxApp.isBusy()) return;
    if (!selectedSwap) {
      selectedSwap = { teamIdx: tIdx, memberIdx: mIdx };
      renderTeams();
      return;
    }

    if (selectedSwap.teamIdx === tIdx && selectedSwap.memberIdx === mIdx) {
      selectedSwap = null;
      renderTeams();
      return;
    }

    const a = currentTeams[selectedSwap.teamIdx].members[selectedSwap.memberIdx];
    const b = currentTeams[tIdx].members[mIdx];
    currentTeams[selectedSwap.teamIdx].members[selectedSwap.memberIdx] = b;
    currentTeams[tIdx].members[mIdx] = a;
    selectedSwap = null;
    Sound.tick();
    renderTeams();
  }

  function formatTeamsText() {
    return currentTeams
      .map((team) => {
        const lines = team.members.map((m) => (m.isCaptain ? `- ★ ${m.name} (Captain)` : `- ${m.name}`));
        return `**${team.name}**\n${lines.join("\n")}`;
      })
      .join("\n\n");
  }

  function copyTeamsToClipboard(triggerBtn) {
    if (currentTeams.length === 0) return;
    const text = formatTeamsText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (triggerBtn) {
          const prev = triggerBtn.textContent;
          triggerBtn.textContent = "Copied!";
          setTimeout(() => (triggerBtn.textContent = prev), 1400);
        }
      }).catch(() => {});
    }
  }

  function refreshRaffleImportButton() {
    const activeNames = ctxApp.getRaffleActiveNames();
    importRaffleBtn.textContent = `Import Active Raffle Pool (${activeNames.length})`;
    importRaffleBtn.disabled = ctxApp.isBusy() || activeNames.length === 0;
  }

  function updateUI() {
    const busy = ctxApp.isBusy();
    const names = parseInput(teamsInput.value);
    teamsGenerateBtn.disabled = busy || names.length === 0;
    teamsInput.disabled = busy;
    teamsValueInput.disabled = busy;
    namingSelect.disabled = busy;
    captainToggle.disabled = busy;
    keepApartInput.disabled = busy;
    teamsCopyBtn.disabled = busy || currentTeams.length === 0;
    refreshRaffleImportButton();
  }

  teamsModeSelect.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy()) return;
      splitMode = btn.dataset.teamMode;
      teamsModeSelect.forEach((b) => b.classList.toggle("is-active", b === btn));
      teamsValueLabel.textContent = splitMode === "count" ? "Teams" : "Group Size";
    });
  });

  importRaffleBtn.addEventListener("click", () => {
    if (ctxApp.isBusy()) return;
    const activeNames = ctxApp.getRaffleActiveNames();
    if (activeNames.length === 0) return;
    teamsInput.value = activeNames.join("\n");
    updateUI();
  });

  teamsInput.addEventListener("input", updateUI);
  teamsCopyBtn.addEventListener("click", () => copyTeamsToClipboard(teamsCopyBtn));

  teamsGenerateBtn.addEventListener("click", () => {
    if (ctxApp.isBusy()) return;
    const names = parseInput(teamsInput.value);
    if (names.length === 0) return;

    const rawVal = parseInt(teamsValueInput.value, 10);
    const val = Math.max(1, Number.isNaN(rawVal) ? 2 : rawVal);
    teamsValueInput.value = String(val);

    const numTeams =
      splitMode === "count"
        ? Math.min(names.length, val)
        : Math.max(1, Math.ceil(names.length / val));

    const keepApartSet = new Set(
      parseInput(keepApartInput.value).map((n) => n.toLowerCase())
    );

    const apartList = [];
    const regularList = [];
    names.forEach((n) => {
      if (keepApartSet.has(n.toLowerCase())) apartList.push(n);
      else regularList.push(n);
    });

    const shuffledApart = shuffleArray(apartList);
    const shuffledRegular = shuffleArray(regularList);
    const ordered = shuffledApart.concat(shuffledRegular);

    const buckets = Array.from({ length: numTeams }, () => []);
    ordered.forEach((person, idx) => {
      buckets[idx % numTeams].push({ name: person, isCaptain: false });
    });

    if (captainToggle.checked) {
      buckets.forEach((members) => {
        if (members.length > 0) {
          const capIdx = randInt(0, members.length - 1);
          members[capIdx].isCaptain = true;
        }
      });
    }

    const teamNames = getTeamNames(numTeams);
    currentTeams = buckets.map((members, i) => ({
      name: teamNames[i],
      members
    }));
    selectedSwap = null;

    renderTeams();

    lastTeamSummary = { people: names.length, teams: numTeams };
    ctxApp.addHistory(
      "teams",
      "Teams",
      `${names.length} split into ${numTeams} teams`,
      `${formatPct(1, numTeams)} per team`
    );
    Sound.chime();
    ctxApp.refreshFairness();
  });

  renderEmpty();
  updateUI();

  return {
    updateUI,
    refreshRaffleImportButton,
    hasTeams: () => currentTeams.length > 0,
    copyTeams: copyTeamsToClipboard,
    triggerPrimary() {
      if (!teamsGenerateBtn.disabled) teamsGenerateBtn.click();
    },
    getFairnessStats() {
      return [
        { label: "Shuffle Algorithm", value: "Fisher-Yates + crypto.getRandomValues()" },
        {
          label: "Last Split",
          value:
            lastTeamSummary.people > 0
              ? `${lastTeamSummary.people} into ${lastTeamSummary.teams} teams`
              : "—"
        }
      ];
    },
    exportState() {
      return { rawInput: teamsInput.value, splitMode, value: teamsValueInput.value };
    },
    importState(data) {
      if (!data) return;
      if (typeof data.rawInput === "string") teamsInput.value = data.rawInput;
      if (typeof data.value === "string") teamsValueInput.value = data.value;
      updateUI();
    }
  };
};
