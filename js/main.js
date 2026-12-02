/* milo.exe — shared header + Reward Point System (Module 3)
 *
 * Storage shape (localStorage key "milo_rewards_v2"):
 * {
 *   transactions: [{ id, type: "earn"|"spend", points (signed), reason,
 *                    source, date, balanceAfter }],
 *   redeemed: [{ rewardId, code, status, date, expiry, pickup? }],
 *   voucherStock: { [voucherId]: remaining },
 *   checkins: [{ date: "YYYY-MM-DD" (KL day) }],
 *   milestonesClaimed: [7, 14, ...],
 *   referrals: [{ id, name, status: "pending"|"claimable"|"claimed", date }],
 *   lastSpinDate, lastScratchDate   // legacy, unused but preserved
 * }
 *
 * DEMO-LABELLED CHECKS (single browser demo, no backend):
 * - "once per account" / cross-device limits rely on localStorage only.
 * - referral qualification is simulated with demo referral entries;
 *   real verification must come from Module 4 (accounts) when it exists.
 * - fake-account detection and admin review are out of scope here; no admin
 *   surface exists in this project yet, so none is wired.
 */

const NAV_LINKS = [
  { label: "Home", file: "index.html" },
  { label: "Lost & Found", file: "lost-found.html" },
  { label: "Quick Borrow", file: "quick-borrow.html" },
  { label: "Rewards", file: "rewards.html" },
  { label: "Profile", file: "profile.html" },
];

/* ---------- Points ledger (localStorage, shared across pages) ---------- */

const Store = {
  KEY: "milo_rewards_v2",

  // Points rules (Module 3)
  RULES: {
    WELCOME: 20,
    CHECKIN: 5,
    STREAK_MILESTONE: 20,
    RETURN_FOUND: 20,
    LEND_ITEM: 10,
    RETURN_BORROWED: 5,
    REFERRAL: 15,
  },

  // Legacy seed migration: the old demo seeded a +30 "Welcome bonus";
  // new accounts get +20. Migrate the seeded entry exactly once.
  seed() {
    const now = new Date().toISOString();
    return {
      transactions: [
        {
          id: "tx-welcome",
          type: "earn",
          points: this.RULES.WELCOME,
          reason: "New account registration (welcome bonus)",
          source: "registration",
          date: now,
        },
        {
          id: "tx-return",
          type: "earn",
          points: this.RULES.RETURN_FOUND,
          reason: "Returned a found item (Student Card)",
          source: "lostfound",
          date: now,
        },
      ],
      redeemed: [],
      voucherStock: {},
      checkins: [],
      milestonesClaimed: [],
      referrals: [
        { id: "ref-demo-1", name: "Nur Aisyah", status: "claimable", date: now },
        { id: "ref-demo-2", name: "Lim Wei Jian", status: "pending", date: now },
      ],
    };
  },

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data.transactions)) {
          // backfill fields added in later versions of the demo.
          // DEMO ONLY: sample referrals are added so the Invite Friends flow
          // is testable on profiles created before this feature existed.
          data.redeemed ||= [];
          data.voucherStock ||= {};
          data.checkins ||= [];
          data.milestonesClaimed ||= [];
          if (!data.referrals || !data.referrals.length) {
            // DEMO ONLY: sample referrals so the Invite Friends flow is testable.
            // A profile saved by an older demo version has an empty array here.
            data.referrals = [
              { id: "ref-demo-1", name: "Nur Aisyah (demo)", status: "claimable", date: new Date().toISOString() },
              { id: "ref-demo-2", name: "Lim Wei Jian (demo)", status: "pending", date: new Date().toISOString() },
            ];
          }
          this._migrate(data);
          return data;
        }
      }
    } catch (e) {
      /* corrupted storage — fall through to seed */
    }
    const data = this.seed();
    this.save(data);
    return data;
  },

  // One-time migrations over existing records.
  _migrate(data) {
    // (a) seeded +30 welcome bonus → +20
    if (!data.migratedWelcome) {
      let changed = false;
      data.transactions.forEach((t) => {
        if (t.id === "tx-welcome" && t.points === 30) {
          t.points = 20;
          t.reason = "New account registration (welcome bonus)";
          t.source = "registration";
          changed = true;
        }
      });
      if (changed) data.migratedWelcome = true;
    }
    // (b) legacy redeemed entries {voucherId, date} → full reward records.
    // The very first demo stored only the voucher id; backfill the rest from
    // the catalog so My Rewards shows a usable code and expiry.
    if (!data.migratedLegacyRewards) {
      let changed = false;
      data.redeemed = data.redeemed || [];
      data.redeemed.forEach((r) => {
        if (!r.name && r.voucherId) {
          const v = VOUCHERS.find((x) => x.id === r.voucherId) || {};
          r.rewardId = r.voucherId;
          r.name = v.name || "Legacy reward";
          r.cost = v.cost || 0;
          r.code = "MILO-LEGACY-" + Math.random().toString(36).slice(2, 8).toUpperCase();
          r.expiry = v.expiry || voucherExpiryIso(v);
          r.pickup = v.pickup || null;
          r.status = "used"; // legacy demo redemption predates code tracking
          changed = true;
        }
      });
      if (changed) data.migratedLegacyRewards = true;
    }
    // (c) backfill source + balanceAfter for legacy entries
    const legacySource = {
      "Welcome bonus": "registration",
      "New account registration": "registration",
      "Returned a found item": "lostfound",
      "Redeemed voucher": "redeem",
      "Daily Lucky Spin": "legacy-spin",
      "Daily Scratch Card": "legacy-scratch",
    };
    data.transactions.forEach((t) => {
      if (!t.source) {
        t.source = "other";
        for (const [prefix, src] of Object.entries(legacySource)) {
          if ((t.reason || "").startsWith(prefix)) { t.source = src; break; }
        }
      }
    });
    // recompute running balance oldest → newest
    let bal = 0;
    for (let i = data.transactions.length - 1; i >= 0; i--) {
      bal += data.transactions[i].points;
      data.transactions[i].balanceAfter = bal;
    }
  },

  save(data) {
    localStorage.setItem(this.KEY, JSON.stringify(data));
    document.dispatchEvent(new CustomEvent("rewards:changed"));
  },

  balance(data) {
    const txs = data.transactions;
    return txs.length ? txs[0].balanceAfter : 0;
  },

  totalEarned(data) {
    return data.transactions.reduce((s, t) => s + (t.points > 0 ? t.points : 0), 0);
  },

  totalRedeemed(data) {
    return data.transactions.reduce((s, t) => s + (t.points < 0 ? -t.points : 0), 0);
  },

  earnedBySource(data) {
    const map = {};
    data.transactions.forEach((t) => {
      if (t.points > 0) map[t.source] = (map[t.source] || 0) + t.points;
    });
    return map;
  },

  // Core ledger write. points is signed; type derived from sign.
  addTransaction(points, reason, source) {
    const data = this.load();
    const tx = {
      id: "tx-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      type: points >= 0 ? "earn" : "spend",
      points,
      reason,
      source,
      date: new Date().toISOString(),
    };
    data.transactions.unshift(tx);
    tx.balanceAfter = this.balance(data) + points;
    // balanceAfter of newer entries must be rebuilt
    let bal = 0;
    for (let i = data.transactions.length - 1; i >= 0; i--) {
      bal += data.transactions[i].points;
      data.transactions[i].balanceAfter = bal;
    }
    this.save(data);
    return { data, tx };
  },

  // Award API for confirmed events from other modules (Lost & Found,
  // Borrowing, Accounts). Safe to call repeatedly: idempotent per eventRef.
  awardIfNew(eventRef, points, reason, source) {
    const data = this.load();
    if (data.transactions.some((t) => t.reasonRef === eventRef)) return false;
    const { tx } = this.addTransaction(points, reason, source);
    tx.reasonRef = eventRef;
    this.save(data);
    return true;
  },
};

