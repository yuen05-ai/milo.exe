/* milo.exe — Module 2: Smart Borrowing System — mock data (Phase V2.1)
 *
 * All data is MOCK/demo data. Nothing here touches the Rewards ledger
 * (per-account ledger, key "milo_rewards_v3") — borrowing uses its own
 * key "milo_borrow_v1".
 *
 * ASSET LICENCE NOTE
 * ------------------
 * Item photos use inline SVG data-URI placeholders generated in
 * placeholderImage() below (original, licence-free). No external image
 * assets are bundled in this phase. If real photos are added later, record
 * their source + licence in this block.
 */

/* ---------- UUM campus locations (provisional, editable) ---------- */

const BORROW_LOCATIONS = [
  "INASIS MAS",
  "INASIS TNB",
  "INASIS Proton",
  "INASIS Tradewinds",
  "INASIS Perodua",
  "INASIS Sime Darby",
  "INASIS TM",
  "INASIS Bank Islam",
  "INASIS MISC",
  "INASIS BSN",
  "INASIS Yayasan Al-Bukhary",
  "INASIS Bank Muamalat",
  "INASIS SME Bank",
  "INASIS Bank Rakyat",
  "INASIS Maybank",
  "Sultanah Bahiyah Library (PSB)",
  "Varsity Mall",
  "Hijau Kuning Cafeteria",
  "Short semester starts 12 Jan", // placeholder — replace when real dates known
  "Sports Centre",
  "U-Assist",
  "Other Campus Location",
].filter((l) => !l.startsWith("Short semester")); // drop placeholder until needed

/* V2.7: six broad campus areas (aligned with Module 1) + deterministic
 * mapping from detailed locations. Original detailed values are preserved
 * on records; ambiguous values map to "Other Campus Location" and require
 * user confirmation rather than an incorrect guess. */
const BORROW_AREAS = ["Library", "Lecture Halls", "Cafeteria", "Residential Colleges", "Sports Centre", "Student Centre", "Other Campus Location"];

function borrowAreaFor(location) {
  const l = String(location || "").toLowerCase();
  if (/library|psb|perpustakaan/.test(l)) return "Library";
  if (/inasis|residential|kolej/.test(l)) return "Residential Colleges";
  if (/cafeteria|kafetaria|mall/.test(l)) return "Cafeteria";
  if (/sports|sukan/.test(l)) return "Sports Centre";
  if (/u-assist|student centre|student center/.test(l)) return "Student Centre";
  if (/lecture|dewan|lecture hall/.test(l)) return "Lecture Halls";
  return "Other Campus Location";
}

function borrowAreaList() { return BORROW_AREAS.slice(); }

/* V2.7.7: display-label translation helpers. Stored values/IDs are never
 * changed — only the rendered option text follows the active language. */
function subSlug(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, ""); }
function subLabel(s) {
  if (typeof t === "function") { const k = "sub_" + subSlug(s); const v = (typeof I18N !== "undefined" && I18N[getLang()] && I18N[getLang()][k]) || null; if (v) return v; }
  return s;
}
function catLabel(id, fallback) {
  if (typeof t === "function") { const k = "cat_" + id; const v = (typeof I18N !== "undefined" && I18N[getLang()] && I18N[getLang()][k]) || null; if (v) return v; }
  return fallback;
}
function areaLabel(a) {
  if (typeof t === "function") { const k = "area_" + subSlug(a); const v = (typeof I18N !== "undefined" && I18N[getLang()] && I18N[getLang()][k]) || null; if (v) return v; }
  return a;
}

/* V2.7: build grouped location options — detailed locations preserved,
 * grouped under their broad campus area. Detailed values remain the actual
 * option values so existing records never break. */
function borrowGroupedLocationOptions(selectedValue) {
  const groups = {};
  borrowLocationList().forEach((l) => {
    const area = borrowAreaFor(l);
    (groups[area] = groups[area] || []).push(l);
  });
  let html = `<option value="">${typeof t === "function" ? t("sb_all_locations") : "All locations"}</option>`;
  borrowAreaList().forEach((area) => {
    const items = groups[area] || [];
    if (!items.length) return;
    html += `<optgroup label="${area}">`;
    items.forEach((l) => {
      html += `<option value="${l}" ${l === selectedValue ? "selected" : ""}>${l}</option>`;
    });
    html += "</optgroup>";
  });
  return html;
}

/* ---------- Hierarchical categories ---------- */

const BORROW_CATEGORIES = [
  { id: "stationery", name: "Stationery & Academic Supplies",
    subs: ["Calculator", "Pen", "Ruler", "Textbook"] },
  { id: "electronics", name: "Electronics",
    subs: ["Charger", "Power Bank", "USB Cable", "Adapter", "Camera"] },
  { id: "clothing", name: "Clothing & Accessories",
    subs: ["Jacket", "Tie", "Blazer", "Shoes"] },
  { id: "daily", name: "Daily Essentials",
    subs: ["Umbrella", "Raincoat"] },
  { id: "sports", name: "Sports Equipment",
    subs: ["Badminton Racket", "Football", "Basketball"] },
  { id: "presentation", name: "Presentation Equipment",
    subs: ["Presentation Clicker", "HDMI Cable"] },
  { id: "tools", name: "Tools & Equipment",
    subs: ["Screwdriver", "Measuring Tape", "Tripod"] },
  { id: "others", name: "Others", subs: [] },
];

/* ---------- Item owners (mock) ---------- */

