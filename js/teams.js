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

  const SQUAD_ADJECTIVES = [
    "Crimson", "Obsidian", "Silver", "Golden", "Shadow", "Phantom", "Iron", "Cobalt",
    "Scarlet", "Apex", "Ember", "Frost", "Storm", "Solar", "Lunar", "Neon",
    "Void", "Titan", "Astral", "Savage", "Silent", "Swift", "Royal", "Rogue",
    "Mystic", "Cyber", "Velvet", "Steel", "Blazing", "Glacial", "Thunder", "Onyx",
    "Noble", "Hyper"
  ];

  const SQUAD_NOUNS = [
    "Vanguard", "Wolves", "Phoenix", "Titans", "Falcons", "Panthers", "Dragons", "Ravens",
    "Spartans", "Knights", "Raiders", "Sentinels", "Vipers", "Lions", "Hawks", "Tigers",
    "Bears", "Foxes", "Cobras", "Griffins", "Rangers", "Ghosts", "Crusaders", "Strikers",
    "Wardens", "Monarchs", "Mavericks", "Bandits", "Hornets", "Sharks", "Eagles", "Specters",
    "Raptors", "Helios"
  ];

  const importRaffleBtn = document.getElementById("teams-import-raffle-btn");
  const importFileBtn = document.getElementById("teams-import-file-btn");
  const importFileInput = document.getElementById("teams-import-file-input");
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

  const viewTabs = document.querySelectorAll("[data-teams-view]");
  const viewTeamsEl = document.getElementById("teams-view-teams");
  const viewTournamentEl = document.getElementById("teams-view-tournament");

  const tournament = window.createTournamentModule(ctxApp);

  let splitMode = "count";
  let activeView = "teams";
  let currentTeams = []; // Array of { name: string, members: { name: string, isCaptain: boolean }[] }
  let selectedSwap = null;
  let lastTeamSummary = { people: 0, teams: 0 };

  tournament.onGenerateClick(() => {
    if (currentTeams.length >= 2) return currentTeams.map((t) => t.name);
    const rawNames = parseInput(teamsInput.value);
    return rawNames;
  });

  function setTeamsView(nextView) {
    activeView = nextView;
    viewTabs.forEach((b) => {
      const match = b.dataset.teamsView === nextView;
      b.classList.toggle("is-active", match);
      b.setAttribute("aria-selected", String(match));
    });
    viewTeamsEl.classList.toggle("is-hidden", nextView !== "teams");
    viewTournamentEl.classList.toggle("is-hidden", nextView !== "tournament");
    teamsCopyBtn.classList.toggle("is-hidden", nextView !== "teams");
    updateTournamentButton();
  }

  viewTabs.forEach((b) => {
    b.addEventListener("click", () => {
      if (!ctxApp.isBusy()) setTeamsView(b.dataset.teamsView);
    });
  });

  function updateTournamentButton() {
    const count =
      currentTeams.length >= 2 ? currentTeams.length : parseInput(teamsInput.value).length;
    tournament.updateUI(count);
  }

  function getTeamNames(numTeams) {
    const style = namingSelect.value;
    if (style === "colors") {
      return Array.from({ length: numTeams }, (_, i) =>
        i < COLOR_NAMES.length ? COLOR_NAMES[i] : `Team ${i + 1}`
      );
    }
    if (style === "squads") {
      const adj = shuffleArray(SQUAD_ADJECTIVES);
      const noun = shuffleArray(SQUAD_NOUNS);
      const used = new Set();
      const names = [];
      for (let i = 0; i < numTeams; i++) {
        let candidate = `${adj[i % adj.length]} ${noun[i % noun.length]}`;
        let tries = 0;
        while (used.has(candidate) && tries < 30) {
          candidate = `${SQUAD_ADJECTIVES[randInt(0, SQUAD_ADJECTIVES.length - 1)]} ${SQUAD_NOUNS[randInt(0, SQUAD_NOUNS.length - 1)]}`;
          tries++;
        }
        used.add(candidate);
        names.push(candidate);
      }
      return names;
    }
    return Array.from({ length: numTeams }, (_, i) => `Team ${i + 1}`);
  }

  function renderEmpty() {
    teamsOutput.innerHTML =
      '<div class="pool-empty">Tip: Paste comma- or newline-separated names (or import from Raffle / JSON / CSV) and click Split Teams.</div>';
  }

  function renderTeams() {
    if (currentTeams.length === 0) {
      renderEmpty();
      teamsCopyBtn.disabled = true;
      updateTournamentButton();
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
    updateTournamentButton();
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
        const lines = team.members.map((m) =>
          m.isCaptain ? `- ★ ${m.name} (Captain)` : `- ${m.name}`
        );
        return `**${team.name}**\n${lines.join("\n")}`;
      })
      .join("\n\n");
  }

  function copyTeamsToClipboard(triggerBtn) {
    if (currentTeams.length === 0) return;
    const text = formatTeamsText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          if (triggerBtn) {
            const prev = triggerBtn.textContent;
            triggerBtn.textContent = "Copied!";
            setTimeout(() => (triggerBtn.textContent = prev), 1400);
          }
        })
        .catch(() => {});
    }
  }

  function parsePreMadeTeams(text, fileName) {
    const trimmed = text.trim();
    if (!trimmed) return null;

    if (fileName.toLowerCase().endsWith(".json") || trimmed.startsWith("[")) {
      const data = JSON.parse(trimmed);
      if (Array.isArray(data)) {
        return data
          .filter((t) => t && t.name && Array.isArray(t.members))
          .map((t) => ({
            name: String(t.name).trim(),
            members: t.members.map((m) => ({
              name: typeof m === "string" ? m.trim() : String(m.name || "").trim(),
              isCaptain: Boolean(m && m.isCaptain)
            })).filter((m) => m.name !== "")
          }))
          .filter((t) => t.name !== "");
      }
    }

    // CSV / Excel-compatible: supports both "Team, M1, M2..." and 2-col "Team, Member" rows
    const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const rows = lines.map((l) => l.split(",").map((c) => c.trim()).filter(Boolean));
    if (rows.length === 0) return null;

    const allTwoCols = rows.every((r) => r.length === 2);
    if (allTwoCols) {
      const grouped = new Map();
      rows.forEach(([teamName, memberName]) => {
        if (!grouped.has(teamName)) grouped.set(teamName, []);
        grouped.get(teamName).push({ name: memberName, isCaptain: false });
      });
      return Array.from(grouped.entries()).map(([name, members]) => ({ name, members }));
    }

    return rows
      .filter((r) => r.length >= 2)
      .map(([name, ...members]) => ({
        name,
        members: members.map((m) => ({ name: m, isCaptain: false }))
      }));
  }

  importFileBtn.addEventListener("click", () => {
    if (!ctxApp.isBusy()) importFileInput.click();
  });

  importFileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = parsePreMadeTeams(String(reader.result || ""), file.name);
        if (imported && imported.length > 0) {
          currentTeams = imported;
          selectedSwap = null;
          const allNames = imported.flatMap((t) => t.members.map((m) => m.name));
          teamsInput.value = allNames.join("\n");
          lastTeamSummary = { people: allNames.length, teams: imported.length };
          renderTeams();
          ctxApp.addHistory(
            "teams",
            "Teams",
            `Imported ${imported.length} pre-made teams (${allNames.length} players)`
          );
          Sound.chime();
        }
      } catch (_) {}
      importFileInput.value = "";
    };
    reader.readAsText(file);
  });

  function refreshRaffleImportButton() {
    const activeNames = ctxApp.getRaffleActiveNames();
    importRaffleBtn.textContent = `Import Raffle Pool (${activeNames.length})`;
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
    importFileBtn.disabled = busy;
    teamsCopyBtn.disabled = busy || currentTeams.length === 0;
    refreshRaffleImportButton();
    updateTournamentButton();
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

    const ordered = shuffleArray(apartList).concat(shuffleArray(regularList));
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

    setTeamsView("teams");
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
    getTeamNamesList: () => currentTeams.map((t) => t.name),
    getTeamScores: () => tournament.getTeamScores(),
    copyTeams: copyTeamsToClipboard,
    loadFromRaffle(names, openTournament) {
      teamsInput.value = names.join("\n");
      if (openTournament) {
        currentTeams = names.map((n) => ({ name: n, members: [{ name: n, isCaptain: false }] }));
        renderTeams();
        setTeamsView("tournament");
        if (names.length >= 2) tournament.generate(names);
      } else {
        setTeamsView("teams");
      }
      updateUI();
    },
    triggerPrimary() {
      if (activeView === "teams" && !teamsGenerateBtn.disabled) {
        teamsGenerateBtn.click();
      }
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
      return { rawInput: teamsInput.value, splitMode, value: teamsValueInput.value, teams: currentTeams };
    },
    importState(data) {
      if (!data) return;
      if (typeof data.rawInput === "string") teamsInput.value = data.rawInput;
      if (typeof data.value === "string") teamsValueInput.value = data.value;
      if (Array.isArray(data.teams)) {
        currentTeams = data.teams;
        renderTeams();
      }
      updateUI();
    }
  };
};
