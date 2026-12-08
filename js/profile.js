/* milo.exe — Module 4: User Account & Profile System (sape punya)
 *
 * FRONTEND-ONLY DEMO: there is no authentication backend in this project yet.
 * Registration / verification / login / password reset are clearly labelled
 * demo flows simulated in localStorage with sample accounts.
 *
 * SECURITY RULES HONOURED:
 * - Passwords and verification/reset tokens are NEVER stored (localStorage or
 *   elsewhere). Registration records only the email + a "verified" flag that
 *   the simulated email step flips.
 * - A matching email domain alone does NOT verify ownership: a simulated
 *   verification email must be "opened" (button press) before verified=true.
 * - All account data lives under one key; private fields are only rendered on
 *   the owner's own screen. The public profile view renders a filtered subset.
 *
 * Storage keys:
 *   sape_punya_accounts  — [{ email, name, faculty, location, verified, badges }]
 *   sape_punya_session   — { email } of the signed-in demo user
 *   sape_punya_profile   — editable profile fields (name, faculty, location…)
 *   sape_punya_activity  — demo lost/lend/borrow records for My Activity
 *   sape_punya_reviews   — reviews keyed by transaction (one per reviewer)
 *   sape_punya_notifications — [{ id, type, text, date, read, link }]
 *   sape_punya_blocked   — [email] of blocked users
 *   sape_punya_reported  — reports log (demo)
 *
 * Points remain in Module 3's "milo_rewards_v2" ledger — single source of truth.
 */

/* ---------- Account store (demo auth) ---------- */

const Account = {
  KEY: "sape_punya_accounts",
  SESSION: "sape_punya_session",

  // Configured university email domains (sample data — replace with backend config).
  DOMAINS: ["student.uum.edu.my", "uum.edu.my"],

  // Sample pre-seeded accounts for trying login/public views.
  SAMPLES: [
    { email: "aisyah@student.uum.edu.my", name: "Nur Aisyah", verified: true },
    { email: "weijian@student.uum.edu.my", name: "Lim Wei Jian", verified: true },
    { email: "danish@student.uum.edu.my", name: "Danish Hakim", verified: true },
    { email: "meiling@student.uum.edu.my", name: "Choo Mei Ling", verified: true },
    { email: "arvind@student.uum.edu.my", name: "Arvind Sivakumar", verified: true },
    { email: "siti@student.uum.edu.my", name: "Siti Nurhaliza", verified: true },
  ],

  load() {
    let list = [];
    let hadStored = true;
    try {
      const raw = localStorage.getItem(this.KEY);
      list = raw ? JSON.parse(raw) : [];
      hadStored = !!raw;
    } catch (e) { /* corrupted — reseed */ }
    if (!Array.isArray(list)) list = [];
    // Additive sample seeding: make sure every sample account exists (fixes
    // storage written by older demo versions that lacked the samples).
    let changed = !hadStored;
    for (const s of this.SAMPLES) {
      if (!list.some((a) => a.email.toLowerCase() === s.email.toLowerCase())) {
        list.push({ email: s.email, name: s.name, verified: s.verified, faculty: "", location: "", badges: [] });
        changed = true;
      }
    }
    if (changed) this.save(list);
    return list;
  },

  save(list) { localStorage.setItem(this.KEY, JSON.stringify(list)); },

  find(email) {
    return this.load().find((a) => a.email.toLowerCase() === email.toLowerCase());
  },

  domainOk(email) {
    const e = email.toLowerCase().trim();
    return this.DOMAINS.some((d) => e.endsWith("@" + d));
  },

  // DEMO registration: stores email + profile only. No password is collected
  // or stored; "verification" is a simulated email opened via a link/button.
  register(email, name) {
    if (!this.domainOk(email)) return { ok: false, error: "Please use your university email (" + this.DOMAINS.join(", ") + ")." };
    if (this.find(email)) return { ok: false, error: "An account with this email already exists." };
    const list = this.load();
    list.push({ email, name, verified: false, faculty: "", location: "", badges: [] });
    this.save(list);
    return { ok: true, verificationNeeded: true };
  },

  // DEMO verification: flips verified=true. A real backend would check a
  // single-use token sent to the mailbox — never store that token here.
  verify(email) {
    const list = this.load();
    const acc = list.find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (!acc) return false;
    acc.verified = true;
    this.save(list);
    return true;
  },

  // DEMO login: for demo purposes a password is not required; a production
  // build must authenticate against a backend (bcrypt/argon2 server-side).
  login(email) {
    const acc = this.find(email);
    if (!acc) return { ok: false, error: "No account found for this email." };
    if (!acc.verified) return { ok: false, error: "Please verify your email first (use Create account, then open the verification email)." };
    localStorage.setItem(this.SESSION, JSON.stringify({ email: acc.email }));
    return { ok: true };
  },

  logout() { localStorage.removeItem(this.SESSION); },

  current() {
    try {
      const raw = localStorage.getItem(this.SESSION);
      if (!raw) return null;
      const { email } = JSON.parse(raw);
      return this.find(email) || null;
    } catch (e) { return null; }
  },

  // DEMO forgot password: simulated email; no token stored or required.
  requestReset(email) {
    return !!this.find(email);
  },
};

/* ---------- Profile fields / activity / reviews / notifications ---------- */