const BORROW_OWNERS = [
  { id: "Aisyah2399", name: "Nur Aisyah", rating: 4.9, trips: 23 },
  { id: "Weijian07", name: "Lim Wei Jian", rating: 4.7, trips: 15 },
  { id: "Danish.03", name: "Danish Hakim", rating: 4.8, trips: 31 },
  { id: "MeiLing_2", name: "Choo Mei Ling", rating: 5.0, trips: 12 },
  { id: "Arvind_S", name: "Arvind Sivakumar", rating: 4.6, trips: 9 },
  { id: "SitiNur_88", name: "Siti Nurhaliza", rating: 4.8, trips: 20 },
];

/* ---------- Mock item listings ---------- */

const BORROW_ITEMS = [
  {
    id: "it-001", name: "Casio fx-570EX Calculator",
    category: "stationery", sub: "Calculator",
    brand: "Casio", model: "fx-570EX ClassWiz",
    desc: "Standard exam-approved scientific calculator. Comes with a hard case and fresh batteries.",
    condition: "Like new", available: true,
    location: "INASIS MAS", owner: "Aisyah2399",
    rating: 4.9, maxDays: 14, wishes: 12,
    emoji: "🧮",
  },
  {
    id: "it-002", name: "Anker Power Bank 20000mAh",
    category: "electronics", sub: "Power Bank",
    brand: "Anker", model: "PowerCore 20000",
    desc: "High-capacity power bank, two USB outputs. Charges a phone about 4–5 times. Please return charged above 50%.",
    condition: "Good", available: true,
    location: "Sultanah Bahiyah Library (PSB)", owner: "Weijian07",
    rating: 4.7, maxDays: 3, wishes: 41,
    emoji: "🔋",
  },
  {
    id: "it-003", name: "Apple 20W USB-C Charger",
    category: "electronics", sub: "Charger",
    brand: "Apple", model: "A2305 20W adapter",
    desc: "Fast charger for iPhone / iPad. Cable not included — bring your own Lightning or USB-C cable.",
    condition: "Good", available: true,
    location: "INASIS Proton", owner: "Danish.03",
    rating: 4.8, maxDays: 2, wishes: 18,
    emoji: "🔌",
  },
  {
    id: "it-004", name: "Automatic Umbrella (compact)",
    category: "daily", sub: "Umbrella",
    brand: "Generic", model: "3-fold auto open/close",
    desc: "Compact umbrella that fits a backpack side pocket. Perfect for the sudden UUM afternoon rain.",
    condition: "Good", available: true,
    location: "Hijau Kuning Cafeteria", owner: "MeiLing_2",
    rating: 5.0, maxDays: 2, wishes: 27,
    emoji: "☂️",
  },
  {
    id: "it-005", name: "Logitech Presentation Clicker",
    category: "presentation", sub: "Presentation Clicker",
    brand: "Logitech", model: "R700 Laser Presenter",
    desc: "Wireless presenter with red laser pointer, plug-and-play USB receiver included. Ideal for class presentations.",
    condition: "Like new", available: true,
    location: "INASIS Tradewinds", owner: "SitiNur_88",
    rating: 4.8, maxDays: 5, wishes: 9,
    emoji: "🖥️",
  },
  {
    id: "it-006", name: "Yonex Badminton Racket",
    category: "sports", sub: "Badminton Racket",
    brand: "Yonex", model: "Nanoray Light 18i",
    desc: "Lightweight racket with fresh grip. Shuttlecocks not included. Sports Complex courts are bookable via U-Assist.",
    condition: "Good", available: true,
    location: "Sports Centre", owner: "Arvind_S",
    rating: 4.6, maxDays: 4, wishes: 15,
    emoji: "🏸",
  },
  {
    id: "it-007", name: "Formal Blazer (M, navy)",
    category: "clothing", sub: "Blazer",
    brand: "G2000", model: "Navy slim fit, size M",
    desc: "Navy blazer for presentations, interviews and formal dinners. Dry-cleaned before each listing.",
    condition: "Like new", available: true,
    location: "INASIS Maybank", owner: "MeiLing_2",
    rating: 5.0, maxDays: 7, wishes: 6,
    emoji: "🧥",
  },
  {
    id: "it-008", name: "Canon EOS M50 Camera",
    category: "electronics", sub: "Camera",
    brand: "Canon", model: "EOS M50 Mark II + 15-45mm",
    desc: "Mirrorless camera for event shoots and assignment videos. Includes battery, charger and 32GB card. Please handle with care.",
    condition: "Good", available: true,
    location: "INASIS Sime Darby", owner: "Weijian07",
    rating: 4.7, maxDays: 3, wishes: 52,
    emoji: "📷",
  },
  {
    id: "it-009", name: "HDMI Cable 2m",
    category: "presentation", sub: "HDMI Cable",
    brand: "Ugreen", model: "HDMI 2.0, 2 metres",
    desc: "For connecting laptops to classroom projectors and TVs. Supports 4K@60Hz.",
    condition: "Good", available: true,
    location: "Varsity Mall", owner: "Danish.03",
    rating: 4.8, maxDays: 7, wishes: 11,
    emoji: "🔗",
  },
  {
    id: "it-010", name: "Precision Screwdriver Set",
    category: "tools", sub: "Screwdriver",
    brand: "Xiaomi", model: "Wiha 24-in-1 precision kit",
    desc: "Precision bits for laptop/phone repairs. Magnetic case, all bits accounted for.",
    condition: "Like new", available: true,
    location: "INASIS TNB", owner: "Arvind_S",
    rating: 4.6, maxDays: 3, wishes: 8,
    emoji: "🪛",
  },
  {
    id: "it-011", name: "Organic Chemistry Textbook",
    category: "stationery", sub: "Textbook",
    brand: "Pearson", model: "Carey 11th edition",
    desc: "Reference copy for Chemistry II. Some highlighting inside, pages intact.",
    condition: "Fair", available: true,
    location: "INASIS Bank Islam", owner: "SitiNur_88",
    rating: 4.8, maxDays: 30, wishes: 5,
    emoji: "📗",
  },
  {
    id: "it-012", name: "JBL Bluetooth Speaker",
    category: "electronics", sub: "Adapter",
    brand: "JBL", model: "Go 3 portable speaker",
    desc: "Small speaker for study-group sessions and events. Please return charged.",
    condition: "Good", available: false,
    location: "INASIS MISC", owner: "Aisyah2399",
    rating: 4.9, maxDays: 2, wishes: 33,
    emoji: "🔊",
  },
  {
    id: "it-013", name: "Measuring Tape 5m",
    category: "tools", sub: "Measuring Tape",
    brand: "Stanley", model: "FatMax 5m",
    desc: "Sturdy retractable tape for project and event setup.",
    condition: "Good", available: true,
    location: "U-Assist", owner: "Danish.03",
    rating: 4.8, maxDays: 7, wishes: 3,
    emoji: "📐",
  },
  {
    id: "it-014", name: "Nike Soccer Ball size 5",
    category: "sports", sub: "Football",
    brand: "Nike", model: "Pitch training ball",
    desc: "Training ball, inflated and match-ready. Return it deflated not required — just clean.",
    condition: "Good", available: true,
    location: "Sports Centre", owner: "Weijian07",
    rating: 4.7, maxDays: 3, wishes: 14,
    emoji: "⚽",
  },
  {
    id: "it-015", name: "Manfrotto Phone Tripod",
    category: "tools", sub: "Tripod",
    brand: "Manfrotto", model: "CompactAction smart",
    desc: "Light tripod with phone clamp and ball head. Good for recording presentations and TikTok projects.",
    condition: "Like new", available: true,
    location: "INASIS BSN", owner: "MeiLing_2",
    rating: 5.0, maxDays: 5, wishes: 19,
    emoji: "🎥",
  },
  {
    id: "it-016", name: "Raincoat (one-size)",
    category: "daily", sub: "Raincoat",
    brand: "Crocodile", model: "Adult poncho, one size",
    desc: "Lightweight poncho for motorbike riders on rainy days. Folds into its own pouch.",
    condition: "Good", available: false,
    location: "INASIS Perodua", owner: "SitiNur_88",
    rating: 4.8, maxDays: 1, wishes: 7,
    emoji: "🧴",
  },
  {
    id: "it-017", name: "Spalding Basketball size 7",
    category: "sports", sub: "Basketball",
    brand: "Spalding", model: "TF Showcase indoor/outdoor",
    desc: "Indoor/outdoor basketball, good grip. Ball pump available on request.",
    condition: "Good", available: true,
    location: "Sports Centre", owner: "Arvind_S",
    rating: 4.6, maxDays: 3, wishes: 10,
    emoji: "🏀",
  },
  {
    id: "it-018", name: "USB-C to USB-C Cable 1m",
    category: "electronics", sub: "USB Cable",
    brand: "Baseus", model: "100W braided cable",
    desc: "Fast-charge cable up to 100W. Supports data transfer.",
    condition: "Like new", available: true,
    location: "INASIS Yayasan Al-Bukhary", owner: "Aisyah2399",
    rating: 4.9, maxDays: 2, wishes: 22,
    emoji: "🧵",
  },
  {
    id: "it-019", name: "Neck Tie (burgundy)",
    category: "clothing", sub: "Tie",
    brand: "Padini", model: "Burgundy classic tie",
    desc: "Presentable tie for formal presentations and interviews. Lightly ironed before lending.",
    condition: "Good", available: true,
    location: "INASIS Bank Rakyat", owner: "Danish.03",
    rating: 4.8, maxDays: 3, wishes: 4,
    emoji: "👔",
  },
  {
    id: "it-020", name: "Anker 65W GaN Adapter",
    category: "electronics", sub: "Adapter",
    brand: "Anker", model: "Nano II 65W",
    desc: "Compact GaN wall adapter for laptops and phones (USB-C). Ideal when your laptop charger dies before submission week.",
    condition: "Like new", available: true,
    location: "Sultanah Bahiyah Library (PSB)", owner: "Aisyah2399",
    rating: 4.9, maxDays: 3, wishes: 35,
    emoji: "⚡",
  },
  {
    id: "it-021", name: "Badminton Shuttlecocks (tube)",
    category: "sports", sub: "Badminton Racket",
    brand: "RSL", model: "No.4 speed, tube of 6",
    desc: "Half tube of training shuttles remaining. Listed under rackets for convenience.",
    condition: "Good", available: true,
    location: "INASIS SME Bank", owner: "SitiNur_88",
    rating: 4.8, maxDays: 2, wishes: 6,
    emoji: "🪶",
  },
  {
    id: "it-022", name: "Casual White Sneakers (42)",
    category: "clothing", sub: "Shoes",
    brand: "Adidas", model: "Grand Court, EU 42",
    desc: "Clean white sneakers for formal events when your only pair gave up. Wiped and aired after every borrow.",
    condition: "Fair", available: true,
    location: "INASIS TM", owner: "Arvind_S",
    rating: 4.6, maxDays: 2, wishes: 13,
    emoji: "👟",
  },
  {
    id: "it-023", name: "Scientific Ruler Set",
    category: "stationery", sub: "Ruler",
    brand: "Faber-Castell", model: "30cm set + French curves",
    desc: "Full drafting set for engineering drawings: 30cm ruler, set squares, French curves.",
    condition: "Good", available: true,
    location: "INASIS Bank Muamalat", owner: "MeiLing_2",
    rating: 5.0, maxDays: 14, wishes: 2,
    emoji: "📏",
  },
  {
    id: "it-024", name: "Gaming Laptop Cooler Pad",
    category: "electronics", sub: "Adapter",
    brand: "Cooler Master", model: "Notepal X150R",
    desc: "Laptop cooling pad with two fan speeds, USB powered. Useful during long simulation runs.",
    condition: "Good", available: true,
    location: "INASIS MAS", owner: "Weijian07",
    rating: 4.7, maxDays: 7, wishes: 9,
    emoji: "💻",
  },
];

