/* milo.exe — My Pet feature (sape punya) · dedicated page (my-pet.html)
 *
 * Five original pets drawn as layered inline SVG so eyes, ears and tails can
 * move independently. Idle motions (blinking, tail wags, ear twitches, nose
 * wiggles, hops, bubbles) run on CSS keyframes defined in styles.css; Feed /
 * Clean / Play trigger short action animations (classes .anim-feed /
 * .anim-clean / .anim-play on the pet stage) that finish on their own and
 * return the pet to its idle pose.
 *
 * PET store (localStorage key "sape_punya_pet"), per student email:
 *   { email, species, name, adoptedAt, claims: { feed: "YYYY-MM-DD", clean: "...", play: "..." } }
 * Claim dates are Malaysia-time days (YYYY-MM-DD), so refreshing the page,
 * navigating away, or renaming never resets a daily claim.
 *
 * Points go through the shared Module 3 ledger (Store.addTransaction) so the
 * balance and Points History stay single-source-of-truth.
 */

/* One <svg viewBox="0 0 220 200"> per species. Named layers used by CSS:
 * .p-all (whole pet), .p-swim, .p-body, .p-head, .p-eyes, .p-eye,
 * .p-pupil, .p-ears, .p-ear--l/.p-ear--r, .p-tail, .p-mouth, .p-tongue,
 * .p-cheeks, .p-bubbles, .p-bub1..3, plus action-only props:
 * .p-food, .p-bubbles-big, .p-toy. */