/* ---------- Malaysia calendar day helpers ---------- */

function malaysiaToday() {
  // Asia/Kuala_Lumpur is fixed UTC+8 (no DST), so an 8-hour offset is exact.
  const now = new Date();
  return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function klDayOf(isoDate) {
  return new Date(new Date(isoDate).getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function daysBetween(a, b) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400e3);
}

function msUntilNextKlMidnight() {
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 8 * 3600e3);
  tomorrow.setUTCHours(0, 0, 0, 0);
  tomorrow.setTime(tomorrow.getTime() - 8 * 3600e3);
  return tomorrow.getTime() - now.getTime();
}

function fmtCountdown(ms) {
  if (ms <= 0) return "ready";
  const h = Math.floor(ms / 3600e3);
  const m = Math.floor((ms % 3600e3) / 60e3);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/* ---------- Header injection (shared across all pages) ---------- */

function buildHeader() {
  const host = document.getElementById("site-header");
  if (!host) return;

  const current = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  const nav = NAV_LINKS.map(
    (l) =>
      `<a href="${l.file}" class="${l.file === current ? "is-active" : ""}">${l.label}</a>`
  ).join("");

  host.innerHTML = `
    <header class="site-header">
      <div class="site-header__inner">
        <a class="brand" href="index.html">
          <span class="brand__logo">sp</span>
          sape punya
        </a>
        <button class="nav-toggle" aria-label="Toggle navigation" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>
        <nav class="main-nav">${nav}</nav>
        <div class="header-right">
          <button class="theme-toggle" aria-label="Toggle light and dark mode" title="Light / Dark mode">
            <span class="theme-toggle__icon"></span>
          </button>
          <a class="points-pill" href="rewards.html" title="View your reward points">
            <span class="points-pill__coin">★</span>
            <span class="points-pill__value" data-points-value>0</span>
            <span>pts</span>
          </a>
          <a class="notif-bell" href="profile.html#notifications" aria-label="Notifications" title="Notifications">
            <span class="notif-bell__icon">🔔</span>
            <span class="notif-bell__badge" data-notif-badge hidden></span>
          </a>
          <a class="profile-avatar" href="profile.html" aria-label="Open Profile" title="Profile">
            <span class="profile-avatar__inner">SP</span>
          </a>
        </div>
      </div>
    </header>
  `;

  const toggle = host.querySelector(".nav-toggle");
  const navEl = host.querySelector(".main-nav");
  toggle.addEventListener("click", () => {
    const open = navEl.classList.toggle("is-open");
    toggle.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });

  host.querySelector(".theme-toggle").addEventListener("click", () => {
    setTheme(getTheme() === "dark" ? "light" : "dark");
  });

  renderPoints();
  renderNotifBadge();
  document.addEventListener("rewards:changed", renderPoints);
  document.addEventListener("profile:changed", renderNotifBadge);
}

// Unread notification count in the header. The count comes from profile.js's
// window.sapeUnreadCount hook when present (profile page owns the store);
// other pages report 0 since the demo store is per-page-session.
function renderNotifBadge() {
  const badge = document.querySelector("[data-notif-badge]");
  if (!badge) return;
  const count = typeof window.sapeUnreadCount === "function" ? window.sapeUnreadCount() : 0;
  badge.hidden = count <= 0;
  badge.textContent = count > 99 ? "99+" : String(count);
}

function renderPoints() {
  const pill = document.querySelector(".points-pill");
  if (!pill) return;
  const valueEl = pill.querySelector("[data-points-value]");
  const balance = Store.balance(Store.load());
  if (valueEl.textContent !== String(balance)) {
    valueEl.textContent = balance;
    pill.classList.remove("points-pill--bump");
    void pill.offsetWidth;
    pill.classList.add("points-pill--bump");
  }
}

/* ---------- Toast + modal helpers ---------- */

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

/* ---------- Light / Dark theme ----------
 * Visual theme name is "milo.exe" (shown under Appearance on the Profile page);
 * the site brand is "sape punya". Preference persists across pages and refreshes.
 */

const THEME_KEY = "sape_punya_theme";

function getTheme() {
  return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
}

function setTheme(mode) {
  localStorage.setItem(THEME_KEY, mode);
  document.documentElement.setAttribute("data-theme", mode);
  document.querySelectorAll(".theme-toggle__icon").forEach((el) => {
    el.textContent = mode === "dark" ? "🌙" : "☀️";
  });
  // Profile page options (if present) stay in sync with the header toggle
  document.querySelectorAll("[data-theme-option]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.themeOption === mode);
  });
}

