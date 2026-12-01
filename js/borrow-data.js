/* milo.exe — Module 2: Smart Borrowing System — mock data (Phase V2.1)
 *
 * All data is MOCK/demo data. Nothing here touches the Rewards ledger
 * (milo_rewards_v2) — borrowing uses its own key "milo_borrow_v1".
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

/* ---------- Demo user (stable ID; real accounts come with the backend) ---------- */

const BORROW_CURRENT_USER = {
  id: "usr-demo-self",
  name: "Kai Wen",
  displayId: "KaiWen_UUM",
  rating: 4.8,
  trips: 7,
};

/* ---------- Persistence: listings + requests + wishlist (milo_borrow_v1) ----------
 * Storage shape:
 *   v1 (Phase V2.1): { wishlist: [] }
 *   v2 (Phase V2.2): { schema: 2, wishlist: [], listings: [], requests: [] }
 * Migration is additive: a v1 blob keeps its wishlist and gains empty arrays.
 */

const BorrowStore = {
  KEY: "milo_borrow_v1",
  SCHEMA: 2,
  _cache: null,

  load() {
    if (this._cache) return this._cache;
    let data = {};
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) data = JSON.parse(raw) || {};
    } catch (e) {
      data = {}; // corrupted blob — rebuild, wishlist may be lost but rewards untouched
    }
    // additive migration (schema 1 → 2): preserve wishlist, add new collections
    if (!Array.isArray(data.wishlist)) data.wishlist = [];
    if (!Array.isArray(data.listings)) data.listings = [];
    if (!Array.isArray(data.requests)) data.requests = [];
    data.schema = this.SCHEMA;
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

  /* ---------- wishlist ---------- */
  wishlistHas(itemId) { return this.load().wishlist.includes(itemId); },

  wishlistToggle(itemId) {
    const data = this.load();
    const i = data.wishlist.indexOf(itemId);
    if (i >= 0) data.wishlist.splice(i, 1);
    else data.wishlist.push(itemId);
    this.save();
    return data.wishlist.includes(itemId);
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

  deleteListing(itemId) {
    const data = this.load();
    const i = data.listings.findIndex((x) => x.id === itemId);
    if (i < 0) return false;
    data.listings.splice(i, 1);
    // graceful cleanup: drop from wishlist too (heart state stays consistent)
    const w = data.wishlist.indexOf(itemId);
    if (w >= 0) data.wishlist.splice(w, 1);
    this.save();
    return true;
  },

  isOwnListing(itemId) {
    const data = this.load();
    return data.listings.some((x) => x.id === itemId);
  },

  /* ---------- requests ---------- */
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

  /* ---------- ids ---------- */
  newId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  },
};

/* Back-compat shim: Phase V2.1 code called BorrowWishlist.has/toggle.
 * Kept so heart sync works everywhere without rewriting every call site. */
const BorrowWishlist = {
  has: (id) => BorrowStore.wishlistHas(id),
  toggle: (id) => BorrowStore.wishlistToggle(id),
};

/* ---------- Shared helpers (namespaced to avoid collisions with main.js) */

function borrowLocationList() {
  return BORROW_LOCATIONS.slice();
}

/* Inline SVG placeholder photo, tinted per item, with a large emoji glyph.
 * Returns a data URI so no external asset is required. */
function borrowPlaceholderImage(item) {
  const hue = {
    stationery: ["#BCD9EB", "#3B7497"],
    electronics: ["#ADD3EA", "#2c5f80"],
    clothing: ["#ADD3EA", "#6F8897"],
    daily: ["#BCD9EB", "#4a89b8"],
    sports: ["#ADD3EA", "#3B7497"],
    presentation: ["#BCD9EB", "#2c5f80"],
    tools: ["#ADD3EA", "#54707f"],
    others: ["#BCD9EB", "#6F8897"],
  }[item.category] || ["#BCD9EB", "#3B7497"];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${hue[0]}"/><stop offset="1" stop-color="${hue[1]}"/>
  </linearGradient></defs>
  <rect width="480" height="320" fill="url(#g)"/>
  <circle cx="420" cy="40" r="90" fill="#ffffff" opacity="0.18"/>
  <circle cx="40" cy="290" r="70" fill="#ffffff" opacity="0.12"/>
  <text x="240" y="185" font-size="84" text-anchor="middle" opacity="0.92">${item.emoji}</text>
</svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
