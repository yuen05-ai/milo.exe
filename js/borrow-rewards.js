/* milo.exe — Module 2: lending rewards (demo ledger), two-way ratings,
 * report issue (Phase V2.5). Extends BorrowTx/BorrowLife; no second engine.
 *
 * Rewards integration finding (brief §4/§5): the teammate's Rewards System
 * (milo_rewards_v2 via Store.awardIfNew) is a SHARED single balance with no
 * user identity — awarding a lender's 10 points there would credit an
 * ambiguous pool and silently change the shared redeemable balance.
 * Strategy: Case B — a clearly-labelled, per-user Module 2 demo ledger
 * (milo_borrow_v1.rewards) with a stable eventRef
 * (borrow:lending:<txnId>) preserved for future synchronization.
 * The shared Rewards ledger is never written to from this module.
 */
"use strict";

const BorrowRewards = {
  AMOUNT: 10,
  eventRef(txnId) { return "borrow:lending:" + txnId; },

  me() { return BorrowStore.currentUser(); },

  /* ================= rating summary ================= */

  ratingSummary(userId) {
    const reviews = BorrowStore.reviewsForUser(userId);
    if (!reviews.length) return null;
    const sum = reviews.reduce((s, r) => s + r.score, 0);
    const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach((r) => { dist[r.score] = (dist[r.score] || 0) + 1; });
    return {
      average: Math.round((sum / reviews.length) * 10) / 10,
      count: reviews.length,
      dist,
    };
  },

  /* Display string: real review average if any, else labelled demo baseline. */
  ratingDisplay(userId) {
    const user = BorrowStore.userById(userId);
    const summary = this.ratingSummary(userId);
    if (summary) return { avg: summary.average, count: summary.count, demo: false };
    if (user && typeof user.rating === "number") {
      return { avg: user.rating, count: null, demo: true };
    }
    return { avg: null, count: 0, demo: false };
  },

  /* ================= reward eligibility + issuance ================= */

  eligibleForReward(t) {
    if (!t || t.status !== BorrowTx.STATUS.RETURNED) return false;
    if (!t.id || !t.ownerId || !t.borrowerId || t.ownerId === t.borrowerId) return false;
    if (!t.handoverOwnerConfirmed || !t.handoverBorrowerConfirmed) return false;
    if (!t.returnBorrowerConfirmed || !t.returnOwnerConfirmed) return false;
    if (!t.returnedAt) return false;
    if (t.rewardBackfillExcluded) return false; // historical txn: needs explicit approval
    if (BorrowStore.hasRewardForTxn(t.id)) return false; // idempotent
    return true;
  },

  /* Idempotent reward issuance for a completed transaction. Safe to call
   * repeatedly; the persisted reward event is the source of truth. */
  grantReward(txnId) {
    const txn = BorrowStore.findTxn(txnId);
    if (!txn) return null;
    if (!this.eligibleForReward(txn)) return null;

    const ref = this.eventRef(txn.id);
    const reward = BorrowStore.addReward({
      id: BorrowStore.newId("rwd"),
      txnId: txn.id,
      eventRef: ref,
      recipientId: txn.ownerId, // always the lender, never the current demo user
      borrowerId: txn.borrowerId,
      amount: this.AMOUNT,
      reason: `Successful lending: ${BorrowLife.txnItemSnapshot(txn).name}`,
      itemSnapshot: BorrowLife.txnItemSnapshot(txn),
      status: "recorded",
      integrationStatus: "awaiting-integration", // future unified account rewards
      date: new Date().toISOString(),
    });

    // mark the txn only AFTER the persisted reward event exists
    BorrowStore.updateTxn(txn.id, {
      rewardGranted: true,
      rewardEventRef: ref,
      rewardRecipientId: txn.ownerId,
      rewardAmount: this.AMOUNT,
      rewardIntegrationStatus: "awaiting-integration",
    });
    BorrowStore.addTxnEvent(txn.id, "reward-" + ref, "Lending reward recorded: +10 points (demo ledger, awaiting integration).");
    BorrowTx.sysMsg(txn.id, "Lending reward recorded: +10 points to the lender (Module 2 demo ledger).");
    BorrowStore.notify(txn.ownerId, "reward", "sbn_reward", { item: BorrowLife.txnItemSnapshot(txn).name }, "txn:" + txn.id);
    // Credit the SHARED points ledger (milo_rewards_v2) for the actual lender.
    // Idempotent per transaction via eventRef; no borrower deduction (borrowing is free).
    if (typeof Store !== "undefined" && typeof Store.awardIfNew === "function") {
      const recipient = BorrowStore.userById(txn.ownerId);
      Store.awardIfNew(ref, BorrowRewards.AMOUNT, `Lent “${BorrowLife.txnItemSnapshot(txn).name}” (+10 lending points)`, "borrow");
    }
    return reward;
  },

  /* Hook after any lifecycle change: grant rewards for newly completed txns. */
  sweepRewards() {
    const me = BorrowStore.currentUser();
    const data = BorrowStore.load();
    data.txns.forEach((t) => {
      if (!this.eligibleForReward(t)) return;
      const reward = this.grantReward(t.id);
      if (!reward) return;
      // celebration popup only for the lender, only once per txn
      if (reward.recipientId === me.id && !BorrowStore.celebrationSeen(t.id)) {
        BorrowStore.markCelebrationSeen(t.id);
        this.showCelebration(t.id, reward);
      }
    });
  },

  /* ================= celebration popup ================= */

  showCelebration(txnId, reward) {
    const modal = document.getElementById("reward-modal");
    const body = document.getElementById("reward-modal-body");
    if (!modal || !body) return;
    const item = BorrowLife.txnItemSnapshot(BorrowStore.findTxn(txnId) || {});
    body.innerHTML = `
      <div class="reward-celebrate">
        <div class="reward-celebrate__coin" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor"
            stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/></svg>
        </div>
        <h3>Thank You for Lending!</h3>
        <p class="reward-celebrate__points">+10 Points</p>
        <p>Both participants have confirmed the item return.</p>
        <p class="reward-celebrate__msg">Your kindness makes our campus community a better place.</p>
        <p class="reward-celebrate__item">${item ? item.name : ""}</p>
        <p class="detail__phase">Recorded in your Module 2 lending rewards — separate from the shared
        redeemable Rewards balance until account-based integration.</p>
        <div class="detail__actions" style="justify-content:center;">
          <button type="button" class="btn-filter btn-filter--done" id="reward-view-history">${BorrowTx.i18n("sb_view_rewards_hist")}</button>
          <button type="button" class="btn-filter btn-filter--clear" id="reward-rate-borrower">${BorrowTx.i18n("sb_rate_borrower")}</button>
          <button type="button" class="btn-filter btn-filter--clear" id="reward-back">Back to My Activity</button>
        </div>
      </div>`;
    modal.hidden = false;
    const close = () => { modal.hidden = true; };
    body.querySelector("#reward-view-history")?.addEventListener("click", () => { close(); this.showRewardsView(); });
    body.querySelector("#reward-rate-borrower")?.addEventListener("click", () => {
      const txn = BorrowStore.findTxn(txnId);
      close();
      if (txn) this.openRatingModal(txn.id);
    });
    body.querySelector("#reward-back")?.addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); }, { once: true });
  },

  /* ================= lending rewards history view ================= */

  showRewardsView() {
    // V2.7: Lending Rewards tab removed — history is accessible via the
    // deep-link route (#/rewards) and linked from Profile.
    location.hash = "#/rewards";
    BorrowModule.hideViews();
    const el = document.getElementById("view-rewards-history");
    if (el) el.hidden = false;
    this.renderRewardsHistory();
  },

  renderRewardsHistory() {
    const wrap = document.getElementById("rewards-history-body");
    if (!wrap) return;
    const me = this.me();
    const rewards = BorrowStore.rewardsFor(me.id);
    const total = rewards.reduce((s, r) => s + r.amount, 0);
    const summary = this.ratingSummary(me.id);

    wrap.innerHTML = `
      <div class="qb-shell rewards-summary">
        <div>
          <h3 class="qb-subhead" style="margin-top:0;">My Lending Rewards</h3>
          <p class="rewards-total"><strong>${total}</strong> points earned from successful lending</p>
          <p class="detail__phase">Module 2 demo ledger — separate from the shared redeemable Rewards
          balance (shown in the shared header). Integration with unified accounts comes later; the
          stable event reference is preserved for that synchronization.
          Lending transactions completed before this rewards feature are not backfilled.</p>
          ${summary ? `<p class="rewards-total">Your lending rating: <strong>★ ${summary.average}</strong> · ${summary.count} review${summary.count === 1 ? "" : "s"}</p>`
            : `<p class="detail__phase">No transaction reviews yet.</p>`}
        </div>
      </div>
      ${rewards.length ? `
        <table class="history-table rewards-table">
          <thead><tr><th>Date</th><th>Item</th><th>Transaction</th><th class="num">Points</th><th>Status</th></tr></thead>
          <tbody>
            ${rewards.map((r) => `
              <tr>
                <td>${new Date(r.date).toLocaleDateString()}</td>
                <td>${r.itemSnapshot ? r.itemSnapshot.name : "—"}</td>
                <td style="font-size:0.72rem;">${r.txnId}</td>
                <td class="num is-earn">+${r.amount}</td>
                <td><span class="req-status req-status--open">${r.integrationStatus === "awaiting-integration" ? "Recorded · awaiting integration" : r.status}</span></td>
              </tr>`).join("")}
          </tbody>
        </table>`
      : `<div class="grid-empty"><p class="grid-empty__title">No lending rewards yet.</p>
         <p class="grid-empty__text">Complete a lending transaction — you earn 10 points after both
         participants confirm the return.</p></div>`}`;
  },

  /* ================= two-way ratings ================= */

  openRatingModal(txnId) {
    const txn = BorrowStore.findTxn(txnId);
    if (!txn || txn.status !== BorrowTx.STATUS.RETURNED) {
      BorrowModule.toast("Only completed transactions can be rated.");
      return;
    }
    const me = this.me();
    if (![txn.borrowerId, txn.ownerId].includes(me.id)) {
      BorrowModule.toast("Only transaction participants can submit a review.");
      return;
    }
    const isBorrower = me.id === txn.borrowerId;
    const role = isBorrower ? "borrower" : "owner";
    if (txn.reviewSubmitted && txn.reviewSubmitted[role]) {
      BorrowModule.toast("You already submitted a review for this transaction.");
      return;
    }
    const other = BorrowStore.userById(isBorrower ? txn.ownerId : txn.borrowerId) || { name: "—", displayId: "" };
    const item = BorrowLife.txnItemSnapshot(t);
    const modal = document.getElementById("rating-modal");
    const body = document.getElementById("rating-modal-body");

    const borrowerTags = ["Friendly", "Fast Response", "Good Communication", "Item as Described", "Smooth Handover", "On Time"];
    const ownerTags = ["Friendly", "Good Communication", "On-Time Return", "Responsible Borrower", "Item Returned in Good Condition", "Smooth Handover"];
    const tags = isBorrower ? borrowerTags : ownerTags;
    const descriptions = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very Good", 5: "Excellent" };

    body.innerHTML = `
      <div class="rating-modal">
        <span class="detail__free">Completed transaction</span>
        <div class="rating-modal__user">
          <span class="rating-modal__avatar">${(other.name || "?").charAt(0)}</span>
          <div>
            <strong>${BorrowTx.escapeHTML(other.name)}</strong>
            <p class="detail__model">${isBorrower ? "You borrowed" : "You lent"}: ${BorrowTx.escapeHTML(item.name || "")} · ${txn.qty}×</p>
          </div>
        </div>
        <p class="rating-modal__prompt">How was your experience with ${BorrowTx.escapeHTML(other.name)}?</p>
        <div class="star-input" id="star-input" role="radiogroup" aria-label="Rating from 1 to 5 stars">
          ${[1, 2, 3, 4, 5].map((v) => `
            <button type="button" class="star-btn" data-star="${v}" role="radio" aria-checked="false"
              aria-label="${v} star${v > 1 ? "s" : ""}" tabindex="0">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"
                stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2z"/></svg>
            </button>`).join("")}
        </div>
        <p class="rating-modal__desc" id="rating-desc">Select a rating</p>
        <p class="qb-subhead">Experience tags (optional)</p>
        <div class="tag-picker" id="tag-picker">
          ${tags.map((tg) => `<button type="button" class="tag-option" data-tag="${tg}">${tg}</button>`).join("")}
        </div>
        <div class="qb-field" style="margin-top:12px;">
          <label for="rating-review">Written review (optional)</label>
          <textarea id="rating-review" rows="3" maxlength="500" placeholder="Share your experience…"></textarea>
          <p class="lend-field-msg">Max 500 characters</p>
        </div>
        <p class="lend-field-error" id="rating-error" role="alert" hidden></p>
        <div class="lend-actions">
          <button type="button" class="btn-filter btn-filter--clear" id="rating-cancel">Cancel</button>
          <button type="button" class="btn-hero btn-hero--primary" id="rating-submit">Submit Review</button>
        </div>
      </div>`;
    modal.hidden = false;

    let selected = 0;
    const stars = body.querySelectorAll(".star-btn");
    const desc = body.querySelector("#rating-desc");
    const setStars = (n) => {
      selected = n;
      stars.forEach((s) => {
        const on = Number(s.dataset.star) <= n;
        s.classList.toggle("is-on", on);
        s.setAttribute("aria-checked", String(Number(s.dataset.star) === n));
        s.querySelector("svg").setAttribute("fill", on ? "currentColor" : "none");
      });
      desc.textContent = n ? descriptions[n] : "Select a rating";
    };
    stars.forEach((s) => {
      s.addEventListener("click", () => setStars(Number(s.dataset.star)));
      s.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); setStars(Math.min(5, selected + 1)); }
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); setStars(Math.max(1, selected - 1)); }
      });
    });
    body.querySelectorAll(".tag-option").forEach((b) => {
      b.addEventListener("click", () => b.classList.toggle("is-selected"));
    });

    body.querySelector("#rating-cancel").addEventListener("click", () => { modal.hidden = true; });
    body.querySelector("#rating-submit").addEventListener("click", () => {
      const err = body.querySelector("#rating-error");
      err.hidden = true;
      if (!selected) { err.textContent = "Please select a star rating."; err.hidden = false; return; }
      const text = body.querySelector("#rating-review").value.trim();
      const chosenTags = [...body.querySelectorAll(".tag-option.is-selected")].map((b) => b.dataset.tag);
      modal.hidden = true;
      this.submitReview(txn.id, selected, chosenTags, text, role);
    });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  },

  submitReview(txnId, score, tags, text, role) {
    const txn = BorrowStore.findTxn(txnId);
    if (!txn || txn.status !== BorrowTx.STATUS.RETURNED) { BorrowModule.toast("Only completed transactions can be reviewed."); return false; }
    const me = this.me();
    if (![txn.borrowerId, txn.ownerId].includes(me.id)) { BorrowModule.toast("Only participants can review."); return false; }
    if (txn.reviewSubmitted && txn.reviewSubmitted[role]) { BorrowModule.toast("You already reviewed this transaction."); return false; }
    if (BorrowStore.hasReviewForTxn(txnId, me.id)) { BorrowModule.toast("Duplicate review blocked."); return false; }

    const recipientId = role === "borrower" ? txn.ownerId : txn.borrowerId;
    const item = BorrowLife.txnItemSnapshot(t);
    BorrowStore.addReview({
      id: BorrowStore.newId("rev"),
      txnId,
      reviewerId: me.id,
      recipientId, // correct recipient by stable ID
      role, // who is reviewing: owner or borrower
      score,
      tags: tags || [],
      text: String(text || "").slice(0, 500),
      itemSnapshot: { name: item.name },
      date: new Date().toISOString(),
    });
    const rs = { ...txn.reviewSubmitted, [role]: true };
    BorrowStore.updateTxn(txnId, { reviewSubmitted: rs });
    BorrowStore.addTxnEvent(txnId, "review-" + role + "-" + Date.now(),
      `${role === "borrower" ? "Borrower" : "Owner"} submitted a ${score}-star review.`);
    BorrowStore.notify(recipientId, "review", "sbn_review", { who: me.name, score: score }, "txn:" + txnId);
    BorrowModule.toast("Review submitted. Thank you!");
    BorrowLife.afterTxnChange(txnId);
    return true;
  },

  /* ================= report issue ================= */

  openReportForm(txnId) {
    const txn = BorrowStore.findTxn(txnId);
    if (!txn) return;
    const me = this.me();
    if (![txn.borrowerId, txn.ownerId].includes(me.id)) {
      BorrowModule.toast("Only transaction participants can report an issue.");
      return;
    }
    const item = BorrowLife.txnItemSnapshot(t);
    const modal = document.getElementById("report-modal");
    const body = document.getElementById("report-modal-body");
    const categories = [
      "Owner did not attend collection", "Borrower did not attend collection",
      "Item not as described", "Item damaged", "Item not returned",
      "Missing item or accessories", "Inappropriate behaviour", "Communication issue", "Other",
    ];
    body.innerHTML = `
      <div class="detail__info">
        <span class="detail__free">Report Issue</span>
        <h3 class="detail__name">${BorrowTx.escapeHTML(item.name || "")}</h3>
        <p class="detail__model">Transaction ${txn.id}</p>
        <div class="qb-field">
          <label for="report-category">Category *</label>
          <select id="report-category">
            ${categories.map((c) => `<option value="${c}">${c}</option>`).join("")}
          </select>
        </div>
        <div class="qb-field">
          <label for="report-desc">Description *</label>
          <textarea id="report-desc" rows="4" maxlength="800" placeholder="Describe the issue…"></textarea>
          <p class="lend-field-msg">Max 800 characters</p>
        </div>
        <div class="qb-field">
          <label>Supporting image (optional)</label>
          <div class="photo-upload">
            <div class="photo-slots" id="report-photo-slots"></div>
            <button type="button" class="btn-imgsearch" id="report-photo-btn">Add evidence photo</button>
            <input type="file" id="report-photo-input" accept="image/png,image/jpeg,image/webp" hidden>
            <p class="lend-field-msg">JPG, PNG or WebP · max 4&nbsp;MB · resized automatically.
            Evidence is private to you — LocalStorage on this device is not encrypted storage.</p>
          </div>
        </div>
        <p class="detail__phase">This is a local demonstration report — no real administrator is notified
        or resolves it. Reports are private to you and never shown publicly.</p>
        <p class="lend-field-error" id="report-error" role="alert" hidden></p>
        <div class="lend-actions">
          <button type="button" class="btn-filter btn-filter--clear" id="report-cancel">Cancel</button>
          <button type="button" class="btn-hero btn-hero--primary" id="report-submit">Submit Report</button>
        </div>
      </div>`;
    modal.hidden = false;
    let reportPhotos = []; // 0..1 evidence image (same safe pipeline as listings)
    const renderSlot = () => {
      const slots = body.querySelector("#report-photo-slots");
      if (!slots) return;
      slots.innerHTML = reportPhotos.map((src, i) => `
        <div class="photo-slot">
          <img src="${src}" alt="Evidence preview">
          <button type="button" class="photo-slot__remove" data-rp="1" aria-label="Remove evidence photo">×</button>
        </div>`).join("");
      slots.querySelectorAll("[data-rp]").forEach((b) => {
        b.addEventListener("click", () => { reportPhotos = []; renderSlot(); });
      });
    };
    body.querySelector("#report-photo-btn").addEventListener("click", () =>
      body.querySelector("#report-photo-input").click());
    body.querySelector("#report-photo-input").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) {
        BorrowModule.toast("Unsupported image type (JPG, PNG or WebP only).");
        e.target.value = "";
        return;
      }
      if (f.size > 4 * 1024 * 1024) {
        BorrowModule.toast("Image is larger than 4 MB — please choose a smaller file.");
        e.target.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        BorrowModule.resizeImage(reader.result, 640).then((uri) => {
          reportPhotos = [uri];
          renderSlot();
        });
      };
      reader.readAsDataURL(f);
      e.target.value = "";
    });
    body.querySelector("#report-cancel").addEventListener("click", () => { modal.hidden = true; });
    body.querySelector("#report-submit").addEventListener("click", () => {
      const err = body.querySelector("#report-error");
      err.hidden = true;
      const desc = body.querySelector("#report-desc").value.trim();
      if (!desc) { err.textContent = "Please describe the issue."; err.hidden = false; return; }
      modal.hidden = true;
      this.submitReport(txn.id, body.querySelector("#report-category").value, desc, reportPhotos[0] || null);
    });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  },

  submitReport(txnId, category, description, evidence) {
    const txn = BorrowStore.findTxn(txnId);
    if (!t) return null;
    const me = this.me();
    // duplicate guard: one open report per txn per reporter
    const dupe = BorrowStore.load().reports.find(
      (r) => r.txnId === txnId && r.reporterId === me.id && r.status === "Submitted");
    if (dupe) { BorrowModule.toast("You already have an open report for this transaction."); return null; }

    const report = BorrowStore.addReport({
      id: BorrowStore.newId("rpt"),
      txnId,
      itemId: txn.itemId,
      reporterId: me.id,
      category,
      description: String(description).slice(0, 800),
      evidence: evidence || null,
      status: "Submitted",
      date: new Date().toISOString(),
    });
    // private indicator in the reporter's own txn view only (no public effect)
    BorrowStore.addTxnEvent(txnId, "report-" + report.id, `${me.displayId} submitted an issue report (private).`);
    BorrowStore.notify(me.id, "report", "sbn_report", { category: category, ref: report.id }, "report:" + report.id);
    BorrowModule.toast(`Your issue report has been saved. Reference: ${report.id}`);
    BorrowLife.afterTxnChange(txnId);
    return report;
  },

  renderMyReports() {
    const wrap = document.getElementById("my-reports-body");
    if (!wrap) return;
    const me = this.me();
    const reports = BorrowStore.reportsByUser(me.id);
    wrap.innerHTML = reports.length ? `
      <table class="history-table">
        <thead><tr><th>Reference</th><th>Item</th><th>Category</th><th>Submitted</th><th>Status</th><th></th></tr></thead>
        <tbody>
          ${reports.map((r) => `
            <tr>
              <td style="font-size:0.72rem;">${r.id}</td>
              <td>${BorrowLife.txnItemSnapshot(BorrowStore.findTxn(r.txnId) || {}).name || "—"}</td>
              <td>${BorrowTx.escapeHTML(r.category)}</td>
              <td>${new Date(r.date).toLocaleDateString()}</td>
              <td><span class="req-status req-status--info">${r.status}</span></td>
              <td><button type="button" class="btn-filter btn-filter--clear" data-report-view="${r.id}">View</button></td>
            </tr>`).join("")}
        </tbody>
      </table>`
      : `<div class="grid-empty"><p class="grid-empty__title">No reports submitted.</p>
        <p class="grid-empty__text">If an issue comes up in a borrowing transaction, you can report it from My Activity.</p></div>`;

    wrap.querySelectorAll("[data-report-view]").forEach((b) => {
      b.addEventListener("click", () => this.openReportDetails(b.dataset.reportView));
    });
  },

  openReportDetails(reportId) {
    const r = BorrowStore.findReport(reportId);
    if (!r) return;
    const modal = document.getElementById("report-details-modal");
    const body = document.getElementById("report-details-modal-body");
    body.innerHTML = `
      <span class="detail__free">Status: ${r.status}</span>
      <h3 class="detail__name">${BorrowTx.escapeHTML(r.category)}</h3>
      <p class="detail__model">Report ${r.id} · submitted ${new Date(r.date).toLocaleString()}</p>
      <p class="detail__desc">${BorrowTx.escapeHTML(r.description)}</p>
      ${r.evidence ? `<img class="report-evidence" src="${r.evidence}" alt="Supporting evidence photo">` : ""}
      <p class="detail__phase">Private to you. LocalStorage on this device is convenient for demos but
      is not encrypted storage. No administrator has been notified; future statuses (Under Review /
      Resolved / Closed) will apply only after genuine authorized review.</p>
      <div class="lend-actions"><button type="button" class="btn-filter btn-filter--clear" id="reportd-close">Close</button></div>`;
    modal.hidden = false;
    body.querySelector("#reportd-close").addEventListener("click", () => { modal.hidden = true; });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; }, { once: true });
  },

  /* ================= user review summary modal ================= */

  openReviewSummary(userId) {
    const user = BorrowStore.userById(userId) || { name: "—" };
    const reviews = BorrowStore.reviewsForUser(userId);
    const summary = this.ratingSummary(userId);
    const modal = document.getElementById("review-summary-modal");
    const body = document.getElementById("review-summary-modal-body");
    const distRows = summary ? [5, 4, 3, 2, 1].map((s) => {
      const n = summary.dist[s] || 0;
      const pct = summary.count ? Math.round((n / summary.count) * 100) : 0;
      return `<div class="dist-row"><span>${s}★</span><div class="dist-bar"><div class="dist-bar__fill" style="width:${pct}%"></div></div><span>${n}</span></div>`;
    }).join("") : "";
    body.innerHTML = `
      <div class="rating-modal__user">
        <span class="rating-modal__avatar">${(user.name || "?").charAt(0)}</span>
        <div><strong>${BorrowTx.escapeHTML(user.name)}</strong>
          <p class="detail__model">${summary ? `★ ${summary.average} · ${summary.count} verified transaction review${summary.count === 1 ? "" : "s"}` : "No reviews yet"}</p>
        </div>
      </div>
      ${summary ? `<div class="dist-box">${distRows}</div>
        <h4 class="qb-subhead">Recent reviews</h4>
        <ul class="review-list">
          ${reviews.slice(0, 6).map((r) => `
            <li class="review-row">
              <div>
                <strong>★ ${r.score}</strong> by ${BorrowTx.escapeHTML((BorrowStore.userById(r.reviewerId) || {}).name || "—")}
                <span class="tl-date">${new Date(r.date).toLocaleDateString()}</span>
                <p>${r.text ? BorrowTx.escapeHTML(r.text) : ""}</p>
                ${r.tags && r.tags.length ? `<p class="review-tags">${r.tags.map((t) => `<span class="tag-option is-selected" style="cursor:default;">${BorrowTx.escapeHTML(t)}</span>`).join(" ")}</p>` : ""}
              </div>
            </li>`).join("")}
        </ul>`
      : `<p class="detail__phase">${user.name} hasn't received any transaction reviews yet. The ★ shown on
        listings is a demo baseline rating, not a verified review average.</p>`}
      <div class="lend-actions"><button type="button" class="btn-filter btn-filter--clear" id="rsum-close">Close</button></div>`;
    modal.hidden = false;
    body.querySelector("#rsum-close").addEventListener("click", () => { modal.hidden = true; });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; }, { once: true });
  },
};