const ProfileStore = {
  PROFILE: "sape_punya_profile",
  ACTIVITY: "sape_punya_activity",
  REVIEWS: "sape_punya_reviews",
  NOTIFS: "sape_punya_notifications",
  BLOCKED: "sape_punya_blocked",
  REPORTED: "sape_punya_reported",

  getProfile(email) {
    const raw = localStorage.getItem(this.PROFILE);
    const all = raw ? JSON.parse(raw) : {};
    // lower-cased key (consistent with the notification store) with a
    // mixed-case legacy fallback so existing profiles keep working
    return all[String(email || "").toLowerCase()] || all[email] || {};
  },

  setProfile(email, patch) {
    const raw = localStorage.getItem(this.PROFILE);
    const all = raw ? JSON.parse(raw) : {};
    const key = String(email || "").toLowerCase();
    all[key] = Object.assign({}, all[email] || all[key] || {}, patch);
    if (all[email] && email !== key) delete all[email]; // fold legacy key
    localStorage.setItem(this.PROFILE, JSON.stringify(all));
  },

  // Emails that keep the seeded demo notifications/activity. Any other
  // account (newly registered) starts EMPTY — no leaked demo records.
  ROSTER_EMAILS: ["aisyah@student.uum.edu.my", "weijian@student.uum.edu.my"],

  isRoster(email) {
    return this.ROSTER_EMAILS.includes(String(email || "").toLowerCase());
  },

  // DEMO activity data — replace with real Module 1/2 queries when connected.
  // Statuses and item names are stored as { msgKey } and translated at render
  // time (_v3 forces a reseed of data saved before names were structured).
  // Seeding is roster-only: newly registered accounts get empty sections.
  activity(email) {
    const raw = localStorage.getItem(this.ACTIVITY);
    const all = raw ? JSON.parse(raw) : {};
    if (all[email] && all[email]._v3) return all[email].data;
    if (!this.isRoster(email)) {
      const empty = {
        lostItems: [], aiMatches: [], lending: [], borrowing: [],
        pendingRequests: [], deadlines: [],
      };
      all[email] = { _v3: true, data: empty };
      localStorage.setItem(this.ACTIVITY, JSON.stringify(all));
      return empty;
    }
    // Dates are computed relative to "today" (Malaysia time) so the demo
    // scenario never shows overdue-by-weeks stale rows: the borrowed HDMI is
    // due in 3 days, the lent calculator 2 days ago was already returned into
    // a "due" state that stays sensible, and the deadline row stays in the
    // future. (Previously fixed 2026 dates that aged into the past.)
    const dAgo = (n) => {
      const d = new Date(Date.now() - n * 86400e3 + 8 * 3600e3);
      return d.toISOString().slice(0, 10);
    };
    const dAhead = (n) => {
      const d = new Date(Date.now() + n * 86400e3 + 8 * 3600e3);
      return d.toISOString().slice(0, 10);
    };
    const fmtDue = (n) => new Date(Date.now() + n * 86400e3)
      .toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kuala_Lumpur" });
    const demo = {
      lostItems: [
        { id: "li-1", nameKey: "item_student_card", statusKey: "st_returned", date: dAgo(12), link: "lost-found.html" },
        { id: "li-2", nameKey: "item_black_umbrella", statusKey: "st_searching", date: dAgo(4), link: "lost-found.html" },
      ],
      aiMatches: [
        { id: "am-1", nameKey: "item_black_umbrella", score: "87%", reasonKey: "st_match_reason", params: { place: "Library" }, link: "lost-found.html" },
      ],
      lending: [
        { id: "ln-1", nameKey: "item_calculator", statusKey: "st_lent_due", params: { due: fmtDue(2) }, date: dAgo(3), link: "quick-borrow.html" },
      ],
      borrowing: [
        { id: "bo-1", nameKey: "item_hdmi", statusKey: "st_borrowing_due", params: { due: fmtDue(3) }, date: dAgo(1), link: "quick-borrow.html" },
      ],
      pendingRequests: [
        { id: "pr-1", nameKey: "item_racket", statusKey: "st_waiting_reply", date: dAgo(1), link: "quick-borrow.html" },
      ],
      deadlines: [
        { id: "dl-1", nameKey: "item_hdmi_return", due: dAhead(3), link: "quick-borrow.html" },
      ],
    };
    all[email] = { _v3: true, data: demo };
    localStorage.setItem(this.ACTIVITY, JSON.stringify(all));
    return demo;
  },

  // Reputation: derived from the demo activity records. Confirmed records only.
  reputation(email) {
    const a = this.activity(email);
    // statuses are structured { statusKey } now; count by key, with a legacy
    // plain-text fallback
    const st = (x) => x.statusKey || x.status || "";
    const returns = a.lostItems.filter((x) => st(x) === "st_returned" || st(x) === "Returned").length;
    const lends = a.lending.filter((x) => st(x).startsWith("st_lent") || st(x).startsWith("Lent out")).length;
    const overdue = a.borrowing.filter((x) => st(x).includes("st_overdue") || st(x).includes("Overdue")).length;
    const reviews = this.reviewsFor(email);
    const avg = reviews.length
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null;
    return {
      returns, lends, overdue,
      onTimeRate: lends + overdue > 0 ? Math.round(((lends - overdue) / (lends + overdue)) * 100) : null,
      reviews, avg,
      enoughHistory: returns > 0 || lends > 0 || reviews.length > 0,
    };
  },

  reviewsKey() { return this.REVIEWS; },

  reviewsFor(email) {
    const raw = localStorage.getItem(this.REVIEWS);
    const all = raw ? JSON.parse(raw) : {};
    return all[email] || [];
  },

  // One review per eligible completed transaction per reviewer.
  addReview(aboutEmail, txId, reviewer, rating, text) {
    const raw = localStorage.getItem(this.REVIEWS);
    const all = raw ? JSON.parse(raw) : {};
    const list = all[aboutEmail] || [];
    if (list.some((r) => r.txId === txId && r.reviewer === reviewer)) return false;
    list.push({ txId, reviewer, rating, text, date: new Date().toISOString() });
    all[aboutEmail] = list;
    localStorage.setItem(this.REVIEWS, JSON.stringify(all));
    return true;
  },

  /* ---------- Notifications (per-account inbox) ----------
   * Storage: "sape_punya_notifications" = { [ownerKey]: { _v, list } } where
   * ownerKey is the LOWER-CASED account email. Every write/read below goes
   * through nKey(email) so "A@x" and "a@x" always resolve to the SAME inbox —
   * mixed-case keys were the leak that let one user's notifications appear in
   * another user's list. A one-time migration folds legacy mixed-case keys
   * into their lower-cased inbox (nothing is discarded). */
  nKey(email) {
    return String(email || "").toLowerCase();
  },

  // Fold legacy mixed-case keys into the lower-cased inbox once per store.
  _migrateNotifs(all) {
    let changed = false;
    Object.keys(all).forEach((k) => {
      const lk = k.toLowerCase();
      if (lk === k) return;
      const src = all[k];
      const dst = all[lk];
      if (dst && Array.isArray(dst.list) && Array.isArray(src.list)) {
        // merge by id: keep entries the destination doesn't already have
        const seen = new Set(dst.list.map((n) => n.id));
        src.list.forEach((n) => { if (!seen.has(n.id)) dst.list.push(n); });
        dst.list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      } else if (!dst) {
        all[lk] = src;
      }
      delete all[k];
      changed = true;
    });
    return changed;
  },

  notifications(email) {
    const raw = localStorage.getItem(this.NOTIFS);
    const all = raw ? JSON.parse(raw) : {};
    if (typeof all !== "object" || all === null || Array.isArray(all)) {
      // corrupted/legacy plain-array store: start clean rather than crash
      all = {};
    }
    if (this._migrateNotifs(all)) {
      localStorage.setItem(this.NOTIFS, JSON.stringify(all));
    }
    const key = this.nKey(email);
    if (all[key] && all[key]._v === 2) return all[key].list;
    if (!this.isRoster(email)) {
      // New accounts start with an empty inbox — the demo seed is roster-only.
      all[key] = { _v: 2, list: [] };
      localStorage.setItem(this.NOTIFS, JSON.stringify(all));
      return [];
    }
    // DEMO seed covering all notification types from the spec — assigned to
    // the roster account that owns this inbox, never shared with others.    // Stored as structured { msgKey, params } so the text is translated at
    // render time — switching language re-renders notifications in that
    // language. _v forces a reseed for users who have the old English seeds.
    const demo = [
      { id: "n1", type: "match", msgKey: "dn_match", params: { item: "Black Umbrella", score: "87%" }, date: "2026-12-01T09:12:00", read: false, link: "lost-found.html" },
      { id: "n2", type: "claim", msgKey: "dn_claim", params: { item: "Student Card" }, date: "2026-12-01T10:02:00", read: false, link: "lost-found.html" },
      { id: "n3", type: "request", msgKey: "dn_request", params: { item: "Badminton Racket" }, date: "2026-12-01T11:30:00", read: false, link: "quick-borrow.html" },
      { id: "n4", type: "accepted", msgKey: "dn_accepted", params: { item: "HDMI Cable" }, date: "2026-11-30T16:45:00", read: true, link: "quick-borrow.html" },
      { id: "n5", type: "rejected", msgKey: "dn_rejected", params: { item: "Umbrella" }, date: "2026-11-29T08:20:00", read: true, link: "quick-borrow.html" },
      { id: "n6", type: "reminder", msgKey: "dn_reminder", params: { item: "HDMI Cable", due: "5 Dec" }, date: "2026-12-01T07:00:00", read: false, link: "quick-borrow.html" },
      { id: "n7", type: "overdue", msgKey: "dn_overdue", params: { item: "Casio Calculator", due: "3 Dec" }, date: "2026-12-02T08:00:00", read: false, link: "quick-borrow.html" },
      { id: "n8", type: "points", msgKey: "dn_points", params: { pts: 5 }, date: "2026-12-02T08:05:00", read: false, link: "rewards.html" },
      { id: "n9", type: "achievement", msgKey: "dn_achievement", params: { name: "First Time Helper" }, date: "2026-11-20T18:00:00", read: true, link: "rewards.html" },
    ];
    all[this.nKey(email)] = { _v: 2, list: demo };
    localStorage.setItem(this.NOTIFS, JSON.stringify(all));
    return demo;
  },

  saveNotifications(email, list) {
    const raw = localStorage.getItem(this.NOTIFS);
    const all = raw ? JSON.parse(raw) : {};
    if (typeof all !== "object" || all === null || Array.isArray(all)) all = {};
    this._migrateNotifs(all);
    // keep the _v wrapper so notifications() recognises the entry instead of
    // reseeding the demo data and discarding saved changes. Written under the
    // lower-cased owner key ONLY — other users' inboxes are untouched.
    all[this.nKey(email)] = { _v: 2, list };
    localStorage.setItem(this.NOTIFS, JSON.stringify(all));
    document.dispatchEvent(new CustomEvent("profile:changed"));
  },

  unreadCount(email) {
    return this.notifications(email).filter((n) => !n.read).length;
  },

  blocked(email) {
    const raw = localStorage.getItem(this.BLOCKED);
    const all = raw ? JSON.parse(raw) : {};
    return all[email] || [];
  },

  block(email, target) {
    const raw = localStorage.getItem(this.BLOCKED);
    const all = raw ? JSON.parse(raw) : {};
    const list = all[email] || [];
    if (!list.includes(target)) list.push(target);
    all[email] = list;
    localStorage.setItem(this.BLOCKED, JSON.stringify(all));
  },

  unblock(email, target) {
    const raw = localStorage.getItem(this.BLOCKED);
    const all = raw ? JSON.parse(raw) : {};
    all[email] = (all[email] || []).filter((e) => e !== target);
    localStorage.setItem(this.BLOCKED, JSON.stringify(all));
  },

  report(email, target, reason) {
    const raw = localStorage.getItem(this.REPORTED);
    const all = raw ? JSON.parse(raw) : {};
    const list = all[email] || [];
    list.push({ target, reason, date: new Date().toISOString() });
    all[email] = list;
    localStorage.setItem(this.REPORTED, JSON.stringify(all));
  },
};

