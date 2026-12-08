/* milo.exe — shared header + Reward Point System (Module 3)
 *
 * Storage shape (localStorage key "milo_rewards_v3" — a wrapper:
 *   { stock: {voucherId: remaining}, accounts: { [lowerEmail]: ledger } }
 * per-account ledger shape:
 * {
 *   transactions: [{ id, type: "earn"|"spend", points (signed), reason,
 *                    source, date, balanceAfter }],
 *   redeemed: [{ rewardId, code, status, date, expiry, pickup? }],
 *   voucherStock: { [voucherId]: remaining },
 *   checkins: [{ date: "YYYY-MM-DD" (KL day) }],
 *   milestonesClaimed: [7, 14, ...],
 *   referrals: [{ id, name, status: "pending"|"claimable"|"claimed", date }],
 *   lastSpinDate, lastScratchDate   // legacy, unused but preserved
 * }
 *
 * DEMO-LABELLED CHECKS (single browser demo, no backend):
 * - "once per account" / cross-device limits rely on localStorage only.
 * - referral qualification is simulated with demo referral entries;
 *   real verification must come from Module 4 (accounts) when it exists.
 * - fake-account detection and admin review are out of scope here; no admin
 *   surface exists in this project yet, so none is wired.
 */

const NAV_LINKS = [
  { key: "nav_home", file: "index.html" },
  { key: "nav_lostfound", file: "lost-found.html" },
  { key: "nav_quickborrow", file: "quick-borrow.html" },
  { key: "nav_rewards", file: "rewards.html" },
  // "Profile" intentionally not in the nav — the blue avatar icon links there.
];

/* ---------- i18n: English / Bahasa Melayu / Mandarin ----------
 * Language persists in localStorage ("sape_punya_lang"). Elements with a
 * data-i18n key are translated by applyLanguage(); page JS can call t(key). */
