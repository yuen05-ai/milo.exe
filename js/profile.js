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
    if (!acc.verified) return { ok: false, error: "Please verify your email first (check the verification step on the Profile page)." };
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

/* ---------- Auth flows (demo) ---------- */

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

  area.innerHTML = `
    <p class="auth-status">Demo authentication — no password is collected or stored. University email required: <strong>${Account.DOMAINS.join(", ")}</strong></p>
    <div class="auth-grid">
      <div class="auth-box">
        <h3>Register</h3>
        <input class="auth-input" id="reg-email" placeholder="you@student.uum.edu.my">
        <input class="auth-input" id="reg-name" placeholder="Full name">
        <button class="btn-primary btn-small" id="reg-btn">Register</button>
        <div id="reg-result" class="auth-result"></div>
      </div>
      <div class="auth-box">
        <h3>Login</h3>
        <input class="auth-input" id="login-email" placeholder="Your university email">
        <button class="btn-primary btn-small" id="login-btn">Log in</button>
        <button class="btn-secondary btn-small" id="forgot-btn">Forgot password</button>
        <div id="login-result" class="auth-result"></div>
        <p class="auth-hint">Sample verified accounts: aisyah@student.uum.edu.my · weijian@student.uum.edu.my</p>
      </div>
    </div>`;

  area.querySelector("#reg-btn").addEventListener("click", () => {
    const email = area.querySelector("#reg-email").value.trim();
    const name = area.querySelector("#reg-name").value.trim() || "New Student";
    const res = Account.register(email, name);
    const out = area.querySelector("#reg-result");
    if (!res.ok) { out.textContent = res.error; return; }
    out.innerHTML = `Account created. A verification email was sent to <strong>${esc(email)}</strong> (simulated). <button class="btn-secondary btn-small" id="verify-btn">Open verification email</button>`;
    out.querySelector("#verify-btn").addEventListener("click", () => {
      Account.verify(email);
      out.innerHTML = "✅ Email verified. You can log in now.";
      showToast("Email verified ✓");
    });
  });

  area.querySelector("#login-btn").addEventListener("click", () => {
    const email = area.querySelector("#login-email").value.trim();
    const res = Account.login(email);
    const out = area.querySelector("#login-result");
    if (!res.ok) { out.textContent = res.error; return; }
    showToast("Welcome back!");
    renderAll();
  });

  area.querySelector("#forgot-btn").addEventListener("click", () => {
    const email = area.querySelector("#login-email").value.trim();
    const out = area.querySelector("#login-result");
    out.textContent = Account.requestReset(email)
      ? "Demo: a reset link would be emailed to " + email + " (simulated — no token is stored)."
      : "No account found for this email.";
  });
}

/* ---------- My Pet ---------- */

