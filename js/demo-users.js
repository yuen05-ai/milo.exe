/* milo.exe — canonical demo user roster (shared across ALL pages)
 *
 * Single source of truth for the demo student identities. Loaded before
 * main.js on every page so both the global account-menu "Switch Demo User"
 * section and the Smart Borrowing Demo User Switcher share ONE list.
 *
 * js/borrow-data.js aliases this as BORROW_USERS:
 *   const BORROW_USERS = SAPE_DEMO_USERS;
 *
 * email:
 *   "aisyah@…" / "weijian@…" — mapped demo accounts (Account.SAMPLES in
 *                              js/profile.js); switching signs in that account.
 *   "current"               — mirrors whichever account is currently signed
 *                              in (used by the borrow module's session user).
 *   (none)                  — borrow-module-only persona; the global switcher
 *                              creates a linked demo account on the fly
 *                              (<displayId>@student.uum.edu.my, borrowUserId).
 */
"use strict";

const SAPE_DEMO_USERS = [
  { id: "usr-demo-self", name: "Kai Wen", displayId: "KaiWen_UUM", rating: 4.8, trips: 7, email: "current" },
  { id: "usr-aisyah", name: "Nur Aisyah", displayId: "Aisyah2399", rating: 4.9, trips: 23, email: "aisyah@student.uum.edu.my" },
  { id: "usr-weijian", name: "Lim Wei Jian", displayId: "Weijian07", rating: 4.7, trips: 15, email: "weijian@student.uum.edu.my" },
  { id: "usr-danish", name: "Danish Hakim", displayId: "Danish.03", rating: 4.8, trips: 31 },
  { id: "usr-meiling", name: "Choo Mei Ling", displayId: "MeiLing_2", rating: 5.0, trips: 12 },
  { id: "usr-arvind", name: "Arvind Sivakumar", displayId: "Arvind_S", rating: 4.6, trips: 9 },
  { id: "usr-siti", name: "Siti Nurhaliza", displayId: "SitiNur_88", rating: 4.8, trips: 20 },
];
