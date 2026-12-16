window.createTournamentModule = function createTournamentModule(ctxApp) {
  const { shuffleArray, parseInput, randInt } = window.CoinFlipUtils;
  const Sound = window.CoinFlipSound;

  const formatSelect = document.getElementById("tourn-format");
  const boSelect = document.getElementById("tourn-bo");
  const thirdWrap = document.getElementById("tourn-third-wrap");
  const thirdPlaceCheck = document.getElementById("tourn-third-place");
  const keepApartInput = document.getElementById("tourn-keep-apart");
  const generateBtn = document.getElementById("tourn-generate-btn");
  const simulateBtn = document.getElementById("tourn-simulate-btn");
  const copyBtn = document.getElementById("tourn-copy-btn");
  const championEl = document.getElementById("tourn-champion");
  const byeNoteEl = document.getElementById("tourn-bye-note");
  const containerEl = document.getElementById("tourn-container");

  let state = null; // { format, bo, teams, rounds, thirdMatch, losersRounds, grandFinal, rrMatches, champion }
  let activeTeamCount = 0;
  let connectorTasks = [];
  let isSimulating = false;
  let activeSimMatchId = null;
  let simTimer = null;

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
          if (loser) {
            const target = lbRound[Math.floor(i / 2)];
            if (target) {
              if (i % 2 === 0) target.t1 = loser;
              else target.t2 = loser;
              if (target.t1 === "BYE" && target.t2 === "BYE") {
                target.winner = "BYE";
                target.loser = "BYE";
              } else {
                autoResolveByes(target);
              }
            }
          }
        }
      } else {
        const prevLb = st.losersRounds[r - 1];
        for (let i = 0; i < lbRound.length; i++) {
          const target = lbRound[i];
          if (prevLb && prevLb[i] && prevLb[i].winner) target.t1 = prevLb[i].winner;
          if (wbRound[i] && wbRound[i].loser) {
            target.t2 = wbRound[i].loser;
          }
          if (target.t1 === "BYE" && target.t2 === "BYE") {
            target.winner = "BYE";
            target.loser = "BYE";
          } else {
            autoResolveByes(target);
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
    card.className = "match-card" + (activeSimMatchId === match.id ? " is-simulating" : "");
    card.dataset.matchId = match.id;

    [1, 2].forEach((side) => {
      const name = side === 1 ? match.t1 : match.t2;
      const score = side === 1 ? match.s1 : match.s2;
      const row = document.createElement("div");
      row.className = "match-team-row";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "match-team-btn" +
        (match.winner && match.winner === name ? " is-winner" : "") +
        (name === "BYE" ? " is-bye" : "");
      btn.textContent = name || "TBD";
      if (name === "BYE") {
        btn.title = "BYE: Automatic pass to the next round when the team count isn't a power of 2.";
      }
      btn.disabled = isSimulating || !match.t1 || !match.t2 || name === "BYE" || Boolean(match.winner);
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

  function drawAllConnectors() {
    connectorTasks.forEach(({ scrollEl, svgEl, links }) => {
      const scrollRect = scrollEl.getBoundingClientRect();
      if (scrollRect.width === 0 || scrollRect.height === 0) return;

      const w = Math.max(scrollEl.scrollWidth, scrollEl.clientWidth);
      const h = Math.max(scrollEl.scrollHeight, scrollEl.clientHeight);
      svgEl.setAttribute("width", String(w));
      svgEl.setAttribute("height", String(h));
      svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svgEl.innerHTML = "";

      links.forEach(({ fromId, toId, active }) => {
        const fromEl = scrollEl.querySelector(`[data-match-id="${fromId}"]`);
        const toEl = scrollEl.querySelector(`[data-match-id="${toId}"]`);
        if (!fromEl || !toEl) return;

        const fRect = fromEl.getBoundingClientRect();
        const tRect = toEl.getBoundingClientRect();

        const x1 = fRect.right - scrollRect.left + scrollEl.scrollLeft;
        const y1 = fRect.top - scrollRect.top + scrollEl.scrollTop + fRect.height / 2;
        const x2 = tRect.left - scrollRect.left + scrollEl.scrollLeft;
        const y2 = tRect.top - scrollRect.top + scrollEl.scrollTop + tRect.height / 2;

        if (x2 <= x1) return;
        const midX = x1 + (x2 - x1) / 2;

        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`);
        path.setAttribute("class", active ? "bracket-connector-line is-active" : "bracket-connector-line");
        svgEl.appendChild(path);
      });
    });
  }

  function buildBracketLinks(rounds, grandFinal) {
    const links = [];
    for (let r = 0; r < rounds.length - 1; r++) {
      const cur = rounds[r];
      const nxt = rounds[r + 1];
      for (let i = 0; i < cur.length; i++) {
        const target = cur.length === nxt.length ? nxt[i] : nxt[Math.floor(i / 2)];
        if (target) {
          links.push({
            fromId: cur[i].id,
            toId: target.id,
            active: Boolean(cur[i].winner)
          });
        }
      }
    }
    if (grandFinal && rounds.length > 0) {
      const wbFinal = rounds[rounds.length - 1][0];
      if (wbFinal) {
        links.push({
          fromId: wbFinal.id,
          toId: grandFinal.id,
          active: Boolean(wbFinal.winner)
        });
      }
    }
    return links;
  }

  function hasAnyBye(st) {
    if (!st || st.format === "roundrobin") return false;
    const checkRounds = (rounds) =>
      rounds && rounds.some((r) => r.some((m) => m.t1 === "BYE" || m.t2 === "BYE"));
    return checkRounds(st.rounds) || checkRounds(st.losersRounds);
  }

  function render() {
    connectorTasks = [];

    if (!state) {
      championEl.classList.add("is-hidden");
      byeNoteEl.classList.add("is-hidden");
      containerEl.innerHTML =
        '<div class="pool-empty">Split teams (or import pre-made teams) and click Generate Bracket.</div>';
      copyBtn.disabled = true;
      simulateBtn.disabled = isSimulating || ctxApp.isBusy() || activeTeamCount < 2;
      return;
    }

    copyBtn.disabled = isSimulating;
    generateBtn.disabled = isSimulating || ctxApp.isBusy() || activeTeamCount < 2;
    simulateBtn.disabled = isSimulating || ctxApp.isBusy();
    simulateBtn.textContent = isSimulating ? "Simulating..." : "Simulate Tournament (Coin Flip)";

    if (state.champion) {
      championEl.textContent = `Champion: ${state.champion}`;
      championEl.classList.remove("is-hidden");
    } else {
      championEl.classList.add("is-hidden");
    }

    if (hasAnyBye(state)) {
      byeNoteEl.textContent =
        state.format === "double"
          ? "BYE = Automatic free pass to balance a non-power-of-2 bracket. In Double Elimination, a BYE has no loser—so the matching Losers Bracket slot also gets a BYE and advances any team waiting there."
          : "BYE = Automatic free pass to the next round when the team count isn't a power of 2 (e.g., 3, 5, 6, or 7 teams).";
      byeNoteEl.classList.remove("is-hidden");
    } else {
      byeNoteEl.classList.add("is-hidden");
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
    const wbSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    wbSvg.setAttribute("class", "bracket-connectors");
    wbSvg.setAttribute("aria-hidden", "true");
    wbScroll.appendChild(wbSvg);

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

      const matchesWrap = document.createElement("div");
      matchesWrap.className = "bracket-round-matches";
      round.forEach((m) => matchesWrap.appendChild(createMatchCard(m)));
      col.appendChild(matchesWrap);
      wbScroll.appendChild(col);
    });

    if (state.thirdMatch) {
      const col = document.createElement("div");
      col.className = "bracket-round";
      const title = document.createElement("div");
      title.className = "bracket-round-title";
      title.textContent = "3rd Place Match";
      col.appendChild(title);
      const matchesWrap = document.createElement("div");
      matchesWrap.className = "bracket-round-matches";
      matchesWrap.appendChild(createMatchCard(state.thirdMatch));
      col.appendChild(matchesWrap);
      wbScroll.appendChild(col);
    }

    if (state.format === "double" && state.grandFinal) {
      const col = document.createElement("div");
      col.className = "bracket-round";
      const title = document.createElement("div");
      title.className = "bracket-round-title";
      title.textContent = "Grand Final";
      col.appendChild(title);
      const matchesWrap = document.createElement("div");
      matchesWrap.className = "bracket-round-matches";
      matchesWrap.appendChild(createMatchCard(state.grandFinal));
      col.appendChild(matchesWrap);
      wbScroll.appendChild(col);
    }

    containerEl.appendChild(wbScroll);
    connectorTasks.push({
      scrollEl: wbScroll,
      svgEl: wbSvg,
      links: buildBracketLinks(state.rounds, state.format === "double" ? state.grandFinal : null)
    });

    if (state.format === "double" && state.losersRounds) {
      const lbHeading = document.createElement("div");
      lbHeading.className = "bracket-round-title";
      lbHeading.style.marginTop = "1rem";
      lbHeading.textContent = "Losers Bracket";
      containerEl.appendChild(lbHeading);

      const lbScroll = document.createElement("div");
      lbScroll.className = "bracket-scroll";
      const lbSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      lbSvg.setAttribute("class", "bracket-connectors");
      lbSvg.setAttribute("aria-hidden", "true");
      lbScroll.appendChild(lbSvg);

      state.losersRounds.forEach((round, idx) => {
        const col = document.createElement("div");
        col.className = "bracket-round";
        const title = document.createElement("div");
        title.className = "bracket-round-title";
        title.textContent = `LB Round ${idx + 1}`;
        col.appendChild(title);
        const matchesWrap = document.createElement("div");
        matchesWrap.className = "bracket-round-matches";
        round.forEach((m) => matchesWrap.appendChild(createMatchCard(m)));
        col.appendChild(matchesWrap);
        lbScroll.appendChild(col);
      });
      containerEl.appendChild(lbScroll);
      connectorTasks.push({
        scrollEl: lbScroll,
        svgEl: lbSvg,
        links: buildBracketLinks(state.losersRounds, null)
      });
    }

    requestAnimationFrame(drawAllConnectors);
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

  function simulateSingleMatch(match, bo) {
    if (!match || !match.t1 || !match.t2 || match.t1 === "BYE" || match.t2 === "BYE" || match.winner) return;
    const winsNeeded = Math.ceil(bo / 2);
    while (match.s1 < winsNeeded && match.s2 < winsNeeded) {
      if (randInt(0, 1) === 0) match.s1++;
      else match.s2++;
    }
    if (match.s1 >= winsNeeded) {
      match.winner = match.t1;
      match.loser = match.t2;
    } else {
      match.winner = match.t2;
      match.loser = match.t1;
    }
  }

  function resetMatch(m, clearTeams) {
    m.s1 = 0;
    m.s2 = 0;
    m.winner = null;
    m.loser = null;
    if (clearTeams) {
      m.t1 = null;
      m.t2 = null;
    }
  }

  function resetBracketForResim(st) {
    st.champion = null;
    if (st.format === "roundrobin") {
      st.rrMatches.forEach((m) => resetMatch(m, false));
      return;
    }
    st.rounds.forEach((round, rIdx) => {
      round.forEach((m) => {
        resetMatch(m, rIdx > 0);
        if (rIdx === 0) autoResolveByes(m);
      });
    });
    if (st.thirdMatch) resetMatch(st.thirdMatch, true);
    if (st.losersRounds) {
      st.losersRounds.forEach((round) => round.forEach((m) => resetMatch(m, true)));
    }
    if (st.grandFinal) resetMatch(st.grandFinal, true);
    if (st.format === "single") propagateSingle(st);
    else if (st.format === "double") propagateDouble(st);
  }

  function isPlayableMatch(m) {
    return Boolean(m && m.t1 && m.t2 && m.t1 !== "BYE" && m.t2 !== "BYE" && !m.winner);
  }

  function findNextSimulatableMatch(st) {
    if (!st) return null;
    if (st.format === "roundrobin") {
      return st.rrMatches.find(isPlayableMatch) || null;
    }
    if (st.format === "single") {
      for (let r = 0; r < st.rounds.length; r++) {
        const m = st.rounds[r].find(isPlayableMatch);
        if (m) return m;
      }
      if (isPlayableMatch(st.thirdMatch)) return st.thirdMatch;
      return null;
    }
    if (st.format === "double") {
      for (let r = 0; r < st.rounds.length; r++) {
        const wbM = st.rounds[r].find(isPlayableMatch);
        if (wbM) return wbM;
        if (st.losersRounds[r]) {
          const lbM = st.losersRounds[r].find(isPlayableMatch);
          if (lbM) return lbM;
        }
      }
      if (isPlayableMatch(st.grandFinal)) return st.grandFinal;
      return null;
    }
    return null;
  }

  function countRemainingMatches(st) {
    if (!st) return 0;
    if (st.format === "roundrobin") return st.rrMatches.filter((m) => !m.winner).length;
    let count = 0;
    st.rounds.forEach((r) => (count += r.filter((m) => !m.winner).length));
    if (st.losersRounds) st.losersRounds.forEach((r) => (count += r.filter((m) => !m.winner).length));
    if (st.thirdMatch && !st.thirdMatch.winner) count++;
    if (st.grandFinal && !st.grandFinal.winner) count++;
    return count;
  }

  function simulateTournament(teamNames) {
    if (isSimulating) return;
    if (!state) {
      if (!teamNames || teamNames.length < 2) return;
      generate(teamNames);
    } else if (state.champion) {
      resetBracketForResim(state);
    }

    const totalSteps = Math.max(1, countRemainingMatches(state));
    const stepMs = Math.max(110, Math.min(260, Math.floor(1900 / totalSteps)));

    isSimulating = true;
    activeSimMatchId = null;
    render();

    function stepNext() {
      const nextMatch = findNextSimulatableMatch(state);
      if (!nextMatch) {
        if (state.format === "roundrobin") {
          const standings = computeRRStandings();
          if (standings[0]) state.champion = standings[0].team;
        }
        isSimulating = false;
        activeSimMatchId = null;
        Sound.chime();
        ctxApp.addHistory(
          "teams",
          "Tournament (Coin Flip)",
          state.champion ? `Champion: ${state.champion}` : "Simulated"
        );
        render();
        return;
      }

      // Briefly spotlight the matchup, then flip & advance to the next round
      activeSimMatchId = nextMatch.id;
      render();

      simTimer = setTimeout(() => {
        simulateSingleMatch(nextMatch, state.bo);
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
        render();

        simTimer = setTimeout(stepNext, Math.floor(stepMs * 0.75));
      }, stepMs);
    }

    stepNext();
  }

  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => drawAllConnectors());
    ro.observe(containerEl);
  }
  window.addEventListener("resize", () => requestAnimationFrame(drawAllConnectors));

  render();

  function getTeamScores() {
    if (!state) return null;
    const allMatches = [];
    if (state.format === "roundrobin") {
      state.rrMatches.forEach((m) => allMatches.push(m));
    } else {
      state.rounds.forEach((r) => r.forEach((m) => allMatches.push(m)));
      if (state.thirdMatch) allMatches.push(state.thirdMatch);
      if (state.losersRounds) state.losersRounds.forEach((r) => r.forEach((m) => allMatches.push(m)));
      if (state.grandFinal) allMatches.push(state.grandFinal);
    }

    const hasRealActivity = allMatches.some(
      (m) => m.s1 > 0 || m.s2 > 0 || (m.winner && m.loser !== "BYE")
    );
    if (!hasRealActivity) return null;

    if (state.format === "roundrobin") {
      return computeRRStandings().map((r) => ({ name: r.team, score: r.pts }));
    }

    const scoreMap = new Map();
    allMatches.forEach((m) => {
      if (m.t1 && m.t1 !== "BYE" && !scoreMap.has(m.t1)) scoreMap.set(m.t1, 0);
      if (m.t2 && m.t2 !== "BYE" && !scoreMap.has(m.t2)) scoreMap.set(m.t2, 0);
      if (m.winner && m.winner !== "BYE" && m.loser !== "BYE") {
        scoreMap.set(m.winner, (scoreMap.get(m.winner) || 0) + 1);
      }
    });
    return Array.from(scoreMap.entries()).map(([name, score]) => ({ name, score }));
  }

  return {
    generate,
    getTeamScores,
    onGenerateClick(getTeamNamesFn) {
      generateBtn.addEventListener("click", () => {
        if (isSimulating) return;
        const names = getTeamNamesFn();
        if (names.length >= 2) generate(names);
      });
      simulateBtn.addEventListener("click", () => {
        const names = getTeamNamesFn();
        if (state || names.length >= 2) simulateTournament(names);
      });
    },
    updateUI(teamCount) {
      activeTeamCount = teamCount;
      generateBtn.disabled = isSimulating || ctxApp.isBusy() || teamCount < 2;
      simulateBtn.disabled = isSimulating || ctxApp.isBusy() || (!state && teamCount < 2);
    }
  };
};