/* ---------- Notifications badge in shared header ---------- */
// (integrated into main.js header via window hook; main.js renders it)

window.sapeUnreadCount = function () {
  const me = Account.current();
  return me ? ProfileStore.unreadCount(me.email) : 0;
};

/* ---------- Page rendering ---------- */

let publicViewEmail = null; // set when viewing another student's profile

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function initialsOf(name) {
  return String(name || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

function stars(rating) {
  const r = Math.round(Number(rating) || 0);
  return "★".repeat(r) + "☆".repeat(5 - r);
}

const NOTIF_ICONS = {
  match: "🤖", claim: "📬", request: "📥", accepted: "✅", rejected: "❌",
  reminder: "⏰", overdue: "🚨", points: "⭐", achievement: "🏅",
};

/* ---------- Auth flows (demo) — one card, sign-in ↔ create account ---------- */

// "Create account" switches to the registration form; one form at a time.
function renderAuth() {
  const area = document.getElementById("auth-area");
  if (!area) return;
  const me = Account.current();

  if (me) {
    area.innerHTML = `
      <p class="auth-status">Signed in as <strong>${esc(me.email)}</strong>
        ${me.verified ? '<span class="badge badge--verified">Verified ✓</span>' : '<span class="badge badge--unverified">Unverified</span>'}</p>
      <button class="btn-secondary btn-small" id="logout-btn">Log out</button>`;
    area.querySelector("#logout-btn").addEventListener("click", () => {
      Account.logout();
      showToast("Logged out.");
      renderAll();
    });
    return;
  }

  const mode = window.__authMode === "register" ? "register" : "signin";

  if (mode === "register") {
    // Carry an invite code: URL ?ref=... or sessionStorage handoff.
    const refCode = new URLSearchParams(location.search).get("ref")
      || sessionStorage.getItem("sape_ref_code") || "";
    area.innerHTML = `
      <h2 class="auth-card__title">Create your account</h2>
      <p class="auth-status">Demo authentication — no password is collected or stored.</p>
      <form class="auth-form" id="reg-form" novalidate>
        <label class="auth-label" for="reg-email">University email</label>
        <input class="auth-input" id="reg-email" type="email" autocomplete="email"
          placeholder="you@student.uum.edu.my" aria-describedby="reg-email-req">
        <p class="auth-hint" id="reg-email-req">Must end with <strong>@${Account.DOMAINS[0]}</strong> (or @${Account.DOMAINS[1]}).</p>
        <label class="auth-label" for="reg-name">Full name</label>
        <input class="auth-input" id="reg-name" autocomplete="name" placeholder="Full name">
        <label class="auth-label" for="reg-ref">Referral code <span class="privacy-tag">optional</span></label>
        <input class="auth-input" id="reg-ref" placeholder="e.g. SPX-AB12" value="${esc(refCode)}">
        <div id="reg-result" class="auth-result" role="alert"></div>
        <button class="btn-primary" id="reg-btn" type="submit">Create account</button>
      </form>
      <p class="auth-switch">Already have an account? <a href="#" id="show-signin">Sign in</a></p>`;

    area.querySelector("#show-signin").addEventListener("click", (e) => {
      e.preventDefault();
      window.__authMode = "signin";
      renderAuth();
    });
    area.querySelector("#reg-form").addEventListener("submit", (e) => {
      e.preventDefault();
      doRegister(area);
    });
    return;
  }

  area.innerHTML = `
    <h2 class="auth-card__title">Sign in</h2>
    <p class="auth-status">Demo authentication — no password is collected or stored.</p>
    <form class="auth-form" id="signin-form" novalidate>
      <label class="auth-label" for="login-email">University email</label>
      <input class="auth-input" id="login-email" type="email" autocomplete="email"
        placeholder="you@student.uum.edu.my" aria-describedby="login-email-req">
      <p class="auth-hint" id="login-email-req">Use your university email, e.g. <strong>you@${Account.DOMAINS[0]}</strong>.</p>
      <div id="login-result" class="auth-result" role="alert"></div>
      <button class="btn-primary" id="login-btn" type="submit">Sign in</button>
      <button class="btn-secondary btn-small" id="forgot-btn" type="button">Forgot password?</button>
    </form>
    <details class="demo-accounts">
      <summary>Demo accounts</summary>
      <ul class="demo-accounts__list">
        ${Account.SAMPLES.map((s) => `
          <li class="demo-accounts__row">
            <span><strong>${esc(s.email)}</strong> · ${esc(s.name)}${s.verified ? " ✓" : ""}</span>
            <button class="btn-secondary btn-small" data-use-account="${esc(s.email)}">Use</button>
          </li>`).join("")}
      </ul>
    </details>
    <p class="auth-switch">New here? <a href="#" id="show-register">Create account</a></p>`;

  area.querySelector("#show-register").addEventListener("click", (e) => {
    e.preventDefault();
    window.__authMode = "register";
    renderAuth();
  });

  area.querySelectorAll("[data-use-account]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = area.querySelector("#login-email");
      input.value = btn.dataset.useAccount;
      input.dispatchEvent(new Event("input"));
      area.querySelector("#login-btn").focus();
    });
  });

  // Inline validation: invalid university email shows a clear message.
  const emailInput = area.querySelector("#login-email");
  const out = area.querySelector("#login-result");
  emailInput.addEventListener("input", () => {
    const v = emailInput.value.trim();
    out.classList.remove("auth-result--error", "auth-result--ok");
    if (!v || Account.domainOk(v)) { out.textContent = ""; return; }
    out.classList.add("auth-result--error");
    out.textContent = "Please use a university email ending with @" + Account.DOMAINS[0] + ".";
  });

  area.querySelector("#signin-form").addEventListener("submit", (e) => {
    e.preventDefault();
    doSignin(area);
  });

  area.querySelector("#forgot-btn").addEventListener("click", () => {
    const email = area.querySelector("#login-email").value.trim();
    out.classList.remove("auth-result--error");
    out.textContent = Account.requestReset(email)
      ? "Demo: a reset link would be emailed to " + email + " (simulated — no token is stored)."
      : "No account found for this email.";
  });
}

