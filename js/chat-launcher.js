/* milo.exe — SapePunya floating chat launcher (Phase V2.7.2)
 * Central, website-wide component. Rendered on every page via
 * js/chat-launcher.js so it appears consistently across all modules.
 *
 * Behaviour:
 *  - Fixed bottom-right circular button (Amalfi Tile).
 *  - Opens a compact rounded panel with exactly three entries:
 *      1. Lost & Found  → lost-found.html#claims (teammate's handover chat)
 *      2. Smart Borrowing → quick-borrow.html#/inbox (Module 2 inbox route)
 *      3. AI Assistant  → honest "coming soon" state (no AI backend yet)
 *  - i18n via the shared system (data-i18n attributes + t()); light/dark via
 *    the shared [data-theme] tokens; keyboard accessible; no duplicates.
 */
"use strict";

(function () {
  // guard against duplicate instances (e.g. accidental double script include)
  if (window.SapeChatLauncher) return;

  const CHAT_I18N = {
    en: {
      cl_open: "Open chat", cl_close: "Close chat",
      cl_title: "SapePunya Chat", cl_subtitle: "How can we help you?",
      cl_lf: "Lost & Found", cl_lf_desc: "Chat about lost or found items.",
      cl_sb: "Smart Borrowing", cl_sb_desc: "Chat with borrowers and lenders.",
      cl_ai: "Sape Assistant", cl_ai_desc: "Get instant help using SapePunya.",
      cl_ai_faq: "Automated FAQ support",
    },
    bm: {
      cl_open: "Buka sembang", cl_close: "Tutup sembang",
      cl_title: "Sembang SapePunya", cl_subtitle: "Bagaimana kami boleh bantu?",
      cl_lf: "Hilang & Dijumpai", cl_lf_desc: "Sembang tentang item hilang atau dijumpai.",
      cl_sb: "Pinjaman Pintar", cl_sb_desc: "Sembang dengan peminjam dan pemberi pinjaman.",
      cl_ai: "Sape Assistant", cl_ai_desc: "Bantuan segera menggunakan SapePunya.",
      cl_ai_faq: "Sokongan FAQ automatik",
    },
    zh: {
      cl_open: "打开聊天", cl_close: "关闭聊天",
      cl_title: "SapePunya 聊天", cl_subtitle: "我们如何帮助您？",
      cl_lf: "失物招领", cl_lf_desc: "讨论丢失或捡到的物品。",
      cl_sb: "智能借用", cl_sb_desc: "与借用者和出借者聊天。",
      cl_ai: "Sape 助手", cl_ai_desc: "获取 SapePunya 使用帮助。",
      cl_ai_faq: "自动 FAQ 支持",
    },
  };

  function t(key) {
    // read the shared language preference directly (same key as js/main.js);
    // zh was retired — falls back to English
    let lang = "en";
    try {
      const v = localStorage.getItem("sape_punya_lang");
      lang = (v && v !== "zh" && CHAT_I18N[v]) ? v : "en";
    } catch (e) {}
    return (CHAT_I18N[lang] && CHAT_I18N[lang][key]) || CHAT_I18N.en[key] || key;
  }

  window.SapeChatLauncher = {
    open: false,
    root: null,

    render() {
      if (this.root) return;
      const root = document.createElement("div");
      root.className = "chat-launcher";
      root.innerHTML = `
        <button type="button" class="chat-launcher__btn" aria-haspopup="dialog"
          aria-expanded="false" data-i18n-aria="cl_open" aria-label="${t("cl_open")}">
          <svg class="chat-launcher__icon" viewBox="0 0 24 24" width="24" height="24" fill="none"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
            aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <svg class="chat-launcher__close" viewBox="0 0 24 24" width="20" height="20" fill="none"
            stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
        <div class="chat-launcher__panel" role="dialog" aria-label="${t("cl_title")}" hidden>
          <div class="chat-launcher__menu-wrap">
          <div class="chat-launcher__head">
            <div>
              <div class="chat-launcher__head-main">
                <span class="chat-launcher__head-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
                    stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                </span>
                <p class="chat-launcher__title" data-i18n="cl_title">${t("cl_title")}</p>
              </div>
              <p class="chat-launcher__subtitle" data-i18n="cl_subtitle">${t("cl_subtitle")}</p>
            </div>
            <button type="button" class="chat-launcher__x" aria-label="${t("cl_close")}">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
                stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <button type="button" class="chat-launcher__option" data-dest="lf">
            <span class="chat-launcher__opt-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
                stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
            </span>
            <span class="chat-launcher__opt-body">
              <strong data-i18n="cl_lf">${t("cl_lf")}</strong>
              <span data-i18n="cl_lf_desc">${t("cl_lf_desc")}</span>
            </span>
            <svg class="chat-launcher__arrow" viewBox="0 0 24 24" width="18" height="18" fill="none"
              stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"
              aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
          </button>
          <button type="button" class="chat-launcher__option" data-dest="sb">
            <span class="chat-launcher__opt-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
                stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.9-3.9a2 2 0 0 1 0-2.8l.8-.8a2 2 0 0 1 2.8 0L21 8"/><path d="m6.5 12.5 3.5 3.5"/><path d="m3 7 4-4 3 3-4 4z"/><path d="M9 6l2.6 2.6a2 2 0 0 1 0 2.8L10 13"/></svg>
            </span>
            <span class="chat-launcher__opt-body">
              <strong data-i18n="cl_sb">${t("cl_sb")}</strong>
              <span data-i18n="cl_sb_desc">${t("cl_sb_desc")}</span>
            </span>
            <svg class="chat-launcher__arrow" viewBox="0 0 24 24" width="18" height="18" fill="none"
              stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"
              aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
          </button>
          <button type="button" class="chat-launcher__option" data-dest="ai">
            <span class="chat-launcher__opt-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
                stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V5"/><circle cx="12" cy="4" r="1"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/><path d="M9 3H5"/><path d="M19 3h-4"/></svg>
            </span>
            <span class="chat-launcher__opt-body">
              <strong data-i18n="cl_ai">${t("cl_ai")}</strong>
              <span data-i18n="cl_ai_desc">${t("cl_ai_desc")}</span>
              <span class="chat-launcher__soon" data-i18n="cl_ai_faq">${t("cl_ai_faq")}</span>
            </span>
            <svg class="chat-launcher__arrow" viewBox="0 0 24 24" width="18" height="18" fill="none"
              stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"
              aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
          </button>
          </div><!-- /chat-launcher__menu-wrap -->
        </div>`;
      document.body.appendChild(root);
      this.root = root;
      this.bind(root);
    },

    bind(root) {
      const btn = root.querySelector(".chat-launcher__btn");
      const panel = root.querySelector(".chat-launcher__panel");
      const x = root.querySelector(".chat-launcher__x");
      btn.addEventListener("click", () => this.toggle());
      x.addEventListener("click", () => this.close());
      panel.querySelector('[data-dest="lf"]').addEventListener("click", () => {
        // teammate's Lost & Found handover/claims chat
        window.location.href = "lost-found.html#claims";
      });
      panel.querySelector('[data-dest="sb"]').addEventListener("click", () => {
        // Module 2 inbox route
        window.location.href = "quick-borrow.html#/inbox";
      });
      panel.querySelector('[data-dest="ai"]').addEventListener("click", () => {
        // open the Sape Assistant conversation view inside this panel
        if (window.SapeAssistant) window.SapeAssistant.show();
      });
      // close on outside click / Escape — but never while Sape Assistant is
      // showing its typing indicator (a stray click must not swallow a reply)
      document.addEventListener("click", (e) => {
        if (!this.open) return;
        if (window.SapeAssistant && window.SapeAssistant.isBusy && window.SapeAssistant.isBusy()) return;
        if (!root.contains(e.target)) this.close();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && this.open) this.close();
      });
      // language changes re-render labels
      document.addEventListener("lang:changed", () => this.applyLanguage());
    },

    toggle() { this.open ? this.close() : this.show(); },

    show() {
      this.open = true;
      const panel = this.root.querySelector(".chat-launcher__panel");
      const btn = this.root.querySelector(".chat-launcher__btn");
      panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      btn.classList.add("is-open");
      // re-open shows the three-option menu again (assistant conversation persists)
      if (window.SapeAssistant) window.SapeAssistant.showMenu();
    },

    close() {
      this.open = false;
      const panel = this.root.querySelector(".chat-launcher__panel");
      const btn = this.root.querySelector(".chat-launcher__btn");
      if (panel) panel.hidden = true;
      if (btn) {
        btn.setAttribute("aria-expanded", "false");
        btn.classList.remove("is-open");
        btn.focus();
      }
      if (window.SapeAssistant) window.SapeAssistant.hideForClose();
    },

    applyLanguage() {
      if (!this.root) return;
      this.root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
      const btn = this.root.querySelector(".chat-launcher__btn");
      if (btn) {
        btn.setAttribute("aria-label", this.open ? t("cl_close") : t("cl_open"));
      }
      const panel = this.root.querySelector(".chat-launcher__panel");
      if (panel) panel.setAttribute("aria-label", t("cl_title"));
    },
  };

  // init after DOM ready, translate with shared language on load
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      window.SapeChatLauncher.render();
      window.SapeChatLauncher.applyLanguage();
    });
  } else {
    window.SapeChatLauncher.render();
    window.SapeChatLauncher.applyLanguage();
  }
})();
