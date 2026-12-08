/* milo.exe — QB Date/Time Picker (Module 2)
 * Replaces native datetime-local inputs with a styled two-card picker
 * (calendar card + clock card) matching the design mock.
 *
 * Usage: QBDatetime.replace(inputEl) turns a datetime-local input into a
 * styled button + dropdown. The original input stays in the DOM (hidden) so
 * existing form logic (values, validation, .value reads) keeps working —
 * the picker mirrors every change back to it.
 *
 * Global singleton: only one picker dropdown is open at a time.
 */
"use strict";

const QBDatetime = (() => {
  const MONTHS = ["January","February","March","April","May","June",
    "July","August","September","October","November","December"];
  const DOW = ["Su","Mo","Tu","We","Th","Fr","Sa"];
  const HOURS12 = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
  const MINS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
  const MERI = ["AM", "PM"];

  let openPicker = null;
  let outsideHandler = null;
  let reposition = null;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function fmtDisplay(d) {
    if (!d) return "";
    const date = d.toLocaleDateString([], { day: "2-digit", month: "2-digit", year: "numeric" });
    let h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
    const meri = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${date} ${String(h).padStart(2, "0")}:${m} ${meri}`;
  }

  function toLocalInputValue(d) {
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function closeOpen() {
    if (openPicker) {
      openPicker.panel.hidden = true;
      document.removeEventListener("mousedown", outsideHandler, true);
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
      openPicker = null;
      outsideHandler = null;
      reposition = null;
    }
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeOpen();
  });

  function replace(input) {
    if (!input || input.dataset.dtpReady) return;
    input.dataset.dtpReady = "1";
    input.hidden = true;

    const wrap = document.createElement("div");
    wrap.className = "qb-dtp";
    const label = document.querySelector(`label[for="${input.id}"]`);
    const title = label ? label.textContent : "Select Date & Time";
    if (label) label.setAttribute("for", input.id + "-dtp-btn");

    wrap.innerHTML = `
      <button type="button" class="qb-dtp__field" id="${input.id}-dtp-btn">
        <span class="qb-dtp__value"></span>
        <svg class="qb-dtp__cal-icon" viewBox="0 0 24 24" width="18" height="18" fill="none"
          stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
      </button>
      <div class="qb-dtp__panel" hidden>
        <div class="qb-dtp__card">
          <div class="qb-dtp__card-head">
            <svg class="qb-dtp__burger" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
            <span class="qb-dtp__card-title">Select Date</span>
            <svg class="qb-dtp__head-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
          </div>
          <div class="qb-dtp__cal-nav">
            <button type="button" data-dtp-prev>&lt;</button>
            <span class="qb-dtp__cal-label"></span>
            <button type="button" data-dtp-next>&gt;</button>
          </div>
          <div class="qb-dtp__cal-grid"></div>
          <div class="qb-dtp__cal-actions">
            <button type="button" data-dtp-clear>Clear</button>
            <button type="button" data-dtp-today>Today</button>
          </div>
        </div>
        <div class="qb-dtp__card">
          <div class="qb-dtp__card-head">
            <svg class="qb-dtp__burger" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
            <span class="qb-dtp__card-title">Set Time</span>
            <svg class="qb-dtp__head-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          </div>
          <svg class="qb-dtp__clock" data-dtp-clock viewBox="0 0 150 150" aria-hidden="true"></svg>
          <div class="qb-dtp__time-row">
            <select data-dtp-hour>${HOURS12.map((h) => `<option>${h}</option>`).join("")}</select>
            <select data-dtp-min>${MINS.map((m) => `<option>${m}</option>`).join("")}</select>
            <select data-dtp-mer>${MERI.map((m) => `<option>${m}</option>`).join("")}</select>
          </div>
          <div class="qb-dtp__card-actions">
            <button type="button" class="qb-dtp__primary" data-dtp-set>Set Time</button>
            <button type="button" class="qb-dtp__link" data-dtp-cancel>Cancel</button>
          </div>
        </div>
      </div>`;

    input.parentNode.insertBefore(wrap, input);

    const btn = wrap.querySelector(".qb-dtp__field");
    const valueEl = wrap.querySelector(".qb-dtp__value");
    const panel = wrap.querySelector(".qb-dtp__panel");
    const grid = wrap.querySelector(".qb-dtp__cal-grid");
    const calLabel = wrap.querySelector(".qb-dtp__cal-label");
    const hourSel = wrap.querySelector("[data-dtp-hour]");
    const minSel = wrap.querySelector("[data-dtp-min]");
    const merSel = wrap.querySelector("[data-dtp-mer]");
    const clockSvg = wrap.querySelector("[data-dtp-clock]");

    let viewYear, viewMonth;

    function readValue() { return input.value ? new Date(input.value) : null; }

    function syncFromInput() {
      const d = readValue();
      valueEl.textContent = d ? fmtDisplay(d) : "Select date & time";
      if (d) {
        viewYear = d.getFullYear();
        viewMonth = d.getMonth();
        hourSel.value = String((d.getHours() % 12) || 12).padStart(2, "0");
        minSel.value = String(d.getMinutes()).padStart(2, "0");
        merSel.value = d.getHours() >= 12 ? "PM" : "AM";
      } else {
        const now = new Date();
        viewYear = now.getFullYear();
        viewMonth = now.getMonth();
        hourSel.value = "09"; minSel.value = "00"; merSel.value = "AM";
      }
      renderCalendar();
      renderClock(d);
    }

    function renderCalendar() {
      calLabel.textContent = `${MONTHS[viewMonth]}, ${viewYear}`;
      const first = new Date(viewYear, viewMonth, 1);
      const start = new Date(first);
      start.setDate(1 - first.getDay());
      const today = new Date();
      const sel = readValue();
      const selKey = sel ? sel.toDateString() : null;
      let html = DOW.map((d) => `<span class="qb-dtp__dow">${d}</span>`).join("");
      for (let i = 0; i < 42; i++) {
        const dt = new Date(start);
        dt.setDate(start.getDate() + i);
        const out = dt.getMonth() !== viewMonth;
        const cls = ["qb-dtp__day"];
        if (out) cls.push("is-out");
        if (dt.toDateString() === today.toDateString()) cls.push("is-today");
        if (selKey && dt.toDateString() === selKey) cls.push("is-selected");
        html += `<button type="button" class="${cls.join(" ")}" data-dtp-day="${toLocalInputValue(dt).slice(0, 10)}">${dt.getDate()}</button>`;
      }
      grid.innerHTML = html;
    }

    function renderClock(d) {
      const hr = d ? d.getHours() % 12 : Number(hourSel.value) % 12;
      const mn = d ? d.getMinutes() : Number(minSel.value);
      const mer = d ? (d.getHours() >= 12 ? "PM" : "AM") : merSel.value;
      const hAng = ((hr + mn / 60) / 12) * 360 - 90;
      const mAng = (mn / 60) * 360 - 90;
      const hRad = (a) => (a * Math.PI) / 180;
      const hx = 75 + 34 * Math.cos(hRad(hAng));
      const hy = 75 + 34 * Math.sin(hRad(hAng));
      const mx = 75 + 50 * Math.cos(hRad(mAng));
      const my = 75 + 50 * Math.sin(hRad(mAng));
      const ticks = [];
      for (let i = 0; i < 12; i++) {
        const a = hRad((i / 12) * 360 - 90);
        ticks.push(`<line x1="${75 + 62 * Math.cos(a)}" y1="${75 + 62 * Math.sin(a)}"
          x2="${75 + 66 * Math.cos(a)}" y2="${75 + 66 * Math.sin(a)}" stroke="#334155" stroke-width="2"/>`);
      }
      clockSvg.innerHTML = `
        <circle cx="75" cy="75" r="70" fill="#fff" stroke="#1f2937" stroke-width="7"/>
        ${ticks.join("")}
        <line x1="75" y1="75" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#1f2937" stroke-width="4" stroke-linecap="round"/>
        <line x1="75" y1="75" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/>
        <circle cx="75" cy="75" r="4" fill="#1f2937"/>`;
      clockSvg.dataset.meri = mer;
    }

    function commit() {
      const dayStr = grid.querySelector(".is-selected")?.dataset.dtpDay
        || toLocalInputValue(readValue() || new Date()).slice(0, 10);
      const h = Number(hourSel.value) % 12 + (merSel.value === "PM" ? 12 : 0);
      const m = Number(minSel.value);
      const [y, mo, da] = dayStr.split("-").map(Number);
      const d = new Date(y, mo - 1, da, h, m);
      input.value = toLocalInputValue(d);
      input.dispatchEvent(new Event("change", { bubbles: true }));
      input.dispatchEvent(new Event("input", { bubbles: true }));
      syncFromInput();
      closeOpen();
    }

    btn.addEventListener("click", () => {
      if (openPicker === state) { closeOpen(); return; }
      closeOpen();
      syncFromInput();
      panel.hidden = false;
      // position as a fixed overlay aligned to the button, so ancestors with
      // overflow clipping (e.g. .qb-page overflow-x: clip) can't cut it off
      panel.style.position = "fixed";
      const r = btn.getBoundingClientRect();
      const panelW = panel.offsetWidth;
      let left = r.left;
      if (left + panelW > window.innerWidth - 12) left = Math.max(12, window.innerWidth - panelW - 12);
      panel.style.left = left + "px";
      panel.style.top = (r.bottom + 8) + "px";
      openPicker = state;
      // keep the fixed overlay anchored to the button while scrolling or
      // resizing — without this the panel "freezes" in viewport space while
      // the input moves under it
      const reposition = () => {
        if (openPicker !== state || panel.hidden) return;
        const r = btn.getBoundingClientRect();
        const w = panel.offsetWidth;
        let l = r.left;
        if (l + w > window.innerWidth - 12) l = Math.max(12, window.innerWidth - w - 12);
        panel.style.left = l + "px";
        panel.style.top = (r.bottom + 8) + "px";
      };
      window.addEventListener("scroll", reposition, true);
      window.addEventListener("resize", reposition);
      outsideHandler = (e) => {
        if (!wrap.contains(e.target) && !panel.contains(e.target)) closeOpen();
      };
      document.addEventListener("mousedown", outsideHandler, true);
    });

    wrap.querySelector("[data-dtp-prev]").addEventListener("click", () => {
      viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      renderCalendar();
    });
    wrap.querySelector("[data-dtp-next]").addEventListener("click", () => {
      viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      renderCalendar();
    });
    grid.addEventListener("click", (e) => {
      const dayBtn = e.target.closest("[data-dtp-day]");
      if (!dayBtn) return;
      grid.querySelectorAll(".is-selected").forEach((x) => x.classList.remove("is-selected"));
      dayBtn.classList.add("is-selected");
    });
    wrap.querySelector("[data-dtp-clear]").addEventListener("click", () => {
      input.value = "";
      input.dispatchEvent(new Event("change", { bubbles: true }));
      syncFromInput();
      closeOpen();
    });
    wrap.querySelector("[data-dtp-today]").addEventListener("click", () => {
      const now = new Date();
      viewYear = now.getFullYear(); viewMonth = now.getMonth();
      input.value = toLocalInputValue(now);
      input.dispatchEvent(new Event("change", { bubbles: true }));
      syncFromInput();
    });
    wrap.querySelector("[data-dtp-cancel]").addEventListener("click", closeOpen);
    wrap.querySelector("[data-dtp-set]").addEventListener("click", commit);
    [hourSel, minSel, merSel].forEach((s) =>
      s.addEventListener("change", () => renderClock(readValue())));

    const state = { panel, input };
    syncFromInput();
    return state;
  }

  return { replace };
})();
