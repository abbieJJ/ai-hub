// ============================================================
// admin.js: the Admin section (editors and admins only)
//
// Hiding this section from viewers is just tidiness. If a viewer
// un-hid it in their browser, the DATABASE would still refuse
// their changes (see the policies in database-step4.sql).
// ============================================================

(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const say = (id, t) => ($(id).textContent = t || "");

  document.addEventListener("hub:ready", () => {
    const { db, profile, user } = window.hub;
    if (!["editor", "admin"].includes(profile.role)) return;

    $("admin").hidden = false;
    $("nav-admin").hidden = false;
    loadPickList();
    if (profile.role === "admin") {
      $("users-card").hidden = false;
      loadUsers();
    }

    // ---------- Picks ----------
    $("pick-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      say("pick-msg");
      const pick = {
        title: $("pick-title").value.trim(),
        summary: $("pick-summary").value.trim(),
        tag: $("pick-tag").value.trim(),
        link: $("pick-link").value.trim(),
      };
      if (!/^https:\/\/[^\s"<>]+$/.test(pick.link)) return say("pick-msg", "The link must start with https://");
      if (pick.title.length < 5) return say("pick-msg", "Give it a slightly longer title.");
      if (pick.summary.length < 10) return say("pick-msg", "Add a sentence on why it matters.");
      const { error } = await db.from("picks").insert(pick);
      if (error) {
        console.log("Add pick failed:", error);
        return say("pick-msg", error.code === "42501" ? "You don't have permission to add picks." : "Couldn't add that pick. Check each field.");
      }
      e.target.reset();
      say("pick-msg", "Added.");
      loadPickList();
      document.dispatchEvent(new CustomEvent("hub:picks-changed"));
    });

    async function loadPickList() {
      const { data, error } = await db
        .from("picks").select("id, title, tag, created_at")
        .order("created_at", { ascending: false });
      const list = $("pick-list");
      if (error) return (list.innerHTML = `<li class="muted">Couldn't load picks.</li>`);
      if (!data.length) return (list.innerHTML = `<li class="muted">None yet. Picks in content.js still show on the page.</li>`);
      list.innerHTML = data
        .map((p) => `<li><span><strong>${esc(p.title)}</strong> <span class="tag">${esc(p.tag)}</span></span>
          <button class="link danger" data-id="${Number(p.id)}">Remove</button></li>`)
        .join("");
      // Two clicks to delete: "Remove" then "Confirm"
      list.querySelectorAll("button[data-id]").forEach((b) =>
        b.addEventListener("click", async () => {
          if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "Confirm remove"; return; }
          b.disabled = true;
          const { error } = await db.from("picks").delete().eq("id", Number(b.dataset.id));
          if (error) { b.textContent = "Not allowed"; return; }
          loadPickList();
          document.dispatchEvent(new CustomEvent("hub:picks-changed"));
        })
      );
    }

    // ---------- People and roles (admins) ----------
    async function loadUsers() {
      const { data, error } = await db.from("profiles").select("id, display_name, role").order("display_name");
      const list = $("user-list");
      if (error) return (list.innerHTML = `<li class="muted">Couldn't load people.</li>`);
      list.innerHTML = data
        .map((p) => {
          const me = p.id === user.id;
          const opts = ["viewer", "editor", "admin"]
            .map((r) => `<option value="${r}" ${r === p.role ? "selected" : ""}>${r}</option>`).join("");
          return `<li><span><strong>${esc(p.display_name)}</strong>${me ? ' <span class="small muted">(you)</span>' : ""}</span>
            <span class="role-ctl"><select data-id="${esc(p.id)}" data-was="${esc(p.role)}" ${me ? "disabled title=\"You can't change your own role\"" : ""}>${opts}</select>
            <span class="small" data-msg="${esc(p.id)}"></span></span></li>`;
        })
        .join("");
      list.querySelectorAll("select[data-id]").forEach((sel) =>
        sel.addEventListener("change", async () => {
          const msg = list.querySelector(`[data-msg="${sel.dataset.id}"]`);
          msg.textContent = "Saving…";
          const { error } = await db.from("profiles").update({ role: sel.value }).eq("id", sel.dataset.id);
          if (error) { sel.value = sel.dataset.was; msg.textContent = "Not allowed"; return; }
          sel.dataset.was = sel.value;
          msg.textContent = "Saved ✔";
        })
      );
    }
  });
})();