/* ---------- Demo users (stable IDs; real accounts come with the backend) ----------
 * BORROW_USERS powers the Demo User Switcher. BORROW_CURRENT_USER is the default
 * identity for sessions created before the switcher existed (schema ≤ 2). */

const BORROW_USERS = SAPE_DEMO_USERS; // canonical roster lives in js/demo-users.js

/* Resolve a borrow user's notification email:
 * - "current"  -> the logged-in account (usr-demo-self plays the session user)
 * - a fixed address -> that Account.SAMPLES demo account
 * - undefined -> null (notifications stay inside the borrow module only) */
/* Resolve a borrow user's notification email (the OWNER's inbox):
 * - "current"  -> the logged-in account (usr-demo-self plays the session user)
 * - a fixed address -> that mapped demo account (Account.SAMPLES roster)
 * - no email   -> a stable per-persona address derived from the roster entry
 *                 ("<displayId>@student.uum.edu.my"), matching the account the
 *                 global Switch Demo User creates for that persona — so every
 *                 notification lands in its owner's OWN per-account inbox,
 *                 never a shared one.
 * Returns null only for guests ("current" while signed out) — a guest has no
 * inbox to receive anything. */
function borrowUserEmail(userId) {
  const u = BORROW_USERS.find((x) => x.id === userId);
  if (!u) return null;
  if (u.email === "current") {
    const me = typeof Account !== "undefined" ? Account.current() : null;
    return me ? me.email : null;
  }
  if (u.email) return u.email;
  return u.displayId.toLowerCase().replace(/[^a-z0-9]+/g, "") + "@student.uum.edu.my";
}