function doSignin(area) {
  const email = area.querySelector("#login-email").value.trim();
  const out = area.querySelector("#login-result");
  out.classList.remove("auth-result--error", "auth-result--ok");
  if (!email) {
    out.classList.add("auth-result--error");
    out.textContent = "Please enter your university email.";
    return;
  }
  if (!Account.domainOk(email)) {
    out.classList.add("auth-result--error");
    out.textContent = "Please use a university email ending with @" + Account.DOMAINS[0] + ".";
    return;
  }
  const res = Account.login(email);
  if (!res.ok) {
    out.classList.add("auth-result--error");
    out.textContent = res.error;
    return;
  }
  showToast("Welcome back!");
  window.__authMode = "signin";
  // Return the visitor to the page that sent them here (e.g. My Pet).
  const back = sessionStorage.getItem("sape_auth_return");
  if (back && back !== location.pathname.split("/").pop()) {
    sessionStorage.removeItem("sape_auth_return");
    location.href = back;
    return;
  }
  if (typeof buildHeader === "function") buildHeader();
  renderAll();
}

function doRegister(area) {  const email = area.querySelector("#reg-email").value.trim();
  const name = area.querySelector("#reg-name").value.trim() || "New Student";
  const out = area.querySelector("#reg-result");
  out.classList.remove("auth-result--error");
  if (!email) { out.classList.add("auth-result--error"); out.textContent = "Please enter your university email."; return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    out.classList.add("auth-result--error");
    out.textContent = "That doesn't look like a valid email address.";
    return;
  }
  if (!Account.domainOk(email)) {
    out.classList.add("auth-result--error");
    out.textContent = "Please use your university email (@" + Account.DOMAINS.join(", @") + ").";
    return;
  }
  const res = Account.register(email, name);
  if (!res.ok) { out.classList.add("auth-result--error"); out.textContent = res.error; return; }
  // remember the referral code (manual entry or ?ref= link) until verification
  const refCode = (area.querySelector("#reg-ref")?.value || "").trim().toUpperCase();
  if (refCode) sessionStorage.setItem("sape_ref_code_" + email.toLowerCase(), refCode);
  if (refCode) sessionStorage.setItem("sape_ref_code", refCode);
  out.innerHTML = `Account created. A verification email was sent to <strong>${esc(email)}</strong> (simulated). <button class="btn-secondary btn-small" id="verify-btn">Open verification email</button>`;
  out.querySelector("#verify-btn").addEventListener("click", () => {
    Account.verify(email);
    // Referral: once the new account verifies, pay +80 to both (demo).
    const pending = sessionStorage.getItem("sape_ref_code_" + email.toLowerCase())
      || sessionStorage.getItem("sape_ref_code") || "";
    if (pending && typeof payReferralReward === "function") {
      payReferralReward(email, pending.toUpperCase());
    }
    sessionStorage.removeItem("sape_ref_code_" + email.toLowerCase());
    sessionStorage.removeItem("sape_ref_code");
    out.innerHTML = "✅ Email verified. You can <a href='#' id='goto-signin'>sign in</a> now."
      + (pending ? " <p class='auth-result--ok'>🎁 Referral bonus applied — +80 pts (demo).</p>" : "");
    out.querySelector("#goto-signin").addEventListener("click", (e) => {
      e.preventDefault();
      window.__authMode = "signin";
      renderAuth();
      const input = document.getElementById("login-email");
      if (input) input.value = email;
      showToast("Email verified ✓");
    });
  });
}

/* ---------- Owner / public profile views ---------- */