function initTheme() {
  setTheme(getTheme());
  document.querySelectorAll("[data-theme-option]").forEach((btn) => {
    btn.addEventListener("click", () => setTheme(btn.dataset.themeOption));
  });
}

/* ---------- Demo profile (no account system yet — Module 4) ---------- */

function getProfile() {
  let name = localStorage.getItem("sape_punya_display_name");
  if (!name) {
    name = "Demo Student";
    localStorage.setItem("sape_punya_display_name", name);
  }
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return { name, initials, demo: true };
}

/* ---------- Voucher catalog ---------- */

const VOUCHERS = [
  {
    id: "caf-10", name: "Cafeteria Discount Voucher", cost: 20, cat: "fnb",
    desc: "Save on your next meal at any campus cafeteria stall.",
    valid: "Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 50,
    pickup: null,
    terms: "One redemption per student per day. Present the voucher code at the stall counter.",
    image: "images/voucher-cafeteria.png?v=2",
  },
  {
    id: "drink", name: "Free Drink (Campus Cafe)", cost: 30, cat: "fnb",
    desc: "Redeem any regular drink at the Campus Cafe counter.",
    valid: "Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 30,
    pickup: null,
    terms: "Regular-sized drinks only. Not valid with other promotions.",
    image: "images/voucher-drink.png?v=2",
    // glasses are in the upper-middle of the photo — bias crop upward
    imgStyle: "object-position: 50% 22%;",
  },
  {
    id: "print", name: "Printing Credits ×10", cost: 15, cat: "printing",
    desc: "10 black-and-white pages at the library printing kiosk.",
    valid: "Valid for 30 days after redemption", expiryDays: 30, stock: 100,
    pickup: null,
    terms: "Credits expire 30 days after redemption. Non-refundable.",
    image: "images/voucher-printing.png?v=4",
  },
  {
    id: "stationery", name: "Stationery Discount 15%", cost: 10, cat: "stationery",
    desc: "15% off stationery at the campus bookstore.",
    valid: "Valid until 31 Jan 2027", expiry: "2027-01-31", stock: 80,
    pickup: null,
    terms: "Discount applies to stationery items only. Excludes textbooks.",
    image: "images/voucher-stationery.png?v=2",
  },
  {
    id: "merch", name: "Campus Merchandise Tote Bag", cost: 50, cat: "merch",
    desc: "Limited-edition milo.exe tote bag at the student centre.",
    valid: "Limited stock · Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 20,
    pickup: "Student Centre, Counter B",
    terms: "Collect in person at the pickup location with your student ID.",
    image: "images/voucher-merch.png?v=2",
  },
  {
    id: "tumbler", name: "Campus Merchandise Tumbler", cost: 60, cat: "merch",
    desc: "Stainless-steel campus tumbler in silver, red, or blue.",
    valid: "Limited stock · Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 15,
    pickup: "Student Centre, Counter B",
    terms: "Colour subject to availability. Collect in person with your student ID.",
    image: "images/voucher-tumbler.png?v=2",
  },
  {
    id: "partner-bubble", name: "Partner: Bubble Tea 20% Off", cost: 25, cat: "partner",
    desc: "20% off any drink at participating off-campus bubble tea shops.",
    valid: "Valid until 30 Jun 2027", expiry: "2027-06-30", stock: 40,
    pickup: null,
    terms: "Participating outlets only. Show the voucher code before ordering.",
    image: "images/voucher-bubbletea.png",
    // five cups in a row, lower half of a wide photo — keep all cups in frame
    imgStyle: "object-position: 50% 70%;",
  },
  {
    id: "special-hero", name: "Special: Helpful Helper Badge + 2× Drink", cost: 80, cat: "special",
    desc: "Achievement badge on your profile plus two free drink vouchers.",
    valid: "Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 10,
    pickup: null,
    terms: "Badge is permanent. Drink vouchers follow standard drink terms.",
    image: "images/voucher-fallback.svg",
  },
];

