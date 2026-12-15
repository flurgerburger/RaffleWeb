window.createTeamsTool = function createTeamsTool(ctxApp) {
  const { parseInput, shuffleArray, formatPct } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const teamsInput = document.getElementById("teams-input");
  const teamsModeSelect = document.querySelectorAll("[data-team-mode]");
  const teamsValueInput = document.getElementById("teams-value");
  const teamsValueLabel = document.getElementById("teams-value-label");
  const teamsGenerateBtn = document.getElementById("teams-generate-btn");
  const teamsOutput = document.getElementById("teams-output");

  let splitMode = "count"; // "count" (N teams) | "size" (groups of M)
  let lastTeamSummary = { people: 0, teams: 0 };

  teamsModeSelect.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ctxApp.isBusy()) return;
      splitMode = btn.dataset.teamMode;
      teamsModeSelect.forEach((b) => b.classList.toggle("is-active", b === btn));
      teamsValueLabel.textContent = splitMode === "count" ? "Teams" : "Group Size";
    });
  });

  function renderEmpty() {
    teamsOutput.innerHTML =
      '<div class="pool-empty">Tip: Paste comma- or newline-separated names and click Split Teams.</div>';
  }

  function updateUI() {
    const names = parseInput(teamsInput.value);
    teamsGenerateBtn.disabled = ctxApp.isBusy() || names.length === 0;
  }

  teamsInput.addEventListener("input", updateUI);

  teamsGenerateBtn.addEventListener("click", () => {
    if (ctxApp.isBusy()) return;
    const names = parseInput(teamsInput.value);
    if (names.length === 0) return;

    const rawVal = parseInt(teamsValueInput.value, 10);
    const val = Math.max(1, Number.isNaN(rawVal) ? 2 : rawVal);
    teamsValueInput.value = String(val);

    const shuffled = shuffleArray(names);
    const numTeams =
      splitMode === "count"
        ? Math.min(shuffled.length, val)
        : Math.max(1, Math.ceil(shuffled.length / val));

    const groups = Array.from({ length: numTeams }, () => []);
    shuffled.forEach((person, idx) => {
      groups[idx % numTeams].push(person);
    });

    teamsOutput.innerHTML = "";
    groups.forEach((members, idx) => {
      const box = document.createElement("div");
      box.className = "team-box";

      const title = document.createElement("div");
      title.className = "team-title";
      title.textContent = `Team ${idx + 1} (${members.length})`;

      const ul = document.createElement("ul");
      ul.className = "team-members";
      members.forEach((m) => {
        const li = document.createElement("li");
        li.textContent = m;
        ul.appendChild(li);
      });

      box.appendChild(title);
      box.appendChild(ul);
      teamsOutput.appendChild(box);
    });

    lastTeamSummary = { people: names.length, teams: numTeams };
    const summaryText = groups.map((g, i) => `T${i + 1}: ${g.join(", ")}`).join(" | ");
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