/* Shared hash link for a borrow notification ref ("txn:x" / "conv:x" /
 * "offer:x" / "req:x" / "report:x"), e.g. "quick-borrow.html#/listings". */
function borrowRefLink(ref) {
  if (!ref) return "quick-borrow.html";
  const kind = ref.split(":")[0];
  if (kind === "txn") return "quick-borrow.html#/activity";
  if (kind === "conv") return "quick-borrow.html#/inbox";
  if (kind === "offer" || kind === "req") return "quick-borrow.html#/requests";
  if (kind === "report") return "quick-borrow.html#/activity";
  return "quick-borrow.html";
}

const BORROW_CURRENT_USER = BORROW_USERS[0];

/* Map a mock item owner display id (BORROW_OWNERS[].id) to a stable user id. */
function borrowOwnerIdToUser(ownerId) {
  return BORROW_USERS.find((u) => u.displayId === ownerId) || null;
}

/* ---------- Persistence: milo_borrow_v1 ----------
 * Storage shape:
 *   v1 (Phase V2.1): { wishlist: [] }
 *   v2 (Phase V2.2): { schema: 2, wishlist: [], listings: [], requests: [] }
 *   v3 (Phase V2.3): adds
 *     activeUserId          — current demo identity
 *     userWishlists         — { [userId]: [itemId] } (legacy `wishlist` migrates to usr-demo-self)
 *     txns                  — borrowing requests (borrow→owner workflow)
 *     reservations          — accepted, date-scoped inventory holds
 *     conversations         — { id, itemId, txnId?, requestId?, participants:[uid,uid], updatedAt }
 *     messages              — { id, convId, senderId|null(system), text, date, readBy:[] }
 *     offers                — responses to community requests
 *     notifications         — { id, userId, type, text, ref, date, read }
 * Migration is additive and idempotent: existing collections are preserved.
 */