function voucherExpiryIso(v) {
  if (v.expiryDays) {
    return new Date(Date.now() + v.expiryDays * 86400e3).toISOString().slice(0, 10);
  }
  return v.expiry;
}

function getStock(data, v) {
  if (data.voucherStock[v.id] !== undefined) return data.voucherStock[v.id];
  return v.stock;
}

function rewardStatus(reward) {
  if (reward.status === "used" || reward.status === "collected") return reward.status;
  if (reward.expiry && malaysiaToday() > reward.expiry) return "expired";
  return reward.pickup ? "pending" : "unused";
}

/* ---------- View routing ---------- */

function initTabs() {
  const tabs = document.querySelectorAll(".rewards-tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => showView(tab.dataset.view));
  });
  // deep links like rewards.html#checkin
  const hash = (location.hash || "").replace("#", "");
  if (hash && document.getElementById("view-" + hash)) showView(hash);

  document.querySelectorAll("[data-goto]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      showView(a.dataset.goto);
    });
  });
}

function showView(name) {
  document.querySelectorAll(".rewards-tab").forEach((t) => {
    t.classList.toggle("is-active", t.dataset.view === name);
  });
  document.querySelectorAll(".view").forEach((v) => {
    v.classList.toggle("is-active", v.id === "view-" + name);
  });
  history.replaceState(null, "", "#" + name);
  renderAll();
}

/* ---------- View renderers ---------- */

function renderOverview() {
  const data = Store.load();
  const list = document.getElementById("overview-tx-list");
  if (!list) return;

  list.innerHTML = data.transactions.slice(0, 5).map(txRow).join("") ||
    `<li class="tx-empty">No transactions yet.</li>`;

  const bySource = Store.earnedBySource(data);
  const labels = {
    registration: "Registration bonus",
    checkin: "Daily check-ins",
    streak: "Check-in milestones",
    referral: "Referrals",
    lostfound: "Lost & Found returns",
    lending: "Lending items",
    borrowreturn: "On-time borrowed returns",
    achievement: "Special achievements",
    "legacy-spin": "Legacy: Lucky Spin",
    "legacy-scratch": "Legacy: Scratch Card",
    other: "Other",
  };
  document.getElementById("overview-sources").innerHTML = Object.entries(labels)
    .map(([k, label]) => `
      <li class="source-row">
        <span>${label}</span>
        <strong>${bySource[k] ? "+" + bySource[k] : "—"}</strong>
      </li>`)
    .join("");

  // Achievement progress: configurable awards of +10 to +50.
  const achievements = [
    { name: "First Time Helper", desc: "Return your first lost item", need: 1, have: data.transactions.filter((t) => t.source === "lostfound").length, points: 10 },
    { name: "Trusted Lender", desc: "Lend 3 items to other students", need: 3, have: data.transactions.filter((t) => t.source === "lending").length, points: 20 },
    { name: "Streak Starter", desc: "Reach a 7-day check-in streak", need: 1, have: data.milestonesClaimed.length, points: 10 },
    { name: "Community Builder", desc: "Successfully refer 2 friends", need: 2, have: data.referrals.filter((r) => r.status === "claimed").length, points: 50 },
  ];
  document.getElementById("overview-achievements").innerHTML = achievements
    .map((a) => {
      const pct = Math.min(100, Math.round((a.have / a.need) * 100));
      const done = a.have >= a.need;
      return `
        <li class="achv-row">
          <div class="achv-info">
            <p class="achv-name">${done ? "🏆" : "🎯"} ${a.name} <span class="achv-pts">+${a.points} pts</span></p>
            <p class="achv-desc">${a.desc}</p>
            <div class="achv-bar"><div class="achv-bar__fill" style="width:${pct}%"></div></div>
          </div>
          <span class="achv-count">${Math.min(a.have, a.need)}/${a.need}</span>
        </li>`;
    })
    .join("");
}

