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
})();
