/* milo.exe — My Pet feature (sape punya) · dedicated page (my-pet.html)
 *
 * Five original full-body pet illustrations drawn as inline SVG (transparent
 * background, round cheeks, small dot eyes, soft blush, warm pastel colors,
 * thin warm-brown outlines that stay visible in dark mode). Consistent
 * 220x200 viewBox, whole pet visible without stretching or cropping.
 *
 * PET store (localStorage key "sape_punya_pet"), per student email:
 *   { email, species, name, adoptedAt, claims: { feed: "YYYY-MM-DD", clean: "...", play: "..." } }
 * Claim dates are Malaysia-time days (YYYY-MM-DD), so refreshing the page,
 * navigating away, or renaming never resets a daily claim.
 *
 * Points go through the shared Module 3 ledger (Store.addTransaction) so the
 * balance and Points History stay single-source-of-truth.
 */

const PET_ART = {
  goldfish: `
    <div class="pet-photo pet-photo--goldfish" role="img" aria-label="Goldfish pet"></div>`,
  puppy: `
    <div class="pet-photo pet-photo--puppy" role="img" aria-label="Puppy pet"></div>`,
  kitten: `
    <div class="pet-photo pet-photo--kitten" role="img" aria-label="Kitten pet"></div>`,
  bunny: `
    <div class="pet-photo pet-photo--bunny" role="img" aria-label="Bunny pet"></div>`,
  fox: `
    <div class="pet-photo pet-photo--fox" role="img" aria-label="Fox pet"></div>`,
};

/* Species-specific reaction copy for each daily action. */
const PET_REACTIONS = {
  goldfish: {
    feed: "{name} nibbles the flakes and blows a happy bubble! 🫧",
    clean: "{name} swims through the fresh, sparkly bubbles! 💦",
    play: "{name} chases a pearl through rings of bubbles! 🫧",
  },
  puppy: {
    feed: "{name} gobbles the kibble and wags its whole body! 🐾",
    clean: "{name} shakes off the bubbles and splashes everywhere! 🛁",
    play: "{name} sprints and catches the ball mid-air! 🎾",
  },
  kitten: {
    feed: "{name} takes a tiny bite and licks its whiskers! 🥛",
    clean: "{name} pats the bubbles, then grooms its fur! ✨",
    play: "{name} pounces on the toy mouse — got it! 🧶",
  },
  bunny: {
    feed: "{name} munches the greens with a happy wiggle! 🥕",
    clean: "{name} twitches its nose at the fresh clean hay! 🌼",
    play: "{name} hops in circles and finds a hidden carrot! 🥕",
  },
  fox: {
    feed: "{name} sniffs the bowl twice, then digs in! 🍗",
    clean: "{name} flicks its fluffy tail through the bubbles! 🍂",
    play: "{name} digs excitedly and unearths a shiny treasure! 💎",
  },
};

const PET_STORE_KEY = "sape_punya_pet";

