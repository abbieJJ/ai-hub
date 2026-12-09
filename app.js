// ============================================================
// app.js: renders the AI Hub.
// Static content comes from content.js. Data that needs a sign-in
// (picks from the database, scores, leaderboard) loads once auth.js
// fires "hub:ready".
// ============================================================

(function () {
  const C = window.HUB_CONTENT;
  const $ = (id) => document.getElementById(id);

  // Escape text before inserting into HTML, so text can never run as code.
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  // Only allow normal web links, never "javascript:" links.
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u)) ? u : "#");

  const fmtDate = (iso, opts = { day: "numeric", month: "short", year: "numeric" }) =>
    new Date(iso.slice(0, 10) + "T12:00:00").toLocaleDateString("en-GB", opts);

  function setStatus(id, text, warn) {
    const el = $(id);
    el.textContent = text;
    el.classList.toggle("warn", !!warn);
  }

  const today = new Date().toISOString().slice(0, 10);

  // ---------------- Editor's picks ----------------
  // Picks from the database (added on the Admin form) plus the ones in content.js.
  function renderPicks(dbPicks) {
    const fromDb = (dbPicks || []).map((p) => ({ ...p, date: p.created_at }));
    const all = fromDb.concat(C.trends).sort((a, b) => b.date.localeCompare(a.date));
    $("trends-list").innerHTML = all
      .map(
        (t) => `
        <article class="card">
          <div class="meta"><span class="tag">${esc(t.tag)}</span><span>${fmtDate(t.date)}</span></div>
          <h3>${esc(t.title)}</h3>
          <p>${esc(t.summary)}</p>
          <a class="more" href="${esc(safeUrl(t.link))}" target="_blank" rel="noopener">Read source →</a>
        </article>`
      )
      .join("");
  }
  renderPicks([]);

  async function loadPicks() {
    const { data, error } = await window.hub.db
      .from("picks").select("title, summary, tag, link, created_at")
      .order("created_at", { ascending: false }).limit(20);
    if (!error) renderPicks(data);
  }
  document.addEventListener("hub:picks-changed", loadPicks);

  // ---------------- Best practices ----------------
  $("practices-list").innerHTML = C.bestPractices
    .map((p) => `<div class="card practice"><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></div>`)
    .join("");

  // ---------------- Events (hide ones that have passed) ----------------
  const upcoming = C.events.filter((e) => (e.end || e.date) >= today).sort((a, b) => a.date.localeCompare(b.date));
  $("events-list").innerHTML = upcoming.length
    ? upcoming
        .map((e) => {
          const d = new Date(e.date + "T12:00:00");
          const range = e.end && e.end !== e.date ? `${fmtDate(e.date, { day: "numeric", month: "short" })} – ${fmtDate(e.end)}` : fmtDate(e.date);
          return `
          <li class="event">
            <div class="date-badge"><span class="d">${d.getDate()}</span><span class="m">${d.toLocaleDateString("en-GB", { month: "short" })}</span></div>
            <div><h3>${esc(e.name)}</h3><p>${esc(e.place)} · ${range}</p></div>
            <a href="${esc(safeUrl(e.link))}" target="_blank" rel="noopener">Details →</a>
          </li>`;
        })
        .join("")
    : `<li class="event"><p>No upcoming events listed. Add some in content.js.</p></li>`;

  // ---------------- Reads ----------------
  $("reads-list").innerHTML = C.reads
    .map(
      (r) => `
      <article class="card">
        <div class="meta"><span class="tag">${esc(r.source)}</span></div>
        <h3>${esc(r.title)}</h3>
        <p>${esc(r.why)}</p>
        <a class="more" href="${esc(safeUrl(r.link))}" target="_blank" rel="noopener">Open →</a>
      </article>`
    )
    .join("");

  $("updated").textContent = fmtDate(C.lastUpdated);

  // ---------------- Daily quiz: 3 questions chosen by today's date ----------------
  const PER_DAY = 3;
  function seededShuffle(arr, seed) {
    const a = arr.slice();
    let s = seed;
    const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const todays = seededShuffle(C.quiz, Number(today.replace(/-/g, ""))).slice(0, PER_DAY);
  $("quiz-date").textContent = fmtDate(today, { weekday: "long", day: "numeric", month: "long" });

  let idx = 0;
  let score = 0;
  let savedToday = null; // the score you saved today, if any (checked with the database)
  const box = $("quiz-box");

  function renderQuestion() {
    const item = todays[idx];
    box.innerHTML = `
      <div class="progress">Question ${idx + 1} of ${todays.length}</div>
      <p class="question">${esc(item.q)}</p>
      <div class="options">
        ${item.options.map((o, i) => `<button class="option" data-i="${i}">${esc(o)}</button>`).join("")}
      </div>
      <div id="after"></div>`;
    box.querySelectorAll(".option").forEach((btn) => btn.addEventListener("click", () => answer(Number(btn.dataset.i))));
  }

  function answer(choice) {
    const item = todays[idx];
    box.querySelectorAll(".option").forEach((b, i) => {
      b.disabled = true;
      if (i === item.answer) b.classList.add("correct");
      else if (i === choice) b.classList.add("wrong");
    });
    if (choice === item.answer) score++;
    const last = idx === todays.length - 1;
    $("after").innerHTML = `
      <p class="explain"><strong>${choice === item.answer ? "Correct." : "Not quite."}</strong> ${esc(item.why)}</p>
      <button class="btn" id="next">${last ? "See score" : "Next question"}</button>`;
    $("next").addEventListener("click", () => {
      if (last) renderScore();
      else { idx++; renderQuestion(); }
    });
  }

  function saveAreaHtml() {
    if (!window.hub || !window.hub.profile) return `<p class="explain">Sign in to save your score.</p>`;
    if (savedToday !== null)
      return `<p class="explain">✔ Your score for today (${savedToday} / ${PER_DAY}) is on the leaderboard. Only your first attempt each day counts.</p>`;
    return `
      <button class="btn" id="save-btn">Save my score to today's leaderboard</button>
      <p class="privacy">Saved as <strong>${esc(window.hub.profile.display_name)}</strong>. You can change your name under Account.</p>
      <p class="form-msg" id="form-msg"></p>`;
  }

  function renderScore() {
    box.innerHTML = `
      <p class="progress">Today's score</p>
      <p class="score">${score} / ${todays.length}</p>
      <div id="save-area">${saveAreaHtml()}</div>
      <button class="btn secondary" id="again">Try again (practice)</button>`;
    $("again").addEventListener("click", () => { idx = 0; score = 0; renderQuestion(); });
    const btn = $("save-btn");
    if (btn) btn.addEventListener("click", onSave);
  }

  async function onSave(e) {
    const btn = e.target;
    btn.disabled = true;
    btn.textContent = "Saving…";
    // We send ONLY the score. The database adds who you are, your name, the date and the time.
    const { error } = await window.hub.db.from("quiz_scores").insert({ score });
    if (error) {
      console.log("Save failed:", error);
      if (error.code === "23505") { await checkSavedToday(); $("save-area").innerHTML = saveAreaHtml(); return; }
      $("form-msg").textContent = "Couldn't save just now. Please try again.";
      btn.disabled = false;
      btn.textContent = "Save my score to today's leaderboard";
      return;
    }
    savedToday = score;
    $("save-area").innerHTML = saveAreaHtml();
    loadLeaderboard();
  }

  async function checkSavedToday() {
    const { data } = await window.hub.db
      .from("quiz_scores").select("score")
      .eq("quiz_date", today).eq("user_id", window.hub.user.id).maybeSingle();
    savedToday = data ? data.score : null;
  }

  // ---------------- Leaderboard ----------------
  async function loadLeaderboard() {
    const list = $("leaderboard");
    const { data, error } = await window.hub.db
      .from("quiz_scores")
      .select("display_name, score, created_at, user_id")
      .eq("quiz_date", today)
      .order("score", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(10);
    if (error) {
      console.log("Leaderboard failed:", error);
      setStatus("board-status", "Unavailable", true);
      list.innerHTML = `<li class="note">Couldn't load the leaderboard.</li>`;
      return;
    }
    setStatus("board-status", "Live");
    list.innerHTML = data.length
      ? data
          .map((r) => `<li class="${r.user_id === window.hub.user.id ? "me" : ""}"><span class="who">${esc(r.display_name)}</span><span class="pts">${Number(r.score)} / ${PER_DAY}</span></li>`)
          .join("")
      : `<li class="note">No scores yet today. Be the first!</li>`;
  }

  // ---------------- Community buzz (public API, from step 2) ----------------
  async function loadBuzz() {
    const list = $("buzz-list");
    const weekAgo = Math.floor(Date.now() / 1000) - 7 * 86400;
    const url =
      "https://hn.algolia.com/api/v1/search?" +
      new URLSearchParams({ query: "AI", tags: "story", numericFilters: `created_at_i>${weekAgo},points>50`, hitsPerPage: "20" });
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const hits = (data.hits || []).filter((h) => h.title).sort((a, b) => (b.num_comments || 0) - (a.num_comments || 0)).slice(0, 6);
      if (!hits.length) throw new Error("No results");
      setStatus("buzz-status", "Live");
      list.innerHTML = hits
        .map((h) => {
          const discuss = `https://news.ycombinator.com/item?id=${encodeURIComponent(h.objectID)}`;
          return `
          <li>
            <a href="${esc(safeUrl(h.url || discuss))}" target="_blank" rel="noopener">${esc(h.title)}</a>
            <div class="meta">
              <span>${Number(h.points) || 0} points</span>·
              <a href="${esc(discuss)}" target="_blank" rel="noopener" style="font-weight:400;color:inherit">${Number(h.num_comments) || 0} comments</a>
            </div>
          </li>`;
        })
        .join("");
    } catch (err) {
      setStatus("buzz-status", "Unavailable", true);
      list.innerHTML = `<li class="note">Couldn't reach the Hacker News API right now. Try refreshing later.</li>`;
    }
  }

  // ---------------- Start ----------------
  renderQuestion();

  document.addEventListener("hub:ready", async () => {
    loadBuzz();
    loadPicks();
    await checkSavedToday();
    loadLeaderboard();
  });
})();
