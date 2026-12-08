/* milo.exe — Module 2: Smart Borrowing System — page logic (Phase V2.2)
 *
 * Scope: quick-borrow.html only. All state is namespaced under the
 * BorrowModule object; no globals beyond borrow-data.js exports.
 * Rewards data (the per-account "milo_rewards_v3" ledger) is never
 * written to from this module.
 * Point awarding after a completed return will later go through
 * Store.awardIfNew() — NOT in this phase.
 *
 * Phase V2.2 additions: view switching (Wishlist / Lend an Item /
 * My Activity / Requests), user-published listings, listing edit and
 * delete, community requests, catalogue integration for search,
 * filters and Quick Borrow matching.
 */
"use strict";

const BorrowModule = {
  /* ---------- state ---------- */
  keyword: "",
  selectedSubs: new Set(),
  selectedCats: new Set(),
  locationFilter: "",
  availability: "all",
  brandFilter: "",
  conditionFilter: "",
  areaFilter: "",
  sortFilter: "newest",
  currentCategory: "stationery",

  // listing form state
  listingPhotos: [],       // array of data URIs (max 4)
  editingListingId: null,  // set when editing an existing listing

  // request form state
  requestPhotos: [],       // 0..1 reference image data URI
  editingRequestId: null,

  // requests view state
  reqKeyword: "",
  reqCategory: "",
  reqLocation: "",
  reqMineOnly: false,

  /* ---------- lifecycle ---------- */

  init() {
    BorrowStore.load(); // trigger migration once, before any render
    this.buildModuleNav();
    this.buildLocationOptions();
    this.buildFilterPanel();
    this.buildBrandOptions();
    this.buildConditionOptions();
    this.bindSearch();
    this.bindQuickBorrow();
    this.bindDetailsModal();
    this.bindFilterActions();
    this.bindConfirmModal();
    this.bindLendForm();
    this.bindRequestFilters();
    this.bindRequestModal();
    this.bindHeroCTAs();
    this.bindActivityTabs();
    this.renderGrid();
    this.renderWishlist();
    this.renderMyListings();
    this.renderRequests();
    this.initRequestFormDefaults();
    window.addEventListener("hashchange", () => this.routeFromHash());
    document.addEventListener("lang:changed", () => {
      this.buildModuleNav();
      this.updateTabStates();
      this.buildCategorySelects();
      this.buildBrandOptions();
      this.buildConditionOptions();
      this.buildNewFilterOptions();
      this.renderGrid();
      this.renderWishlist();
      this.renderRequests();
      this.renderAvailableNow();
      if (typeof BorrowTx !== "undefined") { BorrowTx.renderActivityPanels(); BorrowTx.renderConversationList(); }
    });
    this.routeFromHash();
  },

  /* ================= views & routing (V2.7) =================
   * Three top-level views: landing (bento), quickborrow, workspace.
   * The workspace contains six tabs; only one tab's content is visible.
   * Hash routing: #/landing, #/quickborrow, #/browse, #/lend, #/listings,
   * #/wishlist, #/post — plus deep links #/activity, #/inbox, #/rewards for
   * routes removed from the tab bar; #/requests aliases to #/post. */

  VIEWS: ["browse", "lend", "listings", "wishlist", "post"],
  ROUTE_ALIASES: { activity: "listings", inbox: "listings", rewards: "listings", requests: "post" },

  currentTab: "browse",

  showLanding() {
    this.hideViews();
    this.hideWorkspaceChrome();
    const landing = document.getElementById("view-landing");
    if (landing) landing.hidden = false;
    if (location.hash !== "#/landing") history.replaceState(null, "", "#/landing");
  },

  hideWorkspaceChrome() {
    const chrome = document.getElementById("sb-chrome");
    if (chrome) chrome.hidden = true;
  },

  showWorkspaceChrome() {
    const chrome = document.getElementById("sb-chrome");
    if (chrome) chrome.hidden = false;
  },

  showTab(name) {
    if (!this.VIEWS.includes(name)) name = "browse";
    this.currentTab = name;
    this.hideViews();
    // workspace content lives in the shared browse/lend/requests sections
    const map = { browse: "browse", lend: "view-lend", listings: "view-activity",
                  wishlist: "view-wishlist", post: "view-requests" };
    const target = map[name];
    if (target === "browse") {
      const ws = document.getElementById("view-workspace");
      if (ws) ws.hidden = false;
    } else {
      const ws = document.getElementById("view-workspace");
      if (ws) ws.hidden = true;
      const el = document.getElementById(target);
      if (el) el.hidden = false;
    }
    if (name === "wishlist") this.renderWishlist();
    if (name === "listings") { this.renderMyListings(); BorrowTx.renderActivityPanels(); BorrowRewards.renderMyReports(); }
    if (name === "post") this.renderRequests();
    this.updateTabStates();
    if (location.hash !== "#/" + name) history.replaceState(null, "", "#/" + name);
  },

  updateTabStates() {
    document.querySelectorAll("#borrow-nav [data-tab]").forEach((b) => {
      const on = b.dataset.tab === this.currentTab;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
  },

  hideViews() {
    // V2.7.8: close every Module 2 modal and reset any flip state before the
    // view switches — modals must never linger under/behind the next view,
    // and page scrolling must be restored for the landing page.
    document.querySelectorAll(".qb-modal-backdrop").forEach((m) => { m.hidden = true; });
    document.querySelectorAll(".item-card.is-flipped").forEach((c) => c.classList.remove("is-flipped"));
    document.body.style.overflow = "";
    document.querySelectorAll(".qb-view").forEach((v) => { v.hidden = true; });
    const ws = document.getElementById("view-workspace");
    if (ws) ws.hidden = true;
    const landing = document.getElementById("view-landing");
    if (landing) landing.hidden = true;
    const qb = document.getElementById("view-quickborrow");
    if (qb) qb.hidden = true;
  },

  routeFromHash() {
    let h = (location.hash || "").split("#").join("").split("?")[0];
    if (h.startsWith("/")) h = h.slice(1);
    if (!h || h === "landing") { this.showLanding(); return; }
    if (h === "quickborrow") {
      this.hideViews();
      this.hideWorkspaceChrome();
      const qb = document.getElementById("view-quickborrow");
      if (qb) qb.hidden = false;
      this.renderAvailableNow();
      if (location.hash !== "#/quickborrow") history.replaceState(null, "", "#/quickborrow");
      return;
    }
    if (h === "rewards") {
      this.hideViews();
      this.showWorkspaceChrome();
      const el = document.getElementById("view-rewards-history");
      if (el) el.hidden = false;
      if (typeof BorrowRewards !== "undefined") BorrowRewards.renderRewardsHistory();
      return;
    }
    if (h === "inbox") {
      this.hideViews();
      this.showWorkspaceChrome();
      const el = document.getElementById("view-messages");
      if (el) el.hidden = false;
      if (typeof BorrowTx !== "undefined") BorrowTx.renderConversationList();
      return;
    }
    const mapped = this.ROUTE_ALIASES[h] || h;
    if (this.VIEWS.includes(mapped)) { this.showWorkspaceChrome(); this.showTab(mapped); return; }
    this.showLanding();
  },

  /* ================= Module 2 secondary nav (6 tabs) ================= */

  buildModuleNav() {
    const wrap = document.getElementById("borrow-nav");
    if (!wrap) return;
    // NOTE: do not name this variable "tabs" — it would shadow the shared i18n t().
    const navTabs = [
      { key: "browse", label: t("sb_tab_browse") },
      { key: "lend", label: t("sb_tab_lend") },
      { key: "listings", label: t("sb_tab_listings") },
      { key: "wishlist", label: t("sb_tab_wishlist") },
      { key: "post", label: t("sb_tab_post") },
    ];
    wrap.innerHTML = navTabs.map((v) =>
      `<button class="modnav__link" type="button" role="tab" data-tab="${v.key}"
        aria-selected="${v.key === this.currentTab}" data-i18n="sb_tab_${v.key}">${v.label}</button>`
    ).join("");
    wrap.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => { location.hash = "#/" + btn.dataset.tab; this.showTab(btn.dataset.tab); });
    });
    document.getElementById("nav-back-landing")?.addEventListener("click", () => {
      location.hash = "#/landing"; this.showLanding();
    });
  },

  bindHeroCTAs() {
    document.getElementById("bento-quick")?.addEventListener("click", () => {
      location.hash = "#/quickborrow";
      this.hideViews();
      this.hideWorkspaceChrome();
      const qb = document.getElementById("view-quickborrow");
      if (qb) qb.hidden = false;
      document.getElementById("qb-item")?.focus({ preventScroll: true });
    });
    document.getElementById("bento-smart")?.addEventListener("click", () => {
      location.hash = "#/browse";
      this.showWorkspaceChrome();
      this.showTab("browse");
    });
    document.getElementById("qb-back-landing")?.addEventListener("click", () => {
      location.hash = "#/landing"; this.showLanding();
    });
    document.getElementById("nav-back-landing")?.addEventListener("click", () => {
      location.hash = "#/landing"; this.showLanding();
    });
  },
  /* ================= data-driven option builders ================= */

  buildLocationOptions() {
    // V2.7: detailed locations preserved, grouped under broad campus areas.
    // The Post a Request form additionally offers "Other — enter your own"
    // with a free-text input (same pattern as the custom subcategory).
    const grouped = borrowGroupedLocationOptions("");
    const reqList = `<option value="">${t("sb_choose_location")}</option>` +
      borrowLocationList().map((l) => `<option value="${l}">${l}</option>`).join("") +
      `<option value="__other__">${t("sub_other_custom")}</option>`;
    ["#qb-location", "#lend-location", "#req-location", "#req-filter-location"]
      .forEach((sel) => {
        const el = document.querySelector(sel);
        if (!el) return;
        const keep = el.value;
        if (sel === "#lend-location") {
          el.innerHTML = `<option value="">${t("sb_choose_location")}</option>` +
            borrowLocationList().map((l) => `<option value="${l}">${l}</option>`).join("");
        } else if (sel === "#req-location") {
          el.innerHTML = reqList;
        } else {
          el.innerHTML = grouped;
        }
        if (keep) el.value = keep;
      });
    // show/hide the free-text input when "Other" is chosen on the request form
    const reqLoc = document.getElementById("req-location");
    const reqLocCustom = document.getElementById("req-location-custom");
    if (reqLoc && reqLocCustom && !reqLoc.dataset.otherBound) {
      reqLoc.dataset.otherBound = "1";
      reqLoc.addEventListener("change", () => {
        const other = reqLoc.value === "__other__";
        reqLocCustom.hidden = !other;
        if (other) reqLocCustom.focus();
        reqLoc.classList.remove("is-invalid");
        reqLoc.removeAttribute("aria-invalid");
        reqLoc.parentElement.querySelector(".lend-field-error")?.remove();
      });
    }
  },

  buildCategorySelects() {
    const catOptions = (withPlaceholder) =>
      (withPlaceholder ? `<option value="">${t("sb_choose_category")}</option>` : `<option value="">${t("sb_all_categories")}</option>`) +
      BORROW_CATEGORIES.map((c) => `<option value="${c.id}">${catLabel(c.id, c.name)}</option>`).join("");

    const lendCat = document.getElementById("lend-category");
    if (lendCat) {
      lendCat.innerHTML = catOptions(true);
      lendCat.addEventListener("change", () => { this.fillSubSelect("#lend-sub", lendCat.value, true); this.syncCustomSub("lend"); });
    }
    const reqCat = document.getElementById("req-category");
    if (reqCat) {
      reqCat.innerHTML = catOptions(true);
      reqCat.addEventListener("change", () => { this.fillSubSelect("#req-sub", reqCat.value, true); this.syncCustomSub("req"); });
    }
    const reqFilterCat = document.getElementById("req-filter-category");
    if (reqFilterCat) reqFilterCat.innerHTML = catOptions(false);

    this.fillSubSelect("#lend-sub", lendCat ? lendCat.value : "", true);
    this.fillSubSelect("#req-sub", reqCat ? reqCat.value : "", true);
    // typing a custom subcategory clears the stale validation error
    ["lend", "req"].forEach((prefix) => {
      const input = document.getElementById(prefix + "-sub-custom");
      input?.addEventListener("input", () => {
        input.classList.remove("is-invalid");
        input.removeAttribute("aria-invalid");
        input.parentElement.querySelector(".lend-field-error")?.remove();
      });
      // reveal the custom input the moment Other is chosen in the sub select
      document.getElementById(prefix + "-sub")?.addEventListener("change", () => this.syncCustomSub(prefix));
    });
  },

  fillSubSelect(sel, catId, withPlaceholder) {
    const el = document.querySelector(sel);
    if (!el) return;
    const cat = BORROW_CATEGORIES.find((c) => c.id === catId);
    // V2.7.7: append an explicit "Other — enter your own" option (value
    // "__other__") so users can type custom subcategories such as Baju Kebaya.
    el.innerHTML = (withPlaceholder ? `<option value="">${t("sb_choose_sub_ph")}</option>` : `<option value="">${t("sb_all_subcategories")}</option>`) +
      (cat ? cat.subs.map((s) => `<option value="${s}">${subLabel(s)}</option>`).join("") : "") +
      `<option value="__other__">${t("sub_other_custom")}</option>`;
  },

  /* V2.7.7: show/hide the custom subcategory input when Other is selected,
   * and clear any outdated "choose a subcategory" error after correction. */
  syncCustomSub(prefix) {
    const sel = document.getElementById(prefix + "-sub");
    const input = document.getElementById(prefix + "-sub-custom");
    if (!sel || !input) return;
    const other = sel.value === "__other__";
    input.hidden = !other;
    if (other) input.focus();
    sel.classList.remove("is-invalid");
    sel.removeAttribute("aria-invalid");
    sel.parentElement.querySelector(".lend-field-error")?.remove();
  },

  /* Actual subcategory value: the selected option, or the typed custom text. */
  resolvedSubValue(prefix) {
    // (validation clearing for the custom input is bound below)
    const sel = document.getElementById(prefix + "-sub");
    if (!sel) return "";
    if (sel.value === "__other__") {
      const input = document.getElementById(prefix + "-sub-custom");
      return (input?.value || "").trim();
    }
    return sel.value;
  },

  buildBrandOptions() {
    const brands = [...new Set(BorrowStore.allItems().map((i) => i.brand).filter(Boolean))].sort();
    const el = document.getElementById("filter-brand");
    if (el) el.innerHTML = `<option value="">${t("sb_any_brand")}</option>` +
      brands.map((b) => `<option value="${b}">${b}</option>`).join("");
  },

  buildConditionOptions() {
    const conds = [...new Set(BorrowStore.allItems().map((i) => i.condition).filter(Boolean))].sort();
    const el = document.getElementById("filter-condition");
    if (el) el.innerHTML = `<option value="">${t("sb_any_condition")}</option>` +
      conds.map((c) => `<option value="${c}">${c}</option>`).join("");
  },

  /* ================= hierarchical filter panel ================= */

  buildFilterPanel() {
    // V2.7: hierarchical checkbox sidebar replaced by the dropdown filter bar;
    // bindQuickFilters builds and wires the new dropdown controls.
    this.updateCatCounts();
    this.bindQuickFilters();
  },

  renderSubPanel() {
    const subList = document.getElementById("fsub-list");
    if (!subList) return;
    const cat = BORROW_CATEGORIES.find((c) => c.id === this.currentCategory);
    const catName = document.getElementById("fsub-title");
    if (catName) catName.textContent = cat ? cat.name : "";

    const rows = cat.subs.length
      ? cat.subs.map((s) => {
          const checked = this.selectedSubs.has(s);
          return `<li>
            <label class="fsub">
              <input type="checkbox" value="${s}" ${checked ? "checked" : ""}>
              <span class="fsub__box" aria-hidden="true"></span>
              <span>${s}</span>
            </label>
          </li>`;
        }).join("")
      : `<li class="fsub__empty">This category has no subcategories — selecting it filters by the whole category.</li>`;

    subList.innerHTML = rows;

    subList.querySelectorAll("input[type=checkbox]").forEach((cb) => {
      cb.addEventListener("change", () => {
        if (cb.checked) this.selectedSubs.add(cb.value);
        else this.selectedSubs.delete(cb.value);
        this.updateDoneCount();
        this.renderGrid();
      });
    });
    this.updateDoneCount();
  },

  updateCatCounts() {
    document.querySelectorAll("[data-catcount]").forEach((el) => {
      const cat = BORROW_CATEGORIES.find((c) => c.id === el.dataset.catcount);
      const n = BorrowStore.allItems().filter((i) => i.category === cat.id).length;
      el.textContent = n;
    });
  },

  updateDoneCount() {
    const done = document.getElementById("fdone");
    if (!done) return;
    const n = this.selectedSubs.size + this.selectedCats.size;
    done.textContent = n ? `Done (${n})` : "Done";
  },

  /* ================= filtering ================= */

  bindFilterActions() {
    const clearBtn = document.getElementById("fclear");
    const doneBtn = document.getElementById("fdone");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        this.selectedSubs.clear();
        this.selectedCats.clear();
        this.keyword = "";
        const searchInput = document.getElementById("search-input");
        if (searchInput) searchInput.value = "";
        this.locationFilter = "";
        this.areaFilter = "";
        this.availability = "all";
        this.brandFilter = "";
        this.conditionFilter = "";
        ["filter-location", "filter-category-new", "filter-sub-new", "filter-area-new",
         "filter-brand", "filter-condition"].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.value = "";
        });
        const avail = document.getElementById("filter-availability");
        if (avail) avail.value = "all";
        const sort = document.getElementById("filter-sort");
        if (sort) sort.value = "newest";
        this.sortFilter = "newest";
        this.renderGrid();
        this.toast(t("toast_filters"));
      });
    }
    if (doneBtn) {
      doneBtn.addEventListener("click", () => {
        document.getElementById("item-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  },

  bindQuickFilters() {
    const map = {
      "filter-availability": (v) => { this.availability = v; },
      "filter-location": (v) => { this.locationFilter = v; this.areaFilter = v ? borrowAreaFor(v) : ""; },
      "filter-area-new": (v) => { this.areaFilter = v; this.locationFilter = ""; },
      "filter-brand": (v) => { this.brandFilter = v; },
      "filter-condition": (v) => { this.conditionFilter = v; },
      "filter-sort": (v) => { this.sortFilter = v; },
      "filter-category-new": (v) => {
        this.selectedCats = new Set(v ? [v] : []);
        const subSel = document.getElementById("filter-sub-new");
        if (subSel) {
          const cat = BORROW_CATEGORIES.find((c) => c.id === v);
          subSel.innerHTML = `<option value="">${t("sb_all_subcategories")}</option>` +
            (cat ? cat.subs.map((x) => `<option value="${x}">${subLabel(x)}</option>`).join("") : "");
        }
        this.selectedSubs = new Set();
      },
      "filter-sub-new": (v) => { this.selectedSubs = new Set(v ? [v] : []); },
    };
    Object.entries(map).forEach(([id, setter]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("change", () => {
        setter(el.value);
        this.renderGrid();
      });
    });
    this.buildNewFilterOptions();
  },

  buildNewFilterOptions() {
    // V2.7.7: rebuilt on every call (incl. lang:changed) so option labels
    // follow the active language; selected values are preserved below.
    const catSel = document.getElementById("filter-category-new");
    if (catSel) {
      const keep = catSel.value;
      catSel.innerHTML = `<option value="">${t("sb_all_categories")}</option>` +
        BORROW_CATEGORIES.map((c) => `<option value="${c.id}">${catLabel(c.id, c.name)}</option>`).join("");
      if (keep) catSel.value = keep;
    }
    const subSel = document.getElementById("filter-sub-new");
    if (subSel) {
      const keep = subSel.value;
      const allSubs = [];
      BORROW_CATEGORIES.forEach((c) => c.subs.forEach((x) => allSubs.push(x)));
      subSel.innerHTML = `<option value="">${t("sb_all_subcategories")}</option>` +
        allSubs.map((x) => `<option value="${x}">${subLabel(x)}</option>`).join("");
      if (keep) subSel.value = keep;
    }
    const areaSel = document.getElementById("filter-area-new");
    if (areaSel) {
      const keep = areaSel.value;
      areaSel.innerHTML = `<option value="">${t("sb_all_locations")}</option>` +
        borrowAreaList().map((a) => `<option value="${a}">${areaLabel(a)}</option>`).join("");
      if (keep) areaSel.value = keep;
    }
  },

  applyFilters(items) {
    const source = items || BorrowStore.allItems();
    const kw = this.keyword.trim().toLowerCase();
    const catSel = new Set(this.selectedCats);

    return source.filter((item) => {
      if (kw) {
        const hay = `${item.name} ${item.brand || ""} ${item.model || ""} ${item.desc} ${item.sub}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      if (catSel.size && !catSel.has(item.category)) return false;
      if (this.selectedSubs.size && !this.selectedSubs.has(item.sub)) return false;
      if (this.areaFilter && borrowAreaFor(item.location) !== this.areaFilter) return false;
      if (this.locationFilter && item.location !== this.locationFilter) return false;
      if (this.availability === "available" && !BorrowModule.isAvailable(item)) return false;
      if (this.availability === "unavailable" && BorrowModule.isAvailable(item)) return false;
      if (this.brandFilter && item.brand !== this.brandFilter) return false;
      if (this.conditionFilter && item.condition !== this.conditionFilter) return false;
      return true;
    });
  },

  /* Availability model: built-in mock items use a boolean; user listings use
   * a status string. A listing is available only if the owner listed it as
   * available AND it isn't currently borrowed. */
  isAvailable(item) {
    if (item.own) return item.status === "available";
    return !!item.available;
  },

  statusLabel(item) {
    if (item.own || BorrowStore.isOwnListing(item.id)) {
      if (item.status === "borrowed") return t("sb_st_borrowed");
      return item.status === "available" ? t("sb_avail_status") : t("sb_card_unavailable");
    }
    return item.available ? t("sb_avail_status") : t("sb_on_loan");
  },

  /* ================= item grid ================= */

  ownerOf(id) {
    return BORROW_OWNERS.find((o) => o.id === id) || { name: id, rating: "—" };
  },

  ownerInfo(item) {
    // resolved against the stable demo-user list so identities stay consistent
    const u = BorrowStore.ownerOfItem(item);
    return { name: u.name, rating: u.rating, trips: u.trips, id: u.id };
  },

  itemImage(item) {
    if (item.own && item.photos && item.photos.length) return item.photos[0];
    return borrowPlaceholderImage(item);
  },

  cardHTML(item) {
    const owner = this.ownerInfo(item);
    const wished = BorrowWishlist.has(item.id);
    const img = this.itemImage(item);
    const me = BorrowStore.currentUser();
    const own = owner.id === me.id;
    const avail = this.isAvailable(item);
    return `
      <article class="item-card" data-id="${item.id}" ${own ? 'data-own="1"' : ""}>
        <div class="flip-inner">
          <div class="flip-face flip-face--front">
            <img src="${img}" alt="${item.name}${own ? " (your listing)" : ""}" loading="lazy">
            <button type="button" class="wish-btn ${wished ? "is-on" : ""}"
              data-wish="${item.id}" aria-pressed="${wished}"
              aria-label="${wished ? "Remove from wishlist" : "Add to wishlist"}">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="${wished ? "currentColor" : "none"}"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>
            </button>
            <div class="flip-front__info">
              <h3 class="item-card__name">${item.name}
                <span class="sb-badge sb-badge--${avail ? "available" : "unavailable"}">${avail ? t("sb_avail_status") : t("sb_on_loan")}</span>
              </h3>
              <p class="flip-front__hint" data-i18n="sb_flip_hint">${t("sb_flip_hint")}</p>
            </div>
          </div>
          <div class="flip-face flip-face--back">
            <button type="button" class="flip-back-btn" data-flip-back="${item.id}"
              aria-label="Flip back to front">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
            </button>
            <div class="flip-back__scroll">
              <h3 class="item-card__name">${item.name}</h3>
              <p class="flip-back__row">${[item.brand, item.model].filter(Boolean).join(" · ") || item.sub}</p>
              <p class="flip-back__row">📍 ${borrowAreaFor(item.location)} · ${item.location}</p>
              <p class="flip-back__row">${this.statusLabel(item)} · ${item.condition} · max ${item.maxDays}</p>
              <p class="flip-back__row">by ${owner.name}${own ? " (you)" : ""} · ★ ${owner.rating}</p>
              <div class="flip-back__actions">
                <button type="button" class="btn-borrow" data-borrow="${item.id}" ${avail && !own ? "" : "disabled"}>
                  ${own ? t("sb_card_own") : avail ? t("sb_card_borrow") : t("sb_card_unavailable")}
                </button>
                              </div>
            </div>
          </div>
        </div>
      </article>`;
  },

  wireCardActions(scope) {
    scope.querySelectorAll("[data-wish]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!this.requireSignIn()) return;
        const on = BorrowWishlist.toggle(btn.dataset.wish);
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", String(on));
        btn.querySelector("svg").setAttribute("fill", on ? "currentColor" : "none");
        btn.setAttribute("aria-label", on ? "Remove from wishlist" : "Add to wishlist");
        this.toast(on ? t("toast_wish_add") : t("toast_wish_rm"));
        // keep hearts in sync everywhere else on screen
        document.querySelectorAll(`[data-wish="${btn.dataset.wish}"]`).forEach((other) => {
          if (other !== btn) {
            other.classList.toggle("is-on", on);
            other.setAttribute("aria-pressed", String(on));
            other.querySelector("svg")?.setAttribute("fill", on ? "currentColor" : "none");
          }
        });
        // if we're inside the wishlist view, refresh it so removal is visible
        if (!document.getElementById("view-wishlist")?.hidden) this.renderWishlist();
      });
    });
    scope.querySelectorAll("[data-borrow]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.openDetails(btn.dataset.borrow, true);
      });
    });
    scope.querySelectorAll("[data-flip-back]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        b.closest(".item-card")?.classList.remove("is-flipped");
      });
    });
    scope.querySelectorAll(".item-card").forEach((card) => {
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", "Flip card to view details");
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-wish],[data-borrow],[data-flip-back]")) return;
        card.classList.toggle("is-flipped");
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          if (e.target !== card) return;
          e.preventDefault();
          card.classList.toggle("is-flipped");
        }
      });
    });
    // manage actions on own-listing cards
    scope.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.startEditListing(btn.dataset.edit);
      });
    });
    scope.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = BorrowStore.findItem(btn.dataset.delete);
        this.confirm(t("dlg_del_title"), `“${item ? item.name : t("sb_this_listing")}${t("dlg_del_body_pre")}`, () => {
          const res = BorrowStore.deleteListing(btn.dataset.delete);
          if (res && res.blocked) this.toast(res.reason);
          else { this.refreshCatalogue(); this.toast(t("toast_deleted")); }
        });
      });
    });
    scope.querySelectorAll("[data-toggle]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = BorrowStore.findItem(btn.dataset.toggle);
        if (!item) return;
        const next = item.status === "available" ? "unavailable" : "available";
        BorrowStore.updateListing(item.id, { status: next });
        this.refreshCatalogue();
        this.toast(next === "available" ? t("toast_now_avail") : t("toast_marked_unavail"));
      });
    });
  },

  renderGrid() {
    const grid = document.getElementById("item-grid");
    const count = document.getElementById("result-count");
    if (!grid) return;
    const items = this.applyFilters();
    const sortMode = this.sortFilter || "newest";
    if (sortMode === "rating") items.sort((a, b) => (this.ownerInfo(b).rating || 0) - (this.ownerInfo(a).rating || 0));
    else if (sortMode === "name") items.sort((a, b) => a.name.localeCompare(b.name));
    if (count) count.textContent = items.length;
    grid.innerHTML = items.length
      ? items.map((i) => this.cardHTML(i)).join("")
      : `<div class="grid-empty">
           <p class="grid-empty__title">No items match your filters.</p>
           <p class="grid-empty__text">Try clearing a filter, or post a request so owners can find you.</p>
           <button type="button" class="btn-filter btn-filter--done grid-empty__cta" data-empty-request>Post a Request</button>
         </div>`;

    grid.querySelectorAll("[data-empty-request]").forEach((btn) => {
      btn.addEventListener("click", () => { this.showWorkspaceChrome(); this.showTab("post"); });
    });
    this.wireCardActions(grid);
  },

  /* Full catalogue refresh after any listing mutation. */
  refreshCatalogue() {
    this.buildBrandOptions();
    this.buildConditionOptions();
    this.updateCatCounts();
    this.renderGrid();
    this.renderWishlist();
    this.renderMyListings();
    this.renderAvailableNow();
  },

  /* ================= V2.7.5: Available Now (Quick Borrow) =================
   * Up to 8 currently borrowable items from the shared catalogue, rendered
   * with the same flip-card component as Browse. Excludes self-owned and
   * unavailable/reserved listings; re-rendered whenever inventory or
   * transaction state changes via refreshCatalogue(). */

  renderAvailableNow() {
    const grid = document.getElementById("qb-available-grid");
    const wrap = document.getElementById("qb-available");
    if (!grid || !wrap) return;
    if (document.getElementById("view-quickborrow")?.hidden) return;
    const me = BorrowStore.currentUser();
    const items = BorrowStore.allItems()
      .filter((i) => {
        const owner = this.ownerInfo(i);
        if (owner.id === me.id) return false;           // exclude self-owned
        if (!this.isAvailable(i)) return false;         // exclude on-loan / unavailable
        return true;
      })
      .slice(0, 8);
    grid.innerHTML = items.length
      ? items.map((i) => this.cardHTML(i)).join("")
      : `<p class="qb-available__empty">${t("sb_qb_none")}</p>`;
    const count = document.getElementById("qb-available-count");
    if (count) count.textContent = items.length;
    this.wireCardActions(grid);
  },

  /* ================= search + image search ================= */

  bindSearch() {
    const input = document.getElementById("search-input");
    if (!input) return;
    let t;
    input.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        this.keyword = input.value;
        this.renderGrid();
      }, 150);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        document.getElementById("browse").scrollIntoView({ behavior: "smooth" });
      }
    });
  },



  /* ================= details modal ================= */

  bindDetailsModal() {
    const modal = document.getElementById("item-modal");
    if (!modal) return;
    modal.addEventListener("click", (e) => {
      if (e.target === modal) this.closeDetails();
    });
    document.getElementById("item-modal-close")?.addEventListener("click", () => this.closeDetails());
    document.getElementById("item-modal-cancel")?.addEventListener("click", () => this.closeDetails());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) this.closeDetails();
    });
  },

  openDetails(itemId, fromBorrowBtn) {
    const item = BorrowStore.findItem(itemId);
    if (!item) {
      // deleted listing: fail gracefully
      this.toast("This listing is no longer available.");
      this.refreshCatalogue();
      return;
    }
    const owner = this.ownerInfo(item);
    const modal = document.getElementById("item-modal");
    const body = document.getElementById("item-modal-body");
    const img = this.itemImage(item);
    const own = owner.id === BorrowStore.currentUser().id;
    const avail = this.isAvailable(item);
    const isUserListing = BorrowStore.isOwnListing(item.id);

    const photosHTML = own && item.photos && item.photos.length
      ? `<div class="detail__thumbs">${item.photos.map((p, i) =>
          `<img src="${p}" alt="Photo ${i + 1}" class="${i === 0 ? "is-main" : ""}">`).join("")}</div>`
      : "";

    body.innerHTML = `
      <div class="detail">
        <img class="detail__img" src="${img}" alt="${item.name}">
        <div class="detail__info">
          <span class="detail__free">${t("sb_dt_free_note")}</span>
          <h3 class="detail__name">${item.name}</h3>
          <p class="detail__model">${[item.brand, item.model].filter(Boolean).join(" · ") || "—"}</p>
          <p class="detail__desc">${item.desc}</p>
          ${item.specs ? `<p class="detail__model">${t("sb_dt_specs")}: ${item.specs}</p>` : ""}
          ${photosHTML}
          <dl class="detail__specs">
            <div><dt>${t("sb_dt_status")}</dt><dd>${this.statusLabel(item)}</dd></div>
            <div><dt>${t("sb_dt_condition")}</dt><dd>${item.condition}</dd></div>
            <div><dt>${t("sb_dt_point")}</dt><dd>${item.location}</dd></div>
            <div><dt>${t("sb_dt_maxdur")}</dt><dd>${BorrowTx.fmtMaxDays(item.maxDays)}${t("sb_dt_owner_set")}</dd></div>
            <div><dt>${t("sb_dt_from")}</dt><dd>${item.availableFrom ? new Date(item.availableFrom).toLocaleString() : t("sb_dt_avail_now")}</dd></div>
            <div><dt>${t("sb_dt_owner")}</dt><dd>${owner.name}${own ? t("sb_dt_you") : ""} <span class="detail__rating">★ ${owner.rating}</span></dd></div>
          </dl>
          ${item.rules ? `<p class="detail__rules">${t("sb_dt_rules")}: ${item.rules}</p>`
            : `<p class="detail__rules">${t("sb_dt_rules_default")}</p>`}
          <div class="detail__actions">
            ${own && isUserListing
              ? `<button type="button" class="btn-primary btn-borrow-lg" data-manage-edit="${item.id}">${t("sb_act_edit_listing")}</button>
                 <button type="button" class="btn-filter btn-filter--clear" data-manage-delete="${item.id}">${t("sb_act_delete")}</button>`
              : own
                ? `<span class="detail__phase">This is a sample catalogue item shown under your demo account context. Switch demo users to manage listings.</span>`
                : `<button type="button" class="btn-primary btn-borrow-lg" id="detail-request" ${avail ? "" : "disabled"}>
                     ${avail ? t("sb_act_request_borrow") : t("sb_act_unavailable")}
                   </button>
                   <button type="button" class="btn-filter btn-filter--clear" data-msg-owner="${item.id}">${t("sb_act_msg_owner")}</button>`}
            <button type="button" class="wish-btn wish-btn--lg ${BorrowWishlist.has(item.id) ? "is-on" : ""}"
              data-wish-modal="${item.id}" aria-pressed="${BorrowWishlist.has(item.id)}" aria-label="Toggle wishlist">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="${BorrowWishlist.has(item.id) ? "currentColor" : "none"}"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>
              ${t("sb_act_wishlist")}
            </button>
          </div>
          <p class="detail__phase">${own
            ? (isUserListing ? t("sb_dt_manage_note") : "")
            : t("sb_dt_free_phase")}</p>
        </div>
      </div>`;

    modal.hidden = false;

    body.querySelector("#detail-request")?.addEventListener("click", () => {
      this.closeDetails();
      BorrowTx.openBorrowForm(item.id);
    });
    body.querySelector("[data-msg-owner]")?.addEventListener("click", () => {
      const me = BorrowStore.currentUser();
      this.closeDetails();
      BorrowTx.showMessages();
      const conv = BorrowStore.getOrCreateConversation(item.id, me.id, owner.id, null, null);
      BorrowTx.openConversation(conv.id);
    });
    body.querySelector("[data-wish-modal]")?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const on = BorrowWishlist.toggle(btn.dataset.wishModal);
      btn.classList.toggle("is-on", on);
      btn.querySelector("svg").setAttribute("fill", on ? "currentColor" : "none");
      btn.setAttribute("aria-pressed", String(on));
      this.toast(on ? t("toast_wish_add") : t("toast_wish_rm"));
      this.renderGrid();
      this.renderWishlist();
    });
    body.querySelector("[data-manage-edit]")?.addEventListener("click", () => {
      this.closeDetails();
      this.startEditListing(itemId);
    });
    body.querySelector("[data-manage-delete]")?.addEventListener("click", () => {
      this.closeDetails();
      const del = BorrowStore.findItem(itemId);
      // ownership enforced against the CURRENT identity
      const listing = BorrowStore.load().listings.find((l) => l.id === itemId);
      const meNow = BorrowStore.currentUser();
      if (listing && listing.ownerId !== meNow.id) { this.toast(t("toast_own_edit")); return; }
      this.confirm(t("dlg_del_title"), `“${del ? del.name : t("sb_this_listing")}${t("dlg_del_body_pre")}`, () => {
        BorrowStore.deleteListing(itemId);
        this.refreshCatalogue();
        this.toast(t("toast_deleted"));
      });
    });

    if (fromBorrowBtn) body.querySelector(".btn-borrow-lg")?.focus();
  },

  closeDetails() {
    const modal = document.getElementById("item-modal");
    if (modal) modal.hidden = true;
    document.body.style.overflow = "";
  },

  /* ================= wishlist view ================= */

  renderWishlist() {
    const grid = document.getElementById("wishlist-grid");
    const count = document.getElementById("wishlist-count");
    if (!grid) return;
    // V2.7 fix: read the current demo user's wishlist (userWishlists) — the
    // legacy shared data.wishlist array is not per-user and caused hearts
    // saved on Browse to be missing from the Wishlist view.
    const items = BorrowStore.wishlistFor(BorrowStore.currentUser().id)
      .map((id) => BorrowStore.findItem(id))
      .filter(Boolean); // deleted listings drop off gracefully

    if (count) count.textContent = items.length;

    grid.innerHTML = items.length
      ? items.map((i) => this.cardHTML(i)).join("")
      : `<div class="grid-empty" style="grid-column:1/-1;">
           <p class="grid-empty__title">${t("sb_wish_empty_title")}</p>
           <p class="grid-empty__text">${t("sb_wish_empty_text")}</p>
           <button type="button" class="btn-filter btn-filter--done" id="wishlist-browse">${t("sb_tab_browse")}</button>
         </div>`;

    grid.querySelector("#wishlist-browse")?.addEventListener("click", () => {
      location.hash = "#/browse";
      this.showTab("browse");
      document.getElementById("browse")?.scrollIntoView({ behavior: "smooth" });
    });


    this.wireCardActions(grid);
  },

  /* ================= Lend an Item ================= */

  MAX_PHOTOS: 4,
  MAX_PHOTO_BYTES: 4 * 1024 * 1024,
  MAX_PHOTO_DIM: 900, // px on the longest edge after resize

  bindLendForm() {
    this.buildCategorySelects();

    // photo upload
    document.getElementById("photo-add-btn")?.addEventListener("click", () =>
      document.getElementById("photo-input").click());
    document.getElementById("photo-input")?.addEventListener("change", (e) =>
      this.handlePhotoFiles(e.target.files, "listing"));

    // availability datetime default = now + 1h
    const avail = document.getElementById("lend-available");
    if (avail) {
      const d = new Date(Date.now() + 3600e3);
      d.setSeconds(0, 0);
      avail.value = this.toLocalInput(d);
    }

    document.getElementById("lend-cancel")?.addEventListener("click", () => this.closeLendForm());
    document.getElementById("open-lend-btn")?.addEventListener("click", () => this.openLendForm());

    document.getElementById("lend-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.submitLendForm();
    });
  },

  openLendForm(existing) {
    if (!this.requireSignIn()) return;
    this.hideViews();
    this.showView("lend");
    const form = document.getElementById("lend-form");
    const title = form.querySelector("legend");
    this.editingListingId = existing ? existing.id : null;

    // reset defaults
    form.reset();
    this.listingPhotos = [];
    this.renderPhotoSlots("listing");
    document.getElementById("lend-qty").value = "1";
    document.getElementById("lend-maxnum").value = "3";
    document.getElementById("lend-maxunit").value = "days";
    document.getElementById("lend-status").checked = true;
    const avail = document.getElementById("lend-available");
    if (!existing) {
      const d = new Date(Date.now() + 3600e3);
      d.setSeconds(0, 0);
      avail.value = this.toLocalInput(d);
    }
    this.clearFieldErrors("lend-form");

    if (existing) {
      this.fillSubSelect("#lend-sub", existing.category, true);
      document.getElementById("lend-name").value = existing.name;
      document.getElementById("lend-category").value = existing.category;
      const lendCatObj = BORROW_CATEGORIES.find((c) => c.id === existing.category);
      if (lendCatObj && lendCatObj.subs.includes(existing.sub)) {
        document.getElementById("lend-sub").value = existing.sub;
      } else {
        // custom subcategory stored earlier — restore via Other + input
        document.getElementById("lend-sub").value = "__other__";
        const ci = document.getElementById("lend-sub-custom");
        ci.value = existing.sub;
        ci.hidden = false;
      }
      document.getElementById("lend-brand").value = existing.brand || "";
      document.getElementById("lend-model").value = existing.model || "";
      document.getElementById("lend-specs").value = existing.specs || "";
      document.getElementById("lend-desc").value = existing.desc;
      document.getElementById("lend-condition").value = existing.condition;
      document.getElementById("lend-qty").value = existing.qty || 1;
      document.getElementById("lend-location").value = existing.location;
      const m = String(existing.maxDays).match(/^(\d+)\s*(hours?|days?)$/i);
      document.getElementById("lend-maxnum").value = m ? m[1] : existing.maxDays;
      document.getElementById("lend-maxunit").value = m ? (/hour/i.test(m[2]) ? "hours" : "days") : "days";
      if (existing.availableFrom) avail.value = this.toLocalInput(new Date(existing.availableFrom));
      document.getElementById("lend-status").checked = existing.status === "available";
      document.getElementById("lend-rules").value = existing.rules || "";
      this.listingPhotos = (existing.photos || []).slice();
      this.renderPhotoSlots("listing");
    }

    document.getElementById("view-lend").scrollIntoView({ behavior: "smooth" });
    document.getElementById("lend-name").focus({ preventScroll: true });
  },

  closeLendForm() {
    this.editingListingId = null;
    this.hideViews();
    document.getElementById("browse").scrollIntoView({ behavior: "smooth" });
  },

  /* ---- shared photo handling (listing + request forms) ---- */

  handlePhotoFiles(fileList, target) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const max = target === "listing" ? this.MAX_PHOTOS : 1;
    const slots = target === "listing" ? this.listingPhotos : this.requestPhotos;
    const msgEl = target === "listing" ? document.getElementById("photo-msg") : null;

    for (const f of files) {
      if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) {
        this.toast(`“${f.name}” is not a supported image (JPG, PNG or WebP only).`);
        continue;
      }
      if (f.size > this.MAX_PHOTO_BYTES) {
        this.toast(`“${f.name}” is larger than 4 MB — please choose a smaller image.`);
        continue;
      }
      if (slots.length >= max) {
        this.toast(target === "listing" ? "You can attach up to 4 photos." : "Only one reference image is needed.");
        break;
      }
      const reader = new FileReader();
      reader.onload = () => {
        this.resizeImage(reader.result, target === "listing" ? 900 : 640)
          .then((dataUri) => {
            const arr = target === "listing" ? this.listingPhotos : this.requestPhotos;
            if (arr.length >= max) return;
            arr.push(dataUri);
            this.renderPhotoSlots(target);
          });
      };
      reader.readAsDataURL(f);
    }
    // clear the input so the same file can be re-selected after removal
    const inputId = target === "listing" ? "photo-input" : "req-photo-input";
    const inp = document.getElementById(inputId);
    if (inp) inp.value = "";
  },

  /* Downscale to JPEG data URI to keep LocalStorage small. */
  resizeImage(dataUri, maxDim) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const r = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * r);
          height = Math.round(height * r);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => resolve(dataUri); // fall back to original if decode fails
      img.src = dataUri;
    });
  },

  renderPhotoSlots(target) {
    const wrap = target === "listing"
      ? document.getElementById("photo-slots")
      : document.getElementById("req-photo-slots");
    if (!wrap) return;
    const arr = target === "listing" ? this.listingPhotos : this.requestPhotos;
    wrap.innerHTML = arr.map((src, i) => `
      <div class="photo-slot">
        <img src="${src}" alt="Photo ${i + 1} preview">
        <button type="button" class="photo-slot__remove" data-photo-target="${target}" data-photo-index="${i}"
          aria-label="Remove photo ${i + 1}">×</button>
      </div>`).join("");

    wrap.querySelectorAll("[data-photo-index]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const arr2 = btn.dataset.photoTarget === "listing" ? this.listingPhotos : this.requestPhotos;
        arr2.splice(Number(btn.dataset.photoIndex), 1);
        this.renderPhotoSlots(btn.dataset.photoTarget);
      });
    });
  },

  /* ---- validation helpers ---- */

  fieldError(inputId, message) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
    let msg = input.parentElement.querySelector(".lend-field-error");
    if (!msg) {
      msg = document.createElement("p");
      msg.className = "lend-field-error";
      input.parentElement.appendChild(msg);
    }
    msg.textContent = message;
  },

  clearFieldErrors(formId) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.querySelectorAll(".is-invalid").forEach((el) => {
      el.classList.remove("is-invalid");
      el.removeAttribute("aria-invalid");
    });
    form.querySelectorAll(".lend-field-error").forEach((el) => el.remove());
    const box = document.getElementById("request-form-error");
    if (box) box.hidden = true;
  },

  validateFutureDateTime(value, key) {
    if (!value) return t("v_choose_" + key);
    const d = new Date(value);
    if (isNaN(d.getTime())) return t("v_invalid_" + key);
    if (d.getTime() < Date.now() - 60e3) return t("v_past_" + key);
    return null;
  },

  submitLendForm() {
    if (!this.requireSignIn()) return;
    this.clearFieldErrors("lend-form");
    const get = (id) => (document.getElementById(id)?.value || "").trim();
    let bad = null;

    const name = get("lend-name");
    const category = get("lend-category");
    const sub = this.resolvedSubValue("lend"); // "__other__" resolves to the typed custom value
    const desc = get("lend-desc");
    const location = get("lend-location");
    const qty = Number(get("lend-qty"));
    const maxNum = Number(get("lend-maxnum"));
    const maxUnit = get("lend-maxunit");
    const availableFrom = get("lend-available");

    if (!name) bad = bad || "lend-name", this.fieldError("lend-name", t("v_name_req"));
    if (!category) bad = bad || "lend-category", this.fieldError("lend-category", t("v_cat_req"));
    if (!sub) bad = bad || "lend-sub-custom", this.fieldError("lend-sub-custom", t("v_sub_custom_req"));
    if (!desc) bad = bad || "lend-desc", this.fieldError("lend-desc", t("v_desc_req"));
    if (!location) bad = bad || "lend-location", this.fieldError("lend-location", t("v_loc_req"));
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) bad = bad || "lend-qty", this.fieldError("lend-qty", t("v_qty"));
    if (!Number.isInteger(maxNum) || maxNum < 1 || maxNum > 365) bad = bad || "lend-maxnum", this.fieldError("lend-maxnum", t("v_dur"));
    const dtErr = this.validateFutureDateTime(availableFrom, "avail");
    if (dtErr) bad = bad || "lend-available", this.fieldError("lend-available", dtErr);

    if (bad) {
      document.getElementById(bad)?.focus();
      this.toast(t("v_fix"));
      return;
    }

    const user = BorrowStore.currentUser();
    const status = document.getElementById("lend-status").checked ? "available" : "unavailable";

    if (this.editingListingId) {
      // ownership enforced here: only the listing's owner can edit it
      const editing = BorrowStore.load().listings.find((l) => l.id === this.editingListingId);
      if (!editing) { this.toast(t("toast_gone")); return; }
      if (editing.ownerId !== user.id) { this.toast(t("tx_only_participant")); return; }
      BorrowStore.updateListing(this.editingListingId, {
        name, category, sub,
        brand: get("lend-brand"), model: get("lend-model"), specs: get("lend-specs"),
        desc, condition: get("lend-condition"),
        qty, location,
        maxDays: `${maxNum} ${maxUnit}`,
        availableFrom: new Date(availableFrom).toISOString(),
        status, rules: get("lend-rules"),
        photos: this.listingPhotos.slice(),
      });
      this.toast(t("toast_updated"));
    } else {
      BorrowStore.addListing({
        id: BorrowStore.newId("it"),
        own: true,
        ownerId: user.id,
        ownerEmail: user.email || null, // stable identity for legacy resolution
        ownerName: user.name,
        ownerRating: user.rating,
        ownerTrips: user.trips,
        name, category, sub,
        brand: get("lend-brand"), model: get("lend-model"), specs: get("lend-specs"),
        desc, condition: get("lend-condition"),
        qty, location,
        maxDays: `${maxNum} ${maxUnit}`,
        availableFrom: new Date(availableFrom).toISOString(),
        status, rules: get("lend-rules"),
        photos: this.listingPhotos.slice(),
        wishes: 0,
      });
      this.toast(t("toast_published"));
    }

    const editing = this.editingListingId;
    this.editingListingId = null;
    this.listingPhotos = [];
    this.refreshCatalogue();
    if (editing) { location.hash = "#/listings"; this.showWorkspaceChrome(); this.showTab("listings"); }
    else { this.hideViews(); }
    (editing ? document.getElementById("view-activity") : document.getElementById("browse"))
      .scrollIntoView({ behavior: "smooth" });
  },

  /* ================= My Listings ================= */

  renderMyListings() {
    const grid = document.getElementById("my-listings-grid");
    if (!grid) return;
    const me = BorrowStore.currentUser();
    const mine = BorrowStore.load().listings.filter((l) => l.ownerId === me.id);

    if (!mine.length) {
      grid.innerHTML = `<div class="grid-empty" style="grid-column:1/-1;">
        <p class="grid-empty__title">You haven't listed anything yet.</p>
        <p class="grid-empty__text">Share an item with other students — lending is free, and a completed
        lending earns you 10 points once both sides confirm the return.</p>
        <button type="button" class="btn-filter btn-filter--done" id="mine-lend-btn">+ Lend an Item</button>
      </div>`;
      grid.querySelector("#mine-lend-btn")?.addEventListener("click", () => this.openLendForm(null));
      return;
    }

    grid.innerHTML = mine.map((item) => {
      const base = this.cardHTML(item);
      const manageBar = `
        <div class="manage-bar">
          <span class="manage-status manage-status--${item.status}">${this.statusLabel(item)}</span>
          <button type="button" class="btn-filter btn-filter--clear" data-edit="${item.id}">${t("sb_edit")}</button>
          <button type="button" class="btn-filter btn-filter--clear" data-toggle="${item.id}">
            ${item.status === "available" ? t("sb_act_mark_unavail") : t("sb_act_mark_avail")}
          </button>
          <button type="button" class="btn-filter btn-filter--done manage-delete" data-delete="${item.id}">${t("sb_act_delete")}</button>
        </div>`;
      return base.replace('</article>', manageBar + '</article>');
    }).join("");

    this.wireCardActions(grid);
  },

  startEditListing(itemId) {
    const item = BorrowStore.findItem(itemId);
    if (!item) { this.toast(t("toast_gone")); this.refreshCatalogue(); return; }
    if (!item.own && !BorrowStore.isOwnListing(itemId)) {
      this.toast(t("toast_own_edit"));
      return;
    }
    // ownership enforced here, against the CURRENT identity: a stale open
    // page must not let one demo user edit another user's listing
    const listing = BorrowStore.load().listings.find((l) => l.id === itemId);
    const me = BorrowStore.currentUser();
    if (listing && listing.ownerId !== me.id) { this.toast(t("toast_own_edit")); return; }
    this.openLendForm(item);
  },

  /* ================= Quick Borrow matching ================= */

  bindQuickBorrow() {
    const btn = document.getElementById("qb-find");
    if (!btn) return;
    btn.addEventListener("click", () => this.runQuickBorrow());

    const timeInput = document.getElementById("qb-time");
    if (timeInput) {
      const d = new Date(Date.now() + 2 * 3600e3);
      d.setSeconds(0, 0);
      timeInput.value = this.toLocalInput(d);
    }
  },

  toLocalInput(d) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  },

  scoreItem(item, query) {
    if (BorrowStore.ownerOfItem(item).id === BorrowStore.currentUser().id) return null; // never match own items
    if (!this.isAvailable(item)) return null; // quick borrow only surfaces usable items
    let score = 0;
    const reasons = [];
    const q = query.item.trim().toLowerCase();

    if (q) {
      const hay = `${item.name} ${item.brand || ""} ${item.model || ""} ${item.sub}`.toLowerCase();
      const words = q.split(/\s+/).filter(Boolean);
      const hits = words.filter((w) => hay.includes(w));
      if (hits.length === 0) return null;
      score += 30 + Math.round(20 * (hits.length / words.length));
      reasons.push(`Matches “${hits.slice(0, 3).join(", ")}”`);
    } else {
      score += 20;
      reasons.push("Popular items shown (no item typed)");
    }

    score += 25;
    reasons.push("Available now");

    if (query.location && item.location === query.location) {
      score += 25;
      reasons.push(`Same location (${query.location})`);
    } else if (query.location) {
      reasons.push(`Different location: ${item.location}`);
    }

    const specWords = [item.brand || "", item.model || ""].map((w) => w.toLowerCase()).filter(Boolean);
    if (specWords.some((w) => q.length > 2 && w.includes(q))) {
      score += 15;
      reasons.push(`Specification matches ${item.brand || ""} ${item.model || ""}`.trim());
    }

    score += Math.min(10, Math.round((item.wishes || 0) / 6));
    return { score: Math.min(100, score), reasons };
  },

  runQuickBorrow() {
    const itemInput = document.getElementById("qb-item");
    const locInput = document.getElementById("qb-location");
    const timeInput = document.getElementById("qb-time");
    const results = document.getElementById("qb-results");
    if (!itemInput || !results) return;

    const query = { item: itemInput.value, location: locInput?.value || "", time: timeInput?.value || "" };
    if (!query.item.trim()) {
      this.toast(t("toast_type_item"));
      itemInput.focus();
      return;
    }

    const scored = BorrowStore.allItems()
      .map((i) => ({ item: i, m: this.scoreItem(i, query) }))
      .filter((x) => x.m !== null)
      .sort((a, b) => b.m.score - a.m.score)
      .slice(0, 4);

    if (!scored.length) {
      results.innerHTML = `<div class="qb-empty">
        <p class="grid-empty__title">No available match right now.</p>
        <p class="grid-empty__text">Try a broader keyword, or post a request so nearby owners can respond.</p>
        <button type="button" class="btn-filter btn-filter--done" id="qb-post-request">Post a Request</button></div>`;
      results.querySelector("#qb-post-request")?.addEventListener("click", () => { this.showWorkspaceChrome(); this.showTab("post"); });
      return;
    }

    const timeLabel = query.time
      ? new Date(query.time).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })
      : "as soon as possible";

    results.innerHTML = `
      <p class="qb-note">Rule-based recommendations — not AI predictions. Ranked by item match,
      availability${query.location ? ", your campus location" : ""} and specifications, for pickup by <strong>${timeLabel}</strong>.
      Owner approval is always required. Your own listings are excluded.</p>
      <div class="qb-grid">
        ${scored.map(({ item, m }) => `
          <article class="qb-card">
            <img src="${this.itemImage(item)}" alt="${item.name}">
            <div class="qb-card__body">
              <div class="qb-card__score" aria-label="Match score ${m.score} out of 100">
                <span class="qb-card__score-num">${m.score}%</span> match
              </div>
              <h4>${item.name}</h4>
              <p class="qb-card__loc">${item.location}</p>
              <ul class="qb-card__reasons">
                ${m.reasons.map((r) => `<li>${r}</li>`).join("")}
              </ul>
              <button type="button" class="btn-borrow" data-qb-request="${item.id}">View &amp; request</button>
            </div>
          </article>`).join("")}
      </div>`;

    results.querySelectorAll("[data-qb-request]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = BorrowStore.findItem(btn.dataset.qbRequest);
        if (!item) return;
        // prefill: preserve the user's location + needed time; urgency from Quick Borrow context
        const preset = {
          date: query.time ? query.time.slice(0, 10) : BorrowTx.todayISO(),
          time: query.time ? query.time.slice(11, 16) || "10:00" : "10:00",
          location: query.location || item.location,
          urgency: query.time ? "Urgent" : "Normal",
        };
        BorrowTx.openBorrowForm(item.id, preset);
      });
    });
    results.scrollIntoView({ behavior: "smooth", block: "nearest" });
  },

  /* ================= Post a Request / Community Requests ================= */

  initRequestFormDefaults() {
    const needed = document.getElementById("req-needed");
    const durNum = document.getElementById("req-duration");
    const durUnit = document.getElementById("req-duration-unit");
    const ret = document.getElementById("req-return");
    const updateReturn = () => {
      if (!needed.value) { ret.value = ""; return; }
      const n = Number(durNum.value) || 1;
      const ms = durUnit.value === "hours" ? n * 3600e3 : n * 86400e3;
      const d = new Date(Date.parse(needed.value) + ms);
      if (!isNaN(d.getTime())) ret.value = this.toLocalInput(d);
    };
    needed?.addEventListener("change", updateReturn);
    durNum?.addEventListener("change", updateReturn);
    durUnit?.addEventListener("change", updateReturn);
    if (needed) {
      const d = new Date(Date.now() + 3 * 3600e3);
      d.setSeconds(0, 0);
      needed.value = this.toLocalInput(d);
      updateReturn();
    }

    document.getElementById("req-photo-btn")?.addEventListener("click", () =>
      document.getElementById("req-photo-input").click());
    document.getElementById("req-photo-input")?.addEventListener("change", (e) =>
      this.handlePhotoFiles(e.target.files, "request"));
    document.getElementById("req-cancel")?.addEventListener("click", () => this.closeRequestForm());
    document.getElementById("open-request-form-btn")?.addEventListener("click", () => this.openRequestForm(null));
    document.getElementById("request-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.submitRequestForm();
    });
  },

  openRequestForm(existing) {
    if (!this.requireSignIn()) return;
    // V2.7.8: ensure the Community Requests view is visible (callers may be in
    // browse / quickborrow / smart-search views), without re-rendering the grid
    const reqView = document.getElementById("view-requests");
    if (!reqView || reqView.hidden) {
      this.showWorkspaceChrome();
      this.hideViews();
      reqView.hidden = false;
      this.currentTab = "post";
      this.updateTabStates();
      history.replaceState(null, "", "#/post");
    }
    const shell = document.getElementById("request-form-shell");
    shell.hidden = false;
    this.editingRequestId = existing ? existing.id : null;
    document.getElementById("request-form-title").textContent =
      existing ? t("sb_edit_request") : t("sb_post_request");
    document.getElementById("req-publish").textContent = existing ? t("sb_save_changes") : t("sb_req_publish");

    const form = document.getElementById("request-form");
    form.reset();
    this.requestPhotos = [];
    this.renderPhotoSlots("request");
    this.clearFieldErrors("request-form");
    this.buildCategorySelects();

    if (existing) {
      document.getElementById("req-item").value = existing.item;
      document.getElementById("req-category").value = existing.category;
      this.fillSubSelect("#req-sub", existing.category, true);
      const reqCatObj = BORROW_CATEGORIES.find((c) => c.id === existing.category);
      if (reqCatObj && reqCatObj.subs.includes(existing.sub)) {
        document.getElementById("req-sub").value = existing.sub;
      } else {
        document.getElementById("req-sub").value = "__other__";
        const ci = document.getElementById("req-sub-custom");
        ci.value = existing.sub;
        ci.hidden = false;
      }
      document.getElementById("req-brand").value = existing.preferredBrand || "";
      document.getElementById("req-urgency").value = existing.urgency;
      document.getElementById("req-desc").value = existing.desc;
      document.getElementById("req-needed").value = this.toLocalInput(new Date(existing.neededAt));
      const dm = String(existing.duration).match(/^(\d+)\s*(hours?|days?)$/i);
      document.getElementById("req-duration").value = dm ? dm[1] : 1;
      document.getElementById("req-duration-unit").value = dm ? (/hour/i.test(dm[2]) ? "hours" : "days") : "days";
      document.getElementById("req-return").value = this.toLocalInput(new Date(existing.returnAt));
      // saved custom locations (typed via "Other") don't exist in the select
      // list — prefill as "Other" + free text so they round-trip correctly
      const locSel = document.getElementById("req-location");
      const locCustom = document.getElementById("req-location-custom");
      const known = borrowLocationList().includes(existing.location);
      locSel.value = known ? existing.location : "__other__";
      if (locCustom) {
        locCustom.hidden = known;
        if (!known) locCustom.value = existing.location;
      }
      document.getElementById("req-message").value = existing.message || "";
      if (existing.photo) { this.requestPhotos = [existing.photo]; this.renderPhotoSlots("request"); }
    } else {
      const needed = document.getElementById("req-needed");
      const d = new Date(Date.now() + 3 * 3600e3);
      d.setSeconds(0, 0);
      needed.value = this.toLocalInput(d);
      needed.dispatchEvent(new Event("change"));
    }

    shell.scrollIntoView({ behavior: "smooth" });
    document.getElementById("req-item").focus({ preventScroll: true });
  },

  closeRequestForm() {
    // V2.7.7: the form lives permanently at the top of the combined Post a
    // Request view, so it is never hidden — Cancel resets it to a blank new
    // request (fields, photos, validation errors and edit state).
    this.resetRequestForm();
    this.toast(t("toast_req_reset"));
  },

  /* V2.7.7: blank the permanent form after publish/cancel. */
  resetRequestForm() {
    this.editingRequestId = null;
    const form = document.getElementById("request-form");
    if (form) form.reset();
    // hide and clear the custom location input (shown by the "Other" option)
    const locCustom = document.getElementById("req-location-custom");
    if (locCustom) { locCustom.value = ""; locCustom.hidden = true; }
    this.requestPhotos = [];
    this.renderPhotoSlots("request");
    this.clearFieldErrors("request-form");
    const title = document.getElementById("request-form-title");
    if (title) title.textContent = t("sb_post_request");
    const pub = document.getElementById("req-publish");
    if (pub) pub.textContent = t("sb_req_publish");
  },

  submitRequestForm() {
    if (!this.requireSignIn()) return;
    this.clearFieldErrors("request-form");
    const get = (id) => (document.getElementById(id)?.value || "").trim();
    let bad = null;

    const item = get("req-item");
    const category = get("req-category");
    const subSel = document.getElementById("req-sub");
    const sub = this.resolvedSubValue("req"); // "__other__" resolves to the typed custom value
    const desc = get("req-desc");
    const neededAt = get("req-needed");
    const durNum = Number(get("req-duration"));
    const durUnit = get("req-duration-unit");
    // location: the selected option, or the typed custom text when "Other" is chosen
    const locSel = document.getElementById("req-location");
    const location = locSel?.value === "__other__"
      ? get("req-location-custom")
      : get("req-location");

    if (!item) bad = bad || "req-item", this.fieldError("req-item", t("v_item_req"));
    if (!category) bad = bad || "req-category", this.fieldError("req-category", t("v_cat_req"));
    // subcategory select itself is required; when "Other" is chosen the typed
    // custom value is required instead
    if (!sub) {
      bad = bad || "req-sub";
      this.fieldError(subSel?.value === "__other__" ? "req-sub-custom" : "req-sub", t("v_sub_req"));
    }
    if (!desc) bad = bad || "req-desc", this.fieldError("req-desc", t("v_desc_need"));
    const dtErr = this.validateFutureDateTime(neededAt, "need");
    if (dtErr) bad = bad || "req-needed", this.fieldError("req-needed", dtErr);
    if (!Number.isInteger(durNum) || durNum < 1 || durNum > 365) bad = bad || "req-duration", this.fieldError("req-duration", t("v_dur"));
    // when "Other" is chosen, the typed custom location is required instead
    if (!location) {
      bad = bad || "req-location";
      this.fieldError(locSel?.value === "__other__" ? "req-location-custom" : "req-location", t("v_pref_loc_req"));
    }
    // urgency has a default selection, but keep it visibly required like the
    // other starred fields
    const urgency = get("req-urgency");
    if (!urgency) bad = bad || "req-urgency", this.fieldError("req-urgency", t("v_urgency_req"));

    if (bad) {
      const box = document.getElementById("request-form-error");
      if (box) { box.textContent = t("v_fix"); box.hidden = false; }
      document.getElementById(bad)?.focus();
      return;
    }

    const user = BorrowStore.currentUser();
    const duration = `${durNum} ${durUnit}`;
    const returnAt = new Date(Date.parse(neededAt) + (durUnit === "hours" ? durNum * 3600e3 : durNum * 86400e3)).toISOString();

    if (this.editingRequestId) {
      BorrowStore.updateRequest(this.editingRequestId, {
        item, category, sub, preferredBrand: get("req-brand"),
        urgency: get("req-urgency"), desc, neededAt: new Date(neededAt).toISOString(),
        duration, returnAt, location, message: get("req-message"),
        photo: this.requestPhotos[0] || null,
        status: "open",
      });
      this.toast(t("toast_req_updated"));
    } else {
      BorrowStore.addRequest({
        id: BorrowStore.newId("req"),
        own: true,
        requesterId: user.id,
        requesterName: user.name,
        requesterRating: user.rating,
        item, category, sub, preferredBrand: get("req-brand"),
        urgency: get("req-urgency"), desc, neededAt: new Date(neededAt).toISOString(),
        duration, returnAt, location, message: get("req-message"),
        photo: this.requestPhotos[0] || null,
        status: "open",
        date: new Date().toISOString(),
      });
      this.toast(t("toast_req_published"));
    }

    // V2.7.7: form is permanent — reset it for the next entry; the feed below
    // re-renders immediately so the new request appears right under the form.
    this.resetRequestForm();
    this.renderRequests();
    document.getElementById("req-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
  },

  bindRequestFilters() {
    const apply = () => this.renderRequests();
    document.getElementById("req-search-input")?.addEventListener("input", (e) => {
      clearTimeout(this._reqT);
      this._reqT = setTimeout(() => { this.reqKeyword = e.target.value; apply(); }, 150);
    });
    document.getElementById("req-filter-category")?.addEventListener("change", (e) => { this.reqCategory = e.target.value; apply(); });
    document.getElementById("req-filter-location")?.addEventListener("change", (e) => { this.reqLocation = e.target.value; apply(); });
    document.getElementById("req-filter-mine")?.addEventListener("change", (e) => { this.reqMineOnly = e.target.checked; apply(); });
    // Clear Filters: reset every request filter to its default, then re-render
    document.getElementById("req-filter-clear")?.addEventListener("click", () => {
      const search = document.getElementById("req-search-input");
      if (search) search.value = "";
      this.reqKeyword = "";
      this.reqCategory = "";
      this.reqLocation = "";
      this.reqMineOnly = false;
      const mine = document.getElementById("req-filter-mine");
      if (mine) mine.checked = false;
      const cat = document.getElementById("req-filter-category");
      if (cat) cat.value = "";
      const loc = document.getElementById("req-filter-location");
      if (loc) loc.value = "";
      apply();
      this.toast(t("toast_filters"));
    });
  },

  renderRequests() {
    const grid = document.getElementById("req-grid");
    if (!grid) return;
    const data = BorrowStore.load();
    const me = BorrowStore.currentUser();
    const kw = this.reqKeyword.trim().toLowerCase();

    const visible = data.requests.filter((r) => {
      if (this.reqMineOnly && r.requesterId !== me.id) return false;
      if (this.reqCategory && r.category !== this.reqCategory) return false;
      if (this.reqLocation && r.location !== this.reqLocation) return false;
      if (kw) {
        const hay = `${r.item} ${r.desc} ${r.preferredBrand || ""} ${r.sub}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const urgencyBadge = (u) =>
      `<span class="req-urgency req-urgency--${u.toLowerCase()}">${u}</span>`;

    grid.innerHTML = visible.length ? visible.map((r) => {
      const mine = r.requesterId === me.id;
      const offers = BorrowStore.offersForRequest(r.id);
      const offerNote = mine && offers.length
        ? `<p class="req-card__offers">💡 ${offers.filter((o) => o.status === "sent").length} offer(s) received — see details.</p>`
        : "";
      return `
      <article class="req-card" data-req="${r.id}">
        ${r.photo ? `<img class="req-card__photo" src="${r.photo}" alt="Reference image for ${r.item}">` : ""}
        <div class="req-card__head">
          <h3>${r.item}</h3>
          ${urgencyBadge(r.urgency)}
        </div>
        <p class="req-card__meta">by ${r.requesterName}${mine ? " (you)" : ""} · ★ ${r.requesterRating} · ${r.sub}</p>
        <p class="req-card__desc">${r.desc}</p>
        <p class="req-card__meta">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          ${r.location} · needed ${new Date(r.neededAt).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })}
          · ${r.duration}
        </p>
        ${offerNote}
        <div class="req-card__foot">
          <span class="req-status req-status--${r.status}">${r.status === "open" ? t("sb_status_open") : r.status}</span>
          <div>
            ${mine
              ? `<button type="button" class="btn-filter btn-filter--clear" data-req-edit="${r.id}">${t("sb_edit")}</button>
                 <button type="button" class="btn-filter btn-filter--clear" data-req-cancel="${r.id}">${t("sb_req_cancel")}</button>`
              : (r.status === "open"
                  ? `<button type="button" class="btn-borrow" data-req-offer="${r.id}">${t("sb_offer_item")}</button>`
                  : "")}
            <button type="button" class="btn-filter btn-filter--clear" data-req-details="${r.id}">${t("sb_card_details")}</button>
          </div>
        </div>
      </article>`;
    }).join("")
      : `<div class="grid-empty" style="grid-column:1/-1;">
          <p class="grid-empty__title">No requests${this.reqMineOnly ? " from you " : " "}match.</p>
          <p class="grid-empty__text">Be the first — post what you need and nearby owners can offer help.</p>
        </div>`;

    grid.querySelectorAll("[data-req-details]").forEach((btn) =>
      btn.addEventListener("click", () => this.openRequestDetails(btn.dataset.reqDetails)));
    grid.querySelectorAll("[data-req-edit]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const r = BorrowStore.load().requests.find((x) => x.id === btn.dataset.reqEdit);
        if (r) this.openRequestForm(r);
      }));
    grid.querySelectorAll("[data-req-cancel]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const r = BorrowStore.load().requests.find((x) => x.id === btn.dataset.reqCancel);
        this.confirm(t("dlg_cancel_title"), `${t("dlg_cancel_intro")}“${r ? r.item : t("sb_this_item")}${t("dlg_cancel_body_pre")}`, () => {
          BorrowStore.updateRequest(btn.dataset.reqCancel, { status: "cancelled" });
          this.renderRequests();
          this.toast(t("toast_req_cancelled"));
        });
      }));
    grid.querySelectorAll("[data-req-offer]").forEach((btn) =>
      btn.addEventListener("click", () => BorrowTx.openOfferForm(btn.dataset.reqOffer)));
  },

  bindRequestModal() {
    const modal = document.getElementById("request-modal");
    if (!modal) return;
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
    document.getElementById("request-modal-close")?.addEventListener("click", () => { modal.hidden = true; });
    document.getElementById("request-modal-cancel")?.addEventListener("click", () => { modal.hidden = true; });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) modal.hidden = true;
    });
  },

  openRequestDetails(reqId) {
    const r = BorrowStore.load().requests.find((x) => x.id === reqId);
    if (!r) { this.toast(t("toast_req_gone")); this.renderRequests(); return; }
    const me = BorrowStore.currentUser();
    const modal = document.getElementById("request-modal");
    const body = document.getElementById("request-modal-body");
    const mine = r.requesterId === me.id;
    const offers = BorrowStore.offersForRequest(r.id);

    const offersHTML = mine && offers.length ? `
      <h4 class="qb-subhead">Offers received</h4>
      <ul class="offer-list">
        ${offers.map((o) => {
          const item = BorrowStore.findItem(o.itemId);
          const lender = BorrowStore.userById(o.lenderId) || { name: "—", rating: "—" };
          return `<li class="offer-row">
            ${item ? `<img src="${this.itemImage(item)}" alt="">` : ""}
            <div class="offer-row__info">
              <strong>${item ? item.name : "(deleted listing)"}</strong>
              <p>by ${lender.name} · ★ ${lender.rating} · ${item ? item.location : ""}</p>
              ${o.message ? `<p class="offer-row__msg">“${o.message}”</p>` : ""}
            </div>
            ${o.status === "sent" && r.status === "open"
              ? `<div>
                   <button type="button" class="btn-filter btn-filter--done" data-offer-accept="${o.id}">Accept</button>
                   <button type="button" class="btn-filter btn-filter--clear" data-offer-decline="${o.id}">Decline</button>
                 </div>`
              : `<span class="req-status req-status--${o.status === "accepted" ? "open" : "cancelled"}">${o.status}</span>`}
          </li>`;
        }).join("")}
      </ul>` : "";

    body.innerHTML = `
      <div class="detail">
        ${r.photo ? `<img class="detail__img" src="${r.photo}" alt="Reference image">` : ""}
        <div class="detail__info">
          <span class="detail__free">${r.urgency} request · ${r.status === "open" ? "Open" : r.status}</span>
          <h3 class="detail__name">${r.item}</h3>
          <p class="detail__model">${r.sub}${r.preferredBrand ? " · prefers " + r.preferredBrand : ""}</p>
          <p class="detail__desc">${r.desc}</p>
          ${r.message ? `<p class="detail__rules">Message: ${r.message}</p>` : ""}
          <dl class="detail__specs">
            <div><dt>Requester</dt><dd>${r.requesterName}${mine ? " (you)" : ""} · ★ ${r.requesterRating}</dd></div>
            <div><dt>Location</dt><dd>${r.location}</dd></div>
            <div><dt>Needed</dt><dd>${new Date(r.neededAt).toLocaleString()}</dd></div>
            <div><dt>Duration</dt><dd>${r.duration}</dd></div>
            <div><dt>Expected return</dt><dd>${new Date(r.returnAt).toLocaleString()}</dd></div>
            <div><dt>${t("sb_dt_status")}</dt><dd>${r.status === "open" ? "Open" : r.status}</dd></div>
          </dl>
          ${offersHTML}
          ${mine
            ? `<div class="detail__actions">
                 <button type="button" class="btn-primary btn-borrow-lg" data-modal-edit-req="${r.id}">Edit request</button>
               </div>`
            : (r.status === "open"
                ? `<div class="detail__actions">
                     <button type="button" class="btn-primary btn-borrow-lg" id="offer-item-btn">Offer an Item</button>
                   </div>
                   <p class="detail__phase">The requester reviews offers and picks one. Owner approval rules still apply.</p>`
                : `<p class="detail__phase">This request is ${r.status} — new offers are closed.</p>`)}
        </div>
      </div>`;
    modal.hidden = false;

    body.querySelector("[data-modal-edit-req]")?.addEventListener("click", () => {
      modal.hidden = true;
      const r2 = BorrowStore.load().requests.find((x) => x.id === reqId);
      if (r2) this.openRequestForm(r2);
    });
    body.querySelector("#offer-item-btn")?.addEventListener("click", () => {
      modal.hidden = true;
      BorrowTx.openOfferForm(reqId);
    });
    body.querySelectorAll("[data-offer-accept]").forEach((b) =>
      b.addEventListener("click", () => {
        modal.hidden = true;
        BorrowTx.acceptOffer(b.dataset.offerAccept);
      }));
    body.querySelectorAll("[data-offer-decline]").forEach((b) =>
      b.addEventListener("click", () => {
        BorrowTx.declineOffer(b.dataset.offerDecline);
        this.openRequestDetails(reqId);
      }));
  },

  /* ================= confirm dialog ================= */

  bindConfirmModal() {
    const modal = document.getElementById("confirm-modal");
    if (!modal) return;
    document.getElementById("confirm-cancel")?.addEventListener("click", () => { modal.hidden = true; this._onConfirm = null; });
    document.getElementById("confirm-ok")?.addEventListener("click", () => {
      modal.hidden = true;
      const fn = this._onConfirm;
      this._onConfirm = null;
      if (fn) fn();
    });
    modal.addEventListener("click", (e) => {
      if (e.target === modal) { modal.hidden = true; this._onConfirm = null; }
    });
  },

  confirm(title, text, onOk) {
    const modal = document.getElementById("confirm-modal");
    if (!modal) return;
    document.getElementById("confirm-modal-title").textContent = title;
    document.getElementById("confirm-modal-text").textContent = text;
    this._onConfirm = onOk;
    modal.hidden = false;
    document.getElementById("confirm-ok").focus();
  },

  /* ================= Activity tabs (My Borrowing / My Lending / My Listings) ================= */

  bindActivityTabs() {
    document.querySelectorAll(".act-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".act-tab").forEach((t) => {
          const on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", String(on));
        });
        const target = tab.dataset.acttab;
        document.querySelectorAll(".act-panel").forEach((p) => {
          p.hidden = p.dataset.panel !== target;
        });
        const fsel = document.getElementById("txn-filter-select");
        if (fsel) fsel.hidden = target === "listings";
        if (target === "listings") this.renderMyListings();
        else BorrowTx.renderActivityPanels();
      });
    });
  },

  /* ================= identity switch hook ================= */

  onUserSwitched() {
    this.keyword = "";
    const si = document.getElementById("search-input");
    if (si) si.value = "";
    this.selectedSubs.clear();
    this.selectedCats.clear();
    this.locationFilter = "";
    this.availability = "all";
    this.brandFilter = "";
    this.conditionFilter = "";
    const reset = [["filter-location", ""], ["filter-availability", "all"], ["filter-brand", ""], ["filter-condition", ""], ["filter-category-new", ""], ["filter-sub-new", ""], ["filter-area-new", ""], ["filter-sort", "newest"]];
    reset.forEach(([id, v]) => { const el = document.getElementById(id); if (el) el.value = v; });
    this.renderSubPanel();
    this.closeRequestForm();
    BorrowTx.activeConvId = null;
    const chat = document.getElementById("chat-panel");
    if (chat) {
      chat.classList.remove("is-open");
      chat.innerHTML = `<div class="chat-empty">
        <p class="grid-empty__title">Select a conversation</p>
        <p class="grid-empty__text">Your messages about items and borrowing requests will appear here.</p></div>`;
    }
    // close any open item/details modal belonging to the previous user
    const itemModal = document.getElementById("item-modal");
    if (itemModal) itemModal.hidden = true;
    // close borrow-form / collection / offer modals from BorrowTx
    ["borrow-form-modal", "collection-modal", "offer-modal"].forEach((id) => {
      const m = document.getElementById(id);
      if (m) m.hidden = true;
    });
    this.refreshCatalogue();
    this.renderMyListings();
    BorrowTx.rerenderAll();
    this.renderRequests();
    this.toast(`Now viewing as ${BorrowStore.currentUser().name} (demo switch).`);
  },

  /* Sign-in gate (lazy — BorrowTx loads after this file). Delegates to
   * BorrowTx.requireSignIn when available so the gating logic lives in one
   * place; falls back to a local session check on early init. */
  requireSignIn() {
    if (typeof BorrowTx !== "undefined" && BorrowTx.requireSignIn) return BorrowTx.requireSignIn();
    const me = (typeof Account !== "undefined" && Account.current())
      || (typeof currentAccount === "function" && currentAccount())
      || null;
    if (me) return true;
    this.toast(t("toast_signin_required"));
    return false;
  },

  /* ================= toast ================= */

  toast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => el.classList.remove("is-visible"), 2600);
  },
};

document.addEventListener("DOMContentLoaded", () => BorrowModule.init());

/* Global identity switch (header account menu → Switch Demo User): the
 * borrow module has no identity of its own — re-derive everything from the
 * global session and re-render, without a page reload. */
document.addEventListener("session:changed", () => {
  if (typeof BorrowModule.onUserSwitched === "function") BorrowModule.onUserSwitched();
});
