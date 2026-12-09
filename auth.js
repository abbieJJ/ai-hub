// ============================================================
// auth.js: sign-in, MFA and the account panel (step 4)
//
// Flow: password -> (first time) set up authenticator -> 6-digit code -> in.
// When you're "in", this fires a "hub:ready" event that app.js and admin.js
// listen for.
//
// IMPORTANT: hiding the page until you sign in is just tidiness.
// The page's files are public on GitHub Pages anyway. What's actually
// protected is the DATA, by the database rules in database-step4.sql.
// ============================================================

(function () {
  const $ = (id) => document.getElementById(id);
  const CFG = window.HUB_CONFIG || {};
  const hub = (window.hub = { db: null, user: null, profile: null });
  const SCREENS = ["auth-loading", "auth-config", "login-form", "enrol-form", "verify-form"];

  function show(id) {
    document.body.classList.add("locked");
    $("auth").hidden = false;
    SCREENS.forEach((s) => ($(s).hidden = s !== id));
    const first = $(id).querySelector("input");
    if (first) setTimeout(() => first.focus(), 50);
  }
  const say = (id, text) => ($(id).textContent = text || "");

  function busy(form, on) {
    const btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = "Please wait…"; }
    else if (btn.dataset.label) btn.textContent = btn.dataset.label;
    btn.disabled = on;
  }

  const configured =
    !!window.supabase && /^https:\/\//.test(CFG.supabaseUrl || "") &&
    !!CFG.supabaseKey && !/PASTE/.test(CFG.supabaseKey);
  if (!configured) { show("auth-config"); return; }

  const db = (hub.db = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey));

  // ---- Work out which screen to show ----
  // AAL = "Authenticator Assurance Level".
  // aal1 = password only. aal2 = password + authenticator code.
  async function route() {
    show("auth-loading");
    const { data: { session } } = await db.auth.getSession();
    if (!session) return show("login-form");
    const { data: aal, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) return show("login-form");
    if (aal.currentLevel === "aal2") return enter(session.user);
    if (aal.nextLevel === "aal2") return show("verify-form"); // has an authenticator: ask for code
    return startEnrol();                                      // no authenticator yet: set one up
  }

  // ---- 1. Password ----
  $("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    say("login-msg");
    busy(e.target, true);
    const { error } = await db.auth.signInWithPassword({
      email: $("login-email").value.trim(),
      password: $("login-password").value,
    });
    busy(e.target, false);
    $("login-password").value = "";
    // Deliberately vague: don't tell an attacker whether the email exists.
    if (error) return say("login-msg", "Email or password not recognised.");
    route();
  });

  // ---- 2a. First time: set up the authenticator app (TOTP) ----
  let enrolFactorId = null;
  async function startEnrol() {
    show("enrol-form");
    say("enrol-msg");
    $("enrol-qr").textContent = "Loading…";
    // Tidy away any half-finished setup from an earlier attempt
    const { data: factors } = await db.auth.mfa.listFactors();
    for (const f of (factors && factors.all) || []) {
      if (f.status !== "verified") await db.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await db.auth.mfa.enroll({
      factorType: "totp",
      issuer: "AI Hub", // the name shown in the authenticator app
      friendlyName: "AI Hub " + new Date().toISOString().slice(0, 16),
    });
    if (error) { $("enrol-qr").textContent = ""; return say("enrol-msg", "Couldn't start setup: " + error.message); }
    enrolFactorId = data.id;
    const img = document.createElement("img");
    img.alt = "QR code to scan with your authenticator app";
    img.src = data.totp.qr_code;
    $("enrol-qr").replaceChildren(img);
    $("enrol-secret").textContent = data.totp.secret;
  }

  $("enrol-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    say("enrol-msg");
    busy(e.target, true);
    const { error } = await db.auth.mfa.challengeAndVerify({
      factorId: enrolFactorId,
      code: $("enrol-code").value.replace(/\s/g, ""),
    });
    busy(e.target, false);
    $("enrol-code").value = "";
    if (error) return say("enrol-msg", "That code didn't work. Use the newest code, and check your phone's clock is set automatically.");
    route();
  });

  // ---- 2b. Every sign-in after that: type the code ----
  $("verify-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    say("verify-msg");
    busy(e.target, true);
    const { data: factors } = await db.auth.mfa.listFactors();
    const factor = factors && factors.totp && factors.totp[0];
    if (!factor) { busy(e.target, false); return startEnrol(); }
    const { error } = await db.auth.mfa.challengeAndVerify({
      factorId: factor.id,
      code: $("verify-code").value.replace(/\s/g, ""),
    });
    busy(e.target, false);
    $("verify-code").value = "";
    if (error) return say("verify-msg", "That code didn't work. Try the newest one.");
    route();
  });

  // ---- 3. In: load my profile (name and role) and open the hub ----
  let entered = false;
  async function enter(user) {
    if (entered) return;
    const { data: profile, error } = await db
      .from("profiles").select("display_name, role").eq("id", user.id).single();
    if (error || !profile) {
      await db.auth.signOut();
      show("login-form");
      return say("login-msg", "Signed in, but no profile was found. Ask an admin.");
    }
    entered = true;
    hub.user = user;
    hub.profile = profile;
    $("auth").hidden = true;
    document.body.classList.remove("locked");
    renderAccount();
    // New accounts start as "Member 1234". Ask them to choose a name.
    if (/^Member \d{4}$/.test(profile.display_name)) {
      $("account-panel").hidden = false;
      say("name-msg", "Welcome! Choose the name colleagues will see on the leaderboard (not your email).");
      setTimeout(() => $("name-input").select(), 50);
    }
    document.dispatchEvent(new CustomEvent("hub:ready"));
  }

  // ---- Account panel ----
  function renderAccount() {
    $("account").hidden = false;
    $("account-name").textContent = hub.profile.display_name;
    $("account-role").textContent = hub.profile.role;
    $("name-input").value = hub.profile.display_name;
  }
  $("account-toggle").addEventListener("click", () => ($("account-panel").hidden = !$("account-panel").hidden));

  $("name-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("name-input").value.trim();
    if (!/^[A-Za-z0-9 .'-]{2,20}$/.test(name)) return say("name-msg", "2–20 characters: letters, numbers, spaces and . ' - only.");
    busy(e.target, true);
    const { error } = await db.from("profiles").update({ display_name: name }).eq("id", hub.user.id);
    busy(e.target, false);
    if (error) return say("name-msg", "Couldn't save that name.");
    hub.profile.display_name = name;
    renderAccount();
    say("name-msg", "Saved. Scores from now on will use this name.");
  });

  $("password-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw = $("new-password").value;
    if (pw.length < 12) return say("password-msg", "Use at least 12 characters.");
    busy(e.target, true);
    const { error } = await db.auth.updateUser({ password: pw });
    busy(e.target, false);
    $("new-password").value = "";
    say("password-msg", error ? "Couldn't change it: " + error.message : "Password changed.");
  });

  // Signing out clears the login token from this browser. Important on shared computers.
  document.querySelectorAll(".signout").forEach((b) =>
    b.addEventListener("click", async () => {
      await db.auth.signOut();
      location.reload();
    })
  );

  // If anything goes wrong checking a sign-in (e.g. the account was deleted),
  // clear the old login and show the sign-in screen instead of hanging.
  // "Fail safe": when unsure, fall back to the locked state.
  route().catch(async (err) => {
    console.log("Sign-in check failed:", err);
    try { await db.auth.signOut({ scope: "local" }); } catch (e) {}
    show("login-form");
  });
})();