function petCardHtml() {
  const me = Account.current();
  if (!me) return `<section class="card"><div class="card__head"><h2 class="card__title">🐾 My Pet</h2></div>
    <p class="tx-empty">Sign in to adopt a pet companion.</p></section>`;

  const pet = PetStore.load(me.email);
  if (!pet) {
    // First visit: species picker + preview + name + Adopt
    return `
    <section class="card" id="pet-card">
      <div class="card__head"><h2 class="card__title">🐾 My Pet</h2>
        <span class="card__hint">Choose a companion, give it a name, then adopt!</span></div>
      <div class="pet-picker" id="pet-picker">
        ${Object.keys(PET_ART).map((s) => `
          <button class="pet-choice" data-species="${s}" aria-label="Preview ${s}">
            <span class="pet-choice__art">${PET_ART[s]}</span>
            <span class="pet-choice__label">${s[0].toUpperCase() + s.slice(1)}</span>
          </button>`).join("")}
      </div>
      <div class="pet-preview">
        <div class="pet-art pet-art--preview" id="pet-preview-art">${PET_ART.goldfish}</div>
        <div class="pet-preview__side">
          <input class="auth-input" id="pet-name-input" maxlength="24"
            placeholder="Pet name — English or Chinese, e.g. Mochi / 麻糬">
          <p class="auth-hint">English and Chinese names are both supported.</p>
          <button class="btn-primary btn-small" id="pet-adopt-btn" disabled>Adopt</button>
          <div id="pet-adopt-msg" class="auth-result"></div>
        </div>
      </div>
    </section>`;
  }

  // Adopted: illustration + name + rename + daily actions
  const actionRows = PetStore.ACTIONS.map((a) => {
    const done = PetStore.claimedToday(me.email, a.id);
    return `
      <li class="tx pet-action ${done ? "pet-action--done" : ""}">
        <span class="tx__icon">${a.icon}</span>
        <div class="tx__meta">
          <p class="tx__desc">${a.label} <span class="pet-action__pts">+${a.points} pt${a.points > 1 ? "s" : ""}</span></p>
          <p class="tx__date">${done ? "✅ Done for today (Malaysia time)" : "Available today"}</p>
        </div>
        <button class="btn-primary btn-small pet-action__btn" data-pet-action="${a.id}" ${done ? "disabled" : ""}>
          ${done ? "Done" : "Do"}</button>
      </li>`;
  }).join("");

  return `
  <section class="card" id="pet-card">
    <div class="card__head"><h2 class="card__title">🐾 My Pet</h2>
      <button class="btn-secondary btn-small" id="pet-rename-btn">Rename</button></div>
    <div class="pet-preview pet-preview--adopted">
      <div class="pet-art" id="pet-art">${PET_ART[pet.species] || ""}</div>
      <div class="pet-preview__side">
        <p class="pet-name" id="pet-name">${esc(pet.name)}</p>
        <p class="pet-species">${pet.species[0].toUpperCase() + pet.species.slice(1)}</p>
        <p class="pet-reaction" id="pet-reaction">Your ${esc(pet.species)} is waiting for you…</p>
      </div>
    </div>
    <ul class="tx-list" id="pet-actions">${actionRows}</ul>
    <p class="auth-hint">Each action can be claimed once per day (Malaysia time). Points go to your Rewards balance.</p>
  </section>`;
}

