/* ============================================================
   SAPE PUNYA · Smart Borrowing — homepage logic
   Reads seed data from data.js, renders the page, and wires up
   search / category / campus / availability filtering.

   STATE is kept in memory. localStorage is intentionally not
   used yet — it becomes relevant when request flows are built.
   ============================================================ */

"use strict";

/* ---------- State ---------- */
const state = {
  campus: "all",
  query: "",
  category: "all",
  availability: "all", // "all" | "available" | "borrowed"
};

const $ = (sel) => document.querySelector(sel);

/* ---------- Toast (feedback for placeholder actions) ---------- */
let toastTimer = null;
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}

/* ---------- Rendering ---------- */
function badgeHTML(item) {
  return item.available
    ? `<span class="badge badge--available"><span class="badge__dot"></span>Available now</span>`
    : `<span class="badge badge--borrowed"><span class="badge__dot"></span>Borrowed</span>`;
}

function cardHTML(item) {
  return `
    <article class="card" data-id="${item.id}">
      <div class="card__photo" aria-hidden="true">${item.photo}</div>
      <div class="card__body">
        <h3 class="card__title">${item.name}</h3>
        <p class="card__sub">${item.condition} · ${campusLabel(item.campus)}</p>
        ${badgeHTML(item)}
        <p class="card__sub">${item.description}</p>
        <div class="card__foot">
          <span class="rating">
            <span class="rating__star" aria-hidden="true">★</span>
            ${item.lender.rating.toFixed(1)}
            <span class="rating__count">(${item.lender.reviews})</span>
            <span class="visually-hidden">lender rating from ${item.lender.reviews} reviews</span>
          </span>
          <button class="card__borrow" data-borrow="${item.id}" ${item.available ? "" : "disabled"}>
            Borrow
          </button>
        </div>
      </div>
    </article>`;
}

function campusLabel(id) {
  const c = CAMPUSES.find((c) => c.id === id);
  return c ? c.label : id;
}

function renderCategories() {
  $("#categoryChips").innerHTML = CATEGORIES.map(
    (c) => `
    <button class="chip" type="button" data-category="${c.id}"
      aria-pressed="${state.category === c.id}">
      <span aria-hidden="true">${c.icon}</span> ${c.label}
    </button>`
  ).join("");
}

function renderQuickBorrow() {
  $("#quickGrid").innerHTML = QUICK_BORROW.map(
    (q) => `
    <button class="quickcard" type="button" data-quick="${q.itemId}">
      <span class="quickcard__emoji" aria-hidden="true">${q.icon}</span>
      <span>
        <span class="quickcard__name">${q.label}</span><br>
        <span class="quickcard__meta">${q.note}</span>
      </span>
    </button>`
  ).join("");
}

function applyFilters() {
  const q = state.query.trim().toLowerCase();
  return ITEMS.filter((item) => {
    if (state.campus !== "all" && item.campus !== state.campus) return false;
    if (state.category !== "all" && item.category !== state.category) return false;
    if (state.availability === "available" && !item.available) return false;
    if (state.availability === "borrowed" && item.available) return false;
    if (q && !(`${item.name} ${item.description} ${item.lender.name}`.toLowerCase().includes(q))) return false;
    return true;
  });
}

function renderItems() {
  const items = applyFilters();
  const grid = $("#itemGrid");
  grid.innerHTML = items.map(cardHTML).join("");
  $("#emptyState").hidden = items.length > 0;

  const active = [];
  if (state.query.trim()) active.push(`"${state.query.trim()}"`);
  if (state.category !== "all") active.push(CATEGORIES.find((c) => c.id === state.category).label);
  if (state.campus !== "all") active.push(campusLabel(state.campus));
  if (state.availability !== "all") active.push(state.availability === "available" ? "available now" : "borrowed");
  $("#resultMeta").textContent = active.length
    ? `${items.length} item${items.length === 1 ? "" : "s"} · ${active.join(" · ")}`
    : `Showing all ${ITEMS.length} items`;
}

/* ---------- Placeholder actions ---------- */
function placeholderAction(label) {
  showToast(`${label} — this step is a placeholder for the next development phase.`);
}

/* ---------- Events ---------- */
function bindEvents() {
  $("#searchInput").addEventListener("input", (e) => {
    state.query = e.target.value;
    renderItems();
  });

  $("#campusSelect").addEventListener("change", (e) => {
    state.campus = e.target.value;
    renderItems();
  });

  $("#availSelect").addEventListener("change", (e) => {
    state.availability = e.target.value;
    renderItems();
  });

  $("#categoryChips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-category]");
    if (!chip) return;
    state.category = chip.dataset.category;
    renderCategories();
    renderItems();
  });

  // Item cards: Borrow button opens the request flow (placeholder for now)
  $("#itemGrid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-borrow]");
    if (!btn || btn.disabled) return;
    const item = ITEMS.find((it) => it.id === btn.dataset.borrow);
    placeholderAction(`Request to borrow "${item.name}"`);
  });

  // Quick borrow: jump to the matching item and offer to borrow it
  $("#quickGrid").addEventListener("click", (e) => {
    const card = e.target.closest("[data-quick]");
    if (!card) return;
    const item = ITEMS.find((it) => it.id === card.dataset.quick);
    if (!item) return;

    state.query = item.name;
    state.campus = "all";
    state.category = "all";
    state.availability = "all";
    $("#searchInput").value = item.name;
    $("#campusSelect").value = "all";
    $("#availSelect").value = "all";
    renderCategories();
    renderItems();
    $("#itemGrid").scrollIntoView({ behavior: "smooth", block: "start" });

    if (item.available) {
      placeholderAction(`Quick borrow "${item.name}"`);
    }
  });

  $("#lendBtn").addEventListener("click", () => placeholderAction("Lend an Item form"));
  $("#lendBtnMobile").addEventListener("click", () => placeholderAction("Lend an Item form"));
  $("#postRequestBtn").addEventListener("click", () => placeholderAction("Post a Request form"));
  $("#emptyPostBtn").addEventListener("click", () => placeholderAction("Post a Request form"));

  // Nav links that point at unbuilt pages
  document.querySelectorAll("[data-placeholder]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      placeholderAction(link.textContent.trim());
    });
  });

  // Mobile menu
  const menuBtn = $("#menuBtn");
  const nav = $("#mainNav");
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
}

/* ---------- Init ---------- */
renderCategories();
renderQuickBorrow();
renderItems();
bindEvents();