const PET_SVG = {
  goldfish: `
    <svg class="pet-svg" viewBox="0 0 220 200" role="img" aria-label="Goldfish">
      <defs>
        <radialGradient id="gf-bowl" cx="50%" cy="42%" r="60%">
          <stop offset="0%" stop-color="#d9f1ff"/><stop offset="100%" stop-color="#b7e3fb"/>
        </radialGradient>
      </defs>
      <ellipse cx="110" cy="178" rx="86" ry="11" fill="rgba(31,84,120,.12)"/>
      <path d="M30 112 a80 66 0 1 0 160 0 a80 66 0 1 0 -160 0 Z" fill="url(#gf-bowl)" opacity=".5"/>
      <path d="M34 114 a76 62 0 1 0 152 0" fill="none" stroke="#8fc9ec" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <path d="M44 92 q10 -6 20 0 t20 0" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      <g class="p-swim">
        <g class="p-tail">
          <path d="M156 108 q26 -16 36 -8 q-8 8 -6 18 q12 -2 16 8 q-16 10 -30 4 q-4 12 -16 12 q8 -18 0 -34 Z"
                fill="#ff9c4f" stroke="#c96a1e" stroke-width="3" stroke-linejoin="round"/>
        </g>
        <g class="p-body">
          <ellipse cx="100" cy="112" rx="48" ry="36" fill="#ffb05e" stroke="#c96a1e" stroke-width="3"/>
          <path d="M90 80 q10 -10 22 -2 q2 8 -8 12 q-12 4 -14 -10 Z" fill="#ff8a34" stroke="#c96a1e" stroke-width="3" stroke-linejoin="round"/>
          <path d="M74 96 q10 -4 14 4 q-6 8 -16 6 Z" fill="#ffd3a1"/>
          <ellipse cx="96" cy="104" rx="16" ry="10" fill="#fff" opacity=".45"/>
          <g class="p-face">
            <g class="p-eyes">
              <g class="p-eye">
                <circle cx="86" cy="102" r="9" fill="#fff" stroke="#5c3a12" stroke-width="2"/>
                <circle class="p-pupil" cx="88" cy="103" r="5" fill="#3a2410"/>
                <circle cx="90" cy="100" r="2" fill="#fff"/>
              </g>
              <g class="p-eye">
                <circle cx="112" cy="102" r="9" fill="#fff" stroke="#5c3a12" stroke-width="2"/>
                <circle class="p-pupil" cx="114" cy="103" r="5" fill="#3a2410"/>
                <circle cx="116" cy="100" r="2" fill="#fff"/>
              </g>
            </g>
            <g class="p-cheeks">
              <circle cx="76" cy="114" r="6" fill="#ff8f7a" opacity=".55"/>
              <circle cx="120" cy="114" r="6" fill="#ff8f7a" opacity=".55"/>
            </g>
            <path class="p-mouth" d="M92 118 q8 8 16 0" fill="none" stroke="#5c3a12" stroke-width="3" stroke-linecap="round"/>
          </g>
        </g>
      </g>
      <g class="p-bubbles" fill="none" stroke="#ffffff" stroke-width="2.5" opacity=".9">
        <circle class="p-bub p-bub1" cx="62" cy="86" r="5"/>
        <circle class="p-bub p-bub2" cx="52" cy="70" r="3.5"/>
        <circle class="p-bub p-bub3" cx="66" cy="58" r="2.5"/>
      </g>
      <g class="p-food" opacity="0">
        <ellipse cx="70" cy="140" rx="9" ry="4" fill="#c98a4b"/>
        <ellipse cx="84" cy="146" rx="7" ry="3.5" fill="#e8b27a"/>
        <ellipse cx="76" cy="132" rx="6" ry="3" fill="#e8b27a"/>
      </g>
    </svg>`,

  puppy: `
    <svg class="pet-svg" viewBox="0 0 220 200" role="img" aria-label="Puppy">
      <ellipse cx="110" cy="184" rx="72" ry="10" fill="rgba(31,84,120,.12)"/>
      <g class="p-all">
        <g class="p-tail">
          <path class="p-tail__seg" d="M166 144 q30 -14 34 -36" fill="none" stroke="#c98a4b" stroke-width="15" stroke-linecap="round"/>
          <path class="p-tail__tip" d="M166 144 q30 -14 34 -36" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" transform="translate(0,-8)"/>
        </g>
        <g class="p-body">
          <ellipse cx="118" cy="150" rx="44" ry="30" fill="#e8b27a" stroke="#a9713a" stroke-width="3"/>
          <g class="p-legs">
            <rect x="92" y="158" width="14" height="24" rx="7" fill="#e8b27a" stroke="#a9713a" stroke-width="3"/>
            <rect x="130" y="158" width="14" height="24" rx="7" fill="#e8b27a" stroke="#a9713a" stroke-width="3"/>
          </g>
          <g class="p-head">
            <g class="p-ears">
              <ellipse class="p-ear p-ear--l" cx="66" cy="64" rx="16" ry="26" fill="#c98a4b" stroke="#a9713a" stroke-width="3" transform="rotate(-14 66 64)"/>
              <ellipse class="p-ear p-ear--r" cx="154" cy="64" rx="16" ry="26" fill="#c98a4b" stroke="#a9713a" stroke-width="3" transform="rotate(14 154 64)"/>
            </g>
            <circle cx="110" cy="84" r="46" fill="#e8b27a" stroke="#a9713a" stroke-width="3"/>
            <path d="M70 62 q8 -16 26 -18 q10 2 6 16 q-14 4 -32 2 Z" fill="#f7dcb8"/>
            <path d="M150 62 q-8 -16 -26 -18 q-10 2 -6 16 q14 4 32 2 Z" fill="#f7dcb8"/>
            <ellipse cx="110" cy="104" rx="22" ry="17" fill="#f7dcb8"/>
            <ellipse cx="110" cy="97" rx="9" ry="7" fill="#5c3a12"/>
            <g class="p-eyes">
              <g class="p-eye">
                <circle cx="90" cy="78" r="11" fill="#fff" stroke="#5c3a12" stroke-width="2.5"/>
                <circle class="p-pupil" cx="92" cy="80" r="6.5" fill="#3a2410"/>
                <circle cx="94" cy="76" r="2.5" fill="#fff"/>
              </g>
              <g class="p-eye">
                <circle cx="130" cy="78" r="11" fill="#fff" stroke="#5c3a12" stroke-width="2.5"/>
                <circle class="p-pupil" cx="132" cy="80" r="6.5" fill="#3a2410"/>
                <circle cx="134" cy="76" r="2.5" fill="#fff"/>
              </g>
            </g>
            <g class="p-cheeks">
              <circle cx="72" cy="98" r="7" fill="#ff8f7a" opacity=".5"/>
              <circle cx="148" cy="98" r="7" fill="#ff8f7a" opacity=".5"/>
            </g>
            <path class="p-mouth" d="M100 110 q10 10 20 0" fill="none" stroke="#5c3a12" stroke-width="3.5" stroke-linecap="round"/>
            <path class="p-tongue" d="M105 112 q5 12 10 0 Z" fill="#ff8f7a" opacity="0"/>
          </g>
        </g>
      </g>
      <g class="p-food" opacity="0">
        <ellipse cx="58" cy="172" rx="16" ry="6" fill="#c98a4b"/>
        <ellipse cx="58" cy="168" rx="16" ry="6" fill="#e8b27a"/>
        <circle cx="50" cy="162" r="3" fill="#a9713a"/>
        <circle cx="62" cy="160" r="3" fill="#a9713a"/>
      </g>
      <g class="p-toy" opacity="0">
        <circle cx="176" cy="120" r="12" fill="#ff6f91" stroke="#c2425e" stroke-width="3"/>
        <path d="M176 108 v-14 M168 100 q8 -10 16 0" fill="none" stroke="#c2425e" stroke-width="3" stroke-linecap="round"/>
      </g>
    </svg>`,

  kitten: `
    <svg class="pet-svg" viewBox="0 0 220 200" role="img" aria-label="Kitten">
      <ellipse cx="110" cy="184" rx="66" ry="10" fill="rgba(31,84,120,.12)"/>
      <g class="p-all">
        <g class="p-tail">
          <path class="p-tail__seg" d="M162 156 q36 -4 42 -30" fill="none" stroke="#b48cd6" stroke-width="13" stroke-linecap="round"/>
        </g>
        <g class="p-body">
          <ellipse cx="118" cy="152" rx="42" ry="28" fill="#cdb2e8" stroke="#8e64b8" stroke-width="3"/>
          <g class="p-legs">
            <rect x="94" y="160" width="13" height="22" rx="6.5" fill="#cdb2e8" stroke="#8e64b8" stroke-width="3"/>
            <rect x="128" y="160" width="13" height="22" rx="6.5" fill="#cdb2e8" stroke="#8e64b8" stroke-width="3"/>
          </g>
          <g class="p-head">
            <g class="p-ears">
              <g class="p-ear p-ear--l">
                <path d="M74 54 L62 16 L100 42 Z" fill="#cdb2e8" stroke="#8e64b8" stroke-width="3" stroke-linejoin="round"/>
                <path d="M75 48 L69 30 L90 43 Z" fill="#f0e4fa"/>
              </g>
              <g class="p-ear p-ear--r">
                <path d="M146 54 L158 16 L120 42 Z" fill="#cdb2e8" stroke="#8e64b8" stroke-width="3" stroke-linejoin="round"/>
                <path d="M145 48 L151 30 L130 43 Z" fill="#f0e4fa"/>
              </g>
            </g>
            <circle cx="110" cy="88" r="44" fill="#cdb2e8" stroke="#8e64b8" stroke-width="3"/>
            <ellipse cx="110" cy="106" rx="20" ry="15" fill="#f0e4fa"/>
            <path class="p-nose" d="M105 98 q5 6 10 0 q-5 -6 -10 0 Z" fill="#8e64b8"/>
            <g class="p-eyes">
              <g class="p-eye">
                <ellipse cx="90" cy="80" rx="11" ry="12" fill="#fff" stroke="#5c3a72" stroke-width="2.5"/>
                <ellipse class="p-pupil" cx="90" cy="81" rx="5" ry="7" fill="#3a2410"/>
                <circle cx="93" cy="75" r="2.5" fill="#fff"/>
              </g>
              <g class="p-eye">
                <ellipse cx="130" cy="80" rx="11" ry="12" fill="#fff" stroke="#5c3a72" stroke-width="2.5"/>
                <ellipse class="p-pupil" cx="130" cy="81" rx="5" ry="7" fill="#3a2410"/>
                <circle cx="133" cy="75" r="2.5" fill="#fff"/>
              </g>
            </g>
            <g class="p-cheeks">
              <circle cx="72" cy="102" r="7" fill="#ff8f7a" opacity=".5"/>
              <circle cx="148" cy="102" r="7" fill="#ff8f7a" opacity=".5"/>
            </g>
            <g class="p-whiskers" stroke="#8e64b8" stroke-width="2" stroke-linecap="round" fill="none">
              <path d="M86 100 l-16 -4 M86 104 l-17 2 M134 100 l16 -4 M134 104 l17 2"/>
            </g>
            <path class="p-mouth" d="M103 108 q3.5 4 7 0 M110 108 q3.5 4 7 0" fill="none" stroke="#5c3a72" stroke-width="2.5" stroke-linecap="round"/>
          </g>
        </g>
      </g>
      <g class="p-food" opacity="0">
        <ellipse cx="56" cy="172" rx="16" ry="6" fill="#8e64b8"/>
        <ellipse cx="56" cy="168" rx="16" ry="6" fill="#cdb2e8"/>
        <circle cx="50" cy="162" r="3" fill="#8e64b8"/>
        <circle cx="62" cy="160" r="3" fill="#8e64b8"/>
      </g>
      <g class="p-toy" opacity="0">
        <circle cx="178" cy="122" r="11" fill="#ff6f91" stroke="#c2425e" stroke-width="3"/>
        <path d="M178 111 v-16 M170 100 q8 -12 16 0" fill="none" stroke="#c2425e" stroke-width="3" stroke-linecap="round"/>
      </g>
    </svg>`,

  bunny: `
    <div class="pet-stage pet-stage--bunny pet-stage--png" role="img" aria-label="Rabbit pet">
      <img class="bunny-pose bunny-pose--open" src="images/bunny-open.png" alt="" draggable="false">
      <img class="bunny-pose bunny-pose--blink" src="images/bunny-blink.png" alt="" draggable="false">
      <img class="bunny-pose bunny-pose--hop" src="images/bunny-hop.png" alt="" draggable="false">
    </div>`,

  fox: `
    <svg class="pet-svg" viewBox="0 0 220 200" role="img" aria-label="Fox">
      <ellipse cx="110" cy="184" rx="70" ry="10" fill="rgba(31,84,120,.12)"/>
      <g class="p-all">
        <g class="p-tail">
          <path class="p-tail__seg" d="M162 148 q34 -12 40 -34" fill="none" stroke="#f2925a" stroke-width="20" stroke-linecap="round"/>
          <path class="p-tail__tip" d="M196 112 q6 -4 6 -10" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/>
        </g>
        <g class="p-body">
          <ellipse cx="118" cy="150" rx="42" ry="29" fill="#f2925a" stroke="#c96a3a" stroke-width="3"/>
          <g class="p-legs">
            <rect x="94" y="158" width="14" height="24" rx="7" fill="#5c3a28"/>
            <rect x="128" y="158" width="14" height="24" rx="7" fill="#5c3a28"/>
          </g>
          <g class="p-head">
            <g class="p-ears">
              <g class="p-ear p-ear--l">
                <path d="M72 56 L58 14 L102 42 Z" fill="#f2925a" stroke="#c96a3a" stroke-width="3" stroke-linejoin="round"/>
                <path d="M74 48 L66 26 L92 42 Z" fill="#3a2418"/>
              </g>
              <g class="p-ear p-ear--r">
                <path d="M148 56 L162 14 L118 42 Z" fill="#f2925a" stroke="#c96a3a" stroke-width="3" stroke-linejoin="round"/>
                <path d="M146 48 L154 26 L128 42 Z" fill="#3a2418"/>
              </g>
            </g>
            <path d="M66 84 a44 44 0 0 1 88 0 q0 20 -18 24 l-52 0 q-18 -4 -18 -24 Z" fill="#f2925a" stroke="#c96a3a" stroke-width="3"/>
            <path d="M66 92 q0 18 18 22 l10 0 q-16 -10 -12 -30 q-14 0 -16 8 Z" fill="#fff"/>
            <path d="M154 92 q0 18 -18 22 l-10 0 q16 -10 12 -30 q14 0 16 8 Z" fill="#fff"/>
            <ellipse cx="110" cy="108" rx="20" ry="14" fill="#fff"/>
            <ellipse class="p-nose" cx="110" cy="101" rx="8" ry="6" fill="#3a2418"/>
            <g class="p-eyes">
              <g class="p-eye">
                <circle cx="90" cy="78" r="10" fill="#fff" stroke="#5c3a28" stroke-width="2.5"/>
                <circle class="p-pupil" cx="92" cy="80" r="6" fill="#3a2410"/>
                <circle cx="94" cy="76" r="2.5" fill="#fff"/>
              </g>
              <g class="p-eye">
                <circle cx="130" cy="78" r="10" fill="#fff" stroke="#5c3a28" stroke-width="2.5"/>
                <circle class="p-pupil" cx="132" cy="80" r="6" fill="#3a2410"/>
                <circle cx="134" cy="76" r="2.5" fill="#fff"/>
              </g>
            </g>
            <g class="p-cheeks">
              <circle cx="72" cy="98" r="7" fill="#ff8f7a" opacity=".5"/>
              <circle cx="148" cy="98" r="7" fill="#ff8f7a" opacity=".5"/>
            </g>
            <path class="p-mouth" d="M102 108 q8 8 16 0" fill="none" stroke="#5c3a28" stroke-width="3" stroke-linecap="round"/>
          </g>
        </g>
      </g>
      <g class="p-food" opacity="0">
        <path d="M48 166 q4 -8 10 -4 q6 -6 12 -2 q8 -2 8 6 q0 8 -15 8 q-15 0 -15 -8 Z" fill="#e8b27a" stroke="#a9713a" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="58" cy="162" r="2.5" fill="#a9713a"/>
        <circle cx="70" cy="164" r="2.5" fill="#a9713a"/>
      </g>
      <g class="p-toy" opacity="0">
        <circle cx="176" cy="124" r="12" fill="#ff6f91" stroke="#c2425e" stroke-width="3"/>
        <path d="M176 112 v-16 M168 102 q8 -12 16 0" fill="none" stroke="#c2425e" stroke-width="3" stroke-linecap="round"/>
      </g>
    </svg>`,
};