function renderPet() {
  const host = document.getElementById("pet-section");
  if (!host) return;
  host.innerHTML = petCardHtml();

  const me = Account.current();
  if (!me) return;
  const pet = PetStore.load(me.email);

  if (!pet) {
    // picker wiring: preview + enable adopt
    let chosen = "goldfish";
    host.querySelectorAll("[data-species]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chosen = btn.dataset.species;
        host.querySelectorAll(".pet-choice").forEach((b) => b.classList.toggle("is-selected", b === btn));
        document.getElementById("pet-preview-art").innerHTML = PET_ART[chosen];
      });
    });
    const nameInput = document.getElementById("pet-name-input");
    const adoptBtn = document.getElementById("pet-adopt-btn");
    nameInput.addEventListener("input", () => { adoptBtn.disabled = !nameInput.value.trim(); });
    adoptBtn.addEventListener("click", () => {
      const name = nameInput.value.trim();
      const msg = document.getElementById("pet-adopt-msg");
      if (!name) { msg.textContent = "Please give your pet a name — it cannot be blank."; return; }
      PetStore.adopt(me.email, chosen, name);
      showToast(`${name} adopted! 🎉`);
      renderPet();
    });
    return;
  }

  // adopted wiring: rename + actions
  document.getElementById("pet-rename-btn").addEventListener("click", () => {
    const modal = document.getElementById("edit-modal");
    const body = document.getElementById("edit-body");
    body.innerHTML = `
      <p class="appearance-row"><span class="appearance-label">Pet name (cannot be blank)</span></p>
      <input class="auth-input" id="pet-rename-input" maxlength="24" value="${esc(pet.name)}">
      <p class="auth-hint">English and Chinese names are both supported.</p>`;
    modal.hidden = false;
    const input = document.getElementById("pet-rename-input");
    input.focus();
    document.getElementById("edit-save").onclick = () => {
      const trimmed = input.value.trim();
      if (!trimmed) { showToast("Pet name cannot be blank."); return; }
      PetStore.rename(me.email, trimmed);
      modal.hidden = true;
      showToast("Pet renamed to " + trimmed + " ✓");
      renderPet();
    };
  });

  host.querySelectorAll("[data-pet-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = PetStore.doAction(me.email, btn.dataset.petAction);
      if (!res.ok && res.reason === "already") { showToast("Already done today — come back tomorrow!"); renderPet(); return; }
      if (res.ok) {
        const reactionEl = document.getElementById("pet-reaction");
        if (reactionEl) reactionEl.textContent = res.reaction;
        showToast(res.reaction);
        renderPet();
        // renderPet rebuilds the section; surface the reaction again after rebuild
        const r2 = document.getElementById("pet-reaction");
        if (r2) r2.textContent = res.reaction;
      }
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
      <section class="card profile-card">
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

  wrap.innerHTML = `
    <section class="card profile-card">
      <div class="profile-card__identity">
        <div class="profile-avatar profile-avatar--large"><span class="profile-avatar__inner">${esc(initialsOf(me.name))}</span></div>
        <div>
          <h2 class="profile-name">${esc(me.name)}
            ${me.verified ? '<span class="badge badge--verified">Verified ✓</span>' : '<span class="badge badge--unverified">Unverified</span>'}</h2>
          <p class="profile-meta">🎓 ${esc(prof.university || "Universiti Utara Malaysia")} · ${esc(prof.faculty || "Faculty not set")}</p>
          <p class="profile-meta">📍 ${esc(prof.location || "Preferred location not set")}</p>
        </div>
      </div>
      <div class="profile-points">
        <p class="balance-card__label">Points Balance</p>
        <p class="balance-card__value">${balance} pts</p>
        <a class="btn-primary profile-rewards-link" href="rewards.html">View Rewards →</a>
      </div>
    </section>

    <div class="checkin-grid">
      <section class="card">
        <div class="card__head"><h2 class="card__title">Achievement Badges</h2></div>
        <ul class="tx-list">
          ${(me.badges || []).length ? me.badges.map((b) => `<li class="tx"><span class="tx__icon">🏅</span><div class="tx__meta"><p class="tx__desc">${esc(b)}</p></div></li>`).join("")
            : `<li class="tx-empty">No badges yet — complete achievements to earn them.</li>`}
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
    </div>

    ${isOwner ? `
    <section class="card">
      <div class="card__head">
        <h2 class="card__title">Personal Activity Timeline</h2>
        <button class="btn-secondary btn-small" id="edit-profile-btn">Edit Profile</button>
      </div>
      <ul class="tx-list" id="timeline"></ul>
    </section>

    <section class="card" id="account-privacy">
      <div class="card__head"><h2 class="card__title">Account &amp; Privacy</h2></div>
      <div class="appearance-box">
        <p class="appearance-row"><span class="appearance-label">Email:</span> ${esc(me.email)} <span class="privacy-tag">private</span></p>
        <p class="appearance-row"><span class="appearance-label">Phone:</span> not collected <span class="privacy-tag">private</span></p>
        <p class="appearance-row"><span class="appearance-label">Dorm room:</span> not collected <span class="privacy-tag">private</span></p>
        <p class="appearance-note">Public profiles only show your display name, campus area, badges and reputation summary. Ownership verification evidence is never public.</p>
        <h3 class="blocked-title">Blocked users</h3>
        <ul class="blocked-list" id="blocked-list"></ul>
      </div>
    </section>

    <section class="card">
      <div class="card__head"><h2 class="card__title">
        Notifications <span class="notif-count" id="notif-count"></span></h2>
        <button class="btn-secondary btn-small" id="mark-all-read">Mark all as read</button>
      </div>
      <ul class="tx-list" id="notif-list"></ul>
    </section>`
  : ""}
  `;

  if (isOwner) renderOwnerExtras(me);
  else renderPublicActions(me);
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

function renderOwnerExtras(me) {
  const prof = ProfileStore.getProfile(me.email);
  const activity = ProfileStore.activity(me.email);

  // timeline: recent notifications + activity merged, newest first
  const tl = document.getElementById("timeline");
  const notifs = ProfileStore.notifications(me.email).slice(0, 5);
  tl.innerHTML = notifs.map((n) => `
    <li class="tx tx--earn">
      <span class="tx__icon">${NOTIF_ICONS[n.type] || "•"}</span>
      <div class="tx__meta"><p class="tx__desc">${esc(n.text)}</p><p class="tx__date">${new Date(n.date).toLocaleString()}</p></div>
      ${n.link ? `<a class="tx__amount tx-link" href="${n.link}">Open</a>` : ""}
    </li>`).join("") || `<li class="tx-empty">No recent activity.</li>`;

  // edit profile
  document.getElementById("edit-profile-btn").addEventListener("click", () => {
    openEditModal(me, prof);
  });

  // blocked list
  const blocked = ProfileStore.blocked(me.email);
  const bl = document.getElementById("blocked-list");
  bl.innerHTML = blocked.length
    ? blocked.map((e) => `<li class="blocked-row"><span>${esc(e)}</span><button class="btn-secondary btn-small" data-unblock="${esc(e)}">Unblock</button></li>`).join("")
    : `<li class="tx-empty">No blocked users.</li>`;
  bl.querySelectorAll("[data-unblock]").forEach((b) => {
    b.addEventListener("click", () => {
      ProfileStore.unblock(me.email, b.dataset.unblock);
      showToast("Unblocked " + b.dataset.unblock);
      renderAll();
    });
  });

  // notifications
  const list = ProfileStore.notifications(me.email);
  const unread = ProfileStore.unreadCount(me.email);
  document.getElementById("notif-count").textContent = unread ? `${unread} unread` : "all read";
  const nl = document.getElementById("notif-list");
  nl.innerHTML = notifListHtml(list);
  wireNotifActions(nl, me);
  document.getElementById("mark-all-read").addEventListener("click", () => {
    list.forEach((n) => (n.read = true));
    ProfileStore.saveNotifications(me.email, list);
    showToast("All notifications marked as read.");
    renderAll();
  });
}

function renderPublicActions(me) {
  document.getElementById("public-report-btn").addEventListener("click", () => {
    ProfileStore.report(Account.current().email, me.email, "Reported from public profile");
    showToast("User reported (demo — flagged for admin review).");
  });
  document.getElementById("public-block-btn").addEventListener("click", () => {
    ProfileStore.block(Account.current().email, me.email);
    showToast(me.email + " blocked. New interactions from them will be rejected (demo enforcement).");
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
  document.querySelectorAll(".rewards-tab").forEach((tab) => {
    tab.addEventListener("click", () => showProfileTab(tab.dataset.view));
  });
  // ?user=email opens a limited public profile
  const params = new URLSearchParams(location.search);
  publicViewEmail = params.get("user");
  if (publicViewEmail) showProfileTab("overview");
}

function showProfileTab(name) {
  document.querySelectorAll(".rewards-tab").forEach((t) => t.classList.toggle("is-active", t.dataset.view === name));
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("is-active", v.id === "pview-" + name));
  history.replaceState(null, "", "#" + name);
  renderAll();
}

function renderAll() {
  try {
    renderAuth();
    renderPet();
    renderOverview();
    renderActivity();
    renderReviews();
    renderNotifTab();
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
  initTheme();
  buildHeader();
  initProfileTabs();
  // Shared modal cancel (used by Edit Profile and pet rename)
  document.getElementById("edit-cancel")?.addEventListener("click", () => {
    document.getElementById("edit-modal").hidden = true;
  });
  renderAll();
});

