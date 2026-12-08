// Renders the AI Hub from window.HUB_CONTENT (see content.js).

(function () {
  const C = window.HUB_CONTENT;
  const $ = (id) => document.getElementById(id);

  // Escape text before inserting into HTML. This is a basic security habit:
  // it stops content (later: data from external APIs) injecting scripts.
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  const fmtDate = (iso, opts = { day: "numeric", month: "short", year: "numeric" }) =>
    new Date(iso + "T12:00:00").toLocaleDateString("en-GB", opts);

  // ---- Trends ----
  $("trends-list").innerHTML = C.trends
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(
      (t) => `
      <article class="card">
        <div class="meta"><span class="tag">${esc(t.tag)}</span><span>${fmtDate(t.date)}</span></div>
        <h3>${esc(t.title)}</h3>
        <p>${esc(t.summary)}</p>
        <a class="more" href="${esc(t.link)}" target="_blank" rel="noopener">Read source →</a>
      </article>`
    )
    .join("");

  // ---- Best practices ----
  $("practices-list").innerHTML = C.bestPractices
    .map((p) => `<div class="card practice"><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></div>`)
    .join("");

  // ---- Events (hide ones that have passed) ----
  const today = new Date().toISOString().slice(0, 10);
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
            <a href="${esc(e.link)}" target="_blank" rel="noopener">Details →</a>
          </li>`;
        })
        .join("")
    : `<li class="event"><p>No upcoming events listed. Add some in content.js.</p></li>`;

  // ---- Reads ----
  $("reads-list").innerHTML = C.reads
    .map(
      (r) => `
      <article class="card">
        <div class="meta"><span class="tag">${esc(r.source)}</span></div>
        <h3>${esc(r.title)}</h3>
        <p>${esc(r.why)}</p>
        <a class="more" href="${esc(r.link)}" target="_blank" rel="noopener">Open →</a>
      </article>`
    )
    .join("");

  $("updated").textContent = fmtDate(C.lastUpdated);

  // ---- Daily quiz: 3 questions chosen by today's date ----
  // Everyone gets the same questions on the same day, and they change at midnight.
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
  const seed = Number(today.replace(/-/g, ""));
  const todays = seededShuffle(C.quiz, seed).slice(0, PER_DAY);
  $("quiz-date").textContent = fmtDate(today, { weekday: "long", day: "numeric", month: "long" });

  let idx = 0;
  let score = 0;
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
    const buttons = box.querySelectorAll(".option");
    buttons.forEach((b, i) => {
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

  function renderScore() {
    box.innerHTML = `
      <p class="progress">Today's score</p>
      <p class="score">${score} / ${todays.length}</p>
      <p class="explain">New questions tomorrow. (In step 3 we'll save scores to a database for a leaderboard.)</p>
      <button class="btn" id="again">Try again</button>`;
    $("again").addEventListener("click", () => { idx = 0; score = 0; renderQuestion(); });
  }

  renderQuestion();

  // ============================================================
  // STEP 2: APIs
  // ============================================================

  // Data from outside is UNTRUSTED. As well as escaping text (esc),
  // only allow normal web links, never "javascript:" links that could run code.
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u)) ? u : "#");

  const timeAgo = (iso) => {
    const hrs = Math.round((Date.now() - Date.parse(iso)) / 3600000);
    if (hrs < 1) return "just now";
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.round(hrs / 24);
    return `${days} day${days === 1 ? "" : "s"} ago`;
  };

  function setStatus(id, text, warn) {
    const el = $(id);
    el.textContent = text;
    el.classList.toggle("warn", !!warn);
  }

  // ---- Part B: headlines collected every morning by the GitHub Action ----
  // This is a request to OUR OWN file, data/news.json, which the robot wrote.
  async function loadHeadlines() {
    const list = $("headlines-list");
    try {
      const res = await fetch("data/news.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!data.items || data.items.length === 0) {
        setStatus("headlines-status", "Waiting for first update", true);
        list.innerHTML = `<li class="note">No headlines yet. They appear after the daily update runs on GitHub (see STEP2.md).</li>`;
        return;
      }
      setStatus("headlines-status", "Updated " + timeAgo(data.generatedAt));
      list.innerHTML = data.items
        .map(
          (i) => `
          <li>
            <a href="${esc(safeUrl(i.link))}" target="_blank" rel="noopener">${esc(i.title)}</a>
            <div class="meta"><span class="tag">${esc(i.source)}</span><span>${timeAgo(i.date)}</span></div>
          </li>`
        )
        .join("");
    } catch (err) {
      // Most common cause: opening index.html straight from your computer.
      // Browsers block pages opened as files from reading other files.
      setStatus("headlines-status", "Unavailable", true);
      list.innerHTML = `<li class="note">Headlines only load when the site is online (not when opened as a file on your computer).</li>`;
      console.log("Headlines failed:", err);
    }
  }

  // ---- Part A: live call to a public API, straight from the browser ----
  // Hacker News search API (by Algolia). Free, no key needed, and it
  // allows browsers on other sites to call it (it sends a CORS header).
  async function loadBuzz() {
    const list = $("buzz-list");
    const weekAgo = Math.floor(Date.now() / 1000) - 7 * 86400;
    const url =
      "https://hn.algolia.com/api/v1/search?" +
      new URLSearchParams({
        query: "AI",
        tags: "story",
        numericFilters: `created_at_i>${weekAgo},points>50`,
        hitsPerPage: "20",
      });
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status); // e.g. 429 = too many requests (rate limit)
      const data = await res.json();
      const hits = (data.hits || [])
        .filter((h) => h.title)
        .sort((a, b) => (b.num_comments || 0) - (a.num_comments || 0))
        .slice(0, 6);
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
      console.log("Buzz failed:", err);
    }
  }

  loadHeadlines();
  loadBuzz();
})();