function txRow(t) {
  const earn = t.points >= 0;
  return `
    <li class="tx tx--${earn ? "earn" : "spend"}">
      <span class="tx__icon">${earn ? "+" : "−"}</span>
      <div class="tx__meta">
        <p class="tx__desc">${t.reason}</p>
        <p class="tx__date">${new Date(t.date).toLocaleString()}</p>
      </div>
      <span class="tx__amount">${earn ? "+" : "−"}${Math.abs(t.points)} pts</span>
    </li>`;
}

/* ---------- Daily Check-in ---------- */

function currentStreak(data) {
  const days = [...new Set(data.checkins)].sort().reverse();
  if (!days.length) return 0;
  const today = malaysiaToday();
  const yesterday = new Date(Date.parse(today + "T00:00:00Z") - 86400e3).toISOString().slice(0, 10);
  // streak counts if checked in today or yesterday
  if (days[0] !== today && days[0] !== yesterday) return 0;
  let streak = 1;
  for (let i = 1; i < days.length; i++) {
    if (daysBetween(days[i], days[i - 1]) === 1) streak++;
    else break;
  }
  return streak;
}

function renderCheckin() {
  const data = Store.load();
  const status = document.getElementById("checkin-status");
  const btn = document.getElementById("checkin-claim-btn");
  if (!status) return;

  const today = malaysiaToday();
  const claimed = data.checkins.includes(today);
  status.textContent = claimed ? "✅ Already claimed today." : "You haven't claimed today's +5 pts.";
  btn.disabled = claimed;
  document.getElementById("checkin-next").textContent =
    "Next claim available in " + fmtCountdown(msUntilNextKlMidnight()) + " (Malaysia time).";

  // weekly calendar (Mon–Sun of current KL week)
  const nowKl = new Date(Date.now() + 8 * 3600e3);
  const dayOfWeek = (nowKl.getUTCDay() + 6) % 7; // Mon=0
  const monday = new Date(Date.parse(today + "T00:00:00Z") - dayOfWeek * 86400e3);
  document.getElementById("checkin-week").innerHTML = [0, 1, 2, 3, 4, 5, 6]
    .map((i) => {
      const d = new Date(monday.getTime() + i * 86400e3).toISOString().slice(0, 10);
      const done = data.checkins.includes(d);
      const isToday = d === today;
      return `
        <div class="week-day ${done ? "is-done" : ""} ${isToday ? "is-today" : ""}">
          <span class="week-day__label">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}</span>
          <span class="week-day__dot">${done ? "✓" : ""}</span>
        </div>`;
    })
    .join("");

  const streak = currentStreak(data);
  const nextMilestone = [7, 14, 21].find((m) => m > streak) || 28;
  document.getElementById("checkin-streak").textContent = `🔥 Current streak: ${streak} day${streak === 1 ? "" : "s"}`;
  document.getElementById("checkin-milestone").textContent =
    `Every 7 consecutive days earns +${Store.RULES.STREAK_MILESTONE} pts. Next milestone in ${nextMilestone - streak} day(s).` +
    (nextMilestone - streak === 0 ? "" : "");

  document.getElementById("checkin-history").innerHTML = [...data.checkins]
    .sort()
    .reverse()
    .map((d) => `
      <li class="tx tx--earn">
        <span class="tx__icon">📅</span>
        <div class="tx__meta"><p class="tx__desc">Daily check-in</p><p class="tx__date">${d} (Malaysia)</p></div>
        <span class="tx__amount">+${Store.RULES.CHECKIN} pts</span>
      </li>`)
    .join("") || `<li class="tx-empty">No check-ins yet.</li>`;
}

function claimCheckin() {
  const data = Store.load();
  const today = malaysiaToday();
  if (data.checkins.includes(today)) {
    showToast("You already claimed today's check-in.");
    return;
  }
  data.checkins.push(today);
  Store.save(data);

  const streak = currentStreak(data);
  Store.addTransaction(Store.RULES.CHECKIN, "Daily check-in", "checkin");

  // Seven-day milestone: awarded once per completed streak length.
  if (streak > 0 && streak % 7 === 0 && !data.milestonesClaimed.includes(streak)) {
    data.milestonesClaimed.push(streak);
    Store.save(data);
    Store.addTransaction(Store.RULES.STREAK_MILESTONE, `${streak}-day check-in streak milestone`, "streak");
    showToast(`📅 +${Store.RULES.CHECKIN} pts! 🏆 ${streak}-day streak milestone +${Store.RULES.STREAK_MILESTONE} pts!`);
  } else {
    showToast(`📅 Check-in claimed: +${Store.RULES.CHECKIN} points!`);
  }
  renderAll();
}