const I18N = {
  en: {
    nav_home: "Home",
    nav_lostfound: "Lost & Found",
    nav_quickborrow: "Smart Borrowing",
    nav_rewards: "Rewards",
    daily_login_title: "Daily Login",
    /* Module 2 — Smart Borrowing (sb_*) */
    sb_title: "Smart Borrowing",
    sb_eyebrow: "Module 2 · Smart Borrowing",
    sb_subtitle: "Find what you need, share what you have.",
    sb_quick_title: "Quick Borrow",
    sb_quick_text: "Need something urgently? Find suitable items in just a few steps.",
    sb_quick_cta: "Get Started",
    sb_smart_title: "Smart Borrowing",
    sb_smart_text: "Browse, borrow and lend items within your campus community.",
    sb_smart_cta: "Explore Items",
    sb_back: "Back",
    sb_tab_browse: "Browse Items",
    sb_tab_lend: "Lend an Item",
    sb_tab_listings: "My Listings",
    sb_tab_wishlist: "Wishlist",
    sb_tab_requests: "Community Requests",
    sb_tab_post: "Post a Request",
    sb_qb_title: "Quick Borrow",
    sb_qb_subtitle: "Describe what you need — we will match available items from students nearby.",
    sb_qb_item: "Required item",
    sb_qb_location: "Current campus location",
    sb_qb_time: "Needed date & time",
    sb_qb_find: "Find matches",
    sb_qb_note: "Rule-based recommendations — not AI predictions. Owner approval is always required. Your own listings are excluded.",
    sb_qb_none: "No available match right now.",
    sb_qb_none_hint: "Try a broader keyword, or post a request so nearby owners can respond.",
    sb_browse_title: "Browse Items",
    sb_browse_hint: "Everything here is free to borrow. Tap a card for condition, rules and duration.",
    sb_search_ph: "Search items, brands or models — e.g. “Casio calculator”",
    sb_qb_item_ph: "e.g. power bank, raincoat, HDMI cable",
    sb_all_locations: "All locations",
    sb_footnote: "SAPE PUNYA · Module 2 Smart Borrowing demo. Borrowing and lending are always free — no deposits, no fees, no point deductions. Owners approve every request and set the maximum duration. Sample catalogue entries are mock data with original generated placeholder images (SVG).",
    sb_filter_category: "Category",
    sb_filter_sub: "Subcategory",
    sb_all_subcategories: "All subcategories",
    sb_filter_area: "Campus area",
    sb_filter_avail: "Availability",
    sb_filter_brand: "Brand",
    sb_filter_condition: "Condition",
    sb_filter_sort: "Sort",
    sb_clear_filters: "Clear Filters",
    sb_smart_search: "Smart Search",
    sb_search_photo: "Search by photo",
    sb_your_location: "Your location",
    sb_browse_aria: "Browse items",
    sb_items_found: "items found",
    sb_all_categories: "All categories",
    sb_choose_category: "Choose a category…",
    sb_all_items: "All items",
    sb_avail_now_opt: "Available now",
    sb_on_loan: "On loan",
    sb_avail_all: "All items",
    sb_avail_now: "Available now",
    sb_avail_loan: "On loan",
    sb_any_brand: "Any brand / model",
    sb_any_condition: "Any condition",
    sb_sort_newest: "Newest",
    sb_sort_rating: "Highest rating",
    sb_sort_name: "Name A–Z",
    sb_area_all: "All locations",
    sb_req_title: "Community Requests",
    sb_post_head: "Post a Request",
    sb_avail_title: "Available Now",
    sb_avail_sub: "Borrow these items right away — no waiting needed.",
    sb_req_hint: "Students looking for items they couldn't find. Offer yours if you can help.",
    sb_req_search_ph: "Search requests",
    sb_req_my_only: "My requests only",
    sb_post_request: "Post a Request",
    sb_req_cancel: "Cancel",
    sb_req_publish: "Publish request",
    sb_req_add_photo: "Add reference image",
    sb_lbl_req_item: "Required item *",
    sb_req_item_ph: "e.g. HDMI cable for tomorrow's presentation",
    sb_lbl_main_cat: "Main category *",
    sb_lbl_sub_cat: "Subcategory *",
    sb_lbl_brand: "Preferred brand / model",
    sb_req_brand_ph: "Optional — e.g. Ugreen, 2m",
    sb_lbl_urgency: "Urgency *",
    sb_urg_normal: "Normal",
    sb_urg_urgent: "Urgent",
    sb_urg_emergency: "Emergency",
    sb_lbl_desc: "Specifications / description *",
    sb_req_desc_ph: "Exactly what you need and any constraints…",
    sb_lbl_needed: "Needed date & time *",
    sb_lbl_duration: "Expected borrowing duration *",
    sb_unit_hours: "Hours",
    sb_unit_days: "Days",
    sb_lbl_return: "Expected return (auto-calculated)",
    sb_lbl_location: "Preferred collection location *",
    sb_lbl_message: "Additional message",
    sb_req_msg_ph: "Anything else the lender should know…",
    sb_lbl_refimg: "Reference image (optional)",
    sb_status_open: "Open",
    /* V2.7.6: wishlist / activity / lend / txn labels */
    sb_wishlist_aria: "Wishlist",
    sb_wishlist_hint: "Items you've saved. Saving never reserves an item — anyone can still borrow it.",
    sb_saved_count: "saved",
    sb_activity_aria: "My Activity",
    sb_activity_title: "My Activity",
    sb_activity_hint: "Borrowing, lending and your listings — all in one place.",
    sb_lend_an_item: "Lend an Item",
    sb_act_borrowing: "My Borrowing",
    sb_act_lending: "My Lending",
    sb_act_listings: "My Listings",
    sb_my_reports: "My Reports",
    sb_my_reports_hint: "Private issue reports you submitted. Reports are local demonstration records — no administrator is notified.",
    sb_lend_aria: "Lend an Item",
    sb_lend_hint: "List something you're willing to share with other students. It's free — always.",
    sb_lend_points: "Earn 10 points for every successfully completed lending transaction.",
    sb_legend_photos: "Photos",
    sb_photo_add: "Add photos",
    sb_photo_msg: "Up to 4 photos · JPG, PNG or WebP · max 4\u00a0MB each · resized automatically",
    sb_legend_details: "Item details",
    sb_lbl_item_name: "Item name *",
    sb_item_name_ph: "e.g. Casio fx-570EX Calculator",
    sb_lbl_lbrand: "Brand",
    sb_lbrand_ph: "e.g. Casio",
    sb_lbl_lmodel: "Model",
    sb_lmodel_ph: "e.g. fx-570EX ClassWiz",
    sb_lbl_lspecs: "Specifications / size",
    sb_lspecs_ph: "e.g. size M, 20000mAh, 2 metres…",
    sb_lbl_ldesc: "Description *",
    sb_ldesc_ph: "What is it, what condition, anything the borrower should know…",
    sb_lbl_lcond: "Condition *",
    sb_cond_new: "New",
    sb_cond_good: "Good",
    sb_cond_fair: "Fair",
    sb_lbl_lqty: "Available quantity *",
    sb_legend_avail: "Availability",
    sb_lbl_lloc: "Collection location *",
    sb_lbl_lmaxdur: "Max borrowing duration *",
    sb_lbl_lfrom: "Available from *",
    sb_listed_avail: "Listed as available",
    sb_lbl_lrules: "Lending rules",
    sb_lrules_ph: "e.g. Please return charged. Message me before collection.",
    sb_lend_cancel: "Cancel",
    sb_lend_publish: "Publish listing",
    sb_dur_hours: "Hours",
    sb_dur_days: "Days",
    sb_dur_unit_aria: "Duration unit",
    sb_rewards_aria: "Lending Rewards",
    sb_rewards_title: "Lending Rewards",
    sb_rewards_hint: "+10 points for every successfully completed lending transaction.",
    sb_messages_aria: "Messages",
    sb_messages_title: "Messages",
    sb_messages_hint: "Conversations with other students about items and borrowing requests.",
    sb_chat_empty_title: "Select a conversation",
    sb_chat_empty_text: "Your messages about items and borrowing requests will appear here.",
    sb_open_lend_btn: "+ Lend an Item",
    sb_all_status: "All",
    sb_st_pending: "Pending",
    sb_st_accepted: "Accepted",
    sb_st_ready: "Ready for Collection",
    sb_st_rejected: "Rejected",
    sb_st_cancelled: "Cancelled",
    sb_st_borrowed: "Currently Borrowed",
    sb_st_return_pending: "Return Pending",
    sb_st_returned: "Returned / Completed",
    sb_st_overdue: "Overdue",
    sb_st_disputed: "Disputed",
    sb_act_details: "Details",
    sb_act_message: "Message",
    sb_act_view_txn: "View Transaction Details",
    sb_act_accept: "Accept request",
    sb_act_reject: "Reject",
    sb_act_cancel_req: "Cancel request",
    sb_act_confirm_collect: "Confirm collection details",
    sb_act_open_chat: "Open conversation",
    sb_act_report_issue: "Report Issue",
    sb_act_view_reviews: "View Reviews",
    sb_act_edit_listing: "Edit listing",
    sb_act_delete: "Delete",
    sb_act_msg_owner: "Message owner",
    sb_act_wishlist: "Wishlist",
    sb_act_request_borrow: "Request to borrow",
    sb_act_unavailable: "Currently unavailable",
    sb_act_mark_unavail: "Mark unavailable",
    sb_act_mark_avail: "Mark available",
    sb_ret_on_time: "· returned on time",
    sb_ret_late: "· returned late",
    sb_overdue_lbl: "Overdue",
    sb_dt_status: "Status",
    sb_dt_condition: "Condition",
    sb_dt_point: "Collection point",
    sb_dt_maxdur: "Max duration",
    sb_dt_from: "Available from",
    sb_dt_owner: "Owner",
    sb_dt_you: " (you)",
    sb_dt_rules: "Lending rules",
    sb_dt_rules_default: "Lending rules: free of charge, no deposit. The owner picks one request and both sides confirm collection, handover and return.",
    sb_dt_specs: "Specs / size",
    sb_dt_avail_now: "Now",
    sb_dt_owner_set: " (set by owner)",
    sb_dt_free_note: "Free to borrow · no deposit · owner approval required",
    sb_dt_sample_note: "This is a sample catalogue item shown under your demo account context. Switch demo users to manage listings.",
    sb_dt_manage_note: "Manage this listing from My Activity. Others see it in Browse and Quick Borrow while it's available.",
    sb_dt_free_phase: "Borrowing is free. The owner must approve before any handover.",
    sb_choose_sub_ph: "Choose a subcategory…",
    sb_filters: "Filters",
    sb_avail_status: "Available",
    cat_stationery: "Stationery & Academic Supplies",
    cat_electronics: "Electronics",
    cat_clothing: "Clothing & Accessories",
    cat_daily: "Daily Essentials",
    cat_sports: "Sports Equipment",
    cat_presentation: "Presentation Equipment",
    cat_tools: "Tools & Equipment",
    cat_others: "Others",
    sub_calculator: "Calculator", sub_pen: "Pen", sub_ruler: "Ruler", sub_textbook: "Textbook",
    sub_charger: "Charger", sub_powerbank: "Power Bank", sub_usbcable: "USB Cable", sub_adapter: "Adapter", sub_camera: "Camera",
    sub_jacket: "Jacket", sub_tie: "Tie", sub_blazer: "Blazer", sub_shoes: "Shoes",
    sub_umbrella: "Umbrella", sub_raincoat: "Raincoat",
    sub_badmintonracket: "Badminton Racket", sub_football: "Football", sub_basketball: "Basketball",
    sub_presentationclicker: "Presentation Clicker", sub_hdmicable: "HDMI Cable",
    sub_screwdriver: "Screwdriver", sub_measuringtape: "Measuring Tape", sub_tripod: "Tripod",
    area_library: "Library", area_lecturehalls: "Lecture Halls", area_cafeteria: "Cafeteria", area_residentialcolleges: "Residential Colleges", area_sportscentre: "Sports Centre", area_studentcentre: "Student Centre", area_othercampuslocation: "Other Campus Location",
    sub_other_custom: "Other — Enter your own",
    sub_other_ph: "e.g. Baju Kebaya",
    v_sub_custom_req: "Please enter your custom subcategory.",
    sb_close: "Close",
    dlg_sure: "Are you sure?",
    dlg_keep: "Keep it",
    dlg_yes: "Yes, continue",
    /* validation messages */
    v_name_req: "Item name is required.",
    v_cat_req: "Choose a main category.",
    v_sub_req: "Choose a subcategory.",
    v_urgency_req: "Choose an urgency level.",
    v_desc_req: "A short description is required.",
    v_loc_req: "Choose a collection location.",
    v_qty: "Quantity must be a whole number between 1 and 20.",
    v_dur: "Duration must be between 1 and 365.",
    v_fix: "Please fix the highlighted fields.",
    v_item_req: "Please state the item you need.",
    v_desc_need: "Describe what you need.",
    v_pref_loc_req: "Choose a preferred collection location.",
    v_choose_avail: "Please choose the available date.",
    v_invalid_avail: "The available date is not a valid date.",
    v_past_avail: "The available date cannot be in the past.",
    v_choose_need: "Please choose the needed date.",
    v_invalid_need: "The needed date is not a valid date.",
    v_past_need: "The needed date cannot be in the past.",
    /* toasts + confirm dialogs */
    toast_wish_add: "Added to wishlist.",
    toast_wish_rm: "Removed from wishlist.",
    toast_filters: "Filters cleared.",
    toast_req_reset: "Form cleared.",
    toast_signin_required: "Please sign in with your SapePunya account first (Profile page).",
    toast_deleted: "Listing deleted.",
    toast_now_avail: "Listing is now available.",
    toast_marked_unavail: "Listing marked unavailable.",
    toast_updated: "Listing updated.",
    toast_published: "Listing published! It's now visible in Browse and Quick Borrow.",
    toast_req_updated: "Request updated.",
    toast_req_published: "Request published! It's now visible in Community Requests.",
    toast_req_cancelled: "Request cancelled.",
    toast_gone: "That listing no longer exists.",
    toast_own_edit: "You can only edit your own listings.",
    toast_type_item: "Type the item you need first, e.g. “calculator”.",
    toast_req_gone: "This request is no longer available.",
    dlg_del_title: "Delete this listing?",
    dlg_del_body_pre: "” will be removed from Browse, search and Quick Borrow. This cannot be undone.",
    dlg_cancel_title: "Cancel this request?",
    dlg_cancel_body_pre: "” will be marked cancelled and hidden from new offers.",
    sb_this_listing: "This listing",
    sb_this_item: "this item",
    dlg_cancel_intro: "Your request for ",
    tx_own_item: "You can't borrow your own item.",
    tx_item_unavail: "This item is currently unavailable.",
    tx_only_owner_accept: "Only the owner can accept this request.",
    tx_item_gone: "The item for this request no longer exists.",
    tx_only_owner_reject: "Only the owner can reject this request.",
    tx_only_participant: "Only a participant can cancel this request.",
    tx_both_ready: "Both confirmed — Ready for Collection!",
    tx_confirm_saved: "Your confirmation saved. Waiting for the other party.",
    tx_choose_new_dt: "Choose a new date and time.",
    tx_details_reset: "Details updated — both confirmations were reset.",
    tx_req_sent_a: "Request sent to ",
    tx_req_sent_b: " — awaiting their approval.",
    tx_accepted_res: "Request accepted. Reservation created — confirm collection details.",
    tx_choose_loc_time: "Choose a location and time.",
    /* borrow-form modal */
    bf_owner: "Owner: ",
    bf_free_note_a: "Free to borrow · owner approval required · Max borrowing time: ",
    bf_qty: "Quantity",
    bf_qty_avail: "available in this period.",
    bf_none_avail: "None available in this period (already reserved). Try different dates.",
    bf_unit_days: "days",
    bf_unit_hours: "hours",
    bf_qty_range_a: "Quantity must be between 1 and ",
    bf_qty_range_b: ".",
    bf_err_durmax_a: "Duration exceeds the owner's maximum of ",
    bf_err_durmax_b: ".",
    bf_err_stock_a: "Only ",
    bf_err_stock_b: " of ",
    bf_err_stock_c: " available in that period (accepted reservations exist). Try different dates.",
    bf_err_none: "No copies of this item are available in the selected period. Try different dates.",
    bf_date: "Preferred collection date *",
    bf_time: "Preferred collection time *",
    bf_dur: "Borrowing duration *",
    bf_max_a: "Owner allows max ",
    bf_max_b: ".",
    bf_return: "Expected return (auto)",
    bf_msg_owner: "Message to the owner (optional)",
    bf_msg_ph: "Hi! I need this for…",
    bf_send: "Send borrowing request",
    tx_handover_ready_only: "Handover is only possible while the item is Ready for Collection.",
    offer_own: "You can't respond to your own request.",
    offer_closed: "This request is no longer open.",
    offer_none: "You have no available listings to offer. Publish one via Lend an Item first.",
    offer_sent: "Offer sent! The requester has been notified.",
    offer_only_req: "Only the requester can accept this offer.",
    offer_gone: "This offered item is no longer available.",
    offer_accepted: "Offer accepted — proceed to collection confirmation.",
    offer_declined: "Offer declined.",
    sb_rate_owner: "Rate Owner",
    sb_rate_borrower: "Rate Borrower",
    sb_view_rewards_hist: "View Lending Rewards",
    sb_view_reward: "View Lending Reward",
    sb_accept: "Accept",
    sb_reject: "Reject",
    sb_confirm_collect_short: "Confirm collection",
    sb_view_request: "View Request",
    sb_i_received: "I received the item",
    sb_i_handed: "I handed over the item",
    sb_i_returned: "I returned the item",
    sb_i_received_back: "I received the item back",
    sb_request_ext: "Request Extension",
    sb_arrange_return: "Arrange Return",
    sb_waiting_owner: "Waiting for the owner to confirm",
    sb_waiting_borrower: "Waiting for the borrower to confirm",
    sb_edit: "Edit",
    sb_edit_request: "Edit Request",
    sb_offer_item: "Offer an Item",
    sb_save_changes: "Save changes",
    sb_wish_empty_title: "Your wishlist is empty.",
    sb_wish_empty_text: "Tap the heart on any item to save it here for later.",
    sb_choose_location: "Choose a location…",
    sb_flip_hint: "Tap to view details",
    sb_card_borrow: "Borrow",
    sb_card_details: "View Details",
    sb_card_unavailable: "Unavailable",
    sb_card_own: "Your listing",
    sb_wishlist_title: "Wishlist",
    sb_requests_title: "Community Requests",
    sb_post_title: "Post a Request",
    checkin_title: "Daily Check-in",
    checkin_desc: "Claim 5 points every day.",
    checkin_btn: "Claim +5 Points",
    checkin_claimed: "Claimed today",
    spin_title: "Spin Wheel",
    spin_desc: "One free spin per day.",
    spin_btn: "Spin Now",
    spin_done: "Come back tomorrow",
    scratch_title: "Scratch Card",
    scratch_desc: "One free card per day.",
    scratch_btn: "Scratch Now",
    scratch_already: "Already scratched",
    scratch_reveal: "Reveal reward",
    invite_btn: "👋 Invite Friends — Earn 80 points each",
    pts: "pts",
    // rewards page
    page_title: "Rewards and History",
    page_subtitle: "Earn points by helping other students, then redeem them for campus rewards.",
    tab_overview: "Overview",
    tab_checkin: "Daily Check-in",
    tab_invite: "Invite Friends",
    tab_store: "Voucher Store",
    already_redeemed: "You have already redeemed this voucher.",
    tab_myrewards: "My Rewards",
    tab_history: "Points History",
    balance_label: "Points Balance",
    total_earned: "Total earned",
    total_redeemed: "Total redeemed",
    recent_activity: "Recent Activity",
    newest_first: "Newest first",
    points_by_source: "Points by Source",
    achievement_progress: "Achievement Progress",
    qa_checkin: "📅 Daily Check-in",
    qa_redeem: "🎁 Redeem Rewards",
    claim_today: "Claim Today's Points",
    this_week: "This Week",
    past_checkins: "Past Check-ins",
    week_mon: "Mon", week_tue: "Tue", week_wed: "Wed", week_thu: "Thu",
    week_fri: "Fri", week_sat: "Sat", week_sun: "Sun",
    your_invite: "Your Invite Link",
    code_label: "Code:",
    copy_link: "Copy link",
    copy_code: "Copy code",
    referral_claimable: "Claimable Rewards",
    referral_pending: "Pending Referrals",
    referral_history: "Referral History",
    filter_all: "All",
    filter_unused: "Unused",
    filter_pending: "Pending Collection",
    filter_collected: "Collected",
    filter_used: "Used",
    filter_expired: "Expired",
    history_search_ph: "Search points history — e.g. check-in, spin, voucher, +5…",
    th_datetime: "Date & Time",
    th_source: "Reward Source",
    th_points: "Points",
    th_balance: "Balance",
    no_match: "No transactions match",
    redeem_modal_title: "Confirm Redemption",
    redeem_cancel: "Cancel",
    redeem_confirm: "Confirm",
    your_balance: "Your balance:",
    after_redemption: "after redemption:",
    invite_friends_title: "Invite Friends",
    invite_earn: "Earn 80 points each",
    invite_code_label: "Your personal referral code",
    invite_hint: "Share it with classmates — you both get +80 points when they register and verify.",
    invite_copy: "📋 Copy Code & Link",
    invite_wa: "💬 Share via WhatsApp",
    invite_copied: "Invite link and code copied.",
    invite_close: "Close",
    src_registration: "Registration bonus",
    src_checkin: "Daily check-ins",
    src_streak: "Check-in milestones",
    src_referral: "Referrals",
    src_lostfound: "Lost & Found returns",
    src_lending: "Lending items",
    src_borrowreturn: "On-time borrowed returns",
    src_achievement: "Special achievements",
    src_legacyspin: "Legacy: Lucky Spin",
    src_legacyscratch: "Legacy: Scratch Card",
    src_other: "Other",
    reason_checkin: "Daily check-in",
    reason_streak: "day check-in streak milestone",
    reason_redeem: "Redeemed reward",
    reason_refjoined: "Referral joined: welcome bonus",
    reason_invite: "Invite Friends: earned points for referring a friend",
    reason_spin: "Daily Spin Wheel",
    reason_scratch: "Daily Scratch Card",
    reason_feed: "Fed {name}",
    reason_clean: "Cleaned {name}",
    reason_play: "Played with {name}",
    ci_already: "Already claimed today.",
    ci_notyet: "You haven't claimed today's +5 pts.",
    ci_next: "Next claim available in",
    ci_myt: "Malaysia time",
    ci_streak: "Current streak",
    ci_milestone: "Streak bonus: every 7 days in a row earns +{pts} pts. {days} more day(s) to your next bonus.",
    store_out: "Out of stock",
    store_redeem: "Redeem",
    store_need: "Need",
    lf_title: "Lost & Found",
    lf_subtitle: "Report lost items, post found items, and let the demo AI matcher connect the two.",
    lf_tab_overview: "Overview",
    lf_tab_browse: "Browse Items",
    lf_tab_reportlost: "Report Lost",
    lf_tab_reportfound: "Report Found",
    lf_tab_matches: "AI Matches",
    lf_tab_myreports: "My Reports",
    lf_tab_claims: "Claim Requests",
    lf_qa_lost: "🔎 Report Lost Item",
    lf_qa_found: "📦 Report Found Item",
    lf_qa_matches: "🤖 View AI Matches",
    lf_recent_lost: "Recently reported lost items",
    lf_recent_found: "Recently reported found items",
    lf_matches_rec: "Recommended AI matches",
    lf_heatmap: "Campus lost item heatmap",
    lf_heatmap_note: "Colour intensity = how frequently items are reported lost in that area (demonstration data).",
    lf_demo_logic: "demo logic",
    lf_demo_logic: "demo logic",
    lf_demo_data: "demo data",
    lf_chip_all: "All",
    lf_chip_lost: "Lost items",
    lf_chip_found: "Found items",
    lf_clear_all: "Clear all",
    lf_sort_new: "Sort: Newest reports",
    lf_sort_match: "Sort: AI similarity score",
    lf_filters: "Filters",
    lf_filter_all_cat: "All categories",
    lf_filter_all_loc: "All locations",
    lf_filter_all_status: "All statuses",
    lf_search_ph: "Search by item name — e.g. “calculator”",
    lf_empty_browse_title: "No items match your filters",
    lf_empty_browse_desc: "Try clearing the search box or choosing a different category or location.",
    lf_empty_clear: "Clear all filters",
    lf_photo_opt: "Photo optional",
    lf_photo_rec: "Photo recommended",
    lf_form_lost_title: "Report a lost item",
    lf_form_found_title: "Report a found item",
    lf_legend_photo: "Item photo",
    lf_opt: "(optional)",
    lf_upload_main: "Upload a photo of the item",
    lf_upload_hint: "Helps the AI matcher.",
    lf_replace: "Replace",
    lf_remove: "Remove",
    lf_legend_details: "Item details",
    lf_f_name: "Item name",
    lf_f_category: "Category",
    lf_f_colour: "Colour",
    lf_f_brand: "Brand",
    lf_f_model: "Model",
    lf_f_desc: "Description",
    lf_f_chars: "Additional identifying characteristics",
    lf_more: "Add more details (optional)",
    lf_legend_when: "Where & when it was lost",
    lf_f_lost_date: "Lost date",
    lf_f_lost_time: "Lost time",
    lf_f_lost_loc: "Last known campus location",
    lf_select_cat: "Select category…",
    lf_select_loc: "Select location…",
    lf_clear_form: "Clear form",
    lf_submit_lost: "Submit Lost Report",
    lf_legend_when_found: "Where & when it was found",
    lf_f_found_date: "Found date",
    lf_f_found_time: "Found time",
    lf_f_found_loc: "Found location",
    lf_f_collection: "Item collection location",
    lf_collection_ph: "e.g. Library front desk",
    lf_upload_found_main: "Upload a photo of the found item",
    lf_verify_never_public: "(never shown publicly)",
    lf_ph_name_lost: "e.g. Casio Scientific Calculator",
    lf_ph_name_found: "e.g. Black water bottle",
    lf_ph_colour: "e.g. Black",
    lf_ph_brand: "e.g. Casio",
    lf_ph_model: "e.g. FX-991EX",
    lf_ph_desc_lost: "Anything else that describes the item…",
    lf_ph_desc_found: "Describe the item as a finder would see it…",
    lf_ph_chars: "e.g. scratch on the top-left corner, name sticker inside the cover",
    lf_ph_verify: "e.g. small engraving “A.Z.” on the back, scratch near the base",
    lf_submit_found: "Submit Found Report",
    lf_legend_verify: "Hidden ownership verification details",
    lf_verify_note: "Only you (the finder) and the review process can see this. Claimants must describe these details from memory — they are never displayed before they submit their claim. Never enter student card numbers, identification numbers or personal contact information here.",
    lf_f_verify: "Unique identifying mark",
    lf_upload_found_hint: "A clear photo helps the owner recognise it.",
    lf_banner_demo: "Demo matching: scores use simple rules (category, colour, brand, keywords, location, time). No real AI image recognition yet.",
    lf_legend_high: "High 85–100%",
    lf_legend_medium: "Medium 60–84%",
    lf_legend_low: "Low <60%",
    lf_empty_matches_title: "No potential matches yet",
    lf_empty_matches_desc: "When a lost report and a found report look similar, the demo matcher will pair them here.",
    lf_sub_mylost: "My Lost Items",
    lf_sub_myfound: "My Found Items",
    lf_sub_mymatches: "My AI Matches",
    lf_sub_myclaims: "My Claim Requests",
    lf_sub_handovers: "My Handover History",
    lf_claims_mine: "Claims I submitted",
    lf_claims_mine_desc: "Claims you sent to people who found your items.",
    lf_claims_incoming: "Claims on my found items",
    lf_claims_incoming_desc: "People who say an item you found belongs to them.",
    lf_claims_handovers: "Handovers",
    lf_claims_hv_desc: "Meet, hand over the item and confirm to complete the return.",
    lf_no_photo: "No photo available",
    lf_view_details: "View Details",
    lf_flip_hint: "Tap card for details",
    lf_flip_back: "Tap card to flip back",
    lf_edit: "Edit",
    lf_delete: "Delete",
    lf_dt_brand: "Brand",
    lf_dt_model: "Model",
    lf_dt_location: "Location",
    lf_dt_date: "Date",
    lf_dt_collect: "Collect at",
    lf_dt_features: "Features",
    lf_dt_reported_by: "Reported by",
    /* BM translations for the fixed demo seed descriptions (lf_desc_seed_*) */
    lf_desc_seed_1: "Came with a slide-on hard cover.",
    lf_desc_seed_2: "Found on a desk after the afternoon lecture.",
    lf_desc_seed_3: "24oz bottle with a sticker on it.",
    lf_desc_seed_4: "Lanyard included. Handed in at the counter.",
    lf_desc_seed_5: "Compact umbrella left in the cafeteria.",
    lf_desc_seed_6: "Left charging case behind in the sports centre.",
    lf_desc_seed_7: "Charging case found near the court entrance.",
    lf_you: "you",
    lf_k_lost: "Lost",
    lf_k_found: "Found",
    lf_close: "Close",
    lf_eyebrow_found: "FOUND ITEM",
    lf_eyebrow_lost: "LOST ITEM",
    lf_dt_cat: "Category",
    lf_dt_photo_alt: "Item photo",
    lf_dt_colour: "Colour",
    lf_dt_found_when: "Found date & time",
    lf_dt_lost_when: "Lost date & time",
    lf_dt_found_loc: "Found location",
    lf_dt_lost_loc: "Last known location",
    lf_dt_desc: "Description",
    lf_dt_ident: "Identifying characteristics",
    lf_dt_collect_loc: "Collection location",
    lf_think_yours: "Think this is yours?",
    lf_think_yours_desc: "Submit a claim and describe hidden ownership details from memory. They are never shown before you submit.",
    lf_submit_claim: "Submit Claim",
    lf_claims_on: "Claims on this item ({n})",
    lf_verify_box: "Hidden Detail Verification",
    lf_verify_box_desc: "Compare the claimant's answers against the hidden details you recorded:",
    lf_verify_onlyyou: " (only you can see this).",
    lf_verify_hidden_note: "The finder keeps the collection point and ownership-verification details private until your claim is accepted.",
    lf_match_limited: "Limited view — private details are hidden until your claim is accepted.",
    lf_dt_marking: "Marking",
    lf_dt_condition: "Condition",
    lf_dt_extra: "Extra evidence",
    lf_accept: "Accept",
    lf_reject: "Reject",
    lf_suspicious: "Report suspicious",
    lf_suspect_flag: "🚩 Report suspicious",
    lf_step_of: "step {n} of {total}",
    lf_claim_form_title: "Submit a claim for “{name}”",
    lf_claim_form_note: "Answer the verification questions from memory. The finder's hidden details are not shown — they will be compared after you submit.",
    lf_q1: "1. What is the unique marking on the item?",
    lf_q2: "2. What is the approximate condition of the item?",
    lf_q3: "3. Can you describe another hidden characteristic?",
    lf_q1_ph: "e.g. a scratch, sticker or engraving you remember",
    lf_q2_ph: "e.g. good condition, slight wear on the corners",
    lf_q3_ph: "e.g. something inside the case, a personal note",
    lf_cancel: "Cancel",
    lf_submit_claim_review: "Submit Claim for Review",
    lf_vf_marking: "Unique marking",
    lf_vf_condition: "Condition",
    lf_vf_char: "Hidden characteristic",
    lf_claim_err: "Please answer all verification questions: {fields}.",
    lf_required_err: "Please fill in the required fields: {fields}.",
    lf_fill_all: "Please fill in all required fields.",
    lf_claim_submitted: "📨 Claim submitted — awaiting the finder's review.",
    lf_claim_accepted: "✅ Claim accepted — handover created. Item is Ready for Collection.",
    lf_claim_rejected: "Claim rejected.",
    lf_confirmed: "Confirmed",
    lf_waiting: "Waiting to confirm",
    lf_claimant: "CLAIMANT",
    lf_claimant_desc: "collects the item",
    lf_finder: "FINDER",
    lf_finder_desc: "found the item",
    lf_collection_point: "Collection point",
    lf_both_confirm: "The item is marked Returned only after both people confirm.",
    lf_you_confirmed: "You confirmed · waiting for {name}",
    lf_i_handed: "I handed over the item",
    lf_i_received: "I received the item",
    lf_both_done: "Both people confirmed. Item marked as Returned.",
    lf_chat: "Chat",
    lf_chat_msgs: "Chat ({n} messages)",
    lf_chat_empty: "No messages yet. Say hello!",
    lf_chat_ph: "Type a demonstration message…",
    lf_send: "Send",
    lf_chat_note: "Demonstration chat — messages are stored in your browser only.",
    lf_you_sender: "You",
    lf_handover: "Handover: {name}",
    lf_suspect_title: "🚩 Report a suspicious claim",
    lf_suspect_note: "Reports are reviewed by the campus Lost & Found team. Do not include personal contact information or identification numbers.",
    lf_reason: "Reason",
    lf_select_reason: "Select a reason…",
    lf_reason1: "Claim answers clearly wrong",
    lf_reason2: "Claimant behaves suspiciously in chat",
    lf_reason3: "Duplicate claim from the same person",
    lf_reason4: "Other (describe below)",
    lf_suspect_desc: "Description",
    lf_suspect_ph: "Describe what happened…",
    lf_submit_report: "Submit Report",
    lf_suspect_toast: "Please select a reason and add a description.",
    lf_suspect_done: "🚩 Report submitted. The campus team will review it. Thank you.",
    lf_edit_lost: "Edit lost report",
    lf_edit_found: "Edit found report",
    lf_dt_verify: "Hidden verification details (never public)",
    lf_save: "Save Changes",
    lf_edit_updated: "✏️ Report updated.",
    lf_delete_title: "Delete report?",
    lf_delete_desc: "“{name}” and its claims will be permanently removed from this browser demo.",
    lf_deleted: "🗑 Report deleted.",
    lf_no_lost: "No lost items reported",
    lf_no_lost_desc: "Use the Report Lost tab to create your first report.",
    lf_no_found: "No found items reported",
    lf_no_found_desc: "Use the Report Found tab to post an item you discovered.",
    lf_no_mymatches: "No AI matches involving your reports yet.",
    lf_matching_signals: "{n} matching signals",
    lf_no_claims: "You haven't submitted any claims yet. Open a found item and press “Submit Claim”.",
    lf_claim_prefix: "Claim: {name}",
    lf_submitted: "Submitted {when} · to {who}",
    lf_no_handovers: "No handover history yet.",
    lf_deleted_item: "deleted item",
    lf_no_claims_mine: "No claims submitted yet. Browse found items and submit a claim.",
    lf_no_claims_incoming: "No incoming claims on your found items yet.",
    lf_no_handovers_yet: "No handovers yet. When a finder accepts a claim, a handover appears here.",
    lf_from: "From {who}",
    lf_to: "To {who}",
    lf_high_match: "High Match",
    lf_medium_match: "Medium Match",
    lf_low_match: "Low Match",
    lf_similarity: "similarity",
    lf_why: "Why this matches ({n} signals)",
    lf_view_lost: "View Lost Details",
    lf_view_found: "View Found Details",
    lf_stat_lost: "Lost",
    lf_stat_found: "Found",
    lf_stat_matches: "Matches",
    lf_stat_pending: "Pending Claims",
    lf_stat_returned: "Returned",
    lf_no_lost_reports: "No lost reports yet.",
    lf_no_found_reports: "No found reports yet.",
    lf_no_matches_auto: "No potential matches yet. The demo matcher pairs lost & found reports automatically.",
    lf_match_pct: "{n}% match",
    lf_lost_reports_in: "{n} lost item report(s) in {loc}",
    lf_lost_report_n: "{n} lost report(s)",
    lf_lost_report_total: "{n} lost report(s)",
    lf_heat_total_short: "{n} reports",
    lf_heat_0: "0 reports",
    lf_heat_1: "1 report",
    lf_heat_2: "2 reports",
    lf_reported_by_line: "by {who}",
    lf_reporter_line: "Reported by {who}{you}",
    lf_toast_lost_submitted: "✅ Lost report submitted for “{name}”.",
    lf_toast_found_submitted: "✅ Found report submitted for “{name}”.",
    lf_toast_lost_cleared: "Lost report form cleared.",
    lf_toast_found_cleared: "Found report form cleared.",
    lf_notify_lost: "🔎 Your lost report “{name}” was submitted.",
    lf_notify_found: "📦 Your found report “{name}” was submitted.",
    lf_notify_match_lost: "🤖 AI found a possible match for your “{name}” ({score}% similarity). Open AI Matches to review it.",
    lf_notify_match_found: "🤖 AI matched your found “{name}” with a lost report ({score}% similarity). Open AI Matches to review it.",
    lf_notify_claim_mine: "📝 You submitted a claim for the found “{name}”.",
    lf_notify_claim_finder: "📝 {who} submitted a claim for your found “{name}”. Review it in Claim Requests.",
    lf_notify_claim_accepted: "🤝 Your claim for “{name}” was accepted. Arrange the handover in Claim Requests.",
    lf_notify_claim_accepted_finder: "🤝 A claim was accepted for “{name}”. Handover created.",
    lf_notify_claim_rejected: "❌ Your claim for “{name}” was rejected by the finder.",
    lf_notify_claim_rejected_finder: "❌ A claim was rejected for “{name}”.",
    lf_notify_returned: "🎉 “{name}” was successfully returned to its owner.",
    lf_toast_both_confirmed: "🎉 Both parties confirmed — item successfully returned!",
    lf_toast_confirm_saved: "Confirmation saved — waiting for the other party.",
    lf_reward_title: "Reward earned!",
    lf_reward_desc: "Thank you for returning “{name}”.",
    lf_reward_pts: "+20 reward points (demonstration)",
    lf_reward_note: "Demonstration notification — in the full system the finder's reward points would be credited through the Module 3 Reward Point System.",
    lf_reward_pts_real: "+{n} points credited to your balance",
    lf_reward_note_real: "The points were added to your account and appear in your Rewards history.",
    lf_reward_limit: "Daily reward limit reached — this return earned no extra points (max {n} rewarded returns per day).",
    reason_return_found: "Returned a found item",
    lf_great: "Great!",
    lf_reco_title: "Your “{name}” has not been recovered yet. Need one urgently?",
    lf_reco_desc: "Check available replacements from nearby students on Smart Borrowing (demonstration recommendation).",
    lf_reco_rec: "Recommended:",
    lf_reco_btn: "View in Smart Borrowing",
    lf_reco_calc_meta: "Electronics · Available now · Residential College A",
    lf_reco_umbrella_meta: "Personal Belongings · Available now · Student Centre",
    lf_reco_calc: "Casio FX-991EX Scientific Calculator",
    lf_reco_umbrella: "Compact Umbrella",
    lf_autofill_none: "📷 Photo added. AI auto-fill found no recognisable item in this demo — please fill the details manually.",
    lf_autofill_done: "📷 Photo added — AI (demo) pre-filled category{colour}{brand}. Please check and adjust.",
    lf_autofill_colour: ", colour",
    lf_autofill_brand: ", likely brand",
    lf_chat_reply1: "See you at the collection point!",
    lf_chat_reply2: "Sure — what time works for you?",
    lf_chat_reply3: "Thanks! I'll bring my student ID.",
    lf_filter_n: "Filters ({n})",
    lf_why_cat: "Both items belong to {cat}.",
    lf_why_colour: "Similar colour ({colour}).",
    lf_why_colour_partial: "Partially similar colour ({a} / {b}).",
    lf_why_brand: "Similar brand ({brand}).",
    lf_why_model: "Matching model description ({model}).",
    lf_why_name: "Very similar item names.",
    lf_why_name_words: "Both names mention: {word}.",
    lf_why_location: "Found within the same campus location ({loc}).",
    lf_why_time_close: "Reported within a similar time period ({n} day(s) apart).",
    lf_why_time_week: "Reported about a week apart ({n} days).",
    lf_cat_stationery: "Stationery",
    lf_cat_electronics: "Electronics",
    lf_cat_clothing_accessories: "Clothing & Accessories",
    lf_cat_personal_belongings: "Personal Belongings",
    lf_cat_documents: "Documents",
    lf_cat_sports_equipment: "Sports Equipment",
    lf_cat_others: "Others",
    lf_loc_library: "Library",
    lf_loc_lecture_halls: "Lecture Halls",
    lf_loc_cafeteria: "Cafeteria",
    lf_loc_residential_colleges: "Residential Colleges",
    lf_loc_sports_centre: "Sports Centre",
    lf_loc_student_centre: "Student Centre",
    lf_loc_others: "Others",
    lf_locdetail_label_halls: "Specify Lecture Hall",
    lf_locdetail_label_cafeteria: "Specify Cafeteria Location",
    lf_locdetail_label_residential: "Specify Residential College",
    lf_locdetail_label_others: "Specify Other Location",
    lf_locdetail_ph_halls: "e.g. Lecture Hall A, Room 3.12, Level 2",
    lf_locdetail_ph_cafeteria: "e.g. Varsity Mall Cafeteria, Table 12, Near Entrance",
    lf_locdetail_ph_residential: "e.g. INASIS SME Bank, Block A, Level 3, Room 305",
    lf_locdetail_ph_others: "Please describe the exact campus location...",
    lf_locdetail_err_label: "specific location details",
    lf_st_potential: "Potential Match",
    lf_st_claim: "Claim Pending",
    lf_st_verified: "Verified",
    lf_st_ready: "Ready for Collection",
    lf_st_closed: "Closed",
    lf_ac_pending: "Pending",
    lf_ac_accepted: "Accepted",
    lf_ac_rejected: "Rejected",
    mr_active: "Active",
    mr_used: "Used",
    mr_past: "Past",
    mr_badge_active: "Active",
    mr_badge_used: "Used",
    mr_badge_past: "Expired",
    mr_empty_active: "No active vouchers.",
    mr_empty_used: "No used vouchers yet.",
    mr_empty_past: "No expired vouchers.",
    mr_code: "Code",
    mr_redeemed: "Redeemed",
    mr_expires: "Expires",
    mr_used_on: "Used on",
    mr_pickup: "Pickup",
    mr_mark_used: "Mark used",
    mr_mark_collected: "Mark collected",
    store_empty_cat: "No vouchers in this category — try another one.",
    stamp_title: "Daily Check-in",
    stamp_sub: "Check in every day — fill all 7 stamps for a bonus.",
    stamp_btn: "Check in +5 pts",
    stamp_done: "Checked in today",
    stamp_next_today: "Come back tomorrow for the next stamp!",
    stamp_next_done: "Next stamp available in",
    stamp_streak: "{n}-day streak",
    stamp_day: "Day {n}",
    stamp_today: "Today",
    stamp_checked: "Today's stamp collected",
    stamp_next_midnight: "Come back after midnight for your next stamp.",
    stamp_bonus: "+20 pts",
    spin_modal_title: "Spin the Wheel!",
    spin_won: "You won",
    invitecard_title: "Invite a Friend",
    invitecard_desc: "You and your friend can earn 80 points each.",
    invitecard_btn: "Invite Friends",
    invitecard_history: "View referral history →",
    // account menu + Reset Demo
    menu_profile: "Profile",
    menu_reset_demo: "Reset Demo",
    menu_switch_title: "Switch Demo User",
    menu_switch_hint: "Switch the whole demo to this student",
    menu_switch_done: "Now viewing: ",
    menu_switch_unknown: "Could not switch demo user.",
    reset_title: "Reset demo?",
    reset_message: "This will reset everything for this account: your pet and its care progress, points balance and history, vouchers, check-ins, referrals, notifications, activity, reviews and profile fields — so you can try the whole demo from scratch.",
    reset_cancel: "Cancel",
    reset_confirm: "Reset everything",
    reset_done: "Demo reset — everything is fresh again! 🐾",
    // adoption flow
    pet_hint: "Choose a companion, give it a name, then adopt!",
    pet_name_label: "Pet name",
    pet_name_ph: "e.g. Mochi, Milo",
    pet_name_rule: "Letters, numbers and spaces only.",
    adopt_btn: "Adopt pet",
    pick_first: "Pick a pet above to continue.",
    name_first: "Give your pet a name to continue.",
    all_set: "All set — {species} is ready to be adopted!",
    choose_first: "Please choose a pet first.",
    name_blank: "Please give your pet a name — it cannot be blank.",
    name_invalid: "Pet name must use English letters, numbers and spaces only.",
    pet_waiting: "Your {species} is waiting for you…",
    pet_preview_ph: "Pick an animal above to preview it here.",
    // Account settings tab (profile.html static markup)
    acct_settings_title: "Account settings",
    acct_settings_desc: "Update your display name, faculty and preferred campus area, or manage your session.",
    acct_edit: "Edit profile",
    acct_logout: "Log out",
    acct_privacy_title: "Privacy rules in effect",
    acct_privacy_public: "✅ Public profiles show: display name, campus area, badges, reputation summary.",
    acct_privacy_private: "🔒 Always private: email, phone number, private address, dorm room number, ownership verification evidence.",
    acct_privacy_note: "Frontend-only demo: privacy is enforced in the UI (public view renders a filtered subset). With a backend, it must also be enforced in the API.",
    acct_rewards_title: "Rewards",
    acct_rewards_desc: "Your points balance comes from the same ledger as Rewards & History.",
    acct_rewards_btn: "Open Rewards & History →",
    // Profile page shell + tab labels
    pf_title: "Profile",
    pf_sub_signedin: "Your campus account, activity, reputation and notifications.",
    pf_sub_signedout: "Sign in with your university email to access your campus profile.",
    pf_tab_overview: "Overview",
    pf_tab_activity: "My Activity",
    pf_tab_reviews: "Trust & Reviews",
    pf_tab_notifications: "Notifications",
    pf_tab_account: "Account",
    pf_tab_pet: "My Pet",
    pet_page_sub: "Your campus companion — feed, clean and play daily to earn reward points.",
    // Overview dashboard (renderOverview)
    ov_verified: "Verified ✓",
    ov_unverified: "Unverified",
    ov_campus_notset: "Campus area not set",
    ov_uum_student: "UUM student",
    ov_edit_profile: "Edit profile",
    ov_next_voucher: "Next voucher: {name} ({cost} pts)",
    ov_tile_points: "Rewards Points",
    ov_tile_points_hint: "View rewards & history →",
    ov_tile_activity: "My Activity",
    ov_tile_activity_hint: "Active items & deadlines →",
    ov_tile_activity_empty: "No activity yet — explore campus services →",
    ov_tile_reviews: "Trust & Reviews",
    ov_tile_reviews_hint: "{n} review(s) →",
    ov_tile_reviews_empty: "No reviews yet →",
    // sign-in prompts per tab
    pf_signin_profile: "Sign in to see this profile.",
    pf_signin_activity: "Sign in to see your activity.",
    pf_signin_reviews: "Sign in to see reviews.",
    pf_signin_notifs: "Sign in to see your notifications.",
    // My Activity tab
    act_item: "Item",
    act_demo_note: "Demo data — Modules 1 & 2 are not connected yet. These records will come from Lost & Found and Borrowing when integrated.",
    act_lost: "My Lost Items",
    act_lost_empty: "No lost items posted.",
    act_ai: "AI Matching Results",
    act_ai_empty: "No AI matches yet.",
    act_lending: "My Lending Items",
    act_lending_empty: "You are not lending anything.",
    act_borrowing: "Active Borrowing",
    act_borrowing_empty: "No active borrowing.",
    act_pending: "Pending Requests",
    act_pending_empty: "No pending requests.",
    act_deadlines: "Upcoming Return Deadlines",
    act_deadlines_empty: "No upcoming deadlines.",
    act_view: "View",
    act_items_label: "item(s)",
    // Notifications tab
    nt_open: "Open",
    nt_mark_read: "Mark read",
    nt_empty: "No notifications.",
    nt_demo_note: "Demo notifications — AI matches, claims, borrowing requests, accept/reject, return reminders, overdue notices, points and achievements.",
    nt_unread_count: "{n} unread",
    nt_all_read: "all read",
    nt_mark_all: "Mark all as read",
    nt_marked_all: "All notifications marked as read.",
    nt_rewards_link: "Rewards & full points history →",
    // Trust & Reviews tab
    tr_returns: "Successful returns",
    tr_returns_hint: "Lost items marked Returned",
    tr_ontime: "On-time rate",
    tr_ontime_hint: "Lending & borrowing",
    tr_rating: "Rating",
    tr_rating_hint: "{n} review(s) received",
    tr_ratings_title: "Ratings & Reviews",
    tr_total: "{n} total",
    tr_by: "by {who}",
    tr_tx: "transaction",
    tr_empty_title: "No reviews yet",
    tr_empty_text: "Reviews appear here after you complete lending or borrowing transactions.",
    tr_leave_title: "Leave a Review (demo)",
    tr_leave_rule: "One review per completed transaction per reviewer",
    tr_ph_tx: "Transaction ID (e.g. bo-1)",
    tr_ph_about: "About email (e.g. aisyah@student.uum.edu.my)",
    tr_r5: "Excellent",
    tr_r4: "Good",
    tr_r3: "OK",
    tr_ph_text: "How was the transaction?",
    tr_submit: "Submit review",
    tr_ok: "Review submitted ✓",
    tr_err_required: "Transaction ID and about-email are required.",
    tr_err_blocked: "You have blocked this user — unblock them before interacting again.",
    tr_err_dup: "You already reviewed this transaction — one review per transaction per reviewer.",
    // Public profile view
    pv_badges: "Achievement Badges",
    pv_no_badges: "No badges yet.",
    pv_trust: "Trust & Reputation",
    pv_rep_returns: "Successful lost-item returns",
    pv_rep_lends: "Completed lending transactions",
    pv_rep_ontime: "On-time return rate",
    pv_rep_overdue: "Confirmed overdue / violations",
    pv_rep_rating: "User rating",
    pv_rep_empty: "Not enough history — no completed returns or lending yet.",
    pv_actions: "Actions",
    pv_report: "Report User",
    pv_block: "Block User",
    pv_limited: "You are viewing a limited public profile",
    // demo notification messages (structured, translated at render time)
    dn_match: "AI found a possible match for {item} ({score})",
    dn_claim: "Someone submitted a claim for your found {item}",
    dn_request: "New borrowing request: {item}",
    dn_accepted: "Your {item} request was accepted",
    dn_rejected: "Your {item} request was rejected (unavailable)",
    dn_reminder: "Reminder: return {item} by {due}",
    dn_overdue: "Overdue: {item} was due {due}",
    dn_points: "Daily check-in: +{pts} points",
    dn_achievement: "🏆 Achievement unlocked: {name}",
    adopt_title: "Adopt a {species}!",
    // ledger reasons (structured, translated at render time)
    reason_streak_n: "{n}-day check-in streak milestone",
    reason_refsuccess: "Successful referral: {name}",
    reason_redeem_item: "Redeemed reward: {name}",
    reason_spin_pts: "Daily Spin Wheel: +{pts} pts",
    reason_scratch_pts: "Daily Scratch Card: +{pts} pts",
    reason_refjoined_code: "Referral joined: welcome bonus ({code})",
    reason_invite_pts: "Invite Friends: earned +{pts} pts ({email})",
    // activity demo statuses (structured, translated at render time)
    st_returned: "Returned",
    st_searching: "Searching",
    st_lent_due: "Lent out · due {due}",
    st_borrowing_due: "Borrowing · due {due}",
    st_waiting_reply: "Waiting for lender reply",
    st_match_reason: "Similar colour & category found at {place}",
    item_student_card: "Student Card",
    item_black_umbrella: "Black Umbrella",
    item_calculator: "Casio fx-570 Calculator",
    item_hdmi: "HDMI Cable",
    item_racket: "Badminton Racket",
    item_hdmi_return: "HDMI Cable return",
    // voucher store
    filter_fnb: "Food & Beverage",
    filter_service: "Services",
    filter_stationery: "Stationery",
    filter_printing: "Printing",
    filter_merch: "Campus Merchandise",
    filter_partner: "Partner Rewards",
    filter_grocery: "Grocery",
    store_stock: "Stock remaining",
    vcard_hint_details: "Tap card for details ⟳",
    vcard_hint_back: "Tap card to flip back ⟳",
    vcard_terms_title: "Details & terms",
  },
  bm: {
    nav_home: "Utama",
    nav_lostfound: "Hilang & Dijumpai",
    nav_quickborrow: "Pinjam Pantas",
    nav_rewards: "Ganjaran",
    daily_login_title: "Log Masuk Harian",
    /* Module 2 — Smart Borrowing (sb_*) */
    sb_title: "Pinjaman Pintar",
    sb_eyebrow: "Modul 2 · Pinjaman Pintar",
    sb_subtitle: "Cari apa yang anda perlukan, kongsi apa yang anda ada.",
    sb_quick_title: "Pinjam Pantas",
    sb_quick_text: "Perlu sesuatu dengan segera? Cari item sesuai dalam beberapa langkah sahaja.",
    sb_quick_cta: "Mula",
    sb_smart_title: "Pinjaman Pintar",
    sb_smart_text: "Layari, pinjam dan berkongsi item dalam komuniti kampus anda.",
    sb_smart_cta: "Lihat Item",
    sb_back: "Kembali",
    sb_tab_browse: "Lihat Item",
    sb_tab_lend: "Pinjamkan Item",
    sb_tab_listings: "Senarai Saya",
    sb_tab_wishlist: "Senarai Idaman",
    sb_tab_requests: "Permintaan Komuniti",
    sb_tab_post: "Hantar Permintaan",
    sb_qb_title: "Pinjam Pantas",
    sb_qb_subtitle: "Nyatakan apa yang anda perlukan — kami akan padankan item yang tersedia daripada pelajar berdekatan.",
    sb_qb_item: "Item diperlukan",
    sb_qb_location: "Lokasi kampus semasa",
    sb_qb_time: "Tarikh & masa diperlukan",
    sb_qb_find: "Cari padanan",
    sb_qb_note: "Cadangan berasaskan peraturan — bukan ramalan AI. Kelulusan pemilik sentiasa diperlukan. Senarai anda sendiri dikecualikan.",
    sb_qb_none: "Tiada padanan tersedia buat masa ini.",
    sb_qb_none_hint: "Cuba kata kunci yang lebih luas, atau hantar permintaan supaya pemilik berdekatan dapat respons.",
    sb_browse_title: "Lihat Item",
    sb_browse_hint: "Semua item di sini percuma untuk dipinjam. Ketik kad untuk keadaan, peraturan dan tempoh.",
    sb_search_ph: "Cari item, jenama atau model — cth. “Kalkulator Casio”",
    sb_qb_item_ph: "cth. power bank, baju hujan, kabel HDMI",
    sb_all_locations: "Semua lokasi",
    sb_footnote: "SAPE PUNYA · Demo Pinjaman Pintar Modul 2. Meminjam dan meminjamkan sentiasa percuma — tiada deposit, tiada yuran, tiada potongan mata. Pemilik meluluskan setiap permintaan dan menetapkan tempoh maksimum. Entri katalog contoh ialah data olok-olok dengan imej placeholder janaan asli (SVG).",
    sb_filter_category: "Kategori",
    sb_filter_sub: "Subkategori",
    sb_all_subcategories: "Semua subkategori",
    sb_filter_area: "Kawasan kampus",
    sb_filter_avail: "Ketersediaan",
    sb_filter_brand: "Jenama",
    sb_filter_condition: "Keadaan",
    sb_filter_sort: "Susun",
    sb_clear_filters: "Kosongkan Penapis",
    sb_smart_search: "Carian Pintar",
    sb_search_photo: "Cari melalui foto",
    sb_your_location: "Lokasi anda",
    sb_browse_aria: "Lihat item",
    sb_items_found: "item dijumpai",
    sb_avail_all: "Semua item",
    sb_avail_now: "Tersedia sekarang",
    sb_avail_loan: "Sedang dipinjam",
    sb_sort_newest: "Terbaharu",
    sb_sort_rating: "Penarafan tertinggi",
    sb_sort_name: "Nama A–Z",
    sb_all_categories: "Semua kategori",
    sb_choose_category: "Pilih kategori…",
    sb_all_items: "Semua item",
    sb_avail_now_opt: "Tersedia sekarang",
    sb_on_loan: "Sedang dipinjam",
    sb_any_brand: "Sebarang jenama / model",
    sb_any_condition: "Sebarang keadaan",
    sb_sort_newest: "Terbaharu",
    sb_sort_rating: "Penilaian tertinggi",
    sb_sort_name: "Nama A–Z",
    sb_area_all: "Semua lokasi",
    sb_req_title: "Permintaan Komuniti",
    sb_post_head: "Hantar Permintaan",
    sb_avail_title: "Tersedia Sekarang",
    sb_avail_sub: "Pinjam item ini sekarang — tanpa perlu menunggu.",
    sb_req_hint: "Pelajar mencari item yang mereka tidak jumpa. Tawarkan milik anda jika boleh membantu.",
    sb_req_search_ph: "Cari permintaan",
    sb_req_my_only: "Permintaan saya sahaja",
    sb_post_request: "Hantar Permintaan",
    sb_req_cancel: "Batal",
    sb_req_publish: "Hantar permintaan",
    sb_req_add_photo: "Tambah imej rujukan",
    sb_lbl_req_item: "Item diperlukan *",
    sb_req_item_ph: "cth. kabel HDMI untuk pembentangan esok",
    sb_lbl_main_cat: "Kategori utama *",
    sb_lbl_sub_cat: "Subkategori *",
    sb_lbl_brand: "Jenama / model pilihan",
    sb_req_brand_ph: "Pilihan — cth. Ugreen, 2m",
    sb_lbl_urgency: "Tahap kepentingan *",
    sb_urg_normal: "Biasa",
    sb_urg_urgent: "Penting",
    sb_urg_emergency: "Kecemasan",
    sb_lbl_desc: "Spesifikasi / penerangan *",
    sb_req_desc_ph: "Apa yang anda perlukan dan sebarang kekangan…",
    sb_lbl_needed: "Tarikh & masa diperlukan *",
    sb_lbl_duration: "Tempoh pinjaman dijangka *",
    sb_unit_hours: "Jam",
    sb_unit_days: "Hari",
    sb_lbl_return: "Pemulangan dijangka (dikira auto)",
    sb_lbl_location: "Lokasi kutipan pilihan *",
    sb_lbl_message: "Mesej tambahan",
    sb_req_msg_ph: "Apa-apa lagi yang pemberi pinjaman patut tahu…",
    sb_lbl_refimg: "Imej rujukan (pilihan)",
    sb_status_open: "Terbuka",
    /* V2.7.6: wishlist / activity / lend / txn labels */
    sb_wishlist_aria: "Senarai Idaman",
    sb_wishlist_hint: "Item yang anda simpan. Simpanan tidak menempah item — sesiapa masih boleh meminjamnya.",
    sb_saved_count: "disimpan",
    sb_activity_aria: "Aktiviti Saya",
    sb_activity_title: "Aktiviti Saya",
    sb_activity_hint: "Peminjaman, pemberian pinjaman dan senarai anda — semua di satu tempat.",
    sb_lend_an_item: "Pinjamkan Item",
    sb_act_borrowing: "Pinjaman Saya",
    sb_act_lending: "Pinjaman Diberi",
    sb_act_listings: "Senarai Saya",
    sb_my_reports: "Laporan Saya",
    sb_my_reports_hint: "Laporan isu peribadi yang anda hantar. Laporan ialah rekod demonstrasi tempatan — tiada pentadbir diberitahu.",
    sb_lend_aria: "Pinjamkan Item",
    sb_lend_hint: "Senaraikan sesuatu yang anda sanggup kongsi dengan pelajar lain. Ia percuma — sentiasa.",
    sb_lend_points: "Dapatkan 10 mata untuk setiap transaksi pemberian pinjaman yang berjaya.",
    sb_legend_photos: "Foto",
    sb_photo_add: "Tambah foto",
    sb_photo_msg: "Sehingga 4 foto · JPG, PNG atau WebP · maksimum 4\u00a0MB setiap satu · diubah saiz secara automatik",
    sb_legend_details: "Butiran item",
    sb_lbl_item_name: "Nama item *",
    sb_item_name_ph: "cth. Kalkulator Casio fx-570EX",
    sb_lbl_lbrand: "Jenama",
    sb_lbrand_ph: "cth. Casio",
    sb_lbl_lmodel: "Model",
    sb_lmodel_ph: "cth. fx-570EX ClassWiz",
    sb_lbl_lspecs: "Spesifikasi / saiz",
    sb_lspecs_ph: "cth. saiz M, 20000mAh, 2 meter…",
    sb_lbl_ldesc: "Penerangan *",
    sb_ldesc_ph: "Apa itemnya, keadaannya, apa yang peminjam perlu tahu…",
    sb_lbl_lcond: "Keadaan *",
    sb_cond_new: "Baharu",
    sb_cond_good: "Baik",
    sb_cond_fair: "Sederhana",
    sb_lbl_lqty: "Kuantiti tersedia *",
    sb_legend_avail: "Ketersediaan",
    sb_lbl_lloc: "Lokasi kutipan *",
    sb_lbl_lmaxdur: "Tempoh pinjaman maksimum *",
    sb_lbl_lfrom: "Tersedia dari *",
    sb_listed_avail: "Disenaraikan sebagai tersedia",
    sb_lbl_lrules: "Peraturan pinjaman",
    sb_lrules_ph: "cth. Sila pulangkan dalam keadaan dicas. Msg saya sebelum kutipan.",
    sb_lend_cancel: "Batal",
    sb_lend_publish: "Terbitkan senarai",
    sb_dur_hours: "Jam",
    sb_dur_days: "Hari",
    sb_dur_unit_aria: "Unit tempoh",
    sb_rewards_aria: "Ganjaran Pinjaman",
    sb_rewards_title: "Ganjaran Pinjaman",
    sb_rewards_hint: "+10 mata untuk setiap transaksi pemberian pinjaman yang berjaya.",
    sb_messages_aria: "Mesej",
    sb_messages_title: "Mesej",
    sb_messages_hint: "Perbualan dengan pelajar lain tentang item dan permintaan pinjaman.",
    sb_chat_empty_title: "Pilih perbualan",
    sb_chat_empty_text: "Mesej anda tentang item dan permintaan pinjaman akan dipaparkan di sini.",
    sb_open_lend_btn: "+ Pinjamkan Item",
    sb_all_status: "Semua",
    sb_st_pending: "Menunggu",
    sb_st_accepted: "Diterima",
    sb_st_ready: "Sedia untuk Kutipan",
    sb_st_rejected: "Ditolak",
    sb_st_cancelled: "Dibatalkan",
    sb_st_borrowed: "Sedang Dipinjam",
    sb_st_return_pending: "Pemulangan Menunggu",
    sb_st_returned: "Dipulangkan / Selesai",
    sb_st_overdue: "Tertunggak",
    sb_st_disputed: "Dipertikaikan",
    sb_act_details: "Butiran",
    sb_act_message: "Mesej",
    sb_act_view_txn: "Lihat Butiran Transaksi",
    sb_act_accept: "Terima permintaan",
    sb_act_reject: "Tolak",
    sb_act_cancel_req: "Batalkan permintaan",
    sb_act_confirm_collect: "Sahkan butiran kutipan",
    sb_act_open_chat: "Buka perbualan",
    sb_act_report_issue: "Laporkan Isu",
    sb_act_view_reviews: "Lihat Ulasan",
    sb_act_edit_listing: "Sunting senarai",
    sb_act_delete: "Padam",
    sb_act_msg_owner: "Mesej pemilik",
    sb_act_wishlist: "Senarai Idaman",
    sb_act_request_borrow: "Minta untuk pinjam",
    sb_act_unavailable: "Tidak tersedia buat masa ini",
    sb_act_mark_unavail: "Tanda tidak tersedia",
    sb_act_mark_avail: "Tanda tersedia",
    sb_ret_on_time: "· dipulangkan tepat masa",
    sb_ret_late: "· dipulangkan lewat",
    sb_overdue_lbl: "Tertunggak",
    sb_dt_status: "Status",
    sb_dt_condition: "Keadaan",
    sb_dt_point: "Titik kutipan",
    sb_dt_maxdur: "Tempoh maksimum",
    sb_dt_from: "Tersedia dari",
    sb_dt_owner: "Pemilik",
    sb_dt_you: " (anda)",
    sb_dt_rules: "Peraturan pinjaman",
    sb_dt_rules_default: "Peraturan pinjaman: percuma, tanpa deposit. Pemilik memilih satu permintaan dan kedua-dua pihak mengesahkan kutipan, serahan dan pemulangan.",
    sb_dt_specs: "Spesifikasi / saiz",
    sb_dt_avail_now: "Sekarang",
    sb_dt_owner_set: " (ditetapkan oleh pemilik)",
    sb_dt_free_note: "Percuma dipinjam · tanpa deposit · kelulusan pemilik diperlukan",
    sb_dt_sample_note: "Ini item katalog contoh yang dipaparkan dalam konteks akaun demo anda. Tukar pengguna demo untuk mengurus senarai.",
    sb_dt_manage_note: "Urus senarai ini dari Aktiviti Saya. Orang lain melihatnya di Lihat Item dan Pinjam Pantas semasa ia tersedia.",
    sb_dt_free_phase: "Peminjaman percuma. Pemilik mesti meluluskan sebelum sebarang serahan.",
    sb_choose_sub_ph: "Pilih subkategori…",
    sb_filters: "Penapis",
    sb_avail_status: "Tersedia",
    cat_stationery: "Alat Tulis & Bekalan Akademik",
    cat_electronics: "Elektronik",
    cat_clothing: "Pakaian & Aksesori",
    cat_daily: "Kegunaan Harian",
    cat_sports: "Peralatan Sukan",
    cat_presentation: "Peralatan Pembentangan",
    cat_tools: "Peralatan & Alat",
    cat_others: "Lain-lain",
    sub_calculator: "Kalkulator", sub_pen: "Pen", sub_ruler: "Pembaris", sub_textbook: "Buku Teks",
    sub_charger: "Pengecas", sub_powerbank: "Power Bank", sub_usbcable: "Kabel USB", sub_adapter: "Adaptor", sub_camera: "Kamera",
    sub_jacket: "Jaket", sub_tie: "Krat", sub_blazer: "Blazer", sub_shoes: "Kasut",
    sub_umbrella: "Payung", sub_raincoat: "Baju Hujan",
    sub_badmintonracket: "Raket Badminton", sub_football: "Bola Sepak", sub_basketball: "Bola Keranjang",
    sub_presentationclicker: "Klik Pembentangan", sub_hdmicable: "Kabel HDMI",
    sub_screwdriver: "Skru driver", sub_measuringtape: "Pita Ukur", sub_tripod: "Tripod",
    area_library: "Perpustakaan", area_lecturehalls: "Dewan Kuliah", area_cafeteria: "Kafetaria", area_residentialcolleges: "Kolej Kediaman", area_sportscentre: "Pusat Sukan", area_studentcentre: "Pusat Pelajar", area_othercampuslocation: "Lokasi Kampus Lain",
    sub_other_custom: "Lain-lain — Masukkan sendiri",
    sub_other_ph: "cth. Baju Kebaya",
    v_sub_custom_req: "Sila masukkan subkategori tersuai anda.",
    sb_close: "Tutup",
    dlg_sure: "Adakah anda pasti?",
    dlg_keep: "Kekalkan",
    dlg_yes: "Ya, teruskan",
    /* validation messages */
    v_name_req: "Nama item diperlukan.",
    v_cat_req: "Pilih kategori utama.",
    v_sub_req: "Pilih subkategori.",
    v_urgency_req: "Pilih tahap ketersegeran.",
    v_desc_req: "Penerangan ringkas diperlukan.",
    v_loc_req: "Pilih lokasi kutipan.",
    v_qty: "Kuantiti mesti nombor bulat antara 1 dan 20.",
    v_dur: "Tempoh mesti antara 1 dan 365.",
    v_fix: "Sila betulkan medan yang ditandakan.",
    v_item_req: "Sila nyatakan item yang anda perlukan.",
    v_desc_need: "Nyatakan apa yang anda perlukan.",
    v_pref_loc_req: "Pilih lokasi kutipan pilihan.",
    v_choose_avail: "Sila pilih tarikh ketersediaan.",
    v_invalid_avail: "Tarikh ketersediaan bukan tarikh sah.",
    v_past_avail: "Tarikh ketersediaan tidak boleh pada masa lalu.",
    v_choose_need: "Sila pilih tarikh diperlukan.",
    v_invalid_need: "Tarikh diperlukan bukan tarikh sah.",
    v_past_need: "Tarikh diperlukan tidak boleh pada masa lalu.",
    /* toasts + confirm dialogs */
    toast_wish_add: "Ditambah ke senarai idaman.",
    toast_wish_rm: "Dibuang dari senarai idaman.",
    toast_filters: "Penapis dikosongkan.",
    toast_req_reset: "Borang dikosongkan.",
    toast_signin_required: "Sila log masuk dengan akaun SapePunya anda dahulu (laman Profil).",
    toast_deleted: "Senarai dipadam.",
    toast_now_avail: "Senarai kini tersedia.",
    toast_marked_unavail: "Senarai ditanda tidak tersedia.",
    toast_updated: "Senarai dikemas kini.",
    toast_published: "Senarai diterbitkan! Kini terlihat di Lihat Item dan Pinjam Pantas.",
    toast_req_updated: "Permintaan dikemas kini.",
    toast_req_published: "Permintaan diterbitkan! Kini terlihat di Permintaan Komuniti.",
    toast_req_cancelled: "Permintaan dibatalkan.",
    toast_gone: "Senarai itu tidak lagi wujud.",
    toast_own_edit: "Anda hanya boleh menyunting senarai anda sendiri.",
    toast_type_item: "Taip item yang anda perlukan dahulu, cth. “kalkulator”.",
    toast_req_gone: "Permintaan ini tidak lagi tersedia.",
    dlg_del_title: "Padam senarai ini?",
    dlg_del_body_pre: "” akan dibuang dari Lihat Item, carian dan Pinjam Pantas. Ini tidak boleh diundur.",
    dlg_cancel_title: "Batalkan permintaan ini?",
    dlg_cancel_body_pre: "” akan ditanda dibatalkan dan disembunyikan dari tawaran baharu.",
    sb_this_listing: "Senarai ini",
    sb_this_item: "item ini",
    dlg_cancel_intro: "Permintaan anda untuk ",
    tx_own_item: "Anda tidak boleh meminjam item anda sendiri.",
    tx_item_unavail: "Item ini tidak tersedia buat masa ini.",
    tx_only_owner_accept: "Hanya pemilik boleh menerima permintaan ini.",
    tx_item_gone: "Item untuk permintaan ini tidak lagi wujud.",
    tx_only_owner_reject: "Hanya pemilik boleh menolak permintaan ini.",
    tx_only_participant: "Hanya peserta boleh membatalkan permintaan ini.",
    tx_both_ready: "Kedua-dua pihak disahkan — Sedia untuk Kutipan!",
    tx_confirm_saved: "Pengesahan anda disimpan. Menunggu pihak lain.",
    tx_choose_new_dt: "Pilih tarikh dan masa baharu.",
    tx_details_reset: "Butiran dikemas kini — kedua-dua pengesahan ditetapkan semula.",
    tx_req_sent_a: "Permintaan dihantar ke ",
    tx_req_sent_b: " — menunggu kelulusan mereka.",
    tx_accepted_res: "Permintaan diterima. Tempahan dibuat — sahkan butiran kutipan.",
    tx_choose_loc_time: "Pilih lokasi dan masa.",
    /* borrow-form modal */
    bf_owner: "Pemilik: ",
    bf_free_note_a: "Percuma dipinjam · kelulusan pemilik diperlukan · Masa pinjaman maksimum: ",
    bf_qty: "Kuantiti",
    bf_qty_avail: "tersedia dalam tempoh ini.",
    bf_none_avail: "Tiada tersedia dalam tempoh ini (telah ditempah). Cuba tarikh lain.",
    bf_unit_days: "hari",
    bf_unit_hours: "jam",
    bf_qty_range_a: "Kuantiti mesti antara 1 dan ",
    bf_qty_range_b: ".",
    bf_err_durmax_a: "Tempoh melebihi maksimum pemilik sebanyak ",
    bf_err_durmax_b: ".",
    bf_err_stock_a: "Hanya ",
    bf_err_stock_b: " daripada ",
    bf_err_stock_c: " tersedia dalam tempoh itu (tempahan diluluskan wujud). Cuba tarikh lain.",
    bf_err_none: "Tiada salinan item ini tersedia dalam tempoh yang dipilih. Cuba tarikh lain.",
    bf_date: "Tarikh kutipan pilihan *",
    bf_time: "Masa kutipan pilihan *",
    bf_dur: "Tempoh pinjaman *",
    bf_max_a: "Pemilik membenarkan maksimum ",
    bf_max_b: ".",
    bf_return: "Pemulangan dijangka (auto)",
    bf_msg_owner: "Mesej kepada pemilik (pilihan)",
    bf_msg_ph: "Hai! Saya perlukan ini untuk…",
    bf_send: "Hantar permintaan pinjaman",
    tx_handover_ready_only: "Serahan hanya boleh dilakukan semasa item Sedia untuk Kutipan.",
    offer_own: "Anda tidak boleh respond kepada permintaan anda sendiri.",
    offer_closed: "Permintaan ini tidak lagi terbuka.",
    offer_none: "Anda tiada senarai tersedia untuk ditawarkan. Terbitkan satu melalui Pinjamkan Item dahulu.",
    offer_sent: "Tawaran dihantar! Peminta telah diberitahu.",
    offer_only_req: "Hanya peminta boleh menerima tawaran ini.",
    offer_gone: "Item yang ditawarkan tidak lagi tersedia.",
    offer_accepted: "Tawaran diterima — teruskan ke pengesahan kutipan.",
    offer_declined: "Tawaran ditolak.",
    sb_rate_owner: "Nilai Pemilik",
    sb_rate_borrower: "Nilai Peminjam",
    sb_view_rewards_hist: "Lihat Ganjaran Pinjaman",
    sb_view_reward: "Lihat Ganjaran Pinjaman",
    sb_accept: "Terima",
    sb_reject: "Tolak",
    sb_confirm_collect_short: "Sahkan kutipan",
    sb_view_request: "Lihat Permintaan",
    sb_i_received: "Saya menerima item",
    sb_i_handed: "Saya menyerahkan item",
    sb_i_returned: "Saya memulangkan item",
    sb_i_received_back: "Saya menerima semula item",
    sb_request_ext: "Mohon Pelanjutan",
    sb_arrange_return: "Atur Pemulangan",
    sb_waiting_owner: "Menunggu pemilik untuk mengesahkan",
    sb_waiting_borrower: "Menunggu peminjam untuk mengesahkan",
    sb_edit: "Sunting",
    sb_edit_request: "Sunting Permintaan",
    sb_offer_item: "Tawarkan Item",
    sb_save_changes: "Simpan perubahan",
    sb_wish_empty_title: "Senarai idaman anda kosong.",
    sb_wish_empty_text: "Ketik ikon hati pada mana-mana item untuk simpan di sini.",
    sb_choose_location: "Pilih lokasi…",
    sb_flip_hint: "Ketik untuk lihat butiran",
    sb_card_borrow: "Pinjam",
    sb_card_details: "Lihat Butiran",
    sb_card_unavailable: "Tidak tersedia",
    sb_card_own: "Senarai anda",
    sb_wishlist_title: "Senarai Idaman",
    sb_requests_title: "Permintaan Komuniti",
    sb_post_title: "Hantar Permintaan",
    checkin_title: "Daftar Harian",
    checkin_desc: "Tuntut 5 mata setiap hari.",
    checkin_btn: "Tuntut +5 Mata",
    checkin_claimed: "Telah dituntut hari ini",
    spin_title: "Roda Putaran",
    spin_desc: "Satu putaran percuma sehari.",
    spin_btn: "Putar Sekarang",
    spin_done: "Jumpa esok",
    scratch_title: "Kad Gosok",
    scratch_desc: "Satu kad percuma sehari.",
    scratch_btn: "Gosok Sekarang",
    scratch_already: "Telah digosok",
    scratch_reveal: "Buka hadiah",
    invite_btn: "👋 Jemput Rakan — Dapatkan 80 mata setiap seorang",
    pts: "mata",
    page_title: "Ganjaran & Sejarah",
    page_subtitle: "Dapatkan mata dengan membantu pelajar lain, kemudian tebus untuk ganjaran kampus.",
    tab_overview: "Ringkasan",
    tab_checkin: "Daftar Harian",
    tab_invite: "Jemput Rakan",
    tab_store: "Kedai Baucar",
    already_redeemed: "Anda telah menebus baucar ini.",
    tab_myrewards: "Ganjaran Saya",
    tab_history: "Sejarah Mata",
    balance_label: "Baki Mata",
    total_earned: "Jumlah diperoleh",
    total_redeemed: "Jumlah ditebus",
    recent_activity: "Aktiviti Terkini",
    newest_first: "Terbaharu dahulu",
    points_by_source: "Mata mengikut Sumber",
    achievement_progress: "Kemajuan Pencapaian",
    qa_checkin: "📅 Daftar Harian",
    qa_redeem: "🎁 Tebus Ganjaran",
    claim_today: "Tuntut Mata Hari Ini",
    this_week: "Minggu Ini",
    past_checkins: "Daftar Harian Lampau",
    week_mon: "Isn", week_tue: "Sel", week_wed: "Rab", week_thu: "Kha",
    week_fri: "Jum", week_sat: "Sab", week_sun: "Ahd",
    your_invite: "Pautan Jemputan Anda",
    code_label: "Kod:",
    copy_link: "Salin pautan",
    copy_code: "Salin kod",
    referral_claimable: "Ganjaran Boleh Dituntut",
    referral_pending: "Rujukan Menunggu",
    referral_history: "Sejarah Rujukan",
    filter_all: "Semua",
    filter_unused: "Belum diguna",
    filter_pending: "Menunggu Kutipan",
    filter_collected: "Telah dikutip",
    filter_used: "Telah diguna",
    filter_expired: "Tamat tempoh",
    history_search_ph: "Cari sejarah mata — cth. daftar, putaran, baucar, +5…",
    th_datetime: "Tarikh & Masa",
    th_source: "Sumber Ganjaran",
    th_points: "Mata",
    th_balance: "Baki",
    no_match: "Tiada transaksi sepadan",
    redeem_modal_title: "Sahkan Penebusan",
    redeem_cancel: "Batal",
    redeem_confirm: "Sahkan",
    your_balance: "Baki anda:",
    after_redemption: "selepas penebusan:",
    invite_friends_title: "Jemput Rakan",
    invite_earn: "Dapatkan 80 mata setiap seorang",
    invite_code_label: "Kod rujukan peribadi anda",
    invite_hint: "Kongsi dengan rakan sekelas — anda berdua dapat +80 mata apabila mereka mendaftar dan mengesahkan.",
    invite_copy: "📋 Salin Kod & Pautan",
    invite_wa: "💬 Kongsi melalui WhatsApp",
    invite_copied: "Pautan dan kod jemputan disalin.",
    invite_close: "Tutup",
    src_registration: "Bonus pendaftaran",
    src_checkin: "Daftar harian",
    src_streak: "Pencapaian daftar harian",
    src_referral: "Rujukan",
    src_lostfound: "Pulangan barang hilang",
    src_lending: "Pinjaman barang",
    src_borrowreturn: "Pulangan pinjaman tepat masa",
    src_achievement: "Pencapaian khas",
    src_legacyspin: "Legasi: Roda Bertuah",
    src_legacyscratch: "Legasi: Kad Gosok",
    src_other: "Lain-lain",
    reason_checkin: "Daftar harian",
    reason_streak: "hari streak daftar harian",
    reason_redeem: "Tebus ganjaran",
    reason_refjoined: "Rujukan menyertai: bonus selamat datang",
    reason_invite: "Jemput Rakan: mata untuk merujuk rakan",
    reason_spin: "Roda Harian",
    reason_scratch: "Kad Gosok Harian",
    reason_feed: "{name} telah diberi makan",
    reason_clean: "{name} telah dibersihkan",
    reason_play: "Bermain dengan {name}",
    ci_already: "Telah dituntut hari ini.",
    ci_notyet: "Anda belum menuntut +5 mata hari ini.",
    ci_next: "Tuntutan seterusnya dalam",
    ci_myt: "waktu Malaysia",
    ci_streak: "Streak semasa",
    ci_milestone: "Bonus streak: setiap 7 hari berturut-turut memberi +{pts} mata. {days} hari lagi untuk bonus seterusnya.",
    store_out: "Kehabisan stok",
    store_redeem: "Tebus",
    store_need: "Perlu",
    lf_title: "Hilang & Dijumpai",
    lf_subtitle: "Laporkan barang hilang, umumkan barang dijumpai, dan biarkan pemadan AI demo menghubungkan kedua-duanya.",
    lf_tab_overview: "Ringkasan",
    lf_tab_browse: "Layari Barang",
    lf_tab_reportlost: "Lapor Hilang",
    lf_tab_reportfound: "Lapor Dijumpai",
    lf_tab_matches: "Padanan AI",
    lf_tab_myreports: "Laporan Saya",
    lf_tab_claims: "Permintaan Tuntutan",
    lf_qa_lost: "🔎 Lapor Barang Hilang",
    lf_qa_found: "📦 Lapor Barang Dijumpai",
    lf_qa_matches: "🤖 Lihat Padanan AI",
    lf_recent_lost: "Barang hilang yang baru dilaporkan",
    lf_recent_found: "Barang dijumpai yang baru dilaporkan",
    lf_matches_rec: "Padanan AI disyorkan",
    lf_heatmap: "Peta haba barang hilang kampus",
    lf_heatmap_note: "Keamatan warna = kekerapan barang dilaporkan hilang di kawasan tersebut (data demonstrasi).",
    lf_demo_logic: "logik demo",
    lf_demo_data: "data demo",
    lf_chip_all: "Semua",
    lf_chip_lost: "Barang hilang",
    lf_chip_found: "Barang dijumpai",
    lf_clear_all: "Kosongkan semua",
    lf_sort_new: "Susun: Laporan terbaharu",
    lf_sort_match: "Susun: Skor kesamaan AI",
    lf_filters: "Penapis",
    lf_filter_all_cat: "Semua kategori",
    lf_filter_all_loc: "Semua lokasi",
    lf_filter_all_status: "Semua status",
    lf_search_ph: "Cari mengikut nama barang — cth. “kalkulator”",
    lf_empty_browse_title: "Tiada barang sepadan dengan penapis anda",
    lf_empty_browse_desc: "Cuba kosongkan kotak carian atau pilih kategori atau lokasi yang lain.",
    lf_empty_clear: "Kosongkan semua penapis",
    lf_photo_opt: "Foto pilihan",
    lf_photo_rec: "Foto disyorkan",
    lf_form_lost_title: "Lapor barang hilang",
    lf_form_found_title: "Lapor barang dijumpai",
    lf_legend_photo: "Foto barang",
    lf_opt: "(pilihan)",
    lf_upload_main: "Muat naik foto barang",
    lf_upload_hint: "Membantu pemadan AI.",
    lf_replace: "Ganti",
    lf_remove: "Buang",
    lf_legend_details: "Butiran barang",
    lf_f_name: "Nama barang",
    lf_f_category: "Kategori",
    lf_f_colour: "Warna",
    lf_f_brand: "Jenama",
    lf_f_model: "Model",
    lf_f_desc: "Penerangan",
    lf_f_chars: "Ciri pengenalan tambahan",
    lf_more: "Tambah butiran lain (pilihan)",
    lf_legend_when: "Di mana & bila ia hilang",
    lf_f_lost_date: "Tarikh hilang",
    lf_f_lost_time: "Masa hilang",
    lf_f_lost_loc: "Lokasi kampus terakhir diketahui",
    lf_select_cat: "Pilih kategori…",
    lf_select_loc: "Pilih lokasi…",
    lf_clear_form: "Kosongkan borang",
    lf_submit_lost: "Hantar Laporan Hilang",
    lf_legend_when_found: "Di mana & bila ia dijumpai",
    lf_f_found_date: "Tarikh dijumpai",
    lf_f_found_time: "Masa dijumpai",
    lf_f_found_loc: "Lokasi dijumpai",
    lf_f_collection: "Lokasi pengambilan barang",
    lf_collection_ph: "cth. Meja depan perpustakaan",
    lf_upload_found_main: "Muat naik foto barang yang dijumpai",
    lf_verify_never_public: "(tidak dipaparkan secara awam)",
    lf_ph_name_lost: "cth. Kalkulator Saintifik Casio",
    lf_ph_name_found: "cth. Botol air hitam",
    lf_ph_colour: "cth. Hitam",
    lf_ph_brand: "cth. Casio",
    lf_ph_model: "cth. FX-991EX",
    lf_ph_desc_lost: "Apa-apa lagi yang menerangkan barang tersebut…",
    lf_ph_desc_found: "Terangkan barang seperti yang dilihat oleh pemutus…",
    lf_ph_chars: "cth. calar di penjuru atas kiri, pelekat nama di dalam penutup",
    lf_ph_verify: "cth. ukiran kecil “A.Z.” di belakang, calar berhampiran pangkal",
    lf_submit_found: "Hantar Laporan Dijumpai",
    lf_legend_verify: "Butiran tersembunyi pengesahan pemilikan",
    lf_verify_note: "Hanya anda (pemutus) dan proses semakan boleh melihat ini. Penuntut mesti menerangkan butiran ini daripada ingatan — ia tidak dipaparkan sebelum mereka menghantar tuntutan. Jangan masukkan nombor kad pelajar, nombor pengenalan atau maklumat peribadi di sini.",
    lf_f_verify: "Tanda pengenalan unik",
    lf_upload_found_hint: "Foto yang jelas membantu pemilik mengenalinya.",
    lf_banner_demo: "Padanan demo: skor menggunakan peraturan mudah (kategori, warna, jenama, kata kunci, lokasi, masa). Tiada pengecaman imej AI sebenar lagi.",
    lf_legend_high: "Tinggi 85–100%",
    lf_legend_medium: "Sederhana 60–84%",
    lf_legend_low: "Rendah <60%",
    lf_empty_matches_title: "Tiada padanan berpotensi lagi",
    lf_empty_matches_desc: "Apabila laporan hilang dan laporan dijumpai kelihatan serupa, pemadan demo akan memasangkannya di sini.",
    lf_sub_mylost: "Barang Hilang Saya",
    lf_sub_myfound: "Barang Dijumpai Saya",
    lf_sub_mymatches: "Padanan AI Saya",
    lf_sub_myclaims: "Permintaan Tuntutan Saya",
    lf_sub_handovers: "Sejarah Penyerahan Saya",
    lf_claims_mine: "Tuntutan yang saya hantar",
    lf_claims_mine_desc: "Tuntutan yang anda hantar kepada orang yang menjumpai barang anda.",
    lf_claims_incoming: "Tuntutan ke atas barang dijumpai saya",
    lf_claims_incoming_desc: "Orang yang mendakwa barang yang anda jumpai adalah milik mereka.",
    lf_claims_handovers: "Penyerahan",
    lf_claims_hv_desc: "Bertemu, serahkan barang dan sahkan untuk melengkapkan pemulangan.",
    lf_no_photo: "Tiada foto tersedia",
    lf_view_details: "Lihat Butiran",
    lf_flip_hint: "Ketuk kad untuk butiran",
    lf_flip_back: "Ketuk kad untuk kembali",
    lf_edit: "Sunting",
    lf_delete: "Padam",
    lf_dt_brand: "Jenama",
    lf_dt_model: "Model",
    lf_dt_location: "Lokasi",
    lf_dt_date: "Tarikh",
    lf_dt_collect: "Ambil di",
    lf_dt_features: "Ciri-ciri",
    lf_dt_reported_by: "Dilaporkan oleh",
    lf_desc_seed_1: "Datang dengan penutup keras yang boleh dialih.",
    lf_desc_seed_2: "Dijumpai di atas meja selepas kuliah petang.",
    lf_desc_seed_3: "Botol 24oz dengan pelekat padanya.",
    lf_desc_seed_4: "Termasuk tali leher. Diserahkan di kaunter.",
    lf_desc_seed_5: "Payung kompak ditinggalkan di kafetaria.",
    lf_desc_seed_6: "Bekas pengecas ditinggalkan di pusat sukan.",
    lf_desc_seed_7: "Bekas pengecas dijumpai berhampiran pintu gelanggang.",
    lf_you: "anda",
    lf_k_lost: "Hilang",
    lf_k_found: "Dijumpai",
    lf_close: "Tutup",
    lf_eyebrow_found: "BARANG DIJUMPAI",
    lf_eyebrow_lost: "BARANG HILANG",
    lf_dt_cat: "Kategori",
    lf_dt_photo_alt: "Foto barang",
    lf_dt_colour: "Warna",
    lf_dt_found_when: "Tarikh & masa dijumpai",
    lf_dt_lost_when: "Tarikh & masa hilang",
    lf_dt_found_loc: "Lokasi dijumpai",
    lf_dt_lost_loc: "Lokasi terakhir diketahui",
    lf_dt_desc: "Penerangan",
    lf_dt_ident: "Ciri pengenalan",
    lf_dt_collect_loc: "Lokasi pengambilan",
    lf_think_yours: "Rasakan ini milik anda?",
    lf_think_yours_desc: "Hantar tuntutan dan terangkan butiran pemilikan tersembunyi daripada ingatan. Ia tidak dipaparkan sebelum anda menghantar.",
    lf_submit_claim: "Hantar Tuntutan",
    lf_claims_on: "Tuntutan ke atas barang ini ({n})",
    lf_verify_box: "Pengesahan Butiran Tersembunyi",
    lf_verify_box_desc: "Bandingkan jawapan penuntut dengan butiran tersembunyi yang anda rekodkan:",
    lf_verify_onlyyou: " (hanya anda boleh melihat ini).",
    lf_verify_hidden_note: "Pemilik simpanan menyimpan lokasi kutipan dan butiran pengesahan pemilikan sehingga tuntutan anda diterima.",
    lf_match_limited: "Paparan terhad — butiran peribadi disembunyikan sehingga tuntutan anda diterima.",
    lf_dt_marking: "Tanda",
    lf_dt_condition: "Keadaan",
    lf_dt_extra: "Bukti tambahan",
    lf_accept: "Terima",
    lf_reject: "Tolak",
    lf_suspicious: "Laporan curiga",
    lf_suspect_flag: "🚩 Laporan curiga",
    lf_step_of: "langkah {n} daripada {total}",
    lf_claim_form_title: "Hantar tuntutan untuk “{name}”",
    lf_claim_form_note: "Jawab soalan pengesahan daripada ingatan. Butiran tersembunyi pemutus tidak dipaparkan — ia akan dibandingkan selepas anda menghantar.",
    lf_q1: "1. Apakah tanda unik pada barang tersebut?",
    lf_q2: "2. Apakah keadaan anggaran barang tersebut?",
    lf_q3: "3. Bolehkah anda menerangkan satu lagi ciri tersembunyi?",
    lf_q1_ph: "cth. calar, pelekat atau ukiran yang anda ingat",
    lf_q2_ph: "cth. keadaan baik, haus sedikit di penjuru",
    lf_q3_ph: "cth. sesuatu di dalam bekas, nota peribadi",
    lf_cancel: "Batal",
    lf_submit_claim_review: "Hantar Tuntutan untuk Semakan",
    lf_vf_marking: "Tanda unik",
    lf_vf_condition: "Keadaan",
    lf_vf_char: "Ciri tersembunyi",
    lf_claim_err: "Sila jawab semua soalan pengesahan: {fields}.",
    lf_required_err: "Sila isi medan wajib: {fields}.",
    lf_fill_all: "Sila isi semua medan wajib.",
    lf_claim_submitted: "📨 Tuntutan dihantar — menunggu semakan pemutus.",
    lf_claim_accepted: "✅ Tuntutan diterima — penyerahan dicipta. Barang Sedia untuk Diambil.",
    lf_claim_rejected: "Tuntutan ditolak.",
    lf_confirmed: "Disahkan",
    lf_waiting: "Menunggu pengesahan",
    lf_claimant: "PENUNTUT",
    lf_claimant_desc: "mengambil barang",
    lf_finder: "PEMUTUS",
    lf_finder_desc: "menjumpai barang",
    lf_collection_point: "Titik pengambilan",
    lf_both_confirm: "Barang ditandakan Dikembalikan hanya selepas kedua-dua orang mengesahkan.",
    lf_you_confirmed: "Anda mengesahkan · menunggu {name}",
    lf_i_handed: "Saya telah menyerahkan barang",
    lf_i_received: "Saya telah menerima barang",
    lf_both_done: "Kedua-dua orang mengesahkan. Barang ditandakan Dikembalikan.",
    lf_chat: "Siaran",
    lf_chat_msgs: "Siaran ({n} mesej)",
    lf_chat_empty: "Tiada mesej lagi. Ucapkan hello!",
    lf_chat_ph: "Taip mesej demonstrasi…",
    lf_send: "Hantar",
    lf_chat_note: "Siaran demonstrasi — mesej disimpan dalam pelayar anda sahaja.",
    lf_you_sender: "Anda",
    lf_handover: "Penyerahan: {name}",
    lf_suspect_title: "🚩 Lapor tuntutan curiga",
    lf_suspect_note: "Laporan disemak oleh pasukan Lost & Found kampus. Jangan masukkan maklumat perhubungan peribadi atau nombor pengenalan.",
    lf_reason: "Sebab",
    lf_select_reason: "Pilih sebab…",
    lf_reason1: "Jawapan tuntutan jelas salah",
    lf_reason2: "Penuntut berkelakuan curiga dalam siaran",
    lf_reason3: "Tuntutan berganda daripada orang yang sama",
    lf_reason4: "Lain-lain (terangkan di bawah)",
    lf_suspect_desc: "Penerangan",
    lf_suspect_ph: "Terangkan apa yang berlaku…",
    lf_submit_report: "Hantar Laporan",
    lf_suspect_toast: "Sila pilih sebab dan tambah penerangan.",
    lf_suspect_done: "🚩 Laporan dihantar. Pasukan kampus akan menyemaknya. Terima kasih.",
    lf_edit_lost: "Sunting laporan hilang",
    lf_edit_found: "Sunting laporan dijumpai",
    lf_dt_verify: "Butiran pengesahan tersembunyi (tidak pernah awam)",
    lf_save: "Simpan Perubahan",
    lf_edit_updated: "✏️ Laporan dikemas kini.",
    lf_delete_title: "Padam laporan?",
    lf_delete_desc: "“{name}” dan tuntutannya akan dipadamkan secara kekal daripada demo pelayar ini.",
    lf_deleted: "🗑 Laporan dipadam.",
    lf_no_lost: "Tiada barang hilang dilaporkan",
    lf_no_lost_desc: "Gunakan tab Lapor Hilang untuk mencipta laporan pertama anda.",
    lf_no_found: "Tiada barang dijumpai dilaporkan",
    lf_no_found_desc: "Gunakan tab Lapor Dijumpai untuk mengumumkan barang yang anda jumpai.",
    lf_no_mymatches: "Tiada padanan AI melibatkan laporan anda lagi.",
    lf_matching_signals: "{n} isyarat padanan",
    lf_no_claims: "Anda belum menghantar sebarang tuntutan. Buka barang dijumpai dan tekan “Hantar Tuntutan”.",
    lf_claim_prefix: "Tuntutan: {name}",
    lf_submitted: "Dihantar {when} · kepada {who}",
    lf_no_handovers: "Tiada sejarah penyerahan lagi.",
    lf_deleted_item: "barang dipadam",
    lf_no_claims_mine: "Tiada tuntutan dihantar lagi. Layari barang dijumpai dan hantar tuntutan.",
    lf_no_claims_incoming: "Tiada tuntutan masuk ke atas barang dijumpai anda lagi.",
    lf_no_handovers_yet: "Tiada penyerahan lagi. Apabila pemutus menerima tuntutan, penyerahan muncul di sini.",
    lf_from: "Daripada {who}",
    lf_to: "Kepada {who}",
    lf_high_match: "Padanan Tinggi",
    lf_medium_match: "Padanan Sederhana",
    lf_low_match: "Padanan Rendah",
    lf_similarity: "kesamaan",
    lf_why: "Mengapa ini sepadan ({n} isyarat)",
    lf_view_lost: "Lihat Butiran Hilang",
    lf_view_found: "Lihat Butiran Dijumpai",
    lf_stat_lost: "Hilang",
    lf_stat_found: "Dijumpai",
    lf_stat_matches: "Padanan",
    lf_stat_pending: "Tuntutan Tertunda",
    lf_stat_returned: "Dikembalikan",
    lf_no_lost_reports: "Tiada laporan hilang lagi.",
    lf_no_found_reports: "Tiada laporan dijumpai lagi.",
    lf_no_matches_auto: "Tiada padanan berpotensi lagi. Pemadan demo memasangkan laporan hilang & dijumpai secara automatik.",
    lf_match_pct: "padanan {n}%",
    lf_lost_reports_in: "{n} laporan barang hilang di {loc}",
    lf_lost_report_n: "{n} laporan hilang",
    lf_lost_report_total: "{n} laporan hilang",
    lf_heat_total_short: "{n} laporan",
    lf_heat_0: "0 laporan",
    lf_heat_1: "1 laporan",
    lf_heat_2: "2 laporan",
    lf_reported_by_line: "oleh {who}",
    lf_reporter_line: "Dilaporkan oleh {who}{you}",
    lf_toast_lost_submitted: "✅ Laporan hilang dihantar untuk “{name}”.",
    lf_toast_found_submitted: "✅ Laporan dijumpai dihantar untuk “{name}”.",
    lf_toast_lost_cleared: "Borang laporan hilang dikosongkan.",
    lf_toast_found_cleared: "Borang laporan dijumpai dikosongkan.",
    lf_notify_lost: "🔎 Laporan hilang anda “{name}” telah dihantar.",
    lf_notify_found: "📦 Laporan dijumpai anda “{name}” telah dihantar.",
    lf_notify_match_lost: "🤖 AI menjumpai padanan berpotensi untuk “{name}” anda ({score}% kesamaan). Buka Padanan AI untuk menyemaknya.",
    lf_notify_match_found: "🤖 AI memadankan “{name}” dijumpai anda dengan laporan hilang ({score}% kesamaan). Buka Padanan AI untuk menyemaknya.",
    lf_notify_claim_mine: "📝 Anda menghantar tuntutan untuk barang dijumpai “{name}”.",
    lf_notify_claim_finder: "📝 {who} menghantar tuntutan untuk barang dijumpai anda “{name}”. Semaknya di Permintaan Tuntutan.",
    lf_notify_claim_accepted: "🤝 Tuntutan anda untuk “{name}” diterima. Aturkan penyerahan di Permintaan Tuntutan.",
    lf_notify_claim_accepted_finder: "🤝 Satu tuntutan diterima untuk “{name}”. Penyerahan dicipta.",
    lf_notify_claim_rejected: "❌ Tuntutan anda untuk “{name}” ditolak oleh pemutus.",
    lf_notify_claim_rejected_finder: "❌ Satu tuntutan ditolak untuk “{name}”.",
    lf_notify_returned: "🎉 “{name}” berjaya dikembalikan kepada pemiliknya.",
    lf_toast_both_confirmed: "🎉 Kedua-dua pihak mengesahkan — barang berjaya dikembalikan!",
    lf_toast_confirm_saved: "Pengesahan disimpan — menunggu pihak lain.",
    lf_reward_title: "Ganjaran diperoleh!",
    lf_reward_desc: "Terima kasih kerana memulangkan “{name}”.",
    lf_reward_pts: "+20 mata ganjaran (demonstrasi)",
    lf_reward_note: "Pemberitahuan demonstrasi — dalam sistem penuh, mata ganjaran pemutus akan dikreditkan melalui Sistem Mata Ganjaran Modul 3.",
    lf_reward_pts_real: "+{n} mata dikreditkan ke baki anda",
    lf_reward_note_real: "Mata telah ditambah ke akaun anda dan muncul dalam Sejarah Ganjaran.",
    lf_reward_limit: "Had ganjaran harian dicapai — pemulangan ini tidak mendapat mata tambahan (maksimum {n} pemulangan berhadiah sehari).",
    reason_return_found: "Memulangkan item yang dijumpai",
    lf_great: "Bagus!",
    lf_reco_title: "“{name}” anda masih belum ditemui lagi. Perlukah dengan segera?",
    lf_reco_desc: "Semak pengganti yang tersedia daripada pelajar berdekatan di Smart Borrowing (cadangan demonstrasi).",
    lf_reco_rec: "Disyorkan:",
    lf_reco_btn: "Lihat di Smart Borrowing",
    lf_reco_calc_meta: "Elektronik · Tersedia kini · Kolej Kediaman A",
    lf_reco_umbrella_meta: "Barang Peribadi · Tersedia kini · Pusat Pelajar",
    lf_reco_calc: "Kalkulator Saintifik Casio FX-991EX",
    lf_reco_umbrella: "Payung Kompak",
    lf_autofill_none: "📷 Foto ditambah. Auto-isi AI tidak mengenalpasti barang dalam demo ini — sila isi butiran secara manual.",
    lf_autofill_done: "📷 Foto ditambah — AI (demo) pratetap kategori{colour}{brand}. Sila semak dan laraskan.",
    lf_autofill_colour: ", warna",
    lf_autofill_brand: ", kemungkinan jenama",
    lf_chat_reply1: "Jumpa di titik pengambilan!",
    lf_chat_reply2: "Baik — pukul berapa sesuai untuk anda?",
    lf_chat_reply3: "Terima kasih! Saya akan bawa kad pelajar saya.",
    lf_filter_n: "Penapis ({n})",
    lf_why_cat: "Kedua-dua barang tergolong dalam {cat}.",
    lf_why_colour: "Warna serupa ({colour}).",
    lf_why_colour_partial: "Warna sebahagian serupa ({a} / {b}).",
    lf_why_brand: "Jenama serupa ({brand}).",
    lf_why_model: "Penerangan model sepadan ({model}).",
    lf_why_name: "Nama barang sangat serupa.",
    lf_why_name_words: "Kedua-dua nama menyebut: {word}.",
    lf_why_location: "Dijumpai di lokasi kampus yang sama ({loc}).",
    lf_why_time_close: "Dilaporkan dalam tempoh masa yang serupa ({n} hari beza).",
    lf_why_time_week: "Dilaporkan kira-kira seminggu beza ({n} hari).",
    lf_cat_stationery: "Alat tulis",
    lf_cat_electronics: "Elektronik",
    lf_cat_clothing_accessories: "Pakaian & Aksesori",
    lf_cat_personal_belongings: "Barang Peribadi",
    lf_cat_documents: "Dokumen",
    lf_cat_sports_equipment: "Peralatan Sukan",
    lf_cat_others: "Lain-lain",
    lf_loc_library: "Perpustakaan",
    lf_loc_lecture_halls: "Dewan Kuliah",
    lf_loc_cafeteria: "Kantin",
    lf_loc_residential_colleges: "Kolej Kediaman",
    lf_loc_sports_centre: "Pusat Sukan",
    lf_loc_student_centre: "Pusat Pelajar",
    lf_loc_others: "Lain-lain",
    lf_locdetail_label_halls: "Nyatakan Dewan Kuliah",
    lf_locdetail_label_cafeteria: "Nyatakan Lokasi Kantin",
    lf_locdetail_label_residential: "Nyatakan Kolej Kediaman",
    lf_locdetail_label_others: "Nyatakan Lokasi Lain",
    lf_locdetail_ph_halls: "cth. Dewan Kuliah A, Bilik 3.12, Aras 2",
    lf_locdetail_ph_cafeteria: "cth. Kantin Varsity Mall, Meja 12, Berdekatan Pintu Masuk",
    lf_locdetail_ph_residential: "cth. INASIS SME Bank, Blok A, Aras 3, Bilik 305",
    lf_locdetail_ph_others: "Sila nyatakan lokasi kampus dengan tepat...",
    lf_locdetail_err_label: "butiran lokasi khusus",
    lf_st_potential: "Padanan Berpotensi",
    lf_st_claim: "Tuntutan Tertunda",
    lf_st_verified: "Disahkan",
    lf_st_ready: "Sedia untuk Diambil",
    lf_st_closed: "Ditutup",
    lf_ac_pending: "Tertunda",
    lf_ac_accepted: "Diterima",
    lf_ac_rejected: "Ditolak",
    mr_active: "Aktif",
    mr_used: "Telah diguna",
    mr_past: "Lepas",
    mr_badge_active: "Aktif",
    mr_badge_used: "Telah diguna",
    mr_badge_past: "Tamat tempoh",
    mr_empty_active: "Tiada baucar aktif.",
    mr_empty_used: "Tiada baucar diguna lagi.",
    mr_empty_past: "Tiada baucar tamat tempoh.",
    mr_code: "Kod",
    mr_redeemed: "Ditebus",
    mr_expires: "Tamat tempoh",
    mr_used_on: "Diguna pada",
    mr_pickup: "Kutipan",
    mr_mark_used: "Tanda diguna",
    mr_mark_collected: "Tanda dikutip",
    store_empty_cat: "Tiada baucar dalam kategori ini — cuba kategori lain.",
    stamp_title: "Daftar Harian",
    stamp_sub: "Daftar setiap hari — lengkapkan 7 stem untuk bonus.",
    stamp_btn: "Daftar +5 mata",
    stamp_done: "Telah mendaftar hari ini",
    stamp_next_today: "Jumpa esok untuk stem seterusnya!",
    stamp_next_done: "Stem seterusnya dalam",
    stamp_streak: "streak {n} hari",
    stamp_day: "Hari {n}",
    stamp_today: "Hari ini",
    stamp_checked: "Stem hari ini telah dikutip",
    stamp_next_midnight: "Kembali selepas tengah malam untuk stem seterusnya.",
    stamp_bonus: "+20 mata",
    spin_modal_title: "Putar Rodanya!",
    spin_won: "Anda menang",
    invitecard_title: "Jemput Sekawan",
    invitecard_desc: "Anda dan rakan anda boleh mendapatkan 80 mata setiap seorang.",
    invitecard_btn: "Jemput Rakan",
    invitecard_history: "Lihat sejarah rujukan →",
    menu_profile: "Profil",
    menu_reset_demo: "Set Semula Demo",
    menu_switch_title: "Tukar Pengguna Demo",
    menu_switch_hint: "Tukar seluruh demo kepada pelajar ini",
    menu_switch_done: "Sedang melihat: ",
    menu_switch_unknown: "Tidak dapat menukar pengguna demo.",
    reset_title: "Set semula demo?",
    reset_message: "Ini akan menetapkan semula semua perkara untuk akaun ini: haiwan anda dan kemajuan penjagaannya, baki mata dan sejarah, baucar, daftar harian, rujukan, pemberitahuan, aktiviti, ulasan dan medan profil — supaya anda boleh cuba seluruh demo dari permulaan.",
    reset_cancel: "Batal",
    reset_confirm: "Set semula semua",
    reset_done: "Demo telah diset semula — semuanya baharu semula! 🐾",
    pet_hint: "Pilih rakan, berikan nama, kemudian bela!",
    pet_name_label: "Nama haiwan",
    pet_name_ph: "cth. Mochi, Milo",
    pet_name_rule: "Huruf, nombor dan ruang sahaja.",
    adopt_btn: "Pilih Haiwan Anda",
    pick_first: "Pilih haiwan di atas untuk teruskan.",
    name_first: "Beri nama haiwan anda untuk teruskan.",
    all_set: "Semua sedia — {species} sedia untuk diadopsi!",
    choose_first: "Sila pilih haiwan dahulu.",
    name_blank: "Sila beri nama haiwan anda — nama tidak boleh kosong.",
    name_invalid: "Nama haiwan mesti menggunakan huruf Inggeris, nombor dan ruang sahaja.",
    pet_waiting: "{species} anda sedang menunggu anda…",
    pet_preview_ph: "Pilih haiwan di atas untuk pratonton di sini.",
    acct_settings_title: "Tetapan akaun",
    acct_settings_desc: "Kemaskini nama paparan, fakulti dan kawasan kampus pilihan anda, atau urus sesi anda.",
    acct_edit: "Sunting profil",
    acct_logout: "Log keluar",
    acct_privacy_title: "Peraturan privasi yang berkuat kuasa",
    acct_privacy_public: "✅ Profil awam memaparkan: nama paparan, kawasan kampus, lencana, ringkasan reputasi.",
    acct_privacy_private: "🔒 Sentiasa sulit: e-mel, nombor telefon, alamat peribadi, bilik asrama, bukti pemilikan.",
    acct_privacy_note: "Demo frontend sahaja: privasi dikuatkuasakan dalam UI (paparan awam menunjukkan subset). Dengan backend, ia juga mesti dikuatkuasakan dalam API.",
    acct_rewards_title: "Ganjaran",
    acct_rewards_desc: "Baki mata anda datang daripada lejar yang sama seperti Ganjaran & Sejarah.",
    acct_rewards_btn: "Buka Ganjaran & Sejarah →",
    pf_title: "Profil",
    pf_sub_signedin: "Akaun kampus, aktiviti, reputasi dan pemberitahuan anda.",
    pf_sub_signedout: "Log masuk dengan e-mel universiti anda untuk akses profil kampus anda.",
    pf_tab_overview: "Ringkasan",
    pf_tab_activity: "Aktiviti Saya",
    pf_tab_reviews: "Kepercayaan & Ulasan",
    pf_tab_notifications: "Pemberitahuan",
    pf_tab_account: "Akaun",
    pf_tab_pet: "Haiwan Saya",
    pet_page_sub: "Rakan kampus anda — beri makan, bersihkan dan bermain setiap hari untuk mendapat mata ganjaran.",
    ov_verified: "Disahkan ✓",
    ov_unverified: "Tidak disahkan",
    ov_campus_notset: "Kawasan kampus belum ditetapkan",
    ov_uum_student: "Pelajar UUM",
    ov_edit_profile: "Sunting profil",
    ov_next_voucher: "Baucher seterusnya: {name} ({cost} mata)",
    ov_tile_points: "Mata Ganjaran",
    ov_tile_points_hint: "Lihat ganjaran & sejarah →",
    ov_tile_activity: "Aktiviti Saya",
    ov_tile_activity_hint: "Item aktif & tarikh akhir →",
    ov_tile_activity_empty: "Tiada aktiviti lagi — terokai perkhidmatan kampus →",
    ov_tile_reviews: "Kepercayaan & Ulasan",
    ov_tile_reviews_hint: "{n} ulasan →",
    ov_tile_reviews_empty: "Tiada ulasan lagi →",
    pf_signin_profile: "Log masuk untuk melihat profil ini.",
    pf_signin_activity: "Log masuk untuk melihat aktiviti anda.",
    pf_signin_reviews: "Log masuk untuk melihat ulasan.",
    pf_signin_notifs: "Log masuk untuk melihat pemberitahuan anda.",
    act_item: "Item",
    act_demo_note: "Data demo — Modul 1 & 2 belum disambungkan. Rekod ini akan datang dari Hilang & Dijumpai dan Peminjaman apabila diintegrasikan.",
    act_lost: "Barang Hilang Saya",
    act_lost_empty: "Tiada barang hilang dilaporkan.",
    act_ai: "Hasil Padanan AI",
    act_ai_empty: "Tiada padanan AI lagi.",
    act_lending: "Barang Pinjaman Saya",
    act_lending_empty: "Anda tidak meminjamkan apa-apa.",
    act_borrowing: "Peminjaman Aktif",
    act_borrowing_empty: "Tiada peminjaman aktif.",
    act_pending: "Permintaan Menunggu",
    act_pending_empty: "Tiada permintaan menunggu.",
    act_deadlines: "Tarikh Akhir Pemulangan",
    act_deadlines_empty: "Tiada tarikh akhir akan datang.",
    act_view: "Lihat",
    act_items_label: "item",
    nt_open: "Buka",
    nt_mark_read: "Tandakan dibaca",
    nt_empty: "Tiada pemberitahuan.",
    nt_demo_note: "Pemberitahuan demo — padanan AI, tuntutan, permintaan pinjaman, terima/tolak, peringkat pemulangan, notis lewat, mata dan pencapaian.",
    nt_unread_count: "{n} belum dibaca",
    nt_all_read: "semua dibaca",
    nt_mark_all: "Tandakan semua dibaca",
    nt_marked_all: "Semua pemberitahuan ditandakan dibaca.",
    nt_rewards_link: "Ganjaran & sejarah mata penuh →",
    tr_returns: "Pemulangan berjaya",
    tr_returns_hint: "Barang hilang ditandakan Dipulangkan",
    tr_ontime: "Kadar tepi masa",
    tr_ontime_hint: "Peminjaman & meminjam",
    tr_rating: "Penilaian",
    tr_rating_hint: "{n} ulasan diterima",
    tr_ratings_title: "Penilaian & Ulasan",
    tr_total: "{n} jumlah",
    tr_by: "oleh {who}",
    tr_tx: "transaksi",
    tr_empty_title: "Tiada ulasan lagi",
    tr_empty_text: "Ulasan akan muncul di sini selepas anda melengkapkan transaksi peminjaman.",
    tr_leave_title: "Beri Ulasan (demo)",
    tr_leave_rule: "Satu ulasan setiap transaksi selesai bagi setiap pengulas",
    tr_ph_tx: "ID Transaksi (cth. bo-1)",
    tr_ph_about: "E-mel berkenaan (cth. aisyah@student.uum.edu.my)",
    tr_r5: "Cemerlang",
    tr_r4: "Baik",
    tr_r3: "OK",
    tr_ph_text: "Bagaimanakah transaksi tersebut?",
    tr_submit: "Hantar ulasan",
    tr_ok: "Ulasan dihantar ✓",
    tr_err_required: "ID Transaksi dan e-mel berkenaan diperlukan.",
    tr_err_blocked: "Anda telah menyekat pengguna ini — nyahsekat sebelum berinteraksi lagi.",
    tr_err_dup: "Anda telah mengulas transaksi ini — satu ulasan setiap transaksi bagi setiap pengulas.",
    pv_badges: "Lencana Pencapaian",
    pv_no_badges: "Tiada lencana lagi.",
    pv_trust: "Kepercayaan & Reputasi",
    pv_rep_returns: "Pemulangan barang hilang berjaya",
    pv_rep_lends: "Transaksi peminjaman selesai",
    pv_rep_ontime: "Kadar pemulangan tepi masa",
    pv_rep_overdue: "Kes Lewat / pelanggaran disahkan",
    pv_rep_rating: "Penilaian pengguna",
    pv_rep_empty: "Sejarah tidak mencukupi — tiada pemulangan atau peminjaman selesai lagi.",
    pv_actions: "Tindakan",
    pv_report: "Laporkan Pengguna",
    pv_block: "Sekat Pengguna",
    pv_limited: "Anda sedang melihat profil awam terhad",
    dn_match: "AI menjumpai padanan mungkin untuk {item} ({score})",
    dn_claim: "Seseorang menghantar tuntutan untuk {item} anda yang dijumpai",
    dn_request: "Permintaan pinjaman baharu: {item}",
    dn_accepted: "Permintaan {item} anda diterima",
    dn_rejected: "Permintaan {item} anda ditolak (tiada stok)",
    dn_reminder: "Peringatan: pulangkan {item} sebelum {due}",
    dn_overdue: "Lewat: {item} sepatutnya dipulangkan {due}",
    dn_points: "Daftar harian: +{pts} mata",
    dn_achievement: "🏆 Pencapaian dibuka: {name}",
    adopt_title: "Adopsi {species}!",
    reason_streak_n: "Pencapaian streak daftar harian {n} hari",
    reason_refsuccess: "Rujukan berjaya: {name}",
    reason_redeem_item: "Ganjaran ditebus: {name}",
    reason_spin_pts: "Roda Putar Harian: +{pts} mata",
    reason_scratch_pts: "Kad Garu Harian: +{pts} mata",
    reason_refjoined_code: "Rujukan menyertai: bonus selamat datang ({code})",
    reason_invite_pts: "Jemput Rakan: memperoleh +{pts} mata ({email})",
    st_returned: "Dipulangkan",
    st_searching: "Sedang dicari",
    st_lent_due: "Dipinjamkan · tarikh akhir {due}",
    st_borrowing_due: "Sedang dipinjam · tarikh akhir {due}",
    st_waiting_reply: "Menunggu balasan pemberi pinjam",
    st_match_reason: "Warna & kategori serupa dijumpai di {place}",
    item_student_card: "Kad Pelajar",
    item_black_umbrella: "Payung Hitam",
    item_calculator: "Kalkulator Casio fx-570",
    item_hdmi: "Kabel HDMI",
    item_racket: "Raket Badminton",
    item_hdmi_return: "Pemulangan Kabel HDMI",
    filter_fnb: "Makanan & Minuman",
    filter_service: "Perkhidmatan",
    filter_stationery: "Alat Tulis",
    filter_printing: "Percetakan",
    filter_merch: "Barangan Kampus",
    filter_partner: "Ganjaran Rakan Kongsi",
    filter_grocery: "Barangan Runcit",
    store_stock: "Stok berbaki",
    vcard_hint_details: "Ketuk kad untuk maklumat ⟳",
    vcard_hint_back: "Ketuk kad untuk kembali ⟳",
    vcard_terms_title: "Maklumat & terma",
  },
  zh: {
    nav_home: "首页",
    nav_lostfound: "失物招领",
    nav_quickborrow: "快速借用",
    nav_rewards: "奖励",
    daily_login_title: "每日登录",
    /* Module 2 — Smart Borrowing (sb_*) */
    sb_title: "智能借用",
    sb_subtitle: "寻找所需，分享所有。",
    sb_quick_title: "快速借用",
    sb_quick_text: "急需用品？只需几步即可找到附近学生提供的可用物品。",
    sb_quick_cta: "开始",
    sb_smart_title: "智能借用",
    sb_smart_text: "在校园社区内浏览、借用与出借物品。",
    sb_smart_cta: "浏览物品",
    sb_back: "返回",
    sb_tab_browse: "浏览物品",
    sb_tab_lend: "出借物品",
    sb_tab_listings: "我的刊登",
    sb_tab_wishlist: "心愿单",
    sb_tab_requests: "社区请求",
    sb_tab_post: "发布请求",
    sb_qb_title: "快速借用",
    sb_qb_subtitle: "描述您所需 — 我们将为您匹配附近学生的可用物品。",
    sb_qb_item: "所需物品",
    sb_qb_location: "当前校园位置",
    sb_qb_time: "需要日期与时间",
    sb_qb_find: "查找匹配",
    sb_qb_note: "基于规则的建议 — 并非AI预测。始终需要物主批准。已排除您自己的刊登。",
    sb_qb_none: "目前没有可用的匹配。",
    sb_qb_none_hint: "尝试更广泛的关键词，或发布请求让附近的物主回应。",
    sb_browse_title: "浏览物品",
    sb_browse_hint: "所有物品均可免费借用。点击卡片查看状况、规则与期限。",
    sb_search_ph: "搜索物品、品牌或型号 — 例如 “Casio 计算器”",
    sb_qb_item_ph: "例如：充电宝、雨衣、HDMI 线",
    sb_all_locations: "全部地点",
    sb_footnote: "SAPE PUNYA · 模块2智能借用演示。借用与出借完全免费 — 无押金、无费用、不扣积分。物主批准每个请求并设定最长期限。示例目录条目为模拟数据，配原创生成的占位图片（SVG）。",
    sb_filter_category: "类别",
    sb_filter_sub: "子类别",
    sb_all_subcategories: "全部子类别",
    sb_filter_area: "校园区域",
    sb_filter_avail: "可用性",
    sb_filter_brand: "品牌",
    sb_filter_condition: "状况",
    sb_filter_sort: "排序",
    sb_clear_filters: "清除筛选",
    sb_smart_search: "智能搜索",
    sb_search_photo: "拍照搜索",
    sb_items_found: "件物品",
    sb_avail_all: "全部物品",
    sb_avail_now: "现在可用",
    sb_avail_loan: "借出中",
    sb_sort_newest: "最新",
    sb_sort_rating: "评分最高",
    sb_sort_name: "名称 A–Z",
    sb_all_categories: "所有类别",
    sb_any_brand: "任意品牌 / 型号",
    sb_any_condition: "任意状态",
    sb_flip_hint: "点击查看详情",
    sb_card_borrow: "借用",
    sb_card_details: "查看详情",
    sb_card_unavailable: "不可用",
    sb_card_own: "您的刊登",
    sb_wishlist_title: "心愿单",
    sb_avail_title: "现在可用",
    sb_avail_sub: "这些物品立即可借用 — 无需等待。",
    sb_requests_title: "社区请求",
    sb_post_title: "发布请求",
    checkin_title: "每日签到",
    checkin_desc: "每天领取 5 积分。",
    checkin_btn: "领取 +5 积分",
    checkin_claimed: "今日已领取",
    spin_title: "幸运转盘",
    spin_desc: "每天一次免费机会。",
    spin_btn: "立即旋转",
    spin_done: "明天再来",
    scratch_title: "刮刮卡",
    scratch_desc: "每天一张免费刮刮卡。",
    scratch_btn: "立即刮卡",
    scratch_already: "已刮开",
    scratch_reveal: "揭晓奖励",
    invite_btn: "👋 邀请好友 — 各得 80 积分",
    pts: "积分",
    page_title: "奖励与历史",
    page_subtitle: "帮助同学赚取积分，兑换校园奖励。",
    tab_overview: "总览",
    tab_checkin: "每日签到",
    tab_invite: "邀请好友",
    tab_store: "兑换商城",
    tab_myrewards: "我的奖励",
    tab_history: "积分历史",
    balance_label: "积分余额",
    total_earned: "累计获得",
    total_redeemed: "累计兑换",
    recent_activity: "最近活动",
    newest_first: "最新在前",
    points_by_source: "积分来源",
    achievement_progress: "成就进度",
    qa_checkin: "📅 每日签到",
    qa_redeem: "🎁 兑换奖励",
    claim_today: "领取今日积分",
    this_week: "本周",
    past_checkins: "历史签到",
    week_mon: "一", week_tue: "二", week_wed: "三", week_thu: "四",
    week_fri: "五", week_sat: "六", week_sun: "日",
    your_invite: "你的邀请链接",
    code_label: "代码：",
    copy_link: "复制链接",
    copy_code: "复制代码",
    referral_claimable: "可领取奖励",
    referral_pending: "等待中的推荐",
    referral_history: "推荐历史",
    filter_all: "全部",
    filter_unused: "未使用",
    filter_pending: "待领取",
    filter_collected: "已领取",
    filter_used: "已使用",
    filter_expired: "已过期",
    history_search_ph: "搜索积分历史 — 例如：签到、转盘、优惠券、+5…",
    th_datetime: "日期和时间",
    th_source: "奖励来源",
    th_points: "积分",
    th_balance: "余额",
    no_match: "没有匹配的交易",
    redeem_modal_title: "确认兑换",
    redeem_cancel: "取消",
    redeem_confirm: "确认",
    your_balance: "你的余额：",
    after_redemption: "兑换后：",
    invite_friends_title: "邀请好友",
    invite_earn: "各得 80 积分",
    invite_code_label: "你的专属推荐代码",
    invite_hint: "分享给同学 — 他们注册并验证后，你们各得 +80 积分。",
    invite_copy: "📋 复制代码和链接",
    invite_wa: "💬 通过 WhatsApp 分享",
    invite_copied: "邀请链接和代码已复制。",
    invite_close: "关闭",
    src_registration: "注册奖励",
    src_checkin: "每日签到",
    src_streak: "连续签到成就",
    src_referral: "好友推荐",
    src_lostfound: "失物归还",
    src_lending: "出借物品",
    src_borrowreturn: "按时归还借用",
    src_achievement: "特别成就",
    src_legacyspin: "旧版：幸运转盘",
    src_legacyscratch: "旧版：刮刮卡",
    src_other: "其他",
    reason_checkin: "每日签到",
    reason_streak: "天连续签到成就",
    reason_redeem: "兑换奖励",
    reason_refjoined: "好友加入：欢迎奖励",
    reason_invite: "邀请好友：获得推荐积分",
    reason_spin: "每日幸运转盘",
    reason_scratch: "每日刮刮卡",
    reason_feed: "已喂 {name}",
    reason_clean: "已帮 {name} 清洁",
    reason_play: "和 {name} 玩耍",
    ci_already: "今天已领取。",
    ci_notyet: "你今天还没有领取 +5 积分。",
    ci_next: "下次可领取时间：",
    ci_myt: "马来西亚时间",
    ci_streak: "当前连续天数",
    ci_milestone: "连续签到奖励：每连续 7 天可获得 +{pts} 积分。还差 {days} 天即可获得下一个奖励。",
    store_out: "已售完",
    store_redeem: "兑换",
    store_need: "还差",
    lf_title: "失物招领",
    lf_subtitle: "报告失物、发布拾获物品，让 AI 演示匹配器为两者配对。",
    lf_tab_overview: "总览",
    lf_tab_browse: "浏览物品",
    lf_tab_reportlost: "报告失物",
    lf_tab_reportfound: "报告拾获",
    lf_tab_matches: "AI 匹配",
    lf_tab_myreports: "我的报告",
    lf_tab_claims: "认领请求",
    lf_qa_lost: "🔎 报告失物",
    lf_qa_found: "📦 报告拾获物品",
    lf_qa_matches: "🤖 查看 AI 匹配",
    lf_recent_lost: "最近报告的失物",
    lf_recent_found: "最近报告的拾获物品",
    lf_matches_rec: "推荐的 AI 匹配",
    lf_heatmap: "校园失物热力图",
    lf_lost_report_total: "{n} 条失物报告",
    lf_heat_total_short: "{n} 条报告",
    lf_heatmap_note: "颜色深浅 = 该区域失物报告的频率（演示数据）。",
    lf_demo_logic: "演示逻辑",
    lf_demo_data: "演示数据",
    mr_active: "可用",
    mr_used: "已使用",
    mr_past: "已过期",
    mr_badge_active: "可用",
    mr_badge_used: "已使用",
    mr_badge_past: "已过期",
    mr_empty_active: "没有可用的优惠券。",
    mr_empty_used: "还没有已使用的优惠券。",
    mr_empty_past: "没有已过期的优惠券。",
    mr_code: "代码",
    mr_redeemed: "兑换日期",
    mr_expires: "有效期至",
    mr_used_on: "使用日期",
    mr_pickup: "领取地点",
    mr_mark_used: "标记已使用",
    mr_mark_collected: "标记已领取",
    store_empty_cat: "该分类暂无优惠券 — 试试其他分类。",
    stamp_title: "每日签到",
    stamp_sub: "每天签到 — 集满 7 个印章可获得奖励。",
    stamp_btn: "签到 +5 积分",
    stamp_done: "今日已签到",
    stamp_next_today: "明天再来盖下一个印章！",
    stamp_next_done: "下一个印章倒计时：",
    stamp_streak: "已连续 {n} 天",
    stamp_day: "第 {n} 天",
    stamp_today: "今天",
    stamp_checked: "今日印章已领取",
    stamp_next_midnight: "午夜后回来领取下一个印章。",
    stamp_bonus: "+20 积分",
    spin_modal_title: "转动幸运转盘！",
    spin_won: "你获得了",
    invitecard_title: "邀请好友",
    invitecard_desc: "你和你的朋友各得 80 积分。",
    invitecard_btn: "邀请好友",
    invitecard_history: "查看推荐历史 →",
    menu_profile: "个人资料",
    menu_reset_demo: "重置演示",
    reset_title: "重置演示？",
    reset_message: "这将重置此账户的所有内容：宠物与照顾进度、积分余额与历史、优惠券、每日签到、推荐、通知、活动、评价和资料字段 — 让你从头体验整个演示。",
    reset_cancel: "取消",
    reset_confirm: "重置全部",
    reset_done: "演示已重置 — 一切恢复初始！🐾",
    pet_hint: "选择一个伙伴，给它起个名字，然后领养！",
    pet_name_label: "宠物名字",
    pet_name_ph: "例如 Mochi、Milo",
    pet_name_rule: "只能使用英文字母、数字和空格。",
    adopt_btn: "领养宠物",
    pick_first: "请先在上 方选择一只宠物。",
    name_first: "请给宠物起个名字再继续。",
    all_set: "一切就绪 — {species} 可以领养了！",
    choose_first: "请先选择一只宠物。",
    name_blank: "请给宠物起个名字 — 名字不能为空。",
    name_invalid: "宠物名字只能使用英文字母、数字和空格。",
    pet_waiting: "你的{species}正在等你…",
    pet_preview_ph: "在上方选择一只动物即可在此预览。",
    acct_settings_title: "账户设置",
    acct_settings_desc: "更新你的显示名称、学院和偏好的校园区域，或管理你的登录会话。",
    acct_edit: "编辑资料",
    acct_logout: "退出登录",
    acct_privacy_title: "生效中的隐私规则",
    acct_privacy_public: "✅ 公开资料显示：显示名称、校园区域、徽章、信誉摘要。",
    acct_privacy_private: "🔒 始终保密：电子邮件、电话号码、私人地址、宿舍房号、所有权验证证据。",
    acct_privacy_note: "仅前端演示：隐私在界面层执行（公开视图只显示部分字段）。接入后端后，也必须在 API 层执行。",
    acct_rewards_title: "奖励",
    acct_rewards_desc: "你的积分余额与奖励及历史记录使用同一账本。",
    acct_rewards_btn: "打开奖励与历史 →",
    pf_title: "个人资料",
    pf_sub_signedin: "你的校园账户、活动、信誉与通知。",
    pf_sub_signedout: "使用你的大学电子邮件登录以访问校园个人资料。",
    pf_tab_overview: "概览",
    pf_tab_activity: "我的活动",
    pf_tab_reviews: "信誉与评价",
    pf_tab_notifications: "通知",
    pf_tab_account: "账户",
    pf_tab_pet: "我的宠物",
    ov_verified: "已认证 ✓",
    ov_unverified: "未认证",
    ov_campus_notset: "未设置校园区域",
    ov_uum_student: "UUM 学生",
    ov_edit_profile: "编辑资料",
    ov_next_voucher: "下一张优惠券：{name}（{cost} 积分）",
    ov_tile_points: "奖励积分",
    ov_tile_points_hint: "查看奖励与历史 →",
    ov_tile_activity: "我的活动",
    ov_tile_activity_hint: "进行中的项目与截止日期 →",
    ov_tile_activity_empty: "暂无活动 — 探索校园服务 →",
    ov_tile_reviews: "信誉与评价",
    ov_tile_reviews_hint: "{n} 条评价 →",
    ov_tile_reviews_empty: "暂无评价 →",
  },
};