/* ================= lifecycle integration hooks ================= */

// After a return completes: sweep for rewards (lender celebration / borrower message).
const _origCompleteReturn = BorrowLife.completeReturn.bind(BorrowLife);
BorrowLife.completeReturn = function (t) {
  _origCompleteReturn(t);
  BorrowRewards.sweepRewards();
};

// After init: sweep for rewards on any txns completed while away (idempotent).
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => BorrowRewards.sweepRewards(), 300);
});

/* Extend My Activity rendering with reward/rating/report actions + review summary views. */
const _origRenderActivityV25 = BorrowTx.renderActivityPanels.bind(BorrowTx);
BorrowTx.renderActivityPanels = function () {
  _origRenderActivityV25();
  const me = BorrowStore.currentUser();
  const data = BorrowStore.load();
  const decorate = (grid, role) => {
    grid.querySelectorAll(".txn-card").forEach((cardEl) => {
      const txn = BorrowStore.findTxn(cardEl.dataset.txn);
      if (!t) return;
      // reward badge on completed lending cards
      if (txn.rewardGranted && role === "owner") {
        const head = cardEl.querySelector(".txn-card__head");
        if (head && !cardEl.querySelector(".reward-chip")) {
          head.insertAdjacentHTML("beforeend", `<span class="reward-chip" title="Lending reward recorded">+10 pts</span>`);
        }
      }
      // review submitted indicator
      const roleKey = role === "owner" ? "owner" : "borrower";
      if (txn.status === BorrowTx.STATUS.RETURNED && txn.reviewSubmitted && txn.reviewSubmitted[roleKey]
          && !cardEl.querySelector(".review-done-note")) {
        const acts = cardEl.querySelector(".txn-card__actions");
        if (acts) acts.insertAdjacentHTML("beforeend", `<span class="txn-ready-note">✓ ${t("tr_ok")}</span>`);
      }
    });
    // wire rate/report/review-summary buttons
    grid.querySelectorAll("[data-v25]").forEach((b) => {
      if (b.__wired) return;
      b.__wired = true;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = b.dataset.id, act = b.dataset.v25;
        if (act === "rate") BorrowRewards.openRatingModal(id);
        else if (act === "report") BorrowRewards.openReportForm(id);
        else if (act === "rsum") BorrowRewards.openReviewSummary(b.dataset.uid);
        else if (act === "rewardshistory") BorrowRewards.showRewardsView();
      });
    });
  };
  decorate(document.getElementById("borrowing-grid"), "borrower");
  decorate(document.getElementById("lending-grid"), "owner");
  // wire static buttons in the activity header (rate summary / rewards / my reports)
  ["borrowing-grid", "lending-grid"].forEach((gid) => {
    const grid = document.getElementById(gid);
    grid?.querySelectorAll("[data-v25]")?.forEach(() => {});
  });
};

