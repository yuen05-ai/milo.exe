/* milo.exe — Sape Assistant (Phase: functional FAQ assistant)
 * Frontend-only rule-based support assistant embedded in the existing
 * floating chat launcher panel (window.SapeChatLauncher).
 *
 * Architecture:
 *  - Knowledge base: js/sape-assistant-knowledge.js (window.SapeAssistantKnowledge)
 *  - This file: matching engine, conversation view inside the launcher panel,
 *    LocalStorage persistence (sape_assistant_chat_v1), i18n (sape_punya_lang).
 *
 * Safety rules implemented:
 *  - User messages rendered via textContent (never innerHTML).
 *  - No external AI/API requests; guidance + navigation only.
 *  - Duplicate-instance and duplicate-listener protection.
 *  - Pending typing timers cancelled when conversation is cleared/closed.
 */
"use strict";

(function () {
  if (window.SapeAssistant) return; // duplicate-instance guard

  const STORAGE_KEY = "sape_assistant_chat_v1";
  const TYPING_MS = 700;
  const CONFIDENT = 3.2;      // confident score threshold
  const AMBIGUOUS = 2.0;      // below this → fallback

  const UI_I18N = {
    en: {
      as_name: "Sape Assistant", as_sub: "Automated campus support",
      as_back: "Back to menu", as_close: "Close chat", as_clear: "Clear conversation",
      as_input_ph: "Ask a question…", as_send: "Send", as_faq: "Automated FAQ support",
      as_typing: "Sape Assistant is typing…",
      as_welcome: "Hi there! I'm Sape Assistant, your campus companion. I can help you find lost items, borrow or lend items, earn rewards and navigate SapePunya. What would you like help with?",
      as_fallback: "I'm here to help with SapePunya. I can assist you with lost items, borrowing, lending, rewards and account features. Which of these would you like help with?",
      as_clarify: "Did you mean one of these?",
      as_suggest_title: "Suggested questions",
    },
    bm: {
      as_name: "Sape Assistant", as_sub: "Sokongan kampus automatik",
      as_back: "Kembali ke menu", as_close: "Tutup sembang", as_clear: "Kosongkan perbualan",
      as_input_ph: "Tanya soalan…", as_send: "Hantar", as_faq: "Sokongan FAQ automatik",
      as_typing: "Sape Assistant sedang menaip…",
      as_welcome: "Helo! Saya Sape Assistant, rakan kampus anda. Saya boleh bantu cari item hilang, pinjam atau pinjamkan item, kumpul ganjaran dan navigasi SapePunya. Apa yang anda perlukan bantuan?",
      as_fallback: "Saya di sini untuk bantu dengan SapePunya. Saya boleh bantu dengan item hilang, pinjaman, ganjaran dan ciri akaun. Mana satu yang anda ingin bantu?",
      as_clarify: "Adakah anda maksudkan salah satu ini?",
      as_suggest_title: "Soalan cadangan",
    },
  };

  // Conversation state
  let messages = [];          // { role: "user"|"bot", text, actions?, quick? }
  let lastTopic = null;       // last confident intent id
  let typingTimer = null;
  let built = false;
  let view = "menu";          // "menu" | "assistant"

  function t(key) {
    let lang = "en";
    try {
      const v = localStorage.getItem("sape_punya_lang");
      lang = (v && v !== "zh" && UI_I18N[v]) ? v : "en";
    } catch (e) {}
    return (UI_I18N[lang] && UI_I18N[lang][key]) || UI_I18N.en[key] || key;
  }
  function lang() {
    try {
      const v = localStorage.getItem("sape_punya_lang");
      return (v && v !== "zh") ? v : "en";
    } catch (e) { return "en"; }
  }

  /* ---------- persistence ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.messages)) {
        messages = data.messages.slice(-60);
        lastTopic = data.lastTopic || null;
      }
    } catch (e) { messages = []; }
  }
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages: messages.slice(-60), lastTopic }));
    } catch (e) { /* storage unavailable — session-only chat */ }
  }
  function clear() {
    messages = [];
    lastTopic = null;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    if (typingTimer) { clearTimeout(typingTimer); typingTimer = null; }
  }

  /* ---------- matching engine ---------- */
  function normalize(s) {
    return String(s || "").toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  // bounded Levenshtein distance (early exit once over budget)
  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const prev = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      let best = prev[0];
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        best = Math.min(best, cur[j]);
      }
      if (best > max) return max + 1;
      for (let j = 0; j <= b.length; j++) prev[j] = cur[j];
    }
    return prev[b.length];
  }
  // cheap typo tolerance: distance 1 for tokens >= 5 chars (borow↔borrow),
  // distance 2 for tokens >= 8 chars
  function fuzzyEq(a, b) {
    if (a === b) return true;
    if (a.length >= 5 && editDistance(a, b, 1) <= 1) return true;
    if (a.length >= 8 && editDistance(a, b, 2) <= 2) return true;
    if (a.length >= 7 && b.length >= 7) {
      const short = a.length < b.length ? a : b, long = a.length < b.length ? b : a;
      if (long.includes(short)) return true;
    }
    return false;
  }

  function scoreIntent(intent, norm) {
    let score = 0;
    const tokens = norm.split(" ");
    // phrase matches from curated question variations (strongest signal)
    const phrases = [...(intent.q.en || []), ...(intent.q.bm || [])].map(normalize);
    for (const ph of phrases) {
      if (!ph) continue;
      if (norm === ph) score += 6 + intent.weight;
      else if (norm.includes(ph) && ph.length >= 5) score += 4 + intent.weight;
      else if (ph.includes(norm) && norm.length >= 6) score += 2 + intent.weight;
    }
    // keyword hits (token-level, with fuzzy tolerance)
    for (const kw of intent.k || []) {
      const k = normalize(kw);
      if (!k) continue;
      if (k.includes(" ")) {
        if (norm.includes(k)) score += 2.5;
        continue;
      }
      for (const tk of tokens) {
        if (tk === k) score += 1.5;
        else if (fuzzyEq(tk, k)) {
          // typo hit: near-exact keyword gets the same weight as an exact hit
          score += k.length >= 6 ? 1.4 : 1.0;
        }
      }
    }
    return score;
  }

  function rankIntents(text) {
    const norm = normalize(text);
    if (!norm) return [];
    const { INTENTS, ZH_HINTS } = window.SapeAssistantKnowledge;
    const scored = INTENTS.map((it) => ({ intent: it, score: scoreIntent(it, norm) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    // Chinese hints: boost the hinted intent if its score is competitive
    for (const h of ZH_HINTS) {
      if (h.re.test(text)) {
        const hit = scored.find((s) => s.intent.id === h.intent);
        if (hit && hit.score >= 1.5) hit.score += 2.5;
        else if (!hit) {
          const it = INTENTS.find((x) => x.id === h.intent);
          if (it) scored.push({ intent: it, score: 3 });
        }
        break;
      }
    }
    return scored.sort((a, b) => b.score - a.score);
  }

  /* ---------- response building ---------- */
  function buildResponse(text) {
    const ranked = rankIntents(text);
    const L = lang();
    if (!ranked.length || ranked[0].score < AMBIGUOUS) {
      return { role: "bot", text: t("as_fallback"),
        quick: { en: ["I lost an item", "I found an item", "I need to borrow something", "How do I earn points?"],
                 bm: ["Saya hilang item", "Saya jumpa item", "Saya nak pinjam", "Bagaimana kumpul mata?"] } };
    }
    const top = ranked[0];
    // ambiguity: close scores → clarifying question, never a random answer
    if (ranked.length > 1 && top.score - ranked[1].score < 1.0 && top.score < CONFIDENT) {
      const a1 = top.intent, a2 = ranked[1].intent;
      const labels = [a1, a2].map((it) => (it.q[L] && it.q[L][0]) || it.q.en[0]);
      return { role: "bot", text: t("as_clarify"), clarify: labels.map((s, i) => ({ label: s, intent: i === 0 ? a1.id : a2.id })) };
    }
    lastTopic = top.intent.id;
    const response = {
      role: "bot",
      text: (top.intent.a[L]) || top.intent.a.en,
      actions: (top.intent.actions || []).map((id) => ({ id, ...window.SapeAssistantKnowledge.ACTIONS[id] })),
    };
    if (top.intent.qr) response.quick = top.intent.qr[L] || top.intent.qr.en;
    return response;
  }

  // context follow-up: short questions like "is it free?" lean on lastTopic
  function withContext(text) {
    const norm = normalize(text);
    const short = norm.split(" ").length <= 4;
    if (short && lastTopic && norm && !rankIntents(text).length) {
      const kb = window.SapeAssistantKnowledge.INTENTS.find((x) => x.id === lastTopic);
      if (kb) {
        // try free/cost follow-up against previous topic
        if (/free|cost|point|charge|fee|percuma|mata|bayar/.test(norm)) {
          const cost = window.SapeAssistantKnowledge.INTENTS.find((x) => x.id === "rw_borrow_cost");
          return { role: "bot", text: cost.a[lang()] || cost.a.en,
            actions: (cost.actions || []).map((id) => ({ id, ...window.SapeAssistantKnowledge.ACTIONS[id] })) };
        }
        if (/claim|tuntut/.test(norm)) {
          const claim = window.SapeAssistantKnowledge.INTENTS.find((x) => x.id === "lf_claim");
          return { role: "bot", text: claim.a[lang()] || claim.a.en,
            actions: (claim.actions || []).map((id) => ({ id, ...window.SapeAssistantKnowledge.ACTIONS[id] })) };
        }
        return { role: "bot", text: kb.a[lang()] || kb.a.en,
          actions: (kb.actions || []).map((id) => ({ id, ...window.SapeAssistantKnowledge.ACTIONS[id] })) };
      }
    }
    return null;
  }

  /* ---------- DOM / rendering ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
  }

  function build(panel) {
    if (built) return;
    built = true;
    load();
    const root = document.createElement("div");
    root.className = "sape-as";
    root.innerHTML = `
      <div class="sape-as__head">
        <button type="button" class="sape-as__back" data-as-back aria-label="${esc(t("as_back"))}">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg>
        </button>
        <span class="sape-as__avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"
            stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V5"/><circle cx="12" cy="4" r="1"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/><path d="M9 3H5"/><path d="M19 3h-4"/></svg>
        </span>
        <div class="sape-as__id">
          <p class="sape-as__name" data-as-name>${esc(t("as_name"))}</p>
          <p class="sape-as__sub" data-as-sub>${esc(t("as_sub"))}</p>
        </div>
        <button type="button" class="sape-as__clear" data-as-clear aria-label="${esc(t("as_clear"))}" title="${esc(t("as_clear"))}">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
        </button>
        <button type="button" class="sape-as__x" data-as-close aria-label="${esc(t("as_close"))}">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"
            stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
      <div class="sape-as__scroll" data-as-scroll aria-live="polite"></div>
      <form class="sape-as__inputbar" data-as-form autocomplete="off">
        <input type="text" class="sape-as__input" data-as-input placeholder="${esc(t("as_input_ph"))}"
          aria-label="${esc(t("as_input_ph"))}" maxlength="300">
        <button type="submit" class="sape-as__send" data-as-send aria-label="${esc(t("as_send"))}">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></svg>
        </button>
      </form>`;

    // replace the launcher panel content with both views (menu + assistant)
    const launcher = window.SapeChatLauncher;
    const panelOld = panel;
    // The launcher keeps its own menu; we inject the assistant view as a sibling
    // section inside the same panel and toggle between them.
    panelOld.classList.add("chat-launcher__panel--has-assistant");
    const menu = panelOld.querySelector(".chat-launcher__menu-wrap") || panelOld;
    const wrap = document.createElement("div");
    wrap.className = "sape-as__wrap";
    wrap.hidden = true;
    wrap.appendChild(root);
    panelOld.appendChild(wrap);
    this.wrapEl = wrap;
    this.scrollEl = root.querySelector("[data-as-scroll]");

    this.inputEl = root.querySelector("[data-as-input]");

    // bind events once
    root.querySelector("[data-as-back]").addEventListener("click", () => this.showMenu());
    root.querySelector("[data-as-close]").addEventListener("click", () => launcher.close());
    root.querySelector("[data-as-clear]").addEventListener("click", () => {
      clear();
      this.renderConversation(); // re-adds the welcome when history is empty
    });
    root.querySelector("[data-as-form]").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = this.inputEl.value.trim();
      if (!val) return;
      this.inputEl.value = "";
      this.handleUserMessage(val);
    });
    // re-translate on language change
    document.addEventListener("lang:changed", () => this.applyLanguage());
    this.renderConversation();
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  window.SapeAssistant = {
    open: false,

    // called by the launcher when the third option is clicked
    show() {
      const launcher = window.SapeChatLauncher;
      const panel = launcher && launcher.root && launcher.root.querySelector(".chat-launcher__panel");
      if (!panel) return;
      this.build(panel);
      view = "assistant";
      panel.querySelector(".chat-launcher__menu-wrap")?.setAttribute("hidden", "");
      panel.querySelector(".sape-as__wrap").hidden = false;
      panel.classList.add("chat-launcher__panel--assistant");
      launcher.root.querySelector(".chat-launcher__head")?.setAttribute("hidden", "");
      this.open = true;
      if (!messages.length) this.pushWelcome();
      this.renderConversation();
      setTimeout(() => this.inputEl && this.inputEl.focus(), 60);
    },

    showMenu() {
      const launcher = window.SapeChatLauncher;
      const panel = launcher && launcher.root && launcher.root.querySelector(".chat-launcher__panel");
      if (!panel) return; // launcher not rendered yet
      view = "menu";
      this.open = false;
      const wrap = panel.querySelector(".sape-as__wrap");
      if (wrap) wrap.hidden = true;
      panel.querySelector(".chat-launcher__menu-wrap")?.removeAttribute("hidden");
      panel.classList.remove("chat-launcher__panel--assistant");
      panel.querySelector(".chat-launcher__head")?.removeAttribute("hidden");
      // conversation persists — only the view toggles
    },

    hideForClose() {
      // panel fully closed; conversation stays persisted
    },

    // true while a reply is pending (typing indicator showing). The launcher
    // consults this to avoid an outside click dismissing the panel mid-reply.
    isBusy() {
      return typingTimer !== null;
    },

    pushWelcome() {
      messages.push({ role: "bot", text: t("as_welcome"), quick: {
        en: ["I lost an item", "I found an item", "I need to borrow something", "How do I lend an item?", "How do I earn points?", "How do I redeem rewards?"],
        bm: ["Saya hilang item", "Saya jumpa item", "Saya nak pinjam", "Bagaimana pinjamkan item?", "Bagaimana kumpul mata?", "Bagaimana tebus ganjaran?"],
      }});
      save();
    },

    // bubble renderer — user text via textContent only
    bubble(msg) {
      const row = el("div", "sape-as__row sape-as__row--" + (msg.role === "user" ? "user" : "bot"));
      if (msg.role === "bot") {
        const av = el("span", "sape-as__bubble-av");
        av.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V5"/><circle cx="12" cy="4" r="1"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/><path d="M9 3H5"/><path d="M19 3h-4"/></svg>`;
        row.appendChild(av);
      }
      const bubble = el("div", "sape-as__bubble");
      bubble.textContent = msg.text; // safe: textContent only
      row.appendChild(bubble);
      if (msg.actions && msg.actions.length) {
        const act = el("div", "sape-as__actions");
        msg.actions.forEach((a) => {
          if (!a || !a.href) return;
          const b = el("button", "sape-as__navbtn");
          b.type = "button";
          b.textContent = a[lang()] || a.en;
          b.addEventListener("click", () => { window.location.href = a.href; });
          act.appendChild(b);
        });
        row.appendChild(act);
      }
      if (msg.clarify && msg.clarify.length) {
        const act = el("div", "sape-as__actions");
        msg.clarify.forEach((c) => {
          const b = el("button", "sape-as__navbtn sape-as__navbtn--ghost");
          b.type = "button";
          b.textContent = c.label;
          b.addEventListener("click", () => {
            const kb = window.SapeAssistantKnowledge.INTENTS.find((x) => x.id === c.intent);
            if (!kb) return;
            messages.push({ role: "user", text: c.label });
            messages.push({ role: "bot", text: kb.a[lang()] || kb.a.en,
              actions: (kb.actions || []).map((id) => ({ id, ...window.SapeAssistantKnowledge.ACTIONS[id] })),
              quick: kb.qr ? (kb.qr[lang()] || kb.qr.en) : null });
            lastTopic = kb.id; save();
            this.renderConversation(); this.scrollDown();
          });
          act.appendChild(b);
        });
        row.appendChild(act);
      }
      // quick replies may be stored as {en:[],bm:[]} (persisted) or already
      // localized arrays (runtime responses) — normalize here
      let quickLabels = msg.quick;
      if (quickLabels && !Array.isArray(quickLabels)) {
        quickLabels = quickLabels[lang()] || quickLabels.en || [];
      }
      if (quickLabels && quickLabels.length) {
        const q = el("div", "sape-as__chips");
        quickLabels.forEach((label) => {
          const chip = el("button", "sape-as__chip");
          chip.type = "button";
          chip.textContent = label;
          chip.addEventListener("click", () => this.handleUserMessage(label));
          q.appendChild(chip);
        });
        row.appendChild(q);
      }
      return row;
    },

    renderConversation() {
      if (!this.scrollEl) return;
      if (!messages.length) {
        this.pushWelcome();
        save();
      }
      this.scrollEl.replaceChildren();
      messages.forEach((m) => this.scrollEl.appendChild(this.bubble(m)));
      this.scrollDown();
    },

    scrollDown() {
      if (!this.scrollEl) return;
      requestAnimationFrame(() => { this.scrollEl.scrollTop = this.scrollEl.scrollHeight; });
    },

    handleUserMessage(text) {
      if (typingTimer) { clearTimeout(typingTimer); typingTimer = null; }
      messages.push({ role: "user", text });
      save();
      this.renderConversation();
      // typing indicator
      const typing = el("div", "sape-as__row sape-as__row--bot sape-as__typing-row");
      const av = el("span", "sape-as__bubble-av");
      av.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="3"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/></svg>`;
      typing.appendChild(av);
      const dots = el("span", "sape-as__typing", "•••");
      dots.setAttribute("aria-label", t("as_typing"));
      typing.appendChild(dots);
      this.scrollEl.appendChild(typing);
      this.scrollDown();
      typingTimer = setTimeout(() => {
        typing.remove();
        typingTimer = null;
        const resp = withContext(text) || buildResponse(text);
        messages.push(resp);
        save();
        this.renderConversation();
      }, TYPING_MS);
    },

    applyLanguage() {
      const root = this.wrapEl && this.wrapEl.querySelector(".sape-as");
      if (!root) return;
      root.querySelector("[data-as-name]").textContent = t("as_name");
      root.querySelector("[data-as-sub]").textContent = t("as_sub");
      root.querySelector("[data-as-input]").placeholder = t("as_input_ph");
      root.querySelector("[data-as-back]").setAttribute("aria-label", t("as_back"));
      root.querySelector("[data-as-close]").setAttribute("aria-label", t("as_close"));
      root.querySelector("[data-as-clear]").setAttribute("aria-label", t("as_clear"));
      root.querySelector("[data-as-send]").setAttribute("aria-label", t("as_send"));
      // re-render bubbles in the new language (persisted texts keep original lang)
      this.renderConversation();
    },

    build,
  };
})();