const LANG_KEY = "sape_punya_lang";
// Language switcher offers English & Bahasa Melayu only (Mandarin removed).
// A saved "zh" preference falls back to English.
const LANGS = [
  { code: "en", label: "EN", name: "English" },
  { code: "bm", label: "BM", name: "Bahasa Melayu" },
];

function getLang() {
  let v = null;
  try { v = localStorage.getItem(LANG_KEY); } catch (e) {}
  // Chinese was retired (EN/BM only): saved zh falls back to English
  if (v === "zh") return "en";
  return I18N[v] && LANGS.some((l) => l.code === v) ? v : "en";
}

function t(key) {
  return I18N[getLang()][key] ?? I18N.en[key] ?? key;
}

function setLang(lang) {
  if (!LANGS.some((l) => l.code === lang) || !I18N[lang]) return;
  localStorage.setItem(LANG_KEY, lang);
  applyLanguage();
  // re-render dynamic content so generated strings (history suffixes, buttons,
  // notes) switch immediately too; renderAll is defined later on this page.
  if (typeof renderAll === "function") renderAll();
}

function applyLanguage() {
  const lang = getLang();
  document.documentElement.lang = { en: "en", bm: "ms", zh: "zh" }[lang] || "en";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
  document.querySelectorAll("[data-lang-btn]").forEach((b) => {
    b.classList.toggle("is-active", b.dataset.langBtn === lang);
    b.setAttribute("aria-pressed", String(b.dataset.langBtn === lang));
  });
  document.dispatchEvent(new CustomEvent("lang:changed"));
}

