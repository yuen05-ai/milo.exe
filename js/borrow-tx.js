/* milo.exe — Module 2: Borrowing transactions, messaging, offers, notifications
 * (Phase V2.3). Extends BorrowModule; all rendering/UI hooks live here so
 * borrow.js keeps discovery + forms and this file owns the workflow.
 *
 * Central state machine (BorrowTx.STATUS):
 *   pending → accepted → ready            (happy path, stops at Ready for Collection)
 *   pending → rejected / cancelled
 *   accepted → cancelled                  (releases the reservation)
 * Physical handover, returns, points and ratings are NOT in this phase.
 */
"use strict";

const BorrowTx = {
  STATUS: {
    PENDING: "pending",
    ACCEPTED: "accepted",
    READY: "ready",
    BORROWED: "borrowed",
    RETURN_PENDING: "return_pending",
    RETURNED: "returned",
    REJECTED: "rejected",
    CANCELLED: "cancelled",
    // Overdue is DERIVED from borrowed/return_pending + elapsed deadline; the
    // stored status stays "borrowed"/"return_pending" so an overdue item can
    // still be returned normally.
  },

  /* Safe alias to the shared i18n t() for modules whose functions take a
   * local txn parameter named t. */
  i18n(key) { return t(key); },

  /* Labels resolve through the shared i18n system at read time so badges,
     filter chips and conversation meta all follow the active language. */
  STATUS_LABEL: {
    get pending() { return t("sb_st_pending"); },
    get accepted() { return t("sb_st_accepted"); },
    get ready() { return t("sb_st_ready"); },
    get rejected() { return t("sb_st_rejected"); },
    get cancelled() { return t("sb_st_cancelled"); },
    get borrowed() { return t("sb_st_borrowed"); },
    get return_pending() { return t("sb_st_return_pending"); },
    get returned() { return t("sb_st_returned"); },
    get overdue() { return t("sb_st_overdue"); },
    get disputed() { return t("sb_st_disputed"); },
  },

  STATUS_CLASS: {
    pending: "warn",
    accepted: "info",
    ready: "ok",
    rejected: "bad",
    cancelled: "muted",
    borrowed: "gold",
    return_pending: "warn",
    returned: "ok",
    overdue: "bad",
    disputed: "bad",
  },

  VALID_TRANSITIONS: {
    pending: ["accepted", "rejected", "cancelled"],
    accepted: ["ready", "cancelled"],
    ready: ["borrowed", "cancelled"],
    borrowed: ["return_pending", "returned"],
    return_pending: ["returned"],
    returned: [], // terminal
    rejected: [], // terminal
    cancelled: [], // terminal
  },

  /* Derived overdue: an active transaction whose deadline has passed and
   * which hasn't completed the physical return. */
  isOverdue(t) {
    if (!["borrowed", "return_pending"].includes(t.status)) return false;
    return Date.now() > Date.parse(t.endAt);
  },

  effectiveStatus(t) {
    return this.isOverdue(t) ? "overdue" : t.status;
  },

  canTransition(from, to) {
    return (this.VALID_TRANSITIONS[from] || []).includes(to);
  },

  me() { return BorrowStore.currentUser(); },

  /* ================= Demo User Switcher ================= */

  buildUserSwitcher() {
    const wrap = document.getElementById("user-switcher");
    if (!wrap) return;
    const me = this.me();
    const others = BORROW_USERS.filter((u) => u.id !== me.id);
    // re-render safe: rebuild the whole widget each call (button + menu)
    wrap.innerHTML = `
      <button type="button" class="uswitch__btn" id="uswitch-btn"
        aria-haspopup="menu" aria-expanded="false" title="Demo user switcher (simulated — not real authentication)">
        <span class="uswitch__avatar">${me.name.charAt(0)}</span>
        <span class="uswitch__meta">
          <span class="uswitch__name">${me.name}</span>
          <span class="uswitch__hint">Demo user ▾</span>
        </span>
      </button>
      <div class="uswitch__menu" id="uswitch-menu" role="menu" hidden>
        <p class="uswitch__note">Demo mode: switching simulates another student's view on this device.
        Not real authentication.</p>
        ${others.map((u) => `
          <button type="button" role="menuitem" class="uswitch__item" data-uid="${u.id}">
            <span class="uswitch__avatar uswitch__avatar--sm">${u.name.charAt(0)}</span>
            <span><strong>${u.name}</strong> <span class="uswitch__meta-id">${u.displayId} · ★ ${u.rating}</span></span>
          </button>`).join("")}
      </div>`;

    const btn = document.getElementById("uswitch-btn");
    const menu = document.getElementById("uswitch-menu");
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !menu.hidden;
      menu.hidden = open;
      btn.setAttribute("aria-expanded", String(!open));
    });
    document.addEventListener("click", (e) => {
      if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) {
        menu.hidden = true;
        btn.setAttribute("aria-expanded", "false");
      }
    });
    menu.querySelectorAll("[data-uid]").forEach((b) => {
      b.addEventListener("click", () => {
        BorrowStore.switchUser(b.dataset.uid);
        BorrowModule.onUserSwitched();
        this.rerenderAll();
        this.buildUserSwitcher(); // refresh the label to the new identity
        menu.hidden = true;
        btn.setAttribute("aria-expanded", "false");
      });
    });
  },

  /* ================= Notifications ================= */

  buildNotificationBell() {
    const wrap = document.getElementById("notif-bell");
    if (!wrap) return;
    this.renderNotifBell();
    wrap.addEventListener("click", (e) => {
      if (e.target.closest("[data-notif-item]")) return;
      const panel = document.getElementById("notif-panel");
      if (!panel) return;
      panel.hidden = !panel.hidden;
      if (!panel.hidden) this.renderNotifPanel();
    });
    document.addEventListener("click", (e) => {
      const panel = document.getElementById("notif-panel");
      const wrapEl = document.getElementById("notif-bell");
      if (panel && !panel.hidden && !panel.contains(e.target) && !wrapEl.contains(e.target)) {
        panel.hidden = true;
      }
    });
  },

  renderNotifBell() {
    const wrap = document.getElementById("notif-bell");
    if (!wrap) return;
    const n = BorrowStore.unreadNotifications(this.me().id);
    wrap.innerHTML = `
      <button type="button" class="notif-bell__btn" aria-label="Notifications${n ? `, ${n} unread` : ""}">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>
        ${n ? `<span class="notif-bell__count">${n}</span>` : ""}
      </button>`;
  },

  renderNotifPanel() {
    const panel = document.getElementById("notif-panel");
    if (!panel) return;
    const list = BorrowStore.notificationsFor(this.me().id);
    const unread = list.filter((n) => !n.read).length;
    panel.innerHTML = `
      <div class="notif-panel__head">
        <strong>Notifications</strong>
        ${unread ? `<button type="button" class="btn-filter btn-filter--clear notif-markall" id="notif-markall">Mark all read (${unread})</button>` : ""}
      </div>
      <div class="notif-panel__list">
        ${list.length ? list.map((n) => `
          <button type="button" class="notif-item ${n.read ? "" : "is-unread"}" data-notif-item="${n.id}" data-notif-ref="${n.ref || ""}">
            <span class="notif-item__dot" aria-hidden="true"></span>
            <span>
              <span class="notif-item__text">${this.escapeHTML(n.text)}</span>
              <span class="notif-item__date">${new Date(n.date).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
            </span>
          </button>`).join("")
        : `<p class="notif-empty">No notifications yet.</p>`}
      </div>
      <p class="notif-panel__foot">Simulated in-app notifications — not push/email/SMS.</p>`;

    panel.querySelector("#notif-markall")?.addEventListener("click", () => {
      BorrowStore.markAllNotificationsRead(this.me().id);
      this.renderNotifBell();
      this.renderNotifPanel();
    });
    panel.querySelectorAll("[data-notif-item]").forEach((b) => {
      b.addEventListener("click", () => {
        BorrowStore.markNotificationRead(b.dataset.notifItem);
        this.renderNotifBell();
        panel.hidden = true;
        const ref = b.dataset.notifRef;
        if (ref) this.openRef(ref);
      });
    });
  },

  /* open a ref string like "txn:xxx" / "conv:xxx" / "offer:xxx" */
  openRef(ref) {
    const [kind, id] = ref.split(":");
    if (kind === "txn") {
      BorrowModule.hideViews();
      this.showMyBorrowing();
      this.openCollectionModal(id);
    } else if (kind === "conv") {
      BorrowModule.hideViews();
      this.showMessages();
      this.openConversation(id);
    } else if (kind === "offer") {
      BorrowModule.hideViews();
      this.showRequestsView();
    } else if (kind === "req") {
      BorrowModule.hideViews();
      this.showRequestsView();
    }
  },

  /* ================= Borrowing request form ================= */

  openBorrowForm(itemId, preset) {
    const item = BorrowStore.findItem(itemId);
    if (!item) { BorrowModule.toast(t("toast_gone")); return; }
    const me = this.me();
    const owner = BorrowStore.ownerOfItem(item);

    if (owner.id === me.id) {
      BorrowModule.toast(t("tx_own_item"));
      return;
    }
    if (!BorrowModule.isAvailable(item)) {
      BorrowModule.toast(t("tx_item_unavail"));
      return;
    }

    const modal = document.getElementById("borrow-form-modal");
    const body = document.getElementById("borrow-form-body");
    const p = preset || {};

    // stock: listed qty minus active overlapping reservations (item qty vs 1 for mocks)
    const baseQty = item.own ? (item.qty || 1) : 1;

    body.innerHTML = `
      <div class="borrow-form">
        <div class="borrow-form__item">
          <img src="${BorrowModule.itemImage(item)}" alt="">
          <div>
            <strong>${item.name}</strong>
            <p>${[item.brand, item.model].filter(Boolean).join(" · ") || item.sub}</p>
            <p class="borrow-form__owner">${t("bf_owner")}${owner.name} · ★ ${owner.rating}</p>
            <p class="borrow-form__free">${t("bf_free_note_a")}${item.maxDays}${t("sb_dt_owner_set")}</p>
          </div>
        </div>
        <div class="lend-grid">
          <div class="qb-field">
            <label for="bform-qty">${t("bf_qty")}</label>
            <input type="number" id="bform-qty" min="1" max="${baseQty}" step="1" value="1">
            ${baseQty > 1 ? `<p class="lend-field-msg">${baseQty} ${t("bf_qty_avail")}</p>` : ""}
          </div>
          <div class="qb-field">
            <label for="bform-date">${t("bf_date")}</label>
            <input type="date" id="bform-date" value="${p.date || BorrowTx.todayISO()}">
          </div>
          <div class="qb-field">
            <label for="bform-time">${t("bf_time")}</label>
            <input type="time" id="bform-time" value="${p.time || "10:00"}">
          </div>
          <div class="qb-field">
            <label for="bform-duration">${t("bf_dur")}</label>
            <div class="lend-duration">
              <input type="number" id="bform-duration" min="1" step="1" value="1">
              <select id="bform-unit" aria-label="Duration unit">
                <option value="hours">${t("sb_unit_hours")}</option>
                <option value="days" selected>${t("sb_unit_days")}</option>
              </select>
            </div>
            <p class="lend-field-msg" id="bform-maxhint">${t("bf_max_a")}${item.maxDays}${t("bf_max_b")}</p>
          </div>
          <div class="qb-field">
            <label for="bform-return">${t("bf_return")}</label>
            <input type="text" id="bform-return" readonly placeholder="—">
          </div>
          <div class="qb-field">
            <label for="bform-location">${t("sb_lbl_lloc")}</label>
            <select id="bform-location">
              ${borrowLocationList().map((l) => `<option value="${l}" ${l === (p.location || item.location) ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
          <div class="qb-field">
            <label for="bform-urgency">${t("sb_lbl_urgency")}</label>
            <select id="bform-urgency">
              <option value="Normal" ${p.urgency === "Normal" ? "selected" : ""}>${t("sb_urg_normal")}</option>
              <option value="Urgent" ${p.urgency === "Urgent" ? "selected" : ""}>${t("sb_urg_urgent")}</option>
              <option value="Emergency" ${p.urgency === "Emergency" ? "selected" : ""}>${t("sb_urg_emergency")}</option>
            </select>
          </div>
          <div class="qb-field lend-span2">
            <label for="bform-message">${t("bf_msg_owner")}</label>
            <textarea id="bform-message" rows="2" maxlength="300" placeholder="${t("bf_msg_ph")}"></textarea>
          </div>
        </div>
        <p class="lend-field-error" id="bform-error" role="alert" hidden></p>
        <div class="lend-actions">
          <button type="button" class="btn-filter btn-filter--clear" id="bform-cancel">${t("sb_req_cancel")}</button>
          <button type="button" class="btn-hero btn-hero--primary" id="bform-send">${t("bf_send")}</button>
        </div>
      </div>`;

    modal.hidden = false;

    const dateEl = document.getElementById("bform-date");
    const timeEl = document.getElementById("bform-time");
    const durEl = document.getElementById("bform-duration");
    const unitEl = document.getElementById("bform-unit");
    const retEl = document.getElementById("bform-return");
    const errEl = document.getElementById("bform-error");

    const parseMaxDays = () => {
      const m = String(item.maxDays).match(/^(\d+)\s*(hours?|days?)$/i);
      if (!m) return { n: 3, unit: "days" };
      return { n: Number(m[1]), unit: /hour/i.test(m[2]) ? "hours" : "days" };
    };
    const max = parseMaxDays();
    document.getElementById("bform-maxhint").textContent = `${BorrowTx.i18n("bf_max_a")}${max.n} ${max.unit}${BorrowTx.i18n("bf_max_b")}`;

    const updateReturn = () => {
      const d = dateEl.value, t = timeEl.value;
      const n = Number(durEl.value) || 0;
      if (!d || !t || n < 1) { retEl.value = ""; return; }
      const start = new Date(`${d}T${t}`);
      const ms = unitEl.value === "hours" ? n * 3600e3 : n * 86400e3;
      retEl.value = isNaN(start.getTime()) ? "" : new Date(start.getTime() + ms).toLocaleString();
    };
    [dateEl, timeEl, durEl, unitEl].forEach((el) => el.addEventListener("change", updateReturn));
    updateReturn();

    body.querySelector("#bform-cancel").addEventListener("click", () => { modal.hidden = true; });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
    body.querySelector("#bform-send").addEventListener("click", () => {
      this.submitBorrowForm(item, baseQty);
    });
    document.getElementById("bform-duration")?.focus();
  },

  todayISO() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  },

  submitBorrowForm(item, baseQty) {
    const errEl = document.getElementById("bform-error");
    errEl.hidden = true;
    const fail = (msg) => { errEl.textContent = msg; errEl.hidden = false; return false; };

    const me = this.me();
    const owner = BorrowStore.ownerOfItem(item);
    if (owner.id === me.id) return fail(t("tx_own_item"));

    const qty = Number(document.getElementById("bform-qty").value);
    const date = document.getElementById("bform-date").value;
    const time = document.getElementById("bform-time").value;
    const dur = Number(document.getElementById("bform-duration").value);
    const unit = document.getElementById("bform-unit").value;
    const location = document.getElementById("bform-location").value;
    const urgency = document.getElementById("bform-urgency").value;
    const message = document.getElementById("bform-message").value.trim();

    if (!Number.isInteger(qty) || qty < 1 || qty > baseQty) return fail(`Quantity must be between 1 and ${baseQty}.`);
    if (!date || !time) return fail("Please choose a collection date and time.");
    const start = new Date(`${date}T${time}`);
    if (isNaN(start.getTime())) return fail("Invalid collection date/time.");
    if (start.getTime() < Date.now() - 60e3) return fail("Collection time cannot be in the past.");
    if (!Number.isInteger(dur) || dur < 1) return fail("Duration must be at least 1.");

    const maxM = String(item.maxDays).match(/^(\d+)\s*(hours?|days?)$/i);
    if (maxM) {
      const maxN = Number(maxM[1]);
      const maxHours = /hour/i.test(maxM[2]) ? maxN : maxN * 24;
      const reqHours = unit === "hours" ? dur : dur * 24;
      if (reqHours > maxHours) return fail(`Duration exceeds the owner's maximum of ${maxN} ${maxM[2]}.`);
    }

    const ms = unit === "hours" ? dur * 3600e3 : dur * 86400e3;
    const end = new Date(start.getTime() + ms);

    if (item.own && item.availableFrom) {
      const af = new Date(item.availableFrom);
      if (start < af) return fail(`This listing is only available from ${af.toLocaleString()}.`);
    }

    // duplicate active request guard
    if (BorrowStore.hasActiveDuplicate(item.id, me.id, start.toISOString(), end.toISOString())) {
      return fail("You already have an active request for this item in an overlapping period.");
    }

    // stock check vs overlapping reservations
    const reserved = BorrowStore.reservedQtyInWindow(item.id, start.toISOString(), end.toISOString());
    if (reserved + qty > baseQty) {
      return fail(`Only ${baseQty - reserved} of ${baseQty} available in that period (accepted reservations exist). Try different dates.`);
    }

    const modal = document.getElementById("borrow-form-modal");
    const conv = BorrowStore.getOrCreateConversation(item.id, me.id, owner.id, null, null);

    const txn = BorrowStore.addTxn({
      id: BorrowStore.newId("txn"),
      itemId: item.id,
      borrowerId: me.id,
      ownerId: owner.id,
      qty,
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      collectionLocation: location,
      urgency,
      message,
      status: this.STATUS.PENDING,
      // collection confirmation state
      ownerConfirmedCollection: false,
      borrowerConfirmedCollection: false,
      confirmedDetailsVersion: 0,
      date: new Date().toISOString(),
    });

    // link conversation to txn + system message
    BorrowStore.updateConversationMeta(conv.id, { txnId: txn.id });
    BorrowStore.addMessage(conv.id, null, `Borrowing request submitted: ${qty}× ${item.name}, collection ${start.toLocaleString()} at ${location}, return ${end.toLocaleString()}. Status: Pending.`);
    BorrowStore.notify(owner.id, "request", `${me.name} requested to borrow ${item.name}.`, "txn:" + txn.id);
    if (conv.participants.includes(me.id)) BorrowStore.notify(me.id, "request", `Request sent to ${owner.name} for ${item.name}.`, "txn:" + txn.id);

    modal.hidden = true;
    BorrowModule.toast(`${t("tx_req_sent_a")}${owner.name}${t("tx_req_sent_b")}`);
    this.rerenderAll();
    return true;
  },

  /* ================= Owner accept / reject ================= */

  acceptTxn(txnId) {
    const txn = BorrowStore.findTxn(txnId);
    if (!txn || !this.canTransition(txn.status, this.STATUS.ACCEPTED)) return false;
    const me = this.me();
    if (txn.ownerId !== me.id) { BorrowModule.toast(t("tx_only_owner_accept")); return false; }

    const item = BorrowStore.findItem(txn.itemId);
    if (!item) { BorrowModule.toast(t("tx_item_gone")); return false; }
    const baseQty = item.own ? (item.qty || 1) : 1;

    // revalidate inventory vs other active reservations in the window
    const reserved = BorrowStore.reservedQtyInWindow(txn.itemId, txn.startAt, txn.endAt, txn.id);
    if (reserved + txn.qty > baseQty) {
      BorrowModule.toast(`Cannot accept: only ${baseQty - reserved} of ${baseQty} available for that period (conflicting reservation). Reject it or agree on new dates via Messages.`);
      return false;
    }

    BorrowStore.updateTxn(txn.id, {
      status: this.STATUS.ACCEPTED,
      maxDaysSnapshot: item.maxDays,                    // owner's original limit
      itemSnapshot: { name: item.name, brand: item.brand, model: item.model, emoji: item.emoji, category: item.category },
    });
    BorrowStore.addTxnEvent(txn.id, "accepted-" + Date.now(), `Request accepted by owner (inventory revalidated).`);
    BorrowStore.addReservation({
      id: BorrowStore.newId("res"),
      txnId: txn.id,
      itemId: txn.itemId,
      qty: txn.qty,
      startAt: txn.startAt,
      endAt: txn.endAt,
      status: "active",
    });
    const conv = BorrowStore.getOrCreateConversation(txn.itemId, txn.borrowerId, txn.ownerId, txn.id, null);
    BorrowStore.addMessage(conv.id, null, "Request accepted. Please confirm your collection arrangements below.");
    BorrowStore.notify(txn.borrowerId, "accept", `Your request for ${item.name} was accepted. Confirm collection details.`, "txn:" + txn.id);
    BorrowModule.toast(t("tx_accepted_res"));
    this.rerenderAll();
    return true;
  },

  rejectTxn(txnId) {
    const txn = BorrowStore.findTxn(txnId);
    if (!txn || !this.canTransition(txn.status, this.STATUS.REJECTED)) return false;
    if (txn.ownerId !== this.me().id) { BorrowModule.toast(t("tx_only_owner_reject")); return false; }
    BorrowStore.updateTxn(txn.id, { status: this.STATUS.REJECTED });
    const conv = BorrowStore.getOrCreateConversation(txn.itemId, txn.borrowerId, txn.ownerId, txn.id, null);
    BorrowStore.addMessage(conv.id, null, "Request rejected by the owner.");
    BorrowStore.notify(txn.borrowerId, "reject", `Your request for ${BorrowStore.findItem(txn.itemId)?.name || "an item"} was rejected.`, "txn:" + txn.id);
    BorrowModule.toast("Request rejected.");
    this.rerenderAll();
    return true;
  },

  cancelTxn(txnId) {
    const txn = BorrowStore.findTxn(txnId);
    if (!txn || !this.canTransition(txn.status, this.STATUS.CANCELLED)) return false;
    if (![txn.borrowerId, txn.ownerId].includes(this.me().id)) { BorrowModule.toast(t("tx_only_participant")); return false; }
    BorrowStore.updateTxn(txn.id, { status: this.STATUS.CANCELLED });
    BorrowStore.releaseReservation(txn.id); // no-op for pending
    const conv = BorrowStore.getOrCreateConversation(txn.itemId, txn.borrowerId, txn.ownerId, txn.id, null);
    BorrowStore.addMessage(conv.id, null, "Request cancelled. Any reservation for this period was released.");
    const other = txn.borrowerId === this.me().id ? txn.ownerId : txn.borrowerId;
    BorrowStore.notify(other, "cancel", `The borrowing request for ${BorrowStore.findItem(txn.itemId)?.name || "an item"} was cancelled.`, "txn:" + txn.id);
    BorrowModule.toast("Request cancelled.");
    this.rerenderAll();
    return true;
  },

  /* ================= Collection confirmation ================= */

  confirmCollection(txnId) {
    const txn = BorrowStore.findTxn(txnId);
    if (!txn || txn.status !== this.STATUS.ACCEPTED) return false;
    const me = this.me();
    if (![txn.borrowerId, txn.ownerId].includes(me.id)) return false;

    const patch = {};
    if (me.id === txn.ownerId) patch.ownerConfirmedCollection = true;
    else patch.borrowerConfirmedCollection = true;

    BorrowStore.updateTxn(txn.id, patch);
    const conv = BorrowStore.getOrCreateConversation(txn.itemId, txn.borrowerId, txn.ownerId, txn.id, null);
    const who = me.id === txn.ownerId ? "Owner" : "Borrower";
    BorrowStore.addMessage(conv.id, null, `${who} confirmed the collection arrangements.`);

    if (BorrowStore.findTxn(txn.id).ownerConfirmedCollection && BorrowStore.findTxn(txn.id).borrowerConfirmedCollection) {
      BorrowStore.updateTxn(txn.id, { status: this.STATUS.READY });
      BorrowStore.addMessage(conv.id, null, "Both parties confirmed — this item is Ready for Collection. Handover confirmation comes in the next phase.");
      BorrowStore.notify(txn.borrowerId, "ready", `Ready for Collection: ${BorrowStore.findItem(txn.itemId)?.name || ""} at ${txn.collectionLocation}.`, "txn:" + txn.id);
      BorrowStore.notify(txn.ownerId, "ready", `Ready for Collection: ${BorrowStore.findItem(txn.itemId)?.name || ""} — hand it to ${BorrowStore.userById(txn.borrowerId)?.name || "the borrower"}.`, "txn:" + txn.id);
      BorrowModule.toast(t("tx_both_ready"));
    } else {
      BorrowStore.notify(me.id === txn.ownerId ? txn.borrowerId : txn.ownerId, "collect",
        `${me.name} confirmed collection. Your confirmation is needed.`, "txn:" + txn.id);
      BorrowModule.toast(t("tx_confirm_saved"));
    }
    this.rerenderAll();
    return true;
  },

  suggestCollectionChange(txnId, newLocation, newDate, newTime) {
    const txn = BorrowStore.findTxn(txnId);
    if (!txn || ![this.STATUS.ACCEPTED].includes(txn.status)) return false;
    if (![txn.borrowerId, txn.ownerId].includes(this.me().id)) return false;
    if (!newDate || !newTime) { BorrowModule.toast(t("tx_choose_new_dt")); return false; }
    const start = new Date(`${newDate}T${newTime}`);
    if (isNaN(start.getTime()) || start.getTime() < Date.now() - 60e3) {
      BorrowModule.toast("The proposed collection time cannot be in the past.");
      return false;
    }
    const item = BorrowStore.findItem(txn.itemId);
    const durMs = Date.parse(txn.endAt) - Date.parse(txn.startAt);
    const end = new Date(start.getTime() + durMs);

    // validate against active reservations (excluding own) — keep old reservation
    // until the replacement window is valid
    const reserved = BorrowStore.reservedQtyInWindow(txn.itemId, start.toISOString(), end.toISOString(), txn.id);
    const baseQty = item && item.own ? (item.qty || 1) : 1;
    if (reserved + txn.qty > baseQty) {
      BorrowModule.toast(`Proposed period conflicts with another reservation (${reserved} already held). Choose different dates.`);
      return false;
    }

    BorrowStore.updateTxn(txn.id, {
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      collectionLocation: newLocation || txn.collectionLocation,
      ownerConfirmedCollection: false,
      borrowerConfirmedCollection: false,
      confirmedDetailsVersion: (txn.confirmedDetailsVersion || 0) + 1,
    });
    // keep the reservation window in sync (still one active reservation)
    const data = BorrowStore.load();
    const res = data.reservations.find((r) => r.txnId === txn.id && r.status === "active");
    if (res) { res.startAt = start.toISOString(); res.endAt = end.toISOString(); BorrowStore.save(); }

    const conv = BorrowStore.getOrCreateConversation(txn.itemId, txn.borrowerId, txn.ownerId, txn.id, null);
    BorrowStore.addMessage(conv.id, null, `Collection details updated: ${start.toLocaleString()} at ${newLocation || txn.collectionLocation}. Both parties must confirm again.`);
    const other = txn.borrowerId === this.me().id ? txn.ownerId : txn.borrowerId;
    BorrowStore.notify(other, "collect", `Collection details changed for ${item?.name || "your item"}. Re-confirm the new arrangement.`, "txn:" + txn.id);
    BorrowModule.toast(t("tx_details_reset"));
    this.rerenderAll();
    return true;
  },

  /* ================= Collection modal ================= */

  openCollectionModal(txnId) {
    const txn = BorrowStore.findTxn(txnId);
    if (!txn) return;
    const item = BorrowStore.findItem(txn.itemId);
    const me = this.me();
    const borrower = BorrowStore.userById(txn.borrowerId) || { name: "—" };
    const owner = BorrowStore.userById(txn.ownerId) || { name: "—" };
    const modal = document.getElementById("collection-modal");
    const body = document.getElementById("collection-modal-body");
    const isParticipant = [txn.borrowerId, txn.ownerId].includes(me.id);

    const confRow = (label, val) => `
      <div class="confirm-row ${val ? "is-confirmed" : ""}">
        <span>${label}</span>
        <strong>${val ? "Confirmed" : "Awaiting Confirmation"}</strong>
      </div>`;

    body.innerHTML = `
      <div class="detail">
        ${item ? `<img class="detail__img" src="${BorrowModule.itemImage(item)}" alt="${item.name}">` : ""}
        <div class="detail__info">
          <span class="detail__free">${t("sb_dt_status")}: ${this.STATUS_LABEL[txn.status]}</span>
          <h3 class="detail__name">${item ? item.name : "(deleted listing)"}</h3>
          <p class="detail__model">${item ? [item.brand, item.model].filter(Boolean).join(" · ") : ""}</p>
          <dl class="detail__specs">
            <div><dt>Borrower</dt><dd>${borrower.name} ★ ${borrower.rating ?? ""}</dd></div>
            <div><dt>Owner</dt><dd>${owner.name} ★ ${owner.rating ?? ""}</dd></div>
            <div><dt>Collection location</dt><dd>${txn.collectionLocation}</dd></div>
            <div><dt>Collection</dt><dd>${new Date(txn.startAt).toLocaleString()}</dd></div>
            <div><dt>Return</dt><dd>${new Date(txn.endAt).toLocaleString()}</dd></div>
            <div><dt>Quantity</dt><dd>${txn.qty}</dd></div>
            <div><dt>Duration</dt><dd>${Math.round((Date.parse(txn.endAt) - Date.parse(txn.startAt)) / 3600e3)} hours</dd></div>
          </dl>
          <div class="confirm-box">
            ${confRow("Owner", txn.ownerConfirmedCollection)}
            ${confRow("Borrower", txn.borrowerConfirmedCollection)}
          </div>
          ${txn.status === this.STATUS.ACCEPTED && isParticipant ? `
            <details class="suggest-box">
              <summary>Suggest changes to collection details</summary>
              <div class="lend-grid" style="margin-top:10px;">
                <div class="qb-field">
                  <label for="sug-location">New location</label>
                  <select id="sug-location">
                    ${borrowLocationList().map((l) => `<option value="${l}" ${l === txn.collectionLocation ? "selected" : ""}>${l}</option>`).join("")}
                  </select>
                </div>
                <div class="qb-field">
                  <label for="sug-date">New date</label>
                  <input type="date" id="sug-date" value="${this.todayISO()}">
                </div>
                <div class="qb-field">
                  <label for="sug-time">New time</label>
                  <input type="time" id="sug-time" value="10:00">
                </div>
                <div class="qb-field">
                  <button type="button" class="btn-filter btn-filter--done" id="sug-apply">Propose change</button>
                </div>
              </div>
            </details>` : ""}
          <div class="detail__actions">
            ${txn.status === this.STATUS.ACCEPTED && isParticipant
              ? (me.id === txn.ownerId
                  ? (txn.ownerConfirmedCollection ? `<span class="detail__phase">You've confirmed. Waiting for the borrower.</span>` : `<button type="button" class="btn-primary btn-borrow-lg" data-act="confirm">${t("sb_act_confirm_collect")}</button>`)
                  : (txn.borrowerConfirmedCollection ? `<span class="detail__phase">You've confirmed. Waiting for the owner.</span>` : `<button type="button" class="btn-primary btn-borrow-lg" data-act="confirm">${t("sb_act_confirm_collect")}</button>`))
              : txn.status === this.STATUS.READY ? `<span class="detail__phase">✅ Ready for Collection. Handover confirmation arrives in the next phase — the item has not been handed over yet.</span>`
              : txn.status === this.STATUS.PENDING && isParticipant
                ? (me.id === txn.ownerId
                    ? `<button type="button" class="btn-primary btn-borrow-lg" data-act="accept">${t("sb_act_accept")}</button>
                       <button type="button" class="btn-filter btn-filter--clear" data-act="reject">${t("sb_act_reject")}</button>`
                    : `<span class="detail__phase">Waiting for the owner's approval.</span>
                       <button type="button" class="btn-filter btn-filter--clear" data-act="cancel">${t("sb_act_cancel_req")}</button>`)
                : ""}
            ${["pending", "accepted"].includes(txn.status) && isParticipant ? `<button type="button" class="btn-filter btn-filter--clear" data-act="chat">${t("sb_act_open_chat")}</button>` : ""}
            ${txn.status === this.STATUS.PENDING && me.id === txn.ownerId ? `<button type="button" class="btn-filter btn-filter--clear" data-act="reject2">${t("sb_act_reject")}</button>` : ""}
          </div>
          <p class="detail__phase">Borrowing is free. Ready for Collection does not mean the item has been handed over.</p>
        </div>
      </div>`;

    modal.hidden = false;

    body.querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.act;
        if (act === "accept") { this.acceptTxn(txn.id); this.openCollectionModal(txn.id); }
        else if (act === "reject" || act === "reject2") { this.rejectTxn(txn.id); modal.hidden = true; }
        else if (act === "cancel") { this.cancelTxn(txn.id); modal.hidden = true; }
        else if (act === "confirm") { this.confirmCollection(txn.id); this.openCollectionModal(txn.id); }
        else if (act === "chat") {
          modal.hidden = true;
          BorrowModule.hideViews();
          this.showMessages();
          const conv = BorrowStore.getOrCreateConversation(txn.itemId, txn.borrowerId, txn.ownerId, txn.id, null);
          this.openConversation(conv.id);
        }
      });
    });
    body.querySelector("#sug-apply")?.addEventListener("click", () => {
      const loc = document.getElementById("sug-location").value;
      const d = document.getElementById("sug-date").value;
      const tm = document.getElementById("sug-time").value;
      this.suggestCollectionChange(txn.id, loc, d, tm);
      modal.hidden = true;
    });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  },

  /* ================= My Borrowing / My Lending ================= */

  activeTxnFilter: "all",

  txnCardHTML(t, role) {
    const item = BorrowStore.findItem(t.itemId);
    const otherId = role === "borrower" ? t.ownerId : t.borrowerId;
    const other = BorrowStore.userById(otherId) || { name: "—", rating: "—" };
    const me = this.me();
    const cls = this.STATUS_CLASS[t.status] || "muted";
    return `
      <article class="txn-card" data-txn="${t.id}">
        ${item ? `<img class="txn-card__photo" src="${BorrowModule.itemImage(item)}" alt="${item.name}">` : ""}
        <div class="txn-card__body">
          <div class="txn-card__head">
            <h3>${item ? item.name : "(deleted listing)"}</h3>
            <span class="txn-status txn-status--${cls}">${this.STATUS_LABEL[t.status]}</span>
          </div>
          <p class="txn-card__meta">${item ? [item.brand, item.model].filter(Boolean).join(" · ") : ""} · ${t.qty}×</p>
          <p class="txn-card__meta">${role === "borrower" ? "Owner" : "Borrower"}: ${other.name} · ★ ${other.rating}</p>
          <p class="txn-card__meta">📍 ${t.collectionLocation} · 🕒 ${new Date(t.startAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
             → return ${new Date(t.endAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
          <p class="txn-card__meta">${t.urgency}</p>
          <div class="txn-card__actions">
            <button type="button" class="btn-filter btn-filter--clear" data-txn-details="${t.id}">${BorrowTx.i18n("sb_act_details")}</button>
            <button type="button" class="btn-filter btn-filter--clear" data-txn-chat="${t.id}">Message</button>
            ${t.status === this.STATUS.PENDING && role === "owner" ? `
              <button type="button" class="btn-filter btn-filter--done" data-txn-accept="${t.id}">${BorrowTx.i18n("sb_accept")}</button>
              <button type="button" class="btn-filter btn-filter--clear" data-txn-reject="${t.id}">${BorrowTx.i18n("sb_reject")}</button>` : ""}
            ${["pending", "accepted"].includes(t.status) ? `<button type="button" class="btn-filter btn-filter--clear" data-txn-cancel="${t.id}">Cancel</button>` : ""}
            ${t.status === this.STATUS.ACCEPTED && !(role === "owner" ? t.ownerConfirmedCollection : t.borrowerConfirmedCollection)
              ? `<button type="button" class="btn-filter btn-filter--done" data-txn-confirm="${t.id}">${BorrowTx.i18n("sb_confirm_collect_short")}</button>`
              : t.status === this.STATUS.ACCEPTED
                ? `<span class="txn-ready-note">Arrangement confirmed${role === "owner" ? " — waiting for the borrower" : " — waiting for the owner"}</span>` : ""}
            ${t.status === this.STATUS.READY ? `<span class="txn-ready-note">✅ Ready for Collection — not handed over yet</span>` : ""}
          </div>
        </div>
      </article>`;
  },

  wireTxnActions(scope) {
    scope.querySelectorAll("[data-txn-details]").forEach((b) => b.addEventListener("click", () => this.openCollectionModal(b.dataset.txnDetails)));
    scope.querySelectorAll("[data-txn-accept]").forEach((b) => b.addEventListener("click", () => this.acceptTxn(b.dataset.txnAccept)));
    scope.querySelectorAll("[data-txn-reject]").forEach((b) => b.addEventListener("click", () => this.rejectTxn(b.dataset.txnReject)));
    scope.querySelectorAll("[data-txn-cancel]").forEach((b) => b.addEventListener("click", () => this.cancelTxn(b.dataset.txnCancel)));
    scope.querySelectorAll("[data-txn-confirm]").forEach((b) => b.addEventListener("click", () => this.confirmCollection(b.dataset.txnConfirm)));
    scope.querySelectorAll("[data-txn-chat]").forEach((b) => b.addEventListener("click", () => {
      const txn = BorrowStore.findTxn(b.dataset.txnChat);
      if (!txn) return;
      BorrowModule.hideViews();
      this.showMessages();
      const conv = BorrowStore.getOrCreateConversation(txn.itemId, txn.borrowerId, txn.ownerId, txn.id, null);
      this.openConversation(conv.id);
    }));
  },

  txnFilterBarHTML() {
    const filters = ["all", "pending", "accepted", "ready", "rejected", "cancelled"];
    return filters.map((f) =>
      `<button type="button" class="store-filter ${this.activeTxnFilter === f ? "is-active" : ""}" data-txn-filter="${f}">
        ${f === "all" ? t("sb_all_status") : this.STATUS_LABEL[f]}</button>`).join("");
  },

  showMyBorrowing() {
    location.hash = "#/listings";
    BorrowModule.showWorkspaceChrome();
    this.showTab("listings");
    document.getElementById("activity-tab-borrowing")?.click();
  },

  showMyLending() {
    location.hash = "#/listings";
    BorrowModule.showWorkspaceChrome();
    this.showTab("listings");
    document.getElementById("activity-tab-lending")?.click();
  },

  showMessages() {
    // V2.7: Messages is a deep-link route (inbox), removed from the tab bar;
    // the shared floating chat launcher will open this route in a later phase.
    BorrowModule.hideViews();
    BorrowModule.showWorkspaceChrome();
    const el = document.getElementById("view-messages");
    if (el) el.hidden = false;
    this.renderConversationList();
    if (location.hash !== "#/inbox") history.replaceState(null, "", "#/inbox");
  },

  showRequestsView() {
    // V2.7.8: Community Requests and Post a Request merged into one tab
    location.hash = "#/post";
    BorrowModule.showWorkspaceChrome();
    BorrowModule.showTab("post");
  },

  /* ================= Messages ================= */

  activeConvId: null,

  renderConversationList() {
    const list = document.getElementById("conv-list");
    if (!list) return;
    const me = this.me();
    const data = BorrowStore.load();
    const convs = data.conversations
      .filter((c) => c.participants.includes(me.id))
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

    list.innerHTML = convs.length ? convs.map((c) => {
      const other = BorrowStore.userById(c.participants.find((p) => p !== me.id)) || { name: "—", rating: "—" };
      const item = BorrowStore.findItem(c.itemId);
      const msgs = BorrowStore.messagesFor(c.id);
      const last = msgs[msgs.length - 1];
      const unread = msgs.filter((m) => m.senderId !== me.id && !m.readBy.includes(me.id)).length;
      const txn = c.txnId ? BorrowStore.findTxn(c.txnId) : null;
      return `
        <button type="button" class="conv-item ${this.activeConvId === c.id ? "is-active" : ""}" data-conv="${c.id}">
          ${item ? `<img class="conv-item__thumb" src="${BorrowModule.itemImage(item)}" alt="">` : ""}
          <span class="conv-item__main">
            <span class="conv-item__top"><strong>${this.escapeHTML(other.name)}</strong><span class="conv-item__time">${last ? new Date(last.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span></span>
            <span class="conv-item__preview">${last ? (last.senderId ? this.escapeHTML(last.text).slice(0, 44) : "⚙ " + this.escapeHTML(last.text).slice(0, 44)) : "No messages yet"}</span>
            <span class="conv-item__meta">${item ? this.escapeHTML(item.name) : ""}${txn ? ` · ${this.STATUS_LABEL[txn.status]}` : ""}</span>
          </span>
          ${unread ? `<span class="conv-item__unread">${unread}</span>` : ""}
        </button>`;
    }).join("") : `<div class="conv-empty"><p class="grid-empty__title">No conversations yet.</p>
      <p class="grid-empty__text">Message an owner from an item, or send a borrowing request to start a chat.</p></div>`;

    list.querySelectorAll("[data-conv]").forEach((b) => {
      b.addEventListener("click", () => this.openConversation(b.dataset.conv));
    });
  },

  openConversation(convId) {
    const conv = BorrowStore.load().conversations.find((c) => c.id === convId);
    if (!conv) return;
    this.activeConvId = convId;
    BorrowStore.markConversationRead(convId, this.me().id);
    this.renderConversationList();
    this.renderChatPanel(conv);
    this.renderNotifBell();

    const chat = document.getElementById("chat-panel");
    if (chat) chat.classList.add("is-open");
  },

  renderChatPanel(conv) {
    const panel = document.getElementById("chat-panel");
    if (!panel) return;
    const me = this.me();
    const other = BorrowStore.userById(conv.participants.find((p) => p !== me.id)) || { name: "—", rating: "—", displayId: "" };
    const item = BorrowStore.findItem(conv.itemId);
    const txn = conv.txnId ? BorrowStore.findTxn(conv.txnId) : null;
    const msgs = BorrowStore.messagesFor(conv.id);
    const owner = item ? BorrowStore.ownerOfItem(item) : null;

    panel.innerHTML = `
      <div class="chat-head">
        <button type="button" class="chat-back" id="chat-back" aria-label="Back to conversations">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg>
        </button>
        <div class="chat-head__info">
          <strong>${this.escapeHTML(other.name)}</strong>
          <span>★ ${other.rating ?? "—"} · ${this.escapeHTML(other.displayId || "")}</span>
        </div>
        ${txn ? `<span class="txn-status txn-status--${this.STATUS_CLASS[txn.status]}">${this.STATUS_LABEL[txn.status]}</span>` : ""}
      </div>
      ${item ? `<div class="chat-item">
        <img src="${BorrowModule.itemImage(item)}" alt="">
        <div>
          <strong>${this.escapeHTML(item.name)}</strong>
          <p>${owner ? `Owner ${this.escapeHTML(owner.name)} · ${this.escapeHTML(item.location)}` : ""}</p>
        </div>
      </div>` : ""}
      <div class="chat-msgs" id="chat-msgs" aria-live="polite">
        ${msgs.map((m) => m.senderId
          ? `<div class="chat-msg ${m.senderId === me.id ? "chat-msg--me" : "chat-msg--them"}">
               <span class="chat-msg__bubble">${this.escapeHTML(m.text)}</span>
               <span class="chat-msg__time">${new Date(m.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
             </div>`
          : `<div class="chat-sysmsg">⚙ ${this.escapeHTML(m.text)}</div>`).join("")}
      </div>
      <div class="chat-actions" id="chat-actions"></div>
      <form class="chat-input" id="chat-form">
        <input type="text" id="chat-text" placeholder="Type a message…" maxlength="500" aria-label="Message text">
        <button type="submit" class="btn-hero btn-hero--primary chat-send" aria-label="Send message">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
        </button>
      </form>`;

    // transaction actions inside chat (same central logic as My Activity)
    const actions = panel.querySelector("#chat-actions");
    if (txn && [t_participant(txn, me)].every(Boolean)) {
      const role = txn.borrowerId === me.id ? "borrower" : "owner";
      const buttons = [];
      if (txn.status === this.STATUS.PENDING && role === "owner") {
        buttons.push(`<button type="button" class="btn-filter btn-filter--done" data-cact="accept">Accept Request</button>`);
        buttons.push(`<button type="button" class="btn-filter btn-filter--clear" data-cact="reject">${BorrowTx.i18n("sb_reject")}</button>`);
      }
      if (txn.status === this.STATUS.PENDING && role === "borrower") {
        buttons.push(`<button type="button" class="btn-filter btn-filter--clear" data-cact="cancel">Cancel Request</button>`);
        buttons.push(`<button type="button" class="btn-filter btn-filter--done" data-cact="resend">Send Borrowing Request</button>`);
      }
      if (txn.status === this.STATUS.ACCEPTED && !(role === "owner" ? txn.ownerConfirmedCollection : txn.borrowerConfirmedCollection)) {
        buttons.push(`<button type="button" class="btn-filter btn-filter--done" data-cact="confirm">Confirm Collection Details</button>`);
        buttons.push(`<button type="button" class="btn-filter btn-filter--clear" data-cact="suggest">Suggest Changes</button>`);
      }
      if (["pending", "accepted"].includes(txn.status)) {
        buttons.push(`<button type="button" class="btn-filter btn-filter--clear" data-cact="view">${BorrowTx.i18n("sb_view_request")}</button>`);
      }
      actions.innerHTML = buttons.join("");

      actions.querySelectorAll("[data-cact]").forEach((b) => {
        b.addEventListener("click", () => {
          const a = b.dataset.cact;
          if (a === "accept") { this.acceptTxn(txn.id); }
          else if (a === "reject") { this.rejectTxn(txn.id); }
          else if (a === "cancel") { this.cancelTxn(txn.id); }
          else if (a === "confirm") { this.confirmCollection(txn.id); }
          else if (a === "view") { this.openCollectionModal(txn.id); }
          else if (a === "resend") {
            this.openBorrowForm(txn.itemId, {
              date: BorrowTx.todayISO(),
              location: txn.collectionLocation,
              urgency: txn.urgency,
            });
          }
          else if (a === "suggest") {
            this.openCollectionModal(txn.id); // modal has the suggest-changes box
          }
        });
      });
    }

    panel.querySelector("#chat-back").addEventListener("click", () => {
      panel.classList.remove("is-open");
      this.activeConvId = null;
    });

    const form = panel.querySelector("#chat-form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = panel.querySelector("#chat-text");
      const text = input.value.trim();
      if (!text) return;
      BorrowStore.addMessage(conv.id, me.id, text);
      input.value = "";
      this.renderChatPanel(conv);
      this.renderConversationList();
    });

    // scroll to latest
    const msgsEl = panel.querySelector("#chat-msgs");
    if (msgsEl) msgsEl.scrollTop = msgsEl.scrollHeight;
  },

  /* ================= Community offers ================= */

  openOfferForm(requestId) {
    const r = BorrowStore.load().requests.find((x) => x.id === requestId);
    if (!r) return;
    const me = this.me();
    if (r.requesterId === me.id) { BorrowModule.toast(t("offer_own")); return; }
    if (r.status !== "open") { BorrowModule.toast(t("offer_closed")); return; }

    const mine = BorrowStore.load().listings.filter((l) => l.ownerId === me.id && l.status === "available");
    if (!mine.length) {
      BorrowModule.toast(t("offer_none"));
      return;
    }

    const modal = document.getElementById("offer-modal");
    const body = document.getElementById("offer-modal-body");
    body.innerHTML = `
      <h3 class="detail__name">Offer an item</h3>
      <p class="detail__model">For “${this.escapeHTML(r.item)}” — ${this.escapeHTML(r.desc.slice(0, 80))}${r.desc.length > 80 ? "…" : ""}</p>
      <div class="qb-field">
        <label for="offer-item">Choose one of your available listings</label>
        <select id="offer-item">
          ${mine.map((l) => `<option value="${l.id}">${this.escapeHTML(l.name)} · ${this.escapeHTML(l.location)}</option>`).join("")}
        </select>
      </div>
      <p class="lend-field-msg" id="offer-match"></p>
      <div class="qb-field">
        <label for="offer-msg">Message to the requester (optional)</label>
        <textarea id="offer-msg" rows="2" maxlength="300"></textarea>
      </div>
      <p class="lend-field-error" id="offer-error" role="alert" hidden></p>
      <div class="lend-actions">
        <button type="button" class="btn-filter btn-filter--clear" id="offer-cancel">Cancel</button>
        <button type="button" class="btn-hero btn-hero--primary" id="offer-send">Send offer</button>
      </div>`;
    modal.hidden = false;

    const updateMatch = () => {
      const item = BorrowStore.findItem(document.getElementById("offer-item").value);
      const el = document.getElementById("offer-match");
      if (!item) { el.textContent = ""; return; }
      const notes = [];
      const q = `${r.item} ${r.preferredBrand || ""}`.toLowerCase();
      const hay = `${item.name} ${item.brand || ""} ${item.model || ""} ${item.sub}`.toLowerCase();
      if (q.split(/\s+/).some((w) => w.length > 2 && hay.includes(w))) notes.push("item type matches the request");
      if (item.sub === r.sub) notes.push(`same subcategory (${item.sub})`);
      if (item.location === r.location) notes.push("same campus location");
      el.textContent = "Match check: " + (notes.length ? notes.join("; ") : "general offer — check the specifications with the requester") +
        `. Requested duration: ${r.duration}. Owner approval still applies.`;
    };
    document.getElementById("offer-item").addEventListener("change", updateMatch);
    updateMatch();

    body.querySelector("#offer-cancel").addEventListener("click", () => { modal.hidden = true; });
    body.querySelector("#offer-send").addEventListener("click", () => {
      const itemId = document.getElementById("offer-item").value;
      const item = BorrowStore.findItem(itemId);
      if (!item) return;
      const requester = BorrowStore.userById(r.requesterId) || { id: r.requesterId };
      const conv = BorrowStore.getOrCreateConversation(item.id, me.id, requester.id, null, r.id);
      const offer = BorrowStore.addOffer({
        id: BorrowStore.newId("ofr"),
        requestId: r.id,
        itemId,
        lenderId: me.id,
        requesterId: requester.id,
        message: document.getElementById("offer-msg").value.trim(),
        status: "sent",
        date: new Date().toISOString(),
      });
      BorrowStore.addMessage(conv.id, null, `Offer sent: ${item.name} for “${r.item}”. Duration requested: ${r.duration}.`);
      BorrowStore.notify(requester.id, "offer", `${me.name} offered “${item.name}” for your request “${r.item}”.`, "offer:" + offer.id);
      modal.hidden = true;
      BorrowModule.toast(t("offer_sent"));
      this.rerenderAll();
    });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  },

  acceptOffer(offerId) {
    const o = BorrowStore.load().offers.find((x) => x.id === offerId);
    if (!o || o.status !== "sent") return false;
    const me = this.me();
    if (o.requesterId !== me.id) { BorrowModule.toast(t("offer_only_req")); return false; }

    const r = BorrowStore.load().requests.find((x) => x.id === o.requestId);
    const item = BorrowStore.findItem(o.itemId);
    if (!item || !BorrowModule.isAvailable(item)) {
      BorrowModule.toast(t("offer_gone"));
      return false;
    }

    // build the borrowing transaction from the community request + offer
    const start = r && r.neededAt ? new Date(r.neededAt) : new Date(Date.now() + 3600e3);
    const durM = r ? String(r.duration).match(/^(\d+)\s*(hours?|days?)$/i) : null;
    const durMs = durM ? (/hour/i.test(durM[2]) ? Number(durM[1]) * 3600e3 : Number(durM[1]) * 86400e3) : 86400e3;
    const end = new Date(start.getTime() + durMs);

    const baseQty = item.own ? (item.qty || 1) : 1;
    const reserved = BorrowStore.reservedQtyInWindow(item.id, start.toISOString(), end.toISOString());
    if (reserved + 1 > baseQty) {
      BorrowModule.toast("Cannot accept: the offered item already has a conflicting reservation for that period.");
      return false;
    }

    const txn = BorrowStore.addTxn({
      id: BorrowStore.newId("txn"),
      itemId: o.itemId,
      borrowerId: o.requesterId,
      ownerId: o.lenderId,
      qty: 1,
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      collectionLocation: item.location,
      urgency: r ? r.urgency : "Normal",
      message: o.message || "",
      status: this.STATUS.ACCEPTED, // both sides already agreed via request + offer
      ownerConfirmedCollection: false,
      borrowerConfirmedCollection: false,
      confirmedDetailsVersion: 0,
      date: new Date().toISOString(),
      fromOfferId: o.id,
    });
    BorrowStore.updateOffer(o.id, { status: "accepted", txnId: txn.id });
    if (r) BorrowStore.updateRequest(r.id, { status: "fulfilled" });

    BorrowStore.addReservation({
      id: BorrowStore.newId("res"),
      txnId: txn.id,
      itemId: o.itemId,
      qty: 1,
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      status: "active",
    });
    const conv = BorrowStore.getOrCreateConversation(o.itemId, o.requesterId, o.lenderId, txn.id, o.requestId);
    BorrowStore.addMessage(conv.id, null, "Offer accepted — borrowing request created and accepted. Please confirm your collection arrangements.");
    BorrowStore.notify(o.lenderId, "accept", `${me.name} accepted your offer of ${item.name}. Confirm collection details.`, "txn:" + txn.id);
    BorrowModule.toast(t("offer_accepted"));
    this.rerenderAll();
    return true;
  },

  declineOffer(offerId) {
    const o = BorrowStore.load().offers.find((x) => x.id === offerId);
    if (!o || o.status !== "sent") return false;
    if (o.requesterId !== this.me().id) return false;
    BorrowStore.updateOffer(o.id, { status: "declined" });
    BorrowStore.notify(o.lenderId, "offer", `${this.me().name} declined your offer.`, "req:" + o.requestId);
    BorrowModule.toast(t("offer_declined"));
    this.rerenderAll();
    return true;
  },

  /* ================= rerender everything identity-scoped ================= */

  renderActivityPanels() {
    const me = this.me();
    const data = BorrowStore.load();

    // status filters
    const filterBar = document.getElementById("txn-filters");
    if (filterBar) {
      filterBar.innerHTML = this.txnFilterBarHTML();
      filterBar.querySelectorAll("[data-txn-filter]").forEach((b) => {
        b.addEventListener("click", () => {
          this.activeTxnFilter = b.dataset.txnFilter;
          this.renderActivityPanels();
        });
      });
    }

    const matchesFilter = (t) => this.activeTxnFilter === "all" || t.status === this.activeTxnFilter;

    const borGrid = document.getElementById("borrowing-grid");
    if (borGrid) {
      const sent = data.txns.filter((t) => t.borrowerId === me.id && matchesFilter(t));
      borGrid.innerHTML = sent.length
        ? sent.map((t) => this.txnCardHTML(t, "borrower")).join("")
        : `<div class="grid-empty" style="grid-column:1/-1;">
             <p class="grid-empty__title">No borrowing requests${this.activeTxnFilter !== "all" ? " with this status" : ""}.</p>
             <p class="grid-empty__text">Find something in Browse (or Quick Borrow) and tap Borrow to send a request.</p>
           </div>`;
      this.wireTxnActions(borGrid);
    }

    const lendGrid = document.getElementById("lending-grid");
    if (lendGrid) {
      const received = data.txns.filter((t) => t.ownerId === me.id && matchesFilter(t));
      lendGrid.innerHTML = received.length
        ? received.map((t) => this.txnCardHTML(t, "owner")).join("")
        : `<div class="grid-empty" style="grid-column:1/-1;">
             <p class="grid-empty__title">No lending requests${this.activeTxnFilter !== "all" ? " with this status" : ""}.</p>
             <p class="grid-empty__text">When students request your listings, their requests appear here for approval.</p>
           </div>`;
      this.wireTxnActions(lendGrid);
    }
  },

  rerenderAll() {
    BorrowModule.refreshCatalogue();
    BorrowModule.renderRequests();
    this.renderActivityPanels();
    this.renderConversationList();
    if (this.activeConvId) {
      const conv = BorrowStore.load().conversations.find((c) => c.id === this.activeConvId);
      if (conv) this.renderChatPanel(conv);
    }
    this.renderNotifBell();
  },

  escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  },
};

function t_participant(txn, user) {
  return txn && user && (txn.borrowerId === user.id || txn.ownerId === user.id);
}

document.addEventListener("DOMContentLoaded", () => {
  BorrowTx.buildUserSwitcher();
  BorrowTx.buildNotificationBell();
});