const PET_ART = {
  goldfish: `<div class="pet-stage pet-stage--goldfish" role="img" aria-label="Goldfish pet">${PET_SVG.goldfish}</div>`,
  puppy:    `<div class="pet-stage pet-stage--puppy" role="img" aria-label="Puppy pet">${PET_SVG.puppy}</div>`,
  kitten:   `<div class="pet-stage pet-stage--kitten" role="img" aria-label="Kitten pet">${PET_SVG.kitten}</div>`,
  bunny:    `<div class="pet-stage pet-stage--bunny pet-stage--png" role="img" aria-label="Rabbit pet">
      <img class="bunny-pose bunny-pose--open" src="images/bunny-open.png" alt="" draggable="false">
      <img class="bunny-pose bunny-pose--blink" src="images/bunny-blink.png" alt="" draggable="false">
      <img class="bunny-pose bunny-pose--hop" src="images/bunny-hop.png" alt="" draggable="false">
    </div>`,
  fox:      `<div class="pet-stage pet-stage--fox" role="img" aria-label="Fox pet">${PET_SVG.fox}</div>`,
};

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

function petSpeciesLabel(s) { return s[0].toUpperCase() + s.slice(1); }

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

/* ---------- Bunny PNG poses ----------
 * Poses (approved sprite sheet slices, downscaled to 260px): bunny-open,
 * bunny-blink, bunny-hop. Only the automatic idle sway runs: a gentle
 * body-sway (CSS keyframes, transform-only, GPU-composited) plus an
 * occasional blink. The hop/ear-twitch animations were removed per feedback.
 * None of this touches the points ledger. */