/* ---------- Points ledger (localStorage, shared across pages) ---------- */

const Store = {
  // v3: the ledger is namespaced per account (lower-cased email, "guest" when
  // signed out) inside one wrapper blob; voucher stock stays shared. The old
  // "milo_rewards_v2" key is no longer read — its demo data is retired.
  KEY: "milo_rewards_v3",

  // Roster emails that keep the seeded demo ledger (Account.SAMPLES in
  // js/profile.js). Newly registered accounts start EMPTY.
  ROSTER_EMAILS: ["aisyah@student.uum.edu.my", "weijian@student.uum.edu.my"],

  // Points rules (Module 3)
  RULES: {
    WELCOME: 20,
    CHECKIN: 5,
    STREAK_MILESTONE: 20,
    RETURN_FOUND: 20,
    LEND_ITEM: 10,
    RETURN_BORROWED: 5,
    REFERRAL: 15,
  },

  // Legacy seed migration: the old demo seeded a +30 "Welcome bonus";
  // new accounts get +20. Migrate the seeded entry exactly once.
  seed() {
    const now = new Date().toISOString();
    return {
      transactions: [
        {
          id: "tx-welcome",
          type: "earn",
          points: this.RULES.WELCOME,
          reason: "New account registration (welcome bonus)",
          source: "registration",
          date: now,
        },
        {
          id: "tx-return",
          type: "earn",
          points: this.RULES.RETURN_FOUND,
          reason: "Returned a found item (Student Card)",
          source: "lostfound",
          date: now,
        },
      ],
      redeemed: [],
      checkins: [],
      milestonesClaimed: [],
      referrals: [
        { id: "ref-demo-1", name: "Nur Aisyah", status: "claimable", date: now },
        { id: "ref-demo-2", name: "Lim Wei Jian", status: "pending", date: now },
      ],
    };
  },

  /* The signed-in identity for the per-account ledger. "guest" when signed
   * out — the same convention pets.js (petAccountId) uses. */
  ownerKey() {
    return accountKey();
  },

  // A brand-new account: zero points, no history, no check-ins, no referrals.
  empty() {
    return {
      transactions: [],
      redeemed: [],
      checkins: [],
      milestonesClaimed: [],
      referrals: [],
    };
  },

  load() {
    let wrap = {};
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) wrap = JSON.parse(raw) || {};
    } catch (e) { wrap = {}; }
    if (typeof wrap !== "object" || Array.isArray(wrap)) wrap = {};
    if (typeof wrap.stock !== "object" || !wrap.stock) wrap.stock = {}; // shared voucher stock
    if (!wrap.accounts || typeof wrap.accounts !== "object") wrap.accounts = {};
    const owner = this.ownerKey();
    let data = wrap.accounts[owner];
    if (data && Array.isArray(data.transactions)) {
      // backfill fields added in later versions of the demo.
      // DEMO ONLY: sample referrals are added so the Invite Friends flow
      // is testable on profiles created before this feature existed.
      data.redeemed ||= [];
      data.checkins ||= [];
      data.milestonesClaimed ||= [];
      if (!Array.isArray(data.referrals)) data.referrals = [];
      if (this.ROSTER_EMAILS.includes(owner) && !data.referrals.length) {
        // DEMO ONLY: sample referrals so the Invite Friends flow is testable
        // on the seeded roster accounts.
        data.referrals = [
          { id: "ref-demo-1", name: "Nur Aisyah (demo)", status: "claimable", date: new Date().toISOString() },
          { id: "ref-demo-2", name: "Lim Wei Jian (demo)", status: "pending", date: new Date().toISOString() },
        ];
      }
      this._migrate(data);
      this._wrap = wrap;
      return data;
    }
    // no ledger for this identity yet: roster accounts get the demo seed,
    // everyone else (registered accounts, guest) starts EMPTY
    data = this.ROSTER_EMAILS.includes(owner) ? this.seed() : this.empty();
    delete data.voucherStock; // stock lives on the shared wrapper, not per account
    this._migrate(data);
    wrap.accounts[owner] = data;
    this._wrap = wrap;
    this.save(data);
    return data;
  },

  save(data) {
    // persist the whole wrapper so other accounts' ledgers survive a write
    let wrap = this._wrap;
    if (!wrap) {
      try {
        wrap = JSON.parse(localStorage.getItem(this.KEY) || "{}") || {};
      } catch (e) { wrap = {}; }
      if (typeof wrap !== "object" || Array.isArray(wrap)) wrap = {};
      if (typeof wrap.stock !== "object" || !wrap.stock) wrap.stock = {};
      if (!wrap.accounts || typeof wrap.accounts !== "object") wrap.accounts = {};
    }
    const owner = this.ownerKey();
    wrap.accounts[owner] = data || this.empty();
    this._wrap = wrap;
    localStorage.setItem(this.KEY, JSON.stringify(wrap));
    document.dispatchEvent(new CustomEvent("rewards:changed"));
  },

  // One-time migrations over existing records.
  _migrate(data) {
    // (a) seeded +30 welcome bonus → +20
    if (!data.migratedWelcome) {
      let changed = false;
      data.transactions.forEach((t) => {
        if (t.id === "tx-welcome" && t.points === 30) {
          t.points = 20;
          t.reason = "New account registration (welcome bonus)";
          t.source = "registration";
          changed = true;
        }
      });
      if (changed) data.migratedWelcome = true;
    }
    // (b) legacy redeemed entries {voucherId, date} → full reward records.
    // The very first demo stored only the voucher id; backfill the rest from
    // the catalog so My Rewards shows a usable code and expiry.
    if (!data.migratedLegacyRewards) {
      let changed = false;
      data.redeemed = data.redeemed || [];
      data.redeemed.forEach((r) => {
        if (!r.name && r.voucherId) {
          const v = VOUCHERS.find((x) => x.id === r.voucherId) || {};
          r.rewardId = r.voucherId;
          r.name = v.name || "Legacy reward";
          r.cost = v.cost || 0;
          r.code = "MILO-LEGACY-" + Math.random().toString(36).slice(2, 8).toUpperCase();
          r.expiry = v.expiry || voucherExpiryIso(v);
          r.pickup = v.pickup || null;
          r.status = "used"; // legacy demo redemption predates code tracking
          changed = true;
        }
      });
      if (changed) data.migratedLegacyRewards = true;
    }
    // (c) backfill source + balanceAfter for legacy entries
    const legacySource = {
      "Welcome bonus": "registration",
      "New account registration": "registration",
      "Returned a found item": "lostfound",
      "Redeemed voucher": "redeem",
      "Daily Lucky Spin": "legacy-spin",
      "Daily Scratch Card": "legacy-scratch",
    };
    // (d) legacy entries saved with plain-English reasons: map known texts to
    // structured reasonMsg so the history follows the UI language.
    const legacyReasons = [
      { match: /^New account registration/, key: "src_registration" },
      { match: /^Daily check-in$/, key: "reason_checkin" },
      { match: /day check-in streak milestone$/, key: "reason_streak_n", numFromStart: true },
      { match: /^Successful referral: /, key: "reason_refsuccess", param: "name" },
      { match: /^Redeemed reward: /, key: "reason_redeem_item", param: "name" },
      { match: /^Daily Spin Wheel: /, key: "reason_spin_pts", numFromEnd: true },
      { match: /^Daily Scratch Card: /, key: "reason_scratch_pts", numFromEnd: true },
      { match: /^Referral joined: welcome bonus /, key: "reason_refjoined_code", param: "code", parens: true },
      { match: /^Invite Friends: earned/, key: "reason_invite_pts", parens: true },
    ];
    data.transactions.forEach((tx) => {
      if (!tx.source) {
        tx.source = "other";
        for (const [prefix, src] of Object.entries(legacySource)) {
          if ((tx.reason || "").startsWith(prefix)) { tx.source = src; break; }
        }
      }
      if (!tx.reasonMsg && tx.reason) {
        for (const rule of legacyReasons) {
          const m = tx.reason.match(rule.match);
          if (!m) continue;
          const params = {};
          if (rule.param) {
            params[rule.param] = rule.parens
              ? (tx.reason.match(/\(([^)]+)\)/)?.[1] || "").replace(/^:\s*/, "")
              : tx.reason.slice(m[0].length).trim();
            if (rule.key === "reason_refjoined_code") params.code = params[rule.param];
          }
          if (rule.numFromEnd) {
            const num = tx.reason.match(/(\d+)/g);
            params.pts = num ? num[num.length - 1] : 0;
          }
          if (rule.numFromStart) {
            params.n = parseInt(m[0], 10) || 7;
          }
          tx.reasonMsg = { key: rule.key, params };
          break;
        }
      }
    });
    // recompute running balance oldest → newest
    let bal = 0;
    for (let i = data.transactions.length - 1; i >= 0; i--) {
      bal += data.transactions[i].points;
      data.transactions[i].balanceAfter = bal;
    }
  },

  balance(data) {
    const txs = data.transactions;
    return txs.length ? txs[0].balanceAfter : 0;
  },

  totalEarned(data) {
    return data.transactions.reduce((s, t) => s + (t.points > 0 ? t.points : 0), 0);
  },

  totalRedeemed(data) {
    return data.transactions.reduce((s, t) => s + (t.points < 0 ? -t.points : 0), 0);
  },

  earnedBySource(data) {
    const map = {};
    data.transactions.forEach((t) => {
      if (t.points > 0) map[t.source] = (map[t.source] || 0) + t.points;
    });
    return map;
  },

  // Core ledger write. points is signed; type derived from sign.
  // reasonMsg is optional structured i18n: { key, params } — when present the
  // history renders t(key) with params substituted, so old entries follow the
  // UI language instead of freezing the text at creation time.
  addTransaction(points, reason, source, reasonMsg) {
    const data = this.load();
    const tx = {
      id: "tx-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      type: points >= 0 ? "earn" : "spend",
      points,
      reason,
      reasonMsg: reasonMsg || null,
      source,
      date: new Date().toISOString(),
    };
    data.transactions.unshift(tx);
    tx.balanceAfter = this.balance(data) + points;
    // balanceAfter of newer entries must be rebuilt
    let bal = 0;
    for (let i = data.transactions.length - 1; i >= 0; i--) {
      bal += data.transactions[i].points;
      data.transactions[i].balanceAfter = bal;
    }
    this.save(data);
    return { data, tx };
  },

  // Award API for confirmed events from other modules (Lost & Found,
  // Borrowing, Accounts). Safe to call repeatedly: idempotent per eventRef.
  awardIfNew(eventRef, points, reason, source) {
    const data = this.load();
    if (data.transactions.some((t) => t.reasonRef === eventRef)) return false;
    const { tx } = this.addTransaction(points, reason, source);
    tx.reasonRef = eventRef;
    this.save(data);
    return true;
  },

  /* Credit points to a SPECIFIC account's per-account ledger (e.g. the finder
   * of a returned item), regardless of which account is currently signed in.
   * - Idempotent per eventRef ("lf-return:<handoverId>") — no double crediting.
   * - Works on the storage wrapper directly so the signed-in account's live
   *   ledger/UI state is never disturbed.
   * - Saves the wrapper and dispatches "rewards:changed" so the header points
   *   pill refreshes if the recipient is the signed-in user. */
  awardToAccount(email, eventRef, points, reason, source, reasonMsg) {
    const ownerKey = String(email || "").toLowerCase();
    if (!ownerKey || ownerKey === "guest") return false;
    let wrap = this._wrap;
    if (!wrap) {
      try {
        wrap = JSON.parse(localStorage.getItem(this.KEY) || "{}") || {};
      } catch (e) { wrap = {}; }
      if (typeof wrap !== "object" || Array.isArray(wrap)) wrap = {};
      if (typeof wrap.stock !== "object" || !wrap.stock) wrap.stock = {};
      if (!wrap.accounts || typeof wrap.accounts !== "object") wrap.accounts = {};
    }
    const data = wrap.accounts[ownerKey];
    if (!data || !Array.isArray(data.transactions)) return false; // unknown account — no points
    if (data.transactions.some((t) => t.reasonRef === eventRef)) return false; // already rewarded
    const tx = {
      id: "tx-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      type: points >= 0 ? "earn" : "spend",
      points,
      reason,
      reasonMsg: reasonMsg || null,
      source,
      date: new Date().toISOString(),
    };
    data.transactions.unshift(tx);
    // rebuild running balances oldest → newest
    let bal = 0;
    for (let i = data.transactions.length - 1; i >= 0; i--) {
      bal += data.transactions[i].points;
      data.transactions[i].balanceAfter = bal;
    }
    this._wrap = wrap;
    localStorage.setItem(this.KEY, JSON.stringify(wrap));
    document.dispatchEvent(new CustomEvent("rewards:changed"));
    return true;
  },

  /* Abuse limit for LF return rewards: max rewarded returns per finder per
   * KL day ( malaysiaToday() ). */
  countRewardedReturnsForDay(email, day) {
    const ownerKey = String(email || "").toLowerCase();
    let wrap = this._wrap;
    if (!wrap) {
      try { wrap = JSON.parse(localStorage.getItem(this.KEY) || "{}") || {}; }
      catch (e) { wrap = {}; }
    }
    const data = wrap && wrap.accounts && wrap.accounts[ownerKey];
    if (!data || !Array.isArray(data.transactions)) return 0;
    return data.transactions.filter((t) =>
      t.reasonRef && String(t.reasonRef).startsWith("lf-return:") &&
      klDayOf(t.date) === day).length;
  },
};