/* ---------- Invite Friends ---------- */

function myReferralCode() {
  // DEMO: stable per-browser code. Real code must come from the user account (Module 4).
  let code = localStorage.getItem("milo_referral_code");
  if (!code) {
    code = "MILO-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    localStorage.setItem("milo_referral_code", code);
  }
  return code;
}

function renderInvite() {
  const data = Store.load();
  const code = myReferralCode();
  document.getElementById("referral-code").textContent = code;
  document.getElementById("invite-link").value =
    location.origin + location.pathname.replace(/[^/]*$/, "") + "index.html?ref=" + code;

  const claimable = data.referrals.filter((r) => r.status === "claimable");
  const pending = data.referrals.filter((r) => r.status === "pending");

  document.getElementById("referral-claimable").innerHTML = claimable
    .map((r) => `
      <li class="referral-row">
        <div>
          <p class="referral-name">🎉 ${r.name}</p>
          <p class="referral-meta">Registered, verified, first activity done</p>
        </div>
        <button class="btn-primary btn-small" data-claim-ref="${r.id}">Claim +${Store.RULES.REFERRAL}</button>
      </li>`)
    .join("") || `<li class="tx-empty">No claimable referrals yet.</li>`;

  document.getElementById("referral-pending").innerHTML = pending
    .map((r) => `
      <li class="referral-row">
        <div>
          <p class="referral-name">⏳ ${r.name}</p>
          <p class="referral-meta">Waiting for verification &amp; first activity</p>
        </div>
      </li>`)
    .join("") || `<li class="tx-empty">No pending referrals.</li>`;

  document.getElementById("referral-history").innerHTML = data.referrals
    .map((r) => `
      <li class="tx tx--${r.status === "claimed" ? "earn" : "spend"}">
        <span class="tx__icon">${r.status === "claimed" ? "🤝" : "👤"}</span>
        <div class="tx__meta">
          <p class="tx__desc">${r.name} — ${r.status}</p>
          <p class="tx__date">${new Date(r.date).toLocaleString()}</p>
        </div>
        <span class="tx__amount">${r.status === "claimed" ? "+" + Store.RULES.REFERRAL + " pts" : "—"}</span>
      </li>`)
    .join("") || `<li class="tx-empty">No referrals yet.</li>`;

  document.querySelectorAll("[data-claim-ref]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const d = Store.load();
      const ref = d.referrals.find((x) => x.id === btn.dataset.claimRef);
      if (!ref || ref.status !== "claimable") return; // already claimed or invalid
      ref.status = "claimed";
      Store.save(d);
      Store.addTransaction(Store.RULES.REFERRAL, `Successful referral: ${ref.name}`, "referral");
      showToast(`🤝 Referral claimed: +${Store.RULES.REFERRAL} points!`);
      renderAll();
    });
  });
}

function copyText(text, label) {
  const done = () => showToast(`${label} copied!`);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, done);
  } else {
    const inp = document.createElement("textarea");
    inp.value = text;
    document.body.appendChild(inp);
    inp.select();
    document.execCommand("copy");
    inp.remove();
    done();
  }
}

/* ---------- Voucher Store ---------- */

let currentCategory = "all";

function renderStore() {
  const list = document.getElementById("voucher-list");
  if (!list) return;
  const data = Store.load();
  const balance = Store.balance(data);

  const visible = VOUCHERS.filter((v) => currentCategory === "all" || v.cat === currentCategory);
  list.innerHTML = visible.map((v) => {
    const stock = getStock(data, v);
    const out = stock <= 0;
    const affordable = balance >= v.cost;
    const expired = malaysiaToday() > voucherExpiryIso(v);
    const btn = out || expired
      ? `<button class="voucher__redeem" disabled>${expired ? "Expired" : "Out of stock"}</button>`
      : `<button class="voucher__redeem" data-voucher="${v.id}"
           ${affordable ? "" : "disabled title='Not enough points'"}>Redeem · ${v.cost} pts</button>`;
    return `
      <article class="voucher-card">
        <div class="voucher-card__photo-wrap">
          <img class="voucher-card__photo" src="${v.image}" alt="${v.name}"
               style="${v.imgStyle || "object-position: 50% 50%;"}"
               onerror="this.onerror=null;this.src='images/voucher-fallback.svg'">
        </div>
        <div class="voucher-card__body">
          <div class="voucher-card__top">
            <h3 class="voucher-card__name">${v.name}</h3>
            <span class="voucher-card__cost">${v.cost} pts</span>
          </div>
          <p class="voucher-card__desc">${v.desc}</p>
          <p class="voucher-card__valid">${v.valid} · Stock: ${stock}</p>
          ${v.pickup ? `<p class="voucher-card__valid">📍 Pickup: ${v.pickup}</p>` : ""}
          <details class="voucher-card__terms">
            <summary>Details &amp; terms</summary>
            <p>${v.terms}</p>
          </details>
          ${btn}
        </div>
      </article>`;
  }).join("");

  list.querySelectorAll("[data-voucher]").forEach((btn) => {
    btn.addEventListener("click", () => openRedeemModal(btn.dataset.voucher));
  });
}