// Public profiles show ONLY this subset (privacy rules from the spec).
const PUBLIC_FIELDS = ["name", "location", "badges", "reputation"];

function publicProfileOf(email) {
  const acc = Account.find(email);
  if (!acc) return null;
  return {
    name: acc.name,
    location: acc.location || "Campus",
    badges: acc.badges || [],
    reputation: ProfileStore.reputation(email),
  };
}

function renderOverview() {
  const wrap = document.getElementById("pview-overview");
  if (!wrap) return;
  const me = publicViewEmail ? Account.find(publicViewEmail) : Account.current();
  if (!me) { wrap.innerHTML = `<p class="tx-empty">${t("pf_signin_profile")}</p>`; return; }

  const prof = ProfileStore.getProfile(me.email);
  const balance = Store.balance(Store.load());
  const rep = ProfileStore.reputation(me.email);
  const isOwner = !publicViewEmail;

  // Public view renders ONLY the privacy-allowed subset: display name, campus
  // area, badges, reputation summary. Faculty/university/points/email stay
  // owner-only (a backend must enforce the same filter in its API).
  if (!isOwner) {
    wrap.innerHTML = `
      <section class="card dashboard-header">
        <div class="profile-card__identity">
          <div class="profile-avatar profile-avatar--large"><span class="profile-avatar__inner">${esc(initialsOf(me.name))}</span></div>
          <div>
            <h2 class="profile-name">${esc(me.name)}
              ${me.verified ? `<span class="badge badge--verified">${t("ov_verified")}</span>` : ""}</h2>
            <p class="profile-meta">📍 ${esc(prof.location || t("ov_campus_notset"))}</p>
          </div>
        </div>
      </section>
      <section class="card">
        <div class="card__head"><h2 class="card__title">${t("pv_badges")}</h2></div>
        <ul class="tx-list">
          ${(me.badges || []).length ? me.badges.map((b) => `<li class="tx"><span class="tx__icon">🏅</span><div class="tx__meta"><p class="tx__desc">${esc(b)}</p></div></li>`).join("")
            : `<li class="tx-empty">${t("pv_no_badges")}</li>`}
        </ul>
      </section>
      <section class="card">
        <div class="card__head"><h2 class="card__title">${t("pv_trust")}</h2></div>
        <div class="rep-box">
          ${rep.enoughHistory ? `
            <p class="rep-row"><span>${t("pv_rep_returns")}</span><strong>${rep.returns}</strong></p>
            <p class="rep-row"><span>${t("pv_rep_lends")}</span><strong>${rep.lends}</strong></p>
            <p class="rep-row"><span>${t("pv_rep_ontime")}</span><strong>${rep.onTimeRate === null ? "—" : rep.onTimeRate + "%"}</strong></p>
            <p class="rep-row"><span>${t("pv_rep_overdue")}</span><strong>${rep.overdue}</strong></p>
            <p class="rep-row"><span>${t("pv_rep_rating")}</span><strong>${rep.avg ? stars(rep.avg) + " " + rep.avg : "—"}</strong></p>`
          : `<p class="tx-empty">${t("pv_rep_empty")}</p>`}
        </div>
      </section>
      <section class="card">
        <div class="card__head"><h2 class="card__title">${t("pv_actions")}</h2></div>
        <div class="appearance-box public-actions">
          <button class="btn-secondary btn-small" id="public-report-btn">🚩 ${t("pv_report")}</button>
          <button class="btn-danger btn-small" id="public-block-btn">⛔ ${t("pv_block")}</button>
          <span class="privacy-tag">${t("pv_limited")}</span>
        </div>
      </section>`;
    renderPublicActions(me);
    return;
  }

  // Signed-in dashboard: hero banner + summary tiles.
  const unread = ProfileStore.unreadCount(me.email);
  const activity = ProfileStore.activity(me.email);
  const activityCount =
    activity.lostItems.length + activity.lending.length + activity.borrowing.length;
  const pet = typeof PetStore !== "undefined" ? PetStore.load(me.email) : null;

  // Points progress toward the next voucher (cheapest unredeemed one).
  const nextVoucher = (typeof VOUCHERS !== "undefined" && typeof Store !== "undefined")
    ? VOUCHERS.filter((v) => malaysiaToday() <= voucherExpiryIso(v))
        .sort((a, b) => a.cost - b.cost)
        .find((v) => balance < v.cost)
    : null;
  const heroProgress = nextVoucher ? `
    <div class="profile-hero__progress">
      <div class="voucher-heading"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#e9a100" stroke-width="1.7" aria-hidden="true"><path d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C1 8 6 -3 12 8C18 -3 23 8 12 8"/></svg><div>${t("ov_next_voucher").split(":")[0].replace("Baucher","Baucer")}<strong>${esc(nextVoucher.name)}</strong></div></div>
      <div class="profile-hero__progress-label">
        <b>${balance} / ${nextVoucher.cost} ${t("pts")}</b>
        <span>${Math.max(0,nextVoucher.cost-balance)} ${t("pts")} ${getLang()==="en"?"left":"lagi"}</span>
      </div>
      <div class="profile-hero__bar">
        <div class="profile-hero__bar-fill" style="width:${Math.min(100, Math.round((balance / nextVoucher.cost) * 100))}%"></div>
      </div>
    </div>` : "";

  wrap.innerHTML = `
    <section class="profile-hero">
      <div class="profile-hero__top">
        <div class="profile-hero__identity">
            <div class="profile-avatar"${prof.avatarColor ? ` style="background:${prof.avatarColor}"` : ""}><span class="profile-avatar__inner">${prof.avatarEmoji || esc(initialsOf(me.name))}</span></div>
            <div>
            <h2 class="profile-hero__name">${esc(me.name)}
              <span class="profile-hero__badge ${me.verified ? "" : "profile-hero__badge--unverified"}">${me.verified ? t("ov_verified") : t("ov_unverified")}</span>
            </h2>
            <div class="profile-hero__chips">
              <span class="profile-hero__chip">📍 ${esc(prof.location || t("ov_campus_notset"))}</span>
              <span class="profile-hero__chip">🎓 ${esc(prof.faculty || t("ov_uum_student"))}</span>
              <span class="profile-hero__chip">★ ${balance} ${t("pts")}</span>
            </div>
        <button class="profile-hero__edit" id="edit-profile-btn">${t("ov_edit_profile")}</button>
          </div>
        </div>

      </div>
      ${heroProgress}
    </section>

    <div class="summary-grid">
      <a class="summary-tile summary-tile--points" href="rewards.html">
        <p class="summary-tile__label">${t("ov_tile_points")}</p>
        <p class="summary-tile__value summary-tile__value--gold">${balance} <span>${t("pts")}</span></p>
        <p class="summary-tile__hint">${t("ov_tile_points_hint")}</p>
      </a>
      <a class="summary-tile" href="#" data-goto-tab="activity">
        <p class="summary-tile__label">${t("ov_tile_activity")}</p>
        <p class="summary-tile__value">${activityCount}</p>
        <p class="summary-tile__hint">${activityCount ? t("ov_tile_activity_hint") : t("ov_tile_activity_empty")}</p>
      </a>
      <a class="summary-tile" href="#" data-goto-tab="reviews">
        <p class="summary-tile__label">${t("ov_tile_reviews")}</p>
        <p class="summary-tile__value">${rep.avg ? "★ " + rep.avg : "—"}</p>
        <p class="summary-tile__hint">${rep.avg ? t("ov_tile_reviews_hint").replace("{n}", rep.reviews.length) : t("ov_tile_reviews_empty")}</p>
      </a>
    </div>
  `;

  wrap.querySelectorAll("[data-goto-tab]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      showProfileTab(a.dataset.gotoTab);
    });
  });
  document.getElementById("edit-profile-btn").addEventListener("click", () => openEditModal(me, prof));
}