/* Signed-in account on ANY page. profile.js (which defines the global
 * Account) is not loaded on every page — on those, mirror it from the same
 * session localStorage keys via readSessionAccount() so per-account data
 * (points ledger, daily games, referral codes) uses the same identity
 * everywhere instead of falling back to "guest". */
function currentAccount() {
  if (typeof Account !== "undefined" && Account.current()) return Account.current();
  return readSessionAccount() || null;
}

/* Lower-cased account email for use as a per-account storage key; "guest"
 * when signed out. */
function accountKey() {
  const me = currentAccount();
  return me ? String(me.email).toLowerCase() : "guest";
}

/* ---------- Malaysia calendar day helpers ---------- */

function malaysiaToday() {
  // Asia/Kuala_Lumpur is fixed UTC+8 (no DST), so an 8-hour offset is exact.
  const now = new Date();
  return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function klDayOf(isoDate) {
  return new Date(new Date(isoDate).getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function daysBetween(a, b) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400e3);
}

function msUntilNextKlMidnight() {
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 8 * 3600e3);
  tomorrow.setUTCHours(0, 0, 0, 0);
  tomorrow.setTime(tomorrow.getTime() - 8 * 3600e3);
  return tomorrow.getTime() - now.getTime();
}

function fmtCountdown(ms) {
  if (ms <= 0) return "0m";
  const h = Math.floor(ms / 3600e3);
  const m = Math.floor((ms % 3600e3) / 60e3);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/* ---------- Switch Demo User (account menu) ----------
 * Reuses the canonical demo roster (js/demo-users.js — aliased as BORROW_USERS
 * in js/borrow-data.js; no second list). Switching = signing the mapped demo
 * account in via the SAME session mechanism as Account.login(), so every
 * per-account store (points, notifications, activity, pets, referral codes,
 * daily-game lockouts, borrow wishlists) re-derives from the new email.
 *
 * - Roster users with a real email: that account is signed in (created+verified
 *   on the fly if it doesn't exist yet — demo-only, no password stored).
 * - "current" (usr-demo-self): keeps the existing signed-in account untouched.
 * - Roster users without an email: a linked demo account is created on the fly
 *   (stable address <displayId>@student.uum.edu.my, borrowUserId tag) so the
 *   borrow module's Demo User Switcher recognises the same persona later. */
function demoSwitchableUsers() {
  const roster = (typeof SAPE_DEMO_USERS !== "undefined" && SAPE_DEMO_USERS) || [];
  return roster.filter((u) => u.email !== "current");
}

function demoSwitchToUser(userId) {
  const u = demoSwitchableUsers().find((x) => x.id === userId);
  if (!u) return { ok: false, error: t("menu_switch_unknown") };
  let email = u.email;
  if (!email) {
    // persona without a demo account: derive a stable address from the user id
    email = u.displayId.toLowerCase().replace(/[^a-z0-9]+/g, "") + "@student.uum.edu.my";
  }
  // DEMO: make sure the account exists + is verified (simulated auth — the
  // real flow requires opening a verification email; the switcher skips that
  // so personas are instantly usable).
  if (typeof Account !== "undefined") {
    if (!Account.find(email)) {
      Account.load();
      const list = Account.load();
      list.push({ email, name: u.name, verified: true, faculty: "", location: "", badges: [], borrowUserId: u.id });
      Account.save(list);
    } else {
      // existing account: tag it with the borrow persona id if unmapped
      const list = Account.load();
      const acc = list.find((a) => a.email.toLowerCase() === email.toLowerCase());
      if (acc && !acc.borrowUserId) { acc.borrowUserId = u.id; Account.save(list); }
    }
    Account.verify(email);
    localStorage.setItem(Account.SESSION, JSON.stringify({ email }));
  } else {
    // no profile.js on this page: write the session keys directly
    const list = JSON.parse(localStorage.getItem("sape_punya_accounts") || "[]");
    if (!list.some((a) => a.email.toLowerCase() === email.toLowerCase())) {
      list.push({ email, name: u.name, verified: true, faculty: "", location: "", badges: [], borrowUserId: u.id });
    }
    localStorage.setItem("sape_punya_accounts", JSON.stringify(list));
    localStorage.setItem("sape_punya_session", JSON.stringify({ email }));
  }
  // Reset in-memory caches so every module re-derives from the new identity
  if (typeof Store !== "undefined") Store._wrap = null;
  if (typeof BorrowStore !== "undefined") BorrowStore._acctUser = null;
  document.dispatchEvent(new CustomEvent("session:changed"));
  return { ok: true, user: u, email };
}

/* ---------- Header injection (shared across all pages) ---------- */

// Minimal session reader for pages that don't load profile.js: mirrors
// Account.current() using the same localStorage keys.
function readSessionAccount() {
  try {
    const raw = localStorage.getItem("sape_punya_session");
    if (!raw) return null;
    const { email } = JSON.parse(raw);
    const list = JSON.parse(localStorage.getItem("sape_punya_accounts") || "[]");
    return list.find((a) => a.email.toLowerCase() === email.toLowerCase()) || null;
  } catch (e) { return null; }
}

function buildHeader() {
  const host = document.getElementById("site-header");
  if (!host) return;

  const current = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  const nav = NAV_LINKS.map(
    (l) =>
      `<a href="${l.file}" class="${l.file === current ? "is-active" : ""}" data-i18n="${l.key}">${t(l.key)}</a>`
  ).join("");

  const langButtons = LANGS.map((l) =>
    `<button class="lang-btn ${getLang() === l.code ? "is-active" : ""}" data-lang-btn="${l.code}"
       aria-pressed="${getLang() === l.code}" title="${l.name}">${l.label}</button>`).join("");

  // header avatar shows the signed-in user's initials (falls back to "SP").
  // profile.js (which defines Account/ProfileStore) is not loaded on every
  // page, so read the same localStorage stores directly as a fallback.
  const headerMe = currentAccount();
  const headerInitials = headerMe
    ? String(headerMe.name || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()
    : "SP";

  // custom avatar: emoji + colour chosen in Edit Profile (per account).
  // ProfileStore only exists on pages that load profile.js — guard for that.
  let avatarEmoji = "";
  let avatarColor = "";
  if (headerMe && typeof ProfileStore !== "undefined") {
    const prof = ProfileStore.getProfile(headerMe.email);
    avatarEmoji = typeof prof.avatarEmoji === "string" ? prof.avatarEmoji : "";
    avatarColor = typeof prof.avatarColor === "string" ? prof.avatarColor : "";
  }
  const avatarInner = avatarEmoji || headerInitials;
  const avatarStyle = avatarColor ? ` style="background:${avatarColor}"` : "";

  host.innerHTML = `
    <header class="site-header">
      <div class="site-header__inner">
        <a class="brand" href="index.html" aria-label="SapePunya home">
          <img class="brand__mark" src="images/logo-mark.png" alt="" draggable="false">
          <span class="brand__wordmark"><span class="brand__word-sape">Sape</span><span class="brand__word-punya">Punya</span></span>
        </a>
        <button class="nav-toggle" aria-label="Toggle navigation" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>
        <nav class="main-nav">${nav}</nav>
        <div class="header-right">
        <div class="lang-switch" role="group" aria-label="Language / Bahasa / 语言">
          ${langButtons}
        </div>
        <button class="theme-toggle" aria-label="Toggle light and dark mode" title="Light / Dark mode">
          <span class="theme-toggle__icon">${getTheme() === "dark" ? "🌙" : "☀️"}</span>
        </button>
          <a class="points-pill" href="rewards.html" title="View your reward points">
            <span class="points-pill__coin">★</span>
            <span class="points-pill__value" data-points-value>0</span>
            <span data-i18n="pts">${t("pts")}</span>
          </a>
          <a class="notif-bell" href="profile.html#notifications" aria-label="Notifications" title="Notifications">
            <span class="notif-bell__icon">🔔</span>
            <span class="notif-bell__badge" data-notif-badge hidden></span>
          </a>
          <div class="account-menu">
            <button class="profile-avatar account-menu__trigger" aria-label="Account menu" title="Account menu"
              aria-haspopup="true" aria-expanded="false"${avatarStyle}>
              <span class="profile-avatar__inner">${avatarInner}</span>
            </button>
            <div class="account-menu__dropdown" hidden>
              <a class="account-menu__item" href="profile.html" data-i18n="menu_profile">${t("menu_profile")}</a>
              <button class="account-menu__item account-menu__item--danger" id="reset-demo-btn" data-i18n="menu_reset_demo">${t("menu_reset_demo")}</button>
              <div class="account-menu__divider"></div>
              <p class="account-menu__section" data-i18n="menu_switch_title">${t("menu_switch_title")}</p>
              <div class="account-menu__users" id="demo-user-list">
                ${demoSwitchableUsers().map((u) => `
                  <button type="button" class="account-menu__user${headerMe && u.email && headerMe.email.toLowerCase() === u.email.toLowerCase() ? " is-current" : ""}"
                    data-demo-user="${u.id}" title="${t("menu_switch_hint")}">
                    <span class="account-menu__user-avatar">${String(u.name || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
                    <span class="account-menu__user-meta">
                      <span class="account-menu__user-name">${u.name}</span>
                      <span class="account-menu__user-id">${u.displayId} · ★ ${u.rating}</span>
                    </span>
                    ${headerMe && u.email && headerMe.email.toLowerCase() === u.email.toLowerCase() ? `<span class="account-menu__user-check">✓</span>` : ""}
                  </button>`).join("")}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  `;

  const toggle = host.querySelector(".nav-toggle");
  const navEl = host.querySelector(".main-nav");
  toggle.addEventListener("click", () => {
    const open = navEl.classList.toggle("is-open");
    toggle.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });

  host.querySelector(".theme-toggle").addEventListener("click", () => {
    setTheme(getTheme() === "dark" ? "light" : "dark");
  });

  host.querySelectorAll("[data-lang-btn]").forEach((b) => {
    b.addEventListener("click", () => setLang(b.dataset.langBtn));
  });

  // Account menu (profile avatar dropdown): toggle + close on outside click / Escape
  const menuBtn = host.querySelector(".account-menu__trigger");
  const menuDrop = host.querySelector(".account-menu__dropdown");
  if (menuBtn && menuDrop) {
    const closeMenu = () => {
      menuDrop.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
    };
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = menuDrop.hidden;
      menuDrop.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", (e) => {
      if (!menuDrop.hidden && !host.querySelector(".account-menu").contains(e.target)) closeMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });
    menuDrop.querySelector("#reset-demo-btn")?.addEventListener("click", () => {
      closeMenu();
      openResetDemoModal();
    });

    // Switch Demo User: swap the signed-in account, then rebuild the header
    // (avatar, points pill, notification badge) and let page modules re-render
    // via the "session:changed" event.
    menuDrop.querySelectorAll("[data-demo-user]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = demoSwitchToUser(btn.dataset.demoUser);
        closeMenu();
        if (!res.ok) { showToast(res.error || t("menu_switch_unknown")); return; }
        showToast(`${t("menu_switch_done")}${res.user.name}`);
        buildHeader(); // refresh avatar, points pill, badge, menu state
        document.dispatchEvent(new CustomEvent("profile:changed"));
        if (typeof BorrowModule !== "undefined" && typeof BorrowModule.onUserSwitched === "function") {
          BorrowModule.onUserSwitched();
        } else if (typeof renderAll === "function") {
          renderAll();
        }
      });
    });
  }

  applyLanguage();

  renderPoints();
  renderNotifBadge();
  document.addEventListener("rewards:changed", renderPoints);
  document.addEventListener("profile:changed", renderNotifBadge);
  // Demo User Switch: rebuild points pill + notification badge immediately
  document.addEventListener("session:changed", () => { renderPoints(); renderNotifBadge(); });
}