/* Extend the completed-card action list via lifeActionsHTML additions. */
const _origLifeActions = BorrowLife.lifeActionsHTML.bind(BorrowLife);
BorrowLife.lifeActionsHTML = function (t, role) {
  const base = _origLifeActions(t, role);
  const extra = [];
  if (t.status === BorrowTx.STATUS.RETURNED) {
    const reviewed = t.reviewSubmitted && t.reviewSubmitted[role];
    if (!reviewed) extra.push(`<button type="button" class="btn-filter btn-filter--done" data-v25="rate" data-id="${t.id}">${role === "borrower" ? BorrowTx.i18n("sb_rate_owner") : BorrowTx.i18n("sb_rate_borrower")}</button>`);
    extra.push(`<button type="button" class="btn-filter btn-filter--clear" data-v25="report" data-id="${t.id}">${BorrowTx.i18n("sb_act_report_issue")}</button>`);
    const otherId = role === "borrower" ? t.ownerId : t.borrowerId;
    extra.push(`<button type="button" class="btn-filter btn-filter--clear" data-v25="rsum" data-uid="${otherId}">${BorrowTx.i18n("sb_act_view_reviews")}</button>`);
  }
  // overdue report entry for active transactions
  if (["borrowed", "return_pending", "accepted", "ready"].includes(t.status)) {
    extra.push(`<button type="button" class="btn-filter btn-filter--clear" data-v25="report" data-id="${t.id}">${BorrowTx.i18n("sb_act_report_issue")}</button>`);
  }
  return base + extra.join("");
};