const BUNNY_TIMING = {
  blinkMin: 3200, blinkMax: 6000, blinkDur: 240,
};

function rand(min, max) { return min + Math.random() * (max - min); }

function startBunnyIdle(stage) {
  if (!stage || !stage.classList.contains("pet-stage--png")) return;
  stopBunnyIdle(stage);

  stage.__t = {};

  // Pre-decode the blink pose: no first-use decode stall.
  const blink = stage.querySelector(".bunny-pose--blink");
  if (blink && blink.decode) blink.decode().catch(() => {});

  const busy = () => stage.classList.contains("anim-play");

  const scheduleBlink = () => {
    stage.__t.blink = setTimeout(() => {
      if (document.hidden || busy()) { scheduleBlink(); return; }
      stage.classList.add("is-blinking");
      stage.__t.blinkOff = setTimeout(() => stage.classList.remove("is-blinking"), BUNNY_TIMING.blinkDur);
      scheduleBlink();
    }, rand(BUNNY_TIMING.blinkMin, BUNNY_TIMING.blinkMax));
  };
  scheduleBlink();
}

function stopBunnyIdle(stage) {
  if (!stage) return;
  if (stage.__t) Object.values(stage.__t).forEach(clearTimeout);
  stage.__t = null;
  stage.classList.remove("is-blinking", "is-hopping", "is-twitching");
}

