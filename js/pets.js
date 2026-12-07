/* milo.exe — My Pet feature (sape punya) · dedicated page (my-pet.html)
 *
 * Five original pets drawn as layered inline SVG so eyes, ears and tails can
 * move independently. Idle motions (blinking, tail wags, ear twitches, nose
 * wiggles, hops, bubbles) run on CSS keyframes defined in styles.css; Feed /
 * Clean / Play trigger short action animations (classes .anim-feed /
 * .anim-clean / .anim-play on the pet stage) that finish on their own and
 * return the pet to its idle pose.
 *
 * PET store (localStorage key "sape_punya_pet"), keyed by the signed-in
 * account's stable id (petAccountId):
 *   { email, species, name, adoptedAt, claims: { feed: "YYYY-MM-DD", ... } }
 * Claim dates are Malaysia-time days (YYYY-MM-DD), so refreshing the page,
 * navigating away, or renaming never resets a daily claim.
 *
 * Each account adopts exactly ONE pet: the adoption handler re-checks saved
 * data at click time, so a double click or a stale tab cannot replace it.
 *
 * Points go through the shared Module 3 ledger (Store.addTransaction) so the
 * balance and Points History stay single-source-of-truth.
 */

const PET_TYPES = ["kitten", "puppy", "bunny", "fox", "goldfish"];
const PET_ART = Object.fromEntries(PET_TYPES.map(species => [species,
  `<div class="pet-stage companion companion--${species}">
     <span class="companion-motion"><img src="images/companions/${species}.webp" alt="${species}" draggable="false">
     ${species !== "kitten" ? `<img class="idle-frame" src="images/companions/${species}-idle.webp" alt="" draggable="false">` : ""}
     ${species === "kitten" ? '<img class="blink-frame" src="images/companions/kitten-blink.webp" alt="" draggable="false">' : ""}</span>
   </div>`
]));