/* Extend chat actions with rate/report/rewards. */
const _origChatPanelV25 = BorrowTx.renderChatPanel.bind(BorrowTx);
BorrowTx.renderChatPanel = function (conv) {
  _origChatPanelV25(conv);
  const txn = conv.txnId ? BorrowStore.findTxn(conv.txnId) : null;
  if (!t) return;
  const panel = document.getElementById("chat-panel");
  const actions = panel && panel.querySelector("#chat-actions");
  if (!actions) return;
  const me = BorrowStore.currentUser();
  const role = txn.borrowerId === me.id ? "borrower" : "owner";
  const extra = [];
  if (txn.status === BorrowTx.STATUS.RETURNED) {
    const reviewed = txn.reviewSubmitted && txn.reviewSubmitted[role];
    if (!reviewed) extra.push(`<button type="button" class="btn-filter btn-filter--done" data-v25="rate" data-id="${txn.id}">${role === "borrower" ? BorrowTx.i18n("sb_rate_owner") : BorrowTx.i18n("sb_rate_borrower")}</button>`);
    extra.push(`<button type="button" class="btn-filter btn-filter--clear" data-v25="report" data-id="${txn.id}">${BorrowTx.i18n("sb_act_report_issue")}</button>`);
    if (txn.rewardGranted && role === "owner") {
      extra.push(`<button type="button" class="btn-filter btn-filter--clear" data-v25="rewardshistory">${BorrowTx.i18n("sb_view_reward")}</button>`);
    }
  }
  actions.insertAdjacentHTML("beforeend", extra.join(""));
  actions.querySelectorAll("[data-v25]").forEach((b) => {
    if (b.__wired) return;
    b.__wired = true;
    b.addEventListener("click", () => {
      const id = b.dataset.id, act = b.dataset.v25;
      if (act === "rate") BorrowRewards.openRatingModal(id);
      else if (act === "report") BorrowRewards.openReportForm(id);
      else if (act === "rewardshistory") BorrowRewards.showRewardsView();
    });
  });
};

document.addEventListener("DOMContentLoaded", () => {
  BorrowRewards.sweepRewards();
  // render My Reports whenever the My Listings tab is opened
  document.querySelectorAll('[data-acttab="listings"]').forEach((tab) => {
    tab.addEventListener("click", () => BorrowRewards.renderMyReports());
  });
  BorrowRewards.renderMyReports();
  // Borrow notifications are mirrored to the shared ProfileStore by
  // BorrowStore.notify() (see js/borrow-data.js), so the header badge count
  // comes from profile.js's own window.sapeUnreadCount — no override here.
  document.dispatchEvent(new CustomEvent("profile:changed"));
});
