/* milo.exe — Module 2: transaction lifecycle (Phase V2.4)
 * Physical handover → active borrowing → countdown → reminders → overdue →
 * extensions → return arrangements → two-party return confirmation →
 * Returned / Completed.
 *
 * Extends BorrowTx (borrow-tx.js); no second transaction engine. All state
 * changes go through BorrowStore.updateTxn + BorrowTx.VALID_TRANSITIONS.
 * Points and ratings are Phase V2.5 — NOT implemented here.
 */
"use strict";

const BorrowLife = {
  REMINDER_STAGES: [
    { key: "24h", msBefore: 24 * 3600e3, text: (name) => `Your borrowed ${name} is due in 24 hours.` },
    { key: "1h", msBefore: 3600e3, text: (name) => `Your borrowed ${name} is due in 1 hour.` },
    { key: "due", msBefore: 0, text: (name) => `It's time to return your ${name}.` },
    { key: "overdue", msBefore: -0, text: (name) => `Your ${name} is overdue. Please contact the owner.` },
  ],

  _timer: null,
  _overdueCheckTimer: null,

  init() {
    // repair any txn whose handover confirmations are both set but the
    // status transition never ran (e.g. interrupted between saves)
    BorrowStore.load().txns.forEach((t) => {
      if (t.status === BorrowTx.STATUS.READY && t.handoverOwnerConfirmed && t.handoverBorrowerConfirmed && !t.handoverAt) {
        this.completeHandover(t);
      }
      // interrupted return completion: both confirmations saved but the
      // final transition never ran (e.g. page reloaded between saves)
      if (this.activeLike(t) && t.returnBorrowerConfirmed && t.returnOwnerConfirmed && !t.returnedAt) {
        this.completeReturn(t);
      }
    });
    // initial overdue sweep + reminder scan, then poll while page is open
    this.checkOverdueAndReminders();
    clearInterval(this._overdueCheckTimer);
    this._overdueCheckTimer = setInterval(() => this.checkOverdueAndReminders(), 60e3);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) this.checkOverdueAndReminders();
    });
  },

  /* ================= derived helpers ================= */

  activeLike(t) {
    return ["borrowed", "return_pending"].includes(t.status);
  },

  txnItemSnapshot(t) {
    // prefer the stored snapshot; fall back to the live catalogue
    if (t.itemSnapshot) return t.itemSnapshot;
    const live = BorrowStore.findItem(t.itemId);
    return live ? { name: live.name, model: live.model, brand: live.brand, emoji: live.emoji, category: live.category } : { name: "(deleted listing)" };
  },

  /* ================= physical handover ================= */

  confirmHandover(txnId) {
    const t = BorrowStore.findTxn(txnId);
    if (!t) return false;
    const me = BorrowStore.currentUser();
    if (![t.borrowerId, t.ownerId].includes(me.id)) { BorrowModule.toast("Only a participant can confirm handover."); return false; }
    if (t.status !== BorrowTx.STATUS.READY) { BorrowModule.toast(BorrowTx.i18n("tx_handover_ready_only")); return false; }
    if (BorrowTx.isOverdue(t)) { /* ready + past deadline: still allowed, deadline preserved */ }

    const isOwner = me.id === t.ownerId;
    const already = isOwner ? t.handoverOwnerConfirmed : t.handoverBorrowerConfirmed;
    if (already) { BorrowModule.toast("You already confirmed your part of the handover."); return false; }

    const patch = isOwner
      ? { handoverOwnerConfirmed: true }
      : { handoverBorrowerConfirmed: true };
    const key = isOwner ? "handover-owner" : "handover-borrower";
    BorrowStore.updateTxn(t.id, patch);
    BorrowStore.addTxnEvent(t.id, key, isOwner ? "Owner confirmed physical handover." : "Borrower confirmed item receipt.");
    BorrowTx.sysMsg(t.id, isOwner ? "Owner confirmed they handed over the item." : "Borrower confirmed they received the item.");
    const other = isOwner ? t.borrowerId : t.ownerId;
    BorrowStore.notify(other, "handover",
      isOwner ? `${me.name} confirmed handing over the item. Confirm you received it.` : `${me.name} confirmed receiving the item. Confirm you handed it over.`,
      "txn:" + t.id);

    // both sides confirmed → complete the handover
    const nowT = BorrowStore.findTxn(t.id);
    if (nowT.handoverOwnerConfirmed && nowT.handoverBorrowerConfirmed) {
      this.completeHandover(nowT);
      return true;
    }
    BorrowModule.toast("Handover confirmation saved. Waiting for the other party.");
    this.afterTxnChange(t.id);
    return true;
  },

  /* Called internally when both sides have confirmed. */
  completeHandover(t) {
    const item = BorrowStore.findItem(t.itemId);
    // guard: an early handover must not break a conflicting later reservation —
    // the reservation stays in place either way, so overlap checks remain valid.
    const now = new Date().toISOString();
    BorrowStore.updateTxn(t.id, {
      status: BorrowTx.STATUS.BORROWED,
      handoverAt: now, // actual handover timestamp
      // preserve the agreed return deadline (t.endAt unchanged even if handover is early/late)
    });
    BorrowStore.markReservationFulfilled(t.id);
    BorrowStore.addTxnEvent(t.id, "handover-complete", "Item handed over — borrowing started.");
    BorrowTx.sysMsg(t.id, "Item handed over. Borrowing started — please return by " + new Date(t.endAt).toLocaleString() + ".");
    BorrowStore.notify(t.borrowerId, "borrowing", `Borrowing started: ${item ? item.name : "item"}. Due ${new Date(t.endAt).toLocaleString()}.`, "txn:" + t.id);
    BorrowStore.notify(t.ownerId, "borrowing", `${BorrowStore.userById(t.borrowerId)?.name || "The borrower"} now has ${item ? item.name : "your item"}. Due back ${new Date(t.endAt).toLocaleString()}.`, "txn:" + t.id);
    BorrowModule.toast("Handover complete — item is now Currently Borrowed.");
    this.afterTxnChange(t.id);
  },

  /* ================= extensions ================= */

  openExtensionForm(txnId) {
    const t = BorrowStore.findTxn(txnId);
    if (!t) return;
    const me = BorrowStore.currentUser();
    if (t.borrowerId !== me.id) { BorrowModule.toast("Only the borrower can request an extension."); return; }
    if (!this.activeLike(t)) { BorrowModule.toast("Extensions are only possible while the item is actively borrowed."); return; }
    const pending = (t.extensions || []).find((x) => x.status === "pending");
    if (pending) { BorrowModule.toast("There is already a pending extension for this transaction."); return; }

    const item = this.txnItemSnapshot(t);
    const modal = document.getElementById("extension-modal");
    const body = document.getElementById("extension-modal-body");
    const pad = (n) => String(n).padStart(2, "0");
    const toLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const suggested = new Date(Date.parse(t.endAt) + 24 * 3600e3);

    body.innerHTML = `
      <div class="detail__info">
        <span class="detail__free">Extension request</span>
        <h3 class="detail__name">${item.name}</h3>
        <dl class="detail__specs">
          <div><dt>Current return deadline</dt><dd>${new Date(t.endAt).toLocaleString()}</dd></div>
          <div><dt>Owner's max duration</dt><dd>${t.maxDaysSnapshot || item.maxDays || "—"}</dd></div>
          <div><dt>Current deadline version</dt><dd>v${t.deadlineVersion}</dd></div>
        </dl>
        <div class="lend-grid">
          <div class="qb-field">
            <label for="ext-new">New return date &amp; time *</label>
            <input type="datetime-local" id="ext-new" value="${toLocal(suggested)}">
          </div>
          <div class="qb-field">
            <label for="ext-reason">Reason (optional)</label>
            <input type="text" id="ext-reason" maxlength="200" placeholder="e.g. assignment deadline moved">
          </div>
        </div>
        <p class="lend-field-error" id="ext-error" role="alert" hidden></p>
        <p class="detail__phase">The original deadline stays unchanged until the owner approves. Extensions
        beyond the owner's original limit are allowed only as an explicit owner-approved exception.</p>
        <div class="lend-actions">
          <button type="button" class="btn-filter btn-filter--clear" id="ext-cancel">Cancel</button>
          <button type="button" class="btn-hero btn-hero--primary" id="ext-send">Send extension request</button>
        </div>
      </div>`;
    modal.hidden = false;
    body.querySelector("#ext-cancel").addEventListener("click", () => { modal.hidden = true; });
    body.querySelector("#ext-send").addEventListener("click", () => {
      const val = document.getElementById("ext-new").value;
      const reason = document.getElementById("ext-reason").value.trim();
      const err = document.getElementById("ext-error");
      const fail = (m) => { err.textContent = m; err.hidden = false; };
      if (!val) return fail("Choose a new return date and time.");
      const nd = new Date(val);
      if (isNaN(nd.getTime())) return fail("Invalid date.");
      if (nd.getTime() <= Date.parse(t.endAt)) return fail("The new deadline must be later than the current one.");
      if (nd.getTime() < Date.now()) return fail("The new deadline must be in the future.");
      modal.hidden = true;
      this.submitExtension(t.id, nd.toISOString(), reason);
    });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  },

  submitExtension(txnId, newEndIso, reason) {
    const t = BorrowStore.findTxn(txnId);
    if (!t || !this.activeLike(t)) return false;
    const me = BorrowStore.currentUser();
    // permission enforced here, not only in the UI
    if (t.borrowerId !== me.id) { BorrowModule.toast("Only the borrower can request an extension."); return false; }
    const ext = {
      id: BorrowStore.newId("ext"),
      requestedBy: me.id,
      originalEndAt: t.endAt,
      newEndAt: newEndIso,
      reason: reason || "",
      status: "pending",
      date: new Date().toISOString(),
    };
    const extensions = [...(t.extensions || []), ext];
    BorrowStore.updateTxn(t.id, { extensions });
    BorrowStore.addTxnEvent(t.id, "ext-request-" + ext.id, `Extension requested: new return ${new Date(newEndIso).toLocaleString()}.`);
    BorrowTx.sysMsg(t.id, `Extension requested: return moved to ${new Date(newEndIso).toLocaleString()}.${reason ? " Reason: " + reason : ""}`);
    BorrowStore.notify(t.ownerId, "extension", `${me.name} requested an extension for ${this.txnItemSnapshot(t).name}.`, "txn:" + t.id);
    BorrowModule.toast("Extension request sent to the owner.");
    this.afterTxnChange(t.id);
    return true;
  },

  reviewExtension(txnId, extId, approve) {
    const t = BorrowStore.findTxn(txnId);
    if (!t) return false;
    const ext = (t.extensions || []).find((x) => x.id === extId);
    if (!ext || ext.status !== "pending") { BorrowModule.toast("This extension request is no longer pending."); return false; }
    const me = BorrowStore.currentUser();
    if (t.ownerId !== me.id) { BorrowModule.toast("Only the owner can review this extension."); return false; }

    if (approve) {
      // revalidate: future date, later than current, no conflicting reservations
      const nd = Date.parse(ext.newEndAt);
      if (nd <= Date.parse(t.endAt)) { BorrowModule.toast("Invalid extension: must be later than the current deadline."); return false; }
      if (nd < Date.now()) { BorrowModule.toast("Invalid extension: date is in the past."); return false; }
      const item = BorrowStore.findItem(t.itemId);
      const baseQty = item && item.own ? (item.qty || 1) : 1;
      const reserved = BorrowStore.reservedQtyInWindow(t.itemId, t.endAt, ext.newEndAt, t.id);
      if (reserved + t.qty > baseQty) {
        BorrowModule.toast(`Cannot approve: another reservation conflicts with ${new Date(ext.newEndAt).toLocaleString()}.`);
        return false;
      }
      const exceeds = (() => {
        // did this extension push past the owner's original max duration?
        const start = Date.parse(t.startAt);
        const m = String(t.maxDaysSnapshot || "").match(/^(\d+)\s*(hours?|days?)$/i);
        if (!m) return false;
        const maxMs = /hour/i.test(m[2]) ? Number(m[1]) * 3600e3 : Number(m[1]) * 86400e3;
        return nd - start > maxMs;
      })();
      BorrowStore.updateTxn(t.id, { endAt: ext.newEndAt, deadlineVersion: (t.deadlineVersion || 1) + 1 });
      BorrowStore.updateReservationForTxn(t.id, { endAt: ext.newEndAt });
      const extensions = (t.extensions || []).map((x) => x.id === extId
        ? { ...x, status: "approved", decidedAt: new Date().toISOString(), decidedBy: me.id, exceedsOriginalLimit: exceeds }
        : x);
      BorrowStore.updateTxn(t.id, { extensions });
      BorrowStore.addTxnEvent(t.id, "ext-approved-" + extId, `Extension approved: new return ${new Date(ext.newEndAt).toLocaleString()}${exceeds ? " (exception beyond original owner limit)" : ""}.`);
      BorrowTx.sysMsg(t.id, `Extension approved — new return deadline ${new Date(ext.newEndAt).toLocaleString()}${exceeds ? " (exception beyond the original limit, approved by owner)" : ""}.`);
      BorrowStore.notify(t.borrowerId, "extension", `Extension approved for ${this.txnItemSnapshot(t).name}. New deadline ${new Date(ext.newEndAt).toLocaleString()}.`, "txn:" + t.id);
      BorrowModule.toast("Extension approved — deadline and reservation updated.");
    } else {
      const extensions = (t.extensions || []).map((x) => x.id === extId
        ? { ...x, status: "rejected", decidedAt: new Date().toISOString(), decidedBy: me.id }
        : x);
      BorrowStore.updateTxn(t.id, { extensions });
      BorrowStore.addTxnEvent(t.id, "ext-rejected-" + extId, "Extension rejected — original deadline kept.");
      BorrowTx.sysMsg(t.id, "Extension rejected. The original return deadline still applies.");
      BorrowStore.notify(t.borrowerId, "extension", `Extension rejected for ${this.txnItemSnapshot(t).name}. Original deadline unchanged.`, "txn:" + t.id);
      BorrowModule.toast("Extension rejected — deadline unchanged.");
    }
    this.afterTxnChange(t.id);
    return true;
  },

  /* ================= return arrangements ================= */

  openReturnArrangement(txnId) {
    const t = BorrowStore.findTxn(txnId);
    if (!t) return;
    const me = BorrowStore.currentUser();
    if (![t.borrowerId, t.ownerId].includes(me.id)) return;
    if (!this.activeLike(t)) { BorrowModule.toast("Return arrangements apply while the item is borrowed."); return; }

    const item = this.txnItemSnapshot(t);
    const modal = document.getElementById("return-arrange-modal");
    const body = document.getElementById("return-arrange-modal-body");
    const pad = (n) => String(n).padStart(2, "0");
    const toLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const defaultAppoint = t.returnAppointAt ? new Date(t.returnAppointAt) : new Date(Date.parse(t.endAt));

    const conf = (who, val) => `
      <div class="confirm-row ${val ? "is-confirmed" : ""}">
        <span>${who}</span><strong>${val ? "Confirmed" : "Awaiting Confirmation"}</strong>
      </div>`;

    body.innerHTML = `
      <div class="detail__info">
        <span class="detail__free">Return arrangement</span>
        <h3 class="detail__name">${item.name}</h3>
        <p class="detail__model">${t.qty}× · Borrower ${BorrowStore.userById(t.borrowerId)?.name || "—"} · Owner ${BorrowStore.userById(t.ownerId)?.name || "—"}</p>
        <p class="detail__rules">Return <strong>deadline</strong> (contractual): ${new Date(t.endAt).toLocaleString()}.
        The appointment below is when you plan to meet — it does not change the deadline.</p>
        <div class="lend-grid">
          <div class="qb-field">
            <label for="rarr-location">Return location *</label>
            <select id="rarr-location">
              ${borrowLocationList().map((l) => `<option value="${l}" ${l === (t.returnLocation || t.collectionLocation) ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
          <div class="qb-field">
            <label for="rarr-time">Return appointment *</label>
            <input type="datetime-local" id="rarr-time" value="${toLocal(defaultAppoint)}">
          </div>
        </div>
        <div class="confirm-box">
          ${conf("Owner", t.returnOwnerConfirmed)}
          ${conf("Borrower", t.returnBorrowerConfirmed)}
        </div>
        <p class="lend-field-error" id="rarr-error" role="alert" hidden></p>
        <p class="detail__phase">Changing these details resets both confirmations. Agreeing here is not the
        physical return confirmation.</p>
        <div class="lend-actions">
          <button type="button" class="btn-filter btn-filter--clear" id="rarr-propose">${(t.returnOwnerConfirmed || t.returnBorrowerConfirmed) ? "Propose change" : "Save arrangement"}</button>
          <button type="button" class="btn-filter btn-filter--done" id="rarr-confirm">Confirm this arrangement</button>
          <button type="button" class="btn-filter btn-filter--clear" id="rarr-cancel">Close</button>
        </div>
      </div>`;
    modal.hidden = false;

    body.querySelector("#rarr-cancel").addEventListener("click", () => { modal.hidden = true; });
    const save = () => {
      const loc = document.getElementById("rarr-location").value;
      const at = document.getElementById("rarr-time").value;
      const err = document.getElementById("rarr-error");
      if (!loc || !at) { err.textContent = BorrowTx.i18n("tx_choose_loc_time"); err.hidden = false; return false; }
      const changed = loc !== t.returnLocation || Date.parse(at) !== Date.parse(t.returnAppointAt || "");
      if (changed) {
        BorrowStore.updateTxn(t.id, {
          returnLocation: loc,
          returnAppointAt: new Date(at).toISOString(),
          returnOwnerConfirmed: false,
          returnBorrowerConfirmed: false,
        });
        BorrowStore.addTxnEvent(t.id, "rarr-change-" + Date.now(), `Return arrangement updated: ${loc}, ${new Date(at).toLocaleString()}.`);
        BorrowTx.sysMsg(t.id, `Return arrangement updated: ${loc} at ${new Date(at).toLocaleString()}. Both parties must confirm again.`);
        const other = t.borrowerId === me.id ? t.ownerId : t.borrowerId;
        BorrowStore.notify(other, "return", `Return arrangement changed for ${item.name}. Please confirm.`, "txn:" + t.id);
        BorrowModule.toast("Return arrangement saved — both confirmations reset.");
      } else {
        BorrowModule.toast("No changes to save.");
      }
      modal.hidden = true;
      this.afterTxnChange(t.id);
      return true;
    };
    body.querySelector("#rarr-propose").addEventListener("click", save);
    body.querySelector("#rarr-confirm").addEventListener("click", () => {
      const key = me.id === t.ownerId ? "rarr-owner" : "rarr-borrower";
      const patch = me.id === t.ownerId ? { returnOwnerConfirmed: true } : { returnBorrowerConfirmed: true };
      BorrowStore.updateTxn(t.id, patch);
      BorrowStore.addTxnEvent(t.id, key + "-" + Date.now(), `${me.id === t.ownerId ? "Owner" : "Borrower"} confirmed the return arrangement.`);
      BorrowTx.sysMsg(t.id, `${me.id === t.ownerId ? "Owner" : "Borrower"} confirmed the return arrangement (${t.returnLocation || t.collectionLocation}).`);
      const other = me.id === t.ownerId ? t.borrowerId : t.ownerId;
      BorrowStore.notify(other, "return", `${me.name} confirmed the return arrangement.`, "txn:" + t.id);
      BorrowModule.toast("Arrangement confirmation saved.");
      modal.hidden = true;
      this.afterTxnChange(t.id);
    });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  },

  /* ================= physical return confirmation ================= */

  confirmReturn(txnId) {
    const t = BorrowStore.findTxn(txnId);
    if (!t) return false;
    const me = BorrowStore.currentUser();
    if (![t.borrowerId, t.ownerId].includes(me.id)) { BorrowModule.toast("Only a participant can confirm the return."); return false; }
    if (!this.activeLike(t)) { BorrowModule.toast("This transaction is not in an active borrowing state."); return false; }

    const isBorrower = me.id === t.borrowerId;
    const already = isBorrower ? t.returnBorrowerConfirmed : t.returnOwnerConfirmed;
    if (already) { BorrowModule.toast("You already confirmed your part of the return."); return false; }

    const patch = { status: BorrowTx.STATUS.RETURN_PENDING };
    if (isBorrower) patch.returnBorrowerConfirmed = true;
    else patch.returnOwnerConfirmed = true;
    const ts = new Date().toISOString();
    if (isBorrower) patch.returnBorrowerConfirmedAt = ts;
    else patch.returnOwnerConfirmedAt = ts;

    BorrowStore.updateTxn(t.id, patch);
    BorrowStore.addTxnEvent(t.id, "return-confirm-" + (isBorrower ? "borrower" : "owner") + "-" + ts,
      isBorrower ? "Borrower confirmed the item was returned." : "Owner confirmed the item was received back.");
    BorrowTx.sysMsg(t.id, isBorrower ? "Borrower confirmed they returned the item." : "Owner confirmed they received the item back.");
    const other = isBorrower ? t.ownerId : t.borrowerId;
    BorrowStore.notify(other, "return",
      isBorrower ? `${me.name} confirmed returning the item. Confirm you received it back.` : `${me.name} confirmed receiving the item back. Confirm your side.`,
      "txn:" + t.id);

    // check completion
    const now = BorrowStore.findTxn(t.id);
    if (now.returnBorrowerConfirmed && now.returnOwnerConfirmed) {
      this.completeReturn(now);
    } else {
      BorrowModule.toast("Return confirmation saved. Waiting for the other party.");
    }
    this.afterTxnChange(t.id);
    return true;
  },

  completeReturn(t) {
    const now = new Date().toISOString();
    const onTime = Date.parse(now) <= Date.parse(t.endAt) + 60e3;
    // release inventory exactly once
    BorrowStore.releaseReservation(t.id);
    BorrowStore.updateTxn(t.id, {
      status: BorrowTx.STATUS.RETURNED,
      returnedAt: now,
      returnedOnTime: onTime,
      // future reward/rating metadata (Phase V2.5) — recorded but NOT acted on
      rewardEligible: true,
      rewardGranted: false,
      reviewSubmitted: { owner: false, borrower: false },
    });
    BorrowStore.addTxnEvent(t.id, "returned", `Transaction completed — item returned ${onTime ? "on time" : "late"}.`);
    BorrowTx.sysMsg(t.id, "Transaction completed. Borrowing completed successfully — both participants confirmed the item return.");
    BorrowStore.notify(t.borrowerId, "completed", `Borrowing completed: ${this.txnItemSnapshot(t).name}. Thank you for returning it!`, "txn:" + t.id);
    BorrowStore.notify(t.ownerId, "completed", `Transaction completed: ${this.txnItemSnapshot(t).name} is back with you.`, "txn:" + t.id);
    BorrowModule.toast("Borrowing completed successfully!");
    // completion modal
    const modal = document.getElementById("completion-modal");
    const body = document.getElementById("completion-modal-body");
    if (modal && body) {
      const item = BorrowStore.findItem(t.itemId);
      body.innerHTML = `
        <div class="complete-celebrate">
          <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
          <h3>Borrowing completed successfully.</h3>
          <p>Both participants have confirmed the item return.</p>
          <p class="detail__phase">Points for lending are awarded only after the Rewards integration is
          reviewed in the next phase — no points have been added yet.</p>
        </div>`;
      modal.hidden = false;
      modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; }, { once: true });
      document.getElementById("completion-modal-close")?.addEventListener("click", () => { modal.hidden = true; }, { once: true });
    }
    this.afterTxnChange(t.id);
  },

  /* ================= reminders & overdue ================= */

  checkOverdueAndReminders() {
    const data = BorrowStore.load();
    let changed = false;
    const now = Date.now();

    data.txns.forEach((t) => {
      if (!this.activeLike(t)) return; // stops reminders after completion (terminal states skipped)
      if (!Array.isArray(t.remindersSent)) t.remindersSent = [];
      const deadline = Date.parse(t.endAt);
      const item = this.txnItemSnapshot(t);
      const dKey = `v${t.deadlineVersion || 1}`;
      const due = deadline - now;

      // pick the most relevant (latest applicable) stage only — no flooding
      let target = null;
      if (due > 3600e3 && due <= 24 * 3600e3) target = this.REMINDER_STAGES.find((s) => s.key === "24h");
      else if (due > 0 && due <= 3600e3) target = this.REMINDER_STAGES.find((s) => s.key === "1h");
      else if (due > -60e3 && due <= 0) target = this.REMINDER_STAGES.find((s) => s.key === "due");
      else if (due < -60e3) target = this.REMINDER_STAGES.find((s) => s.key === "overdue");

      const stageKey = target ? `${dKey}:${target.key}` : null;
      if (target && stageKey && !t.remindersSent.includes(stageKey)) {
        t.remindersSent.push(stageKey);
        changed = true;
        const isOverdueStage = target.key === "overdue";
        BorrowStore.notify(t.borrowerId, "reminder", target.text(item.name || "item"), "txn:" + t.id);
        if (isOverdueStage) {
          BorrowStore.notify(t.ownerId, "overdue", `${item.name || "Your item"} is overdue with ${BorrowStore.userById(t.borrowerId)?.name || "the borrower"}.`, "txn:" + t.id);
          BorrowTx.sysMsg(t.id, "Item is overdue.");
        }
        // overwrite stale older-stage reminders: mark all other stages of this
        // deadline version as superseded so only the current one remains unread-relevant
      }

      // conflict identification: overdue txn vs later reservations of the same item
      if (due < -60e3) {
        const conflicts = BorrowStore.activeReservationsForItem(t.itemId)
          .filter((r) => r.txnId !== t.id && Date.parse(r.startAt) < Date.parse(t.endAt) === false && Date.parse(r.startAt) >= now - 86400e3);
        conflicts.forEach((r) => {
          const cKey = `v${t.deadlineVersion || 1}:conflict:${r.txnId}`;
          if (!t.remindersSent.includes(cKey)) {
            t.remindersSent.push(cKey);
            changed = true;
            BorrowStore.notify(t.ownerId, "conflict", `Overdue ${item.name || "item"} may conflict with another reservation. Please arrange a revised schedule.`, "txn:" + r.txnId);
          }
        });
      }
    });

    if (changed) {
      BorrowStore.save();
      BorrowTx.renderActivityPanels();
      }
  },

  /* ================= countdown ================= */

  startCountdowns() {
    clearInterval(this._timer);
    this._timer = setInterval(() => this.tickCountdowns(), 1000);
    this.tickCountdowns();
  },

  tickCountdowns() {
    document.querySelectorAll("[data-countdown]").forEach((el) => {
      const t = BorrowStore.findTxn(el.dataset.countdown);
      if (!t || !this.activeLike(t)) { el.textContent = "—"; return; }
      const ms = Date.parse(t.endAt) - Date.now();
      if (ms > 0) {
        const totalH = Math.floor(ms / 3600e3);
        const m = Math.floor((ms % 3600e3) / 60e3);
        const s = Math.floor((ms % 60e3) / 1000);
        const pad = (n) => String(n).padStart(2, "0");
        el.innerHTML = `<span class="cd-label">Time until return</span><span class="cd-value">${pad(totalH)} : ${pad(m)} : ${pad(s)}</span><span class="cd-sub">Hours : Minutes : Seconds (MYT device clock)</span>`;
        el.classList.remove("is-overdue");
      } else {
        const over = -ms;
        const h = Math.floor(over / 3600e3);
        const m = Math.floor((over % 3600e3) / 60e3);
        el.innerHTML = `<span class="cd-label cd-label--bad">Overdue by</span><span class="cd-value cd-value--bad">${h}h ${m}m</span><span class="cd-sub">Please return the item or request an extension</span>`;
        el.classList.add("is-overdue");
      }
    });
  },

  /* ================= lifecycle UI on txn cards & modals ================= */

  lifeRowHTML(t) {
    const me = BorrowStore.currentUser();
    const role = t.borrowerId === me.id ? "borrower" : "owner";
    const otherId = role === "borrower" ? t.ownerId : t.borrowerId;
    const other = BorrowStore.userById(otherId) || { name: "—", rating: "—" };
    const eff = BorrowTx.effectiveStatus(t);
    const item = this.txnItemSnapshot(t);
    const badge = eff === "overdue"
      ? `<span class="txn-status txn-status--bad">Overdue</span>`
      : `<span class="txn-status txn-status--${BorrowTx.STATUS_CLASS[t.status]}">${BorrowTx.STATUS_LABEL[t.status]}</span>`;
    return `
      <div class="txn-life">
        ${["borrowed", "return_pending"].includes(t.status) ? `<div class="countdown" data-countdown="${t.id}"></div>` : ""}
        ${["ready", "borrowed", "return_pending"].includes(t.status) ? `
          <p class="txn-card__meta">📦 ${item.name} · ${t.qty}× · 📍 return at ${t.returnLocation || t.collectionLocation}</p>
          <p class="txn-card__meta">🕒 handed over ${t.handoverAt ? new Date(t.handoverAt).toLocaleString() : "—"} · due ${new Date(t.endAt).toLocaleString()}</p>` : ""}
        ${(t.extensions || []).some((x) => x.status === "pending") ? `<p class="txn-card__meta ext-pending">⏳ Extension request pending owner review</p>` : ""}
      </div>`;
  },

  lifeActionsHTML(t, role) {
    const me = BorrowStore.currentUser();
    const isBorrower = role === "borrower";
    const acts = [];
    if (t.status === BorrowTx.STATUS.READY) {
      const mine = isBorrower ? t.handoverBorrowerConfirmed : t.handoverOwnerConfirmed;
      const other = isBorrower ? t.handoverOwnerConfirmed : t.handoverBorrowerConfirmed;
      if (!mine) acts.push(`<button type="button" class="btn-filter btn-filter--done" data-life="handover" data-id="${t.id}">${isBorrower ? BorrowTx.i18n("sb_i_received") : BorrowTx.i18n("sb_i_handed")}</button>`);
      else if (!other) acts.push(`<span class="txn-ready-note">Waiting for the ${isBorrower ? "owner" : "borrower"} to confirm</span>`);
      acts.push(`<button type="button" class="btn-filter btn-filter--clear" data-life="details" data-id="${t.id}">${BorrowTx.i18n("sb_act_details")}</button>`);
    }
    if (t.status === BorrowTx.STATUS.ACCEPTED) {
      const mineConfirmed = isBorrower ? t.borrowerConfirmedCollection : t.ownerConfirmedCollection;
      if (!mineConfirmed) acts.push(`<button type="button" class="btn-filter btn-filter--done" data-txn-confirm="${t.id}">${BorrowTx.i18n("sb_confirm_collect_short")}</button>`);
      else acts.push(`<span class="txn-ready-note">Arrangement confirmed${isBorrower ? " — waiting for the owner" : " — waiting for the borrower"}</span>`);
    }
    if (t.status === BorrowTx.STATUS.BORROWED || t.status === BorrowTx.STATUS.RETURN_PENDING) {
      if (t.status === BorrowTx.STATUS.BORROWED && isBorrower && !(t.extensions || []).some((x) => x.status === "pending")) {
        acts.push(`<button type="button" class="btn-filter btn-filter--clear" data-life="extend" data-id="${t.id}">${BorrowTx.i18n("sb_request_ext")}</button>`);
      }
      if (t.status === BorrowTx.STATUS.BORROWED) {
        acts.push(`<button type="button" class="btn-filter btn-filter--clear" data-life="arrange" data-id="${t.id}">${BorrowTx.i18n("sb_arrange_return")}</button>`);
      }
      const mine = isBorrower ? t.returnBorrowerConfirmed : t.returnOwnerConfirmed;
      if (!mine) {
        acts.push(`<button type="button" class="btn-filter btn-filter--done" data-life="return" data-id="${t.id}">${isBorrower ? BorrowTx.i18n("sb_i_returned") : BorrowTx.i18n("sb_i_received_back")}</button>`);
      }
      acts.push(`<button type="button" class="btn-filter btn-filter--clear" data-life="details" data-id="${t.id}">${BorrowTx.i18n("sb_act_details")}</button>`);
    }
    // extension review for owner
    const pendingExt = (t.extensions || []).find((x) => x.status === "pending");
    if (pendingExt && !isBorrower && this.activeLike(t)) {
      acts.push(`<button type="button" class="btn-filter btn-filter--done" data-life="reviewext" data-id="${t.id}" data-ext="${pendingExt.id}">Review Extension</button>`);
    }
    if (t.status === BorrowTx.STATUS.RETURNED) {
      acts.push(`<button type="button" class="btn-filter btn-filter--clear" data-life="details" data-id="${t.id}">View record</button>`);
    }
    return acts.join("");
  },

  /* ================= transaction details view ================= */

  openTxnDetails(txnId) {
    const t = BorrowStore.findTxn(txnId);
    if (!t) { BorrowModule.toast("This transaction no longer exists."); return; }
    const item = BorrowStore.findItem(t.itemId);
    const snap = this.txnItemSnapshot(t);
    const borrower = BorrowStore.userById(t.borrowerId) || { name: "—", rating: "—" };
    const owner = BorrowStore.userById(t.ownerId) || { name: "—", rating: "—" };
    const modal = document.getElementById("collection-modal");
    const body = document.getElementById("collection-modal-body");
    const me = BorrowStore.currentUser();
    const isParticipant = [t.borrowerId, t.ownerId].includes(me.id);
    const eff = BorrowTx.effectiveStatus(t);

    const conf = (label, val, at) => `
      <div class="confirm-row ${val ? "is-confirmed" : ""}">
        <span>${label}</span><strong>${val ? (at ? "Confirmed · " + new Date(at).toLocaleString() : "Confirmed") : "Awaiting Confirmation"}</strong>
      </div>`;

    const timeline = (t.events || []).map((e) => `
      <li class="tl-item"><span class="tl-dot"></span><span>${e.text}</span>
        <span class="tl-date">${new Date(e.date).toLocaleString()}</span></li>`).join("") ||
      `<li class="tl-item"><span class="tl-dot"></span><span>Requested ${new Date(t.date).toLocaleString()}</span></li>`;

    body.innerHTML = `
      <div class="detail">
        ${item ? `<img class="detail__img" src="${BorrowModule.itemImage(item)}" alt="${item.name}">` : ""}
        <div class="detail__info">
          <span class="detail__free">${BorrowTx.STATUS_LABEL[eff]}${t.returnedOnTime === true ? BorrowTx.i18n("sb_ret_on_time") : t.returnedOnTime === false ? BorrowTx.i18n("sb_ret_late") : ""}</span>
          <h3 class="detail__name">${snap.name}</h3>
          <p class="detail__model">${[snap.brand, snap.model].filter(Boolean).join(" · ")} · ${t.qty}×</p>
          <dl class="detail__specs">
            <div><dt>Transaction ID</dt><dd>${t.id}</dd></div>
            <div><dt>Borrower</dt><dd>${borrower.name} ★ ${borrower.rating ?? ""}</dd></div>
            <div><dt>Owner</dt><dd>${owner.name} ★ ${owner.rating ?? ""}</dd></div>
            <div><dt>Requested</dt><dd>${new Date(t.date).toLocaleString()}</dd></div>
            <div><dt>Collection</dt><dd>${t.collectionLocation} · ${new Date(t.startAt).toLocaleString()}</dd></div>
            <div><dt>Handover</dt><dd>${t.handoverAt ? new Date(t.handoverAt).toLocaleString() : "Not yet handed over"}</dd></div>
            <div><dt>Return deadline</dt><dd>${new Date(t.endAt).toLocaleString()} (v${t.deadlineVersion})</dd></div>
            <div><dt>Return location</dt><dd>${t.returnLocation || t.collectionLocation}</dd></div>
            <div><dt>Return appointment</dt><dd>${t.returnAppointAt ? new Date(t.returnAppointAt).toLocaleString() : "Not arranged"}</dd></div>
            <div><dt>Completed</dt><dd>${t.returnedAt ? new Date(t.returnedAt).toLocaleString() : "—"}</dd></div>
          </dl>
          ${(t.extensions || []).length ? `
            <h4 class="qb-subhead">Extension history</h4>
            <ul class="ext-list">
              ${(t.extensions || []).map((x) => `
                <li class="ext-row">
                  <span>↗ ${new Date(x.originalEndAt).toLocaleString()} → ${new Date(x.newEndAt).toLocaleString()}</span>
                  <span class="req-status req-status--${x.status === "approved" ? "open" : x.status === "rejected" ? "cancelled" : "gold-s"}">${x.status}</span>
                </li>`).join("")}
            </ul>` : ""}
          <h4 class="qb-subhead">Confirmation status</h4>
          <div class="confirm-box">
            ${conf("Collection arrangement — Owner", t.ownerConfirmedCollection)}
            ${conf("Collection arrangement — Borrower", t.borrowerConfirmedCollection)}
            ${conf("Physical handover — Owner", t.handoverOwnerConfirmed)}
            ${conf("Physical handover — Borrower", t.handoverBorrowerConfirmed)}
            ${conf("Return — Borrower", t.returnBorrowerConfirmed, t.returnBorrowerConfirmedAt)}
            ${conf("Return — Owner", t.returnOwnerConfirmed, t.returnOwnerConfirmedAt)}
          </div>
          <h4 class="qb-subhead">Timeline</h4>
          <ul class="timeline">${timeline}</ul>
          <div class="detail__actions">
            ${isParticipant && this.activeLike(t) ? `<button type="button" class="btn-filter btn-filter--clear" data-life="arrange" data-id="${t.id}">${BorrowTx.i18n("sb_arrange_return")}</button>
              <button type="button" class="btn-filter btn-filter--clear" data-life="return" data-id="${t.id}">${me.id === t.borrowerId ? BorrowTx.i18n("sb_i_returned") : BorrowTx.i18n("sb_i_received_back")}</button>` : ""}
            ${isParticipant && t.status === BorrowTx.STATUS.READY ? `<button type="button" class="btn-filter btn-filter--done" data-life="handover" data-id="${t.id}">${me.id === t.ownerId ? BorrowTx.i18n("sb_i_handed") : BorrowTx.i18n("sb_i_received")}</button>` : ""}
            ${t.status === BorrowTx.STATUS.ACCEPTED && isParticipant && !(me.id === t.ownerId ? t.ownerConfirmedCollection : t.borrowerConfirmedCollection)
              ? `<button type="button" class="btn-primary btn-borrow-lg" data-life="collect" data-id="${t.id}">Confirm collection details</button>` : ""}
            ${["pending", "accepted"].includes(t.status) && isParticipant ? `<button type="button" class="btn-filter btn-filter--clear" data-life="chat" data-id="${t.id}">Open conversation</button>` : ""}
            ${t.status === BorrowTx.STATUS.PENDING && me.id === t.ownerId ? `<button type="button" class="btn-primary btn-borrow-lg" data-act="accept" data-id="${t.id}">${BorrowTx.i18n("sb_act_accept")}</button>` : ""}
          </div>
          <p class="detail__phase">Report Issue and ratings arrive in a later phase — not yet implemented.</p>
        </div>
      </div>`;
    modal.hidden = false;

    // wire lifecycle buttons inside the modal
    body.querySelectorAll("[data-life]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.dataset.id;
        const act = b.dataset.life;
        if (act === "handover") { this.confirmHandover(id); this.openTxnDetails(id); }
        else if (act === "return") { this.confirmReturn(id); }
        else if (act === "collect") { BorrowTx.confirmCollection(id); this.openTxnDetails(id); }
        else if (act === "arrange") { modal.hidden = true; this.openReturnArrangement(id); }
        else if (act === "extend") { modal.hidden = true; this.openExtensionForm(id); }
        else if (act === "reviewext") { modal.hidden = true; this.reviewExtensionModal(id, b.dataset.ext); }
        else if (act === "details") { this.openTxnDetails(id); }
        else if (act === "chat") {
          modal.hidden = true;
          const t2 = BorrowStore.findTxn(id);
          if (t2) {
            BorrowModule.hideViews();
            BorrowTx.showMessages();
            const conv = BorrowStore.getOrCreateConversation(t2.itemId, t2.borrowerId, t2.ownerId, t2.id, null);
            BorrowTx.openConversation(conv.id);
          }
        }
      });
    });
    body.querySelector('[data-act="accept"]')?.addEventListener("click", () => {
      BorrowTx.acceptTxn(b.querySelector('[data-act="accept"]').dataset.id);
      this.openTxnDetails(b.querySelector('[data-act="accept"]').dataset.id);
    });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  },

  reviewExtensionModal(txnId, extId) {
    const t = BorrowStore.findTxn(txnId);
    const ext = t && (t.extensions || []).find((x) => x.id === extId);
    if (!t || !ext) return;
    const modal = document.getElementById("extension-review-modal");
    const body = document.getElementById("extension-review-modal-body");
    if (modal && body) {
      body.innerHTML = `
        <h3 class="detail__name">Review extension</h3>
        <dl class="detail__specs">
          <div><dt>Item</dt><dd>${this.txnItemSnapshot(t).name}</dd></div>
          <div><dt>Original deadline</dt><dd>${new Date(ext.originalEndAt).toLocaleString()}</dd></div>
          <div><dt>Proposed deadline</dt><dd>${new Date(ext.newEndAt).toLocaleString()}</dd></div>
          <div><dt>Reason</dt><dd>${ext.reason || "—"}</dd></div>
          <div><dt>Requested</dt><dd>${new Date(ext.date).toLocaleString()}</dd></div>
        </dl>
        <div class="lend-actions">
          <button type="button" class="btn-filter btn-filter--clear" id="extrev-reject">${BorrowTx.i18n("sb_reject")}</button>
          <button type="button" class="btn-hero btn-hero--primary" id="extrev-approve">Approve extension</button>
        </div>`;
      modal.hidden = false;
      const close = () => { modal.hidden = true; };
      body.querySelector("#extrev-reject").addEventListener("click", () => { close(); this.reviewExtension(txnId, extId, false); });
      body.querySelector("#extrev-approve").addEventListener("click", () => { close(); this.reviewExtension(txnId, extId, true); });
      modal.addEventListener("click", (e) => { if (e.target === modal) close(); }, { once: true });
    }
  },

  /* After any lifecycle change: rerender everything + restart countdowns. */
  afterTxnChange(txnId) {
    BorrowTx.renderActivityPanels();
    BorrowTx.rerenderChatIfActive(txnId);
    BorrowModule.refreshCatalogue();
    this.startCountdowns();
    // persist a reload-safe state; nothing else needed
  },
};

/* Wire the lifecycle engine after DOM ready. */
document.addEventListener("DOMContentLoaded", () => {
  BorrowLife.init();
});

/* Extend BorrowTx.renderActivityPanels to include lifecycle rows/actions and
 * the Completed filter — done here to keep borrow-tx.js untouched by v2.4 UI. */
const _origRenderActivityPanels = BorrowTx.renderActivityPanels.bind(BorrowTx);
BorrowTx.renderActivityPanels = function () {
  const me = BorrowStore.currentUser();
  const data = BorrowStore.load();

  // status filter bar now includes lifecycle statuses
  const filterBar = document.getElementById("txn-filters");
  if (filterBar) {
    const filters = ["all", "pending", "accepted", "ready", "borrowed", "return_pending", "overdue", "returned", "rejected", "cancelled"];
    filterBar.innerHTML = filters.map((f) =>
      `<button type="button" class="store-filter ${BorrowTx.activeTxnFilter === f ? "is-active" : ""}" data-txn-filter="${f}">
        ${f === "all" ? t("sb_all_status") : BorrowTx.STATUS_LABEL[f] || f}</button>`).join("");
    filterBar.querySelectorAll("[data-txn-filter]").forEach((b) => {
      b.addEventListener("click", () => {
        BorrowTx.activeTxnFilter = b.dataset.txnFilter;
        BorrowLife.renderActivityPanels();
      });
    });
  }

  const matchesFilter = (t) => {
    const eff = BorrowTx.effectiveStatus(t);
    if (BorrowTx.activeTxnFilter === "all") return true;
    if (BorrowTx.activeTxnFilter === "overdue") return eff === "overdue";
    return t.status === BorrowTx.activeTxnFilter;
  };

  const cardHTML = (t, role) => {
    const item = BorrowStore.findItem(t.itemId);
    const otherId = role === "borrower" ? t.ownerId : t.borrowerId;
    const other = BorrowStore.userById(otherId) || { name: "—", rating: "—" };
    const eff = BorrowTx.effectiveStatus(t);
    const cls = BorrowTx.STATUS_CLASS[eff] || "muted";
    const badgeLabel = eff === "overdue" ? BorrowTx.i18n("sb_overdue_lbl") : BorrowTx.STATUS_LABEL[t.status];
    return `
      <article class="txn-card" data-txn="${t.id}">
        ${item ? `<img class="txn-card__photo" src="${BorrowModule.itemImage(item)}" alt="${item.name}">` : ""}
        <div class="txn-card__body">
          <div class="txn-card__head">
            <h3>${item ? item.name : "(deleted listing)"}</h3>
            <span class="txn-status txn-status--${cls}">${badgeLabel}</span>
          </div>
          <p class="txn-card__meta">${item ? [item.brand, item.model].filter(Boolean).join(" · ") : ""} · ${t.qty}×</p>
          <p class="txn-card__meta">${role === "borrower" ? "Owner" : "Borrower"}: ${other.name} · ★ ${other.rating}</p>
          <p class="txn-card__meta">📍 ${t.collectionLocation} · 🕒 ${new Date(t.startAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
             → due ${new Date(t.endAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
          ${BorrowLife.lifeRowHTML(t)}
          <div class="txn-card__actions">
            <button type="button" class="btn-filter btn-filter--clear" data-life="details" data-id="${t.id}">${BorrowTx.i18n("sb_act_details")}</button>
            <button type="button" class="btn-filter btn-filter--clear" data-txn-chat="${t.id}">${BorrowTx.i18n("sb_act_message")}</button>
            ${t.status === BorrowTx.STATUS.PENDING && role === "owner" ? `
              <button type="button" class="btn-filter btn-filter--done" data-txn-accept="${t.id}">${BorrowTx.i18n("sb_accept")}</button>
              <button type="button" class="btn-filter btn-filter--clear" data-txn-reject="${t.id}">${BorrowTx.i18n("sb_reject")}</button>` : ""}
            ${["pending"].includes(t.status) && role === "borrower" ? `<button type="button" class="btn-filter btn-filter--clear" data-txn-cancel="${t.id}">${BorrowTx.i18n("sb_req_cancel")}</button>` : ""}
            ${BorrowLife.lifeActionsHTML(t, role)}
          </div>
        </div>
      </article>`;
  };

  const borGrid = document.getElementById("borrowing-grid");
  if (borGrid) {
    const sent = data.txns.filter((t) => t.borrowerId === me.id && matchesFilter(t));
    borGrid.innerHTML = sent.length
      ? sent.map((t) => cardHTML(t, "borrower")).join("")
      : `<div class="grid-empty" style="grid-column:1/-1;">
           <p class="grid-empty__title">No borrowing records${BorrowTx.activeTxnFilter !== "all" ? " with this status" : ""}.</p>
           <p class="grid-empty__text">Find something in Browse (or Quick Borrow) and tap Borrow to send a request.</p>
         </div>`;
    BorrowLife.wireCards(borGrid);
    BorrowTx.wireTxnActions(borGrid);
  }

  const lendGrid = document.getElementById("lending-grid");
  if (lendGrid) {
    const received = data.txns.filter((t) => t.ownerId === me.id && matchesFilter(t));
    lendGrid.innerHTML = received.length
      ? received.map((t) => cardHTML(t, "owner")).join("")
      : `<div class="grid-empty" style="grid-column:1/-1;">
           <p class="grid-empty__title">No lending records${BorrowTx.activeTxnFilter !== "all" ? " with this status" : ""}.</p>
           <p class="grid-empty__text">When students request your listings, their requests appear here for approval.</p>
         </div>`;
    BorrowLife.wireCards(lendGrid);
    BorrowTx.wireTxnActions(lendGrid);
  }
  BorrowLife.startCountdowns();
};

BorrowLife.renderActivityPanels = BorrowTx.renderActivityPanels;

/* Wire lifecycle buttons + chat action extension. */
BorrowLife.wireCards = function (scope) {
  scope.querySelectorAll("[data-life]").forEach((b) => {
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = b.dataset.id;
      const act = b.dataset.life;
      if (act === "handover") BorrowLife.confirmHandover(id);
      else if (act === "return") BorrowLife.confirmReturn(id);
      else if (act === "arrange") BorrowLife.openReturnArrangement(id);
      else if (act === "extend") BorrowLife.openExtensionForm(id);
      else if (act === "reviewext") BorrowLife.reviewExtensionModal(id, b.dataset.ext);
      else if (act === "details") BorrowLife.openTxnDetails(id);
    });
  });
};

/* Extend chat actions with lifecycle buttons. */
const _origRenderChatPanel = BorrowTx.renderChatPanel.bind(BorrowTx);
BorrowTx.renderChatPanel = function (conv) {
  _origRenderChatPanel(conv);
  const panel = document.getElementById("chat-panel");
  if (!panel) return;
  const t = conv.txnId ? BorrowStore.findTxn(conv.txnId) : null;
  if (!t) return;
  const me = BorrowStore.currentUser();
  const role = t.borrowerId === me.id ? "borrower" : "owner";
  const actions = panel.querySelector("#chat-actions");
  if (!actions) return;
  const extra = [];
  if (t.status === BorrowTx.STATUS.READY) {
    const mine = role === "borrower" ? t.handoverBorrowerConfirmed : t.handoverOwnerConfirmed;
    if (!mine) extra.push(`<button type="button" class="btn-filter btn-filter--done" data-life="handover" data-id="${t.id}">${role === "owner" ? "Confirm Handover" : "Confirm Item Received"}</button>`);
  }
  if (BorrowLife.activeLike(t)) {
    if (role === "borrower" && t.status === BorrowTx.STATUS.BORROWED && !(t.extensions || []).some((x) => x.status === "pending")) {
      extra.push(`<button type="button" class="btn-filter btn-filter--clear" data-life="extend" data-id="${t.id}">${BorrowTx.i18n("sb_request_ext")}</button>`);
    }
    const pendingExt = (t.extensions || []).find((x) => x.status === "pending");
    if (role === "owner" && pendingExt) {
      extra.push(`<button type="button" class="btn-filter btn-filter--done" data-life="reviewext" data-id="${t.id}" data-ext="${pendingExt.id}">Review Extension</button>`);
    }
    extra.push(`<button type="button" class="btn-filter btn-filter--clear" data-life="arrange" data-id="${t.id}">${BorrowTx.i18n("sb_arrange_return")}</button>`);
    const mine = role === "borrower" ? t.returnBorrowerConfirmed : t.returnOwnerConfirmed;
    if (!mine) {
      extra.push(`<button type="button" class="btn-filter btn-filter--done" data-life="return" data-id="${t.id}">${role === "borrower" ? "Confirm Return" : "Confirm Item Received Back"}</button>`);
    }
  }
  extra.push(`<button type="button" class="btn-filter btn-filter--clear" data-life="details" data-id="${t.id}">${BorrowTx.i18n("sb_act_view_txn")}</button>`);
  actions.insertAdjacentHTML("beforeend", extra.join(""));
  BorrowLife.wireCards(actions);
};

/* Helper: rerender chat if the changed txn's conversation is open. */
BorrowTx.rerenderChatIfActive = function (txnId) {
  if (!BorrowTx.activeConvId) return;
  const conv = BorrowStore.load().conversations.find((c) => c.id === BorrowTx.activeConvId);
  if (conv && conv.txnId === txnId) BorrowTx.renderChatPanel(conv);
};

/* Helper: system message via existing conversation APIs (deduped by callers). */
BorrowTx.sysMsg = function (txnId, text) {
  const t = BorrowStore.findTxn(txnId);
  if (!t) return;
  const conv = BorrowStore.getOrCreateConversation(t.itemId, t.borrowerId, t.ownerId, t.id, null);
  BorrowStore.addMessage(conv.id, null, text);
};
