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
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Goldfish pet">
      <g stroke="#a2795a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <!-- bubbles -->
        <circle cx="182" cy="34" r="9" fill="#cfe9f7"/>
        <circle cx="196" cy="58" r="6" fill="#cfe9f7"/>
        <circle cx="172" cy="16" r="4" fill="#cfe9f7"/>
        <!-- flowing fan tail (two layered fins) -->
        <path d="M58 100 Q14 66 24 100 Q14 134 58 100 Z" fill="#ffb4a2"/>
        <path d="M60 100 Q30 80 34 100 Q30 120 60 100 Z" fill="#ffc9b8"/>
        <!-- full round body -->
        <ellipse cx="112" cy="102" rx="54" ry="42" fill="#ffd166"/>
        <!-- dorsal fin -->
        <path d="M98 62 Q116 34 140 58 Q124 62 116 66 Z" fill="#ffb4a2"/>
        <!-- pectoral fin -->
        <path d="M116 122 Q132 142 114 146 Q106 134 108 126 Z" fill="#ffb4a2"/>
        <!-- belly highlight -->
        <path d="M74 122 Q112 148 148 118" stroke-width="2.5" opacity="0.45"/>
        <!-- blush -->
        <circle cx="84" cy="112" r="9" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <!-- small dot eye -->
        <circle cx="78" cy="90" r="5.5" fill="#3a2f2a" stroke="none"/>
        <!-- smile -->
        <path d="M70 102 Q78 110 88 104"/>
      </g>
    </svg>`,
  puppy: `
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Puppy pet">
      <g stroke="#8a6a48" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <!-- fluffy hind leg + curled tail -->
        <path d="M150 118 Q168 128 166 150 Q164 166 148 168" fill="#f7d9a8"/>
        <path d="M168 150 Q184 142 182 124 Q180 112 170 114" fill="#f7d9a8"/>
        <!-- sitting body (pear-shaped) -->
        <path d="M78 106 Q66 160 96 170 L136 170 Q160 162 152 106 Z" fill="#f7d9a8"/>
        <!-- chest fluff strokes -->
        <path d="M96 130 L92 142 M104 132 L100 146 M112 132 L108 146" stroke-width="2.5" opacity="0.6"/>
        <!-- front legs -->
        <path d="M88 128 L86 162 M124 128 L126 162"/>
        <!-- front paws with toe lines -->
        <ellipse cx="88" cy="168" rx="17" ry="9" fill="#fbe9d3"/>
        <ellipse cx="128" cy="168" rx="17" ry="9" fill="#fbe9d3"/>
        <path d="M83 164 L83 171 M93 164 L93 171 M123 164 L123 171 M133 164 L133 171" stroke-width="2.5"/>
        <!-- big head -->
        <ellipse cx="106" cy="72" rx="48" ry="40" fill="#f7d9a8"/>
        <!-- head fluff tuft -->
        <path d="M96 34 Q104 26 110 33 Q116 26 122 33" stroke-width="3"/>
        <!-- long floppy ears -->
        <path d="M62 52 Q36 40 40 92 Q42 110 58 104 Q68 96 66 68 Z" fill="#f0b26a"/>
        <path d="M150 52 Q176 40 172 92 Q170 110 154 104 Q144 96 146 68 Z" fill="#f0b26a"/>
        <!-- blush -->
        <circle cx="74" cy="86" r="9" fill="#f8b0a0" opacity="0.9" stroke="none"/>
        <circle cx="138" cy="86" r="9" fill="#f8b0a0" opacity="0.9" stroke="none"/>
        <!-- small round eyes -->
        <circle cx="90" cy="66" r="6" fill="#3a2f2a" stroke="none"/>
        <circle cx="122" cy="66" r="6" fill="#3a2f2a" stroke="none"/>
        <!-- dark rounded nose -->
        <path d="M100 80 Q106 76 112 80 Q106 90 100 80 Z" fill="#4a3a30" stroke="none"/>
        <!-- open smile with pink tongue -->
        <path d="M96 90 Q106 100 116 90"/>
        <path d="M100 94 Q106 108 112 94" fill="#f2958f" stroke-width="3"/>
      </g>
    </svg>`,
  kitten: `
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Kitten pet">
      <g stroke="#8a6a48" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <!-- striped ring tail curled beside the body -->
        <path d="M142 150 Q182 148 178 116 Q174 96 154 100" fill="#fdf1ec"/>
        <path d="M166 104 Q176 110 176 122" stroke-width="8" stroke="#f5c49a"/>
        <path d="M172 128 Q176 134 172 142" stroke-width="8" stroke="#f5c49a"/>
        <!-- sitting body (round back) -->
        <path d="M76 110 Q66 162 96 170 L134 170 Q160 162 148 110 Z" fill="#fdf1ec"/>
        <!-- pale orange body stripes -->
        <path d="M90 126 Q94 144 90 160 M106 128 Q110 148 106 162 M122 126 Q126 142 122 156" stroke="#f5c49a" stroke-width="6"/>
        <!-- front legs -->
        <path d="M88 132 L86 162 M126 132 L128 162"/>
        <!-- front paws with toe lines -->
        <ellipse cx="88" cy="168" rx="16" ry="9" fill="#ffffff"/>
        <ellipse cx="128" cy="168" rx="16" ry="9" fill="#ffffff"/>
        <path d="M83 164 L83 171 M93 164 L93 171 M123 164 L123 171 M133 164 L133 171" stroke-width="2.5"/>
        <!-- big round head -->
        <ellipse cx="104" cy="72" rx="46" ry="38" fill="#fdf1ec"/>
        <!-- pale orange head stripes (three on top) -->
        <path d="M96 40 Q98 52 96 62 M106 38 Q108 50 106 62 M116 40 Q118 52 116 62" stroke="#f5c49a" stroke-width="5"/>
        <!-- ears with pink inner -->
        <path d="M64 52 L56 20 L88 40 Z" fill="#fdf1ec"/>
        <path d="M144 52 L152 20 L120 40 Z" fill="#fdf1ec"/>
        <path d="M68 46 L62 30 L80 40 Z" fill="#f8c9c9" stroke="none"/>
        <path d="M140 46 L146 30 L128 40 Z" fill="#f8c9c9" stroke="none"/>
        <!-- blush -->
        <circle cx="72" cy="84" r="9" fill="#f8b0a0" opacity="0.9" stroke="none"/>
        <circle cx="136" cy="84" r="9" fill="#f8b0a0" opacity="0.9" stroke="none"/>
        <!-- small round eyes -->
        <circle cx="88" cy="68" r="6" fill="#3a2f2a" stroke="none"/>
        <circle cx="120" cy="68" r="6" fill="#3a2f2a" stroke="none"/>
        <!-- whiskers -->
        <path d="M62 86 L46 84 M62 92 L48 94" stroke-width="2.5"/>
        <path d="M146 86 L162 84 M146 92 L160 94" stroke-width="2.5"/>
        <!-- tiny pink nose + open smile with tongue -->
        <path d="M100 82 Q104 79 108 82 Q104 87 100 82 Z" fill="#f09090" stroke="none"/>
        <path d="M96 88 Q104 96 112 88"/>
        <path d="M100 91 Q104 102 108 91" fill="#f2958f" stroke-width="3"/>
      </g>
    </svg>`,
  bunny: `
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bunny pet">
      <g stroke="#a2795a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <!-- tiny carrot beside it -->
        <path d="M176 152 L188 178 L166 174 Z" fill="#f79c6a"/>
        <path d="M178 150 Q176 136 184 132 Q192 138 186 148" fill="#9ccf8f"/>
        <!-- tall ears with pink inner -->
        <path d="M74 58 Q60 12 80 12 Q94 18 88 60 Z" fill="#fdf1ec"/>
        <path d="M116 58 Q132 16 114 18 Q100 24 104 62 Z" fill="#fdf1ec"/>
        <path d="M77 50 Q69 22 80 22 Q88 28 84 50 Z" fill="#f8c9d4" stroke="none"/>
        <path d="M111 52 Q121 28 112 28 Q106 34 108 52 Z" fill="#f8c9d4" stroke="none"/>
        <!-- head -->
        <ellipse cx="96" cy="86" rx="40" ry="34" fill="#fdf1ec"/>
        <!-- sitting body -->
        <path d="M74 112 Q66 156 92 164 L122 164 Q146 156 138 112 Z" fill="#fdf1ec"/>
        <!-- round feet -->
        <ellipse cx="90" cy="164" rx="15" ry="8" fill="#ffffff"/>
        <ellipse cx="122" cy="164" rx="15" ry="8" fill="#ffffff"/>
        <!-- blush -->
        <circle cx="70" cy="92" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <circle cx="122" cy="92" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <!-- small dot eyes -->
        <circle cx="84" cy="80" r="5.5" fill="#3a2f2a" stroke="none"/>
        <circle cx="108" cy="80" r="5.5" fill="#3a2f2a" stroke="none"/>
        <!-- tiny pink nose + y-mouth -->
        <path d="M94 90 L98 90" stroke-width="5" stroke="#f09090"/>
        <path d="M96 92 Q92 98 88 96 M96 92 Q100 98 104 96" stroke-width="2.5"/>
      </g>
    </svg>`,
  fox: `
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Fox pet">
      <g stroke="#a2795a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <!-- big fluffy tail curled around the side -->
        <path d="M142 150 Q190 150 186 106 Q182 78 152 88 Q138 94 144 110 Q150 122 138 124" fill="#f4a988"/>
        <path d="M182 106 Q180 84 156 90" stroke-width="2.5" opacity="0.5"/>
        <!-- sitting body -->
        <path d="M76 108 Q66 158 92 166 L130 166 Q154 158 144 108 Z" fill="#f6b28b"/>
        <!-- cream chest -->
        <ellipse cx="110" cy="138" rx="18" ry="20" fill="#fdf1ec"/>
        <!-- front paws -->
        <ellipse cx="90" cy="166" rx="14" ry="8" fill="#fdf1ec"/>
        <ellipse cx="124" cy="166" rx="14" ry="8" fill="#fdf1ec"/>
        <!-- head -->
        <ellipse cx="102" cy="74" rx="42" ry="36" fill="#f6b28b"/>
        <!-- pointed ears with dark tips -->
        <path d="M68 52 L60 20 L90 40 Z" fill="#f4a988"/>
        <path d="M136 52 L144 20 L114 40 Z" fill="#f4a988"/>
        <path d="M70 44 L66 30 L80 38 Z" fill="#8a5a3c" stroke="none"/>
        <path d="M134 44 L138 30 L124 38 Z" fill="#8a5a3c" stroke="none"/>
        <!-- cream muzzle -->
        <path d="M82 88 Q102 108 122 88 Q102 100 82 88 Z" fill="#fdf1ec"/>
        <!-- blush -->
        <circle cx="72" cy="82" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <circle cx="132" cy="82" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <!-- small dot eyes -->
        <circle cx="86" cy="66" r="5.5" fill="#3a2f2a" stroke="none"/>
        <circle cx="118" cy="66" r="5.5" fill="#3a2f2a" stroke="none"/>
        <!-- nose + smile -->
        <ellipse cx="102" cy="82" rx="6" ry="4" fill="#6b4a35" stroke="none"/>
        <path d="M92 92 Q102 100 112 92"/>
      </g>
    </svg>`,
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
