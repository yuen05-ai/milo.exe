# 🎓 SapePunya – Campus Sharing Community

> **Find It. Borrow It. Share It.**

**SapePunya** is a student-focused campus sharing platform that makes university life more convenient, affordable, and community-oriented. It gives university students one centralized place to report and recover lost belongings, borrow and lend everyday essentials, earn and redeem reward points, care for a virtual pet, and get guided around every feature by a built-in assistant.

The platform is built as a **frontend-only web application** (HTML + CSS + vanilla JavaScript) with all data persisted in the browser, so it runs entirely locally with no backend required — ideal as a university demo/hackathon project.

The name **SapePunya** comes from the Malay expression *“Sape punya?”* — **“Whose is it?”** — the question every student asks when they spot an unattended item on campus. It captures the platform's core idea: reconnecting people with their belongings and encouraging a culture of sharing within the university community.

---

## 📖 Table of Contents

1. [Project Overview](#-project-overview)
2. [Key Features](#-key-features)
3. [Technologies Used](#-technologies-used)
4. [Project Structure](#-project-structure)
5. [Getting Started](#-getting-started)
6. [Important Notes](#%EF%B8%8F-important-notes)
7. [Project Purpose and Objectives](#-project-purpose-and-objectives)
8. [Future Improvements](#-future-improvements)
9. [License](#-license)

---

## 🌟 Project Overview

SapePunya brings together three main services in a single campus platform:

1. **Lost & Found** — students report lost or found belongings, an in-browser matcher surfaces potential matches, claims are verified through ownership questions, and items are handed back with a two-party confirmation flow.
2. **Smart Borrowing** — students browse a shared catalogue, publish their own listings, request loans for a chosen date/time, confirm collection and returns together, and earn lending rewards.
3. **Rewards & History** — participation is encouraged through daily check-in streaks, daily games, a voucher store, and referral bonuses, all tracked in a per-account points ledger.

Around these services sit **demo accounts with per-account data isolation** (notifications, activity, points, pets), **notification badges**, **student reviews**, **public profile views with privacy rules**, and a **rule-based Sape Assistant** that answers questions in English or Bahasa Melayu.

---

## ✨ Key Features

### 1. 🕵️ Lost & Found Management

- **Report lost items** and **report found items** with category, colour, brand/model, photo upload, location, and time; AI-style auto-fill suggests category/colour/brand from the uploaded photo's filename (demo heuristic).
- **Browse Items** (public): open **lost reports only**; found items are never publicly listed.
- **Privacy-first visibility rules**: a found item is visible only to the finder who posted it, to the owner of a matching lost report (as a limited “possible match” card without private verification details), or to an active claimant — never to the public, other accounts, or via direct URL.
- **AI Matches**: a deterministic in-browser matcher (category, colour, brand, model, location, time) scores lost↔found pairs ≥ 40% and explains each matching signal; matches are shown only for your own lost reports.
- **Claim requests** with ownership verification (marking, condition, extra proof) plus an **Accept / Reject / Flag as suspicious** review flow for the finder.
- **Handover workflow**: both finder and claimant confirm the physical return; in-handover **chat** keeps both parties coordinated.
- **Reward for returning**: the **finder earns +20 points** when a handover completes — credited to the finder's own account, once per handover, with abuse limits (finder ≠ claimant, max 3 rewarded returns per finder per day, no points if the claim was flagged suspicious).
- **My Reports / Claim Requests dashboards**, status progression bars, campus lost-item **heatmap**, and **edit/delete** for your own reports.

### 2. 🔄 Smart Borrowing System

- **Item catalogue** of demo items plus user-published listings, with keyword search, filters (category, subcategory, campus area, availability, brand, condition) and sorting (newest, rating, alphabetical).
- **Smart Search**: natural-language borrowing requests (“need a projector for 3 hours tomorrow”) interpreted by a deterministic EN + Bahasa Melayu keyword/synonym engine.
- **Wishlist** with heart-toggle, per user.
- **Lend an Item**: publish your own listing with photos, quantity, location, maximum borrowing duration (days/hours) and availability start.
- **Borrow request form** with date/time/duration, live availability (“N available in this period” — listed quantity minus overlapping reservations), quantity clamping, and owner-set duration limits shown with units.
- **Request lifecycle state machine**: pending → accepted → Ready for Collection → borrowed → return pending → returned, plus rejected/cancelled; **both parties confirm collection details** before an item becomes Ready.
- **Reservations**: accepted requests create date-scoped inventory holds; conflicting requests are blocked with a clear stock message.
- **Return flow**: extensions, return appointments, two-party return confirmation, and lending reward points after both confirmations.
- **Messaging**: per-item conversations with system messages for every transaction event.
- **Community Requests & Offers**: post “wanted” requests; other students offer their own listings against them.
- **Lending Rewards & Reviews**: points ledger, student reviews per completed transaction, and issue reports.
- **Demo User Switcher**: preview the app as another student (session-scoped; the signed-in account remains the default identity).

### 3. 🏆 Rewards & History

- **Daily check-in** with a 7-day **stamp card**, streak tracking, and streak **milestone bonuses** (+20 at every 7 days).
- **Daily games**: Lucky Spin Wheel and Scratch Card — once per Malaysia-day per account, results persisted.
- **Voucher Store**: redeem points for campus vouchers (cafeteria, bubble tea, printing, merch…) with **shared stock tracking**, unique redemption codes, expiry dates, and pickup locations.
- **My Rewards**: active / used / past vouchers with mark-used and mark-collected actions.
- **Points history**: full earn/spend ledger with translated reasons, source labels, search, and running balance.
- **Referrals (Invite Friends)**: per-account referral code + shareable invite link; when a new account verifies, **both accounts get +80 points** (once per new account, self-referrals blocked).
- **Found-item rewards**: +20 to the finder of a returned Lost & Found item (see above).

### 4. 👤 User Profile & Account Management

- **Demo authentication** (no passwords stored): register with a university email, verify via a simulated verification email, sign in/out; sample roster accounts are provided for quick testing.
- **Per-account data isolation**: points ledger, notifications, activity, referral codes, daily-game lockouts, display names, and pets are namespaced per account (lower-cased email; “guest” when signed out). Newly registered accounts start empty; only roster accounts carry seeded demo data.
- **Profile editing**: display name, faculty/college, campus location, avatar emoji and colour.
- **My Activity dashboard**: lost reports, AI matches, lending, borrowing, pending requests, and return deadlines.
- **Notifications**: structured messages translated at render time, unread badge in the site header, mark-read / mark-all-read.
- **Reputation & reviews**: returns, lends, on-time rate, average rating; leave reviews on completed transactions.
- **Blocked users** and a **reporting log** (demo).
- **Public profile view** (`profile.html?user=email`): only privacy-allowed fields (name, campus area, badges, reputation).

### 5. 🐾 Virtual Pet System

- **Adopt one of five pets** (kitten, puppy, bunny, fox, goldfish) — exactly one pet per account, with double-click protection.
- **Animated companion**: layered sprite art with idle animations, blinking, and Feed / Clean / Play action animations (CSS keyframes).
- **Daily claims**: each action is claimable once per Malaysia-calendar day and persisted, so refreshing or re-opening never resets it.
- Pet data is stored per account and survives re-login.

### 6. 🤖 AI Features and Smart Assistant

- **Smart Borrowing AI adapter** (`borrow-ai.js`): a provider adapter and configuration structure (`configureProvider`) ready for a server-side AI proxy, plus a genuine **deterministic natural-language interpreter** (EN + BM synonyms) that runs fully in the browser. When no provider is configured, results are honestly labelled “deterministic matching” — nothing fakes AI inference.
- **Lost & Found matching**: deterministic multi-signal similarity scoring with human-readable explanations (demo-labelled, no external AI).
- **Sape Assistant**: a rule-based FAQ support assistant in a floating chat launcher — keyword-scored intent matching over an EN/BM knowledge base, quick replies, navigation deep-links into every module, safe rendering (textContent only), and conversation persistence. **No external AI/API requests.**
- **Lost & Found photo auto-fill**: infers category/colour/brand from the uploaded file name (demo heuristic, fills empty fields only).

### 7. 🌐 Additional Features

- **Bilingual interface**: English 🇬🇧 and Bahasa Melayu 🇲🇾, with a language switcher; all dynamic content is translated at render time via a shared `t()` / `data-i18n` system.
- **Dark / light theme** with a theme picker, persisted per browser.
- **Hash-based routing** on Smart Borrowing (`#/browse`, `#/lend`, `#/listings`, `#/wishlist`, `#/post`, `#/inbox`, `#/activity`) and Lost & Found (`#matches`, `#claims`, …) for deep links.
- **Responsive layout** for desktop and mobile.
- **Floating chat launcher** hosting the Sape Assistant on every page.

---

## 🛠️ Technologies Used

| Technology | Purpose in this project |
|---|---|
| **HTML5** | Page structure for the six application pages |
| **CSS3** | Styling, theming (dark/light), animations, responsive layout (custom properties + flex/grid) |
| **JavaScript (vanilla, ES6+)** | All application logic — no front-end framework |
| **LocalStorage** | Persistent demo data: accounts, sessions, per-account ledgers, borrow module, lost & found, pets, language, theme, assistant chat |
| **SessionStorage** | Short-lived handoffs (referral code, post-login redirect target) |
| **SVG (inline)** | Icons, animated pet line-art, UI illustrations |
| **PNG / JPG / WebP images** | Item photos, pet sprites, voucher images, check-in icons, logo |

No external frameworks, CDNs, databases, or backend services are used or required.

---

## 📁 Project Structure

```text
milo.exe/
│
├── index.html            # Landing / home page (entry point)
├── lost-found.html       # Lost & Found module
├── quick-borrow.html     # Smart Borrowing module (largest page)
├── rewards.html          # Rewards, check-ins, games, voucher store
├── profile.html          # Account, activity, reviews, notifications
├── my-pet.html           # Virtual pet page
├── welcome.html          # (legacy/unreferenced extra page)
│
├── css/
│   ├── styles.css          # Shared design system, header, themes (largest stylesheet)
│   ├── landing.css         # Landing page
│   ├── home.css            # Home page
│   ├── lost-found.css      # Lost & Found module
│   ├── quick-borrow.css    # Smart Borrowing module
│   ├── checkin.css         # Check-in / stamp card
│   ├── companions.css      # Virtual pet animations
│   ├── my-activity.css     # Activity dashboard
│   ├── profile-refresh.css # Profile page tweaks
│   ├── qb-datetime.css     # Borrow date/time picker
│   └── welcome.css         # (legacy/unreferenced)
│
├── js/
│   ├── main.js                   # Shared header, i18n (EN/BM), themes, points ledger (Store),
│   │                             #   daily games, vouchers, referrals, session helpers
│   ├── profile.js                # Demo auth (Account), ProfileStore (notifications/activity/
│   │                             #   reviews/blocked/reported), profile rendering
│   ├── lost-found.js             # Lost & Found module (LF): reports, matcher, claims,
│   │                             #   handovers, chat, privacy rules, finder reward
│   ├── borrow.js                 # Smart Borrowing UI: catalogue, smart search, forms, routing
│   ├── borrow-data.js            # BorrowStore: items, listings, txns, reservations,
│   │                             #   conversations, demo users, persistence
│   ├── borrow-tx.js              # Borrow transaction workflows: request form, accept/reject,
│   │                             #   collection confirmation, messages, offers
│   ├── borrow-lifecycle.js       # Handover → borrowing → reminders → overdue → extensions
│   │                             #   → return confirmation
│   ├── borrow-rewards.js         # Lending rewards, reviews, reports
│   ├── borrow-ai.js              # AI provider adapter + deterministic NL smart matching
│   ├── qb-datetime.js            # Borrow date/time picker logic
│   ├── pets.js                   # Virtual pet store, adoption, daily claims, rendering
│   ├── chat-launcher.js          # Floating chat launcher shared across pages
│   ├── sape-assistant.js         # Rule-based Sape Assistant (matching engine + UI)
│   ├── sape-assistant-knowledge.js # Assistant EN/BM FAQ knowledge base
│   └── home-i18n.js              # Home page i18n strings
│
├── images/
│   ├── borrow-items/       # Borrowable item photos (PNG + SVG)
│   ├── companions/         # Pet sprite frames (WebP)
│   ├── lost-found/         # Lost & Found sample item photos (JPG)
│   ├── checkin/            # Stamp-card and daily-game icons
│   ├── voucher-*.png/svg   # Voucher store artwork
│   ├── pet-*.png           # Pet pick-card images
│   ├── logo-mark.png       # Project logo
│   └── bento-*.png         # Rewards page bento artwork
│
├── SapePunya-*.zip         # Archived snapshots of earlier versions
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- A modern web browser (Chrome, Edge, Firefox, or Safari).
- [Visual Studio Code](https://code.visualstudio.com/) (recommended).
- The **Live Server** extension for VS Code (recommended), *or* Python 3 *or* Node.js for an alternative local server.

> No build step, package manager, or backend is required — the project runs as plain static files.

### Installation

1. **Clone or download the repository**

   ```bash
   git clone <YOUR_REPOSITORY_URL>
   cd milo.exe
   ```

2. **Open the project in Visual Studio Code**

   ```bash
   code .
   ```

3. **Run the website with Live Server**

   - Install the *Live Server* extension in VS Code.
   - Right-click `index.html` → **“Open with Live Server”**.
   - The site opens at `http://127.0.0.1:5500` (default).

4. **Alternative: Python local server**

   ```bash
   python -m http.server 8000
   ```

   Then visit <http://localhost:8000>.

5. **Alternative: Node.js local server**

   ```bash
   npx serve .
   ```

> Opening `index.html` directly via double-click (the `file://` protocol) also works for most features, but a local server is recommended so browser storage behaves consistently across pages.

### Try it with demo accounts

On the Sign-in page, open **Demo accounts** and use one of the seeded roster accounts (e.g. `aisyah@student.uum.edu.my`, `weijian@student.uum.edu.my`) — they come with demo notifications, activity, and reward history. Registration of new accounts is also simulated (no password needed; verification is a simulated email button).

---

## ⚠️ Important Notes

- **Browser storage only.** All data (accounts, points, listings, reports, pets, chats) lives in `localStorage`/`sessionStorage` in **the browser you are using**. Clearing site data erases it; data does not sync across browsers or devices.
- **Demo authentication.** Registration/login/verification are clearly-labelled simulations. No passwords are collected or stored; a production build must authenticate against a real backend.
- **No backend or database.** There is no server, API, or database in this repository. “Community” interactions (borrow requests, claims, chats) work because all demo users share the same browser storage.
- **Per-account data is namespaced but local.** Points, notifications, activity, pets, and referral codes are isolated per account email to prevent data leaking between demo accounts; “world” data (borrow catalogue, lost/found reports) is shared on the device so demo users can interact.
- **AI features are deterministic, not model-backed.** The Smart Search interpreter and Lost & Found matcher run entirely in the browser with fixed rules. `borrow-ai.js` contains a provider adapter (`configureProvider`) prepared for a **server-side AI proxy** — credentials must never live in the frontend — but no provider is configured by default and the UI labels results accordingly. The Sape Assistant makes no external AI/API requests at all.
- **Photo uploads** are stored as data URLs in LocalStorage; large images can approach browser storage limits (the borrow module surfaces a quota-exceeded warning).
- **Archived ZIP files** in the repository root are earlier-version snapshots kept for reference; they are not needed to run the site.

---

## 🌱 Project Purpose and Objectives

SapePunya encourages a more sustainable and supportive campus environment:

- ♻️ **Sustainable resource sharing** — giving idle items (chargers, calculators, sports gear) a second life through student-to-student borrowing.
- 🛒 **Reducing unnecessary purchases** — students borrow what they need for a few hours or days instead of buying duplicates.
- 🔍 **Recovering lost belongings** — a structured report → match → verify → return flow with privacy-protecting visibility rules and reward incentives for finders.
- 🤝 **Encouraging student collaboration** — messaging, offers, reviews, and reputation build trust between strangers on campus.
- 💛 **Building a supportive community** — points, streaks, milestones, and vouchers reward helping behaviour, while the Sape Assistant makes every feature discoverable.

---

## 🔮 Future Improvements

*The following are proposed ideas, **not** implemented features:*

- **Real backend & database** — replace localStorage with a server API and database so data persists across devices and real multi-user interaction is possible.
- **Real authentication** — campus SSO/email verification with passwords handled server-side (never in the browser).
- **Enable a real AI provider** — wire `borrow-ai.js`'s existing `configureProvider` adapter to an approved AI service through a server-side proxy for true natural-language and photo-based search.
- **Push/email notifications** — complement the in-app notification bell.
- **Admin moderation dashboard** — review suspicious-claim reports and manage listings/reports.
- **QR-code handover confirmation** — scan-to-confirm physical handovers and returns.
- **Map view for the lost-item heatmap** — real campus map instead of location tiles.
- **Additional languages** — the i18n system is extensible beyond EN/BM.
- **Progressive Web App (PWA)** — offline support and installability.
- **Remove legacy files** — `welcome.html`/`welcome.css` are unreferenced by any page or script and could be retired, along with the archived ZIP snapshots.

---

## 📄 License

No open-source license has been specified in this repository. All rights to the project remain with their respective owners unless otherwise stated.

---

**SapePunya – Find It. Borrow It. Share It.** 🎓