// Shared notification list markup (used on Overview and Notifications tabs).
// Notification text is stored as { msgKey, params } and translated at render
// time, so the list follows the UI language.
function notifText(n) {
  if (n.msgKey && typeof t === "function") {
    let s = t(n.msgKey);
    for (const [k, v] of Object.entries(n.params || {})) {
      s = s.replaceAll("{" + k + "}", String(v));
    }
    return s;
  }
  return n.text || ""; // legacy entries saved before the structured format
}

function notifListHtml(list) {
  return list.map((n) => `
    <li class="tx ${n.read ? "" : "notif--unread"}">
      <span class="tx__icon">${NOTIF_ICONS[n.type] || "•"}</span>
      <div class="tx__meta">
        <p class="tx__desc">${esc(notifText(n))}</p>
        <p class="tx__date">${new Date(n.date).toLocaleString()}</p>
      </div>
      ${n.link ? `<a class="tx__amount tx-link" href="${n.link}">${t("nt_open")}</a>` : ""}
      ${n.read ? "" : `<button class="btn-secondary btn-small" data-read="${n.id}">${t("nt_mark_read")}</button>`}
    </li>`).join("") || `<li class="tx-empty">${t("nt_empty")}</li>`;
}

function wireNotifActions(container, me) {
  const list = ProfileStore.notifications(me.email);
  container.querySelectorAll("[data-read]").forEach((b) => {
    b.addEventListener("click", () => {
      const n = list.find((x) => x.id === b.dataset.read);
      if (n) n.read = true;
      ProfileStore.saveNotifications(me.email, list);
      renderAll();
    });
  });
}

// Notifications tab: full list with unread count + mark all as read.
function renderNotifTab() {
  const wrap = document.getElementById("pview-notifications");
  if (!wrap) return;
  const me = Account.current();
  if (!me) {
    wrap.innerHTML = `<p class="tx-empty">${t("pf_signin_notifs")}</p>`;
    return;
  }
  const list = ProfileStore.notifications(me.email);
  const unread = ProfileStore.unreadCount(me.email);
  wrap.innerHTML = `
    <p class="activity-demo-note">${t("nt_demo_note")}</p>
    <section class="card">
      <div class="card__head">
        <h2 class="card__title">${t("pf_tab_notifications")} <span class="notif-count">${unread ? t("nt_unread_count").replace("{n}", unread) : t("nt_all_read")}</span></h2>
        <button class="btn-secondary btn-small" id="tab-mark-all-read">${t("nt_mark_all")}</button>
      </div>
      <ul class="tx-list" id="tab-notif-list">${notifListHtml(list)}</ul>
    </section>
    <a class="btn-primary" href="rewards.html">${t("nt_rewards_link")}</a>`;
  wireNotifActions(wrap.querySelector("#tab-notif-list"), me);
  wrap.querySelector("#tab-mark-all-read").addEventListener("click", () => {
    const list = ProfileStore.notifications(me.email);
    list.forEach((n) => (n.read = true));
    ProfileStore.saveNotifications(me.email, list);
    showToast(t("nt_marked_all"));
    renderAll();
  });
}

/* ---------- My Activity ---------- */

// Translates a structured { msgKey, params } field; falls back to plain text.
function actText(field) {
  if (field && typeof field === "object" && field.msgKey && typeof t === "function") {
    let s = t(field.msgKey);
    for (const [k, v] of Object.entries(field.params || {})) {
      s = s.replaceAll("{" + k + "}", String(v));
    }
    return s;
  }
  return typeof field === "string" ? field : "";
}

function renderActivity() {
  const wrap = document.getElementById("pview-activity");
  if (!wrap) return;
  const me = Account.current();
  if (!me) { wrap.innerHTML = `<p class="tx-empty">${t("pf_signin_activity")}</p>`; return; }
  const a = ProfileStore.activity(me.email);

  // Item display name: structured nameKey (translated) or plain-text name.
  const itemName = (x) => actText(x.nameKey ? { msgKey: x.nameKey } : (x.name || x.item || ""));

  // Per-row icon emoji from the item's semantic state.
  function actRowIcon(x) {
    const key = x.statusKey || "";
    if (key === "st_returned") return "✅";
    if (key === "st_searching") return "🔎";
    if (key === "st_lent_due" || key === "st_borrowing_due") return "📦";
    if (key === "st_waiting_reply") return "⏳";
    if (x.due) return "⏰";
    return "📄";
  }

  // Status pill colour by semantic state (green done, indigo info,
  // blue in-progress, amber waiting, grey deadline).
  function actStatusTone(x) {
    const key = x.statusKey || "";
    if (key === "st_returned") return "ok";
    if (key === "st_searching") return "info";
    if (key === "st_lent_due" || key === "st_borrowing_due") return "prog";
    if (key === "st_waiting_reply") return "wait";
    return "muted";
  }

  const section = (title, items, tone, emptyText, linkLabel) => `
    <section class="card act-card">
      <div class="card__head">
        <h2 class="card__title act-card__title">${title}</h2>
      </div>
      <ul class="act-list">
        ${items.length ? items.map((x) => `
          <li class="act-row">
            <span class="act-row__icon">${actRowIcon(x)}</span>
            <div class="act-row__main">
              <p class="act-row__name">${esc(itemName(x))}</p>
              <p class="act-row__date">${esc(x.date || x.due || "")}</p>
            </div>
            ${(x.statusKey || x.reasonKey || x.status || x.reason)
              ? `<span class="act-row__status act-row__status--${actStatusTone(x)}">${esc(actText(x.statusKey ? { msgKey: x.statusKey, params: x.params } : (x.reasonKey ? { msgKey: x.reasonKey, params: x.params } : (x.status || x.reason))))}</span>` : ""}
            ${x.link ? `<a class="act-row__link" href="${x.link}">${linkLabel || t("nt_open")} →</a>` : ""}
          </li>`).join("")
        : `<li class="act-empty">${emptyText}</li>`}
      </ul>
    </section>`;

  wrap.innerHTML = `
    <p class="activity-demo-note">${t("act_demo_note")}</p>
    <div class="checkin-grid">
      ${section(t("act_lost"), a.lostItems, null, t("act_lost_empty"))}
      ${section(t("act_ai"), a.aiMatches, null, t("act_ai_empty"))}
    </div>
    <div class="checkin-grid">
      ${section(t("act_lending"), a.lending, null, t("act_lending_empty"))}
      ${section(t("act_borrowing"), a.borrowing, null, t("act_borrowing_empty"))}
    </div>
    <div class="checkin-grid">
      ${section(t("act_pending"), a.pendingRequests, null, t("act_pending_empty"))}
      ${section(t("act_deadlines"), a.deadlines, null, t("act_deadlines_empty"), t("act_view"))}
    </div>`;
}

