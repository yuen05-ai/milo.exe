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
    return all[email] || {};
  },

  setProfile(email, patch) {
    const raw = localStorage.getItem(this.PROFILE);
    const all = raw ? JSON.parse(raw) : {};
    all[email] = Object.assign({}, all[email], patch);
    localStorage.setItem(this.PROFILE, JSON.stringify(all));
  },

  // DEMO activity data — replace with real Module 1/2 queries when connected.
  activity(email) {
    const raw = localStorage.getItem(this.ACTIVITY);
    const all = raw ? JSON.parse(raw) : {};
    if (all[email]) return all[email];
    const demo = {
      lostItems: [
        { id: "li-1", name: "Student Card", status: "Returned", date: "2026-11-20", link: "lost-found.html" },
        { id: "li-2", name: "Black Umbrella", status: "Searching", date: "2026-11-28", link: "lost-found.html" },
      ],
      aiMatches: [
        { id: "am-1", item: "Black Umbrella", score: "87%", reason: "Similar colour & category found at Library", link: "lost-found.html" },
      ],
      lending: [
        { id: "ln-1", name: "Casio fx-570 Calculator", status: "Lent out · due 3 Dec", date: "2026-11-30", link: "quick-borrow.html" },
      ],
      borrowing: [
        { id: "bo-1", name: "HDMI Cable", status: "Borrowing · due 5 Dec", date: "2026-12-01", link: "quick-borrow.html" },
      ],
      pendingRequests: [
        { id: "pr-1", name: "Badminton Racket", status: "Waiting for lender reply", date: "2026-12-01", link: "quick-borrow.html" },
      ],
      deadlines: [
        { id: "dl-1", name: "HDMI Cable return", due: "2026-12-05", link: "quick-borrow.html" },
      ],
    };
    all[email] = demo;
    localStorage.setItem(this.ACTIVITY, JSON.stringify(all));
    return demo;
  },

  // Reputation: derived from the demo activity records. Confirmed records only.
  reputation(email) {
    const a = this.activity(email);
    const returns = a.lostItems.filter((x) => x.status === "Returned").length;
    const lends = a.lending.filter((x) => (x.status || "").startsWith("Lent out")).length;
    const overdue = a.borrowing.filter((x) => (x.status || "").includes("Overdue")).length;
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

  notifications(email) {
    const raw = localStorage.getItem(this.NOTIFS);
    const all = raw ? JSON.parse(raw) : {};
    if (all[email]) return all[email];
    // DEMO seed covering all notification types from the spec
    const demo = [
      { id: "n1", type: "match", text: "AI found a possible match for Black Umbrella (87%)", date: "2026-12-01T09:12:00", read: false, link: "lost-found.html" },
      { id: "n2", type: "claim", text: "Someone submitted a claim for your found Student Card", date: "2026-12-01T10:02:00", read: false, link: "lost-found.html" },
      { id: "n3", type: "request", text: "New borrowing request: Badminton Racket", date: "2026-12-01T11:30:00", read: false, link: "quick-borrow.html" },
      { id: "n4", type: "accepted", text: "Your HDMI Cable request was accepted", date: "2026-11-30T16:45:00", read: true, link: "quick-borrow.html" },
      { id: "n5", type: "rejected", text: "Your Umbrella request was rejected (unavailable)", date: "2026-11-29T08:20:00", read: true, link: "quick-borrow.html" },
      { id: "n6", type: "reminder", text: "Reminder: return HDMI Cable by 5 Dec", date: "2026-12-01T07:00:00", read: false, link: "quick-borrow.html" },
      { id: "n7", type: "overdue", text: "Overdue: Casio Calculator was due 3 Dec", date: "2026-12-02T08:00:00", read: false, link: "quick-borrow.html" },
      { id: "n8", type: "points", text: "Daily check-in: +5 points", date: "2026-12-02T08:05:00", read: false, link: "rewards.html" },
      { id: "n9", type: "achievement", text: "🏆 Achievement unlocked: First Time Helper", date: "2026-11-20T18:00:00", read: true, link: "rewards.html" },
    ];
    all[email] = demo;
    localStorage.setItem(this.NOTIFS, JSON.stringify(all));
    return demo;
  },

  saveNotifications(email, list) {
    const raw = localStorage.getItem(this.NOTIFS);
    const all = raw ? JSON.parse(raw) : {};
    all[email] = list;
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
  renderAll();
}

function doRegister(area) {
  const email = area.querySelector("#reg-email").value.trim();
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
  if (!me) { wrap.innerHTML = `<p class="tx-empty">Sign in to see this profile.</p>`; return; }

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
              ${me.verified ? '<span class="badge badge--verified">Verified ✓</span>' : ""}</h2>
            <p class="profile-meta">📍 ${esc(prof.location || "Campus")}</p>
          </div>
        </div>
      </section>
      <section class="card">
        <div class="card__head"><h2 class="card__title">Achievement Badges</h2></div>
        <ul class="tx-list">
          ${(me.badges || []).length ? me.badges.map((b) => `<li class="tx"><span class="tx__icon">🏅</span><div class="tx__meta"><p class="tx__desc">${esc(b)}</p></div></li>`).join("")
            : `<li class="tx-empty">No badges yet.</li>`}
        </ul>
      </section>
      <section class="card">
        <div class="card__head"><h2 class="card__title">Trust &amp; Reputation</h2></div>
        <div class="rep-box">
          ${rep.enoughHistory ? `
            <p class="rep-row"><span>Successful lost-item returns</span><strong>${rep.returns}</strong></p>
            <p class="rep-row"><span>Completed lending transactions</span><strong>${rep.lends}</strong></p>
            <p class="rep-row"><span>On-time return rate</span><strong>${rep.onTimeRate === null ? "—" : rep.onTimeRate + "%"}</strong></p>
            <p class="rep-row"><span>Confirmed overdue / violations</span><strong>${rep.overdue}</strong></p>
            <p class="rep-row"><span>User rating</span><strong>${rep.avg ? stars(rep.avg) + " " + rep.avg : "—"}</strong></p>`
          : `<p class="tx-empty">Not enough history — no completed returns or lending yet.</p>`}
        </div>
      </section>
      <section class="card">
        <div class="card__head"><h2 class="card__title">Actions</h2></div>
        <div class="appearance-box public-actions">
          <button class="btn-secondary btn-small" id="public-report-btn">🚩 Report User</button>
          <button class="btn-danger btn-small" id="public-block-btn">⛔ Block User</button>
          <span class="privacy-tag">You are viewing a limited public profile</span>
        </div>
      </section>`;
    renderPublicActions(me);
    return;
  }

  // Signed-in dashboard: compact header + summary tiles + My Pet shortcut.
  const unread = ProfileStore.unreadCount(me.email);
  const activity = ProfileStore.activity(me.email);
  const activityCount =
    activity.lostItems.length + activity.lending.length + activity.borrowing.length;
  const pet = typeof PetStore !== "undefined" ? PetStore.load(me.email) : null;
  const petCard = pet ? `
    <a class="summary-tile summary-tile--pet" href="my-pet.html">
      <div class="summary-tile__petart">${typeof PET_ART !== "undefined" && PET_ART[pet.species] ? PET_ART[pet.species] : "🐾"}</div>
      <div>
        <p class="summary-tile__label">My Pet</p>
        <p class="summary-tile__value">${esc(pet.name)}</p>
        <p class="summary-tile__hint">${esc(petSpeciesLabel(pet.species))} · say hello! 🐾</p>
      </div>
    </a>` : `
    <a class="summary-tile summary-tile--pet summary-tile--empty" href="my-pet.html">
      <span class="summary-tile__emptyart">🐾</span>
      <div>
        <p class="summary-tile__label">My Pet</p>
        <p class="summary-tile__value">Choose your pet</p>
        <p class="summary-tile__hint">Adopt a companion and earn daily points</p>
      </div>
    </a>`;

  wrap.innerHTML = `
    <section class="card dashboard-header">
      <div class="profile-card__identity">
        <div class="profile-avatar profile-avatar--large"><span class="profile-avatar__inner">${esc(initialsOf(me.name))}</span></div>
        <div>
          <h2 class="profile-name">${esc(me.name)}
            ${me.verified ? '<span class="badge badge--verified">Verified ✓</span>' : ""}</h2>
          <p class="profile-meta">📍 ${esc(prof.location || "Campus area not set")}</p>
        </div>
      </div>
      <div class="dashboard-header__actions">
        <button class="btn-secondary btn-small" id="edit-profile-btn">Edit profile</button>
      </div>
    </section>

    <div class="summary-grid">
      <a class="summary-tile summary-tile--points" href="rewards.html">
        <p class="summary-tile__label">Rewards Points</p>
        <p class="summary-tile__value summary-tile__value--gold">${balance} <span>pts</span></p>
        <p class="summary-tile__hint">View rewards &amp; history →</p>
      </a>
      <a class="summary-tile" href="#" data-goto-tab="activity">
        <p class="summary-tile__label">My Activity</p>
        <p class="summary-tile__value">${activityCount}</p>
        <p class="summary-tile__hint">${activityCount ? "Active items & deadlines →" : "No activity yet — explore campus services →"}</p>
      </a>
      <a class="summary-tile" href="#" data-goto-tab="reviews">
        <p class="summary-tile__label">Trust &amp; Reviews</p>
        <p class="summary-tile__value">${rep.avg ? "★ " + rep.avg : "—"}</p>
        <p class="summary-tile__hint">${rep.avg ? rep.reviews.length + " review" + (rep.reviews.length > 1 ? "s" : "") + " →" : "No reviews yet →"}</p>
      </a>
      <a class="summary-tile" href="#" data-goto-tab="notifications">
        <p class="summary-tile__label">Notifications</p>
        <p class="summary-tile__value">${unread}</p>
        <p class="summary-tile__hint">${unread ? unread + " unread →" : "All read →"}</p>
      </a>
      ${petCard}
    </div>

    <section class="card">
      <div class="card__head"><h2 class="card__title">Recent notifications</h2>
        <a href="#" data-goto-tab="notifications" class="tx-link">See all</a></div>
      <ul class="tx-list tx-list--short" id="timeline"></ul>
    </section>
  `;

  // timeline: recent notifications
  const tl = document.getElementById("timeline");
  const notifs = ProfileStore.notifications(me.email).slice(0, 5);
  tl.innerHTML = notifs.map((n) => `
    <li class="tx tx--earn">
      <span class="tx__icon">${NOTIF_ICONS[n.type] || "•"}</span>
      <div class="tx__meta"><p class="tx__desc">${esc(n.text)}</p><p class="tx__date">${new Date(n.date).toLocaleString()}</p></div>
      ${n.link ? `<a class="tx__amount tx-link" href="${n.link}">Open</a>` : ""}
    </li>`).join("") || `<li class="tx-empty">No recent activity.</li>`;

  wrap.querySelectorAll("[data-goto-tab]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      showProfileTab(a.dataset.gotoTab);
    });
  });
  document.getElementById("edit-profile-btn").addEventListener("click", () => openEditModal(me, prof));
}

// Shared notification list markup (used on Overview and Notifications tabs).
function notifListHtml(list) {
  return list.map((n) => `
    <li class="tx ${n.read ? "" : "notif--unread"}">
      <span class="tx__icon">${NOTIF_ICONS[n.type] || "•"}</span>
      <div class="tx__meta">
        <p class="tx__desc">${esc(n.text)}</p>
        <p class="tx__date">${new Date(n.date).toLocaleString()}</p>
      </div>
      ${n.link ? `<a class="tx__amount tx-link" href="${n.link}">Open</a>` : ""}
      ${n.read ? "" : `<button class="btn-secondary btn-small" data-read="${n.id}">Mark read</button>`}
    </li>`).join("") || `<li class="tx-empty">No notifications.</li>`;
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
    wrap.innerHTML = `<p class="tx-empty">Sign in to see your notifications.</p>`;
    return;
  }
  const list = ProfileStore.notifications(me.email);
  const unread = ProfileStore.unreadCount(me.email);
  wrap.innerHTML = `
    <p class="activity-demo-note">Demo notifications — AI matches, claims, borrowing requests, accept/reject, return reminders, overdue notices, points and achievements.</p>
    <section class="card">
      <div class="card__head">
        <h2 class="card__title">Notifications <span class="notif-count">${unread ? `${unread} unread` : "all read"}</span></h2>
        <button class="btn-secondary btn-small" id="tab-mark-all-read">Mark all as read</button>
      </div>
      <ul class="tx-list" id="tab-notif-list">${notifListHtml(list)}</ul>
    </section>
    <a class="btn-primary" href="rewards.html">Rewards &amp; full points history →</a>`;
  wireNotifActions(wrap.querySelector("#tab-notif-list"), me);
  wrap.querySelector("#tab-mark-all-read").addEventListener("click", () => {
    const list = ProfileStore.notifications(me.email);
    list.forEach((n) => (n.read = true));
    ProfileStore.saveNotifications(me.email, list);
    showToast("All notifications marked as read.");
    renderAll();
  });
}

/* ---------- My Activity ---------- */

function renderActivity() {
  const wrap = document.getElementById("pview-activity");
  if (!wrap) return;
  const me = Account.current();
  if (!me) { wrap.innerHTML = `<p class="tx-empty">Sign in to see your activity.</p>`; return; }
  const a = ProfileStore.activity(me.email);

  const section = (title, items, icon, emptyText, linkLabel) => `
    <section class="card">
      <div class="card__head"><h2 class="card__title">${icon} ${title}</h2></div>
      <ul class="tx-list">
        ${items.length ? items.map((x) => `
          <li class="tx">
            <div class="tx__meta">
              <p class="tx__desc">${esc(x.name || x.item || x.due ? (x.name || x.item) : "Item")} <span class="badge">${esc(x.status || "")}</span></p>
              <p class="tx__date">${esc(x.reason || x.date || x.due || "")}</p>
            </div>
            ${x.link ? `<a class="tx__amount tx-link" href="${x.link}">${linkLabel || "Open"}</a>` : ""}
          </li>`).join("")
        : `<li class="tx-empty">${emptyText}</li>`}
      </ul>
    </section>`;

  wrap.innerHTML = `
    <p class="activity-demo-note">Demo data — Modules 1 &amp; 2 are not connected yet. These records will come from Lost &amp; Found and Borrowing when integrated.</p>
    <div class="checkin-grid">
      ${section("My Lost Items", a.lostItems, "🔎", "No lost items posted.")}
      ${section("AI Matching Results", a.aiMatches, "🤖", "No AI matches yet.")}
    </div>
    <div class="checkin-grid">
      ${section("My Lending Items", a.lending, "🤝", "You are not lending anything.")}
      ${section("Active Borrowing", a.borrowing, "📦", "No active borrowing.")}
    </div>
    <div class="checkin-grid">
      ${section("Pending Requests", a.pendingRequests, "⏳", "No pending requests.")}
      ${section("Upcoming Return Deadlines", a.deadlines, "⏰", "No upcoming deadlines.", "View")}
    </div>`;
}

/* ---------- Reviews ---------- */

function renderReviews() {
  const wrap = document.getElementById("pview-reviews");
  if (!wrap) return;
  const me = publicViewEmail ? Account.find(publicViewEmail) : Account.current();
  if (!me) { wrap.innerHTML = `<p class="tx-empty">Sign in to see reviews.</p>`; return; }
  const rep = ProfileStore.reputation(me.email);
  const isOwner = !publicViewEmail;

  wrap.innerHTML = `
    ${isOwner ? `
    <div class="summary-grid summary-grid--narrow">
      <div class="summary-tile">
        <p class="summary-tile__label">Successful returns</p>
        <p class="summary-tile__value">${rep.returns}</p>
        <p class="summary-tile__hint">Lost items marked Returned</p>
      </div>
      <div class="summary-tile">
        <p class="summary-tile__label">On-time rate</p>
        <p class="summary-tile__value">${rep.onTimeRate === null ? "—" : rep.onTimeRate + "%"}</p>
        <p class="summary-tile__hint">Lending &amp; borrowing</p>
      </div>
      <div class="summary-tile">
        <p class="summary-tile__label">Rating</p>
        <p class="summary-tile__value summary-tile__value--gold">${rep.avg ? rep.avg : "—"}</p>
        <p class="summary-tile__hint">${rep.reviews.length} review${rep.reviews.length === 1 ? "" : "s"}</p>
      </div>
    </div>` : ""}
    <section class="card">
      <div class="card__head"><h2 class="card__title">Ratings &amp; Reviews</h2></div>
      <ul class="tx-list">
        ${rep.reviews.length ? rep.reviews.map((r) => `
          <li class="tx">
            <span class="tx__icon">${stars(r.rating)}</span>
            <div class="tx__meta">
              <p class="tx__desc">${esc(r.text)}</p>
              <p class="tx__date">by ${esc(r.reviewer)} · ${new Date(r.date).toLocaleDateString()} · transaction ${esc(r.txId)}</p>
            </div>
          </li>`).join("")
        : `<li class="tx-empty">Not enough history — no reviews yet. Reviews appear after completed transactions.</li>`}
      </ul>
    </section>
    ${isOwner ? `
    <section class="card">
      <div class="card__head"><h2 class="card__title">Leave a Review (demo)</h2>
        <span class="card__hint">One review per completed transaction per reviewer</span></div>
      <div class="appearance-box">
        <input class="auth-input" id="review-tx" placeholder="Transaction ID (e.g. bo-1)">
        <input class="auth-input" id="review-about" placeholder="About email (e.g. aisyah@student.uum.edu.my)">
        <select class="auth-input" id="review-rating">
          <option value="5">★★★★★ Excellent</option>
          <option value="4">★★★★ Good</option>
          <option value="3">★★★ OK</option>
        </select>
        <input class="auth-input" id="review-text" placeholder="How was the transaction?">
        <button class="btn-primary btn-small" id="review-submit">Submit review</button>
        <div id="review-result" class="auth-result"></div>
      </div>
    </section>` : ""}`;

  if (isOwner) {
    wrap.querySelector("#review-submit").addEventListener("click", () => {
      const txId = wrap.querySelector("#review-tx").value.trim();
      const about = wrap.querySelector("#review-about").value.trim();
      const rating = Number(wrap.querySelector("#review-rating").value);
      const text = wrap.querySelector("#review-text").value.trim() || "No comment.";
      const out = wrap.querySelector("#review-result");
      if (!txId || !about) { out.textContent = "Transaction ID and about-email are required."; return; }
      // Block enforcement (demo): a blocked student cannot receive new reviews
      // from you. A backend must enforce the same rule on its API.
      if (ProfileStore.blocked(me.email).includes(about.toLowerCase())) {
        out.textContent = "You have blocked this user — unblock them before interacting again.";
        return;
      }
      const ok = ProfileStore.addReview(about, txId, me.name, rating, text);
      out.textContent = ok ? "Review submitted ✓" : "You already reviewed this transaction — one review per transaction per reviewer.";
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
    <p class="appearance-row"><span class="appearance-label">Faculty</span></p>
    <input class="auth-input" id="edit-faculty" value="${esc(prof.faculty || "")}">
    <p class="appearance-row"><span class="appearance-label">Preferred campus location</span></p>
    <select class="auth-input" id="edit-location">
      ${["Library", "Cafeteria", "Lecture Hall", "Faculty Building", "Residential College", "Student Centre", "Sports Centre"].map((l) =>
        `<option ${prof.location === l ? "selected" : ""}>${l}</option>`).join("")}
    </select>
    <p class="appearance-note">Email, phone and dorm room are private and cannot be made public.</p>`;
  modal.hidden = false;

  document.getElementById("edit-save").onclick = () => {
    const name = document.getElementById("edit-name").value.trim() || me.name;
    ProfileStore.setProfile(me.email, {
      university: document.getElementById("edit-university").value.trim(),
      faculty: document.getElementById("edit-faculty").value.trim(),
      location: document.getElementById("edit-location").value,
    });
    const list = Account.load();
    const acc = list.find((a) => a.email === me.email);
    if (acc) { acc.name = name; Account.save(list); }
    localStorage.setItem("sape_punya_display_name", name);
    modal.hidden = true;
    showToast("Profile updated ✓");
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
      ? "Your campus account, activity, reputation and notifications."
      : "Sign in with your university email to access your campus profile.";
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
      if (lb) lb.onclick = () => { Account.logout(); showToast("Logged out."); window.__authMode = "signin"; renderAll(); };
    }
  } catch (ex) {
    const d = document.createElement("div");
    d.id = "js-error";
    d.textContent = "JSERROR: " + (ex && ex.message) + (ex && ex.stack ? " | " + String(ex.stack).slice(0, 300) : "");
    document.body.appendChild(d);
  }
}

/* ---------- Boot ---------- */

window.addEventListener("error", (e) => {
  const d = document.createElement("div");
  d.id = "js-error";
  d.textContent = "JSERROR: " + e.message + " @" + (e.lineno || "?");
  document.body.appendChild(d);
});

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