const PetStore = {
  ACTIONS: [
    { id: "feed", label: "Feed", verb: "Fed", points: 1, icon: "🍖" },
    { id: "clean", label: "Clean", verb: "Cleaned", points: 2, icon: "🫧" },
    { id: "play", label: "Play", verb: "Played with", points: 2, icon: "🎾" },
  ],

  load(email) {
    try {
      const raw = localStorage.getItem(PET_STORE_KEY);
      const all = raw ? JSON.parse(raw) : {};
      return all[email] || null;
    } catch (e) { return null; }
  },

  save(email, pet) {
    const raw = localStorage.getItem(PET_STORE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    all[email] = pet;
    localStorage.setItem(PET_STORE_KEY, JSON.stringify(all));
  },

  adopt(email, species, name) {
    this.save(email, {
      email,
      species,
      name: name.trim(),
      adoptedAt: new Date().toISOString(),
      claims: {}, // { actionId: "YYYY-MM-DD" (KL day of last claim) }
    });
  },

  rename(email, name) {
    const pet = this.load(email);
    if (!pet) return false;
    pet.name = name.trim();
    // claims intentionally preserved: renaming must not reset daily claims
    this.save(email, pet);
    return true;
  },

  claimedToday(email, actionId) {
    const pet = this.load(email);
    return !!(pet && pet.claims && pet.claims[actionId] === malaysiaToday());
  },

  // Awards the action's points once per KL day per action per profile.
  doAction(email, actionId) {
    const pet = this.load(email);
    if (!pet) return { ok: false, reason: "no-pet" };
    const action = this.ACTIONS.find((a) => a.id === actionId);
    if (!action) return { ok: false, reason: "unknown" };
    if (this.claimedToday(email, actionId)) return { ok: false, reason: "already" };

    pet.claims[actionId] = malaysiaToday();
    this.save(email, pet);
    // Single source of truth: the Module 3 ledger. The claim-date gate above
    // already makes this once-per-KL-day, so no extra idempotency ref is needed.
    Store.addTransaction(
      action.points,
      `${action.verb} ${pet.name} · +${action.points} pt${action.points > 1 ? "s" : ""}`,
      "pet"
    );
    const reaction = (PET_REACTIONS[pet.species] && PET_REACTIONS[pet.species][actionId] || "{name} is happy!")
      .replace("{name}", pet.name);
    return { ok: true, reaction };
  },
};

/* ---------- Dedicated My Pet page (my-pet.html) ---------- */

function petSpeciesLabel(s) { return s[0].toUpperCase() + s.slice(1); }

function renderPetPage() {
  const host = document.getElementById("pet-page");
  if (!host) return;
  const me = Account.current();

  if (!me) {
    host.innerHTML = `<section class="card"><div class="card__head"><h2 class="card__title">🐾 My Pet</h2></div>
      <p class="tx-empty">Sign in on the Profile page to adopt a pet companion.</p></section>`;
    return;
  }

  const pet = PetStore.load(me.email);

  if (!pet) {
    // Pre-adoption: five selectable cards + larger preview + name + Adopt.
    // Adopt enables only when a pet is selected AND the trimmed name is non-empty.
    host.innerHTML = `
      <section class="card" id="pet-card">
        <div class="card__head"><h2 class="card__title">🐾 My Pet</h2>
          <span class="card__hint">Choose a companion, give it a name, then adopt!</span></div>
        <div class="pet-picker" id="pet-picker">
          ${Object.keys(PET_ART).map((s) => `
            <button class="pet-choice" data-species="${s}" aria-label="Select ${s}">
              <span class="pet-choice__art">${PET_ART[s]}</span>
              <span class="pet-choice__label">${petSpeciesLabel(s)}</span>
            </button>`).join("")}
        </div>
        <div class="pet-preview">
          <div class="pet-art pet-art--preview" id="pet-preview-art">${PET_ART.goldfish}</div>
          <div class="pet-preview__side">
            <input class="auth-input" id="pet-name-input" maxlength="24"
              placeholder="Pet name — English or Chinese, e.g. Mochi / 麻糬">
            <p class="auth-hint">English and Chinese names are both supported.</p>
            <button class="btn-primary btn-small" id="pet-adopt-btn" disabled>Adopt</button>
            <div id="pet-adopt-msg" class="auth-result"></div>
          </div>
        </div>
      </section>`;

    let chosen = null; // nothing selected until the student picks a card
    host.querySelectorAll("[data-species]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chosen = btn.dataset.species;
        host.querySelectorAll(".pet-choice").forEach((b) => b.classList.toggle("is-selected", b === btn));
        document.getElementById("pet-preview-art").innerHTML = PET_ART[chosen];
        updateAdoptState();
      });
    });
    const nameInput = document.getElementById("pet-name-input");
    const adoptBtn = document.getElementById("pet-adopt-btn");
    function updateAdoptState() {
      adoptBtn.disabled = !chosen || !nameInput.value.trim();
    }
    nameInput.addEventListener("input", updateAdoptState);
    adoptBtn.addEventListener("click", () => {
      const name = nameInput.value.trim();
      const msg = document.getElementById("pet-adopt-msg");
      if (!chosen) { msg.textContent = "Please choose a pet first."; return; }
      if (!name) { msg.textContent = "Please give your pet a name — it cannot be blank."; return; }
      PetStore.adopt(me.email, chosen, name);
      showToast(`${name} adopted! 🎉`);
      renderPetPage();
    });
    return;
  }

  // Adopted: saved pet + name immediately, Rename + the three daily actions.
  const actionRows = PetStore.ACTIONS.map((a) => {
    const done = PetStore.claimedToday(me.email, a.id);
    return `
      <li class="tx pet-action ${done ? "pet-action--done" : ""}">
        <span class="tx__icon">${a.icon}</span>
        <div class="tx__meta">
          <p class="tx__desc">${a.label} <span class="pet-action__pts">+${a.points} pt${a.points > 1 ? "s" : ""}</span></p>
          <p class="tx__date">${done ? "✅ Done for today (Malaysia time)" : "Available today"}</p>
        </div>
        <button class="btn-primary btn-small pet-action__btn" data-pet-action="${a.id}" ${done ? "disabled" : ""}>
          ${done ? "Done" : "Do"}</button>
      </li>`;
  }).join("");

  host.innerHTML = `
    <section class="card" id="pet-card">
      <div class="card__head"><h2 class="card__title">🐾 My Pet</h2>
        <button class="btn-secondary btn-small" id="pet-rename-btn">Rename</button></div>
      <div class="pet-preview pet-preview--adopted">
        <div class="pet-art" id="pet-art">${PET_ART[pet.species] || ""}</div>
        <div class="pet-preview__side">
          <p class="pet-name" id="pet-name">${esc(pet.name)}</p>
          <p class="pet-species">${petSpeciesLabel(pet.species)}</p>
          <p class="pet-reaction" id="pet-reaction">Your ${esc(pet.species)} is waiting for you…</p>
        </div>
      </div>
      <ul class="tx-list" id="pet-actions">${actionRows}</ul>
      <p class="auth-hint">Each action can be claimed once per day (Malaysia time). Points go to your Rewards balance.</p>
    </section>`;

  document.getElementById("pet-rename-btn").addEventListener("click", () => {
    const modal = document.getElementById("pet-rename-modal");
    document.getElementById("pet-rename-body").innerHTML = `
      <p class="appearance-row"><span class="appearance-label">Pet name (cannot be blank)</span></p>
      <input class="auth-input" id="pet-rename-input" maxlength="24" value="${esc(pet.name)}">
      <p class="auth-hint">English and Chinese names are both supported.</p>`;
    modal.hidden = false;
    const input = document.getElementById("pet-rename-input");
    input.focus();
    document.getElementById("pet-rename-save").onclick = () => {
      const trimmed = input.value.trim();
      if (!trimmed) { showToast("Pet name cannot be blank."); return; }
      PetStore.rename(me.email, trimmed);
      modal.hidden = true;
      showToast("Pet renamed to " + trimmed + " ✓");
      renderPetPage();
    };
  });

  host.querySelectorAll("[data-pet-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = PetStore.doAction(me.email, btn.dataset.petAction);
      if (!res.ok && res.reason === "already") { showToast("Already done today — come back tomorrow!"); renderPetPage(); return; }
      if (res.ok) {
        showToast(res.reaction);
        renderPetPage();
        const r2 = document.getElementById("pet-reaction");
        if (r2) r2.textContent = res.reaction;
      }
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("pet-page")) return; // only on my-pet.html
  initTheme();
  buildHeader();
  renderPetPage();
  document.getElementById("pet-rename-cancel")?.addEventListener("click", () => {
    document.getElementById("pet-rename-modal").hidden = true;
  });
});
