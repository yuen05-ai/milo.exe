/* milo.exe — Module 1: AI Smart Lost & Found — page logic
 *
 * Scope: lost-found.html only. Everything lives under the LF object; the only
 * globals added are LF (and use of shared showToast() from main.js).
 *
 * DEMO LABELS (single-browser demo, no backend):
 * - The "AI" matcher is a simple keyword/category/colour/location/time
 *   similarity rule running in the browser. No real AI model or external
 *   API is connected; the UI explains this wherever matches are shown.
 * - All data is persisted to localStorage "milo_lost_found_v1" only.
 *   It never reads or writes milo_rewards_v2 or any milo_borrow_* key.
 * - Reward notifications are demonstration text only. Integration point:
 *   Store.awardIfNew(eventRef, points, reason, source) in js/main.js can be
 *   called on confirmed handovers once Module 3 wiring is approved.
 * - Chat messages are stored locally per handover; there is no messaging
 *   backend.
 */

const LF = {
  KEY: "milo_lost_found_v1",

  CATEGORIES: ["Stationery", "Electronics", "Clothing & Accessories", "Personal Belongings", "Documents", "Sports Equipment", "Others"],

  LOCATIONS: ["Library", "Lecture Halls", "Cafeteria", "Residential Colleges", "Sports Centre", "Student Centre"],

  STATUSES: ["Lost", "Found", "Potential Match", "Claim Pending", "Verified", "Ready for Collection", "Returned", "Closed"],

  // Category → emoji used for photo placeholders (no image assets needed)
  ICONS: {
    "Stationery": "✏️",
    "Electronics": "🔌",
    "Clothing & Accessories": "🧥",
    "Personal Belongings": "🎒",
    "Documents": "📄",
    "Sports Equipment": "🏸",
    "Others": "📦",
  },

  // Demo users; "me" plays both roles in the demonstration flows.
  USERS: {
    me: { id: "me", name: "You (demo student)" },
    aisyah: { id: "aisyah", name: "Nur Aisyah" },
    weijian: { id: "weijian", name: "Lim Wei Jian" },
    farah: { id: "farah", name: "Farah Nadia" },
  },

  TABS: [
    { id: "overview", i18n: "lf_tab_overview", label: "Overview" },
    { id: "browse", i18n: "lf_tab_browse", label: "Browse Items" },
    { id: "report-lost", i18n: "lf_tab_reportlost", label: "Report Lost" },
    { id: "report-found", i18n: "lf_tab_reportfound", label: "Report Found" },
    { id: "matches", i18n: "lf_tab_matches", label: "AI Matches" },
    { id: "my-reports", i18n: "lf_tab_myreports", label: "My Reports" },
    { id: "claims", i18n: "lf_tab_claims", label: "Claim Requests" },
  ],

  /* ---------- Data layer ---------- */

  seed() {
    const d = (offset, h = "09", m = "00") => {
      const dt = new Date(Date.now() - offset * 86400e3);
      return {
        date: dt.toISOString().slice(0, 10),
        time: `${h}:${m}`,
      };
    };
    return {
      items: [
        {
          id: "it-seed-1", kind: "lost", ownerId: "me",
          name: "Casio Scientific Calculator", brand: "Casio", model: "FX-991EX",
          category: "Electronics", colour: "Black",
          desc: "Came with a slide-on hard cover.",
          chars: "Small scratch on the top-left corner of the cover",
          photo: null, date: d(2).date, time: "10:30",
          location: "Lecture Halls", collection: null, verify: null,
          status: "Potential Match",
        },
        {
          id: "it-seed-2", kind: "found", ownerId: "aisyah",
          name: "Casio Scientific Calculator", brand: "Casio", model: "FX-991EX",
          category: "Electronics", colour: "Black",
          desc: "Found on a desk after the afternoon lecture.",
          chars: null, photo: null, date: d(1).date, time: "15:45",
          location: "Lecture Halls", collection: "Lecture Hall 3, front desk",
          verify: "Scratch mark on the top-left corner of the slide cover",
          status: "Potential Match",
        },
        {
          id: "it-seed-3", kind: "lost", ownerId: "weijian",
          name: "Hydro Flask Water Bottle", brand: "Hydro Flask", model: "",
          category: "Personal Belongings", colour: "Mint green",
          desc: "24oz bottle with a sticker on it.",
          chars: "Cat sticker near the base",
          photo: null, date: d(3).date, time: "13:20",
          location: "Library", collection: null, verify: null,
          status: "Lost",
        },
        {
          id: "it-seed-4", kind: "found", ownerId: "farah",
          name: "Student ID Card Holder", brand: "", model: "",
          category: "Documents", colour: "Blue",
          desc: "Lanyard included. Handed in at the counter.",
          chars: null, photo: null, date: d(1).date, time: "09:05",
          location: "Library", collection: "Library front desk",
          verify: "Hairline crack at the holder's bottom-right corner",
          status: "Found",
        },
        {
          id: "it-seed-5", kind: "found", ownerId: "aisyah",
          name: "Black Umbrella", brand: "", model: "",
          category: "Personal Belongings", colour: "Black",
          desc: "Compact umbrella left in the cafeteria.",
          chars: null, photo: null, date: d(4).date, time: "14:00",
          location: "Cafeteria", collection: "Cafeteria stall 2",
          verify: "Wooden handle with a carved initial",
          status: "Claim Pending",
        },
        {
          id: "it-seed-6", kind: "lost", ownerId: "farah",
          name: "Wireless Earbuds", brand: "Anker", model: "Soundcore",
          category: "Electronics", colour: "White",
          desc: "Left charging case behind in the sports centre.",
          chars: null, photo: null, date: d(5).date, time: "18:10",
          location: "Sports Centre", collection: null, verify: null,
          status: "Closed",
        },
        {
          id: "it-seed-7", kind: "found", ownerId: "me",
          name: "Anker Wireless Earbuds", brand: "Anker", model: "Soundcore",
          category: "Electronics", colour: "White",
          desc: "Charging case found near the court entrance.",
          chars: null, photo: null, date: d(4).date, time: "19:30",
          location: "Sports Centre", collection: "Sports Centre reception",
          verify: "Small blue dot of paint on the bottom of the case",
          status: "Claim Pending",
        },
      ],
      claims: [
        {
          id: "cl-seed-2", itemId: "it-seed-7", claimantId: "weijian", finderId: "me",
          marking: "A blue dot of paint on the bottom of the case",
          condition: "Good, charges fine",
          extra: 'The right earbud has a small "L" sticker.',
          status: "Pending", date: new Date(Date.now() - 3600e3).toISOString(),
        },
        {
          id: "cl-seed-1", itemId: "it-seed-5", claimantId: "weijian", finderId: "aisyah",
          marking: "Carved initial “W” on the wooden handle",
          condition: "Good condition, umbrella opens smoothly",
          extra: "I bought it at the campus bookstore last semester.",
          status: "Pending", date: new Date().toISOString(),
        },
      ],
      handovers: [
        {
          id: "hv-seed-1", itemId: "it-seed-6", claimantId: "farah", finderId: "aisyah",
          location: "Sports Centre reception", status: "Completed",
          finderConfirmed: true, claimantConfirmed: true,
          rewardShown: true, date: new Date().toISOString(),
          chat: [
            { from: "farah", text: "Hi! I can collect it tomorrow at the reception.", at: new Date(Date.now() - 86400e3).toISOString() },
            { from: "aisyah", text: "Sure, I'll drop it off after my 2pm class.", at: new Date(Date.now() - 86400e3 + 3600e3).toISOString() },
          ],
        },
      ],
      notifications: [
        { id: "n1", text: "🤖 AI found a potential match for your “Casio Scientific Calculator” (94% similarity).", date: new Date(Date.now() - 3600e3).toISOString(), read: false, goto: "matches" },
        { id: "n2", text: "📝 Lim Wei Jian submitted a claim for your found “Black Umbrella”.", date: new Date(Date.now() - 7200e3).toISOString(), read: false, goto: "claims" },
        { id: "n3", text: "✅ Handover completed — the Wireless Earbuds were successfully returned. Thank you for helping!", date: new Date(Date.now() - 86400e3).toISOString(), read: true, goto: "claims" },
      ],
      suspicious: [],
    };
  },

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && Array.isArray(data.items)) return data;
      }
    } catch (e) { /* corrupted storage — reseed */ }
    const data = this.seed();
    this.save(data);
    return data;
  },

  save(data) {
    localStorage.setItem(this.KEY, JSON.stringify(data));
  },

  uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  },

  userName(id) {
    return (this.USERS[id] || {}).name || "Unknown student";
  },

  /* ---------- AI matcher (DEMO scoring rule) ---------- */

  matchScore(lost, found) {
    const reasons = [];
    let score = 0;

    if (lost.category === found.category) { score += 25; reasons.push(`Both items belong to ${lost.category}.`); }

    if (lost.colour && found.colour &&
        lost.colour.toLowerCase() === found.colour.toLowerCase()) {
      score += 20; reasons.push(`Similar colour (${lost.colour}).`);
    } else if (lost.colour && found.colour &&
               found.colour.toLowerCase().includes(lost.colour.toLowerCase().split(" ")[0])) {
      score += 10; reasons.push(`Partially similar colour (${lost.colour} / ${found.colour}).`);
    }

    if (lost.brand && found.brand &&
        lost.brand.toLowerCase() === found.brand.toLowerCase()) {
      score += 20; reasons.push(`Similar brand (${lost.brand}).`);
    }

    if (lost.model && found.model &&
        lost.model.toLowerCase() === found.model.toLowerCase()) {
      score += 15; reasons.push(`Matching model description (${lost.model}).`);
    } else if (lost.name.toLowerCase() === found.name.toLowerCase()) {
      score += 12; reasons.push("Very similar item names.");
    }

    if (lost.location === found.location) {
      score += 12; reasons.push(`Found within the same campus location (${lost.location}).`);
    }

    const days = Math.abs((Date.parse(lost.date) - Date.parse(found.date)) / 86400e3);
    if (days <= 3) {
      score += 8; reasons.push(`Reported within a similar time period (${Math.max(days, 0).toFixed(days < 1 ? 0 : 1)} day(s) apart).`);
    } else if (days <= 7) {
      score += 4; reasons.push(`Reported about a week apart (${Math.round(days)} days).`);
    }

    return { score: Math.min(100, score), reasons };
  },

  computeMatches(data) {
    const losts = data.items.filter((i) => i.kind === "lost" && !["Returned", "Closed"].includes(i.status));
    const founds = data.items.filter((i) => i.kind === "found" && !["Returned", "Closed"].includes(i.status));
    const matches = [];
    for (const lost of losts) {
      for (const found of founds) {
        if (lost.ownerId === found.ownerId) continue;
        const { score, reasons } = this.matchScore(lost, found);
        if (score >= 40) {
          matches.push({ id: lost.id + "~~" + found.id, lost, found, score, reasons });
        }
      }
    }
    return matches.sort((a, b) => b.score - a.score);
  },

  matchLevel(score) {
    if (score >= 85) return "high";
    if (score >= 60) return "medium";
    return "low";
  },

  statusBadge(status) {
    const cls = {
      "Lost": "lost", "Found": "found", "Potential Match": "potential-match",
      "Claim Pending": "claim-pending", "Verified": "verified",
      "Ready for Collection": "ready-for-collection", "Returned": "returned", "Closed": "closed",
    }[status] || "closed";
    return `<span class="lf-badge lf-badge--${cls}">${status}</span>`;
  },

  // Status progression used in the item details modal.
  STATUS_FLOW: ["Lost", "Found", "Potential Match", "Claim Pending", "Verified", "Ready for Collection", "Returned", "Closed"],

  photoHtml(item, cls) {
    if (item.photo) return `<img class="${cls}" src="${item.photo}" alt="${this.escape(item.name)}">`;
    return `<div class="${cls} lf-itemcard__photo--${item.kind}" role="img" aria-label="No photo available">${this.ICONS[item.category] || "📦"}</div>`;
  },

  escape(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  },

  fmtWhen(item) { return `${item.date} · ${item.time}`; },

  /* ---------- Boot ---------- */

  init() {
    this.data = this.load();
    this.buildNav();
    this.buildNotif();
    this.populateSelects();
    this.bindGlobal();
    this.bindLostForm();
    this.bindFoundForm();
    this.renderAll();

    // deep link: lost-found.html#matches
    const hash = (location.hash || "").replace("#", "");
    this.showView(this.TABS.some((t) => t.id === hash) ? hash : "overview");

    // rebuild the nav when the user switches language (main.js dispatches this)
    document.addEventListener("lang:changed", () => {
      this.buildNav();
      const badge = document.getElementById("lf-nav-badge");
      if (badge && typeof this.updateNavBadge === "function") this.updateNavBadge();
    });
  },

  buildNav() {
    const host = document.getElementById("lf-nav");
    const tr = (k) => (typeof t === "function" ? t(k) : this.TABS.find((x) => x.i18n === k)?.label || k);
    host.innerHTML = this.TABS.map((t2) =>
      `<button type="button" role="tab" class="lf-modnav__link" data-view="${t2.id}">${tr(t2.i18n)}` +
      `${t2.id === "matches" ? '<span class="lf-navbadge" id="lf-nav-badge" hidden>0</span>' : ""}</button>`
    ).join("");
    host.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => this.showView(btn.dataset.view));
    });
  },

  showView(name) {
    this.view = name;
    document.querySelectorAll("#lf-nav [data-view]").forEach((b) =>
      b.classList.toggle("is-active", b.dataset.view === name));
    document.querySelectorAll(".lf-view").forEach((v) =>
      v.classList.toggle("is-active", v.id === "lf-view-" + name));
    history.replaceState(null, "", "#" + name);
    this.renderAll();
    window.scrollTo({ top: 0 });
  },

  buildNotif() {
    const host = document.getElementById("lf-notif");
    host.innerHTML = `
      <button type="button" class="lf-notif__btn" id="lf-notif-btn" aria-label="Notifications">
        🔔<span class="lf-notif__count" id="lf-notif-count" hidden>0</span>
      </button>
      <div class="lf-notif__panel" id="lf-notif-panel" hidden>
        <div class="lf-notif__head">
          <strong>Notifications</strong>
          <button type="button" class="lf-notif__clear" id="lf-notif-clear">Mark all read</button>
        </div>
        <div id="lf-notif-list"></div>
        <p class="lf-notif__foot">Demonstration notifications stored in your browser.</p>
      </div>`;
    document.getElementById("lf-notif-btn").addEventListener("click", () => {
      const panel = document.getElementById("lf-notif-panel");
      panel.hidden = !panel.hidden;
      if (!panel.hidden) this.renderNotifs();
    });
    document.getElementById("lf-notif-clear").addEventListener("click", () => {
      this.data.notifications.forEach((n) => (n.read = true));
      this.save(this.data);
      this.renderNotifs();
    });
    host.addEventListener("click", (e) => {
      const item = e.target.closest("[data-notif-goto]");
      if (item) this.showView(item.dataset.notifGoto);
    });
  },

  renderNotifs() {
    const list = document.getElementById("lf-notif-list");
    const notifs = this.data.notifications;
    const unread = notifs.filter((n) => !n.read).length;
    const count = document.getElementById("lf-notif-count");
    count.hidden = unread === 0;
    count.textContent = unread;
    const badge = document.getElementById("lf-nav-badge");
    if (badge) {
      const matches = this.computeMatches(this.data).length;
      badge.hidden = matches === 0;
      badge.textContent = matches;
    }
    list.innerHTML = notifs.map((n) => `
      <div class="lf-notif-item ${n.read ? "" : "is-unread"}" data-notif-goto="${n.goto || "overview"}" role="button" tabindex="0">
        <span class="lf-notif-item__dot"></span>
        <div>
          <p class="lf-notif-item__text">${this.escape(n.text)}</p>
          <p class="lf-notif-item__date">${new Date(n.date).toLocaleString()}</p>
        </div>
      </div>`).join("") || `<p class="lf-notif-empty">No notifications yet.</p>`;
    list.querySelectorAll("[data-notif-goto]").forEach((el) => {
      el.addEventListener("click", () => {
        const n = notifs.find((x) => x.goto === el.dataset.notifGoto);
        if (n) n.read = true;
        this.save(this.data);
        document.getElementById("lf-notif-panel").hidden = true;
        this.showView(el.dataset.notifGoto);
      });
    });
  },

  notify(text, goto) {
    this.data.notifications.unshift({ id: this.uid("n"), text, date: new Date().toISOString(), read: false, goto });
    this.save(this.data);
    this.renderNotifs();
  },

  populateSelects() {
    const catHtml = this.CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join("");
    const locHtml = this.LOCATIONS.map((l) => `<option value="${l}">${l}</option>`).join("");
    document.getElementById("lf-lost-category").insertAdjacentHTML("beforeend", catHtml);
    document.getElementById("lf-found-category").insertAdjacentHTML("beforeend", catHtml);
    document.getElementById("lf-lost-location").insertAdjacentHTML("beforeend", locHtml);
    document.getElementById("lf-found-location").insertAdjacentHTML("beforeend", locHtml);
    document.getElementById("lf-filter-category").insertAdjacentHTML("beforeend", catHtml);
    document.getElementById("lf-filter-location").insertAdjacentHTML("beforeend", locHtml);
    document.getElementById("lf-filter-status").insertAdjacentHTML("beforeend",
      this.STATUSES.map((s) => `<option value="${s}">${s}</option>`).join(""));
  },

  /* ---------- Global bindings ---------- */

  bindGlobal() {
    document.querySelectorAll("[data-goto]").forEach((b) =>
      b.addEventListener("click", () => this.showView(b.dataset.goto)));

    // Browse controls
    ["lf-search", "lf-filter-category", "lf-filter-location", "lf-filter-date", "lf-filter-status", "lf-sort"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => this.renderBrowse());
    });
    document.querySelectorAll("#lf-view-browse [data-kind]").forEach((b) =>
      b.addEventListener("click", () => {
        this.browseKind = b.dataset.kind;
        document.querySelectorAll("#lf-view-browse [data-kind]").forEach((x) => x.classList.toggle("is-active", x === b));
        this.renderBrowse();
      }));

    // Modal close
    document.getElementById("lf-modal").addEventListener("click", (e) => {
      if (e.target === e.currentTarget || e.target.closest("[data-lf-close]")) this.closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !document.getElementById("lf-modal").hidden) this.closeModal();
    });

    this.browseKind = "all";
  },

  /* ---------- Image upload widgets ---------- */

  bindUpload(prefix, onPhoto) {
    const fileInput = document.getElementById(`lf-${prefix}-photo`);
    const dropBtn = document.getElementById(`lf-${prefix}-upload-btn`);
    const preview = document.getElementById(`lf-${prefix}-preview`);
    const img = document.getElementById(`lf-${prefix}-preview-img`);

    const show = (dataUrl) => {
      img.src = dataUrl;
      preview.hidden = false;
      dropBtn.hidden = true;
    };
    const clear = () => {
      fileInput.value = "";
      img.removeAttribute("src");
      preview.hidden = true;
      dropBtn.hidden = false;
    };

    dropBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      const file = fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        show(reader.result);
        if (onPhoto) onPhoto(file.name);
      };
      reader.readAsDataURL(file);
    });
    document.getElementById(`lf-${prefix}-replace`).addEventListener("click", () => fileInput.click());
    document.getElementById(`lf-${prefix}-remove`).addEventListener("click", clear);
    return { get: () => (preview.hidden ? null : img.src), clear };
  },

  /* ---------- Lost report form ---------- */

  bindLostForm() {
    this.lostUpload = this.bindUpload("lost", (fileName) => this.autoFillFromPhoto("lost", fileName));
    document.getElementById("lf-lost-clear").addEventListener("click", () => this.resetLostForm(true));

    document.getElementById("lf-form-lost").addEventListener("submit", (e) => {
      e.preventDefault();
      const err = document.getElementById("lf-lost-err");
      const required = [
        ["lf-lost-name", "Item name"],
        ["lf-lost-category", "Category"],
        ["lf-lost-colour", "Colour"],
        ["lf-lost-date", "Lost date"],
        ["lf-lost-time", "Lost time"],
        ["lf-lost-location", "Last known location"],
      ];
      const missing = [];
      let firstInvalid = null;
      required.forEach(([id, label]) => {
        const el = document.getElementById(id);
        const bad = !el.value.trim();
        el.closest(".lf-field").classList.toggle("is-invalid", bad);
        if (bad) { missing.push(label); firstInvalid ||= el; }
      });
      err.hidden = missing.length === 0;
      if (missing.length) {
        err.textContent = "Please fill in the required fields: " + missing.join(", ") + ".";
        firstInvalid.focus();
        return;
      }

      const val = (id) => document.getElementById(id).value.trim();
      const item = {
        id: this.uid("it"),
        kind: "lost",
        ownerId: "me",
        name: val("lf-lost-name"),
        brand: val("lf-lost-brand"),
        model: val("lf-lost-model"),
        category: val("lf-lost-category"),
        colour: val("lf-lost-colour"),
        desc: val("lf-lost-desc"),
        chars: val("lf-lost-chars"),
        photo: this.lostUpload.get(),
        date: val("lf-lost-date"),
        time: val("lf-lost-time"),
        location: val("lf-lost-location"),
        collection: null,
        verify: null,
        status: "Lost",
      };
      this.data.items.unshift(item);
      // Newly submitted lost reports enter "Potential Match" if the demo
      // matcher finds any candidate at ≥60%.
      const best = this.computeMatches(this.data).filter((m) => m.lost.id === item.id)[0];
      if (best && best.score >= 60) item.status = "Potential Match";
      this.save(this.data);

      this.resetLostForm(false);
      showToast(`✅ Lost report submitted for “${item.name}”.`);
      this.notify(`🔎 Your lost report “${item.name}” was submitted.`, "my-reports");
      if (best) {
        this.notify(`🤖 AI found a possible match for your “${item.name}” (${best.score}% similarity). Open AI Matches to review it.`, "matches");
      }

      // Smart Borrowing recommendation (Module 1 → Module 2 bridge, demo)
      this.renderBorrowReco(item);
    });
  },

  resetLostForm(showToastMsg) {
    document.getElementById("lf-form-lost").reset();
    this.lostUpload.clear();
    document.getElementById("lf-lost-err").hidden = true;
    document.querySelectorAll("#lf-form-lost .lf-field").forEach((f) => f.classList.remove("is-invalid"));
    document.getElementById("lf-borrow-reco").hidden = true;
    if (showToastMsg) showToast("Lost report form cleared.");
  },

  /* ---------- Found report form ---------- */

  bindFoundForm() {
    this.foundUpload = this.bindUpload("found", (fileName) => this.autoFillFromPhoto("found", fileName));
    document.getElementById("lf-found-clear").addEventListener("click", () => this.resetFoundForm(true));

    document.getElementById("lf-form-found").addEventListener("submit", (e) => {
      e.preventDefault();
      const err = document.getElementById("lf-found-err");
      const required = [
        ["lf-found-name", "Item name"],
        ["lf-found-category", "Category"],
        ["lf-found-date", "Found date"],
        ["lf-found-time", "Found time"],
        ["lf-found-location", "Found location"],
        ["lf-found-collection", "Collection location"],
        ["lf-found-verify", "Hidden ownership verification details"],
      ];
      const missing = [];
      let firstInvalid = null;
      required.forEach(([id, label]) => {
        const el = document.getElementById(id);
        const bad = !el.value.trim();
        el.closest(".lf-field").classList.toggle("is-invalid", bad);
        if (bad) { missing.push(label); firstInvalid ||= el; }
      });
      err.hidden = missing.length === 0;
      if (missing.length) {
        err.textContent = "Please fill in the required fields: " + missing.join(", ") + ".";
        firstInvalid.focus();
        return;
      }

      const val = (id) => document.getElementById(id).value.trim();
      const item = {
        id: this.uid("it"),
        kind: "found",
        ownerId: "me",
        name: val("lf-found-name"),
        brand: val("lf-found-brand"),
        model: "",
        category: val("lf-found-category"),
        colour: val("lf-found-colour"),
        desc: val("lf-found-desc"),
        chars: null,
        photo: this.foundUpload.get(),
        date: val("lf-found-date"),
        time: val("lf-found-time"),
        location: val("lf-found-location"),
        collection: val("lf-found-collection"),
        verify: val("lf-found-verify"),
        status: "Found",
      };
      this.data.items.unshift(item);
      const best = this.computeMatches(this.data).filter((m) => m.found.id === item.id)[0];
      if (best && best.score >= 60) item.status = "Potential Match";
      this.save(this.data);

      this.resetFoundForm(false);
      showToast(`✅ Found report submitted for “${item.name}”.`);
      this.notify(`📦 Your found report “${item.name}” was submitted.`, "my-reports");
      if (best) {
        this.notify(`🤖 AI matched your found “${item.name}” with a lost report (${best.score}% similarity). Open AI Matches to review it.`, "matches");
      }
      this.renderAll();
    });
  },

  resetFoundForm(showToastMsg) {
    document.getElementById("lf-form-found").reset();
    this.foundUpload.clear();
    document.getElementById("lf-found-err").hidden = true;
    document.querySelectorAll("#lf-form-found .lf-field").forEach((f) => f.classList.remove("is-invalid"));
    if (showToastMsg) showToast("Found report form cleared.");
  },

  /* ---------- AI Auto-Fill from photo (DEMO) ----------
   * Module 1 §11: after a photo upload, AI identifies category, colour and
   * likely brand. Demo rule: infer from the image filename only — no real AI
   * vision model is connected. It never overwrites a field the user already
   * filled in; it only fills empty fields.
   */
  AUTO_FILL_HINTS: [
    { re: /calc|casio|fx-?\d/i, category: "Electronics", colour: "Black", brand: "Casio" },
    { re: /phone|iphone|samsung|pixel/i, category: "Electronics", colour: "Black", brand: "" },
    { re: /charg|cable|adapter|powerbank|power-bank|usb/i, category: "Electronics", colour: "White", brand: "" },
    { re: /earbud|earphone|airpod|headphone/i, category: "Electronics", colour: "White", brand: "Anker" },
    { re: /umbrella/i, category: "Personal Belongings", colour: "Black", brand: "" },
    { re: /wallet|purse/i, category: "Personal Belongings", colour: "Brown", brand: "" },
    { re: /key/i, category: "Personal Belongings", colour: "Silver", brand: "" },
    { re: /bag|backpack|tote/i, category: "Personal Belongings", colour: "Black", brand: "" },
    { re: /jacket|hoodie|cap|hat|watch|glass/i, category: "Clothing & Accessories", colour: "Black", brand: "" },
    { re: /card|id-?card|license|licence/i, category: "Documents", colour: "Blue", brand: "" },
    { re: /book|notebook|textbook|file/i, category: "Documents", colour: "", brand: "" },
    { re: /pen|pencil|ruler|calculator-watch/i, category: "Stationery", colour: "Blue", brand: "" },
    { re: /bottle|tumbler|flask/i, category: "Personal Belongings", colour: "Mint green", brand: "Hydro Flask" },
    { re: /racket|ball|shuttle|glove/i, category: "Sports Equipment", colour: "", brand: "" },
  ],

  autoFillFromPhoto(prefix, fileName) {
    const hint = this.AUTO_FILL_HINTS.find((h) => h.re.test(fileName || ""));
    if (!hint) {
      showToast("📷 Photo added. AI auto-fill found no recognisable item in this demo — please fill the details manually.");
      return;
    }
    const setIfEmpty = (id, value) => {
      const el = document.getElementById(`lf-${prefix}-${id}`);
      if (!el || !value || el.value.trim()) return;
      el.value = value;
      const field = el.closest(".lf-field");
      if (field) {
        field.classList.add("is-ai-filled");
        setTimeout(() => field.classList.remove("is-ai-filled"), 2400);
      }
    };
    setIfEmpty("category", hint.category);
    setIfEmpty("colour", hint.colour);
    setIfEmpty("brand", hint.brand);
    showToast(`📷 Photo added — AI (demo) pre-filled category${hint.colour ? ", colour" : ""}${hint.brand ? ", likely brand" : ""}. Please check and adjust.`);
  },

  /* ---------- Smart Borrowing recommendation (demo bridge) ---------- */

  renderBorrowReco(lostItem) {
    const host = document.getElementById("lf-borrow-reco");
    if (!host) return;
    // Demo logic: pick a matching borrowable item by category keywords.
    const keywordMap = {
      "Electronics": "calculator",
      "Stationery": "calculator",
      "Sports Equipment": "umbrella",
      "Personal Belongings": "umbrella",
      "Others": "calculator",
    };
    const keyword = keywordMap[lostItem.category] || "calculator";
    const reco = {
      "calculator": { icon: "🧮", name: "Casio FX-991EX Scientific Calculator", meta: "Electronics · Available now · Residential College A" },
      "umbrella": { icon: "☂️", name: "Compact Umbrella", meta: "Personal Belongings · Available now · Student Centre" },
    }[keyword];

    host.innerHTML = `
      <div class="lf-borrowreco">
        <div class="lf-borrowreco__img">${reco.icon}</div>
        <div class="lf-borrowreco__body">
          <h3>Your “${this.escape(lostItem.name)}” has not been recovered yet. Need one urgently?</h3>
          <p>Check available replacements from nearby students on Smart Borrowing (demonstration recommendation).</p>
          <p><strong>Recommended:</strong> ${reco.name} — ${reco.meta}</p>
          <button type="button" class="btn-primary" id="lf-goto-borrow">View in Smart Borrowing</button>
        </div>
      </div>`;
    host.hidden = false;
    document.getElementById("lf-goto-borrow").addEventListener("click", () => {
      // Pass the search keyword through the URL; the existing borrowing
      // JavaScript is untouched (it simply ignores unknown query params).
      location.href = `quick-borrow.html?search=${encodeURIComponent(keyword)}`;
    });
  },

  /* ---------- Browse ---------- */

  renderBrowse() {
    const q = document.getElementById("lf-search").value.trim().toLowerCase();
    const cat = document.getElementById("lf-filter-category").value;
    const loc = document.getElementById("lf-filter-location").value;
    const date = document.getElementById("lf-filter-date").value;
    const status = document.getElementById("lf-filter-status").value;
    const sort = document.getElementById("lf-sort").value;

    const matchScores = {};
    this.computeMatches(this.data).forEach((m) => {
      matchScores[m.lost.id] = Math.max(matchScores[m.lost.id] || 0, m.score);
      matchScores[m.found.id] = Math.max(matchScores[m.found.id] || 0, m.score);
    });

    let items = this.data.items.filter((i) => {
      if (this.browseKind !== "all" && i.kind !== this.browseKind) return false;
      if (q && !i.name.toLowerCase().includes(q)) return false;
      if (cat && i.category !== cat) return false;
      if (loc && i.location !== loc) return false;
      if (date && i.date !== date) return false;
      if (status && i.status !== status) return false;
      return true;
    });

    if (sort === "match") items.sort((a, b) => (matchScores[b.id] || 0) - (matchScores[a.id] || 0));
    else items.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)); // newest first

    document.getElementById("lf-browse-empty").hidden = items.length > 0;
    document.getElementById("lf-browse-list").innerHTML = items.map((i) => this.itemCard(i, matchScores[i.id])).join("");
    this.bindItemCardActions("lf-browse-list");
  },

  itemCard(item, matchScore) {
    const mine = item.ownerId === "me";
    return `
      <article class="lf-itemcard">
        ${this.photoHtml(item, "lf-itemcard__photo")}
        <div class="lf-itemcard__body">
          <div class="lf-itemcard__top">
            <h3 class="lf-itemcard__name" title="${this.escape(item.name)}">${this.escape(item.name)}</h3>
            ${this.statusBadge(item.status)}
          </div>
          <p class="lf-itemcard__meta">${item.kind === "lost" ? "❌ Lost" : "✅ Found"} · ${this.escape(item.category)} · ${this.escape(item.colour || "—")}</p>
          <p class="lf-itemcard__meta">${item.brand ? "Brand: " + this.escape(item.brand) + " · " : ""}📍 ${this.escape(item.location)}</p>
          <p class="lf-itemcard__meta">🗓 ${this.fmtWhen(item)} · by ${this.escape(this.userName(item.ownerId))}</p>
          ${matchScore ? `<p class="lf-itemcard__meta"><strong style="color:var(--lf-purple)">🤖 AI similarity: ${matchScore}%</strong></p>` : ""}
          <div class="lf-itemcard__actions">
            <button type="button" class="btn-secondary btn-small" data-detail="${item.id}">View Details</button>
            ${mine ? `<button type="button" class="lf-btn-ghost lf-btn-ghost--small btn-small" data-edit="${item.id}">Edit</button>
                      <button type="button" class="lf-btn-danger lf-btn-danger--small" data-delete="${item.id}">Delete</button>` : ""}
          </div>
        </div>
      </article>`;
  },

  bindItemCardActions(containerId) {
    const host = document.getElementById(containerId);
    host.querySelectorAll("[data-detail]").forEach((b) =>
      b.addEventListener("click", () => this.openDetail(b.dataset.detail)));
    host.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () => this.openEdit(b.dataset.edit)));
    host.querySelectorAll("[data-delete]").forEach((b) =>
      b.addEventListener("click", () => this.confirmDelete(b.dataset.delete)));
  },

  /* ---------- Item details modal ---------- */

  openDetail(id) {
    const item = this.data.items.find((i) => i.id === id);
    if (!item) return;

    const flowIdx = this.STATUS_FLOW.indexOf(item.status);
    const flowHtml = this.STATUS_FLOW.map((s, idx) => {
      const reached = item.status === "Lost" && item.kind === "lost" && s === "Lost";
      const done = idx <= flowIdx || (reached);
      const colour = done ? "color:var(--brand-deep);font-weight:700" : "color:var(--ink-soft);opacity:.65";
      return `<span style="${colour}">${idx < flowIdx && !reached ? "✓ " : ""}${s}</span>`;
    }).join('<span style="color:var(--ink-soft)"> → </span>');

    const isFound = item.kind === "found";
    const mine = item.ownerId === "me";
    const canClaim = isFound && !mine && !["Returned", "Closed"].includes(item.status);
    const claims = this.data.claims.filter((c) => c.itemId === item.id);

    this.openModal(`
      <h3>${isFound ? "✅ Found" : "❌ Lost"}: ${this.escape(item.name)} ${this.statusBadge(item.status)}</h3>
      ${item.photo ? `<img class="lf-modal__img" src="${item.photo}" alt="Item photo">` : ""}
      <dl class="lf-detailgrid">
        <div><dt>Category</dt><dd>${this.escape(item.category)}</dd></div>
        <div><dt>Colour</dt><dd>${this.escape(item.colour || "—")}</dd></div>
        <div><dt>Brand</dt><dd>${this.escape(item.brand || "—")}</dd></div>
        <div><dt>Model</dt><dd>${this.escape(item.model || "—")}</dd></div>
        <div><dt>${isFound ? "Found" : "Lost"} date &amp; time</dt><dd>${this.fmtWhen(item)}</dd></div>
        <div><dt>${isFound ? "Found" : "Last known"} location</dt><dd>${this.escape(item.location)}</dd></div>
        ${isFound ? `<div><dt>Collection location</dt><dd>${this.escape(item.collection)}</dd></div>` : ""}
        <div class="lf-detailgrid__full"><dt>Reported by</dt><dd>${this.escape(this.userName(item.ownerId))}${mine ? " (you)" : ""}</dd></div>
        ${item.desc ? `<div class="lf-detailgrid__full"><dt>Description</dt><dd>${this.escape(item.desc)}</dd></div>` : ""}
        ${item.chars ? `<div class="lf-detailgrid__full"><dt>Identifying characteristics</dt><dd>${this.escape(item.chars)}</dd></div>` : ""}
      </dl>
      <div class="lf-verifybox" style="background:var(--brand-soft);border-color:var(--line)">
        <strong>Status progression</strong>
        <p style="margin:0;font-size:.82rem">${flowHtml}</p>
      </div>
      ${canClaim ? `
        <div class="lf-verifybox">
          <strong>Think this is yours?</strong>
          Submit a claim. You'll be asked to describe hidden ownership details from memory —
          these are never shown before you submit.
          <button type="button" class="btn-primary" style="margin-top:10px" data-claim="${item.id}">Submit Claim</button>
        </div>` : ""}
      ${mine && claims.length ? `
        <div class="lf-claimreview">
          <h5>Incoming claims (${claims.length}) — finder view</h5>
          ${mine && item.verify ? `
            <div class="lf-verifybox" style="margin-bottom:10px">
              <strong>🔒 Hidden Detail Verification</strong>
              <p style="margin:0;font-size:.82rem">Compare the claimant's answers against the hidden details you recorded:
                “${this.escape(item.verify)}” (only you can see this).</p>
            </div>` : ""}
          ${claims.map((c) => `
            <p><strong>${this.escape(this.userName(c.claimantId))}</strong> · ${this.statusBadge(c.status)}</p>
            <p>Marking described: “${this.escape(c.marking)}”</p>
            <p>Condition: “${this.escape(c.condition)}”</p>
            <p>Extra evidence: “${this.escape(c.extra || "—")}”</p>
            ${c.status === "Pending" ? `
              <div class="lf-claimreview__actions">
                <button type="button" class="btn-primary btn-small" data-accept-claim="${c.id}">Accept</button>
                <button type="button" class="lf-btn-danger lf-btn-danger--small" data-reject-claim="${c.id}">Reject</button>
                <button type="button" class="lf-btn-ghost btn-small" data-suspect="${c.id}">🚩 Report suspicious</button>
              </div>` : ""}
          `).join("")}
        </div>` : ""}
      <div class="modal__actions">
        <button type="button" class="btn-secondary" data-lf-close>Close</button>
      </div>`);

    const claimBtn = this.modalEl.querySelector("[data-claim]");
    if (claimBtn) claimBtn.addEventListener("click", () => this.openClaimForm(claimBtn.dataset.claim));
    this.modalEl.querySelectorAll("[data-accept-claim]").forEach((b) =>
      b.addEventListener("click", () => this.acceptClaim(b.dataset.acceptClaim)));
    this.modalEl.querySelectorAll("[data-reject-claim]").forEach((b) =>
      b.addEventListener("click", () => this.rejectClaim(b.dataset.rejectClaim)));
    this.modalEl.querySelectorAll("[data-suspect]").forEach((b) =>
      b.addEventListener("click", () => this.openSuspiciousForm(b.dataset.suspect)));
  },

  /* ---------- Claim workflow ---------- */

  openClaimForm(itemId) {
    const item = this.data.items.find((i) => i.id === itemId);
    if (!item) return;
    this.openModal(`
      <h3>Submit a claim for “${this.escape(item.name)}”</h3>
      <p class="lf-finenote" style="padding:0">Answer the verification questions from memory.
        The finder's hidden details are not shown — they will be compared after you submit.</p>
      <form id="lf-claim-form" class="lf-form" style="padding:0" novalidate>
        <p class="lf-form__err" id="lf-claim-err" hidden></p>
        <label class="lf-field">1. What is the unique marking on the item? <em>*</em>
          <textarea class="lf-input" id="lf-claim-marking" rows="2" maxlength="300" placeholder="e.g. a scratch, sticker or engraving you remember"></textarea>
        </label>
        <label class="lf-field" style="margin-top:10px">2. What is the approximate condition of the item? <em>*</em>
          <textarea class="lf-input" id="lf-claim-condition" rows="2" maxlength="300" placeholder="e.g. good condition, slight wear on the corners"></textarea>
        </label>
        <label class="lf-field" style="margin-top:10px">3. Can you describe another hidden characteristic? <em>*</em>
          <textarea class="lf-input" id="lf-claim-extra" rows="2" maxlength="300" placeholder="e.g. something inside the case, a personal note"></textarea>
        </label>
        <div class="modal__actions">
          <button type="button" class="btn-secondary" data-lf-close>Cancel</button>
          <button type="submit" class="btn-primary">Submit Claim for Review</button>
        </div>
      </form>`);

    document.getElementById("lf-claim-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fields = [["lf-claim-marking", "Unique marking"], ["lf-claim-condition", "Condition"], ["lf-claim-extra", "Hidden characteristic"]];
      const missing = fields.filter(([id]) => !document.getElementById(id).value.trim()).map(([, l]) => l);
      const err = document.getElementById("lf-claim-err");
      err.hidden = missing.length === 0;
      if (missing.length) {
        err.textContent = "Please answer all verification questions: " + missing.join(", ") + ".";
        return;
      }
      const claim = {
        id: this.uid("cl"),
        itemId,
        claimantId: "me",
        finderId: item.ownerId,
        marking: document.getElementById("lf-claim-marking").value.trim(),
        condition: document.getElementById("lf-claim-condition").value.trim(),
        extra: document.getElementById("lf-claim-extra").value.trim(),
        status: "Pending",
        date: new Date().toISOString(),
      };
      this.data.claims.unshift(claim);
      item.status = "Claim Pending";
      this.save(this.data);
      this.closeModal();
      showToast("📨 Claim submitted — awaiting the finder's review.");
      this.notify(`📝 You submitted a claim for the found “${item.name}”.`, "claims");
      if (item.ownerId !== "me") {
        this.notify(`📝 ${this.userName("me")} submitted a claim for your found “${item.name}”. Review it in Claim Requests.`, "claims");
      }
    });
  },

  acceptClaim(claimId) {
    const claim = this.data.claims.find((c) => c.id === claimId);
    const item = this.data.items.find((i) => i.id === claim.itemId);
    claim.status = "Accepted";
    item.status = "Ready for Collection";
    this.data.handovers.unshift({
      id: this.uid("hv"),
      itemId: item.id,
      claimantId: claim.claimantId,
      finderId: claim.finderId,
      location: item.collection || item.location,
      status: "Awaiting Confirmation",
      finderConfirmed: false,
      claimantConfirmed: false,
      rewardShown: false,
      date: new Date().toISOString(),
      chat: [],
    });
    this.save(this.data);
    this.closeModal();
    showToast("✅ Claim accepted — handover created. Item is Ready for Collection.");
    this.notify(`🤝 Your claim for “${item.name}” was accepted. Arrange the handover in Claim Requests.`, "claims");
    this.notify(`🤝 A claim was accepted for “${item.name}”. Handover created.`, "claims");
    this.renderAll();
  },

  rejectClaim(claimId) {
    const claim = this.data.claims.find((c) => c.id === claimId);
    const item = this.data.items.find((i) => i.id === claim.itemId);
    claim.status = "Rejected";
    if (item.status === "Claim Pending") item.status = "Found";
    this.save(this.data);
    this.closeModal();
    showToast("Claim rejected.");
    this.notify(`❌ Your claim for “${item.name}” was rejected by the finder.`, "claims");
    this.notify(`❌ A claim was rejected for “${item.name}”.`, "claims");
    this.renderAll();
  },

  /* ---------- Handover ---------- */

  handoverCard(hv) {
    const item = this.data.items.find((i) => i.id === hv.itemId);
    const mineFinder = hv.finderId === "me";
    const mineClaimant = hv.claimantId === "me";
    const bothDone = hv.finderConfirmed && hv.claimantConfirmed;
    const chatLog = (hv.chat || []).map((m) => `
      <div class="lf-chat__msg ${m.from === "me" ? "lf-chat__msg--me" : "lf-chat__msg--them"}">
        <strong style="font-size:.74rem">${this.escape(this.userName(m.from))}</strong>
        ${this.escape(m.text)}
        <time>${new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
      </div>`).join("");

    return `
      <div class="lf-handover" data-hv="${hv.id}">
        <div class="lf-handover__head">
          <h3>🤝 Handover: ${item ? this.escape(item.name) : "Item"}</h3>
          ${this.statusBadge(hv.status === "Completed" ? "Returned" : hv.status)}
        </div>
        <div class="lf-handover__people">
          <div class="lf-handover__person"><h4>Claimant</h4><p>${this.escape(this.userName(hv.claimantId))}${mineClaimant ? " (you)" : ""}</p></div>
          <div class="lf-handover__person"><h4>Finder</h4><p>${this.escape(this.userName(hv.finderId))}${mineFinder ? " (you)" : ""}</p></div>
        </div>
        <p class="lf-handover__loc">📍 Agreed collection location: <strong>${this.escape(hv.location)}</strong></p>
        ${!bothDone && (mineFinder || mineClaimant) ? `
          <div class="lf-confirmrow">
            <button type="button" class="btn-primary" data-hv-confirm="${hv.id}" data-role="${mineFinder ? "finder" : "claimant"}"
              ${mineFinder && hv.finderConfirmed || mineClaimant && hv.claimantConfirmed ? "disabled" : ""}>
              ${mineFinder && hv.finderConfirmed ? "✔ You confirmed handover" : mineClaimant && hv.claimantConfirmed ? "✔ You confirmed handover" : "Confirm I received / handed over the item"}
            </button>
            <span class="lf-confirmok">
              Finder: ${hv.finderConfirmed ? "✔ confirmed" : "⏳ pending"} · Claimant: ${hv.claimantConfirmed ? "✔ confirmed" : "⏳ pending"}
            </span>
          </div>` : bothDone ? `
          <p class="lf-confirmok">✅ Both parties confirmed — item marked as <strong>Returned</strong>.</p>` : ""}
        <div class="lf-chat">
          <div class="lf-chat__log" id="lf-chat-${hv.id}">${chatLog || '<p class="lf-notif-empty">No messages yet. Say hello!</p>'}</div>
          <div class="lf-chat__row">
            <input type="text" class="lf-input" placeholder="Type a demonstration message…" data-hv-chat="${hv.id}" aria-label="Chat message">
            <button type="button" class="btn-secondary btn-small" data-hv-send="${hv.id}">Send</button>
          </div>
        </div>
        <p class="lf-finenote" style="padding:0">Demonstration chat — messages are stored in your browser only.</p>
      </div>`;
  },

  bindHandoverActions(host) {
    host.querySelectorAll("[data-hv-confirm]").forEach((b) =>
      b.addEventListener("click", () => this.confirmHandover(b.dataset.hvConfirm, b.dataset.role)));
    host.querySelectorAll("[data-hv-send]").forEach((b) =>
      b.addEventListener("click", () => this.sendChat(b.dataset.hvSend)));
    host.querySelectorAll("[data-hv-chat]").forEach((inp) =>
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") this.sendChat(inp.dataset.hvChat);
      }));
  },

  confirmHandover(hvId, role) {
    const hv = this.data.handovers.find((h) => h.id === hvId);
    const item = this.data.items.find((i) => i.id === hv.itemId);
    if (role === "finder") hv.finderConfirmed = true;
    if (role === "claimant") hv.claimantConfirmed = true;

    if (hv.finderConfirmed && hv.claimantConfirmed) {
      hv.status = "Completed";
      item.status = "Returned";
      this.save(this.data);
      showToast("🎉 Both parties confirmed — item successfully returned!");
      this.notify(`🎉 “${item.name}” was successfully returned to its owner.`, "overview");
      // Demo reward notification for the finder. Integration point: call
      // Store.awardIfNew("lf-return-" + item.id, 20, reason, "lostfound")
      // here once Module 3 cross-module wiring is approved.
      if (!hv.rewardShown && hv.finderId === "me") {
        hv.rewardShown = true;
        this.openModal(`
          <div class="lf-successbox">
            <div class="lf-successbox__icon">🎁</div>
            <h3>Reward earned!</h3>
            <p>Thank you for returning “${this.escape(item.name)}”.</p>
            <p><strong style="color:var(--gold)">+20 reward points (demonstration)</strong></p>
            <p class="lf-finenote" style="padding:0">Demonstration notification — in the full system the finder's
              reward points would be credited through the Module 3 Reward Point System.</p>
            <div class="modal__actions"><button type="button" class="btn-primary" data-lf-close>Great!</button></div>
          </div>`);
      }
    } else {
      this.save(this.data);
      showToast("Confirmation saved — waiting for the other party.");
    }
    this.renderAll();
  },

  sendChat(hvId) {
    const hv = this.data.handovers.find((h) => h.id === hvId);
    const input = document.querySelector(`[data-hv-chat="${hvId}"]`);
    const text = input.value.trim();
    if (!text) return;
    hv.chat = hv.chat || [];
    hv.chat.push({ from: "me", text, at: new Date().toISOString() });
    this.save(this.data);
    input.value = "";

    // Demo auto-reply from the other party so the chat feels alive.
    const other = hv.finderId === "me" ? hv.claimantId : hv.finderId;
    setTimeout(() => {
      hv.chat.push({
        from: other,
        text: ["See you at the collection point!", "Sure — what time works for you?", "Thanks! I'll bring my student ID."][Math.floor(Math.random() * 3)],
        at: new Date().toISOString(),
      });
      this.save(this.data);
      this.renderAll();
    }, 900);
    this.renderAll();
  },

  /* ---------- Suspicious claim reporting ---------- */

  openSuspiciousForm(claimId) {
    this.openModal(`
      <h3>🚩 Report a suspicious claim</h3>
      <p class="lf-finenote" style="padding:0">Reports are reviewed by the campus Lost &amp; Found team.
        Do not include personal contact information or identification numbers.</p>
      <form id="lf-suspect-form" class="lf-form" style="padding:0" novalidate>
        <label class="lf-field">Reason <em>*</em>
          <select class="lf-input" id="lf-suspect-reason">
            <option value="">Select a reason…</option>
            <option>Claim answers clearly wrong</option>
            <option>Claimant behaves suspiciously in chat</option>
            <option>Duplicate claim from the same person</option>
            <option>Other (describe below)</option>
          </select>
        </label>
        <label class="lf-field" style="margin-top:10px">Description <em>*</em>
          <textarea class="lf-input" id="lf-suspect-desc" rows="3" maxlength="400" placeholder="Describe what happened…"></textarea>
        </label>
        <div class="modal__actions">
          <button type="button" class="btn-secondary" data-lf-close>Cancel</button>
          <button type="submit" class="lf-btn-danger">Submit Report</button>
        </div>
      </form>`);
    document.getElementById("lf-suspect-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const reason = document.getElementById("lf-suspect-reason").value;
      const desc = document.getElementById("lf-suspect-desc").value.trim();
      if (!reason || !desc) { showToast("Please select a reason and add a description."); return; }
      this.data.suspicious.unshift({ id: this.uid("sus"), claimId, reason, desc, date: new Date().toISOString() });
      this.save(this.data);
      this.closeModal();
      showToast("🚩 Report submitted. The campus team will review it. Thank you.");
    });
  },

  /* ---------- Edit / delete own reports ---------- */

  openEdit(id) {
    const item = this.data.items.find((i) => i.id === id);
    if (!item || item.ownerId !== "me") return;
    const isLost = item.kind === "lost";
    this.openModal(`
      <h3>Edit ${isLost ? "lost" : "found"} report</h3>
      <form id="lf-edit-form" class="lf-form" style="padding:0" novalidate>
        <p class="lf-form__err" id="lf-edit-err" hidden></p>
        <label class="lf-field">Item name <em>*</em>
          <input type="text" class="lf-input" id="lf-edit-name" maxlength="80" value="${this.escape(item.name)}">
        </label>
        <div class="lf-fieldgrid" style="margin-top:10px">
          <label class="lf-field">Category <em>*</em>
            <select class="lf-input" id="lf-edit-category">
              ${this.CATEGORIES.map((c) => `<option ${c === item.category ? "selected" : ""}>${c}</option>`).join("")}
            </select>
          </label>
          <label class="lf-field">Colour <span class="lf-opt">(optional)</span>
            <input type="text" class="lf-input" id="lf-edit-colour" maxlength="30" value="${this.escape(item.colour)}">
          </label>
          <label class="lf-field">${isLost ? "Lost" : "Found"} date <em>*</em>
            <input type="date" class="lf-input" id="lf-edit-date" value="${item.date}">
          </label>
          <label class="lf-field">${isLost ? "Lost" : "Found"} time <em>*</em>
            <input type="time" class="lf-input" id="lf-edit-time" value="${item.time}">
          </label>
          <label class="lf-field">Location <em>*</em>
            <select class="lf-input" id="lf-edit-location">
              ${this.LOCATIONS.map((l) => `<option ${l === item.location ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </label>
          ${!isLost ? `<label class="lf-field">Collection location <em>*</em>
            <input type="text" class="lf-input" id="lf-edit-collection" maxlength="80" value="${this.escape(item.collection || "")}"></label>` : ""}
        </div>
        <label class="lf-field" style="margin-top:10px">Description
          <textarea class="lf-input" id="lf-edit-desc" rows="3" maxlength="400">${this.escape(item.desc || "")}</textarea>
        </label>
        ${!isLost ? `<label class="lf-field" style="margin-top:10px">🔒 Hidden verification details (never public) <em>*</em>
          <input type="text" class="lf-input" id="lf-edit-verify" maxlength="200" value="${this.escape(item.verify || "")}"></label>` : ""}
        <div class="modal__actions">
          <button type="button" class="btn-secondary" data-lf-close>Cancel</button>
          <button type="submit" class="btn-primary">Save Changes</button>
        </div>
      </form>`);

    document.getElementById("lf-edit-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const req = isLost
        ? [["lf-edit-name"], ["lf-edit-category"], ["lf-edit-colour"], ["lf-edit-date"], ["lf-edit-time"], ["lf-edit-location"]]
        : [["lf-edit-name"], ["lf-edit-category"], ["lf-edit-date"], ["lf-edit-time"], ["lf-edit-location"], ["lf-edit-collection"], ["lf-edit-verify"]];
      const missing = req.filter(([id]) => !document.getElementById(id).value.trim()).length;
      if (missing) {
        document.getElementById("lf-edit-err").hidden = false;
        document.getElementById("lf-edit-err").textContent = "Please fill in all required fields.";
        return;
      }
      item.name = document.getElementById("lf-edit-name").value.trim();
      item.category = document.getElementById("lf-edit-category").value;
      item.colour = document.getElementById("lf-edit-colour").value.trim();
      item.date = document.getElementById("lf-edit-date").value;
      item.time = document.getElementById("lf-edit-time").value;
      item.location = document.getElementById("lf-edit-location").value;
      item.desc = document.getElementById("lf-edit-desc").value.trim();
      if (!isLost) {
        item.collection = document.getElementById("lf-edit-collection").value.trim();
        item.verify = document.getElementById("lf-edit-verify").value.trim();
      }
      this.save(this.data);
      this.closeModal();
      showToast("✏️ Report updated.");
    });
  },

  confirmDelete(id) {
    const item = this.data.items.find((i) => i.id === id);
    if (!item || item.ownerId !== "me") return;
    this.openModal(`
      <h3>Delete report?</h3>
      <p>“${this.escape(item.name)}” and its claims will be permanently removed from this browser demo.</p>
      <div class="modal__actions">
        <button type="button" class="btn-secondary" data-lf-close>Cancel</button>
        <button type="button" class="lf-btn-danger" id="lf-delete-confirm">Delete</button>
      </div>`);
    document.getElementById("lf-delete-confirm").addEventListener("click", () => {
      this.data.items = this.data.items.filter((i) => i.id !== id);
      this.data.claims = this.data.claims.filter((c) => c.itemId !== id);
      this.data.handovers = this.data.handovers.filter((h) => h.itemId !== id);
      this.save(this.data);
      this.closeModal();
      showToast("🗑 Report deleted.");
    });
  },

  /* ---------- Renderers ---------- */

  renderAll() {
    this.renderOverview();
    this.renderBrowse();
    this.renderMatches();
    this.renderMyReports();
    this.renderClaims();
    this.renderNotifs();
  },

  renderOverview() {
    const d = this.data;
    const matches = this.computeMatches(d);
    const pendingClaims = d.claims.filter((c) => c.status === "Pending").length;
    const returned = d.items.filter((i) => i.status === "Returned").length;

    const stat = (icon, value, label, cls) => `
      <div class="lf-stat lf-stat--${cls}">
        <div class="lf-stat__icon">${icon}</div>
        <div class="lf-stat__value">${value}</div>
        <p class="lf-stat__label">${label}</p>
      </div>`;
    document.getElementById("lf-stats").innerHTML =
      stat("❌", d.items.filter((i) => i.kind === "lost").length, "Total Lost Reports", "lost") +
      stat("✅", d.items.filter((i) => i.kind === "found").length, "Total Found Reports", "found") +
      stat("🤖", matches.length, "Potential Matches", "match") +
      stat("📝", pendingClaims, "Pending Claims", "claims") +
      stat("🎉", returned, "Successfully Returned", "returned");

    const mini = (item, extra) => `
      <li data-detail="${item.id}" role="button" tabindex="0">
        ${this.photoHtml(item, "lf-thumb")}
        <div class="lf-minilist__meta">
          <p class="lf-minilist__title">${this.escape(item.name)}</p>
          <p class="lf-minilist__sub">${this.escape(item.location)} · ${this.fmtWhen(item)}</p>
        </div>
        <div class="lf-minilist__side">${extra || this.statusBadge(item.status)}</div>
      </li>`;

    const recentLost = d.items.filter((i) => i.kind === "lost").sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 4);
    const recentFound = d.items.filter((i) => i.kind === "found").sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 4);
    document.getElementById("lf-recent-lost").innerHTML =
      recentLost.map((i) => mini(i)).join("") || `<li class="lf-empty-min">No lost reports yet.</li>`;
    document.getElementById("lf-recent-found").innerHTML =
      recentFound.map((i) => mini(i)).join("") || `<li class="lf-empty-min">No found reports yet.</li>`;

    document.getElementById("lf-overview-matches").innerHTML =
      matches.slice(0, 3).map((m) => mini(m.found,
        `<span class="lf-badge lf-badge--potential-match">${m.score}% match</span>`)).join("") ||
      `<li class="lf-empty-min">No potential matches yet. The demo matcher pairs lost &amp; found reports automatically.</li>`;

    // Heatmap: count lost reports per location (demo data).
    const counts = this.LOCATIONS.map((loc) => ({
      loc,
      n: d.items.filter((i) => i.location === loc && i.kind === "lost").length,
    }));
    const max = Math.max(...counts.map((c) => c.n), 1);
    document.getElementById("lf-heatmap").innerHTML = counts.map((c) => {
      const level = c.n === 0 ? 0 : Math.ceil((c.n / max) * 3);
      return `
        <div class="lf-heat lf-heat--level-${level}" title="${c.n} lost item report(s) in ${c.loc}">
          <span class="lf-heat__name">📍 ${c.loc}</span>
          <div class="lf-heat__bar"><span style="width:${Math.max((c.n / max) * 100, level ? 12 : 0)}%"></span></div>
          <span class="lf-heat__count">${c.n} lost report${c.n === 1 ? "" : "s"}</span>
        </div>`;
    }).join("");

    // Click handlers for mini rows
    ["lf-recent-lost", "lf-recent-found", "lf-overview-matches"].forEach((id) => {
      document.getElementById(id).querySelectorAll("[data-detail]").forEach((li) =>
        li.addEventListener("click", () => this.openDetail(li.dataset.detail)));
    });
  },

  renderMatches() {
    const matches = this.computeMatches(this.data);
    document.getElementById("lf-match-empty").hidden = matches.length > 0;
    const host = document.getElementById("lf-match-list");

    host.innerHTML = matches.map((m) => {
      const level = this.matchLevel(m.score);
      const labels = { high: "High Match", medium: "Medium Match", low: "Low Match" };
      const mine = m.lost.ownerId === "me" || m.found.ownerId === "me";
      return `
        <div class="lf-matchcard lf-matchcard--${level}">
          <div class="lf-matchcard__head">
            <h3>🤖 ${this.escape(m.lost.name)} ↔ ${this.escape(m.found.name)}</h3>
            <span class="lf-matchbadge lf-matchbadge--${level}">${labels[level]}</span>
          </div>
          <div class="lf-matchcard__grid">
            <div class="lf-matchcard__side">
              ${this.photoHtml(m.lost, "lf-thumb")}
              <div>
                <h4>❌ Lost report</h4>
                <p>${this.escape(m.lost.name)}</p>
                <p>${this.escape(m.lost.category)} · ${this.escape(m.lost.colour || "—")}</p>
                <p>📍 ${this.escape(m.lost.location)} · ${this.fmtWhen(m.lost)}</p>
                <p>by ${this.escape(this.userName(m.lost.ownerId))}</p>
              </div>
            </div>
            <div class="lf-matchcard__score">
              <div class="lf-matchcard__score-num lf-matchcard__score-num--${level}">${m.score}%</div>
              <div class="lf-scorebar"><span class="lf-scorebar__fill--${level}" style="width:${m.score}%"></span></div>
              <small style="color:var(--ink-soft)">similarity</small>
            </div>
            <div class="lf-matchcard__side">
              ${this.photoHtml(m.found, "lf-thumb")}
              <div>
                <h4>✅ Found report</h4>
                <p>${this.escape(m.found.name)}</p>
                <p>${this.escape(m.found.category)} · ${this.escape(m.found.colour || "—")}</p>
                <p>📍 ${this.escape(m.found.location)} · ${this.fmtWhen(m.found)}</p>
                <p>by ${this.escape(this.userName(m.found.ownerId))}</p>
              </div>
            </div>
          </div>
          <div class="lf-matchcard__reasons">
            <h5>AI matching reasons (demonstration logic)</h5>
            <ul>${m.reasons.map((r) => `<li>${this.escape(r)}</li>`).join("")}</ul>
          </div>
          <div class="lf-matchcard__actions">
            <button type="button" class="btn-secondary btn-small" data-m-lost="${m.lost.id}">View Lost Details</button>
            <button type="button" class="btn-secondary btn-small" data-m-found="${m.found.id}">View Found Details</button>
            ${m.found.ownerId !== "me" && !["Returned", "Closed"].includes(m.found.status)
              ? `<button type="button" class="btn-primary btn-small" data-m-claim="${m.found.id}">Submit Claim</button>` : ""}
          </div>
        </div>`;
    }).join("");

    host.querySelectorAll("[data-m-lost]").forEach((b) =>
      b.addEventListener("click", () => this.openDetail(b.dataset.mLost)));
    host.querySelectorAll("[data-m-found]").forEach((b) =>
      b.addEventListener("click", () => this.openDetail(b.dataset.mFound)));
    host.querySelectorAll("[data-m-claim]").forEach((b) =>
      b.addEventListener("click", () => this.openClaimForm(b.dataset.mClaim)));
  },

  renderMyReports() {
    const mine = this.data.items.filter((i) => i.ownerId === "me");
    const matchScores = {};
    this.computeMatches(this.data).forEach((m) => {
      matchScores[m.lost.id] = Math.max(matchScores[m.lost.id] || 0, m.score);
      matchScores[m.found.id] = Math.max(matchScores[m.found.id] || 0, m.score);
    });

    const myLost = mine.filter((i) => i.kind === "lost");
    const myFound = mine.filter((i) => i.kind === "found");
    document.getElementById("lf-my-lost").innerHTML =
      myLost.map((i) => this.itemCard(i, matchScores[i.id])).join("") ||
      `<div class="lf-empty" style="grid-column:1/-1"><div class="lf-empty__icon">🔎</div><h3>No lost items reported</h3><p>Use the Report Lost tab to create your first report.</p></div>`;
    document.getElementById("lf-my-found").innerHTML =
      myFound.map((i) => this.itemCard(i, matchScores[i.id])).join("") ||
      `<div class="lf-empty" style="grid-column:1/-1"><div class="lf-empty__icon">📦</div><h3>No found items reported</h3><p>Use the Report Found tab to post an item you discovered.</p></div>`;

    const myMatches = this.computeMatches(this.data).filter((m) => m.lost.ownerId === "me" || m.found.ownerId === "me");
    const row = (title, meta, side, detailId) => `
      <li data-detail="${detailId}" role="button" tabindex="0">
        <div class="lf-minilist__meta"><p class="lf-minilist__title">${title}</p><p class="lf-minilist__sub">${meta}</p></div>
        <div class="lf-minilist__side">${side}</div>
      </li>`;
    document.getElementById("lf-my-matches").innerHTML =
      myMatches.map((m) => row(
        `🤖 ${this.escape(m.lost.name)} ↔ ${this.escape(m.found.name)}`,
        `${this.escape(m.lost.location)} / ${this.escape(m.found.location)} · ${m.reasons.length} matching signals`,
        `<span class="lf-badge lf-badge--potential-match">${m.score}%</span>`,
        m.found.id)).join("") ||
      `<li class="lf-empty-min">No AI matches involving your reports yet.</li>`;

    const myClaims = this.data.claims.filter((c) => c.claimantId === "me");
    document.getElementById("lf-my-claims").innerHTML =
      myClaims.map((c) => {
        const item = this.data.items.find((i) => i.id === c.itemId);
        return row(
          `📝 Claim: ${item ? this.escape(item.name) : "deleted item"}`,
          `Submitted ${new Date(c.date).toLocaleString()} · to ${this.escape(this.userName(c.finderId))}`,
          this.statusBadge(c.status), c.itemId);
      }).join("") || `<li class="lf-empty-min">You haven't submitted any claims yet. Open a found item and press “Submit Claim”.</li>`;

    const myHandovers = this.data.handovers.filter((h) => h.finderId === "me" || h.claimantId === "me");
    document.getElementById("lf-my-handovers").innerHTML =
      myHandovers.map((h) => {
        const item = this.data.items.find((i) => i.id === h.itemId);
        return row(
          `🤝 Handover: ${item ? this.escape(item.name) : "deleted item"}`,
          `${this.escape(h.location)} · ${new Date(h.date).toLocaleDateString()} · ${h.status}`,
          this.statusBadge(h.status === "Completed" ? "Returned" : "Ready for Collection"), h.itemId);
      }).join("") || `<li class="lf-empty-min">No handover history yet.</li>`;

    ["lf-my-lost", "lf-my-found"].forEach((id) => this.bindItemCardActions(id));
    ["lf-my-matches", "lf-my-claims", "lf-my-handovers"].forEach((id) => {
      document.getElementById(id).querySelectorAll("[data-detail]").forEach((li) =>
        li.addEventListener("click", () => this.openDetail(li.dataset.detail)));
    });
  },

  renderClaims() {
    const myClaims = this.data.claims.filter((c) => c.claimantId === "me");
    const incoming = this.data.claims.filter((c) => c.finderId === "me");
    const handovers = this.data.handovers;

    const claimRow = (c, incomingView) => {
      const item = this.data.items.find((i) => i.id === c.itemId);
      const side = this.statusBadge(c.status) +
        (incomingView && c.status === "Pending" ? `
          <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-primary btn-small" data-accept-claim="${c.id}">Accept</button>
            <button type="button" class="lf-btn-danger lf-btn-danger--small" data-reject-claim="${c.id}">Reject</button>
            <button type="button" class="lf-btn-ghost btn-small" data-suspect="${c.id}">🚩 Suspicious</button>
          </div>` : "");
      return `
        <li data-detail="${c.itemId}" role="button" tabindex="0">
          <div class="lf-minilist__meta">
            <p class="lf-minilist__title">${item ? this.escape(item.name) : "Deleted item"}</p>
            <p class="lf-minilist__sub">
              ${incomingView ? "from " + this.escape(this.userName(c.claimantId)) : "to " + this.escape(this.userName(c.finderId))}
              · ${new Date(c.date).toLocaleString()}</p>
            <p class="lf-minilist__sub">Marking: “${this.escape(c.marking)}” · Condition: “${this.escape(c.condition)}”</p>
          </div>
          <div class="lf-minilist__side">${side}</div>
        </li>`;
    };

    document.getElementById("lf-claims-mine").innerHTML =
      myClaims.map((c) => claimRow(c, false)).join("") ||
      `<li class="lf-empty-min">No claims submitted yet. Browse found items and submit a claim.</li>`;
    document.getElementById("lf-claims-incoming").innerHTML =
      incoming.map((c) => claimRow(c, true)).join("") ||
      `<li class="lf-empty-min">No incoming claims on your found items yet. Note: the demo seeds show claims only when you post found items.</li>`;
    document.getElementById("lf-claims-handovers").innerHTML =
      handovers.map((h) => this.handoverCard(h)).join("") ||
      `<div class="lf-empty"><div class="lf-empty__icon">🤝</div><h3>No handovers yet</h3><p>When a finder accepts a claim, a handover with confirmation buttons and a demo chat appears here.</p></div>`;

    ["lf-claims-mine", "lf-claims-incoming"].forEach((id) => {
      const host = document.getElementById(id);
      host.querySelectorAll("[data-detail]").forEach((li) =>
        li.addEventListener("click", (e) => {
          if (e.target.closest("button")) return; // buttons handle themselves
          this.openDetail(li.dataset.detail);
        }));
      host.querySelectorAll("[data-accept-claim]").forEach((b) =>
        b.addEventListener("click", () => this.acceptClaim(b.dataset.acceptClaim)));
      host.querySelectorAll("[data-reject-claim]").forEach((b) =>
        b.addEventListener("click", () => this.rejectClaim(b.dataset.rejectClaim)));
      host.querySelectorAll("[data-suspect]").forEach((b) =>
        b.addEventListener("click", () => this.openSuspiciousForm(b.dataset.suspect)));
    });
    this.bindHandoverActions(document.getElementById("lf-claims-handovers"));
  },

  /* ---------- Modal plumbing ---------- */

  openModal(html, narrow) {
    this.modalEl = document.getElementById("lf-modal-box");
    this.modalEl.className = "modal lf-modal" + (narrow ? " lf-modal--narrow" : "");
    this.modalEl.innerHTML = html;
    document.getElementById("lf-modal").hidden = false;
  },

  closeModal() {
    document.getElementById("lf-modal").hidden = true;
    this.modalEl = null;
  },
};

document.addEventListener("DOMContentLoaded", () => LF.init());