const BorrowStore = {
  KEY: "milo_borrow_v1",
  SCHEMA: 6,
  _cache: null,

  load() {
    if (this._cache) return this._cache;
    let data = {};
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) data = JSON.parse(raw) || {};
    } catch (e) {
      data = {}; // corrupted blob — rebuild, rewards key untouched
    }
    // additive migration (schema 1/2/3 → 4): preserve everything
    if (!Array.isArray(data.wishlist)) data.wishlist = [];
    if (!Array.isArray(data.listings)) data.listings = [];
    if (!Array.isArray(data.requests)) data.requests = [];
    if (!Array.isArray(data.txns)) data.txns = [];
    if (!Array.isArray(data.reservations)) data.reservations = [];
    if (!Array.isArray(data.conversations)) data.conversations = [];
    if (!Array.isArray(data.messages)) data.messages = [];
    if (!Array.isArray(data.offers)) data.offers = [];
    if (!Array.isArray(data.notifications)) data.notifications = [];
    if (!data.userWishlists || typeof data.userWishlists !== "object") {
      // migrate legacy shared wishlist to the original demo user
      data.userWishlists = { [BORROW_USERS[0].id]: data.wishlist };
    }
    if (!data.activeUserId || !BORROW_USERS.some((u) => u.id === data.activeUserId)) {
      data.activeUserId = BORROW_USERS[0].id; // legacy field; identity now derives from the account
    }
    // v4 (Phase V2.4): lifecycle fields. Existing txns gain safe defaults; no
    // handover/return confirmations are retroactively created.
    data.txns.forEach((t) => {
      if (!Array.isArray(t.events)) t.events = [];
      if (t.deadlineVersion === undefined) t.deadlineVersion = 1;
      if (!Array.isArray(t.extensions)) t.extensions = [];
      if (t.handoverOwnerConfirmed === undefined) t.handoverOwnerConfirmed = false;
      if (t.handoverBorrowerConfirmed === undefined) t.handoverBorrowerConfirmed = false;
      if (!t.handoverAt) t.handoverAt = null;
      if (!t.returnLocation) t.returnLocation = t.collectionLocation || "";
      if (t.returnAppointAt === undefined) t.returnAppointAt = null;
      if (t.returnOwnerConfirmed === undefined) t.returnOwnerConfirmed = false;
      if (t.returnBorrowerConfirmed === undefined) t.returnBorrowerConfirmed = false;
      if (!t.returnedAt) t.returnedAt = null;
      if (t.returnedOnTime === undefined) t.returnedOnTime = null;
      if (!Array.isArray(t.remindersSent)) t.remindersSent = [];
    });
    // v5 (Phase V2.5): lending rewards (Module 2 demo ledger — the shared
    // Rewards ledger is NOT per-user, see brief §5 Case B), reviews, reports,
    // reward celebration seen-state. Additive + idempotent; no backfilling.
    if (!Array.isArray(data.rewards)) data.rewards = [];
    if (!Array.isArray(data.reviews)) data.reviews = [];
    if (!Array.isArray(data.reports)) data.reports = [];
    if (typeof data.rewardCelebrationSeen !== "object" || !data.rewardCelebrationSeen) {
      data.rewardCelebrationSeen = {}; // { [txnId]: true }
    }
    data.txns.forEach((t) => {
      // reward metadata defaults (existing eligibility preserved)
      if (t.rewardGranted === undefined) t.rewardGranted = false;
      if (t.rewardEventRef === undefined) t.rewardEventRef = null;
      if (t.rewardIntegrationStatus === undefined) t.rewardIntegrationStatus = null;
      if (t.reviewSubmitted === undefined || t.reviewSubmitted === null) {
        t.reviewSubmitted = { owner: false, borrower: false };
      }
    });
    // one-shot: mark pre-V2.5 completed transactions as excluded from reward
    // backfilling. Runs exactly once so rewards earned through the normal
    // post-V2.5 flow are never affected. Explicit approval is required to
    // grant historical rewards.
    if (!data.v5HistoryBackfillMarked) {
      data.txns.forEach((t) => {
        if (t.status === "returned" && !t.rewardGranted &&
            !data.rewards.some((r) => r.txnId === t.id)) {
          t.rewardBackfillExcluded = true;
        }
      });
      data.v5HistoryBackfillMarked = true;
    }
    data.schema = this.SCHEMA;
    // v6 (account-scoped sessions): the active identity is NOT stored in the
    // borrow store at all — currentUser() derives it from the global account
    // session on every call, so the header is the single source of truth.
    this._cache = data;
    this.save();
    return data;
  },

  save() {
    if (!this._cache) return;
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this._cache));
    } catch (e) {
      if (e && (e.name === "QuotaExceededError" || e.code === 22)) {
        alert("Browser storage is full. Your last change could not be saved. Try removing an uploaded photo or an old listing, then retry.");
      } else {
        alert("Could not save your change to browser storage. Please try again.");
      }
      throw e;
    }
  },

  /* ---------- identity ----------
   * SINGLE SOURCE OF TRUTH: the global account session (the header account
   * menu's Switch Demo User is the only switcher). currentUser() resolves in
   * this order:
   * 1. the signed-in account's email mapped to a roster user (direct email
   *    match, then the account's stable `borrowUserId` tag written by
   *    demoSwitchToUser);
   * 2. any other signed-in email → a stable on-the-fly borrow user derived
   *    from the email, so a new account is NOT "Kai Wen";
   * 3. signed-out visitors → the default roster user (demo browsing only;
   *    writes still carry a real identity via the derived account).
   * There is NO borrow-module identity override: every page and every module
   * resolves the same identity from the same session, and a refresh restores
   * it automatically because it is derived, not stored. */
  currentUser() {
    this.load();
    const me = (typeof Account !== "undefined" && Account.current())
      || (typeof currentAccount === "function" && currentAccount())
      || null;
    if (me) {
      const email = String(me.email).toLowerCase();
      // 1a. direct roster email match
      let mapped = BORROW_USERS.find((u) => u.email && u.email !== "current" && u.email.toLowerCase() === email);
      // 1b. stable borrowUserId tag (demoSwitchToUser stamps this on the
      // account, including for email-less personas like Danish Hakim)
      if (!mapped && me.borrowUserId) {
        mapped = BORROW_USERS.find((u) => u.id === me.borrowUserId);
      }
      if (mapped) return mapped;
      // 2. stable per-account user derived from the email
      const id = "usr-acct-" + email.replace(/[^a-z0-9]+/g, "-");
      if (!this._acctUser || this._acctUser.id !== id) {
        this._acctUser = {
          id,
          name: me.name || email.split("@")[0],
          displayId: email.split("@")[0],
          rating: "New",
          trips: 0,
          email,
          accountDerived: true,
        };
      }
      return this._acctUser;
    }
    // 3. signed out: demo default (no override storage — identity is derived)
    return BORROW_USERS[0];
  },

  userById(userId) {
    return BORROW_USERS.find((u) => u.id === userId) || null;
  },

  /* Resolve the stable owner user for any catalogue item (mock or user-published).
   * Legacy user listings may carry older identity formats (displayId or
   * "usr-demo-self"); resolve them safely instead of inventing an owner. */
  ownerOfItem(item) {
    if (item.own) {
      const byId = this.userById(item.ownerId);
      if (byId) return byId;
      // legacy: ownerId stored as a displayId (e.g. "Aisyah2399")
      const byDisplay = BORROW_USERS.find((u) => u.displayId === item.ownerId);
      if (byDisplay) return byDisplay;
      // legacy: "usr-demo-self" mirrored whoever was signed in when the
      // listing was created — resolve through the stored email if present
      if (item.ownerId === "usr-demo-self" && item.ownerEmail) {
        const byEmail = BORROW_USERS.find((u) => u.email && u.email.toLowerCase() === String(item.ownerEmail).toLowerCase());
        if (byEmail) return byEmail;
      }
      return this.currentUser();
    }
    const mapped = borrowOwnerIdToUser(item.owner);
    return mapped || { id: "usr-unknown-" + item.id, name: item.owner, displayId: item.owner, rating: item.rating || "—" };
  },

  /* ---------- wishlist (per demo user) ---------- */
  wishlistFor(userId) {
    const data = this.load();
    if (!Array.isArray(data.userWishlists[userId])) data.userWishlists[userId] = [];
    return data.userWishlists[userId];
  },

  wishlistHas(itemId) {
    return this.wishlistFor(this.currentUser().id).includes(itemId);
  },

  wishlistToggle(itemId) {
    const data = this.load();
    const list = this.wishlistFor(this.currentUser().id);
    const i = list.indexOf(itemId);
    if (i >= 0) list.splice(i, 1);
    else list.push(itemId);
    this.save();
    return list.includes(itemId);
  },

  /* ---------- listings ---------- */
  allItems() {
    // full catalogue = built-in mock items + user-published listings
    return [...BORROW_ITEMS, ...this.load().listings];
  },

  findItem(itemId) {
    return this.allItems().find((i) => i.id === itemId) || null;
  },

  addListing(listing) {
    const data = this.load();
    data.listings.unshift(listing);
    this.save();
    return listing;
  },

  updateListing(itemId, patch) {
    const data = this.load();
    const l = data.listings.find((x) => x.id === itemId);
    if (!l) return null;
    Object.assign(l, patch);
    this.save();
    return l;
  },

  activeReservationsForItem(itemId) {
    return this.load().reservations.filter((r) => r.itemId === itemId && r.status === "active");
  },

  /* Update an active reservation window (used by approved extensions). */
  updateReservationForTxn(txnId, patch) {
    const data = this.load();
    const r = data.reservations.find((x) => x.txnId === txnId && x.status === "active");
    if (!r) return null;
    Object.assign(r, patch);
    this.save();
    return r;
  },

  /* Mark an active reservation as fulfilled (physical handover happened).
   * The hold stays "active" until the return completes — the same record
   * represents both the scheduled reservation and the physical hold, so
   * overlap checks never double-count. */
  markReservationFulfilled(txnId) {
    const data = this.load();
    const r = data.reservations.find((x) => x.txnId === txnId && x.status === "active");
    if (!r) return false;
    r.fulfilled = true; // physical hold now; still status "active" until return
    this.save();
    return true;
  },

  deleteListing(itemId) {
    const data = this.load();
    // prevent deletion while active accepted reservations exist
    if (this.activeReservationsForItem(itemId).length) {
      return { blocked: true, reason: "This listing has active accepted reservations. Cancel them in My Lending before deleting." };
    }
    const i = data.listings.findIndex((x) => x.id === itemId);
    if (i < 0) return { blocked: false };
    data.listings.splice(i, 1);
    // graceful cleanup: drop from every user's wishlist
    Object.keys(data.userWishlists).forEach((uid) => {
      const w = data.userWishlists[uid].indexOf(itemId);
      if (w >= 0) data.userWishlists[uid].splice(w, 1);
    });
    this.save();
    return { blocked: false };
  },

  isOwnListing(itemId) {
    const data = this.load();
    return data.listings.some((x) => x.id === itemId);
  },

  /* ---------- community requests (from Phase V2.2) ---------- */
  addRequest(req) {
    const data = this.load();
    data.requests.unshift(req);
    this.save();
    return req;
  },

  updateRequest(reqId, patch) {
    const data = this.load();
    const r = data.requests.find((x) => x.id === reqId);
    if (!r) return null;
    Object.assign(r, patch);
    this.save();
    return r;
  },

  /* ---------- borrowing transactions (Phase V2.3) ---------- */
  addTxn(txn) {
    const data = this.load();
    data.txns.unshift(txn);
    this.save();
    return txn;
  },

  findTxn(txnId) {
    return this.load().txns.find((t) => t.id === txnId) || null;
  },

  updateTxn(txnId, patch) {
    const data = this.load();
    const t = data.txns.find((x) => x.id === txnId);
    if (!t) return null;
    Object.assign(t, patch);
    this.save();
    return t;
  },

  /* Append to a transaction's event history (dedup by event key). */
  addTxnEvent(txnId, key, text) {
    const data = this.load();
    const t = data.txns.find((x) => x.id === txnId);
    if (!t) return null;
    if (!Array.isArray(t.events)) t.events = [];
    if (t.events.some((e) => e.key === key)) return t; // dedup
    t.events.push({ key, text: String(text), date: new Date().toISOString() });
    this.save();
    return t;
  },

  /* duplicate active request guard: same borrower + item + overlapping period */
  hasActiveDuplicate(itemId, borrowerId, startIso, endIso) {
    return this.load().txns.some((t) =>
      t.itemId === itemId && t.borrowerId === borrowerId &&
      ["pending", "accepted", "ready"].includes(t.status) &&
      Date.parse(t.startAt) < Date.parse(endIso) &&
      Date.parse(startIso) < Date.parse(t.endAt));
  },

  /* Overlap of [start,end) against active reservations of an item.
   * Returns the reserved quantity overlapping that window.
   * Physical holds (fulfilled=true): the borrowed quantity stays unavailable
   * for the ORIGINAL window and — if the transaction is OVERDUE — for all
   * future windows until returned. A not-yet-overdue borrowed item still
   * allows legitimate post-deadline bookings (conditional on timely return).
   * Existing future reservations that clash with an overdue hold are flagged
   * by BorrowLife, not silently cancelled. */
  reservedQtyInWindow(itemId, startIso, endIso, ignoreTxnId) {
    const nowMs = Date.now();
    let overdueHoldQty = 0; // holds from overdue txns: block everything
    let scheduledQty = 0;   // normal + borrowed-not-overdue holds: window overlap only
    this.load().reservations
      .filter((r) => r.itemId === itemId && r.status === "active" && r.txnId !== ignoreTxnId)
      .forEach((r) => {
        const overlaps = Date.parse(r.startAt) < Date.parse(endIso) && Date.parse(startIso) < Date.parse(r.endAt);
        if (r.fulfilled) {
          const txn = this.findTxn ? this.findTxn(r.txnId) : null;
          const overdue = txn ? (["borrowed", "return_pending"].includes(txn.status) && nowMs > Date.parse(txn.endAt)) : false;
          if (overdue) overdueHoldQty += r.qty;
          else if (overlaps) scheduledQty += r.qty;
        } else if (overlaps) {
          scheduledQty += r.qty;
        }
      });
    // overdue hold dominates: held qty applies to any requested window
    return overdueHoldQty > 0 ? Math.max(overdueHoldQty, scheduledQty) : scheduledQty;
  },

  /* ---------- reservations ---------- */
  addReservation(res) {
    const data = this.load();
    data.reservations.unshift(res);
    this.save();
    return res;
  },

  releaseReservation(txnId) {
    const data = this.load();
    const r = data.reservations.find((x) => x.txnId === txnId);
    if (!r) return false;
    r.status = "released";
    this.save();
    return true;
  },

  /* ---------- conversations & messages ---------- */
  findConversation(itemId, userA, userB, txnId) {
    return this.load().conversations.find((c) =>
      c.itemId === itemId &&
      c.participants.includes(userA) && c.participants.includes(userB) &&
      (txnId ? c.txnId === txnId : !c.txnId)) || null;
  },

  getOrCreateConversation(itemId, userA, userB, txnId, requestId) {
    const data = this.load();
    let c = this.findConversation(itemId, userA, userB, txnId);
    if (!c) {
      c = {
        id: this.newId("conv"),
        itemId,
        txnId: txnId || null,
        requestId: requestId || null,
        participants: [userA, userB],
        updatedAt: new Date().toISOString(),
      };
      data.conversations.unshift(c);
      this.save();
    }
    return c;
  },

  addMessage(convId, senderId, text) {
    const data = this.load();
    const msg = {
      id: this.newId("msg"),
      convId,
      senderId, // null = system message
      text: String(text), // rendered as text, never HTML
      date: new Date().toISOString(),
      readBy: senderId ? [senderId] : [],
    };
    data.messages.push(msg);
    const c = data.conversations.find((x) => x.id === convId);
    if (c) c.updatedAt = msg.date;
    this.save();
    return msg;
  },

  messagesFor(convId) {
    return this.load().messages.filter((m) => m.convId === convId);
  },

  updateConversationMeta(convId, patch) {
    const data = this.load();
    const c = data.conversations.find((x) => x.id === convId);
    if (!c) return null;
    Object.assign(c, patch);
    this.save();
    return c;
  },

  markConversationRead(convId, userId) {
    const data = this.load();
    let changed = false;
    data.messages.forEach((m) => {
      if (m.convId === convId && !m.readBy.includes(userId)) {
        m.readBy.push(userId);
        changed = true;
      }
    });
    if (changed) this.save();
  },

  unreadCountFor(userId) {
    const data = this.load();
    const myConvs = data.conversations.filter((c) => c.participants.includes(userId)).map((c) => c.id);
    return data.messages.filter((m) =>
      myConvs.includes(m.convId) && m.senderId !== userId && !m.readBy.includes(userId)).length;
  },

  /* ---------- offers (community requests) ---------- */
  addOffer(offer) {
    const data = this.load();
    data.offers.unshift(offer);
    this.save();
    return offer;
  },

  offersForRequest(requestId) {
    return this.load().offers.filter((o) => o.requestId === requestId);
  },

  updateOffer(offerId, patch) {
    const data = this.load();
    const o = data.offers.find((x) => x.id === offerId);
    if (!o) return null;
    Object.assign(o, patch);
    this.save();
    return o;
  },

  /* ---------- notifications ----------
   * Every notification is written to the borrow-module store (demo switcher)
   * AND mirrored to the shared ProfileStore ("sape_punya_notifications") for
   * the RECIPIENT's mapped email, so it reaches the site header bell and
   * profile.html#notifications — the same place as Lost & Found (LF.notify).
   * Entry shape matches ProfileStore entries: { id, type, text, date, read,
   * link }. Users without an email mapping are not mirrored. */
  notify(userId, type, text, ref) {
    const data = this.load();
    data.notifications.unshift({
      id: this.newId("ntf"),
      userId, type, text: String(text), ref: ref || null,
      date: new Date().toISOString(),
      read: false,
    });
    this.save();

    // Mirror to the OWNER's per-account inbox in the shared header/notification
    // system (guarded: profile.js may not be loaded). The recipient is the
    // mapped account of the NOTIFIED user — never the currently signed-in
    // account — so notifications stay isolated per demo user.
    if (typeof ProfileStore !== "undefined" && typeof borrowUserEmail === "function") {
      const email = borrowUserEmail(userId);
      if (email) {
        const list = ProfileStore.notifications(email);
        list.unshift({
          id: "bn-" + data.notifications[0].id,
          type: "borrow",
          text: String(text),
          date: new Date().toISOString(),
          read: false,
          link: borrowRefLink(ref),
        });
        ProfileStore.saveNotifications(email, list); // dispatches "profile:changed" -> header badge refresh
      }
    }
  },

  notificationsFor(userId) {
    return this.load().notifications.filter((n) => n.userId === userId);
  },

  unreadNotifications(userId) {
    return this.notificationsFor(userId).filter((n) => !n.read).length;
  },

  markNotificationRead(id) {
    const data = this.load();
    const n = data.notifications.find((x) => x.id === id);
    if (n) { n.read = true; this.save(); }
  },

  markAllNotificationsRead(userId) {
    const data = this.load();
    let changed = false;
    data.notifications.forEach((n) => {
      if (n.userId === userId && !n.read) { n.read = true; changed = true; }
    });
    if (changed) this.save();
  },

  /* ---------- ids ---------- */
  newId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  },

  /* ---------- Module 2 demo lending rewards (schema v5) ----------
   * Lending rewards are recorded HERE, per user, in this demo ledger — not in
   * the redeemable Rewards ledger ("milo_rewards_v3") — and are clearly
   * labelled demo points (not redeemable). */
  addReward(reward) {
    const data = this.load();
    data.rewards.unshift(reward);
    this.save();
    return reward;
  },

  rewardsFor(userId) {
    return this.load().rewards.filter((r) => r.recipientId === userId);
  },

  hasRewardForTxn(txnId) {
    return this.load().rewards.some((r) => r.txnId === txnId);
  },

  markCelebrationSeen(txnId) {
    const data = this.load();
    data.rewardCelebrationSeen[txnId] = true;
    this.save();
  },

  celebrationSeen(txnId) {
    return !!this.load().rewardCelebrationSeen[txnId];
  },

  /* ---------- reviews (schema v5) ---------- */
  addReview(review) {
    const data = this.load();
    data.reviews.unshift(review);
    this.save();
    return review;
  },

  hasReviewForTxn(txnId, reviewerId) {
    return this.load().reviews.some((r) => r.txnId === txnId && r.reviewerId === reviewerId);
  },

  reviewsForUser(userId) {
    // reviews received by userId (recipient)
    return this.load().reviews.filter((r) => r.recipientId === userId);
  },

  /* ---------- reports (schema v5) ---------- */
  addReport(report) {
    const data = this.load();
    data.reports.unshift(report);
    this.save();
    return report;
  },

  reportsByUser(userId) {
    return this.load().reports.filter((r) => r.reporterId === userId);
  },

  findReport(reportId) {
    return this.load().reports.find((r) => r.id === reportId) || null;
  },
};