/* Soft accent colours for each pet's pick card (kept readable in both themes). */
const PET_ACCENTS = {
  goldfish: { bg: "#e8f4fd", border: "#9fd0f2" },
  kitten:   { bg: "#f3eefc", border: "#cdb8ec" },
  puppy:    { bg: "#fdf0e6", border: "#f0c9a4" },
  bunny:    { bg: "#eaf7ee", border: "#b3dfc1" },
  fox:      { bg: "#fdeee6", border: "#f2b99f" },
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

/* Stable per-account id for pet data. Uses the account email (lower-cased) so
 * pets survive re-registration/re-login of the same account and never collide
 * across accounts. Falls back to "guest" for the signed-out preview. */
function petAccountId(accountOrId) {
  if (typeof accountOrId === "string") return accountOrId.toLowerCase();
  return String((accountOrId && accountOrId.email) || "guest").toLowerCase();
}

const PetStore = {
  ACTIONS: [
    { id: "feed", label: "Feed", verb: "Fed", points: 1, icon: "🍖" },
    { id: "clean", label: "Clean", verb: "Cleaned", points: 2, icon: "🫧" },
    { id: "play", label: "Play", verb: "Played with", points: 2, icon: "🎾" },
  ],

  load(accountOrId) {
    const id = typeof accountOrId === "string" ? accountOrId : petAccountId(accountOrId);
    try {
      const raw = localStorage.getItem(PET_STORE_KEY);
      const all = raw ? JSON.parse(raw) : {};
      const pet = all[id] || null;
      // legacy pets were stored under the raw email — migrate them once
      if (!pet && accountOrId && accountOrId.email) {
        const legacy = all[accountOrId.email] || null;
        if (legacy) { this.save(accountOrId.email, legacy); return legacy; }
      }
      return pet;
    } catch (e) { return null; }
  },

  save(accountOrId, pet) {
    const id = typeof accountOrId === "string" ? accountOrId : petAccountId(accountOrId);
    const raw = localStorage.getItem(PET_STORE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    all[id] = pet;
    localStorage.setItem(PET_STORE_KEY, JSON.stringify(all));
  },

  adopt(accountOrId, species, name) {
    const id = petAccountId(accountOrId);
    // One pet per account: if a pet already exists (double click, stale tab),
    // keep it untouched instead of overwriting.
    if (this.load(id)) return false;
    this.save(id, {
      email: id,
      species,
      name: name.trim(),
      adoptedAt: new Date().toISOString(),
      claims: {}, // { actionId: "YYYY-MM-DD" (KL day of last claim) }
    });
    return true;
  },

  // Reset Demo: clears only this account's pet + care progress. Points,
  // vouchers, check-in limits and other accounts' pets are untouched.
  reset(accountOrId) {
    const id = petAccountId(accountOrId);
    const raw = localStorage.getItem(PET_STORE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    delete all[id];
    localStorage.setItem(PET_STORE_KEY, JSON.stringify(all));
  },

  rename(accountOrId, name) {
    const pet = this.load(accountOrId);
    if (!pet) return false;
    pet.name = name.trim();
    // claims intentionally preserved: renaming must not reset daily claims
    this.save(accountOrId, pet);
    return true;
  },

  claimedToday(accountOrId, actionId) {
    const pet = this.load(accountOrId);
    return !!(pet && pet.claims && pet.claims[actionId] === malaysiaToday());
  },

  // Awards the action's points once per KL day per action per profile.
  doAction(accountOrId, actionId) {
    const pet = this.load(accountOrId);
    if (!pet) return { ok: false, reason: "no-pet" };
    const action = this.ACTIONS.find((a) => a.id === actionId);
    if (!action) return { ok: false, reason: "unknown" };
    if (this.claimedToday(accountOrId, actionId)) return { ok: false, reason: "already" };

    pet.claims[actionId] = malaysiaToday();
    this.save(accountOrId, pet);
    // Single source of truth: the Module 3 ledger. The claim-date gate above
    // already makes this once-per-KL-day, so no extra idempotency ref is needed.
    const reason = { feed: t("reason_feed"), clean: t("reason_clean"), play: t("reason_play") }[actionId]
      .replace("{name}", pet.name);
    Store.addTransaction(
      action.points,
      `${reason} · +${action.points} ${t("pts")}`,
      "pet"
    );
    const reaction = (PET_REACTIONS[pet.species] && PET_REACTIONS[pet.species][actionId] || "{name} is happy!")
      .replace("{name}", pet.name);
    return { ok: true, reaction };
  },
};

/* ---------- Dedicated My Pet page (my-pet.html) ---------- */

function petSpeciesLabel(s) { return petWord(s); }

/* Runs a short action animation on the pet stage: adds .anim-<action> for
 * ~1.7s, then removes it so the pet returns to its idle pose. For the bunny,
 * Play uses the same rAF hop as the automatic idle (bunnyHop), which is
 * smoother than the old CSS class swap. Points are awarded only via PetStore. */
function playPetAnimation(actionId) {
  const stage = document.querySelector("#pet-art .pet-stage, .pet-art--preview .pet-stage");
  if (!stage) return;
  const cls = "anim-" + actionId;
  stage.classList.remove("anim-feed", "anim-clean", "anim-play");
  clearTimeout(stage.__animT);
  void stage.offsetWidth; // restart animation even on repeat clicks
  stage.classList.add(cls);
  stage.__animT = setTimeout(() => stage.classList.remove("anim-feed", "anim-clean", "anim-play"), 1700);
}

const petWords = {
  kitten: ["Kitten","Anak kucing","小猫"], puppy: ["Puppy","Anak anjing","小狗"],
  bunny: ["Bunny","Arnab","小兔"], fox: ["Fox","Musang","小狐狸"], goldfish: ["Goldfish","Ikan emas","金鱼"],
  feed: ["Feed","Beri makan","喂食"], play: ["Play","Bermain","玩耍"], clean: ["Clean","Bersihkan","清洁"],
  care: ["Daily care","Penjagaan harian","今日照顾"], rename: ["Rename","Tukar nama","改名"],
  title: ["My Pet","Haiwan saya","我的宠物"]
};

/* Friendly self-intro names used on the adoption page heading
 * ("Hi! I am …"). BM uses the affectionate "Sang …" forms. */
const PET_INTRO = {
  kitten:   ["a Kitten",   "Sang Kucing",  "小猫"],
  puppy:    ["a Puppy",    "Sang Anjing",  "小狗"],
  bunny:    ["a Bunny",    "Sang Arnab",   "小兔"],
  fox:      ["a Fox",      "Sang Musang",  "小狐狸"],
  goldfish: ["a Goldfish", "Sang Ikan Emas", "小金鱼"],
};

function petIntroName(species) {
  const idx = { en: 0, bm: 1, zh: 2 }[getLang()] ?? 0;
  return (PET_INTRO[species] || PET_INTRO.kitten)[idx];
}

function petIntroHeading(species) {
  const lang = getLang();
  if (lang === "bm") return `Hai, saya ${petIntroName(species)}!`;
  if (lang === "zh") return `你好！我是${petIntroName(species)}！`;
  return `Hi! I'm ${petIntroName(species)}!`;
}
function petWord(key) {
  return petWords[key]?.[{en:0,bm:1,zh:2}[getLang()] ?? 0] || key;
}
function petPicker(selected) {
  return `<div class="pet-picker" role="radiogroup" aria-label="Choose your pet">
    ${PET_TYPES.map(s => petChoiceBtn(s, selected)).join("")}</div>`;
}

function petChoiceBtn(s, chosen) {
  const a = PET_ACCENTS[s] || {};
  // Each pet card is a link to that pet's own adoption page (?pet=species).
  return `
    <a class="pet-choice" href="my-pet.html?pet=${s}" data-species="${s}" role="radio" aria-checked="${chosen === s}"
      aria-label="Adopt a ${petSpeciesLabel(s)}" style="--pet-bg:${a.bg};--pet-border:${a.border}">
      <span class="pet-choice__art">${PET_ART[s]}</span>
      <span class="pet-choice__label">${petSpeciesLabel(s)}</span>
    </a>`;
}

function renderPetPage() {
  const host = document.getElementById("pet-page");
  if (!host) return;
  document.querySelector(".companion-page h1").textContent = petWord("title");
  const me = Account.current();

  if (!me) {
    // Friendly signed-out preview. ?pet=<species> opens that pet's page;
    // otherwise default to kitten. "Sign in to adopt" remembers this page so
    // the demo sign-in flow returns the visitor straight back to My Pet.
    const urlSpecies = new URLSearchParams(location.search).get("pet");
    const shown = PET_TYPES.includes(urlSpecies) ? urlSpecies : "kitten";
    host.innerHTML = `
      <section class="card pet-signedout">
        <div class="pet-signedout__art">${PET_ART[shown]}</div>
        ${petPicker(shown)}
        <h2 class="pet-signedout__title">${petIntroHeading(shown)}</h2>
        <p class="pet-signedout__text">Every student can adopt a pet. Feed, clean and play with it
          once a day to earn reward points — your pet lives on this account.</p>
        <button class="btn-primary" id="pet-signin-btn">Sign in to adopt</button>
        <p class="auth-hint">Tip: use a demo account from the Profile sign-in card.</p>
      </section>`;
    document.getElementById("pet-signin-btn").addEventListener("click", () => {
      sessionStorage.setItem("sape_auth_return", location.pathname.split("/").pop() + "?pet=" + shown);
      location.href = "profile.html";
    });
    return;
  }

  // Refreshing or re-signing-in: load the saved pet (keyed by stable account
  // id) and open the care screen directly — no picker, no re-adoption.
  const pet = PetStore.load(me);
  if (pet) { renderPetCare(host, me, pet); return; }

  // Pre-adoption: ?pet=<species> opens that pet's dedicated adoption page —
  // the chosen animal is picked automatically, with a live preview and the
  // name field. Visiting without ?pet shows the grid of five pet pages.
  const urlSpecies = new URLSearchParams(location.search).get("pet");
  const preselected = PET_TYPES.includes(urlSpecies) ? urlSpecies : null;
  if (!preselected) {
    host.innerHTML = `
      <section class="card pet-card">
        <p class="pet-card__hint">${t("pet_hint")}</p>
        <div class="pet-picker" role="radiogroup" aria-label="Choose your pet">
          ${PET_TYPES.map((s) => petChoiceBtn(s, null)).join("")}
        </div>
      </section>`;
    return;
  }

  host.innerHTML = `
    <section class="card pet-card">
      <p class="page__back"><a href="my-pet.html">← All pets</a></p>
      <div class="pet-preview">
        <div class="pet-art pet-art--preview" id="pet-preview-art">${PET_ART[preselected]}</div>
        <div class="pet-preview__side">
          <h2 class="pet-preview__title">${petIntroHeading(preselected)}</h2>
          <label class="auth-label" for="pet-name-input">${t("pet_name_label")}</label>
          <input class="auth-input" id="pet-name-input" maxlength="24"
            placeholder="${t("pet_name_ph")}">
          <p class="auth-hint">${t("pet_name_rule")}</p>
          <button class="btn-primary" id="pet-adopt-btn" disabled>${t("adopt_btn")}</button>
          <div id="pet-adopt-msg" class="auth-result" role="alert"></div>
        </div>
      </div>
    </section>`;

  const chosen = preselected; // fixed by the page URL
  const msg = document.getElementById("pet-adopt-msg");
  const nameInput = document.getElementById("pet-name-input");
  const adoptBtn = document.getElementById("pet-adopt-btn");
  const previewArt = document.getElementById("pet-preview-art");
  updateAdoptState();

  function updateAdoptState() {
    const ready = chosen && nameInput.value.trim();
    adoptBtn.disabled = !ready;
    msg.classList.remove("auth-result--error");
    if (!nameInput.value.trim()) { msg.textContent = ""; return; }
    msg.textContent = t("all_set").replace("{species}", petSpeciesLabel(chosen));
  }

  nameInput.addEventListener("input", updateAdoptState);

  adoptBtn.addEventListener("click", () => {
    const name = nameInput.value.trim();
    msg.classList.remove("auth-result--error");
    if (!name) { msg.classList.add("auth-result--error"); msg.textContent = t("name_blank"); return; }
    if (!/^[A-Za-z0-9 ]+$/.test(name)) { msg.classList.add("auth-result--error"); msg.textContent = t("name_invalid"); return; }
    // Re-check saved data at click time: a second click or a stale browser tab
    // cannot replace an already-adopted pet (one pet per account).
    const existing = PetStore.load(me);
    if (existing) { renderPetCare(host, me, existing); return; }
    const ok = PetStore.adopt(me, chosen, name);
    if (!ok) { renderPetCare(host, me, PetStore.load(me)); return; }
    showToast(`${name} adopted! 🎉`);
    renderPetCare(host, me, PetStore.load(me));
  });
}

// Adopted state: chosen pet + name immediately, Rename + the three daily
// actions. No animal picker — the pet is fixed for this account.
function renderPetCare(host, me, pet) {
  const completed = PetStore.ACTIONS.filter(a => PetStore.claimedToday(me, a.id)).length;
  const actionRows = PetStore.ACTIONS.map((a) => {
    const done = PetStore.claimedToday(me, a.id);
    return `
      <li><button class="care-button care-${a.id}" data-pet-action="${a.id}" ${done ? "disabled" : ""}>
        ${petWord(a.id)}<small>${done ? "✓" : "+" + a.points + " " + t("pts")}</small></button></li>`;
  }).join("");

  host.innerHTML = `
    <section class="card pet-card">
      <div class="pet-preview pet-preview--adopted">
        <div class="pet-art" id="pet-art">${PET_ART[pet.species] || ""}</div>
        <div class="pet-preview__side">
          <p class="pet-name" id="pet-name">${esc(pet.name)}</p>
          <p class="pet-species">${petSpeciesLabel(pet.species)}</p>
          <p class="pet-reaction" id="pet-reaction">${(t("pet_waiting") || "Your {species} is waiting for you…").replace("{species}", petSpeciesLabel(pet.species))}</p>
          <label class="care-label" for="care-progress">${petWord("care")} <strong>${completed} / 3</strong></label><progress id="care-progress" value="${completed}" max="3"></progress>
          <ul class="care-buttons" id="pet-actions">${actionRows}</ul>
          <button class="btn-secondary btn-small" id="pet-rename-btn">${petWord("rename")}</button>
        </div>
      </div>
      <p class="auth-hint">Each action can be claimed once per day (Malaysia time). Points go to your Rewards balance.</p>
    </section>`;

  document.getElementById("pet-rename-btn").addEventListener("click", () => {
    const modal = document.getElementById("pet-rename-modal");
    document.getElementById("pet-rename-body").innerHTML = `
      <p class="appearance-row"><span class="appearance-label">${t("pet_name_label")} (cannot be blank)</span></p>
      <input class="auth-input" id="pet-rename-input" maxlength="24" value="${esc(pet.name)}">
      <p class="auth-hint">${t("pet_name_rule")}</p>`;
    modal.hidden = false;
    const input = document.getElementById("pet-rename-input");
    input.focus();
    document.getElementById("pet-rename-save").onclick = () => {
      const trimmed = input.value.trim();
      if (!trimmed) { showToast(t("name_blank")); return; }
      if (!/^[A-Za-z0-9 ]+$/.test(trimmed)) { showToast(t("name_invalid")); return; }
      PetStore.rename(me, trimmed);
      modal.hidden = true;
      showToast("Pet renamed to " + trimmed + " ✓");
      renderPetPage();
    };
  });

  host.querySelectorAll("[data-pet-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = PetStore.doAction(me, btn.dataset.petAction);
      if (!res.ok && res.reason === "already") { showToast("Already done today — come back tomorrow!"); renderPetPage(); return; }
      if (res.ok) {
        showToast(res.reaction);
        renderPetPage();
        // animate after re-render (button list is rebuilt with fresh claim state)
        playPetAnimation(btn.dataset.petAction);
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
  // Reset Demo clears this account's pet — re-render to the selection step
  document.addEventListener("pet:reset", renderPetPage);
  document.getElementById("pet-rename-cancel")?.addEventListener("click", () => {
    document.getElementById("pet-rename-modal").hidden = true;
  });
});

document.addEventListener("lang:changed", renderPetPage);

// Demo User Switch: re-render the pet page for the newly selected account
// (petAccountId re-derives from the session, so each account keeps its own pet).
document.addEventListener("session:changed", () => {
  if (!document.getElementById("pet-page")) return;
  renderPetPage();
});
