function renderActivity() {
  const wrap = document.getElementById("pview-activity");
  if (!wrap) return;
  const me = Account.current();
  if (!me) { wrap.innerHTML = `<p class="tx-empty">${t("pf_signin_activity")}</p>`; return; }
  const a = ProfileStore.activity(me.email);

  // Item display name: structured nameKey (translated) or plain-text name.
  const itemName = (x) => actText(x.nameKey ? { msgKey: x.nameKey } : (x.name || x.item || ""));

  // Per-row icon emoji from the item's semantic state.
  function actRowIcon(x) {
    const key = x.statusKey || "";
    if (key === "st_returned") return "✅";
    if (key === "st_searching") return "🔎";
    if (key === "st_lent_due" || key === "st_borrowing_due") return "📦";
    if (key === "st_waiting_reply") return "⏳";
    if (x.due) return "⏰";
    return "📄";
  }

  // Status pill colour by semantic state (green done, indigo info,
  // blue in-progress, amber waiting, grey deadline).
  function actStatusTone(x) {
    const key = x.statusKey || "";
    if (key === "st_returned") return "ok";
    if (key === "st_searching") return "info";
    if (key === "st_lent_due" || key === "st_borrowing_due") return "prog";
    if (key === "st_waiting_reply") return "wait";
    return "muted";
  }

  // Which of the three tabs a record belongs to.
  function actBucket(x) {
    const key = x.statusKey || "";
    if (key === "st_waiting_reply" || key === "st_pending") return "borrowing";
    if (key === "st_lent_due") return "lending";
    return "borrowing";
  }

  // Map a record's semantic state to one of the nine filter chips.
  function actFilter(x) {
    const key = x.statusKey || "";
    if (key === "st_waiting_reply") return "pending";
    if (key === "st_returned") return "returned";
    if (key === "st_lent_due" || key === "st_borrowing_due") return "borrowed";
    return "all";
  }

  const state = { tab: "borrowing", filter: "all" };

  const statusLabelMap = {
    pending: actLabel("sb_st_pending", "Pending"),
    accepted: actLabel("sb_st_accepted", "Accepted"),
    ready: actLabel("sb_st_ready", "Ready for Collection"),
    borrowed: actLabel("sb_st_borrowed", "Currently Borrowed"),
    return_pending: actLabel("sb_st_return_pending", "Return Pending"),
    returned: actLabel("sb_st_returned", "Returned / Completed"),
    overdue: actLabel("sb_st_overdue", "Overdue"),
    rejected: actLabel("sb_st_rejected", "Rejected"),
    cancelled: actLabel("sb_st_cancelled", "Cancelled"),
  };
  const FILTERS = [
    ["all", "All"], ["pending", "Pending"], ["accepted", "Accepted"],
    ["ready", "Ready for Collection"], ["borrowed", "Currently Borrowed"],
    ["return_pending", "Return Pending"], ["overdue", "Overdue"],
    ["returned", "Returned / Completed"], ["rejected", "Rejected"],
    ["cancelled", "Cancelled"],
  ];

  function recordsFor() {
    const pool = state.tab === "lending" ? a.lending
               : state.tab === "listings" ? a.lostItems
               : a.borrowing.concat(a.pendingRequests);
    return state.filter === "all" ? pool
      : pool.filter((x) => actFilter(x) === state.filter);
  }

  function rowHTML(x) {
    const statusKey = (x.statusKey || "").replace("st_", "");
    const label = statusLabelMap[statusKey]
      || actText(x.statusKey ? { msgKey: x.statusKey, params: x.params }
      : (x.reasonKey ? { msgKey: x.reasonKey, params: x.params } : (x.status || x.reason || "")));
    return `
      <li class="act-row">
        <span class="act-row__icon">${actRowIcon(x)}</span>
        <div class="act-row__main">
          <p class="act-row__name">${esc(itemName(x))}</p>
          <p class="act-row__date">${esc(x.date || x.due || "")}</p>
        </div>
        ${label ? `<span class="act-row__status act-row__status--${actStatusTone(x)}">${esc(label)}</span>` : ""}
        ${x.link ? `<a class="act-row__link" href="${x.link}">${esc(t("nt_open"))} →</a>` : ""}
      </li>`;
  }

  function render() {
    const items = recordsFor();
    const emptyText = state.tab === "lending" ? actLabel("act_lending_empty", "You haven't lent anything yet.")
      : state.tab === "listings" ? actLabel("act_lost_empty", "No listings yet.")
      : actLabel("act_borrowing_empty", "Find something in Browse (or Quick Borrow) and tap Borrow to send a request.");
    wrap.innerHTML = `
      <div class="ma-head">
        <div>
          <h2 class="ma-title">${esc(t("act_page_title") || "My Activity")}</h2>
          <p class="ma-sub">Borrowing, lending and your listings — all in one place.</p>
        </div>
        <a class="btn-primary ma-lend-btn" href="quick-borrow.html#/lend">+ Lend an Item</a>
      </div>
      <div class="ma-tabs" role="tablist">
        ${[["borrowing", actLabel("act_borrowing", "My Borrowing")],
           ["lending", actLabel("act_lending", "My Lending")],
           ["listings", actLabel("act_lost", "My Listings")]]
          .map(([k, lbl]) => `<button type="button" class="ma-tab${state.tab === k ? " is-active" : ""}" data-ma-tab="${k}">${esc(lbl)}</button>`).join("")}
      </div>
      <div class="ma-filters" role="tablist">
        ${FILTERS.map(([k, lbl]) => `<button type="button" class="ma-chip${state.filter === k ? " is-active" : ""}" data-ma-filter="${k}">${esc(lbl)}</button>`).join("")}
      </div>
      <section class="card ma-card">
        <ul class="act-list">
          ${items.length ? items.map(rowHTML).join("")
            : `<li class="ma-empty"><strong>No ${state.tab === "lending" ? "lending" : state.tab === "listings" ? "listing" : "borrowing"} records.</strong><br>${esc(emptyText)}</li>`}
        </ul>
      </section>`;

    wrap.querySelectorAll("[data-ma-tab]").forEach((b) =>
      b.addEventListener("click", () => { state.tab = b.dataset.maTab; state.filter = "all"; render(); }));
    wrap.querySelectorAll("[data-ma-filter]").forEach((b) =>
      b.addEventListener("click", () => { state.filter = b.dataset.maFilter; render(); }));
  }

  render();
}

  // Status pill colour by semantic state (green done, indigo info,
  // blue in-progress, amber waiting, grey deadline).
  function actStatusTone(x) {
    const key = x.statusKey || "";
    if (key === "st_returned") return "ok";
    if (key === "st_searching") return "info";
    if (key === "st_lent_due" || key === "st_borrowing_due") return "prog";
    if (key === "st_waiting_reply") return "wait";
    return "muted";
  }

  const section = (title, items, tone, emptyText, linkLabel) => `
    <section class="card act-card">
      <div class="card__head">
        <h2 class="card__title act-card__title">${title}</h2>
      </div>
      <ul class="act-list">
        ${items.length ? items.map((x) => `
          <li class="act-row">
            <span class="act-row__icon">${actRowIcon(x)}</span>
            <div class="act-row__main">
              <p class="act-row__name">${esc(itemName(x))}</p>
              <p class="act-row__date">${esc(x.date || x.due || "")}</p>
            </div>
            ${(x.statusKey || x.reasonKey || x.status || x.reason)
              ? `<span class="act-row__status act-row__status--${actStatusTone(x)}">${esc(actText(x.statusKey ? { msgKey: x.statusKey, params: x.params } : (x.reasonKey ? { msgKey: x.reasonKey, params: x.params } : (x.status || x.reason))))}</span>` : ""}
            ${x.link ? `<a class="act-row__link" href="${x.link}">${linkLabel || t("nt_open")} →</a>` : ""}
          </li>`).join("")
        : `<li class="act-empty">${emptyText}</li>`}
      </ul>
    </section>`;

  wrap.innerHTML = `
    <p class="activity-demo-note">${t("act_demo_note")}</p>
    <div class="checkin-grid">
      ${section(t("act_lost"), a.lostItems, null, t("act_lost_empty"))}
      ${section(t("act_ai"), a.aiMatches, null, t("act_ai_empty"))}
    </div>
    <div class="checkin-grid">
      ${section(t("act_lending"), a.lending, null, t("act_lending_empty"))}
      ${section(t("act_borrowing"), a.borrowing, null, t("act_borrowing_empty"))}
    </div>
    <div class="checkin-grid">
      ${section(t("act_pending"), a.pendingRequests, null, t("act_pending_empty"))}
      ${section(t("act_deadlines"), a.deadlines, null, t("act_deadlines_empty"), t("act_view"))}
    </div>`;
}


