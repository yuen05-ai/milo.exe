/* milo.exe — My Pet feature (sape punya) · Module 4 profile extension
 *
 * Five original pet illustrations drawn as inline SVG (transparent background,
 * rounded shapes, soft hand-drawn outlines, dot eyes, rosy cheeks, pastel).
 * Each pet has its own pose + expression and its own species reaction text.
 *
 * PET store (localStorage key "sape_punya_pet"), per student email:
 *   { email, species, name, adoptedAt, claims: { feed: "YYYY-MM-DD", clean: "...", play: "..." } }
 * Claim dates are Malaysia-time days (YYYY-MM-DD), so refreshing the page or
 * renaming never resets a daily claim — only the calendar day does.
 *
 * Points go through the shared Module 3 ledger (Store.addTransaction) so the
 * balance and Points History stay single-source-of-truth.
 */

const PET_ART = {
  goldfish: `
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Goldfish pet">
      <g stroke="#7a5a3a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <!-- bubbles -->
        <circle cx="178" cy="38" r="9" fill="#cfe9f7" opacity="0.9"/>
        <circle cx="192" cy="60" r="6" fill="#cfe9f7" opacity="0.9"/>
        <circle cx="168" cy="20" r="4" fill="#cfe9f7" opacity="0.9"/>
        <!-- tail -->
        <path d="M52 100 Q22 74 30 100 Q22 126 52 100 Z" fill="#ffb4a2"/>
        <!-- body -->
        <ellipse cx="108" cy="100" rx="58" ry="44" fill="#ffd166"/>
        <!-- top fin -->
        <path d="M96 58 Q112 34 132 56 Q118 60 112 62 Z" fill="#ffb4a2"/>
        <!-- side fin -->
        <path d="M120 122 Q134 140 118 144 Q110 134 112 126 Z" fill="#ffb4a2"/>
        <!-- cheek -->
        <circle cx="82" cy="112" r="9" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <!-- dot eye -->
        <circle cx="76" cy="92" r="6" fill="#3a2f2a" stroke="none"/>
        <!-- smile -->
        <path d="M68 104 Q76 112 86 106"/>
        <!-- belly -->
        <path d="M70 122 Q108 150 148 120" stroke-width="3" opacity="0.5"/>
      </g>
    </svg>`,
  puppy: `
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Puppy pet">
      <g stroke="#8a6242" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <!-- ball it is chasing -->
        <circle cx="186" cy="140" r="16" fill="#9ad0f0"/>
        <path d="M172 136 Q186 128 200 136" stroke-width="3"/>
        <!-- ears -->
        <path d="M58 62 Q40 30 66 34 Q74 52 72 66 Z" fill="#a87552"/>
        <path d="M118 62 Q136 30 110 34 Q102 52 104 66 Z" fill="#a87552"/>
        <!-- head -->
        <ellipse cx="88" cy="92" rx="46" ry="42" fill="#f2d3ab"/>
        <!-- muzzle -->
        <ellipse cx="88" cy="106" rx="22" ry="15" fill="#fbe9d3"/>
        <!-- nose -->
        <ellipse cx="88" cy="100" rx="7" ry="5" fill="#6b4a35" stroke="none"/>
        <!-- front paws mid-run -->
        <path d="M62 158 Q56 172 70 172" />
        <path d="M112 158 Q120 172 106 172"/>
        <!-- body hint -->
        <path d="M60 128 Q44 148 62 158 M114 128 Q130 148 114 158"/>
        <!-- cheeks -->
        <circle cx="56" cy="102" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <circle cx="120" cy="102" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <!-- dot eyes (one squished happy eye) -->
        <circle cx="72" cy="82" r="6" fill="#3a2f2a" stroke="none"/>
        <path d="M100 82 Q106 76 112 82"/>
        <!-- happy open smile -->
        <path d="M78 108 Q88 118 98 108"/>
        <!-- tongue -->
        <path d="M84 114 Q88 124 92 114" fill="#f89898" stroke-width="3"/>
      </g>
    </svg>`,
  kitten: `
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Kitten pet">
      <g stroke="#6e5a50" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <!-- toy mouse it pounces on -->
        <ellipse cx="180" cy="156" rx="14" ry="9" fill="#c9b8ae"/>
        <circle cx="192" cy="152" r="3" fill="#6e5a50" stroke="none"/>
        <path d="M180 148 Q186 138 192 146" stroke-width="3"/>
        <!-- ears -->
        <path d="M62 56 L52 26 L82 44 Z" fill="#f4c7c7"/>
        <path d="M114 56 L124 26 L94 44 Z" fill="#f4c7c7"/>
        <!-- head + crouched body (pounce pose) -->
        <ellipse cx="88" cy="92" rx="44" ry="40" fill="#fbe3e0"/>
        <ellipse cx="104" cy="146" rx="40" ry="24" fill="#fbe3e0"/>
        <!-- tail curled up -->
        <path d="M140 148 Q176 138 168 108 Q164 96 152 102"/>
        <!-- front paws stretched (pounce) -->
        <path d="M70 158 Q58 166 66 172 M90 160 Q84 168 92 172"/>
        <!-- cheeks -->
        <circle cx="58" cy="100" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <circle cx="118" cy="100" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <!-- dot eyes -->
        <circle cx="72" cy="86" r="6" fill="#3a2f2a" stroke="none"/>
        <circle cx="104" cy="86" r="6" fill="#3a2f2a" stroke="none"/>
        <!-- whiskers + w-shaped kitty mouth -->
        <path d="M62 104 L46 102 M62 110 L48 112" stroke-width="3"/>
        <path d="M114 104 L130 102 M114 110 L128 112" stroke-width="3"/>
        <path d="M80 106 Q86 112 88 106 Q90 112 96 106"/>
      </g>
    </svg>`,
  bunny: `
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bunny pet">
      <g stroke="#8a7a6e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <!-- carrot it found -->
        <path d="M176 148 L190 176 L166 172 Z" fill="#f79c6a"/>
        <path d="M178 146 Q176 132 184 128 Q192 134 186 144" fill="#9ccf8f"/>
        <!-- long ears, one flopped -->
        <path d="M70 58 Q58 14 76 14 Q90 18 84 60 Z" fill="#fdf1ec"/>
        <path d="M106 58 Q122 20 106 22 Q92 26 96 62 Z" fill="#fdf1ec"/>
        <!-- head -->
        <ellipse cx="88" cy="96" rx="42" ry="38" fill="#fdf1ec"/>
        <!-- paws holding carrot up -->
        <path d="M70 152 Q66 162 78 160 M106 152 Q112 162 100 160"/>
        <!-- cheeks -->
        <circle cx="58" cy="106" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <circle cx="118" cy="106" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <!-- dot eyes -->
        <circle cx="74" cy="90" r="6" fill="#3a2f2a" stroke="none"/>
        <circle cx="102" cy="90" r="6" fill="#3a2f2a" stroke="none"/>
        <!-- tiny nose + y-shape mouth -->
        <path d="M86 102 L90 102" stroke-width="5" stroke="#f09090"/>
        <path d="M88 104 Q84 110 80 108 M88 104 Q92 110 96 108" stroke-width="3"/>
        <!-- hop motion lines -->
        <path d="M40 170 Q46 164 52 170 M164 120 Q170 114 176 120" stroke-width="3" opacity="0.6"/>
      </g>
    </svg>`,
  fox: `
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Fox pet">
      <g stroke="#a05c3c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <!-- treasure sparkle it is digging for -->
        <path d="M186 132 l4 8 8 4 -8 4 -4 8 -4 -8 -8 -4 8 -4 Z" fill="#ffe08a" stroke-width="3"/>
        <!-- pointed ears with dark tips -->
        <path d="M60 54 L54 22 L86 42 Z" fill="#f4a988"/>
        <path d="M116 54 L122 22 L92 42 Z" fill="#f4a988"/>
        <!-- head -->
        <ellipse cx="88" cy="94" rx="44" ry="40" fill="#f6b28b"/>
        <!-- white muzzle + fox grin -->
        <path d="M66 108 Q88 132 110 108 Q88 122 66 108 Z" fill="#fdf1ec"/>
        <!-- digging paw -->
        <path d="M74 152 Q68 166 84 164"/>
        <!-- big curled tail -->
        <path d="M132 140 Q172 148 170 112 Q168 92 146 100" fill="#f4a988"/>
        <!-- cheeks -->
        <circle cx="58" cy="104" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <circle cx="118" cy="104" r="8" fill="#f8a5a5" opacity="0.85" stroke="none"/>
        <!-- dot eyes, excited wide -->
        <circle cx="70" cy="88" r="6" fill="#3a2f2a" stroke="none"/>
        <circle cx="106" cy="88" r="6" fill="#3a2f2a" stroke="none"/>
        <!-- nose -->
        <ellipse cx="88" cy="102" rx="6" ry="4" fill="#6b4a35" stroke="none"/>
        <!-- smile -->
        <path d="M78 112 Q88 120 98 112"/>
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
  // Returns { ok, reaction } or { ok: false, reason: "already" }.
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