/* ---------- Reviews ---------- */

function renderReviews() {
  const wrap = document.getElementById("pview-reviews");
  if (!wrap) return;
  const me = publicViewEmail ? Account.find(publicViewEmail) : Account.current();
  if (!me) { wrap.innerHTML = `<p class="tx-empty">${t("pf_signin_reviews")}</p>`; return; }
  const rep = ProfileStore.reputation(me.email);
  const isOwner = !publicViewEmail;

  wrap.innerHTML = `
    ${isOwner ? `
    <div class="trust-grid">
      <div class="trust-tile trust-tile--returns">
        <div class="trust-tile__icon">🔄</div>
        <div class="trust-tile__num">${rep.returns}</div>
        <div class="trust-tile__label">${t("tr_returns")}</div>
        <div class="trust-tile__hint">${t("tr_returns_hint")}</div>
      </div>
      <div class="trust-tile trust-tile--ontime">
        <div class="trust-tile__icon">⏱️</div>
        <div class="trust-tile__num">${rep.onTimeRate === null ? "—" : rep.onTimeRate + "%"}</div>
        <div class="trust-tile__label">${t("tr_ontime")}</div>
        <div class="trust-tile__hint">${t("tr_ontime_hint")}</div>
      </div>
      <div class="trust-tile trust-tile--rating">
        <div class="trust-tile__icon">⭐</div>
        <div class="trust-tile__num">${rep.avg ? rep.avg : "—"}</div>
        <div class="trust-tile__label">${t("tr_rating")}</div>
        <div class="trust-tile__hint">${t("tr_rating_hint").replace("{n}", rep.reviews.length)}</div>
      </div>
    </div>` : ""}
    <section class="card">
      <div class="card__head"><h2 class="card__title">${t("tr_ratings_title")}</h2>
        <span class="card__hint">${rep.reviews.length ? t("tr_total").replace("{n}", rep.reviews.length) : ""}</span></div>
      <ul class="tx-list">
        ${rep.reviews.length ? rep.reviews.map((r) => `
          <li class="tx">
            <span class="tx__icon trust-review__stars">${stars(r.rating)}</span>
            <div class="tx__meta">
              <p class="tx__desc">${esc(r.text)}</p>
              <p class="tx__date">${t("tr_by").replace("{who}", esc(r.reviewer))} · ${new Date(r.date).toLocaleDateString()} · ${t("tr_tx")} ${esc(r.txId)}</p>
            </div>
          </li>`).join("")
        : `<li class="trust-empty">
             <span class="trust-empty__icon">💬</span>
             <p class="trust-empty__title">${t("tr_empty_title")}</p>
             <p class="trust-empty__text">${t("tr_empty_text")}</p>
           </li>`}
      </ul>
    </section>
    ${isOwner ? `
    <section class="card">
      <div class="card__head"><h2 class="card__title">${t("tr_leave_title")}</h2>
        <span class="card__hint">${t("tr_leave_rule")}</span></div>
      <div class="appearance-box review-form">
        <div class="review-form__row">
          <input class="auth-input" id="review-tx" placeholder="${t("tr_ph_tx")}">
          <input class="auth-input" id="review-about" placeholder="${t("tr_ph_about")}">
        </div>
        <div class="review-form__row">
          <select class="auth-input" id="review-rating">
            <option value="5">★★★★★ ${t("tr_r5")}</option>
            <option value="4">★★★★ ${t("tr_r4")}</option>
            <option value="3">★★★ ${t("tr_r3")}</option>
          </select>
          <input class="auth-input" id="review-text" placeholder="${t("tr_ph_text")}">
        </div>
        <div class="review-form__actions">
          <button class="btn-primary btn-small" id="review-submit">${t("tr_submit")}</button>
          <div id="review-result" class="auth-result"></div>
        </div>
      </div>
    </section>` : ""}`;

  if (isOwner) {
    wrap.querySelector("#review-submit").addEventListener("click", () => {
      const txId = wrap.querySelector("#review-tx").value.trim();
      const about = wrap.querySelector("#review-about").value.trim();
      const rating = Number(wrap.querySelector("#review-rating").value);
      const text = wrap.querySelector("#review-text").value.trim() || "No comment.";
      const out = wrap.querySelector("#review-result");
      if (!txId || !about) { out.textContent = t("tr_err_required"); return; }
      // Block enforcement (demo): a blocked student cannot receive new reviews
      // from you. A backend must enforce the same rule on its API.
      if (ProfileStore.blocked(me.email).includes(about.toLowerCase())) {
        out.textContent = t("tr_err_blocked");
        return;
      }
      const ok = ProfileStore.addReview(about, txId, me.name, rating, text);
      out.textContent = ok ? t("tr_ok") : t("tr_err_dup");
      if (ok) renderAll();
    });
  }
}

/* ---------- Edit profile modal ---------- */