/* ---------- Redemption modal ---------- */

let pendingRedeem = null;
let redeemBusy = false; // blocks double-click / repeated confirm

function openRedeemModal(voucherId) {
  const v = VOUCHERS.find((x) => x.id === voucherId);
  const data = Store.load();
  const balance = Store.balance(data);
  const stock = getStock(data, v);
  const modal = document.getElementById("redeem-modal");
  pendingRedeem = v.id;

  document.getElementById("redeem-modal-body").innerHTML = `
    <p><strong>${v.name}</strong> — ${v.cost} points</p>
    <p>${v.desc}</p>
    <p>${v.valid}${v.pickup ? ` · 📍 Pickup: ${v.pickup}` : ""}</p>
    <p class="modal__balance">Your balance: <strong>${balance} pts</strong> → after redemption: <strong>${balance - v.cost} pts</strong></p>
    <p class="modal__terms">${v.terms}</p>
  `;
  const confirmBtn = document.getElementById("redeem-confirm");
  const blocked = balance < v.cost || stock <= 0 || malaysiaToday() > voucherExpiryIso(v);
  confirmBtn.disabled = blocked;
  confirmBtn.textContent = blocked
    ? (balance < v.cost ? "Not enough points" : stock <= 0 ? "Out of stock" : "Expired")
    : "Confirm";
  modal.hidden = false;
}

function closeRedeemModal() {
  document.getElementById("redeem-modal").hidden = true;
  pendingRedeem = null;
  redeemBusy = false;
}

function confirmRedeem() {
  if (redeemBusy || !pendingRedeem) return;
  redeemBusy = true;
  const v = VOUCHERS.find((x) => x.id === pendingRedeem);
  const data = Store.load();

  // Re-validate at confirmation time (balance, stock, expiry).
  const balance = Store.balance(data);
  const stock = getStock(data, v);
  if (balance < v.cost || stock <= 0 || malaysiaToday() > voucherExpiryIso(v)) {
    showToast("Redemption no longer possible.");
    closeRedeemModal();
    return;
  }

  // Deduct points, reduce stock, create the redeemed reward atomically.
  const code = "MILO-" + v.id.toUpperCase().replace(/[^A-Z0-9]/g, "") + "-" + Date.now().toString(36).toUpperCase().slice(-6);
  const expiry = voucherExpiryIso(v);
  Store.addTransaction(-v.cost, "Redeemed reward: " + v.name, "redeem");

  const d = Store.load();
  d.voucherStock[v.id] = stock - 1;
  d.redeemed.unshift({
    id: "rw-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
    rewardId: v.id,
    name: v.name,
    code,
    cost: v.cost,
    status: "unused",
    date: new Date().toISOString(),
    expiry,
    pickup: v.pickup,
  });
  Store.save(d);

  closeRedeemModal();
  showToast(`🎁 Redeemed “${v.name}”! Code: ${code}`);
  renderAll();
}

/* ---------- My Rewards ---------- */

let currentRewardStatus = "all";

function renderMyRewards() {
  const list = document.getElementById("my-rewards-list");
  if (!list) return;
  const data = Store.load();

  // refresh statuses against today's date (expiry)
  data.redeemed.forEach((r) => { r.status = rewardStatus(r) === "expired" && r.status !== "used" && r.status !== "collected" ? "expired" : r.status; });

  const visible = data.redeemed.filter((r) => {
    if (currentRewardStatus === "all") return true;
    const s = r.status;
    if (currentRewardStatus === "pending") return s === "pending";
    return s === currentRewardStatus;
  });

  list.innerHTML = visible.map((r) => {
    const s = rewardStatus(r);
    const badge = { unused: "Unused", pending: "Pending Collection", collected: "Collected", used: "Used", expired: "Expired" }[s];
    return `
      <article class="voucher-card reward-card reward-card--${s}">
        <div class="reward-card__head">
          <span class="reward-badge reward-badge--${s}">${badge}</span>
        </div>
        <div class="voucher-card__body">
          <div class="voucher-card__top">
            <h3 class="voucher-card__name">${r.name}</h3>
            <span class="voucher-card__cost">${r.cost} pts</span>
          </div>
          <p class="reward-code">Code: <strong>${r.code}</strong></p>
          <p class="voucher-card__valid">Redeemed: ${new Date(r.date).toLocaleDateString()} · Expires: ${r.expiry}</p>
          ${r.pickup ? `<p class="voucher-card__valid">📍 Pickup: ${r.pickup}</p>` : ""}
          ${s === "pending" ? `<button class="btn-secondary btn-small" data-collect="${r.id}">Mark collected</button>` : ""}
          ${s === "unused" && !r.pickup ? `<button class="btn-secondary btn-small" data-use="${r.id}">Mark used</button>` : ""}
        </div>
      </article>`;
  }).join("") || `<p class="tx-empty">No rewards here yet — redeem something from the Voucher Store!</p>`;

  list.querySelectorAll("[data-collect]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const d = Store.load();
      const r = d.redeemed.find((x) => x.id === btn.dataset.collect);
      if (r) r.status = "collected";
      Store.save(d);
      renderAll();
    });
  });
  list.querySelectorAll("[data-use]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const d = Store.load();
      const r = d.redeemed.find((x) => x.id === btn.dataset.use);
      if (r) r.status = "used";
      Store.save(d);
      renderAll();
    });
  });
}

