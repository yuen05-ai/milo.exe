/* milo.exe — Module 2: AI service adapter + deterministic smart matching
 * (Phase V2.6)
 *
 * AI PROVIDER STATUS (investigated Phase V2.6):
 *   No application-accessible AI API is available in the current ILMUcode
 *   environment. The ILMU base URL used by the development assistant
 *   (ILMU_BASE_URL) is unreachable from the browser/deployment, credentials
 *   exist only as encrypted local CLI files, and no provider endpoint,
 *   model name or SDK is documented for application use. No external AI
 *   provider has been approved.
 *   => Case C: this module implements the provider ADAPTER and configuration
 *   structure (configureProvider) so a verified provider can be enabled
 *   later without UI changes, and ships a genuine deterministic natural-
 *   language interpreter (EN + Bahasa Melayu synonyms) that runs fully in
 *   the browser. Nothing here fakes AI inference: when no provider is
 *   configured, results are labelled "deterministic matching".
 */

"use strict";

const BorrowAI = {
  /* ---------- provider configuration ----------
   * configureProvider({ baseUrl, apiKey, model, imageModel })
   * Credentials must come from a server-side proxy in deployment; the
   * frontend never holds private keys. Nothing is configured by default. */
  provider: null, // { baseUrl, model, imageModel, proxyUrl }
  requestTimeoutMs: 20000,
  _cache: new Map(), // short-lived in-memory cache, key = request hash
  _cacheMax: 30,

  checkServiceAvailability() {
    return {
      available: !!(this.provider && this.provider.proxyUrl),
      reason: this.provider
        ? "Provider configured — inference available through the proxy."
        : "No AI provider configured. Deterministic matching and the manual image-search fallback remain fully available.",
    };
  },

  configureProvider(cfg) {
    // Only ever called with a server-side proxy URL in deployment. Never
    // store keys in LocalStorage or frontend code.
    this.provider = {
      proxyUrl: cfg.proxyUrl || null,
      model: cfg.model || null,
      imageModel: cfg.imageModel || null,
    };
    return this.checkServiceAvailability();
  },

  /* ---------- untrusted-text safety ---------- */
  sanitizeText(s, max) {
    return String(s == null ? "" : s)
      .replace(/[<>&"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
      .slice(0, max || 200);
  },

  safeIdList(list, validSet) {
    return (Array.isArray(list) ? list : []).filter((x) => validSet.has(x));
  },

  /* ================= deterministic NL interpreter =================
   * Genuine browser-side interpretation of natural language (EN + BM) into
   * structured criteria. This is rule-based, not AI inference, and is
   * labelled as such in the UI. */

  SYNONYMS: {
    en: {
      calculator: { sub: ["Calculator"], kw: ["calculator", "casio", "scientific"] },
      charger: { sub: ["Charger", "Adapter"], kw: ["charger", "adapter", "usb-c", "laptop charger", "power adapter"] },
      "laptop charger": { sub: ["Charger"], kw: ["laptop charger", "charger"] },
      "power bank": { sub: ["Power Bank"], kw: ["power bank", "powerbank"] },
      cable: { sub: ["USB Cable", "HDMI Cable"], kw: ["cable", "usb", "hdmi"] },
      "usb-c cable": { sub: ["USB Cable"], kw: ["usb-c", "type-c", "cable"] },
      umbrella: { sub: ["Umbrella"], kw: ["umbrella", "payung"] },
      blazer: { sub: ["Blazer"], kw: ["blazer", "formal", "suit"] },
      tie: { sub: ["Tie"], kw: ["tie", "necktie"] },
      racket: { sub: ["Badminton Racket"], kw: ["badminton", "racket", "racquet"] },
      clicker: { sub: ["Presentation Clicker"], kw: ["clicker", "presenter", "presentation"] },
      camera: { sub: ["Camera"], kw: ["camera", "dslr", "mirrorless"] },
      textbook: { sub: ["Textbook"], kw: ["textbook", "book"] },
      jacket: { sub: ["Jacket"], kw: ["jacket"] },
      shoes: { sub: ["Shoes"], kw: ["shoes", "sneakers", "formal shoes"] },
      speaker: { sub: ["Adapter"], kw: ["speaker", "bluetooth"] },
      screwdriver: { sub: ["Screwdriver"], kw: ["screwdriver", "tool"] },
      tripod: { sub: ["Tripod"], kw: ["tripod"] },
    },
    bm: {
      "kalkulator saintifik": { sub: ["Calculator"], kw: ["calculator", "casio", "scientific"] },
      kalkulator: { sub: ["Calculator"], kw: ["calculator", "casio"] },
      pengecas: { sub: ["Charger", "Adapter"], kw: ["charger", "adapter"] },
      payung: { sub: ["Umbrella"], kw: ["umbrella"] },
      blazer: { sub: ["Blazer"], kw: ["blazer"] },
      leher: { sub: ["Tie"], kw: ["tie"] },
      raket: { sub: ["Badminton Racket"], kw: ["badminton", "racket"] },
      kabel: { sub: ["USB Cable", "HDMI Cable"], kw: ["cable", "usb", "hdmi"] },
      buku: { sub: ["Textbook"], kw: ["textbook"] },
      kasut: { sub: ["Shoes"], kw: ["shoes"] },
    },
  },

  URGENCY_WORDS: ["urgent", "urgently", "emergency", "segera", "cepat", "asap", "tergesa"],
  PURPOSE_WORDS: [
    { kw: ["exam", "peperiksaan", "test"], purpose: "Exam" },
    { kw: ["presentation", "presentasi", "pembentangan"], purpose: "Presentation" },
    { kw: ["rain", "hujan", "berdua"], purpose: "Rainy weather" },
    { kw: ["event", "acara", "program"], purpose: "Campus event" },
    { kw: ["assignment", "tugasan", "project", "projek"], purpose: "Assignment / project" },
  ],
  LOCATION_WORDS: [
    { kw: ["inasis tm", "tm"], loc: "INASIS TM" },
    { kw: ["inasis mas", "mas"], loc: "INASIS MAS" },
    { kw: ["inasis tnb", "tnb"], loc: "INASIS TNB" },
    { kw: ["inasis proton", "proton"], loc: "INASIS Proton" },
    { kw: ["inasis tradewinds", "tradewinds"], loc: "INASIS Tradewinds" },
    { kw: ["inasis perodua", "perodua"], loc: "INASIS Perodua" },
    { kw: ["inasis sime darby", "sime darby"], loc: "INASIS Sime Darby" },
    { kw: ["inasis bank islam", "bank islam"], loc: "INASIS Bank Islam" },
    { kw: ["inasis misc", "misc"], loc: "INASIS MISC" },
    { kw: ["inasis bsn", "bsn"], loc: "INASIS BSN" },
    { kw: ["yayasan al-bukhary", "al-bukhary"], loc: "INASIS Yayasan Al-Bukhary" },
    { kw: ["inasis bank muamalat", "bank muamalat"], loc: "INASIS Bank Muamalat" },
    { kw: ["inasis sme bank", "sme bank"], loc: "INASIS SME Bank" },
    { kw: ["inasis bank rakyat", "bank rakyat"], loc: "INASIS Bank Rakyat" },
    { kw: ["inasis maybank", "maybank"], loc: "INASIS Maybank" },
    { kw: ["library", "psb", "perpustakaan", "sultanah bahiyah"], loc: "Sultanah Bahiyah Library (PSB)" },
    { kw: ["varsity mall", "mall"], loc: "Varsity Mall" },
    { kw: ["sports centre", "sports complex", "pusat sukan"], loc: "Sports Centre" },
    { kw: ["u-assist", "u assist"], loc: "U-Assist" },
  ],
  TIME_WORDS: [
    { kw: ["tomorrow morning", "esok pagi"], when: "Tomorrow morning" },
    { kw: ["tomorrow", "esok"], when: "Tomorrow" },
    { kw: ["this evening", "petang ini", "malam ini"], when: "This evening" },
    { kw: ["tonight", "malam ini"], when: "Tonight" },
    { kw: ["today", "hari ini"], when: "Today" },
    { kw: ["this week", "minggu ini"], when: "This week" },
  ],

  interpretQuery(query) {
    const q = String(query || "").toLowerCase();
    const result = {
      originalQuery: String(query || ""),
      itemKeywords: [],
      subcategories: [],
      brand: "",
      location: "",
      urgency: "Normal",
      purpose: "",
      timeHint: "",
      matchedVia: "deterministic",
      uncertain: [],
    };
    if (!q.trim()) return result;

    // item synonyms — longest phrases first so "usb-c cable" beats "cable"
    const allSyn = [];
    Object.entries(this.SYNONYMS.en).forEach(([k, v]) => allSyn.push({ phrase: k, ...v, lang: "en" }));
    Object.entries(this.SYNONYMS.bm).forEach(([k, v]) => allSyn.push({ phrase: k, ...v, lang: "bm" }));
    allSyn.sort((a, b) => b.phrase.length - a.phrase.length);
    for (const s of allSyn) {
      if (q.includes(s.phrase)) {
        s.sub.forEach((sub) => { if (!result.subcategories.includes(sub)) result.subcategories.push(sub); });
        s.kw.forEach((kw) => { if (!result.itemKeywords.includes(kw)) result.itemKeywords.push(kw); });
      }
    }

    // brand detection
    const brands = ["casio", "anker", "apple", "ugreen", "logitech", "canon", "jbl", "adidas", "nike", "yonex", "spalding", "baseus", "xiaomi", "manfrotto", "stanley", "faber-castell", "pearson", "g2000", "padini", "crocodile", "cooler master", "pilot"];
    for (const b of brands) {
      if (q.includes(b)) { result.brand = b.charAt(0).toUpperCase() + b.slice(1); break; }
    }

    // location
    for (const l of this.LOCATION_WORDS) {
      if (l.kw.some((kw) => q.includes(kw))) { result.location = l.loc; break; }
    }

    // urgency
    if (this.URGENCY_WORDS.some((w) => q.includes(w))) result.urgency = "Urgent";

    // purpose
    for (const p of this.PURPOSE_WORDS) {
      if (p.kw.some((kw) => q.includes(kw))) { result.purpose = p.purpose; break; }
    }

    // time hint
    for (const t of this.TIME_WORDS) {
      if (t.kw.some((kw) => q.includes(kw))) { result.timeHint = t.when; break; }
    }

    // uncertainty notes
    if (result.subcategories.length === 0) result.uncertain.push("Item type not clearly recognised — try a specific item word (e.g. calculator, umbrella).");
    if (result.brand && !result.subcategories.length) result.uncertain.push("Brand detected but item type unclear.");
    if (/charger|adapter|kabel|cable/.test(q) && /(usb|type|laptop|iphone|android|hdmi)/.test(q) === false) {
      result.uncertain.push("Connector / compatibility needs confirmation.");
    }
    return result;
  },

  /* ================= hybrid matching =================
   * Interpretation (above) + hard eligibility from BorrowStore/BorrowTx.
   * Ranking: category 35, specs 25, availability 20, location 15, rating 5. */

  WEIGHTS: { category: 35, specs: 25, availability: 20, location: 15, rating: 5 },

  matchItems(criteria, opts) {
    const me = BorrowStore.currentUser();
    const opts2 = opts || {};
    const validSubs = new Set();
    (window.BORROW_CATEGORIES || []).forEach((c) => c.subs.forEach((s) => validSubs.add(s)));

    // hard eligibility
    const eligible = BorrowStore.allItems().filter((item) => {
      if (BorrowStore.ownerOfItem(item).id === me.id) return false;      // self-owned
      if (item.own && item.status !== "available") return false;          // disabled listing
      if (!BorrowModule.isAvailable(item)) return false;                  // unavailable
      if (criteria.subcategories.length && !criteria.subcategories.includes(item.sub)) return false;
      if (criteria.brand && item.brand && item.brand.toLowerCase() !== criteria.brand.toLowerCase()) return false;
      // requested quantity vs available inventory (reservations + holds)
      const qty = criteria.qty || 1;
      const start = opts2.startAt || new Date().toISOString();
      const end = opts2.endAt || new Date(Date.now() + 86400e3).toISOString();
      const held = BorrowStore.reservedQtyInWindow(item.id, start, end);
      const baseQty = item.own ? (item.qty || 1) : 1;
      if (held + qty > baseQty) return false;                             // insufficient / conflicting
      return true;
    });

    // rank
    const scored = eligible.map((item) => {
      const reasons = [];
      let score = 0;
      // 35% category/sub
      if (criteria.subcategories.includes(item.sub)) { score += 35; reasons.push("Exact subcategory match"); }
      else if (criteria.subcategories.length === 0) { score += 15; }
      // 25% specs/brand/keywords
      const hay = `${item.name} ${item.brand || ""} ${item.model || ""} ${item.desc || ""}`.toLowerCase();
      let kwHits = 0;
      criteria.itemKeywords.forEach((kw) => { if (hay.includes(kw.toLowerCase())) kwHits++; });
      if (kwHits) { score += Math.min(25, Math.round(25 * (kwHits / Math.max(1, criteria.itemKeywords.length)))); reasons.push(`Matches your keywords (${kwHits})`); }
      if (criteria.brand && item.brand && item.brand.toLowerCase() === criteria.brand.toLowerCase()) { reasons.push(`Matches requested brand ${item.brand}`); }
      // 20% availability (all eligible items here are available)
      score += 20; reasons.push("Available now");
      // 15% location
      if (criteria.location && item.location === criteria.location) { score += 15; reasons.push(`Same campus location (${criteria.location})`); }
      // 5% owner rating
      const owner = BorrowStore.ownerOfItem(item);
      if (typeof owner.rating === "number" && owner.rating >= 4.5) { score += 5; reasons.push(`Highly rated owner (★ ${owner.rating})`); }

      // cautions for uncertain info
      if (criteria.uncertain && criteria.uncertain.some((u) => /connector/i.test(u))) {
        reasons.push("⚠ Connector compatibility needs confirmation");
      }
      if (!item.model) reasons.push("⚠ Model number not provided");
      if (criteria.timeHint) reasons.push(`Requested: ${criteria.timeHint} — confirm collection time`);

      return { item, score: Math.min(100, Math.round(score)), reasons };
    }).sort((a, b) => b.score - a.score).slice(0, 6);

    return { matches: scored, criteria };
  },

  /* ================= image analysis (provider-gated) ================= */

  async analyzeImage(imageDataUri, signal) {
    const avail = this.checkServiceAvailability();
    if (!avail.available) {
      return { ok: false, unavailable: true, message: avail.reason };
    }
    // Real inference path — only reachable when a verified provider proxy is
    // configured. Sends ONLY the image; nothing else.
    const key = "img:" + (imageDataUri || "").slice(-128);
    if (this._cache.has(key)) return this._cache.get(key);
    try {
      const controller = new AbortController();
      signal = signal || controller.signal;
      const res = await fetch(this.provider.proxyUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageDataUri, model: this.provider.imageModel, task: "identify-item" }),
        signal,
      });
      if (res.status === 429) return { ok: false, rateLimited: true, message: "AI rate limit reached. Try again shortly." };
      if (!res.ok) return { ok: false, message: "AI analysis request failed (" + res.status + ")." };
      const raw = await res.json();
      const norm = this.normalizeAIResponse(raw);
      this._cache.set(key, norm);
      if (this._cache.size > this._cacheMax) this._cache.delete(this._cache.keys().next().value);
      return norm;
    } catch (e) {
      if (e.name === "AbortError") return { ok: false, aborted: true };
      return { ok: false, message: "AI analysis is temporarily unavailable. You can still search using keywords and filters." };
    }
  },

  /* Normalize + validate AI response against the real catalogue. Never trust
   * provider output: only known subcategory IDs survive, unknown text fields
   * are escaped at render time by callers. */
  normalizeAIResponse(raw) {
    const validSubs = [];
    (window.BORROW_CATEGORIES || []).forEach((c) => c.subs.forEach((s) => validSubs.push(s)));
    const g = (k) => (raw && typeof raw[k] === "string" ? raw[k].trim().slice(0, 120) : "");
    const out = {
      ok: true,
      itemName: g("itemName"),
      category: g("category"),
      subcategory: validSubs.includes(g("subcategory")) ? g("subcategory") : "",
      brand: g("brand"),
      model: g("model"),
      visibleSpecifications: g("visibleSpecifications"),
      relevantKeywords: (raw && Array.isArray(raw.relevantKeywords) ? raw.relevantKeywords : []).slice(0, 8).map((k) => String(k).slice(0, 40)),
      uncertainFields: (raw && Array.isArray(raw.uncertainFields) ? raw.uncertainFields : []).slice(0, 6).map((k) => String(k).slice(0, 120)),
      alternativeIdentifications: (raw && Array.isArray(raw.alternativeIdentifications) ? raw.alternativeIdentifications : []).slice(0, 3).map((k) => String(k).slice(0, 60)),
    };
    if (!out.subcategory) out.uncertainFields.unshift("Subcategory could not be mapped to the catalogue — please choose it manually.");
    return out;
  },

  /* Natural-language interpretation via provider, if configured. Otherwise
   * callers use interpretQuery() deterministic path directly. */
  async interpretSearchQuery(query) {
    const avail = this.checkServiceAvailability();
    if (!avail.available) return { ok: false, unavailable: true, message: avail.reason };
    const key = "nl:" + query.toLowerCase().trim();
    if (this._cache.has(key)) return this._cache.get(key);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.requestTimeoutMs);
      const res = await fetch(this.provider.proxyUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, task: "extract-requirements", model: this.provider.model }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return { ok: false, message: "AI interpretation request failed (" + res.status + ")." };
      const raw = await res.json();
      const norm = this.normalizeAIResponse(raw);
      this._cache.set(key, norm);
      return norm;
    } catch (e) {
      if (e.name === "AbortError") return { ok: false, timeout: true, message: "AI request timed out." };
      return { ok: false, message: "AI interpretation is temporarily unavailable." };
    }
  },

  /* Listing auto-fill suggestions (provider-gated; returns editable draft) */
  async suggestListingDetails(imageDataUri) {
    const r = await this.analyzeImage(imageDataUri);
    if (!r.ok) return r;
    return {
      ok: true,
      suggestions: {
        name: r.itemName,
        category: r.category,
        sub: r.subcategory,
        brand: r.brand,
        model: r.model,
        specs: r.visibleSpecifications,
        desc: r.itemName ? `Identified from photo as ${r.itemName}. Condition and functionality to be confirmed by owner.` : "",
      },
      uncertain: r.uncertainFields,
    };
  },
};