/* Back-compat shim: earlier phases called BorrowWishlist.has/toggle.
 * Now resolves against the current demo user's list. */
const BorrowWishlist = {
  has: (id) => BorrowStore.wishlistHas(id),
  toggle: (id) => BorrowStore.wishlistToggle(id),
};

/* ---------- Shared helpers (namespaced to avoid collisions with main.js) */

function borrowLocationList() {
  return BORROW_LOCATIONS.slice();
}

/* V2.7.1: product image resolution. Built-in mock items map to real
 * product photos in images/borrow-items/ (one per subcategory). User-uploaded
 * photos always take priority. These are demonstration assets, not verified
 * user photos. */
/* subcategory slug → photo file; slugs without a dedicated photo fall back
 * to a related item (e.g. Badminton Shuttlecocks uses the shuttlecocks tube) */
const BORROW_PHOTO_FILES = {
  "adapter": "adapter",
  "badminton-racket": "badminton-racket",
  "basketball": "basketball",
  "blazer": "blazer",
  "calculator": "calculator",
  "camera": "camera",
  "charger": "charger",
  "football": "football",
  "hdmi-cable": "hdmi-cable",
  "measuring-tape": "measuring-tape",
  "power-bank": "power-bank",
  "presentation-clicker": "presentation-clicker",
  "raincoat": "raincoat",
  "ruler": "ruler",
  "screwdriver": "screwdriver",
  "shoes": "shoes",
  "speaker": "speaker",
  "textbook": "textbook",
  "tie": "tie",
  "tripod": "tripod",
  "umbrella": "umbrella",
  "usb-cable": "usb-cable",
  // derived/related slugs
  "badminton-shuttlecocks": "shuttlecocks",
  "gaming-laptop-cooler-pad": "cooler-pad",
  "jacket": "raincoat",
  "pen": "ruler",
  "scientific-ruler-set": "ruler",
};

function borrowPlaceholderImage(item) {
  const override = BORROW_ITEM_PHOTO_OVERRIDES[item.id];
  if (override) return "images/borrow-items/" + override + ".png";
  const slug = String(item.sub || item.category || "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const file = BORROW_PHOTO_FILES[slug];
  if (file) return "images/borrow-items/" + file + ".png";
  return "images/borrow-items/" + slug + ".svg";
}

/* Per-item photo overrides for mock items whose subcategory doesn't describe
 * the item itself (e.g. the cooler pad is filed under Adapter). */
const BORROW_ITEM_PHOTO_OVERRIDES = {
  "it-021": "shuttlecocks", // Badminton Shuttlecocks (tube) — filed under Badminton Racket
  "it-024": "cooler-pad", // Gaming Laptop Cooler Pad
};