function petChoiceBtn(s, chosen) {
  const a = PET_ACCENTS[s] || {};
  return `
    <button class="pet-choice" data-species="${s}" role="radio" aria-checked="${chosen === s}"
      aria-label="Select ${petSpeciesLabel(s)}" style="--pet-bg:${a.bg};--pet-border:${a.border}">
      <span class="pet-choice__art">${PET_ART[s]}</span>
      <span class="pet-choice__label">${petSpeciesLabel(s)}</span>
    </button>`;
}

function renderPetPage() {
  const host = document.getElementById("pet-page");
  if (!host) return;
  const me = Account.current();

  if (!me) {
    // Friendly signed-out preview. "Sign in to adopt" remembers this page so
    // the demo sign-in flow returns the visitor straight back to My Pet.
    host.innerHTML = `
      <section class="card pet-signedout">
        <div class="pet-signedout__art">${PET_ART.bunny}</div>
        <h2 class="pet-signedout__title">Adopt a campus companion!</h2>
        <p class="pet-signedout__text">Every student can adopt a pet. Feed, clean and play with it
          once a day to earn reward points — your pet lives on this account.</p>
        <button class="btn-primary" id="pet-signin-btn">Sign in to adopt</button>
        <p class="auth-hint">Tip: use a demo account from the Profile sign-in card.</p>
      </section>`;
    document.getElementById("pet-signin-btn").addEventListener("click", () => {
      sessionStorage.setItem("sape_auth_return", "my-pet.html");
      location.href = "profile.html";
    });
    return;
  }

  const pet = PetStore.load(me.email);

  if (!pet) {
    // Pre-adoption: five selectable cards + larger live preview + labelled name
    // field + "Adopt pet". Validation messages explain what is missing.
    host.innerHTML = `
      <section class="card pet-card">
        <p class="pet-card__hint">Choose a companion, give it a name, then adopt!</p>
        <div class="pet-picker" id="pet-picker" role="radiogroup" aria-label="Choose your pet">
          ${Object.keys(PET_ART).map((s) => petChoiceBtn(s, null)).join("")}
        </div>
        <div class="pet-preview">
          <div class="pet-art pet-art--preview" id="pet-preview-art">${PET_ART.goldfish}</div>
          <div class="pet-preview__side">
            <label class="auth-label" for="pet-name-input">Pet name</label>
            <input class="auth-input" id="pet-name-input" maxlength="24"
              placeholder="e.g. Mochi, Milo">
            <p class="auth-hint">Letters, numbers and spaces only.</p>
            <button class="btn-primary" id="pet-adopt-btn" disabled>Adopt pet</button>
            <div id="pet-adopt-msg" class="auth-result" role="alert"></div>
          </div>
        </div>
      </section>`;

    let chosen = null; // nothing selected until the student picks a card
    const msg = document.getElementById("pet-adopt-msg");
    const nameInput = document.getElementById("pet-name-input");
    const adoptBtn = document.getElementById("pet-adopt-btn");

    function updateAdoptState() {
      const ready = chosen && nameInput.value.trim();
      adoptBtn.disabled = !ready;
      msg.classList.remove("auth-result--error");
      if (!chosen && !nameInput.value.trim()) { msg.textContent = ""; return; }
      if (!chosen) { msg.classList.add("auth-result--error"); msg.textContent = "Pick a pet above to continue."; return; }
      if (!nameInput.value.trim()) { msg.classList.add("auth-result--error"); msg.textContent = "Give your pet a name to continue."; return; }
      msg.textContent = "All set — " + petSpeciesLabel(chosen) + " is ready to be adopted!";
    }

    host.querySelectorAll("[data-species]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chosen = btn.dataset.species;
        host.querySelectorAll(".pet-choice").forEach((b) => {
          b.classList.toggle("is-selected", b === btn);
          b.setAttribute("aria-checked", String(b === btn));
        });
        document.getElementById("pet-preview-art").innerHTML = PET_ART[chosen];
        updateAdoptState();
        // preview plays the automatic idle animation for the selected pet
        startBunnyIdle(document.querySelector("#pet-preview-art .pet-stage"));
      });
    });

    nameInput.addEventListener("input", updateAdoptState);

    adoptBtn.addEventListener("click", () => {
      const name = nameInput.value.trim();
      msg.classList.remove("auth-result--error");
      if (!chosen) { msg.classList.add("auth-result--error"); msg.textContent = "Please choose a pet first."; return; }
      if (!name) { msg.classList.add("auth-result--error"); msg.textContent = "Please give your pet a name — it cannot be blank."; return; }
      if (!/^[A-Za-z0-9 ]+$/.test(name)) { msg.classList.add("auth-result--error"); msg.textContent = "Pet name must use English letters, numbers and spaces only."; return; }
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
          ${a.label}</button>
      </li>`;
  }).join("");

  host.innerHTML = `
    <section class="card pet-card">
      <div class="pet-preview pet-preview--adopted">
        <div class="pet-art" id="pet-art">${PET_ART[pet.species] || ""}</div>
        <div class="pet-preview__side">
          <p class="pet-name" id="pet-name">${esc(pet.name)}</p>
          <p class="pet-species">${petSpeciesLabel(pet.species)}</p>
          <p class="pet-reaction" id="pet-reaction">Your ${esc(pet.species)} is waiting for you…</p>
          <button class="btn-secondary btn-small" id="pet-rename-btn">Rename</button>
        </div>
      </div>
      <ul class="tx-list" id="pet-actions">${actionRows}</ul>
      <p class="auth-hint">Each action can be claimed once per day (Malaysia time). Points go to your Rewards balance.</p>
    </section>`;

  // adopted bunny: automatic idle animation (breathing/blink/twitch/auto-hop)
  startBunnyIdle(document.querySelector("#pet-art .pet-stage"));

  document.getElementById("pet-rename-btn").addEventListener("click", () => {
    const modal = document.getElementById("pet-rename-modal");
    document.getElementById("pet-rename-body").innerHTML = `
      <p class="appearance-row"><span class="appearance-label">Pet name (cannot be blank)</span></p>
      <input class="auth-input" id="pet-rename-input" maxlength="24" value="${esc(pet.name)}">
      <p class="auth-hint">Letters, numbers and spaces only.</p>`;
    modal.hidden = false;
    const input = document.getElementById("pet-rename-input");
    input.focus();
    document.getElementById("pet-rename-save").onclick = () => {
      const trimmed = input.value.trim();
      if (!trimmed) { showToast("Pet name cannot be blank."); return; }
      if (!/^[A-Za-z0-9 ]+$/.test(trimmed)) { showToast("Pet name must use English letters, numbers and spaces only."); return; }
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
  document.getElementById("pet-rename-cancel")?.addEventListener("click", () => {
    document.getElementById("pet-rename-modal").hidden = true;
  });
});
