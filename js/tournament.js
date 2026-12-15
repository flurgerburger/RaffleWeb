window.createTournamentModule = function createTournamentModule(ctxApp) {
  const { shuffleArray, parseInput } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const formatSelect = document.getElementById("tourn-format");
  const boSelect = document.getElementById("tourn-bo");
  const thirdWrap = document.getElementById("tourn-third-wrap");
  const thirdPlaceCheck = document.getElementById("tourn-third-place");
  const keepApartInput = document.getElementById("tourn-keep-apart");
  const generateBtn = document.getElementById("tourn-generate-btn");
  const copyBtn = document.getElementById("tourn-copy-btn");
  const championEl = document.getElementById("tourn-champion");
  const containerEl = document.getElementById("tourn-container");

  let state = null; // { format, bo, teams, rounds, thirdMatch, losersRounds, grandFinal, rrMatches, champion }

  function nextPowerOfTwo(n) {
    let p = 1;
    while (p < n) p *= 2;
    return p;
  }

  function applyKeepApartOrder(teamNames, apartRaw) {
    const shuffled = shuffleArray(teamNames);
    const apartSet = new Set(parseInput(apartRaw).map((n) => n.toLowerCase()));
    if (apartSet.size < 2 || shuffled.length < 4) return shuffled;

    // Pairwise separation in Round 1: check pairs (0,1), (2,3), ...
    for (let i = 0; i < shuffled.length; i += 2) {
      const a = shuffled[i];
      const b = shuffled[i + 1];
      if (!a || !b) continue;
      if (apartSet.has(a.toLowerCase()) && apartSet.has(b.toLowerCase())) {
        // Find a swap partner not in apartSet
        const swapIdx = shuffled.findIndex(
          (cand, idx) => idx !== i && idx !== i + 1 && !apartSet.has(cand.toLowerCase())
        );
        if (swapIdx >= 0) {
          shuffled[i + 1] = shuffled[swapIdx];
          shuffled[swapIdx] = b;
        }
      }
    }
    return shuffled;
  }

  function makeMatch(id, t1, t2) {
    return { id, t1: t1 || null, t2: t2 || null, s1: 0, s2: 0, winner: null, loser: null };
  }

  function autoResolveByes(match) {
    if (match.t1 && match.t2 === "BYE") {
      match.winner = match.t1;
      match.loser = "BYE";
    } else if (match.t2 && match.t1 === "BYE") {
      match.winner = match.t2;
      match.loser = "BYE";
    }
  }

  function buildSingleElim(teamNames, bo, withThird) {
    const size = nextPowerOfTwo(teamNames.length);
    const padded = teamNames.slice();
    while (padded.length < size) padded.push("BYE");

    const rounds = [];
    const r0 = [];
    for (let i = 0; i < size; i += 2) {
      const m = makeMatch(`R1-M${i / 2 + 1}`, padded[i], padded[i + 1]);
      autoResolveByes(m);
      r0.push(m);
    }
    rounds.push(r0);

    let count = r0.length / 2;
    let rIdx = 2;
    while (count >= 1) {
      const round = [];
      for (let i = 0; i < count; i++) {
        round.push(makeMatch(`R${rIdx}-M${i + 1}`, null, null));
      }
      rounds.push(round);
      count /= 2;
      rIdx++;
    }

    const thirdMatch = withThird && rounds.length >= 2 ? makeMatch("3RD", null, null) : null;
    const st = { format: "single", bo, rounds, thirdMatch, champion: null };
    propagateSingle(st);
    return st;
  }

  function propagateSingle(st) {
    for (let r = 0; r < st.rounds.length - 1; r++) {
      const cur = st.rounds[r];
      const nxt = st.rounds[r + 1];
      for (let i = 0; i < cur.length; i++) {
        const m = cur[i];
        const target = nxt[Math.floor(i / 2)];
        const slot = i % 2 === 0 ? "t1" : "t2";
        if (m.winner) {
          target[slot] = m.winner;
        }
        autoResolveByes(target);
      }
    }

    if (st.thirdMatch && st.rounds.length >= 2) {
      const semis = st.rounds[st.rounds.length - 2];
      if (semis[0] && semis[0].loser && semis[0].loser !== "BYE") st.thirdMatch.t1 = semis[0].loser;
      if (semis[1] && semis[1].loser && semis[1].loser !== "BYE") st.thirdMatch.t2 = semis[1].loser;
    }

    const finalRound = st.rounds[st.rounds.length - 1];
    if (finalRound && finalRound[0] && finalRound[0].winner) {
      st.champion = finalRound[0].winner;
    }
  }

  function buildDoubleElim(teamNames, bo) {
    const wb = buildSingleElim(teamNames, bo, false);
    const lbRounds = [];
    // Simplified clean Losers Bracket: pair losers from each WB round
    for (let r = 0; r < wb.rounds.length; r++) {
      const wbCount = wb.rounds[r].length;
      const lbCount = Math.max(1, Math.ceil(wbCount / 2));
      const lbRound = [];
      for (let i = 0; i < lbCount; i++) {
        lbRound.push(makeMatch(`LB-R${r + 1}-M${i + 1}`, null, null));
      }
      lbRounds.push(lbRound);
    }
    const grandFinal = makeMatch("GF", null, null);
    const st = {
      format: "double",
      bo,
      rounds: wb.rounds,
      losersRounds: lbRounds,
      grandFinal,
      champion: null
    };
    propagateDouble(st);
    return st;
  }

  function propagateDouble(st) {
    propagateSingle({ rounds: st.rounds });
    st.champion = null;

    // Feed WB losers into LB rounds
    for (let r = 0; r < st.rounds.length; r++) {
      const wbRound = st.rounds[r];
      const lbRound = st.losersRounds[r];
      if (!lbRound) continue;

      if (r === 0) {
        for (let i = 0; i < wbRound.length; i++) {
          const loser = wbRound[i].loser;
          if (loser && loser !== "BYE") {
            const target = lbRound[Math.floor(i / 2)];
            if (target) {
              if (i % 2 === 0) target.t1 = loser;
              else target.t2 = loser;
            }
          }
        }
      } else {
        const prevLb = st.losersRounds[r - 1];
        for (let i = 0; i < lbRound.length; i++) {
          const target = lbRound[i];
          if (prevLb && prevLb[i] && prevLb[i].winner) target.t1 = prevLb[i].winner;
          if (wbRound[i] && wbRound[i].loser && wbRound[i].loser !== "BYE") {
            target.t2 = wbRound[i].loser;
          } else if (target.t1 && wbRound[i] && wbRound[i].loser === "BYE") {
            target.winner = target.t1;
          }
        }
      }
    }

    const wbFinal = st.rounds[st.rounds.length - 1][0];
    const lbFinal = st.losersRounds[st.losersRounds.length - 1][0];
    if (wbFinal && wbFinal.winner) st.grandFinal.t1 = wbFinal.winner;
    if (lbFinal && lbFinal.winner) st.grandFinal.t2 = lbFinal.winner;
    if (st.grandFinal.winner) st.champion = st.grandFinal.winner;
  }

  function buildRoundRobin(teamNames, bo) {
    const rrMatches = [];
    let id = 1;
    for (let i = 0; i < teamNames.length; i++) {
      for (let j = i + 1; j < teamNames.length; j++) {
        rrMatches.push(makeMatch(`RR-${id++}`, teamNames[i], teamNames[j]));
      }
    }
    return { format: "roundrobin", bo, teams: teamNames.slice(), rrMatches, champion: null };
  }

  function scoreTeam(match, side) {
    if (!match.t1 || !match.t2 || match.t1 === "BYE" || match.t2 === "BYE" || match.winner) return;
    const winsNeeded = Math.ceil(state.bo / 2);
    if (side === 1) {
      match.s1++;
      if (match.s1 >= winsNeeded) {
        match.winner = match.t1;
        match.loser = match.t2;
      }
    } else {
      match.s2++;
      if (match.s2 >= winsNeeded) {
        match.winner = match.t2;
        match.loser = match.t1;
      }
    }

    if (state.format === "single") propagateSingle(state);
    else if (state.format === "double") propagateDouble(state);
    else if (state.format === "roundrobin") {
      const allDone = state.rrMatches.every((m) => m.winner !== null);
      if (allDone) {
        const standings = computeRRStandings();
        if (standings[0]) state.champion = standings[0].team;
      }
    }

    Sound.tick();
    if (state.champion) Sound.chime();
    render();
  }

  function computeRRStandings() {
    const map = new Map();
    state.teams.forEach((t) => map.set(t, { team: t, w: 0, l: 0, pts: 0 }));
    state.rrMatches.forEach((m) => {
      if (!m.winner) return;
      const wRow = map.get(m.winner);
      const lRow = map.get(m.loser);
      if (wRow) {
        wRow.w++;
        wRow.pts += 3;
      }
      if (lRow) lRow.l++;
    });
    return Array.from(map.values()).sort((a, b) => b.pts - a.pts || b.w - a.w);
  }

  function createMatchCard(match) {
    const card = document.createElement("div");
    card.className = "match-card";

    [1, 2].forEach((side) => {
      const name = side === 1 ? match.t1 : match.t2;
      const score = side === 1 ? match.s1 : match.s2;
      const row = document.createElement("div");
      row.className = "match-team-row";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "match-team-btn" + (match.winner && match.winner === name ? " is-winner" : "");
      btn.textContent = name || "TBD";
      btn.disabled = !match.t1 || !match.t2 || name === "BYE" || Boolean(match.winner);
      btn.addEventListener("click", () => scoreTeam(match, side));

      row.appendChild(btn);

      if (state.bo > 1) {
        const pill = document.createElement("span");
        pill.className = "match-score-pill";
        pill.textContent = String(score);
        row.appendChild(pill);
      }

      card.appendChild(row);
    });

    return card;
  }

  function render() {
    if (!state) {
      championEl.classList.add("is-hidden");
      containerEl.innerHTML =
        '<div class="pool-empty">Split teams (or import pre-made teams) and click Generate Bracket.</div>';
      copyBtn.disabled = true;
      return;
    }

    copyBtn.disabled = false;
    if (state.champion) {
      championEl.textContent = `Champion: ${state.champion}`;
      championEl.classList.remove("is-hidden");
    } else {
      championEl.classList.add("is-hidden");
    }

    containerEl.innerHTML = "";

    if (state.format === "roundrobin") {
      const table = document.createElement("table");
      table.className = "standings-table";
      table.innerHTML = "<thead><tr><th>Team</th><th>W</th><th>L</th><th>Pts</th></tr></thead>";
      const tbody = document.createElement("tbody");
      computeRRStandings().forEach((r) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${escapeHtml(r.team)}</td><td>${r.w}</td><td>${r.l}</td><td><strong>${r.pts}</strong></td>`;
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      containerEl.appendChild(table);

      const grid = document.createElement("div");
      grid.className = "teams-output";
      grid.style.marginTop = "0.9rem";
      state.rrMatches.forEach((m) => grid.appendChild(createMatchCard(m)));
      containerEl.appendChild(grid);
      return;
    }

    const wbScroll = document.createElement("div");
    wbScroll.className = "bracket-scroll";
    state.rounds.forEach((round, idx) => {
      const col = document.createElement("div");
      col.className = "bracket-round";
      const title = document.createElement("div");
      title.className = "bracket-round-title";
      title.textContent =
        idx === state.rounds.length - 1
          ? state.format === "double"
            ? "Winners Final"
            : "Final"
          : `Round ${idx + 1}`;
      col.appendChild(title);
      round.forEach((m) => col.appendChild(createMatchCard(m)));
      wbScroll.appendChild(col);
    });

    if (state.thirdMatch) {
      const col = document.createElement("div");
      col.className = "bracket-round";
      const title = document.createElement("div");
      title.className = "bracket-round-title";
      title.textContent = "3rd Place Match";
      col.appendChild(title);
      col.appendChild(createMatchCard(state.thirdMatch));
      wbScroll.appendChild(col);
    }

    if (state.format === "double" && state.grandFinal) {
      const col = document.createElement("div");
      col.className = "bracket-round";
      const title = document.createElement("div");
      title.className = "bracket-round-title";
      title.textContent = "Grand Final";
      col.appendChild(title);
      col.appendChild(createMatchCard(state.grandFinal));
      wbScroll.appendChild(col);
    }

    containerEl.appendChild(wbScroll);

    if (state.format === "double" && state.losersRounds) {
      const lbHeading = document.createElement("div");
      lbHeading.className = "bracket-round-title";
      lbHeading.style.marginTop = "1rem";
      lbHeading.textContent = "Losers Bracket";
      containerEl.appendChild(lbHeading);

      const lbScroll = document.createElement("div");
      lbScroll.className = "bracket-scroll";
      state.losersRounds.forEach((round, idx) => {
        const col = document.createElement("div");
        col.className = "bracket-round";
        const title = document.createElement("div");
        title.className = "bracket-round-title";
        title.textContent = `LB Round ${idx + 1}`;
        col.appendChild(title);
        round.forEach((m) => col.appendChild(createMatchCard(m)));
        lbScroll.appendChild(col);
      });
      containerEl.appendChild(lbScroll);
    }
  }

  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function generate(teamNames) {
    if (!teamNames || teamNames.length < 2) return;
    const format = formatSelect.value;
    const bo = parseInt(boSelect.value, 10) || 1;
    const ordered = applyKeepApartOrder(teamNames, keepApartInput.value);

    if (format === "single") {
      state = buildSingleElim(ordered, bo, thirdPlaceCheck.checked);
    } else if (format === "double") {
      state = buildDoubleElim(ordered, bo);
    } else {
      state = buildRoundRobin(ordered, bo);
    }

    ctxApp.addHistory("teams", "Tournament", `${ordered.length} teams (${format.toUpperCase()} Bo${bo})`);
    render();
  }

  formatSelect.addEventListener("change", () => {
    thirdWrap.classList.toggle("is-hidden", formatSelect.value !== "single");
  });

  copyBtn.addEventListener("click", () => {
    if (!state) return;
    let lines = [];
    if (state.format === "roundrobin") {
      lines.push("Standings:");
      computeRRStandings().forEach((r, i) => lines.push(`${i + 1}. ${r.team} (${r.w}W-${r.l}L, ${r.pts} pts)`));
      lines.push("\nMatches:");
      state.rrMatches.forEach((m) => lines.push(`${m.t1} (${m.s1}) vs ${m.t2} (${m.s2})${m.winner ? ` -> ${m.winner}` : ""}`));
    } else {
      state.rounds.forEach((r, idx) => {
        lines.push(`Round ${idx + 1}:`);
        r.forEach((m) => lines.push(`  ${m.t1 || "TBD"} (${m.s1}) vs ${m.t2 || "TBD"} (${m.s2})`));
      });
      if (state.champion) lines.push(`\nChampion: ${state.champion}`);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lines.join("\n")).then(() => {
        copyBtn.textContent = "Copied!";
        setTimeout(() => (copyBtn.textContent = "Copy Bracket / Standings"), 1400);
      }).catch(() => {});
    }
  });

  render();

  return {
    generate,
    onGenerateClick(getTeamNamesFn) {
      generateBtn.addEventListener("click", () => {
        const names = getTeamNamesFn();
        if (names.length >= 2) generate(names);
      });
    },
    updateUI(teamCount) {
      generateBtn.disabled = ctxApp.isBusy() || teamCount < 2;
    }
  };
};