// Unread notification count in the header. profile.js provides the exact
// count via window.sapeUnreadCount when loaded; other pages read the same
// localStorage store ("sape_punya_notifications") directly. Keys are
// lower-cased emails (ProfileStore.nKey), so the badge shows ONLY the current
// user's unread count — never another account's.
function readUnreadCount() {
  if (typeof window.sapeUnreadCount === "function") return window.sapeUnreadCount();
  const me = readSessionAccount();
  if (!me) return 0;
  try {
    const raw = localStorage.getItem("sape_punya_notifications");
    const all = raw ? JSON.parse(raw) : {};
    const entry = all[String(me.email).toLowerCase()];
    // store format: { _v: 2, list: [...] } (current) or a plain array (legacy)
    const list = Array.isArray(entry) ? entry : (entry && Array.isArray(entry.list) ? entry.list : []);
    return list.filter((n) => !n.read).length;
  } catch (e) { return 0; }
}

function renderNotifBadge() {
  const badge = document.querySelector("[data-notif-badge]");
  if (!badge) return;
  const count = readUnreadCount();
  badge.hidden = count <= 0;
  badge.textContent = count > 99 ? "99+" : String(count);
}

function renderPoints() {
  const pill = document.querySelector(".points-pill");
  if (!pill) return;
  const valueEl = pill.querySelector("[data-points-value]");
  const balance = Store.balance(Store.load());
  if (valueEl.textContent !== String(balance)) {
    valueEl.textContent = balance;
    pill.classList.remove("points-pill--bump");
    void pill.offsetWidth;
    pill.classList.add("points-pill--bump");
  }
}

/* ---------- Reset Demo (account menu) ----------
 * Full demo reset for the signed-in account: removes the pet and care
 * progress AND all demo data (points ledger, vouchers, check-in history,
 * referrals, notifications, activity, reviews, profile fields, daily games)
 * so every feature can be tried from scratch. Other accounts are untouched. */
function openResetDemoModal() {
  let modal = document.getElementById("reset-demo-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.id = "reset-demo-modal";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="reset-demo-title">
        <h3 id="reset-demo-title">${t("reset_title")}</h3>
        <div class="modal__body"><p>${t("reset_message")}</p></div>
        <div class="modal__actions">
          <button class="btn-secondary" id="reset-demo-cancel">${t("reset_cancel")}</button>
          <button class="btn-danger" id="reset-demo-confirm">${t("reset_confirm")}</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector("#reset-demo-cancel").addEventListener("click", () => { modal.hidden = true; });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  } else {
    // re-render text so the dialog follows the active language
    modal.querySelector("#reset-demo-title").textContent = t("reset_title");
    modal.querySelector(".modal__body p").textContent = t("reset_message");
    modal.querySelector("#reset-demo-cancel").textContent = t("reset_cancel");
    modal.querySelector("#reset-demo-confirm").textContent = t("reset_confirm");
  }
  modal.hidden = false;
  modal.querySelector("#reset-demo-confirm").onclick = () => {
    modal.hidden = true;
    const me = currentAccount();
    if (!me) { showToast("Sign in first."); return; }
    const email = me.email;
    const emailKey = email.toLowerCase(); // notification store keys are lower-cased

    // 1. Pet + care progress
    if (typeof PetStore !== "undefined" && PetStore.reset) PetStore.reset(petAccountId(me));

    // 2. Points ledger: vouchers, check-ins, streaks, referrals, history
    localStorage.removeItem(Store.KEY);

    // 3. Per-account profile demo stores. The notification store is keyed by
    // lower-cased email (ProfileStore.nKey) — delete BOTH the lower-cased key
    // and any legacy mixed-case key for this account, and only this account.
    ["sape_punya_notifications", "sape_punya_activity", "sape_punya_reviews",
     "sape_punya_profile"].forEach((key) => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return;
        const all = JSON.parse(raw);
        const isNotifs = key === "sape_punya_notifications";
        if (isNotifs) {
          delete all[emailKey];
          Object.keys(all).forEach((k) => { if (k.toLowerCase() === emailKey) delete all[k]; });
        } else {
          delete all[email];
          delete all[emailKey];
        }
        localStorage.setItem(key, JSON.stringify(all));
      } catch (e) { /* ignore malformed */ }
    });

    // 4. Daily games (spin/scratch limits) keyed per account
    try {
      const raw = localStorage.getItem(DAILY_GAMES_KEY);
      if (raw) {
        const all = JSON.parse(raw);
        if (all[emailKey]) { delete all[emailKey]; localStorage.setItem(DAILY_GAMES_KEY, JSON.stringify(all)); }
        if (all[email]) { delete all[email]; localStorage.setItem(DAILY_GAMES_KEY, JSON.stringify(all)); }
      }
    } catch (e) { /* ignore */ }

    // 5. Referrals store: drop this account's referral records
    try {
      if (typeof saveReferrals === "function" && typeof referralsAll === "function") {
        const d = referralsAll();
        delete d.claimedBy[email];
        saveReferrals(d);
      }
    } catch (e) { /* ignore */ }

    showToast(t("reset_done"));
    document.dispatchEvent(new CustomEvent("pet:reset"));
    document.dispatchEvent(new CustomEvent("rewards:changed"));
    document.dispatchEvent(new CustomEvent("profile:changed"));
    if (typeof renderAll === "function") renderAll();
  };
}

/* ---------- Toast + modal helpers ---------- */

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

/* ---------- Light / Dark theme ----------
 * Visual theme name is "milo.exe" (shown under Appearance on the Profile page);
 * the site brand is "sape punya". Preference persists across pages and refreshes.
 */

const THEME_KEY = "sape_punya_theme";

function getTheme() {
  return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
}

function setTheme(mode) {
  localStorage.setItem(THEME_KEY, mode);
  document.documentElement.setAttribute("data-theme", mode);
  document.querySelectorAll(".theme-toggle__icon").forEach((el) => {
    el.textContent = mode === "dark" ? "🌙" : "☀️";
  });
  // Profile page options (if present) stay in sync with the header toggle
  document.querySelectorAll("[data-theme-option]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.themeOption === mode);
  });
}

function initTheme() {
  setTheme(getTheme());
  document.querySelectorAll("[data-theme-option]").forEach((btn) => {
    btn.addEventListener("click", () => setTheme(btn.dataset.themeOption));
  });
}

/* ---------- Demo profile (no account system yet — Module 4) ---------- */

function getProfile() {
  // per-account display name, falling back to the account's registered name;
  // the old single "sape_punya_display_name" key leaked one name to all users.
  const acc = currentAccount();
  const key = "sape_punya_display_name_" + (acc ? acc.email.toLowerCase() : "guest");
  let name = localStorage.getItem(key);
  if (!name) {
    name = (acc && acc.name) || "Demo Student";
    localStorage.setItem(key, name);
  }
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return { name, initials, demo: true };
}

/* ---------- Voucher catalog ---------- */

const VOUCHERS = [
  {
    id: "caf-10", name: "Cafeteria Discount Voucher", cost: 20, cat: "fnb",
    desc: "Save on your next meal at any campus cafeteria stall.",
    valid: "Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 50,
    pickup: null,
    terms: "One redemption per student per day. Present the voucher code at the stall counter.",
    image: "images/voucher-cafeteria.png?v=2",
  },
  {
    id: "drink", name: "Free Drink (Campus Cafe)", cost: 30, cat: "fnb",
    desc: "Redeem any regular drink at the Campus Cafe counter.",
    valid: "Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 30,
    pickup: null,
    terms: "Regular-sized drinks only. Not valid with other promotions.",
    image: "images/voucher-drink.png?v=2",
    // glasses are in the upper-middle of the photo — bias crop upward
    imgStyle: "object-position: 50% 22%;",
  },
  {
    id: "print", name: "Printing Credits ×10", cost: 15, cat: "printing",
    desc: "10 black-and-white pages at the library printing kiosk.",
    valid: "Valid for 30 days after redemption", expiryDays: 30, stock: 100,
    pickup: null,
    terms: "Credits expire 30 days after redemption. Non-refundable.",
    image: "images/voucher-printing.png?v=4",
  },
  {
    id: "stationery", name: "Stationery Discount 15%", cost: 10, cat: "stationery",
    desc: "15% off stationery at the campus bookstore.",
    valid: "Valid until 31 Jan 2027", expiry: "2027-01-31", stock: 80,
    pickup: null,
    terms: "Discount applies to stationery items only. Excludes textbooks.",
    image: "images/voucher-stationery.png?v=2",
  },
  {
    id: "uum-totebag", name: "UUM Totebag Collection", cost: 120, cat: "merch",
    desc: "Limited-edition UUM totebag — three designs (UUM 1984 blue/red or the Take-It-Easy motif). Collect at the merch counter.",
    valid: "Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 30,
    pickup: "Student Centre, Counter B",
    terms: "Design subject to availability. Collect in person with your student ID.",
    image: "images/voucher-totebag.png",
  },
  {
    id: "uum-tshirt", name: "UUM UniUtama T-Shirt", cost: 150, cat: "merch",
    desc: "Official UUM UniUtama Northern collared t-shirt (cream/blue/gold). Collect at the merch counter.",
    valid: "Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 30,
    pickup: "Student Centre, Counter B",
    terms: "Sizes S–XL, subject to availability. Collect in person with your student ID.",
    image: "images/voucher-uumshirt.png",
  },
  {
    id: "merch", name: "Campus Merchandise Tote Bag", cost: 50, cat: "merch",
    desc: "Limited-edition milo.exe tote bag at the student centre.",
    valid: "Limited stock · Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 20,
    pickup: "Student Centre, Counter B",
    terms: "Collect in person at the pickup location with your student ID.",
    image: "images/voucher-merch.png?v=2",
  },
  {
    id: "tumbler", name: "Campus Merchandise Tumbler", cost: 60, cat: "merch",
    desc: "Stainless-steel campus tumbler in silver, red, or blue.",
    valid: "Limited stock · Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 15,
    pickup: "Student Centre, Counter B",
    terms: "Colour subject to availability. Collect in person with your student ID.",
    image: "images/voucher-tumbler.png?v=2",
  },
  {
    id: "partner-bubble", name: "Partner: Bubble Tea 20% Off", cost: 25, cat: "partner",
    desc: "20% off any drink at participating off-campus bubble tea shops.",
    valid: "Valid until 30 Jun 2027", expiry: "2027-06-30", stock: 40,
    pickup: null,
    terms: "Participating outlets only. Show the voucher code before ordering.",
    image: "images/voucher-bubbletea.png",
    // five cups in a row, lower half of a wide photo — keep all cups in frame
    imgStyle: "object-position: 50% 70%;",
  },
  {
    // EDIT ME: store name, voucher value (RM) and points cost below.
    // Labelled "Demo voucher" until a real store partner is confirmed.
    id: "dobi-rm5", name: "RM5 Dobi Voucher", cost: 60, cat: "service",
    desc: "Get RM5 off any wash at the Campus Dobi (self-service laundromat).",
    valid: "Demo voucher · Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 60,
    pickup: "Campus Dobi, Block C",
    terms: "Demo voucher — RM5 off any washing machine cycle at the Campus Dobi (placeholder store). One redemption per student per day. Present the voucher code at the counter.",
    image: "images/voucher-dobi.png",
  },
  {
    id: "panmee-rm3", name: "RM3 Pan Mee Voucher", cost: 50, cat: "fnb",
    desc: "Get RM3 off any Pan Mee bowl at the Campus Cafeteria noodle stall.",
    valid: "Demo voucher · Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 80,
    pickup: null,
    terms: "Demo voucher — RM3 off any Pan Mee bowl at the Campus Cafeteria noodle stall (placeholder store). One redemption per student per day. Show the voucher code before ordering.",
    image: "images/voucher-panmee.png",
  },
  {
    id: "nasikerabu-rm4", name: "RM4 Nasi Kerabu Voucher", cost: 60, cat: "fnb",
    desc: "Get RM4 off a Nasi Kerabu set at the Campus Cafeteria Malay stall.",
    valid: "Demo voucher · Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 80,
    pickup: null,
    terms: "Demo voucher — RM4 off a Nasi Kerabu set at the Campus Cafeteria Malay stall (placeholder store). One redemption per student per day. Show the voucher code before ordering.",
    image: "images/voucher-nasikerabu.png",
  },
 {
    // EDIT ME: store name, voucher value (RM) and points cost below.
    // Labelled "Demo voucher" until a real store partner is confirmed.
    id: "grocery-rm5", name: "RM5 Grocery Voucher", cost: 100, cat: "grocery",    desc: "Get RM5 off groceries at the Campus Mini Mart.",
    valid: "Demo voucher · Valid until 31 Dec 2026", expiry: "2026-12-31", stock: 60,
    pickup: "Campus Mini Mart, Counter A",
    terms: "Demo voucher — RM5 off groceries at the Campus Mini Mart (placeholder store). One redemption per student per day. Present the voucher code at the counter.",
    image: "images/voucher-grocery.png",
  },
];

