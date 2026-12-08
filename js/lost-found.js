/* milo.exe — Module 1: AI Smart Lost & Found — page logic
 *
 * Scope: lost-found.html only. Everything lives under the LF object; the only
 * globals added are LF (and use of shared showToast() from main.js).
 *
 * DEMO LABELS (single-browser demo, no backend):
 * - The "AI" matcher is a simple keyword/category/colour/location/time
 *   similarity rule running in the browser. No real AI model or external
 *   API is connected; the UI explains this wherever matches are shown.
 * - All data is persisted to localStorage "milo_lost_found_v3" only (the old
 *   "milo_lost_found_v1"/v2 blobs are retired). Completed handovers credit the
 *   FINDER +LF_RETURN_POINTS through Store.awardToAccount() (Module 3's
 *   per-account ledger, milo_rewards_v3) — no other milo_* or borrow keys are
 *   touched.
 * - Notifications reuse the application-wide notification system: LF events
 *   are appended to ProfileStore's "sape_punya_notifications" store (shared
 *   with the site header bell → profile.html#notifications). Toasts use the
 *   shared showToast() from main.js.
 * - Chat messages are stored locally per handover; there is no messaging
 *   backend.
 */

const LF = {
  // v3: every record is owned by an account identity (signed-in email,
  // lower-cased) instead of the literal "me", so accounts stop sharing
  // one "You (demo student)" identity. The v2 blob (all-demo data) is retired.
  KEY: "milo_lost_found_v3",

  CATEGORIES: ["Stationery", "Electronics", "Clothing & Accessories", "Personal Belongings", "Documents", "Sports Equipment", "Others"],

  LOCATIONS: ["Library", "Lecture Halls", "Cafeteria", "Residential Colleges", "Sports Centre", "Student Centre", "Others"],

  // Location categories that require a specific sub-location ("locationDetails").
  LOCATIONS_NEED_DETAILS: ["Lecture Halls", "Cafeteria", "Residential Colleges", "Others"],

  // Per-category label + placeholder i18n keys for the details input.
  LOC_DETAIL_LABELS: {
    "Lecture Halls": { label: "lf_locdetail_label_halls", ph: "lf_locdetail_ph_halls" },
    "Cafeteria": { label: "lf_locdetail_label_cafeteria", ph: "lf_locdetail_ph_cafeteria" },
    "Residential Colleges": { label: "lf_locdetail_label_residential", ph: "lf_locdetail_ph_residential" },
    "Others": { label: "lf_locdetail_label_others", ph: "lf_locdetail_ph_others" },
  },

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

  // Demo users; the signed-in account is its own identity (see meId()).
  // Seed records are owned by the roster accounts' emails; any other signed-in
  // email gets a dynamic entry so its name renders correctly.
  USERS: {
    me: { id: "me", name: "You (demo student)" },
    "aisyah@student.uum.edu.my": { id: "aisyah@student.uum.edu.my", name: "Nur Aisyah" },
    "weijian@student.uum.edu.my": { id: "weijian@student.uum.edu.my", name: "Lim Wei Jian" },
    aisyah: { id: "aisyah", name: "Nur Aisyah" },
    weijian: { id: "weijian", name: "Lim Wei Jian" },
    farah: { id: "farah", name: "Farah Nadia" },
  },

  // Signed-in account email (lower-cased) or "guest". Records created while
  // signed in are owned by this id; guest data stays under "guest".
  meId() {
    const me = typeof Account !== "undefined" ? Account.current() : null;
    return me ? String(me.email).toLowerCase() : "guest";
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
          // PUBLIC lost report (open) — demonstrates rule 1: visible to everyone
          id: "it-seed-1", kind: "lost", ownerId: "weijian@student.uum.edu.my",
          name: "Casio Scientific Calculator", brand: "Casio", model: "FX-991EX",
          category: "Electronics", colour: "Black",
          desc: "Came with a slide-on hard cover.",
          chars: "Small scratch on the top-left corner of the cover",
          photo: "images/borrow-items/calculator.png", date: d(2).date, time: "10:30",
          location: "Lecture Halls", collection: null, verify: null,
          status: "Potential Match",
        },
        {
          // FOUND by Aisyah — matches Wei Jian's lost calculator above, so HE
          // sees it via AI Matches (limited card); nobody else sees it anywhere
          id: "it-seed-2", kind: "found", ownerId: "aisyah@student.uum.edu.my",
          name: "Casio Scientific Calculator", brand: "Casio", model: "FX-991EX",
          category: "Electronics", colour: "Black",
          desc: "Found on a desk after the afternoon lecture.",
          chars: null, photo: "images/borrow-items/calculator.png", date: d(1).date, time: "15:45",
          location: "Lecture Halls", collection: "Lecture Hall 3, front desk",
          verify: "Scratch mark on the top-left corner of the slide cover",
          status: "Potential Match",
        },
        {
          // second public lost report (different owner)
          id: "it-seed-3", kind: "lost", ownerId: "aisyah@student.uum.edu.my",
          name: "Hydro Flask Water Bottle", brand: "Hydro Flask", model: "",
          category: "Personal Belongings", colour: "Mint green",
          desc: "24oz bottle with a sticker on it.",
          chars: "Cat sticker near the base",
          photo: "images/borrow-items/water-bottle.png", date: d(3).date, time: "13:20",
          location: "Library", collection: null, verify: null,
          status: "Lost",
        },
        {
          // FOUND with no matching lost report — private to Farah only
          id: "it-seed-4", kind: "found", ownerId: "farah",
          name: "Student ID Card Holder", brand: "", model: "",
          category: "Documents", colour: "Blue",
          desc: "Lanyard included. Handed in at the counter.",
          chars: null, photo: "images/borrow-items/id-card-holder.png", date: d(1).date, time: "09:05",
          location: "Library", collection: "Library front desk",
          verify: "Hairline crack at the holder's bottom-right corner",
          status: "Found",
        },
        {
          // FOUND with an ACTIVE claim by Wei Jian — he can still see it
          id: "it-seed-5", kind: "found", ownerId: "aisyah@student.uum.edu.my",
          name: "Black Umbrella", brand: "", model: "",
          category: "Personal Belongings", colour: "Black",
          desc: "Compact umbrella left in the cafeteria.",
          chars: null, photo: "images/borrow-items/umbrella-black.png", date: d(4).date, time: "14:00",
          location: "Cafeteria", collection: "Cafeteria stall 2",
          verify: "Wooden handle with a carved initial",
          status: "Claim Pending",
        },
        {
          // CLOSED lost report — hidden from public Browse, owner still sees it
          id: "it-seed-6", kind: "lost", ownerId: "farah",
          name: "Wireless Earbuds", brand: "Anker", model: "Soundcore",
          category: "Electronics", colour: "White",
          desc: "Left charging case behind in the sports centre.",
          chars: null, photo: "images/borrow-items/earbuds.png", date: d(5).date, time: "18:10",
          location: "Sports Centre", collection: null, verify: null,
          status: "Closed",
        },
        {
          // RETURNED found item — completed handover history below is visible
          // ONLY to Aisyah (finder) and Farah (claimant)
          id: "it-seed-7", kind: "found", ownerId: "aisyah@student.uum.edu.my",
          name: "Anker Wireless Earbuds", brand: "Anker", model: "Soundcore",
          category: "Electronics", colour: "White",
          desc: "Charging case found near the court entrance.",
          chars: null, photo: "images/borrow-items/earbuds.png", date: d(4).date, time: "19:30",
          location: "Sports Centre", collection: "Sports Centre reception",
          verify: "Small blue dot of paint on the bottom of the case",
          status: "Returned",
        },
      ],
      claims: [
        {
          // active claim: Aisyah's found earbuds <- Farah claims
          id: "cl-seed-2", itemId: "it-seed-7", claimantId: "farah", finderId: "aisyah@student.uum.edu.my",
          marking: "A blue dot of paint on the bottom of the case",
          condition: "Good, charges fine",
          extra: 'The right earbud has a small "L" sticker.',
          status: "Accepted", date: new Date(Date.now() - 2 * 86400e3).toISOString(),
        },
        {
          // active claim: Aisyah's found umbrella <- Wei Jian claims
          id: "cl-seed-1", itemId: "it-seed-5", claimantId: "weijian", finderId: "aisyah@student.uum.edu.my",
          marking: "Carved initial “W” on the wooden handle",
          condition: "Good condition, umbrella opens smoothly",
          extra: "I bought it at the campus bookstore last semester.",
          status: "Pending", date: new Date().toISOString(),
        },
      ],
      handovers: [
        {
          // COMPLETED return of the found earbuds: Aisyah -> Farah. Only these
          // two accounts see this history/chat (rule 4).
          id: "hv-seed-1", itemId: "it-seed-7", claimantId: "farah", finderId: "aisyah@student.uum.edu.my",
          location: "Sports Centre reception", status: "Completed",
          finderConfirmed: true, claimantConfirmed: true,
          rewardShown: true, date: new Date(Date.now() - 86400e3).toISOString(),
          chat: [
            { from: "farah", text: "Hi! I can collect it tomorrow at the reception.", at: new Date(Date.now() - 86400e3).toISOString() },
            { from: "aisyah@student.uum.edu.my", text: "Sure, I'll drop it off after my 2pm class.", at: new Date(Date.now() - 86400e3 + 3600e3).toISOString() },
          ],
        },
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
    const known = this.USERS[id];
    if (known) return known.name;
    // dynamic identity: any signed-in account email (id = the email) renders
    // the local part; roster accounts are mapped above.
    if (typeof id === "string" && id.includes("@")) {
      const acc = typeof Account !== "undefined" ? Account.find(id) : null;
      if (acc && acc.name) return acc.name;
      return id.split("@")[0];
    }
    return "Unknown student";
  },

  /* ---------- AI matcher (DEMO scoring rule) ---------- */

  matchScore(lost, found) {
    const reasons = [];
    let score = 0;

    /* Identity signals describe WHAT the item is (brand, model, exact name,
     * shared name words). Generic category alone is NOT an identity signal —
     * "Personal Belongings" covers umbrellas, bottles and bags — so it can
     * support a match but never establish one by itself. Weak signals
     * (colour, location, time) never push a pair over the threshold alone. */
    // categories generic enough that a shared value means almost nothing
    const GENERIC_CATS = ["Personal Belongings", "Others"];
    let identitySignals = 0;

    const norm = (s) => String(s || "").toLowerCase().trim();
    const words = (s) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 3);

    // Item-name word overlap: shared meaningful words (e.g. "water bottle")
    const lostWords = words(lost.name);
    const foundWords = new Set(words(found.name));
    const sharedWords = lostWords.filter((w) => foundWords.has(w));
    if (sharedWords.length) {
      score += Math.min(20, 10 + 5 * (sharedWords.length - 1));
      identitySignals++;
      reasons.push(t("lf_why_name_words").replace("{word}", sharedWords.join(", ")));
    }

    if (lost.category === found.category) {
      // a shared generic category ("Personal Belongings", "Others") is weak
      // context, not evidence — a smaller bonus keeps black umbrellas from
      // riding on shared category + colour
      score += GENERIC_CATS.includes(lost.category) ? 10 : 25;
      if (!GENERIC_CATS.includes(lost.category)) identitySignals++;
      reasons.push(t("lf_why_cat").replace("{cat}", lost.category));
    }

    if (lost.colour && found.colour &&
        norm(lost.colour) === norm(found.colour)) {
      score += 15; reasons.push(t("lf_why_colour").replace("{colour}", lost.colour));
    } else if (lost.colour && found.colour &&
               norm(found.colour).includes(norm(lost.colour).split(" ")[0])) {
      score += 8; reasons.push(t("lf_why_colour_partial").replace("{a}", lost.colour).replace("{b}", found.colour));
    }

    if (lost.brand && found.brand &&
        norm(lost.brand) === norm(found.brand)) {
      score += 20; identitySignals++; reasons.push(t("lf_why_brand").replace("{brand}", lost.brand));
    }

    if (lost.model && found.model &&
        norm(lost.model) === norm(found.model)) {
      score += 15; identitySignals++; reasons.push(t("lf_why_model").replace("{model}", lost.model));
    } else if (norm(lost.name) && norm(lost.name) === norm(found.name)) {
      score += 12; identitySignals++; reasons.push(t("lf_why_name"));
    }

    if (lost.location === found.location) {
      // mention the specific place when both records have locationDetails
      const locName = (lost.locationDetails || "").trim() || lost.location;
      score += 10; reasons.push(t("lf_why_location").replace("{loc}", locName));
    }

    const days = Math.abs((Date.parse(lost.date) - Date.parse(found.date)) / 86400e3);
    if (days <= 3) {
      score += 8; reasons.push(t("lf_why_time_close").replace("{n}", Math.max(days, 0).toFixed(days < 1 ? 0 : 1)));
    } else if (days <= 7) {
      score += 4; reasons.push(t("lf_why_time_week").replace("{n}", Math.round(days)));
    }

    // Different categories are a strong negative: "Personal Belongings" vs
    // "Electronics" should never surface as a candidate pair.
    if (lost.category !== found.category) score -= 15;

    // No identity signal at all → cap below the 40% match threshold so
    // colour/location/time alone can never produce a "match".
    if (identitySignals === 0) {
      score = Math.min(score, 30);
    }

    return { score: Math.max(0, Math.min(100, score)), reasons };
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
    return `<span class="lf-badge lf-badge--${cls}">${this.statusLabel(status)}</span>`;
  },

  // Status progression used in the item details modal.
  STATUS_FLOW: ["Lost", "Found", "Potential Match", "Claim Pending", "Verified", "Ready for Collection", "Returned", "Closed"],

  photoHtml(item, cls) {
    if (item.photo) return `<img class="${cls}" src="${item.photo}" alt="${this.escape(this.itemLabel(item))}">`;
    return `<div class="${cls} lf-itemcard__photo--${item.kind}" role="img" aria-label="" + t("lf_no_photo") + ">${this.ICONS[item.category] || "📦"}</div>`;
  },

  escape(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  },

  fmtWhen(item) { return `${item.date} · ${item.time}`; },

  /* ================= Visibility rules (central) =================
   * - LOST reports are public while open (not Returned/Closed).
   * - FOUND reports are private: visible only to the finder who posted it,
   *   to the owner of a matching open lost report (limited "possible match"
   *   view — private verify details hidden elsewhere), and to a claimant with
   *   an active claim/handover on it.
   * - Returned/Closed records stay visible only to the two involved
   *   accounts (finder + claimant via the linked handover/claim).
   * - Signed-out guests see only open lost reports. */
  isInvolved(record, who) {
    const id = who || this.meId();
    if (!record) return false;
    if (record.ownerId === id || record.finderId === id || record.claimantId === id) return true;
    // handover: also involved when it references one of my items
    if (record.itemId && this.data) {
      const item = this.data.items.find((i) => i.id === record.itemId);
      if (item && item.ownerId === id) return true;
    }
    return false;
  },

  /* Active claim or handover involving me on this item? */
  hasActiveClaimOrHandover(itemId, who) {
    const id = who || this.meId();
    const claims = (this.data.claims || []).filter((c) => c.itemId === itemId);
    const handovers = (this.data.handovers || []).filter((h) => h.itemId === itemId);
    return claims.some((c) =>
        (c.claimantId === id || c.finderId === id) && c.status !== "Rejected") ||
      handovers.some((h) => this.isInvolved(h, id));
  },

  canSee(item, who) {
    const id = who || this.meId();
    if (!item) return false;
    if (item.kind === "lost") return !["Returned", "Closed"].includes(item.status) || this.isInvolved(item, id);
    // found item
    if (this.isInvolved(item, id)) return true;                        // (a) finder
    if (this.hasActiveClaimOrHandover(item.id, id)) return true;       // (c) claimant
    // (b) owner of a matching open lost report (via the demo matcher)
    if (["Returned", "Closed"].includes(item.status)) return false;
    const myOpenLost = (this.data.items || []).filter((i) =>
      i.kind === "lost" && i.ownerId === id && !["Returned", "Closed"].includes(i.status));
    return myOpenLost.some((lost) => lost.ownerId !== item.ownerId && this.matchScore(lost, item).score >= 40);
  },

  /* Items visible to the current viewer (guest → open lost reports only). */
  visibleItems(data) {
    const d = data || this.data;
    return d.items.filter((i) => this.canSee(i));
  },

  /* Items shown in the PUBLIC Browse list: open lost reports only. */
  publicItems(data) {
    const d = data || this.data;
    return d.items.filter((i) => i.kind === "lost" && !["Returned", "Closed"].includes(i.status));
  },

  /* Matches involving MY lost reports only, against found items the
   * counterpart may be shown (private verify details are hidden by the
   * renderers when I am not the finder). */
  computeMatches(data) {
    const id = this.meId();
    const losts = data.items.filter((i) =>
      i.kind === "lost" && !["Returned", "Closed"].includes(i.status) &&
      (id === "guest" || i.ownerId === id));
    const founds = data.items.filter((i) =>
      i.kind === "found" && !["Returned", "Closed"].includes(i.status) && this.canSee(i, id));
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

  /* ---------- Boot ---------- */

  init() {
    this.data = this.load();
    this.buildNav();
    this.populateSelects();
    this.bindGlobal();
    this.bindLostForm();
    this.bindFoundForm();
    this.renderAll();

    // deep link: lost-found.html#matches
    const hash = (location.hash || "").replace("#", "");
    this.showView(this.TABS.some((t) => t.id === hash) ? hash : "overview");

    // rebuild the nav when the user switches language (main.js dispatches this).
    // buildNav() re-applies the is-active class for this.view, and renderAll()
    // re-renders the current view so dynamic strings switch language too —
    // we stay on the same tab and keep filter state (inputs are untouched).
    document.addEventListener("lang:changed", () => {
      this.buildNav();
      if (this.view) {
        document.querySelectorAll("#lf-nav [data-view]").forEach((b) =>
          b.classList.toggle("is-active", b.dataset.view === this.view));
        document.querySelectorAll(".lf-view").forEach((v) =>
          v.classList.toggle("is-active", v.id === "lf-view-" + this.view));
      }
      if (typeof this.renderAll === "function") this.renderAll();
    });
  },

  buildNav() {
    const host = document.getElementById("lf-nav");
    const tr = (k) => (typeof t === "function" ? t(k) : this.TABS.find((x) => x.i18n === k)?.label || k);
    host.innerHTML = this.TABS.map((t2) =>
      `<button type="button" role="tab" class="lf-modnav__link" data-view="${t2.id}"` +
      `${this.view === t2.id ? " is-active" : ""}>${tr(t2.i18n)}` +
      `${t2.id === "matches" ? '<span class="lf-navbadge" id="lf-nav-badge" hidden>0</span>' : ""}</button>`
    ).join("");
    host.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => this.showView(btn.dataset.view));
    });
    // keep the AI Matches badge (if any) in sync after a rebuild
    if (this.data && typeof this.updateNavBadge === "function") this.updateNavBadge();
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

  /* ---------- Notifications (application-wide system) ----------
   * LF events are appended to ProfileStore's shared notification store
   * ("sape_punya_notifications"), so they appear in the site header bell and
   * on profile.html#notifications — the same place as every other module.
   * The unread badge in the header updates via the "profile:changed" event
   * that ProfileStore.saveNotifications() dispatches. Entries store plain
   * text (LF events are page-specific, unlike the seeded structured ones). */
  lfAccountId() {
    // profile.js declares Account as a top-level const — it is a global
    // binding but not a window property, so test with typeof. The returned
    // email is LOWER-CASED: notification-store keys are lower-cased inboxes
    // (ProfileStore.nKey), so LF events land in the signed-in user's own inbox.
    const me = typeof Account !== "undefined" ? Account.current() : null;
    return me ? String(me.email).toLowerCase() : "guest";
  },

  lfNotifications() {
    if (typeof ProfileStore === "undefined") return [];
    const email = this.lfAccountId();
    if (!email || email === "guest") return [];
    return ProfileStore.notifications(email);
  },

  updateNavBadge() {
    const badge = document.getElementById("lf-nav-badge");
    if (!badge) return;
    const matches = this.computeMatches(this.data).length;
    badge.hidden = matches === 0;
    badge.textContent = matches;
  },

  notify(text, view) {
    if (typeof ProfileStore === "undefined") return;
    const email = this.lfAccountId();
    if (email === "guest") return; // shared store is per-account; nothing to append when signed out
    const list = ProfileStore.notifications(email);
    list.unshift({
      id: this.uid("n"),
      type: "lostfound",
      text,
      date: new Date().toISOString(),
      read: false,
      link: "lost-found.html" + (view ? "#" + view : ""),
    });
    ProfileStore.saveNotifications(email, list);
  },

  // Language-neutral value -> translated display label (data stays English).
  catLabel(c) { return t("lf_cat_" + c.replace(/[^a-z]+/gi, "_").toLowerCase().replace(/_+$/, "")) || c; },
  locLabel(l) { return t("lf_loc_" + l.replace(/[^a-z]+/gi, "_").toLowerCase().replace(/_+$/, "")) || l; },

  /* "Lecture Halls · Lecture Hall A, Room 3.12" — category + specific
   * location details (locationDetails is optional; legacy records without it
   * fall back to the category alone). */
  fullLocation(item) {
    if (!item) return "";
    const cat = this.locLabel(item.location);
    const det = String(item.locationDetails || "").trim();
    return det ? `${cat} · ${det}` : cat;
  },

  /* Translated label / placeholder for a category's details input. */
  locDetailLabel(cat) {
    const keys = this.LOC_DETAIL_LABELS[cat];
    return keys ? t(keys.label) : t("lf_locdetail_label_others");
  },

  locDetailPlaceholder(cat) {
    const keys = this.LOC_DETAIL_LABELS[cat];
    return keys ? t(keys.ph) : t("lf_locdetail_ph_others");
  },

  /* Show/hide + relabel the "Specify …" details input for a location select.
   * Returns true when the details field is required for the chosen category. */
  syncLocDetails(selectId, wrapId, inputId, labelId) {
    const sel = document.getElementById(selectId);
    const wrap = document.getElementById(wrapId);
    if (!sel || !wrap) return false;
    const cat = sel.value;
    const need = this.LOCATIONS_NEED_DETAILS.includes(cat);
    const keys = this.LOC_DETAIL_LABELS[cat];
    wrap.hidden = !need;
    if (need && keys) {
      const label = document.getElementById(labelId);
      if (label) { label.setAttribute("data-i18n", keys.label); label.textContent = t(keys.label); }
      const input = document.getElementById(inputId);
      if (input) {
        input.setAttribute("data-i18n-ph", keys.ph);
        input.placeholder = t(keys.ph);
      }
    }
    if (!need) {
      // clear obsolete details when the category no longer requires them
      const input = document.getElementById(inputId);
      if (input) input.value = "";
      wrap.closest(".lf-field")?.classList.remove("is-invalid");
    }
    return need;
  },

  /* The specific-location value for a form ("" when not required). */
  locDetailsValue(selectId, inputId) {
    const sel = document.getElementById(selectId);
    const input = document.getElementById(inputId);
    if (!sel || !input) return "";
    return this.LOCATIONS_NEED_DETAILS.includes(sel.value) ? input.value.trim() : "";
  },
  // Seed descriptions are fixed demo strings, so they get BM translations via
  // lf_desc_seed_* keys; user-entered descriptions fall back to the stored text.
  itemLabel(item) {
    if (getLang() !== "bm" || !this.SEED_DESCS.includes(item.desc)) return item.name;
    return ({"Student ID Card Holder":"Pemegang Kad Pelajar","Casio Scientific Calculator":"Kalkulator Saintifik Casio","Hydro Flask Water Bottle":"Botol Air Hydro Flask","Wireless Earbuds":"Fon Telinga Tanpa Wayar","Anker Wireless Earbuds":"Fon Telinga Tanpa Wayar Anker","Black Umbrella":"Payung Hitam"})[item.name] || item.name;
  },
  descLabel(item) {
    const idx = this.SEED_DESCS.indexOf(item.desc);
    if (idx === -1) return item.desc;
    const label = t("lf_desc_seed_" + (idx + 1));
    return label === "lf_desc_seed_" + (idx + 1) ? item.desc : label;
  },
  SEED_DESCS: [
    "Came with a slide-on hard cover.",
    "Found on a desk after the afternoon lecture.",
    "24oz bottle with a sticker on it.",
    "Lanyard included. Handed in at the counter.",
    "Compact umbrella left in the cafeteria.",
    "Left charging case behind in the sports centre.",
    "Charging case found near the court entrance.",
  ],
  statusLabel(st) {
    const map = { "Lost": "lf_k_lost", "Found": "lf_k_found", "Potential Match": "lf_st_potential",
      "Claim Pending": "lf_st_claim", "Verified": "lf_st_verified", "Ready for Collection": "lf_st_ready",
      "Returned": "lf_stat_returned", "Closed": "lf_st_closed" };
    const key = map[st];
    const label = key ? t(key) : st;
    return label === key ? st : label;
  },
  acceptedLabel(st) {
    const map = { "Pending": "lf_ac_pending", "Accepted": "lf_ac_accepted", "Rejected": "lf_ac_rejected" };
    const key = map[st];
    const label = key ? t(key) : st;
    return label === key ? st : label;
  },

  populateSelects() {
    const catHtml = this.CATEGORIES.map((c) => `<option value="${c}">${this.catLabel(c)}</option>`).join("");
    const locHtml = this.LOCATIONS.map((l) => `<option value="${l}">${this.locLabel(l)}</option>`).join("");
    document.getElementById("lf-lost-category").insertAdjacentHTML("beforeend", catHtml);
    document.getElementById("lf-found-category").insertAdjacentHTML("beforeend", catHtml);
    document.getElementById("lf-lost-location").insertAdjacentHTML("beforeend", locHtml);
    document.getElementById("lf-found-location").insertAdjacentHTML("beforeend", locHtml);
    document.getElementById("lf-filter-category").insertAdjacentHTML("beforeend", catHtml);
    document.getElementById("lf-filter-location").insertAdjacentHTML("beforeend", locHtml);
    document.getElementById("lf-filter-status").insertAdjacentHTML("beforeend",
      this.STATUSES.map((s) => `<option value="${s}">${this.statusLabel(s)}</option>`).join(""));
    // location-details inputs follow the selected category (both forms)
    this.syncLocDetails("lf-lost-location", "lf-lost-locdetails-wrap", "lf-lost-locdetails", "lf-lost-locdetails-label");
    this.syncLocDetails("lf-found-location", "lf-found-locdetails-wrap", "lf-found-locdetails", "lf-found-locdetails-label");
    document.getElementById("lf-lost-location").addEventListener("change", () => {
      this.syncLocDetails("lf-lost-location", "lf-lost-locdetails-wrap", "lf-lost-locdetails", "lf-lost-locdetails-label");
    });
    document.getElementById("lf-found-location").addEventListener("change", () => {
      this.syncLocDetails("lf-found-location", "lf-found-locdetails-wrap", "lf-found-locdetails", "lf-found-locdetails-label");
    });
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

    // Collapsible filter panel: toggle + live "Filters (n)" count
    const filterToggle = document.getElementById("lf-filter-toggle");
    const filterPanel = document.getElementById("lf-filter-panel");
    if (filterToggle && filterPanel) {
      filterToggle.addEventListener("click", () => {
        filterPanel.hidden = !filterPanel.hidden;
        filterToggle.setAttribute("aria-expanded", String(!filterPanel.hidden));
      });
    }
    // "Clear all" resets every filter (search, chips, dropdowns, date); the
    // sort select is an ordering, not a filter, and is left untouched.
    const filterClear = document.getElementById("lf-filter-clear");
    if (filterClear) filterClear.addEventListener("click", () => this.clearAllFilters());
    const emptyClear = document.getElementById("lf-empty-clear");
    if (emptyClear) emptyClear.addEventListener("click", () => this.clearAllFilters());
    this.syncClearAll();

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
        ["lf-lost-name", t("lf_f_name")],
        ["lf-lost-category", t("lf_f_category")],
        ["lf-lost-colour", t("lf_f_colour")],
        ["lf-lost-date", t("lf_f_lost_date")],
        ["lf-lost-time", t("lf_f_lost_time")],
        ["lf-lost-location", t("lf_f_lost_loc")],
      ];
      // the "Specify …" details field is required for Lecture Halls,
      // Cafeteria, Residential Colleges and Others
      const needLostDetails = this.LOCATIONS_NEED_DETAILS.includes(document.getElementById("lf-lost-location").value);
      if (needLostDetails) required.push(["lf-lost-locdetails", t("lf_locdetail_err_label")]);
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
        err.textContent = t("lf_required_err").replace("{fields}", missing.join(", "));
        firstInvalid.focus();
        return;
      }

      const val = (id) => document.getElementById(id).value.trim();
      const item = {
        id: this.uid("it"),
        kind: "lost",
        ownerId: this.meId(),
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
        locationDetails: this.locDetailsValue("lf-lost-location", "lf-lost-locdetails"),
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
      showToast(t("lf_toast_lost_submitted").replace("{name}", item.name));
      this.notify(t("lf_notify_lost").replace("{name}", item.name), "my-reports");
      if (best) {
        this.notify(t("lf_notify_match_lost").replace("{name}", item.name).replace("{score}", best.score), "matches");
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
    // details field hidden + emptied after reset (no stale values on refresh-like clears)
    this.syncLocDetails("lf-lost-location", "lf-lost-locdetails-wrap", "lf-lost-locdetails", "lf-lost-locdetails-label");
    const more = document.getElementById("lf-lost-more");
    if (more) more.open = false;
    document.getElementById("lf-borrow-reco").hidden = true;
    if (showToastMsg) showToast(t("lf_toast_lost_cleared"));
  },

  /* ---------- Found report form ---------- */

  bindFoundForm() {
    this.foundUpload = this.bindUpload("found", (fileName) => this.autoFillFromPhoto("found", fileName));
    document.getElementById("lf-found-clear").addEventListener("click", () => this.resetFoundForm(true));

    document.getElementById("lf-form-found").addEventListener("submit", (e) => {
      e.preventDefault();
      const err = document.getElementById("lf-found-err");
      const required = [
        ["lf-found-name", t("lf_f_name")],
        ["lf-found-category", t("lf_f_category")],
        ["lf-found-date", t("lf_f_found_date")],
        ["lf-found-time", t("lf_f_found_time")],
        ["lf-found-location", t("lf_f_found_loc")],
        ["lf-found-collection", t("lf_f_collection")],
        ["lf-found-verify", t("lf_legend_verify")],
      ];
      const needFoundDetails = this.LOCATIONS_NEED_DETAILS.includes(document.getElementById("lf-found-location").value);
      if (needFoundDetails) required.push(["lf-found-locdetails", t("lf_locdetail_err_label")]);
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
        err.textContent = t("lf_required_err").replace("{fields}", missing.join(", "));
        firstInvalid.focus();
        return;
      }

      const val = (id) => document.getElementById(id).value.trim();
      const item = {
        id: this.uid("it"),
        kind: "found",
        ownerId: this.meId(),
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
        locationDetails: this.locDetailsValue("lf-found-location", "lf-found-locdetails"),
        collection: val("lf-found-collection"),
        verify: val("lf-found-verify"),
        status: "Found",
      };
      this.data.items.unshift(item);
      const best = this.computeMatches(this.data).filter((m) => m.found.id === item.id)[0];
      if (best && best.score >= 60) item.status = "Potential Match";
      this.save(this.data);

      this.resetFoundForm(false);
      showToast(t("lf_toast_found_submitted").replace("{name}", item.name));
      this.notify(t("lf_notify_found").replace("{name}", item.name), "my-reports");
      if (best) {
        this.notify(t("lf_notify_match_found").replace("{name}", item.name).replace("{score}", best.score), "matches");
      }
      this.renderAll();
    });
  },

  resetFoundForm(showToastMsg) {
    document.getElementById("lf-form-found").reset();
    this.foundUpload.clear();
    document.getElementById("lf-found-err").hidden = true;
    document.querySelectorAll("#lf-form-found .lf-field").forEach((f) => f.classList.remove("is-invalid"));
    this.syncLocDetails("lf-found-location", "lf-found-locdetails-wrap", "lf-found-locdetails", "lf-found-locdetails-label");
    const more = document.getElementById("lf-found-more");
    if (more) more.open = false;
    if (showToastMsg) showToast(t("lf_toast_found_cleared"));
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
      showToast(t("lf_autofill_none"));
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
    // Brand lives inside the "Add more details (optional)" collapse — open it
    // when the demo AI filled anything there so the user can see the change.
    const more = document.getElementById(`lf-${prefix}-more`);
    if (more) {
      const hasHiddenValue = ["brand", "model", "desc", "chars"]
        .some((f) => { const el = document.getElementById(`lf-${prefix}-${f}`); return el && el.value.trim(); });
      if (hasHiddenValue) more.open = true;
    }
    showToast(t("lf_autofill_done").replace("{colour}", hint.colour ? t("lf_autofill_colour") : "").replace("{brand}", hint.brand ? t("lf_autofill_brand") : ""));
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
      "calculator": { icon: "🧮", name: t("lf_reco_calc"), meta: t("lf_reco_calc_meta") },
      "umbrella": { icon: "☂️", name: t("lf_reco_umbrella"), meta: t("lf_reco_umbrella_meta") },
    }[keyword];

    host.innerHTML = `
      <div class="lf-borrowreco">
        <div class="lf-borrowreco__img">${reco.icon}</div>
        <div class="lf-borrowreco__body">
          <h3>${t("lf_reco_title").replace("{name}", this.escape(lostItem.name))}</h3>
          <p>${t("lf_reco_desc")}</p>
          <p><strong>${t("lf_reco_rec")}</strong> ${reco.name} — ${reco.meta}</p>
          <button type="button" class="btn-primary" id="lf-goto-borrow">${t("lf_reco_btn")}</button>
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

  // "Filters (N)" counts only the four panel filters.
  updateFilterCount() {
    const btn = document.getElementById("lf-filter-toggle");
    if (!btn) return;
    const active = ["lf-filter-category", "lf-filter-location", "lf-filter-date", "lf-filter-status"]
      .filter((id) => document.getElementById(id).value).length;
    btn.textContent = active > 0 ? t("lf_filter_n").replace("{n}", active) : t("lf_filters");
  },

  // "Clear all" is visible only while at least one filter differs from its
  // default (search text, active chip, or any panel control).
  syncClearAll() {
    const btn = document.getElementById("lf-filter-clear");
    if (!btn) return;
    const search = document.getElementById("lf-search");
    const chipActive = !!document.querySelector("#lf-view-browse [data-kind]:not([data-kind='all']).is-active");
    const panelActive = ["lf-filter-category", "lf-filter-location", "lf-filter-date", "lf-filter-status"]
      .some((id) => document.getElementById(id).value);
    btn.hidden = !((search && search.value) || chipActive || panelActive);
  },

  // Reset every filter to its default, then re-render like a normal change.
  // The sort select is an ordering, not a filter, and is not reset. The filter
  // panel keeps its current open/closed state.
  clearAllFilters() {
    const search = document.getElementById("lf-search");
    if (search) search.value = "";
    this.browseKind = "all";
    document.querySelectorAll("#lf-view-browse [data-kind]").forEach((x) =>
      x.classList.toggle("is-active", x.dataset.kind === "all"));
    ["lf-filter-category", "lf-filter-location", "lf-filter-date", "lf-filter-status"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    this.renderBrowse();
    if (search) search.focus();
  },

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
    });

    // Browse shows every report, filtered by the All / Lost items / Found
    // items chips. Returned/Closed items stay private to their participants
    // (canSee rules unchanged).
    let items = this.data.items.filter((i) => {
      if (this.browseKind !== "all" && i.kind !== this.browseKind) return false;
      if (!this.canSee(i)) return false;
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
    this.updateFilterCount();
    this.syncClearAll();
    document.getElementById("lf-browse-list").innerHTML = items.map((i) => this.itemCard(i, matchScores[i.id])).join("");
    this.bindItemCardActions("lf-browse-list");
  },

  itemCard(item, matchScore) {
    const mine = item.ownerId === this.meId();
    const flipFront = `
      <div class="lf-flip__face lf-flip__front">
        <div class="lf-flip__photo-wrap">${this.photoHtml(item, "lf-itemcard__photo")}</div>
        <div class="lf-itemcard__body">
          <div class="lf-itemcard__top">
            <h3 class="lf-itemcard__name" title="${this.escape(this.itemLabel(item))}">${this.escape(this.itemLabel(item))}</h3>
            ${this.statusBadge(item.status)}
          </div>
          <p class="lf-itemcard__meta">${this.escape(item.category)} · ${this.escape(this.fullLocation(item))}</p>
          <p class="lf-itemcard__meta">${this.fmtWhen(item)}</p>
          ${matchScore >= 85 ? `<span class="lf-badge lf-badge--potential-match">🤖 ${t("lf_match_pct").replace("{n}", matchScore)}</span>` : ""}
          <div class="lf-itemcard__actions">
            <button type="button" class="btn-primary btn-small" data-detail="${item.id}">${t("lf_view_details")}</button>
          </div>
          <span class="lf-flip__hint">${t("lf_flip_hint")} ⟳</span>
        </div>
      </div>`;
    const detailRow = (label, value) =>
      (value === null || value === undefined || String(value).trim() === "") ? "" :
      `<div class="lf-flip__row"><dt>${label}</dt><dd>${this.escape(value)}</dd></div>`;
    const flipBack = `
      <div class="lf-flip__face lf-flip__back">
        <div class="lf-itemcard__top">
          <h3 class="lf-itemcard__name" title="${this.escape(this.itemLabel(item))}">${this.escape(this.itemLabel(item))}</h3>
          ${this.statusBadge(item.status)}
        </div>
        <p class="lf-flip__sub">${item.kind === "lost" ? t("lf_k_lost") : t("lf_k_found")} · ${this.catLabel(item.category)} · ${this.escape(item.colour || "")}</p>
        ${item.desc ? `<p class="lf-flip__desc">${this.escape(this.descLabel(item))}</p>` : ""}
        <div class="lf-flip__divider"></div>
        <dl class="lf-flip__details">
          ${detailRow(t("lf_dt_brand"), item.brand)}
          ${detailRow(t("lf_dt_model"), item.model)}
          ${detailRow(t("lf_dt_location"), this.fullLocation(item))}
          ${detailRow(t("lf_dt_date"), this.fmtWhen(item))}
          ${item.kind === "found" ? detailRow(t("lf_dt_collect"), item.collection) : ""}
          ${detailRow(t("lf_dt_features"), item.chars)}
          ${detailRow(t("lf_dt_reported_by"), this.userName(item.ownerId) + (mine ? " (" + t("lf_you") + ")" : ""))}
        </dl>
        <div class="lf-flip__footer">
          ${mine ? `
          <div class="lf-itemcard__actions">
            <button type="button" class="btn-secondary btn-small" data-edit="${item.id}">${t("lf_edit")}</button>
            <button type="button" class="btn-danger btn-small" data-delete="${item.id}">${t("lf_delete")}</button>
          </div>` : ""}
          <span class="lf-flip__hint">${t("lf_flip_back")} ⟳</span>
        </div>
      </div>`;
    return `
      <article class="lf-itemcard lf-flip" tabindex="0" aria-label="${this.escape(this.itemLabel(item))} - click to flip for details">
        <div class="lf-flip__inner">
          ${flipFront}
          ${flipBack}
        </div>
      </article>`;
  },

  bindItemCardActions(containerId) {
    const host = document.getElementById(containerId);
    // Flip cards: click / Enter / Space toggles the back face, but clicks on
    // the action buttons must not trigger the flip.
    host.querySelectorAll(".lf-flip").forEach((card) => {
      const flip = () => card.classList.toggle("is-flipped");
      card.addEventListener("click", (e) => {
        if (e.target.closest("button, a")) return;
        flip();
      });
      card.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && e.target === card) {
          e.preventDefault();
          flip();
        }
      });
    });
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
    // Central visibility guard: blocks detail access from stale rows, AI
    // Matches links, or a direct hash/URL for items this viewer cannot see.
    if (!this.canSee(item)) return;

    const flowIdx = this.STATUS_FLOW.indexOf(item.status);
    // Segmented progress bar: one 6px segment per STATUS_FLOW step, filled up
    // to and including the current step.
    const stepReached = (idx) => idx <= flowIdx ||
      (item.status === "Lost" && item.kind === "lost" && this.STATUS_FLOW[idx] === "Lost");
    const segHtml = this.STATUS_FLOW.map((s, idx) =>
      `<span class="lf-flowseg${stepReached(idx) ? " lf-flowseg--done" : ""}"></span>`).join("");
    const flowLine = `<span class="lf-flowline"><strong>${this.statusLabel(item.status)}</strong> · ${t("lf_step_of").replace("{n}", flowIdx + 1).replace("{total}", this.STATUS_FLOW.length)}</span>`;

    const isFound = item.kind === "found";
    const mine = item.ownerId === this.meId();
    // For a matched found item seen via AI Matches (not my post), the private
    // collection point and ownership-verification details stay hidden — the
    // finder reveals them only after the claim is accepted.
    const limitedFound = isFound && !mine;
    const canClaim = isFound && !mine && !["Returned", "Closed"].includes(item.status);
    const claims = mine ? this.data.claims.filter((c) => c.itemId === item.id) : [];

    // Label/value pair, skipped entirely when the value is empty (no "—").
    const pair = (label, value, full) => {
      if (value === null || value === undefined || String(value).trim() === "") return "";
      return `<div class="lf-dpair${full ? " lf-dpair--full" : ""}"><dt>${label}</dt><dd>${this.escape(value)}</dd></div>`;
    };

    this.openModal(`
      <div class="lf-modal__head">
        <div class="lf-modal__headtext">
          <p class="lf-modal__eyebrow lf-modal__eyebrow--${isFound ? "found" : "lost"}">${isFound ? t("lf_eyebrow_found") : t("lf_eyebrow_lost")}</p>
          <div class="lf-itemcard__top">
            <h3>${this.escape(this.itemLabel(item))}</h3>
            ${this.statusBadge(item.status)}
          </div>
        </div>
        <button type="button" class="lf-modal__close" data-lf-close aria-label="${t("lf_close")}">×</button>
      </div>
      ${item.photo ? `<img class="lf-modal__img" src="${item.photo}" alt="${t("lf_dt_photo_alt")}">` : ""}
      <dl class="lf-detailgrid">
        ${pair(t("lf_dt_cat"), this.catLabel(item.category))}
        ${pair(t("lf_dt_colour"), item.colour)}
        ${pair(t("lf_dt_brand"), item.brand)}
        ${pair(t("lf_dt_model"), item.model)}
      </dl>
      <dl class="lf-detailgrid">
        ${pair(isFound ? t("lf_dt_found_when") : t("lf_dt_lost_when"), this.fmtWhen(item))}
        ${pair(isFound ? t("lf_dt_found_loc") : t("lf_dt_lost_loc"), this.fullLocation(item))}
        ${isFound && !limitedFound ? pair(t("lf_dt_collect_loc"), item.collection, true) : ""}
      </dl>
      <dl class="lf-detailgrid">
        ${pair(t("lf_dt_desc"), this.descLabel(item), true)}
        ${pair(t("lf_dt_ident"), item.chars, true)}
      </dl>
      ${limitedFound && item.verify ? `
      <p class="lf-finenote" style="padding:0">🔒 ${t("lf_verify_hidden_note")}</p>` : ""}
      <p class="lf-modal__reporter">${t("lf_reporter_line").replace("{who}", this.escape(this.userName(item.ownerId))).replace("{you}", mine ? " (" + t("lf_you") + ")" : "")}</p>
      <div class="lf-flow">
        <div class="lf-flowbar">${segHtml}</div>
        ${flowLine}
      </div>
      ${canClaim ? `
        <div class="lf-verifybox">
          <strong>${t("lf_think_yours")}</strong>
          <p>${t("lf_think_yours_desc")}</p>
          <button type="button" class="btn-primary btn-small" data-claim="${item.id}">${t("lf_submit_claim")}</button>
        </div>` : ""}
      ${mine && claims.length ? `
        <div class="lf-claimreview">
          <h5>${t("lf_claims_on").replace("{n}", claims.length)}</h5>
          ${mine && item.verify ? `
            <div class="lf-verifybox">
              <strong>🔒 ${t("lf_verify_box")}</strong>
              <p>${t("lf_verify_box_desc")}
                “${this.escape(item.verify)}”${t("lf_verify_onlyyou")}</p>
            </div>` : ""}
          ${claims.map((c) => `
            <div class="lf-claimcard">
              <div class="lf-itemcard__top">
                <p class="lf-claimcard__name">${this.escape(this.userName(c.claimantId))}</p>
                ${this.statusBadge(c.status)}
              </div>
              <dl class="lf-detailgrid">
                ${pair(t("lf_dt_marking"), c.marking, true)}
                ${pair(t("lf_dt_condition"), c.condition, true)}
                ${pair(t("lf_dt_extra"), c.extra, true)}
              </dl>
              ${c.status === "Pending" ? `
                <div class="lf-claimreview__actions">
                  <button type="button" class="btn-primary btn-small" data-accept-claim="${c.id}">${t("lf_accept")}</button>
                  <button type="button" class="btn-danger btn-small" data-reject-claim="${c.id}">${t("lf_reject")}</button>
                  <button type="button" class="btn-secondary btn-small" data-suspect="${c.id}">${t("lf_suspect_flag")}</button>
                </div>` : ""}
            </div>`).join("")}
        </div>` : ""}
      <div class="modal__actions">
        <button type="button" class="btn-secondary" data-lf-close>${t("lf_close")}</button>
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
    if (!item || !this.canSee(item) || item.ownerId === this.meId()) return;
    this.openModal(`
      <h3>${t("lf_claim_form_title").replace("{name}", this.escape(this.itemLabel(item)))}</h3>
      <p class="lf-finenote" style="padding:0">${t("lf_claim_form_note")}</p>
      <form id="lf-claim-form" class="lf-form" style="padding:0" novalidate>
        <p class="lf-form__err" id="lf-claim-err" hidden></p>
        <label class="lf-field">${t("lf_q1")} <em>*</em>
          <textarea class="lf-input" id="lf-claim-marking" rows="2" maxlength="300" placeholder="${t("lf_q1_ph")}"></textarea>
        </label>
        <label class="lf-field" style="margin-top:10px">${t("lf_q2")} <em>*</em>
          <textarea class="lf-input" id="lf-claim-condition" rows="2" maxlength="300" placeholder="${t("lf_q2_ph")}"></textarea>
        </label>
        <label class="lf-field" style="margin-top:10px">${t("lf_q3")} <em>*</em>
          <textarea class="lf-input" id="lf-claim-extra" rows="2" maxlength="300" placeholder="${t("lf_q3_ph")}"></textarea>
        </label>
        <div class="modal__actions">
          <button type="button" class="btn-secondary" data-lf-close>${t("lf_cancel")}</button>
          <button type="submit" class="btn-primary">${t("lf_submit_claim_review")}</button>
        </div>
      </form>`);

    document.getElementById("lf-claim-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fields = [["lf-claim-marking", t("lf_vf_marking")], ["lf-claim-condition", t("lf_vf_condition")], ["lf-claim-extra", t("lf_vf_char")]];
      const missing = fields.filter(([id]) => !document.getElementById(id).value.trim()).map(([, l]) => l);
      const err = document.getElementById("lf-claim-err");
      err.hidden = missing.length === 0;
      if (missing.length) {
        err.textContent = t("lf_claim_err").replace("{fields}", missing.join(", "));
        return;
      }
      const claim = {
        id: this.uid("cl"),
        itemId,
        claimantId: this.meId(),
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
      showToast(t("lf_claim_submitted"));
      this.notify(t("lf_notify_claim_mine").replace("{name}", item.name), "claims");
      if (item.ownerId !== this.meId()) {
        this.notify(t("lf_notify_claim_finder").replace("{who}", this.userName(this.meId())).replace("{name}", item.name), "claims");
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
    showToast(t("lf_claim_accepted"));
    this.notify(t("lf_notify_claim_accepted").replace("{name}", item.name), "claims");
    this.notify(t("lf_notify_claim_accepted_finder").replace("{name}", item.name), "claims");
    this.renderAll();
  },

  rejectClaim(claimId) {
    const claim = this.data.claims.find((c) => c.id === claimId);
    const item = this.data.items.find((i) => i.id === claim.itemId);
    claim.status = "Rejected";
    if (item.status === "Claim Pending") item.status = "Found";
    this.save(this.data);
    this.closeModal();
    showToast(t("lf_claim_rejected"));
    this.notify(t("lf_notify_claim_rejected").replace("{name}", item.name), "claims");
    this.notify(t("lf_notify_claim_rejected_finder").replace("{name}", item.name), "claims");
    this.renderAll();
  },

  /* ---------- Handover ---------- */

  handoverCard(hv) {
    const item = this.data.items.find((i) => i.id === hv.itemId);
    const mineFinder = hv.finderId === this.meId();
    const mineClaimant = hv.claimantId === this.meId();
    const bothDone = hv.finderConfirmed && hv.claimantConfirmed;
    const completed = hv.status === "Completed";
    const otherName = mineFinder ? this.userName(hv.claimantId) : this.userName(hv.finderId);
    const chip = (confirmed) => confirmed
      ? `<span class="lf-chipstatus lf-chipstatus--done">${t("lf_confirmed")}</span>`
      : `<span class="lf-chipstatus">${t("lf_waiting")}</span>`;
    const person = (roleLabel, roleDesc, name, confirmed) => `
      <div class="lf-handover__person">
        <p class="lf-handover__role">${roleLabel} · ${roleDesc}</p>
        <p class="lf-handover__name">${this.escape(name)}</p>
        ${chip(confirmed)}
      </div>`;
    const chatLog = (hv.chat || []).map((m) => `
      <div class="lf-chat__msg ${m.from === this.meId() ? "lf-chat__msg--me" : "lf-chat__msg--them"}">
        <p class="lf-chat__sender">${m.from === this.meId() ? t("lf_you_sender") : this.escape(this.userName(m.from))}</p>
        <p class="lf-chat__text">${this.escape(m.text)}</p>
        <time>${new Date(m.at).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</time>
      </div>`).join("");
    const chatCount = (hv.chat || []).length;
    const myRole = mineFinder ? "finder" : "claimant";
    const myConfirmed = mineFinder ? hv.finderConfirmed : hv.claimantConfirmed;

    return `
      <div class="lf-handover" data-hv="${hv.id}">
        <div class="lf-handover__head">
          <h3>${t("lf_handover").replace("{name}", item ? this.escape(this.itemLabel(item)) : t("lf_deleted_item"))}</h3>
          ${this.statusBadge(hv.status === "Completed" ? "Returned" : hv.status)}
        </div>
        <div class="lf-handover__people">
          ${person(t("lf_claimant"), t("lf_claimant_desc"), this.userName(hv.claimantId) + (mineClaimant ? " (" + t("lf_you") + ")" : ""), hv.claimantConfirmed)}
          ${person(t("lf_finder"), t("lf_finder_desc"), this.userName(hv.finderId) + (mineFinder ? " (" + t("lf_you") + ")" : ""), hv.finderConfirmed)}
        </div>
        <div class="lf-handover__locrow">
          <span class="lf-handover__loclabel">${t("lf_collection_point")}</span>
          <strong>${this.escape(hv.location)}</strong>
        </div>
        ${!bothDone ? `
        <div class="lf-handover__confirm">
          <p class="lf-handover__helper">${t("lf_both_confirm")}</p>
          ${mineFinder || mineClaimant ? `
          <button type="button" class="btn-primary" data-hv-confirm="${hv.id}" data-role="${myRole}"
            ${myConfirmed ? "disabled" : ""}>
            ${myConfirmed
              ? t("lf_you_confirmed").replace("{name}", this.escape(otherName))
              : mineFinder ? t("lf_i_handed") : t("lf_i_received")}
          </button>` : ""}
        </div>` : `
        <p class="lf-handover__success"><span class="lf-handover__check">✓</span> ${t("lf_both_done")}</p>`}
        <details class="lf-chat-wrap"${completed ? "" : " open"}>
          <summary>${t("lf_chat_msgs").replace("{n}", chatCount)}</summary>
          <div class="lf-chat">
            <div class="lf-chat__log" id="lf-chat-${hv.id}">${chatLog || `<p class="lf-chat__empty">${t("lf_chat_empty")}</p>`}</div>
            <div class="lf-chat__row">
              <input type="text" class="lf-input" placeholder="${t("lf_chat_ph")}" data-hv-chat="${hv.id}" aria-label="" data-hv-chat-label="xChat message">
              <button type="button" class="btn-secondary btn-small" data-hv-send="${hv.id}">${t("lf_send")}</button>
            </div>
            <p class="lf-chat__note">${t("lf_chat_note")}</p>
          </div>
        </details>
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
    // Scroll each chat log to the newest message when its <details> is opened.
    host.querySelectorAll(".lf-chat-wrap").forEach((wrap) => {
      wrap.addEventListener("toggle", () => {
        if (!wrap.open) return;
        const log = wrap.querySelector(".lf-chat__log");
        if (log) log.scrollTop = log.scrollHeight;
      });
    });
  },

  scrollChatToBottom(hvId) {
    const log = document.getElementById(`lf-chat-${hvId}`);
    if (log) log.scrollTop = log.scrollHeight;
  },

  // Reward amount for a completed return (credited to the FINDER only).
  LF_RETURN_POINTS: 20,
  // Abuse limit: max rewarded returns per finder per KL day.
  LF_RETURN_DAILY_LIMIT: 3,

  /* Does a suspicious report exist for any claim on this handover's item? */
  claimFlaggedSuspicious(hv) {
    const claimIds = this.data.claims
      .filter((c) => c.itemId === hv.itemId)
      .map((c) => c.id);
    return (this.data.suspicious || []).some((s) => claimIds.includes(s.claimId));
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
      showToast(t("lf_toast_both_confirmed"));
      this.notify(t("lf_notify_returned").replace("{name}", item.name), "overview");

      // ----- Module 3 integration: +LF_RETURN_POINTS to the FINDER's account.
      // Guards: finder ≠ claimant, no suspicious report on the claim, the
      // handover rewards only once, and max LF_RETURN_DAILY_LIMIT per KL day.
      let rewardBlockedNote = "";
      if (hv.rewardGranted) {
        // already credited (e.g. a second confirm click) — no points again
      } else if (!hv.finderId || hv.finderId === "guest" ||
          hv.finderId.toLowerCase() === String(hv.claimantId || "").toLowerCase()) {
        rewardBlockedNote = t("lf_reward_note_real");
      } else if (this.claimFlaggedSuspicious(hv)) {
        rewardBlockedNote = t("lf_reward_note_real");
      } else if ((typeof Store !== "undefined" && Store.countRewardedReturnsForDay(hv.finderId, malaysiaToday())) >= this.LF_RETURN_DAILY_LIMIT) {
        rewardBlockedNote = t("lf_reward_limit").replace("{n}", this.LF_RETURN_DAILY_LIMIT);
        if (hv.finderId === this.meId()) showToast(rewardBlockedNote);
      } else {
        const credited = (typeof Store !== "undefined" && Store.awardToAccount(
          hv.finderId,
          "lf-return:" + hv.id,
          this.LF_RETURN_POINTS,
          t("reason_return_found") + " — " + this.itemLabel(item),
          "lostfound",
          { key: "reason_return_found", params: {} },
        ));
        if (credited) {
          hv.rewardGranted = true;
          // Notify the FINDER via the shared bell (their email, not the
          // current user); saveNotifications dispatches "profile:changed".
          this.notifyFinder(
            hv.finderId,
            `⭐ +${this.LF_RETURN_POINTS} ${t("pts")} — ${t("reason_return_found")}: ${this.itemLabel(item)}`,
            "rewards.html");
        }
      }

      // Demo reward popup: only when the finder is the signed-in user, and it
      // now describes the REAL amount credited (or why nothing was credited).
      if (!hv.rewardShown && hv.finderId === this.meId()) {
        hv.rewardShown = true;
        const blocked = rewardBlockedNote && !hv.rewardGranted;
        this.openModal(`
          <div class="lf-successbox">
            <div class="lf-successbox__icon">🎁</div>
            <h3>${t("lf_reward_title")}</h3>
            <p>${t("lf_reward_desc").replace("{name}", this.escape(this.itemLabel(item)))}</p>
            ${hv.rewardGranted
              ? `<p><strong style="color:var(--gold)">${t("lf_reward_pts_real").replace("{n}", this.LF_RETURN_POINTS)}</strong></p>
                 <p class="lf-finenote" style="padding:0">${t("lf_reward_note_real")}</p>`
              : `<p class="lf-finenote" style="padding:0">${blocked ? rewardBlockedNote : t("lf_reward_note_real")}</p>`}
            <div class="modal__actions"><button type="button" class="btn-primary" data-lf-close>${t("lf_great")}</button></div>
          </div>`);
      }
    } else {
      this.save(this.data);
      showToast(t("lf_toast_confirm_saved"));
    }
    this.renderAll();
  },

  /* Append a notification to a SPECIFIC account's inbox (used to notify the
   * finder about reward points even when someone else clicked the final
   * confirm). Guests cannot receive notifications. */
  notifyFinder(finderEmail, text, link) {
    if (typeof ProfileStore === "undefined") return;
    const email = String(finderEmail || "").toLowerCase();
    if (!email || email === "guest") return;
    const list = ProfileStore.notifications(email);
    list.unshift({
      id: this.uid("n"),
      type: "points",
      text,
      date: new Date().toISOString(),
      read: false,
      link: link || "rewards.html",
    });
    ProfileStore.saveNotifications(email, list); // dispatches "profile:changed"
  },

  sendChat(hvId) {
    const hv = this.data.handovers.find((h) => h.id === hvId);
    const input = document.querySelector(`[data-hv-chat="${hvId}"]`);
    const text = input.value.trim();
    if (!text) return;
    hv.chat = hv.chat || [];
    hv.chat.push({ from: this.meId(), text, at: new Date().toISOString() });
    this.save(this.data);
    input.value = "";

    // Demo auto-reply from the other party so the chat feels alive.
    const other = hv.finderId === this.meId() ? hv.claimantId : hv.finderId;
    setTimeout(() => {
      hv.chat.push({
        from: other,
        text: [t("lf_chat_reply1"), t("lf_chat_reply2"), t("lf_chat_reply3")][Math.floor(Math.random() * 3)],
        at: new Date().toISOString(),
      });
      this.save(this.data);
      this.renderAll();
      this.scrollChatToBottom(hvId);
    }, 900);
    this.renderAll();
    this.scrollChatToBottom(hvId);
  },

  /* ---------- Suspicious claim reporting ---------- */

  openSuspiciousForm(claimId) {
    this.openModal(`
      <h3>${t("lf_suspect_title")}</h3>
      <p class="lf-finenote" style="padding:0">${t("lf_suspect_note")}</p>
      <form id="lf-suspect-form" class="lf-form" style="padding:0" novalidate>
        <label class="lf-field">${t("lf_reason")} <em>*</em>
          <select class="lf-input" id="lf-suspect-reason">
            <option value="">${t("lf_select_reason")}</option>
            <option>${t("lf_reason1")}</option>
            <option>${t("lf_reason2")}</option>
            <option>${t("lf_reason3")}</option>
            <option>${t("lf_reason4")}</option>
          </select>
        </label>
        <label class="lf-field" style="margin-top:10px">${t("lf_suspect_desc")} <em>*</em>
          <textarea class="lf-input" id="lf-suspect-desc" rows="3" maxlength="400" placeholder="${t("lf_suspect_ph")}"></textarea>
        </label>
        <div class="modal__actions">
          <button type="button" class="btn-secondary" data-lf-close>${t("lf_cancel")}</button>
          <button type="submit" class="btn-danger btn-small">${t("lf_submit_report")}</button>
        </div>
      </form>`);
    document.getElementById("lf-suspect-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const reason = document.getElementById("lf-suspect-reason").value;
      const desc = document.getElementById("lf-suspect-desc").value.trim();
      if (!reason || !desc) { showToast(t("lf_suspect_toast")); return; }
      this.data.suspicious.unshift({ id: this.uid("sus"), claimId, reason, desc, date: new Date().toISOString() });
      this.save(this.data);
      this.closeModal();
      showToast(t("lf_suspect_done"));
    });
  },

  /* ---------- Edit / delete own reports ---------- */

  openEdit(id) {
    const item = this.data.items.find((i) => i.id === id);
    if (!item || item.ownerId !== this.meId()) return;
    const isLost = item.kind === "lost";
    this.openModal(`
      <h3>${isLost ? t("lf_edit_lost") : t("lf_edit_found")}</h3>
      <form id="lf-edit-form" class="lf-form" style="padding:0" novalidate>
        <p class="lf-form__err" id="lf-edit-err" hidden></p>
        <label class="lf-field">${t("lf_f_name")} <em>*</em>
          <input type="text" class="lf-input" id="lf-edit-name" maxlength="80" value="${this.escape(this.itemLabel(item))}">
        </label>
        <div class="lf-fieldgrid" style="margin-top:10px">
          <label class="lf-field">${t("lf_f_category")} <em>*</em>
            <select class="lf-input" id="lf-edit-category">
              ${this.CATEGORIES.map((c) => `<option ${c === item.category ? "selected" : ""}>${this.catLabel(c)}</option>`).join("")}
            </select>
          </label>
          <label class="lf-field">${t("lf_f_colour")} <span class="lf-opt">${t("lf_opt")}</span>
            <input type="text" class="lf-input" id="lf-edit-colour" maxlength="30" value="${this.escape(item.colour)}">
          </label>
          <label class="lf-field">${isLost ? t("lf_f_lost_date") : t("lf_f_found_date")} <em>*</em>
            <input type="date" class="lf-input" id="lf-edit-date" value="${item.date}">
          </label>
          <label class="lf-field">${isLost ? t("lf_f_lost_time") : t("lf_f_found_time")} <em>*</em>
            <input type="time" class="lf-input" id="lf-edit-time" value="${item.time}">
          </label>
          <label class="lf-field">${t("lf_dt_location")} <em>*</em>
            <select class="lf-input" id="lf-edit-location">
              ${this.LOCATIONS.map((l) => `<option ${l === item.location ? "selected" : ""}>${this.locLabel(l)}</option>`).join("")}
            </select>
          </label>
          <label class="lf-field" id="lf-edit-locdetails-wrap" ${this.LOCATIONS_NEED_DETAILS.includes(item.location) ? "" : "hidden"}>
            <span id="lf-edit-locdetails-label">${this.escape(this.locDetailLabel(item.location))}</span> <em>*</em>
            <input type="text" class="lf-input" id="lf-edit-locdetails" maxlength="120"
              placeholder="${this.escape(this.locDetailPlaceholder(item.location))}"
              value="${this.escape(item.locationDetails || "")}">
          </label>
          ${!isLost ? `<label class="lf-field">${t("lf_dt_collect_loc")} <em>*</em>
            <input type="text" class="lf-input" id="lf-edit-collection" maxlength="80" value="${this.escape(item.collection || "")}"></label>` : ""}
        </div>
        <label class="lf-field" style="margin-top:10px">${t("lf_f_desc")}
          <textarea class="lf-input" id="lf-edit-desc" rows="3" maxlength="400">${this.escape(item.desc || "")}</textarea>
        </label>
        ${!isLost ? `<label class="lf-field" style="margin-top:10px">🔒 ${t("lf_dt_verify")} <em>*</em>
          <input type="text" class="lf-input" id="lf-edit-verify" maxlength="200" value="${this.escape(item.verify || "")}"></label>` : ""}
        <div class="modal__actions">
          <button type="button" class="btn-secondary" data-lf-close>${t("lf_cancel")}</button>
          <button type="submit" class="btn-primary">${t("lf_save")}</button>
        </div>
      </form>`);

    document.getElementById("lf-edit-form").addEventListener("submit", (e) => {
      e.preventDefault();
      // details field follows the (possibly newly chosen) category
      const editNeedDetails = this.syncLocDetails("lf-edit-location", "lf-edit-locdetails-wrap", "lf-edit-locdetails", "lf-edit-locdetails-label");
      const req = isLost
        ? [["lf-edit-name"], ["lf-edit-category"], ["lf-edit-colour"], ["lf-edit-date"], ["lf-edit-time"], ["lf-edit-location"]]
        : [["lf-edit-name"], ["lf-edit-category"], ["lf-edit-date"], ["lf-edit-time"], ["lf-edit-location"], ["lf-edit-collection"], ["lf-edit-verify"]];
      if (editNeedDetails) req.push(["lf-edit-locdetails"]);
      const missing = req.filter(([id]) => !document.getElementById(id).value.trim()).length;
      if (missing) {
        document.getElementById("lf-edit-err").hidden = false;
        document.getElementById("lf-edit-err").textContent = t("lf_fill_all");
        return;
      }
      item.name = document.getElementById("lf-edit-name").value.trim();
      item.category = document.getElementById("lf-edit-category").value;
      item.colour = document.getElementById("lf-edit-colour").value.trim();
      item.date = document.getElementById("lf-edit-date").value;
      item.time = document.getElementById("lf-edit-time").value;
      item.location = document.getElementById("lf-edit-location").value;
      // save/clear the specific location together with the category
      item.locationDetails = editNeedDetails
        ? document.getElementById("lf-edit-locdetails").value.trim()
        : "";
      item.desc = document.getElementById("lf-edit-desc").value.trim();
      if (!isLost) {
        item.collection = document.getElementById("lf-edit-collection").value.trim();
        item.verify = document.getElementById("lf-edit-verify").value.trim();
      }
      this.save(this.data);
      this.closeModal();
      showToast(t("lf_edit_updated"));
    });
  },

  confirmDelete(id) {
    const item = this.data.items.find((i) => i.id === id);
    if (!item || item.ownerId !== this.meId()) return;
    this.openModal(`
      <h3>${t("lf_delete_title")}</h3>
      <p>${t("lf_delete_desc").replace("{name}", this.escape(this.itemLabel(item)))}</p>
      <div class="modal__actions">
        <button type="button" class="btn-secondary" data-lf-close>${t("lf_cancel")}</button>
        <button type="button" class="btn-danger" id="lf-delete-confirm">${t("lf_delete")}</button>
      </div>`);
    document.getElementById("lf-delete-confirm").addEventListener("click", () => {
      this.data.items = this.data.items.filter((i) => i.id !== id);
      this.data.claims = this.data.claims.filter((c) => c.itemId !== id);
      this.data.handovers = this.data.handovers.filter((h) => h.itemId !== id);
      this.save(this.data);
      this.closeModal();
      showToast(t("lf_deleted"));
    });
  },

  /* ---------- Renderers ---------- */

  renderAll() {
    this.renderOverview();
    this.renderBrowse();
    this.renderMatches();
    this.renderMyReports();
    this.renderClaims();
    this.updateNavBadge();
  },

  renderOverview() {
    const d = this.data;
    const me = this.meId();
    // Privacy: stats never leak other people's found items. Lost counts are
    // public totals; found/claims/returned counts are personal to the viewer.
    const matches = this.computeMatches(d);
    const publicLost = this.publicItems(d);
    const myFound = d.items.filter((i) => i.kind === "found" && i.ownerId === me);
    const pendingClaims = d.claims.filter((c) =>
      c.status === "Pending" && this.isInvolved(c)).length;
    const returned = d.items.filter((i) =>
      i.status === "Returned" && this.isInvolved(i)).length;

    const stat = (value, label, cls) => `
      <div class="lf-stat lf-stat--${cls}">
        <div class="lf-stat__value">${value}</div>
        <p class="lf-stat__label">${label}</p>
      </div>`;
    document.getElementById("lf-stats").innerHTML =
      stat(publicLost.length, t("lf_stat_lost"), "lost") +
      stat(myFound.length, t("lf_stat_found"), "found") +
      stat(matches.length, t("lf_stat_matches"), "match") +
      stat(pendingClaims, t("lf_stat_pending"), "claims") +
      stat(returned, t("lf_stat_returned"), "returned");

    const mini = (item, extra) => `
      <li data-detail="${item.id}" role="button" tabindex="0">
        ${this.photoHtml(item, "lf-thumb")}
        <div class="lf-minilist__meta">
          <p class="lf-minilist__title">${this.escape(this.itemLabel(item))}</p>
          <p class="lf-minilist__sub">${this.escape(this.fullLocation(item))} · ${this.fmtWhen(item)}</p>
        </div>
        <div class="lf-minilist__side">${extra || this.statusBadge(item.status)}</div>
      </li>`;

    // public open lost reports + (signed-in) my own lost reports, newest first
    const recentLost = publicLost.slice()
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 4);
    // found items: only ones I posted (or am otherwise allowed to see)
    const recentFound = d.items.filter((i) => i.kind === "found" && this.canSee(i))
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 4);
    document.getElementById("lf-recent-lost").innerHTML =
      recentLost.map((i) => mini(i)).join("") || `<li class="lf-empty-min">${t("lf_no_lost_reports")}</li>`;
    document.getElementById("lf-recent-found").innerHTML =
      recentFound.map((i) => mini(i)).join("") || `<li class="lf-empty-min">${t("lf_no_found_reports")}</li>`;

    document.getElementById("lf-overview-matches").innerHTML =
      matches.slice(0, 3).map((m) => mini(m.found,
        `<span class="lf-badge lf-badge--potential-match">${t("lf_match_pct").replace("{n}", m.score)}</span>`)).join("") ||
      `<li class="lf-empty-min">${t("lf_no_matches_auto")}</li>`;

    // Heatmap: count lost reports per location (demo data). The heatmap lives
    // inside a collapsed <details>; guard in case its host is ever missing.
    // Outline stroke icons inherit the tile colour via currentColor.
    const S = (d) => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const LOC_ICONS = {
      "Library": S('<path d="M12 6c-1.8-1.4-4.2-2-8-2v14c3.8 0 6.2.6 8 2 1.8-1.4 4.2-2 8-2V4c-3.8 0-6.2.6-8 2z"/><path d="M12 6v14"/>'),
      "Lecture Halls": S('<rect x="3" y="4" width="18" height="11" rx="1.5"/><path d="M7 8h6M7 11h9"/><path d="M12 15v3"/><path d="M8.5 21l3.5-3 3.5 3"/>'),
      "Cafeteria": S('<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3"/><path d="M9.5 3v18"/><path d="M17 3c-1.8 1.5-2.5 3.5-2.5 6 0 1.8 1 3 2.5 3v9"/><path d="M17 3v9"/>'),
      "Residential Colleges": S('<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>'),
      "Sports Centre": S('<path d="M4 12h16"/><rect x="2" y="9" width="3.5" height="6" rx="1"/><rect x="18.5" y="9" width="3.5" height="6" rx="1"/>'),
      "Student Centre": S('<circle cx="9" cy="8" r="3"/><path d="M3.5 20c.5-3.5 2.7-5.5 5.5-5.5s5 2 5.5 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.6c2.6.3 4.1 2.2 4.5 5.4"/>'),
    };
    const counts = this.LOCATIONS.map((loc) => ({
      // public lost reports only (heatmap is a public stat)
      loc,
      n: this.publicItems(d).filter((i) => i.location === loc).length,
    }));
    const total = counts.reduce((s, c) => s + c.n, 0);
    const totalBadge = document.getElementById("lf-heatmap-total");
    if (totalBadge) {
      totalBadge.textContent = t("lf_heat_total_short").replace("{n}", total);
      totalBadge.hidden = total === 0;
    }
    const max = Math.max(...counts.map((c) => c.n), 1);
    const heatHost = document.getElementById("lf-heatmap");
    if (heatHost) heatHost.innerHTML = counts.map((c) => {
      const level = c.n === 0 ? 0 : Math.ceil((c.n / max) * 3);
      return `
        <div class="lf-heat lf-heat--level-${level}" title="${t("lf_lost_reports_in").replace("{n}", c.n).replace("{loc}", this.locLabel(c.loc))}">
          <span class="lf-heat__icon" aria-hidden="true">${LOC_ICONS[c.loc] || ""}</span>
          <span class="lf-heat__name">${this.locLabel(c.loc)}</span>
          <span class="lf-heat__count" aria-label="${t("lf_lost_report_n").replace("{n}", c.n)}">${c.n}</span>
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
      const labels = { high: t("lf_high_match"), medium: t("lf_medium_match"), low: t("lf_low_match") };
      const title = m.lost.name === m.found.name
        ? this.escape(m.lost.name)
        : `${this.escape(m.lost.name)} ↔ ${this.escape(m.found.name)}`;
      const side = (item, kindLabel, cls, limited) => `
        <div class="lf-matchcard__side">
          ${this.photoHtml(item, "lf-thumb")}
          <div class="lf-matchcard__sideinfo">
            <p class="lf-matchcard__kind lf-matchcard__kind--${cls}">${kindLabel}</p>
            <p class="lf-matchcard__itemname">${this.escape(this.itemLabel(item))}</p>
            <p class="lf-matchcard__line">${this.catLabel(item.category)} · ${this.escape(item.colour || "")}</p>
            <p class="lf-matchcard__line">${this.escape(this.fullLocation(item))} · ${this.fmtWhen(item)}</p>
            <p class="lf-matchcard__line">${t("lf_reported_by_line").replace("{who}", this.escape(this.userName(item.ownerId)))}</p>
            ${limited ? `<p class="lf-matchcard__line">🔒 ${t("lf_match_limited")}</p>` : ""}
          </div>
        </div>`;
      // Found side is a LIMITED "possible match" card unless I am the finder:
      // no collection point / private verification details are shown here.
      const iAmFinder = m.found.ownerId === this.meId();
      return `
        <div class="lf-matchcard lf-matchcard--${level}">
          <div class="lf-matchcard__head">
            <h3>${title}</h3>
            <div class="lf-matchcard__headright">
              <span class="lf-matchbadge lf-matchbadge--${level}">${labels[level]}</span>
              <span class="lf-matchcard__score-num lf-matchcard__score-num--${level}">${m.score}%</span>
            </div>
          </div>
          <div class="lf-scorebar"><span class="lf-scorebar__fill--${level}" style="width:${m.score}%"></span></div>
          <p class="lf-matchcard__caption">${t("lf_similarity")}</p>
          <div class="lf-matchcard__grid">
            ${side(m.lost, t("lf_k_lost"), "lost", false)}
            ${side(m.found, t("lf_k_found"), "found", !iAmFinder)}
          </div>
          <details class="lf-matchcard__why">
            <summary>${t("lf_why").replace("{n}", m.reasons.length)}</summary>
            <ul>${m.reasons.map((r) => `<li>${this.escape(r)}</li>`).join("")}</ul>
          </details>
          <div class="lf-matchcard__actions">
            <button type="button" class="btn-secondary btn-small" data-m-lost="${m.lost.id}">${t("lf_view_lost")}</button>
            <button type="button" class="btn-secondary btn-small" data-m-found="${m.found.id}">${t("lf_view_found")}</button>
            ${!iAmFinder && !["Returned", "Closed"].includes(m.found.status)
              ? `<button type="button" class="btn-primary btn-small" data-m-claim="${m.found.id}">${t("lf_submit_claim")}</button>` : ""}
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
    const mine = this.data.items.filter((i) => i.ownerId === this.meId());
    const matchScores = {};
    this.computeMatches(this.data).forEach((m) => {
      matchScores[m.lost.id] = Math.max(matchScores[m.lost.id] || 0, m.score);
      matchScores[m.found.id] = Math.max(matchScores[m.found.id] || 0, m.score);
    });

    const myLost = mine.filter((i) => i.kind === "lost");
    const myFound = mine.filter((i) => i.kind === "found");
    document.getElementById("lf-my-lost").innerHTML =
      myLost.map((i) => this.itemCard(i, matchScores[i.id])).join("") ||
      `<div class="lf-empty" style="grid-column:1/-1"><div class="lf-empty__icon">🔎</div><h3>${t("lf_no_lost")}</h3><p>${t("lf_no_lost_desc")}</p></div>`;
    document.getElementById("lf-my-found").innerHTML =
      myFound.map((i) => this.itemCard(i, matchScores[i.id])).join("") ||
      `<div class="lf-empty" style="grid-column:1/-1"><div class="lf-empty__icon">📦</div><h3>${t("lf_no_found")}</h3><p>${t("lf_no_found_desc")}</p></div>`;

    // AI Matches tab shows matches for MY lost reports only (rule 3); the
    // computeMatches helper already filters both sides by visibility.
    const myMatches = this.computeMatches(this.data);
    const row = (title, meta, side, detailId) => `
      <li data-detail="${detailId}" role="button" tabindex="0">
        <div class="lf-minilist__meta"><p class="lf-minilist__title">${title}</p><p class="lf-minilist__sub">${meta}</p></div>
        <div class="lf-minilist__side">${side}</div>
      </li>`;
    document.getElementById("lf-my-matches").innerHTML =
      myMatches.map((m) => row(
        `🤖 ${this.escape(m.lost.name)} ↔ ${this.escape(m.found.name)}`,
        `🤖 ${this.escape(this.fullLocation(m.lost))} / ${this.escape(this.fullLocation(m.found))} · ${t("lf_matching_signals").replace("{n}", m.reasons.length)}`,
        `<span class="lf-badge lf-badge--potential-match">${m.score}%</span>`,
        m.found.id)).join("") ||
      `<li class="lf-empty-min">${t("lf_no_mymatches")}</li>`;

    const myClaims = this.data.claims.filter((c) => c.claimantId === this.meId());
    document.getElementById("lf-my-claims").innerHTML =
      myClaims.map((c) => {
        const item = this.data.items.find((i) => i.id === c.itemId);
        return row(
          `${t("lf_claim_prefix").replace("{name}", item ? this.escape(this.itemLabel(item)) : t("lf_deleted_item"))}`,
          `${t("lf_submitted").replace("{when}", new Date(c.date).toLocaleString()).replace("{who}", this.escape(this.userName(c.finderId)))}`,
          this.statusBadge(c.status), c.itemId);
      }).join("") || `<li class="lf-empty-min">${t("lf_no_claims")}</li>`;

    const myHandovers = this.data.handovers.filter((h) => h.finderId === this.meId() || h.claimantId === this.meId());
    document.getElementById("lf-my-handovers").innerHTML =
      myHandovers.map((h) => {
        const item = this.data.items.find((i) => i.id === h.itemId);
        return row(
          `${t("lf_handover").replace("{name}", item ? this.escape(this.itemLabel(item)) : t("lf_deleted_item"))}`,
          `${this.locLabel(h.location)} · ${new Date(h.date).toLocaleDateString()} · ${this.statusLabel(h.status)}`,
          this.statusBadge(h.status === "Completed" ? "Returned" : "Ready for Collection"), h.itemId);
      }).join("") || `<li class="lf-empty-min">${t("lf_no_handovers")}</li>`;

    ["lf-my-lost", "lf-my-found"].forEach((id) => this.bindItemCardActions(id));
    ["lf-my-matches", "lf-my-claims", "lf-my-handovers"].forEach((id) => {
      document.getElementById(id).querySelectorAll("[data-detail]").forEach((li) =>
        li.addEventListener("click", () => this.openDetail(li.dataset.detail)));
    });
  },

  renderClaims() {
    const myClaims = this.data.claims.filter((c) => c.claimantId === this.meId());
    const incoming = this.data.claims.filter((c) => c.finderId === this.meId());
    // History (handovers incl. chat, claims) is visible only to the two
    // involved accounts (finder + claimant) — never to other users/guests.
    const handovers = this.data.handovers
      .filter((h) => this.isInvolved(h))
      .sort((a, b) => {
        const done = (h) => h.status === "Completed" ? 1 : 0;
        return done(a) - done(b);
      });

    const claimRow = (c, incomingView) => {
      const item = this.data.items.find((i) => i.id === c.itemId);
      const who = incomingView
        ? t("lf_from").replace("{who}", this.escape(this.userName(c.claimantId)))
        : t("lf_to").replace("{who}", this.escape(this.userName(c.finderId)));
      const when = new Date(c.date).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
      return `
        <li data-detail="${c.itemId}" role="button" tabindex="0">
          <div class="lf-minilist__meta">
            <div class="lf-claimrow__top">
              <p class="lf-minilist__title">${item ? this.escape(this.itemLabel(item)) : t("lf_deleted_item")}</p>
              ${this.statusBadge(c.status)}
            </div>
            <p class="lf-claimrow__who">${who} · ${when}</p>
            <p class="lf-claimrow__field"><span class="lf-claimrow__label">${t("lf_dt_marking")}</span>“${this.escape(c.marking)}”</p>
            <p class="lf-claimrow__field"><span class="lf-claimrow__label">${t("lf_dt_condition")}</span>“${this.escape(c.condition)}”</p>
          </div>
          <div class="lf-minilist__side">${incomingView && c.status === "Pending" ? `
            <div class="lf-claimrow__actions">
              <button type="button" class="btn-primary btn-small" data-accept-claim="${c.id}">${t("lf_accept")}</button>
              <button type="button" class="btn-danger btn-small" data-reject-claim="${c.id}">${t("lf_reject")}</button>
              <button type="button" class="btn-secondary btn-small" data-suspect="${c.id}">${t("lf_suspicious")}</button>
            </div>` : ""}
          </div>
        </li>`;
    };

    document.getElementById("lf-claims-mine").innerHTML =
      myClaims.map((c) => claimRow(c, false)).join("") ||
      `<li class="lf-empty-min">${t("lf_no_claims_mine")}</li>`;
    document.getElementById("lf-claims-incoming").innerHTML =
      incoming.map((c) => claimRow(c, true)).join("") ||
      `<li class="lf-empty-min">${t("lf_no_claims_incoming")}</li>`;
    document.getElementById("lf-claims-handovers").innerHTML =
      handovers.map((h) => this.handoverCard(h)).join("") ||
      `<div class="lf-empty lf-empty--compact">${t("lf_no_handovers_yet")}</div>`;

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

// Demo User Switch: re-render all views (and the AI-matches badge) for the
// newly selected account — visibility rules and notification state re-derive
// from the new identity (meId()).
document.addEventListener("session:changed", () => {
  if (!LF.data) return; // page not initialised
  LF.renderAll();
});