/* ---------- Points History ---------- */

let currentHistoryType = "all";

function renderHistory() {
  const body = document.getElementById("history-body");
  if (!body) return;
  const data = Store.load();

  const visible = data.transactions.filter((t) => {
    if (currentHistoryType === "all") return true;
    if (currentHistoryType === "earn") return t.points >= 0;
    if (currentHistoryType === "spend") return t.points < 0;
    return t.source === currentHistoryType;
  });

  body.innerHTML = visible
    .map((t) => `
      <tr>
        <td>${new Date(t.date).toLocaleString()}</td>
        <td>${t.reason}<span class="history-src">${sourceLabel(t.source)}</span></td>
        <td class="num ${t.points >= 0 ? "is-earn" : "is-spend"}">${t.points >= 0 ? "+" : "−"}${Math.abs(t.points)}</td>
        <td class="num">${t.balanceAfter ?? "—"}</td>
      </tr>`)
    .join("") || `<tr><td colspan="4" class="tx-empty">No transactions for this filter.</td></tr>`;
}

function sourceLabel(src) {
  const labels = {
    registration: "Registration",
    checkin: "Check-in",
    streak: "Streak milestone",
    referral: "Referral",
    lostfound: "Lost & Found",
    lending: "Lending",
    borrowreturn: "Borrowed return",
    achievement: "Achievement",
    redeem: "Redemption",
    adjustment: "Adjustment",
    "legacy-spin": "Legacy game",
    "legacy-scratch": "Legacy game",
    other: "Other",
  };
  return labels[src] ? " · " + labels[src] : "";
}

/* ---------- Master render ---------- */

function renderAll() {
  renderBalance();
  renderPoints();
  renderOverview();
  renderCheckin();
  renderInvite();
  renderStore();
  renderMyRewards();
  renderHistory();
}

function renderBalance() {
  const card = document.querySelector(".balance-card");
  if (!card) return;
  const data = Store.load();
  card.querySelector("[data-balance]").textContent = Store.balance(data);
  card.querySelector("[data-earned]").textContent = "+" + Store.totalEarned(data);
  card.querySelector("[data-spent]").textContent = "−" + Store.totalRedeemed(data);
}

/* ---------- Profile page ---------- */

function renderProfile() {
  const p = getProfile();
  const data = Store.load();
  const balance = Store.balance(data);

  document.querySelectorAll("[data-profile-name]").forEach((el) => (el.textContent = p.name));
  document.querySelectorAll("[data-profile-initials]").forEach((el) => (el.textContent = p.initials));
  document.querySelectorAll("[data-profile-balance]").forEach((el) => (el.textContent = balance));

  document.querySelectorAll("[data-theme-option]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.themeOption === getTheme());
  });
}

/* ---------- Boot ---------- */

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  buildHeader();

  if (document.getElementById("profile-page")) renderProfile();
  if (document.getElementById("rewards-tabs")) {
    initTabs();

    document.getElementById("checkin-claim-btn")?.addEventListener("click", claimCheckin);
  document.getElementById("copy-link-btn")?.addEventListener("click", () =>
    copyText(document.getElementById("invite-link").value, "Invite link"));
  document.getElementById("copy-code-btn")?.addEventListener("click", () =>
    copyText(myReferralCode(), "Referral code"));
  document.getElementById("redeem-cancel")?.addEventListener("click", closeRedeemModal);
  document.getElementById("redeem-confirm")?.addEventListener("click", confirmRedeem);
  document.getElementById("redeem-modal")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeRedeemModal();
  });

  document.querySelectorAll("#store-filters .store-filter").forEach((b) => {
    b.addEventListener("click", () => {
      currentCategory = b.dataset.cat;
      document.querySelectorAll("#store-filters .store-filter").forEach((x) => x.classList.toggle("is-active", x === b));
      renderStore();
    });
  });
  document.querySelectorAll("#myrewards-filters .store-filter").forEach((b) => {
    b.addEventListener("click", () => {
      currentRewardStatus = b.dataset.status;
      document.querySelectorAll("#myrewards-filters .store-filter").forEach((x) => x.classList.toggle("is-active", x === b));
      renderMyRewards();
    });
  });
  document.querySelectorAll("#history-filters .store-filter").forEach((b) => {
    b.addEventListener("click", () => {
      currentHistoryType = b.dataset.type;
      document.querySelectorAll("#history-filters .store-filter").forEach((x) => x.classList.toggle("is-active", x === b));
      renderHistory();
    });
  });

  renderAll();
  }
});