function openEditModal(me, prof) {
  const modal = document.getElementById("edit-modal");
  document.getElementById("edit-body").innerHTML = `
    <p class="appearance-row"><span class="appearance-label">Display name</span></p>
    <input class="auth-input" id="edit-name" value="${esc(me.name)}">
    <p class="appearance-row"><span class="appearance-label">University</span></p>
    <input class="auth-input" id="edit-university" value="${esc(prof.university || "Universiti Utara Malaysia")}">
    <p class="appearance-row"><span class="appearance-label">College</span></p>
    <select class="auth-input" id="edit-faculty">
      ${["College of Arts and Sciences (CAS)", "College of Business (COB)", "College of Law, Government and International Studies (COLGIS)"].map((l) =>
        `<option ${prof.faculty === l ? "selected" : ""}>${l}</option>`).join("")}
    </select>
    <p class="appearance-row"><span class="appearance-label">Avatar emoji <span class="privacy-tag">optional</span></span></p>
    <div class="avatar-emoji-picker" id="avatar-emoji-picker">
      ${["", "🐱", "🐶", "🦊", "🐰", "🐠", "🦉", "🌟", "🚀", "🎧", "📚", "⚽"].map((e) =>
        `<button type="button" class="avatar-emoji-option ${prof.avatarEmoji === e ? "is-selected" : ""}" data-avatar-emoji="${e}"
          aria-label="${e ? "Emoji " + e : "Default initials"}">${e || initialsOf(me.name)}</button>`).join("")}
    </div>
    <p class="appearance-row"><span class="appearance-label">Avatar colour</span></p>
    <div class="avatar-color-picker" id="avatar-color-picker">
      ${["", "#2E5AA7", "#FFA62B", "#80C5FF", "#2e9e5b", "#d64545", "#7c5cbf", "#1e2b3a"].map((c) =>
        `<button type="button" class="avatar-color-option ${prof.avatarColor === c ? "is-selected" : ""}" data-avatar-color="${c}"
          aria-label="${c ? "Colour " + c : "Default colour"}" style="background:${c || "linear-gradient(135deg, var(--brand), var(--brand-deep))"}"></button>`).join("")}
    </div>
    <p class="appearance-row"><span class="appearance-label">Preferred campus location</span></p>
    <select class="auth-input" id="edit-location">
      ${["Library", "Cafeteria", "Lecture Hall", "Faculty Building", "Residential College", "Student Centre", "Sports Centre"].map((l) =>
        `<option ${prof.location === l ? "selected" : ""}>${l}</option>`).join("")}
    </select>
    <p class="appearance-note">Email, phone and dorm room are private and cannot be made public.</p>`;
    modal.hidden = false;

    // avatar pickers: single-select emoji + colour
    let pickedEmoji = prof.avatarEmoji || "";
    let pickedColor = prof.avatarColor || "";
    document.getElementById("avatar-emoji-picker").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-avatar-emoji]");
      if (!btn) return;
      pickedEmoji = btn.dataset.avatarEmoji;
      document.querySelectorAll("#avatar-emoji-picker .avatar-emoji-option").forEach((b) =>
        b.classList.toggle("is-selected", b === btn));
    });
    document.getElementById("avatar-color-picker").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-avatar-color]");
      if (!btn) return;
      pickedColor = btn.dataset.avatarColor;
      document.querySelectorAll("#avatar-color-picker .avatar-color-option").forEach((b) =>
        b.classList.toggle("is-selected", b === btn));
    });

    document.getElementById("edit-save").onclick = () => {
    const name = document.getElementById("edit-name").value.trim() || me.name;
    ProfileStore.setProfile(me.email, {
      university: document.getElementById("edit-university").value.trim(),
      faculty: document.getElementById("edit-faculty").value,
      location: document.getElementById("edit-location").value,
      avatarEmoji: pickedEmoji,
      avatarColor: pickedColor,
    });
    const list = Account.load();
    const acc = list.find((a) => a.email === me.email);
    if (acc) { acc.name = name; Account.save(list); }
    // per-account display name (was a single global key shared by all accounts)
    localStorage.setItem("sape_punya_display_name_" + me.email.toLowerCase(), name);
    modal.hidden = true;
    showToast("Profile updated ✓");
    if (typeof buildHeader === "function") buildHeader();
    renderAll();
  };
}

/* ---------- Tabs ---------- */

function initProfileTabs() {
  document.querySelectorAll("#profile-tabs .rewards-tab[data-view]").forEach((tab) => {
    tab.addEventListener("click", () => showProfileTab(tab.dataset.view));
  });
  // deep links like profile.html#notifications
  const hash = (location.hash || "").replace("#", "");
  if (hash && document.getElementById("pview-" + hash)) showProfileTab(hash);
  // ?user=email opens a limited public profile
  const params = new URLSearchParams(location.search);
  publicViewEmail = params.get("user");
  if (publicViewEmail) showProfileTab("overview");
}

function showProfileTab(name) {
  document.querySelectorAll("#profile-tabs .rewards-tab[data-view]").forEach((t) =>
    t.classList.toggle("is-active", t.dataset.view === name));
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("is-active", v.id === "pview-" + name));
  history.replaceState(null, "", "#" + name);
  renderAll();
}

function renderAll() {
  try {
    const me = Account.current();
    // Signed out: hide the personal tabs & dashboard, show the auth card.
    // My Pet stays visible so visitors can preview the feature.
    const tabsNav = document.getElementById("profile-tabs");
    tabsNav.hidden = !me;
    tabsNav.classList.toggle("is-signed-out", !me);
    document.getElementById("profile-signed-in").hidden = !me;
    document.getElementById("auth-section").hidden = !!me;
    document.getElementById("profile-subtitle").textContent = me
      ? (typeof t === "function" ? t("pf_sub_signedin") : "Your campus account, activity, reputation and notifications.")
      : (typeof t === "function" ? t("pf_sub_signedout") : "Sign in with your university email to access your campus profile.");
    if (!me) { window.__authMode = "signin"; }

    renderAuth();
    renderOverview();
    renderActivity();
    renderReviews();
    renderNotifTab();
    if (me) {
      const eb = document.getElementById("account-edit-btn");
      const lb = document.getElementById("account-logout-btn");
      if (eb) eb.onclick = () => openEditModal(me, ProfileStore.getProfile(me.email));
      if (lb) lb.onclick = () => { Account.logout(); showToast("Logged out."); window.__authMode = "signin"; if (typeof buildHeader === "function") buildHeader(); renderAll(); };
    }
  } catch (ex) {
    console.error(ex);
  }
}
/* ---------- Boot ---------- */


document.addEventListener("DOMContentLoaded", () => {
  // On my-pet.html this file only provides the Account/ProfileStore stores;
  // pets.js owns that page's boot (header, theme, rendering).
  if (document.getElementById("pet-page")) return;

  initTheme();
  buildHeader();
  initProfileTabs();
  // Shared modal cancel (used by Edit Profile and pet rename)
  document.getElementById("edit-cancel")?.addEventListener("click", () => {
    document.getElementById("edit-modal").hidden = true;
  });
  renderAll();
});

// Re-render on language switch so dynamic content follows the new language
// (static markup is translated by applyLanguage's data-i18n pass).
document.addEventListener("lang:changed", () => {
  if (!document.getElementById("profile-main")) return; // my-pet.html renders via pets.js
  renderAll();
});

// Demo User Switch: immediately re-render every profile view (overview,
// notifications, activity, reviews, auth card) for the newly selected user.
document.addEventListener("session:changed", () => {
  if (document.getElementById("pet-page")) return; // my-pet.html renders via pets.js
  if (typeof initProfileTabs === "function") initProfileTabs(); // re-resolve ?user= view
  renderAll();
});