function voucherExpiryIso(v) {
  if (v.expiryDays) {
    return new Date(Date.now() + v.expiryDays * 86400e3).toISOString().slice(0, 10);
  }
  return v.expiry;
}

/* Bahasa Melayu text for the voucher catalog, keyed by voucher id.
   Missing fields fall back to the English catalog entry. */
const VOUCHERS_BM = {
  "caf-10": {
    name: "Baucar Diskaun Kafeteria",
    desc: "Jimat untuk makanan seterusnya di mana-mana gerai kafeteria kampus.",
    valid: "Sah sehingga 31 Dis 2026",
    terms: "Satu penebusan setiap pelajar setiap hari. Tunjukkan kod baucar di kaunter gerai.",
  },
  "drink": {
    name: "Minuman Percuma (Kafe Kampus)",
    desc: "Tebus mana-mana minuman saiz biasa di kaunter Kafe Kampus.",
    valid: "Sah sehingga 31 Dis 2026",
    terms: "Minuman saiz biasa sahaja. Tidak boleh digunakan dengan promosi lain.",
  },
  "print": {
    name: "Kredit Percetakan ×10",
    desc: "10 muka surat hitam-putih di kiosk percetakan perpustakaan.",
    valid: "Sah selama 30 hari selepas penebusan",
    terms: "Kredit tamat 30 hari selepas penebusan. Tidak boleh dikembalikan.",
  },
  "stationery": {
    name: "Diskaun Alat Tulis 15%",
    desc: "Diskaun 15% untuk alat tulis di kedai buku kampus.",
    valid: "Sah sehingga 31 Jan 2027",
    terms: "Diskaun untuk alat tulis sahaja. Tidak termasuk buku teks.",
  },
  "uum-totebag": {
    name: "Koleksi Beg Tote UUM",
    desc: "Beg tote UUM edisi terhad — tiga reka bentuk (biru/merah UUM 1984 atau motif Take-It-Easy). Kutip di kaunter merch.",
    valid: "Sah sehingga 31 Dis 2026",
    pickup: "Pusat Pelajar, Kaunter B",
    terms: "Reka bentuk tertakluk kepada ketersediaan. Kutip secara peribadi dengan ID pelajar anda.",
  },
  "uum-tshirt": {
    name: "Baju-T UniUtama UUM",
    desc: "Baju-T berkolar rasmi UUM UniUtama Northern (krim/biru/emas). Kutip di kaunter merch.",
    valid: "Sah sehingga 31 Dis 2026",
    pickup: "Pusat Pelajar, Kaunter B",
    terms: "Saiz S–XL, tertakluk kepada ketersediaan. Kutip secara peribadi dengan ID pelajar anda.",
  },
  "merch": {
    name: "Beg Tote Merchandise Kampus",
    desc: "Beg tote milo.exe edisi terhad di pusat pelajar.",
    valid: "Stok terhad · Sah sehingga 31 Dis 2026",
    pickup: "Pusat Pelajar, Kaunter B",
    terms: "Kutip secara peribadi di lokasi kutipan dengan ID pelajar anda.",
  },
  "tumbler": {
    name: "Tumbler Merchandise Kampus",
    desc: "Tumbler kampus keluli tahan karat dalam warna perak, merah atau biru.",
    valid: "Stok terhad · Sah sehingga 31 Dis 2026",
    pickup: "Pusat Pelajar, Kaunter B",
    terms: "Warna tertakluk kepada ketersediaan. Kutip secara peribadi dengan ID pelajar anda.",
  },
  "partner-bubble": {
    name: "Rakan Kongsi: Diskaun 20% Bubble Tea",
    desc: "Diskaun 20% untuk mana-mana minuman di kedai bubble tea luar kampus yang menyertai.",
    valid: "Sah sehingga 30 Jun 2027",
    terms: "Gerai yang menyertai sahaja. Tunjukkan kod baucar sebelum membuat pesanan.",
  },
  "dobi-rm5": {
    name: "Baucar Dobi RM5",
    desc: "Diskaun RM5 untuk mana-mana basuhan di Campus Dobi (dobi layan diri).",
    valid: "Baucar demo · Sah sehingga 31 Dis 2026",
    pickup: "Campus Dobi, Blok C",
    terms: "Baucar demo — diskaun RM5 untuk mana-mana basuhan mesin basuh di Campus Dobi (kedai placeholder). Satu penebusan setiap pelajar setiap hari. Tunjukkan kod baucar di kaunter.",
  },
  "panmee-rm3": {
    name: "Baucar Pan Mee RM3",
    desc: "Diskaun RM3 untuk mana-mana mangkuk Pan Mee di gerai mi Kafeteria Kampus.",
    valid: "Baucar demo · Sah sehingga 31 Dis 2026",
    terms: "Baucar demo — diskaun RM3 untuk mana-mana mangkuk Pan Mee di gerai mi Kafeteria Kampus (kedai placeholder). Satu penebusan setiap pelajar setiap hari. Tunjukkan kod baucar sebelum membuat pesanan.",
  },
  "nasikerabu-rm4": {
    name: "Baucar Nasi Kerabu RM4",
    desc: "Diskaun RM4 untuk set Nasi Kerabu di gerai Melayu Kafeteria Kampus.",
    valid: "Baucar demo · Sah sehingga 31 Dis 2026",
    terms: "Baucar demo — diskaun RM4 untuk set Nasi Kerabu di gerai Melayu Kafeteria Kampus (kedai placeholder). Satu penebusan setiap pelajar setiap hari. Tunjukkan kod baucar sebelum membuat pesanan.",
  },
  "grocery-rm5": {
    name: "Baucar Runcit RM5",
    desc: "Diskaun RM5 untuk barangan runcit di Campus Mini Mart.",
    valid: "Baucar demo · Sah sehingga 31 Dis 2026",
    pickup: "Campus Mini Mart, Kaunter A",
    terms: "Baucar demo — diskaun RM5 untuk barangan runcit di Campus Mini Mart (kedai placeholder). Satu penebusan setiap pelajar setiap hari. Tunjukkan kod baucar di kaunter.",
  },
};

// Localized voucher field: uses VOUCHERS_BM in BM mode, falls back to English.
function vField(v, field) {
  if (getLang() === "bm") {
    const bm = VOUCHERS_BM[v.id];
    if (bm && bm[field]) return bm[field];
  }
  return v[field];
}

// HTML-escape helper (mirrors the one in profile.js so store/history templates
// are safe on pages that don't load profile.js).
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Voucher stock is SHARED across accounts (one physical voucher pool) and
// lives on the storage wrapper, not inside any account's ledger.
function getStock(data, v) {
  const stock = Store._wrap ? Store._wrap.stock : null;
  if (stock && stock[v.id] !== undefined) return stock[v.id];
  return v.stock;
}

function rewardStatus(reward) {
  if (reward.status === "used" || reward.status === "collected") return reward.status;
  if (reward.expiry && malaysiaToday() > reward.expiry) return "expired";
  return reward.pickup ? "pending" : "unused";
}

/* ---------- View routing ---------- */

function initTabs() {
  const tabs = document.querySelectorAll(".rewards-tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => showView(tab.dataset.view));
  });
  // deep links like rewards.html#checkin; legacy #invite → Daily Check-in
  const hash = (location.hash || "").replace("#", "");
  const view = hash === "invite" ? "checkin" : hash;
  if (view && document.getElementById("view-" + view)) showView(view);
  else showView("checkin");

  document.querySelectorAll("[data-goto]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      showView(a.dataset.goto);
    });
  });
}

function showView(name) {
  const VALID = ["checkin", "store", "my-rewards", "history"];
  if (!VALID.includes(name)) name = "checkin";
  document.querySelectorAll(".rewards-tab").forEach((t) => {
    t.classList.toggle("is-active", t.dataset.view === name);
  });
  document.querySelectorAll(".view").forEach((v) => {
    v.classList.toggle("is-active", v.id === "view-" + name);
  });
  history.replaceState(null, "", "#" + name);
  renderAll();
}

/* ---------- View renderers ---------- */

function renderOverview() {
  const data = Store.load();
  const list = document.getElementById("overview-tx-list");
  if (!list) return;

  list.innerHTML = data.transactions.slice(0, 5).map(txRow).join("") ||
    `<li class="tx-empty">No transactions yet.</li>`;

  const bySource = Store.earnedBySource(data);
  const labels = {
    registration: t("src_registration"),
    checkin: t("src_checkin"),
    streak: t("src_streak"),
    referral: t("src_referral"),
    lostfound: t("src_lostfound"),
    lending: t("src_lending"),
    borrowreturn: t("src_borrowreturn"),
    achievement: t("src_achievement"),
    "legacy-spin": t("src_legacyspin"),
    "legacy-scratch": t("src_legacyscratch"),
    other: t("src_other"),
  };
  document.getElementById("overview-sources").innerHTML = Object.entries(labels)
    .map(([k, label]) => `
      <li class="source-row">
        <span>${label}</span>
        <strong>${bySource[k] ? "+" + bySource[k] : "—"}</strong>
      </li>`)
    .join("");

  // Achievement progress: configurable awards of +10 to +50.
  const achievements = [
    { name: "First Time Helper", desc: "Return your first lost item", need: 1, have: data.transactions.filter((t) => t.source === "lostfound").length, points: 10 },
    { name: "Trusted Lender", desc: "Lend 3 items to other students", need: 3, have: data.transactions.filter((t) => t.source === "lending").length, points: 20 },
    { name: "Streak Starter", desc: "Reach a 7-day check-in streak", need: 1, have: data.milestonesClaimed.length, points: 10 },
    { name: "Community Builder", desc: "Successfully refer 2 friends", need: 2, have: data.referrals.filter((r) => r.status === "claimed").length, points: 50 },
  ];
  document.getElementById("overview-achievements").innerHTML = achievements
    .map((a) => {
      const pct = Math.min(100, Math.round((a.have / a.need) * 100));
      const done = a.have >= a.need;
      return `
        <li class="achv-row">
          <div class="achv-info">
            <p class="achv-name">${done ? "🏆" : "🎯"} ${a.name} <span class="achv-pts">+${a.points} pts</span></p>
            <p class="achv-desc">${a.desc}</p>
            <div class="achv-bar"><div class="achv-bar__fill" style="width:${pct}%"></div></div>
          </div>
          <span class="achv-count">${Math.min(a.have, a.need)}/${a.need}</span>
        </li>`;
    })
    .join("");
}

function txRow(t) {
  const earn = t.points >= 0;
  return `
    <li class="tx tx--${earn ? "earn" : "spend"}">
      <span class="tx__icon">${earn ? "+" : "−"}</span>
      <div class="tx__meta">
        <p class="tx__desc">${t.reason}</p>
        <p class="tx__date">${new Date(t.date).toLocaleString()}</p>
      </div>
      <span class="tx__amount">${earn ? "+" : "−"}${Math.abs(t.points)} pts</span>
    </li>`;
}

/* ---------- Daily Check-in ---------- */

function currentStreak(data) {
  const days = [...new Set(data.checkins)].sort().reverse();
  if (!days.length) return 0;
  const today = malaysiaToday();
  const yesterday = new Date(Date.parse(today + "T00:00:00Z") - 86400e3).toISOString().slice(0, 10);
  // streak counts if checked in today or yesterday
  if (days[0] !== today && days[0] !== yesterday) return 0;
  let streak = 1;
  for (let i = 1; i < days.length; i++) {
    if (daysBetween(days[i], days[i - 1]) === 1) streak++;
    else break;
  }
  return streak;
}

function renderCheckin() {
  // Stamp-card redesign: the old status strip / week strip / history list are
  // replaced by renderStamps(); only the streak + milestone notes remain here.
  const btn = document.getElementById("checkin-claim-btn");
  const milestone = document.getElementById("checkin-milestone");
  if (!btn && !milestone) return;

  const data = Store.load();
  const claimed = data.checkins.includes(malaysiaToday());
  if (btn) btn.disabled = claimed;
  if (milestone) {
    const streak = currentStreak(data);
    const nextMilestone = [7, 14, 21].find((m) => m > streak) || 28;
    milestone.textContent = t("ci_milestone")
      .replace("{pts}", Store.RULES.STREAK_MILESTONE)
      .replace("{days}", nextMilestone - streak);
  }
}

function claimCheckin() {
  const data = Store.load();
  const today = malaysiaToday();
  if (data.checkins.includes(today)) {
    showToast("You already claimed today's check-in.");
    return;
  }
  data.checkins.push(today);
  Store.save(data);

  const streak = currentStreak(data);
  Store.addTransaction(Store.RULES.CHECKIN, t("reason_checkin"), "checkin",
    { key: "reason_checkin" });

  // Seven-day milestone: awarded once per completed streak length.
  if (streak > 0 && streak % 7 === 0 && !data.milestonesClaimed.includes(streak)) {
    data.milestonesClaimed.push(streak);
    Store.save(data);
    Store.addTransaction(Store.RULES.STREAK_MILESTONE, `${streak} ${t("reason_streak")}`, "streak",
      { key: "reason_streak", params: { n: streak } });
    showToast(`📅 +${Store.RULES.CHECKIN} pts! 🏆 ${streak}-day streak milestone +${Store.RULES.STREAK_MILESTONE} pts!`);
  } else {
    showToast(`📅 Check-in claimed: +${Store.RULES.CHECKIN} points!`);
  }
  renderAll();
}

/* ---------- Invite Friends ---------- */

function myReferralCode() {
  // Per-account code inside milo_referrals_v1.codes — lower-cased email key
  // ("guest" when signed out). The old global "milo_referral_code" key is
  // retired; it leaked one account's code to every account.
  const me = currentAccount();
  const owner = me ? String(me.email).toLowerCase() : "guest";
  const d = referralsAll();
  if (!d.codes[owner]) {
    let code;
    do { code = "SPX-" + Math.random().toString(36).slice(2, 6).toUpperCase(); }
    while (Object.values(d.codes).includes(code));
    d.codes[owner] = code;
    saveReferrals(d);
  }
  return d.codes[owner];
}

function renderInvite() {
  // The Invite Friends view was folded into the Daily Check-in tab; nothing to
  // render here any more (kept as a no-op for compatibility).
  return;
  const data = Store.load();
  const code = myReferralCode();
  document.getElementById("referral-code").textContent = code;
  document.getElementById("invite-link").value =
    location.origin + location.pathname.replace(/[^/]*$/, "") + "index.html?ref=" + code;

  const claimable = data.referrals.filter((r) => r.status === "claimable");
  const pending = data.referrals.filter((r) => r.status === "pending");

  document.getElementById("referral-claimable").innerHTML = claimable
    .map((r) => `
      <li class="referral-row">
        <div>
          <p class="referral-name">🎉 ${r.name}</p>
          <p class="referral-meta">Registered, verified, first activity done</p>
        </div>
        <button class="btn-primary btn-small" data-claim-ref="${r.id}">Claim +${Store.RULES.REFERRAL}</button>
      </li>`)
    .join("") || `<li class="tx-empty">No claimable referrals yet.</li>`;

  document.getElementById("referral-pending").innerHTML = pending
    .map((r) => `
      <li class="referral-row">
        <div>
          <p class="referral-name">⏳ ${r.name}</p>
          <p class="referral-meta">Waiting for verification &amp; first activity</p>
        </div>
      </li>`)
    .join("") || `<li class="tx-empty">No pending referrals.</li>`;

  document.getElementById("referral-history").innerHTML = data.referrals
    .map((r) => `
      <li class="tx tx--${r.status === "claimed" ? "earn" : "spend"}">
        <span class="tx__icon">${r.status === "claimed" ? "🤝" : "👤"}</span>
        <div class="tx__meta">
          <p class="tx__desc">${r.name} — ${r.status}</p>
          <p class="tx__date">${new Date(r.date).toLocaleString()}</p>
        </div>
        <span class="tx__amount">${r.status === "claimed" ? "+" + Store.RULES.REFERRAL + " pts" : "—"}</span>
      </li>`)
    .join("") || `<li class="tx-empty">No referrals yet.</li>`;

  document.querySelectorAll("[data-claim-ref]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const d = Store.load();
      const ref = d.referrals.find((x) => x.id === btn.dataset.claimRef);
      if (!ref || ref.status !== "claimable") return; // already claimed or invalid
      ref.status = "claimed";
      Store.save(d);
      Store.addTransaction(Store.RULES.REFERRAL, `Successful referral: ${ref.name}`, "referral",
        { key: "reason_refsuccess", params: { name: ref.name } });
      showToast(`🤝 Referral claimed: +${Store.RULES.REFERRAL} points!`);
      renderAll();
    });
  });
}

function copyText(text, label) {
  const done = () => showToast(`${label} copied!`);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, done);
  } else {
    const inp = document.createElement("textarea");
    inp.value = text;
    document.body.appendChild(inp);
    inp.select();
    document.execCommand("copy");
    inp.remove();
    done();
  }
}

/* ---------- Voucher Store ---------- */

let currentCategory = "all";

function renderStore() {
  const list = document.getElementById("voucher-list");
  if (!list) return;
  const data = Store.load();
  const balance = Store.balance(data);

  // Hide vouchers this user has already redeemed — every voucher can be
  // redeemed only once per user. They remain visible in My Rewards.
  const redeemedIds = new Set(data.redeemed.map((r) => r.rewardId || r.voucherId));
  const visible = VOUCHERS.filter((v) =>
    (currentCategory === "all" || v.cat === currentCategory) && !redeemedIds.has(v.id));
  if (!visible.length) {
    list.innerHTML = `<p class="tx-empty">${t("store_empty_cat")}</p>`;
    return;
  }
  list.innerHTML = visible.map((v) => {
    const stock = getStock(data, v);
    const out = stock <= 0;
    const affordable = balance >= v.cost;
    const expired = malaysiaToday() > voucherExpiryIso(v);
    const btn = out || expired
      ? `<button class="voucher__redeem" disabled>${expired ? t("filter_expired") : t("store_out")}</button>`
      : affordable
        ? `<button class="voucher__redeem" data-voucher="${v.id}">${t("store_redeem")} · ${v.cost} ${t("pts")}</button>`
        : `<button class="voucher__redeem" disabled>${t("store_need")} ${v.cost - balance} ${t("pts")}</button>`;
    return `
      <article class="voucher-card vcard" tabindex="0" aria-label="${esc(vField(v, "name"))} — click to flip for details">
        <div class="vcard__inner">
          <div class="vcard__face vcard__front">
            <div class="voucher-card__photo-wrap ${v.imgClass || ""}">
              <img class="voucher-card__photo" src="${v.image}" alt="${esc(vField(v, "name"))}"
                   style="${v.imgStyle || "object-position: 50% 50%;"}"
                   onerror="this.onerror=null;this.src='images/voucher-fallback.svg'">
            </div>
            <div class="voucher-card__body">
              <div class="voucher-card__top">
                <h3 class="voucher-card__name">${esc(vField(v, "name"))}</h3>
                <span class="voucher-card__cost">${v.cost} ${t("pts")}</span>
              </div>
              <p class="voucher-card__valid"><strong>${esc(vField(v, "valid"))}</strong></p>
              ${btn}
              <span class="vcard__hint">${t("vcard_hint_details")}</span>
            </div>
          </div>
          <div class="vcard__face vcard__back">
            <div class="voucher-card__body">
              <div class="voucher-card__top">
                <h3 class="voucher-card__name">${esc(vField(v, "name"))}</h3>
                <span class="voucher-card__cost">${v.cost} ${t("pts")}</span>
              </div>
              <p class="voucher-card__desc">${esc(vField(v, "desc"))}</p>
              <p class="voucher-card__valid">${esc(vField(v, "valid"))}</p>
              <p class="voucher-card__valid">${t("store_stock")}: ${stock}</p>
              ${v.pickup ? `<p class="voucher-card__valid">📍 ${t("mr_pickup")}: ${esc(vField(v, "pickup"))}</p>` : ""}
              <div class="vcard__terms-box">
                <h4>${t("vcard_terms_title")}</h4>
                <p>${esc(vField(v, "terms"))}</p>
              </div>
              <span class="vcard__hint">${t("vcard_hint_back")}</span>
            </div>
          </div>
        </div>
      </article>`;
  }).join("");

  // Flip on click / Enter. The redeem button keeps its own handler and must
  // not trigger the flip.
  list.querySelectorAll(".vcard").forEach((card) => {
    const flip = () => card.classList.toggle("is-flipped");
    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-voucher]")) return;
      flip();
    });
    card.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target === card) {
        e.preventDefault();
        flip();
      }
    });
  });

  list.querySelectorAll("[data-voucher]").forEach((btn) => {
    btn.addEventListener("click", () => openRedeemModal(btn.dataset.voucher));
  });
}

/* ---------- Redemption modal ---------- */

let pendingRedeem = null;
let redeemBusy = false; // blocks double-click / repeated confirm

function openRedeemModal(voucherId) {
  const v = VOUCHERS.find((x) => x.id === voucherId);
  const data = Store.load();
  const balance = Store.balance(data);
  const stock = getStock(data, v);
  const modal = document.getElementById("redeem-modal");
  pendingRedeem = v.id;

  // once-per-user guard: a voucher already redeemed by this user can't open
  // the confirmation modal at all (deep-armed via devtools, stale tabs, etc.)
  const meEmail = accountKey();
  if (data.redeemed.some((r) => (r.rewardId || r.voucherId) === v.id && (r.ownerEmail || "guest") === meEmail)) {
    showToast(t("already_redeemed") || "You have already redeemed this voucher.");
    return;
  }

  document.getElementById("redeem-modal-body").innerHTML = `
    <p><strong>${esc(vField(v, "name"))}</strong> — ${v.cost} ${t("pts")}</p>
    <p>${esc(vField(v, "desc"))}</p>
    <p>${esc(vField(v, "valid"))}${v.pickup ? ` · 📍 ${t("mr_pickup")}: ${esc(vField(v, "pickup"))}` : ""}</p>
    <p class="modal__balance">${t("your_balance")} <strong>${balance} ${t("pts")}</strong> → ${t("after_redemption")} <strong>${balance - v.cost} ${t("pts")}</strong></p>
    <p class="modal__terms">${esc(vField(v, "terms"))}</p>
  `;
  const confirmBtn = document.getElementById("redeem-confirm");
  const blocked = balance < v.cost || stock <= 0 || malaysiaToday() > voucherExpiryIso(v);
  confirmBtn.disabled = blocked;
  confirmBtn.textContent = blocked
    ? (balance < v.cost ? "Not enough points" : stock <= 0 ? "Out of stock" : "Expired")
    : "Confirm";
  modal.hidden = false;
}

function closeRedeemModal() {
  document.getElementById("redeem-modal").hidden = true;
  pendingRedeem = null;
  redeemBusy = false;
}

function confirmRedeem() {
  if (redeemBusy || !pendingRedeem) return;
  redeemBusy = true;
  const v = VOUCHERS.find((x) => x.id === pendingRedeem);
  const data = Store.load();

  // Re-validate at confirmation time (balance, stock, expiry) and enforce
  // the once-per-user rule: a voucher already redeemed by this user cannot be
  // redeemed again even if the store UI is bypassed.
  const meEmail = accountKey();
  if (data.redeemed.some((r) => (r.rewardId || r.voucherId) === v.id && (r.ownerEmail || "guest") === meEmail)) {
    showToast(t("already_redeemed") || "You have already redeemed this voucher.");
    closeRedeemModal();
    return;
  }
  const balance = Store.balance(data);
  const stock = getStock(data, v);
  if (balance < v.cost || stock <= 0 || malaysiaToday() > voucherExpiryIso(v)) {
    showToast("Redemption no longer possible.");
    closeRedeemModal();
    return;
  }

  // Deduct points, reduce stock, create the redeemed reward atomically.
  const code = "MILO-" + v.id.toUpperCase().replace(/[^A-Z0-9]/g, "") + "-" + Date.now().toString(36).toUpperCase().slice(-6);
  const expiry = voucherExpiryIso(v);
  Store.addTransaction(-v.cost, `${t("reason_redeem")}: ${v.name}`, "redeem",
    { key: "reason_redeem_item", params: { name: v.name } });

  const d = Store.load();
  Store._wrap.stock[v.id] = stock - 1;
  const owner = accountKey();
  d.redeemed.unshift({
    id: "rw-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
    rewardId: v.id,
    name: v.name,
    ownerEmail: owner,
    code,
    cost: v.cost,
    status: "unused",
    date: new Date().toISOString(),
    expiry,
    pickup: v.pickup,
  });
  Store.save(d);

  closeRedeemModal();
  showToast(`🎁 Redeemed “${v.name}”! Code: ${code}`);
  renderAll();
}

/* ---------- My Rewards ---------- */

let currentRewardStatus = "active";

function renderMyRewards() {
  const list = document.getElementById("my-rewards-list");
  if (!list) return;
  const data = Store.load();

  // --- Classification: each voucher appears in exactly one tab ---
  // Active  : not used/collected AND not expired (can still be used)
  // Used    : already used or collected (kept here even after expiry)
  // Past    : expired before the user used them (never used/collected)
  // Uses the existing expiry rules + Malaysia-day helpers.
  const classify = (r) => {
    const usedLike = r.status === "used" || r.status === "collected";
    const expired = rewardStatus(r) === "expired";
    if (usedLike) return "used";
    if (expired) return "past";
    return "active";
  };

  // refresh stored statuses so new redemptions/expiries land correctly too
  data.redeemed.forEach((r) => { r.bucket = classify(r); });

  const counts = { active: 0, used: 0, past: 0 };
  data.redeemed.forEach((r) => { counts[r.bucket]++; });

  const visible = data.redeemed.filter((r) => r.bucket === currentRewardStatus);

  const emptyMsg = {
    active: t("mr_empty_active"),
    used: t("mr_empty_used"),
    past: t("mr_empty_past"),
  }[currentRewardStatus] || "";

  list.innerHTML = visible.map((r) => {
    const badge = {
      active: t("mr_badge_active"),
      used: t("mr_badge_used"),
      past: t("mr_badge_past"),
    }[r.bucket];

    // date line: expiry on Active/Past, date used on Used (when available)
    let dateLine;
    if (r.bucket === "used") {
      dateLine = r.usedDate
        ? `${t("mr_used_on")}: ${new Date(r.usedDate).toLocaleDateString()} · ${t("mr_expires")}: ${r.expiry}`
        : `${t("mr_expires")}: ${r.expiry}`;
    } else {
      dateLine = `${t("mr_expires")}: ${r.expiry}`;
    }

    // match the redeemed voucher back to its store item (by rewardId/voucherId)
    // so the card shows the same photo as the Voucher Store listing.
    const storeItem = VOUCHERS.find((v) => v.id === r.rewardId || v.id === r.voucherId);
    // display name follows the UI language when the reward maps to a catalog item
    const displayName = storeItem ? vField(storeItem, "name") : r.name;
    const displayPickup = storeItem ? vField(storeItem, "pickup") : r.pickup;
    const photo = storeItem
      ? `<div class="voucher-card__photo-wrap"><img class="voucher-card__photo" src="${storeItem.image}" alt="${esc(displayName)}"
           style="${storeItem.imgStyle || "object-position: 50% 50%;"}"
           onerror="this.onerror=null;this.src='images/voucher-fallback.svg'"></div>`
      : `<div class="voucher-card__photo-wrap voucher-card__photo-wrap--fallback"><img class="voucher-card__photo" src="images/voucher-fallback.svg" alt="${esc(displayName)}"></div>`;

    // actions: Active cards can be used/collected; Used/Past show no actions
    let action = "";
    if (r.bucket === "active") {
      action = r.pickup
        ? `<button class="btn-secondary btn-small" data-collect="${r.id}" data-i18n="mr_mark_collected">${t("mr_mark_collected")}</button>`
        : `<button class="btn-secondary btn-small" data-use="${r.id}" data-i18n="mr_mark_used">${t("mr_mark_used")}</button>`;
    }

    return `
      <article class="voucher-card reward-card reward-card--${r.bucket}" data-reward-id="${r.id}">
        ${photo}
        <div class="reward-card__head">
          <span class="reward-badge reward-badge--${r.bucket}">${badge}</span>
        </div>
        <div class="voucher-card__body">
          <div class="voucher-card__top">
            <h3 class="voucher-card__name">${esc(displayName)}</h3>
            <span class="voucher-card__cost">${r.cost} ${t("pts")}</span>
          </div>
          <p class="reward-code">${t("mr_code")}: <strong>${r.code}</strong></p>
          <p class="voucher-card__valid">${t("mr_redeemed")}: ${new Date(r.date).toLocaleDateString()} · ${dateLine}</p>
          ${displayPickup ? `<p class="voucher-card__valid">📍 ${t("mr_pickup")}: ${esc(displayPickup)}</p>` : ""}
          ${action}
        </div>
      </article>`;
  }).join("") || `<p class="tx-empty">${emptyMsg}</p>`;

  // wire active-card actions; using a voucher moves it to Used immediately
  list.querySelectorAll("[data-collect]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = data.redeemed.find((x) => x.id === btn.dataset.collect);
      if (r) { r.status = "collected"; r.usedDate = new Date().toISOString(); }
      Store.save(data);
      renderMyRewards();
      renderPoints();
    });
  });
  list.querySelectorAll("[data-use]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = data.redeemed.find((x) => x.id === btn.dataset.use);
      if (r) { r.status = "used"; r.usedDate = new Date().toISOString(); }
      Store.save(data);
      renderMyRewards();
      renderPoints();
    });
  });
}

/* ---------- Points History ---------- */

// Free-text search replaces the old type-filter pills: matches the reason,
// source label, signed points (e.g. "+5", "-30") or balance text.
let historySearchText = "";

// Reason text for display: structured reasonMsg (translated live) if present,
// otherwise the stored plain-text reason (legacy entries).
function txReasonText(tx) {
  if (tx.reasonMsg && tx.reasonMsg.key) {
    let s = t(tx.reasonMsg.key);
    for (const [k, v] of Object.entries(tx.reasonMsg.params || {})) {
      s = s.replaceAll("{" + k + "}", String(v));
    }
    return s;
  }
  return tx.reason || "";
}

function renderHistory() {
  const body = document.getElementById("history-body");
  if (!body) return;
  const data = Store.load();

  const q = historySearchText.trim().toLowerCase();
  const visible = data.transactions.filter((t) => {
    if (!q) return true;
    const signed = (t.points >= 0 ? "+" : "-") + Math.abs(t.points);
    const haystack = [
      txReasonText(t),
      t.reason || "",
      sourceLabel(t.source),
      signed,
      String(Math.abs(t.points)),
      t.points >= 0 ? "earn earning earnings" : "spend spend deduction",
    ].join(" ").toLowerCase();
    return q.split(/\s+/).every((term) => haystack.includes(term));
  });

  body.innerHTML = visible
    .map((t) => `
      <tr>
        <td>${new Date(t.date).toLocaleString()}</td>
        <td>${esc(txReasonText(t))}<span class="history-src">${sourceLabel(t.source)}</span></td>
        <td class="num ${t.points >= 0 ? "is-earn" : "is-spend"}">${t.points >= 0 ? "+" : "−"}${Math.abs(t.points)}</td>
        <td class="num">${t.balanceAfter ?? "—"}</td>
      </tr>`)
    .join("") || `<tr><td colspan="4" class="tx-empty">${t("no_match")} “${esc(historySearchText)}”</td></tr>`;
}

function sourceLabel(src) {
  const labels = {
    registration: t("src_registration"),
    checkin: t("src_checkin"),
    streak: t("src_streak"),
    referral: t("src_referral"),
    lostfound: t("src_lostfound"),
    lending: t("src_lending"),
    borrowreturn: t("src_borrowreturn"),
    achievement: t("src_achievement"),
    redeem: t("tab_store"),
    adjustment: t("src_other"),
    "legacy-spin": t("src_legacyspin"),
    "legacy-scratch": t("src_legacyscratch"),
    other: t("src_other"),
  };
  return labels[src] ? " · " + labels[src] : "";
}

/* ---------- Master render ---------- */

function renderAll() {
  applyLanguage();
  renderBalance();
  renderPoints();
  renderStamps();
  renderDailyLogin();
  renderCheckin();
  renderStore();
  renderMyRewards();
  renderHistory();
}


function renderBalance() {
  const data = Store.load();
  // title chip (always visible across tabs)
  document.querySelectorAll(".balance-chip [data-balance]").forEach((el) => {
    el.textContent = Store.balance(data);
  });
  // legacy overview balance card (if present)
  const card = document.querySelector(".balance-card");
  if (!card) return;
  card.querySelector("[data-balance]").textContent = Store.balance(data);
  card.querySelector("[data-earned]").textContent = "+" + Store.totalEarned(data);
  card.querySelector("[data-spent]").textContent = "−" + Store.totalRedeemed(data);
}

/* ---------- Profile page ---------- */

function renderProfile() {
  const p = getProfile();
  const data = Store.load();
  const balance = Store.balance(data);

  document.querySelectorAll("[data-profile-name]").forEach((el) => (el.textContent = p.name));
  document.querySelectorAll("[data-profile-initials]").forEach((el) => (el.textContent = p.initials));
  document.querySelectorAll("[data-profile-balance]").forEach((el) => (el.textContent = balance));

  document.querySelectorAll("[data-theme-option]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.themeOption === getTheme());
  });
}

/* ---------- Daily Login games (Spin Wheel + Scratch Card) ----------
 * Per-user, per-Malaysia-day results are stored so refreshing shows the same
 * result and repeated clicks can never award points twice.
 *
 * localStorage "milo_daily_games":
 *   { [email]: { spinDate, spinPoints, scratchDate, scratchPoints } }
 *
 * Rewards ledger is the shared Store (source "achievement").
 */

const DAILY_GAMES_KEY = "milo_daily_games";

// Editable reward list for the Spin Wheel (weights are relative likelihoods).
// Values match the wheel segment labels (clockwise from top): +1,+2,+3,+5,+8,+10
const SPIN_REWARDS = [
  { points: 1,  weight: 28, label: "+1" },
  { points: 2,  weight: 24, label: "+2" },
  { points: 3,  weight: 20, label: "+3" },
  { points: 5,  weight: 15, label: "+5" },
  { points: 8,  weight: 9,  label: "+8" },
  { points: 10, weight: 4,  label: "+10" },
];

// Scratch card prize pool (equal chance).
const SCRATCH_REWARDS = [2, 3, 5, 8, 10];

function dailyGamesAll() {
  try { return JSON.parse(localStorage.getItem(DAILY_GAMES_KEY)) || {}; }
  catch (e) { return {}; }
}

function dailyGamesFor(email) {
  // keys are lower-cased emails ("guest" signed out) so Ac@x and ac@x share
  // one daily lockout instead of getting two
  return dailyGamesAll()[String(email || "guest").toLowerCase()] || {};
}

function saveDailyGames(email, games) {
  const all = dailyGamesAll();
  all[String(email || "guest").toLowerCase()] = games;
  localStorage.setItem(DAILY_GAMES_KEY, JSON.stringify(all));
}

function weightedSpinPick() {
  const total = SPIN_REWARDS.reduce((s, r) => s + r.weight, 0);
  let roll = Math.random() * total;
  for (const r of SPIN_REWARDS) {
    roll -= r.weight;
    if (roll <= 0) return r;
  }
  return SPIN_REWARDS[0];
}

/* ---------- Daily Login bento rendering ---------- */

/* ---------- 7-day stamp card ----------
   The stamp row shows the current streak week: completed days get a coloured
   stamp, today (when unclaimed) is highlighted as "Today", future days get a
   light outline. Day 7 is a special gold stamp. Uses existing check-in
   records and streak logic. */
/* ---------- 7-day stamp card (reference design) ----------
 * Day 1-7 tiles with themed icons; filled days show a coloured stamp, the
 * next available day is highlighted with a "Today" chip, Day 7 is the gold
 * gift tile with the +20 milestone badge. Uses existing check-in records,
 * streak + milestone rules; no reward changes. */
const STAMP_ICONS = ["check", "book", "pencil", "cup", "bike", "gradcap", "gift"];


/* Stamping animation on today's stamp after a successful check-in */
function stampToday() {
  const row = document.getElementById("stamp-row");
  if (!row) return;
  const stamps = row.querySelectorAll(".stamp--filled");
  const today = stamps[stamps.length - 1];
  if (today) {
    today.classList.add("stamp--just");
    setTimeout(() => today.classList.remove("stamp--just"), 900);
  }
}

function renderStamps() {
  const row = document.getElementById("stamp-row");
  // stamp-row only exists on the Rewards page; other pages (e.g. Smart
  // Borrowing) legitimately lack it, so exit quietly instead of appending
  // on-screen debug output (which accumulated on every language switch).
  if (!row) return;
  const data = Store.load();
  const streak = currentStreak(data);
  const claimedToday = data.checkins.includes(malaysiaToday());
  const streakEl = document.getElementById("stamp-streak");
  if (streakEl) {
    streakEl.textContent = streak > 0 ? t("stamp_streak").replace("{n}", streak) : "";
    streakEl.classList.toggle("stampcard__streak--show", streak > 0);
  }
  const btn = document.getElementById("checkin-claim-btn");
  if (btn) {
    btn.disabled = claimedToday;
    btn.textContent = claimedToday ? t("stamp_done") : t("stamp_btn");
  }
  const statusLine = document.getElementById("checkin-status-line");
  const next = document.getElementById("checkin-next");
  // The button itself reads "Checked in today" when claimed, so the status
  // line would just repeat it — hide it and keep only the next-stamp note.
  if (statusLine) {
    // `hidden` alone won't hide it — .stampcard__checked sets display:flex,
    // which overrides the attribute and still reserves its ::before width.
    statusLine.style.display = "none";
    statusLine.textContent = "";
  }
  const divider = row.closest(".stampcard")?.querySelector(".stampcard__divider");
  if (divider) divider.style.display = "none";
  if (next) {
    next.textContent = claimedToday ? t("stamp_next_midnight") : t("stamp_next_today");
  }
  let html = "";
  for (let n = 1; n <= 7; n++) {
    const filled = n <= Math.min(streak, 7);
    const isNext = !claimedToday && n === Math.min(streak, 7) + 1;
    const isGold = n === 7;
    const dayLabel = t("stamp_day").replace("{n}", n);
    html += `
      <div class="stamp ${filled ? "stamp--filled" : ""} ${isNext ? "stamp--today" : ""} ${isGold ? "stamp--gold" : ""}" aria-label="${dayLabel}">
        <span class="stamp__day">${dayLabel}</span>
        <span class="stamp__icon"><img alt="" src="images/checkin/${STAMP_ICONS[n - 1]}.png"></span>
        ${isGold ? `<span class="stamp__bonus">+20 pts</span>` : ""}
        ${isNext ? `<span class="stamp__today">${t("stamp_today")}</span>` : ""}
      </div>` + (n < 7 ? `<span class="stamp-dot"></span>` : "");
  }
  row.innerHTML = html;
}

function renderDailyLogin() {
  const section = document.querySelector(".stampcard");
  if (!section) return;

  const today = malaysiaToday();
  const data = Store.load();
  const claimed = data.checkins.includes(today);
  // Countdown to the next KL midnight; clamp so it never reads "ready".
  const nextIn = () => {
    const ms = msUntilNextKlMidnight();
    return ms > 0 ? "in " + fmtCountdown(ms) : "at midnight";
  };

  // (The old bento check-in card is now the stamp card; check-in UI is
  // rendered by renderStamps. Only spin/scratch lockouts are handled here.)

  // Spin card
  const me = currentAccount();
  const games = me ? dailyGamesFor(me.email) : dailyGamesFor("guest");
  const spun = games.spinDate === today;
  const spinBtn = document.getElementById("bento-spin-btn");
  const spinNote = document.getElementById("bento-spin-note");
  spinBtn.disabled = spun;
  spinBtn.textContent = spun ? t("spin_done") : t("spin_btn");
  spinNote.textContent = spun
    ? `You won +${games.spinPoints} pts today. Next spin ${nextIn()}.`
    : "";

  // Scratch card
  const scratched = games.scratchDate === today;
  const scratchBtn = document.getElementById("bento-scratch-open-btn");
  const revealBtn = document.getElementById("bento-scratch-reveal-btn");
  const scratchNote = document.getElementById("bento-scratch-note");
  scratchBtn.disabled = scratched;
  scratchBtn.hidden = scratched;
  revealBtn.hidden = !scratched;
  scratchBtn.textContent = scratched ? t("scratch_already") : t("scratch_btn");
  scratchNote.textContent = scratched
    ? `You won +${games.scratchPoints} pts today. Next card ${nextIn()}.`
    : "";
}

/* ---------- Spin Wheel ---------- */

/* Spin Wheel popup: the big wheel spins automatically once opened; the
   stopping angle is computed from the real prize so the winning segment
   lands under the fixed pointer. Points are granted exactly once (guarded
   by the per-day record, and the grant happens at animation end). */
let spinning = false;

function spinWheel() {
  const btn = document.getElementById("bento-spin-btn");
  if (btn.disabled || spinning) return;
  const today = malaysiaToday();
  const me = currentAccount();
  const email = me ? me.email : "guest";
  const games = dailyGamesFor(email);
  if (games.spinDate === today) { renderDailyLogin(); return; } // already used / reserved

  const overlay = document.getElementById("spin-overlay");
  if (!overlay) return;
  overlay.hidden = false;
  document.getElementById("spin-result").textContent = "";
  const wheel0 = document.getElementById("spin-wheel-big");
  wheel0?.querySelectorAll(".spin-seg--win").forEach((p) => p.classList.remove("spin-seg--win"));

  const prize = weightedSpinPick();
  const segIndex = SPIN_REWARDS.indexOf(prize);
  // middle of the winning segment must end at the top pointer:
  // rotate by -(segIndex*60 + 30) + 360*turns
  const target = 360 * 5 - (segIndex * 60 + 30);
  // Reserve the day's reward immediately: closing/reopening mid-spin cannot
  // start a second spin, and the pending result is always settled exactly once.
  games.spinDate = today;
  games.spinPoints = prize.points;
  saveDailyGames(email, games);
    spinning = true;
    const wheel = document.getElementById("spin-wheel-big");
    if (wheel) {
      wheel.style.transition = "none";
      wheel.style.transform = "rotate(0deg)";
      void wheel.getBoundingClientRect(); // flush
      wheel.style.transition = "transform 2.8s cubic-bezier(0.16, 1, 0.3, 1)";
      wheel.style.transform = `rotate(${target}deg)`;
    }

    setTimeout(() => {
      const g = dailyGamesFor(email);
      if (g.spinDate === today && !g.spinPaid) {
        g.spinPaid = true;
        saveDailyGames(email, g);
        Store.addTransaction(prize.points, `${t("reason_spin")}: +${prize.points} ${t("pts")}`, "achievement",
          { key: "reason_spin_pts", params: { pts: prize.points } });
      }
      // highlight the winning slice under the pointer
      const winPath = wheel?.querySelector(`[data-seg="${segIndex}"]`);
      if (winPath) winPath.classList.add("spin-seg--win");
      const res = document.getElementById("spin-result");
      if (res) res.textContent = `${t("spin_won")} +${prize.points} ${t("pts")}!`;
      // the day's spin is used: the modal button must not invite another click
      const goBtn = document.getElementById("spin-go-btn");
      if (goBtn) { goBtn.disabled = true; goBtn.textContent = t("spin_done"); }
      spinning = false;
      renderAll();
    }, 2900);
  }

function closeSpinModal() {
  document.getElementById("spin-overlay").hidden = true;
  spinning = false;
}

/* ---------- Scratch Card ---------- */

let scratchCtx = null;
let scratchDone = false;
let scratchRevealed = false;

function openScratchCard() {
  const overlay = document.getElementById("scratch-overlay");
  if (!overlay || overlay.hidden === false) return;
  const today = malaysiaToday();
  const me = currentAccount();
  const email = me ? me.email : "guest";

  const games = dailyGamesFor(email);
  // Pre-assign today's prize once — both scratching and "Reveal reward" show it.
  // Already-scratched days reopen in view-only mode (result shown, no award;
  // revealScratch's own per-day guard prevents any double awarding).
  if (games.scratchDate !== today && games.__pendingScratch === undefined) {
    games.__pendingScratch = SCRATCH_REWARDS[Math.floor(Math.random() * SCRATCH_REWARDS.length)];
    saveDailyGames(email, games);
  }

  scratchDone = false;
  scratchRevealed = games.scratchDate === today; // already awarded today: show result only
  const prize = games.__pendingScratch !== undefined ? games.__pendingScratch : games.scratchPoints;
  document.getElementById("scratch-prize").innerHTML =
    `<p class="scratch-prize__label">${scratchRevealed ? "You won" : "You won"}</p><p class="scratch-prize__value">+${prize} pts</p>`;

  overlay.hidden = false;
  initScratchCanvas();
  if (scratchRevealed) {
    // show the fully revealed card for an already-claimed day
    if (scratchCtx) scratchCtx.clearRect(0, 0, 280, 160);
    document.getElementById("scratch-close").textContent = "Close";
  } else {
    document.getElementById("scratch-close").textContent = "Close";
  }
}

function initScratchCanvas() {
  const canvas = document.getElementById("scratch-canvas");
  scratchCtx = canvas.getContext("2d");
  scratchCtx.globalCompositeOperation = "source-over";
  // silver foil layer
  const grad = scratchCtx.createLinearGradient(0, 0, 280, 160);
  grad.addColorStop(0, "#d7dbe2");
  grad.addColorStop(0.5, "#aeb4bf");
  grad.addColorStop(1, "#d7dbe2");
  scratchCtx.fillStyle = grad;
  scratchCtx.fillRect(0, 0, 280, 160);
  scratchCtx.fillStyle = "#8b93a3";
  scratchCtx.font = "800 20px 'Segoe UI', Arial";
  scratchCtx.textAlign = "center";
  scratchCtx.fillText("SCRATCH ME", 140, 88);

  scratchDone = false;

  const scratchAt = (x, y) => {
    scratchCtx.globalCompositeOperation = "destination-out";
    scratchCtx.beginPath();
    scratchCtx.arc(x, y, 22, 0, Math.PI * 2);
    scratchCtx.fill();
  };

  let scratching = false;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    const src = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - r.left) * (canvas.width / r.width), y: (src.clientY - r.top) * (canvas.height / r.height) };
  };

  canvas.onpointerdown = (e) => { scratching = true; const p = pos(e); scratchAt(p.x, p.y); checkScratchProgress(); e.preventDefault(); };
  canvas.onpointermove = (e) => { if (scratching) { const p = pos(e); scratchAt(p.x, p.y); checkScratchProgress(); e.preventDefault(); } };
  window.addEventListener("pointerup", () => { scratching = false; }, { once: true });

  canvas.onmousemove = canvas.onpointermove;
  canvas.onmousedown = canvas.onpointerdown;
}

function checkScratchProgress() {
  if (scratchDone || !scratchCtx) return;
  // Sample the canvas alpha (centre-weighted grid); when ~50% rubbed away, reveal.
  const w = 280, h = 160;
  const img = scratchCtx.getImageData(0, 0, w, h).data;
  let clear = 0, total = 0;
  for (let y = 10; y < h; y += 10) {
    for (let x = 10; x < w; x += 10) {
      total++;
      if (img[(y * w + x) * 4 + 3] === 0) clear++;
    }
  }
  if (total && clear / total >= 0.5) revealScratch();
}

function revealScratch() {
  if (scratchRevealed) return;
  scratchRevealed = true;
  const canvas = document.getElementById("scratch-canvas");
  if (scratchCtx) scratchCtx.clearRect(0, 0, 280, 160);
  scratchDone = true;

  const today = malaysiaToday();
  const me = currentAccount();
  const email = me ? me.email : "guest";
  const games = dailyGamesFor(email);
  if (games.scratchDate === today) return; // never award twice
  const pts = games.__pendingScratch || SCRATCH_REWARDS[0];
  delete games.__pendingScratch;
  games.scratchDate = today;
  games.scratchPoints = pts;
  saveDailyGames(email, games);
  Store.addTransaction(pts, `${t("reason_scratch")}: +${pts} ${t("pts")}`, "achievement",
    { key: "reason_scratch_pts", params: { pts } });
  showToast(`🎫 Scratch Card: +${pts} points!`);
  document.getElementById("scratch-close").textContent = "Collect ✓";
  renderAll();
}

function closeScratchCard() {
  document.getElementById("scratch-overlay").hidden = true;
  scratchCtx = null;
  scratchDone = false;
  scratchRevealed = false;
}

/* ---------- Invite Friends (Demo referral flow) ----------
 * Each account gets one unique, persistent referral code. When a friend opens
 * the invite link (index.html?ref=CODE), the code rides along to registration;
 * when the NEW account verifies its campus email, BOTH accounts get +80 pts
 * (once per new account; self-referrals blocked). Demo-only: codes live in
 * localStorage — a real build must keep codes in shared backend storage.
 *
 * localStorage "milo_referrals_v1":
 *   codes: { [email]: "SPX-XXXX" }          — per-account stable code
 *   claimedBy: { [newEmail]: refCode }      — one reward per new account
 *   claimedFor: { [refCode]: [newEmail] }   — referrer-side record
 */

const REFERRAL_KEY = "milo_referrals_v1";
const REFERRAL_REWARD = 80;

function referralsAll() {
  try { return JSON.parse(localStorage.getItem(REFERRAL_KEY)) || { codes: {}, claimedBy: {}, claimedFor: {} }; }
  catch (e) { return { codes: {}, claimedBy: {}, claimedFor: {} }; }
}

function saveReferrals(d) { localStorage.setItem(REFERRAL_KEY, JSON.stringify(d)); }

function inviteLinkFor(code) {
  return location.origin + location.pathname.replace(/[^/]*$/, "") + "index.html?ref=" + code;
}

function openInviteModal() {
  const overlay = document.getElementById("invite-overlay");
  if (!overlay) return;
  const code = myReferralCode();
  document.getElementById("invite-code").textContent = code;
  document.getElementById("invite-msg").textContent = "";
  overlay.hidden = false;
}

function closeInviteModal() {
  const overlay = document.getElementById("invite-overlay");
  if (overlay) overlay.hidden = true;
}

/* Referral award: called after a NEW account verifies. Pays the newcomer and
   the referrer (if a valid ref code was used), once per new account. */
function payReferralReward(newEmail, refCode) {
  if (!refCode) return;
  const newKey = String(newEmail || "").toLowerCase(); // stable per-account record key
  const d = referralsAll();
  if (d.claimedBy[newKey]) return;                   // duplicate reward blocked
  const referrerEmail = Object.keys(d.codes).find((e) => d.codes[e] === refCode);
  if (!referrerEmail) return;                        // unknown code
  if (referrerEmail.toLowerCase() === newKey) return; // self-referral blocked

  d.claimedBy[newKey] = refCode;
  (d.claimedFor[refCode] ||= []).push(newEmail);
  saveReferrals(d);

  // Demo: single shared ledger. Pay the newcomer; if the referrer is a
  // different demo account, grant their +80 too (labelled with their email).
  Store.addTransaction(REFERRAL_REWARD,
    `${t("reason_refjoined")} (${refCode})`, "referral",
    { key: "reason_refjoined_code", params: { code: refCode } });
  Store.addTransaction(REFERRAL_REWARD,
    `${t("reason_invite")} +${REFERRAL_REWARD} ${t("pts")} (${newEmail})`, "referral",
    { key: "reason_invite_pts", params: { pts: REFERRAL_REWARD, email: newEmail } });
}

/* ---------- Boot ---------- */

document.addEventListener("DOMContentLoaded", () => {
  // One-time cleanup of retired v2 storage (Task: per-account data isolation).
  // Everything retired below is demo data; per-account data now lives in the
  // namespaced keys written by Store (milo_rewards_v3), LF (milo_lost_found_v3)
  // and the per-account display-name keys. Nothing here is recoverable-on-purpose:
  //   milo_rewards_v2            — shared points ledger (was leaking across accounts)
  //   milo_lost_found_v2         — shared L&F blob keyed to literal "me"
  //   milo_referral_code         — one global referral code shared by all accounts
  //   sape_punya_display_name    — one global display name shared by all accounts
  //   milo_borrow_v1.activeUserId — no longer trusted (identity derives from the account)
  try {
    if (!localStorage.getItem("sape_punya_v3_migration_done")) {
      ["milo_rewards_v2", "milo_lost_found_v2", "milo_referral_code", "sape_punya_display_name"]
        .forEach((k) => localStorage.removeItem(k));
      localStorage.setItem("sape_punya_v3_migration_done", "1");
    }
  } catch (e) { /* storage unavailable — ignore */ }

  initTheme();
  buildHeader();

  if (document.getElementById("profile-page")) renderProfile();
  if (document.getElementById("rewards-tabs")) {
    initTabs();

    document.getElementById("checkin-claim-btn")?.addEventListener("click", () => {
    claimCheckin();
    stampToday();
  });
    // Daily Login bento: check-in / spin / scratch
    // (old bento check-in button removed — the stamp card owns check-in now)
    document.getElementById("bento-spin-btn")?.addEventListener("click", spinWheel);
    document.getElementById("spin-close")?.addEventListener("click", closeSpinModal);
    // full-width button inside the popup: one press = one spin (guards in spinWheel)
    document.getElementById("spin-go-btn")?.addEventListener("click", spinWheel);
    document.getElementById("spin-overlay")?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) closeSpinModal();
    });
    document.getElementById("bento-scratch-open-btn")?.addEventListener("click", openScratchCard);
    document.getElementById("bento-scratch-reveal-btn")?.addEventListener("click", () => {
      openScratchCard(); // pre-assigns today's prize if not yet awarded
      revealScratch();
    });
    document.getElementById("scratch-close")?.addEventListener("click", closeScratchCard);
    document.getElementById("scratch-reveal")?.addEventListener("click", revealScratch);

    // Invite Friends popup
    document.getElementById("invite-open-btn")?.addEventListener("click", openInviteModal);
    document.getElementById("invite-history-link")?.addEventListener("click", (e) => {
      e.preventDefault();
      showView("history");
    });
    document.getElementById("invite-close")?.addEventListener("click", closeInviteModal);
    document.getElementById("invite-overlay")?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) closeInviteModal();
    });
    document.getElementById("invite-copy-btn")?.addEventListener("click", () => {
      const code = myReferralCode();
      const link = inviteLinkFor(code);
      copyText(`${link} (referral code: ${code})`, "Invite link and code");
      const msg = document.getElementById("invite-msg");
      if (msg) msg.textContent = t("invite_copied");
    });
    document.getElementById("invite-wa-btn")?.addEventListener("click", () => {
      const code = myReferralCode();
      const link = inviteLinkFor(code);
      const text = encodeURIComponent(
        `Join me on sape punya! 🎓 Use my referral code ${code} when you register — we each get +80 points! ${link}`);
      window.open("https://wa.me/?text=" + text, "_blank");
    });

  document.getElementById("copy-link-btn")?.addEventListener("click", () =>
    copyText(document.getElementById("invite-link").value, "Invite link"));
  document.getElementById("copy-code-btn")?.addEventListener("click", () =>
    copyText(myReferralCode(), "Referral code"));
  document.getElementById("redeem-cancel")?.addEventListener("click", closeRedeemModal);
  document.getElementById("redeem-confirm")?.addEventListener("click", confirmRedeem);
  document.getElementById("redeem-modal")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeRedeemModal();
  });

  document.querySelectorAll("#store-filters .store-filter").forEach((b) => {
    b.addEventListener("click", () => {
      currentCategory = b.dataset.cat;
      document.querySelectorAll("#store-filters .store-filter").forEach((x) => x.classList.toggle("is-active", x === b));
      renderStore();
    });
  });
  document.querySelectorAll("#myrewards-filters .store-filter").forEach((b) => {
    b.addEventListener("click", () => {
      currentRewardStatus = b.dataset.status;
      document.querySelectorAll("#myrewards-filters .store-filter").forEach((x) => x.classList.toggle("is-active", x === b));
      renderMyRewards();
    });
  });
  // (My Rewards filter labels use data-i18n: mr_active / mr_used / mr_past)
  // Points History: live free-text search
  document.getElementById("history-search")?.addEventListener("input", (e) => {
    historySearchText = e.target.value;
    renderHistory();
  });

  renderAll();
  }
});
