/* milo.exe — Sape Assistant FAQ knowledge base
 * Rule-based, frontend-only. Each intent: id, category, EN/BM question
 * variations, keywords, EN/BM responses, optional navigation action and
 * quick replies. All answers describe verified existing functionality only.
 *
 * Business rules verified against the codebase:
 *  - Borrowing/lending and Lost & Found are free; borrowing never deducts points.
 *  - Lending reward: 10 points after both return confirmations (sb_lend_points).
 *  - Quick Borrow requires lender approval; both sides confirm handover & return.
 *  - L&F potential matches do not establish ownership; verification flow applies.
 *
 * Navigation actions use only routes that exist in the app:
 *  - lost-found.html (+#claims / #report modules exist as tabs)
 *  - quick-borrow.html (hash routes: #/browse, #/lend, #/listings, #/wishlist, #/post, #/inbox)
 *  - rewards.html, profile.html (+#activity / #notifications), my-pet.html, index.html
 */
"use strict";

(function () {
  if (window.SapeAssistantKnowledge) return;

  // Action button ids understood by the renderer → { label_en, label_bm, href }
  const ACTIONS = {
    open_lf:       { en: "Open Lost & Found",   bm: "Buka Hilang & Dijumpai",   href: "lost-found.html" },
    report_lost:   { en: "Report a Lost Item",  bm: "Laporkan Item Hilang",     href: "lost-found.html" },
    report_found:  { en: "Report a Found Item", bm: "Laporkan Item Dijumpai",   href: "lost-found.html" },
    lf_claims:     { en: "Open Claim Requests", bm: "Buka Permintaan Tuntutan", href: "lost-found.html#claims" },
    open_qb:       { en: "Open Quick Borrow",   bm: "Buka Pinjaman Pantas",     href: "quick-borrow.html#/quickborrow" },
    browse:        { en: "Browse Items",        bm: "Lihat Item",               href: "quick-borrow.html#/browse" },
    lend:          { en: "Lend an Item",        bm: "Pinjamkan Item",           href: "quick-borrow.html#/lend" },
    post_request:  { en: "Post a Request",      bm: "Hantar Permintaan",        href: "quick-borrow.html#/post" },
    my_listings:   { en: "Open My Activity",    bm: "Buka Aktiviti Saya",       href: "quick-borrow.html#/listings" },
    open_inbox:    { en: "Open Messages",       bm: "Buka Mesej",               href: "quick-borrow.html#/inbox" },
    wishlist:      { en: "Open Wishlist",       bm: "Buka Senarai Idaman",      href: "quick-borrow.html#/wishlist" },
    open_rewards:  { en: "Explore Rewards",     bm: "Lihat Ganjaran",           href: "rewards.html" },
    checkin:       { en: "Daily Check-in",      bm: "Daftar Masuk Harian",      href: "rewards.html" },
    open_profile:  { en: "Open Profile",        bm: "Buka Profil",              href: "profile.html" },
    my_activity_pf:{ en: "Open My Activity",    bm: "Buka Aktiviti Saya",       href: "profile.html#activity" },
    open_pet:      { en: "Open My Pet",         bm: "Buka Pet Saya",            href: "my-pet.html" },
    home:          { en: "Go to Home",          bm: "Ke Halaman Utama",         href: "index.html" },
  };

  const INTENTS = [
    /* ---------- General ---------- */
    {
      id: "general_what", category: "General", weight: 2,
      q: {
        en: ["what is sapepunya", "what is this website", "about sapepunya", "what does sapepunya do"],
        bm: ["apa itu sapepunya", "apa laman web ini", "tentang sapepunya"],
      },
      k: ["what", "sapepunya", "website", "platform", "about"],
      a: {
        en: "SapePunya is a campus mutual-aid platform for UUM students. You can report lost and found items in Lost & Found, borrow or lend everyday items for free in Smart Borrowing, and earn reward points along the way.",
        bm: "SapePunya ialah platform bantu-membantu kampus untuk pelajar UUM. Anda boleh laporkan item hilang atau dijumpai di Hilang & Dijumpai, pinjam atau pinjamkan item secara percuma di Pinjaman Pintar, dan kumpul mata ganjaran.",
      },
      actions: ["open_lf", "browse", "open_rewards"],
      qr: { en: ["How do I get started?", "What features are available?"],
             bm: ["Bagaimana cara mula?", "Apakah ciri yang tersedia?"] },
    },
    {
      id: "general_who", category: "General", weight: 1.5,
      q: {
        en: ["who can use sapepunya", "is it for students only", "who can join"],
        bm: ["siapa boleh guna sapepunya", "untuk pelajar sahaja ke", "siapa boleh sertai"],
      },
      k: ["who", "use", "student", "join", "eligib"],
      a: {
        en: "SapePunya is built for UUM students. Sign in with your university email (e.g. you@student.uum.edu.my) to access your profile, borrowing activity and rewards.",
        bm: "SapePunya dibina untuk pelajar UUM. Log masuk dengan email universiti anda (cth. you@student.uum.edu.my) untuk akses profil, aktiviti pinjaman dan ganjaran.",
      },
      actions: ["open_profile"],
    },
    {
      id: "general_free", category: "General", weight: 2,
      q: {
        en: ["is sapepunya free", "does it cost money", "any fees", "is there a charge", "need to pay"],
        bm: ["adakah sapepunya percuma", "perlu bayar ke", "ada yuran ke", "perlu bayar"],
      },
      k: ["free", "cost", "money", "fee", "charge", "pay", "bayar", "percuma"],
      a: {
        en: "Yes — everything on SapePunya is free. Lost & Found reports, borrowing and lending never involve money, deposits or point deductions. Reward points are only used for redeeming rewards, never for borrowing.",
        bm: "Ya — semua di SapePunya adalah percuma. Laporan Hilang & Dijumpai, pinjaman dan peminjaman tidak melibatkan wang, deposit atau potongan mata. Mata ganjaran hanya untuk penebusan ganjaran.",
      },
      qr: { en: ["Does borrowing cost points?", "How do I earn points?"],
             bm: ["Adakah pinjaman guna mata?", "Bagaimana kumpul mata?"] },
    },
    {
      id: "general_start", category: "General", weight: 1.5,
      q: {
        en: ["how do i get started", "how to start using", "first steps", "beginner guide", "how to use this site"],
        bm: ["bagaimana cara mula", "macam mana nak mula", "langkah pertama"],
      },
      k: ["start", "get started", "begin", "first", "mula"],
      a: {
        en: "Start by signing in with your university email, then explore the two main modules: Lost & Found to report or search for items, and Smart Borrowing to browse items, lend yours, or post a request. Open the floating chat button any time for module chats.",
        bm: "Mula dengan log masuk email universiti, kemudian teroka dua modul utama: Hilang & Dijumpai untuk laporan item, dan Pinjaman Pintar untuk melihat item, meminjamkan, atau hantar permintaan.",
      },
      actions: ["open_lf", "browse", "home"],
    },
    {
      id: "general_features", category: "General", weight: 1.5,
      q: {
        en: ["what features are available", "what can i do here", "what modules exist", "list of features"],
        bm: ["apakah ciri yang tersedia", "apa yang boleh saya buat", "senarai ciri"],
      },
      k: ["features", "modules", "available", "ciri"],
      a: {
        en: "SapePunya has six main areas: Lost & Found (report/search/claim items), Smart Borrowing (browse, Quick Borrow, lend, wishlist, requests), Rewards (check-in, vouchers, points), Profile, My Pet, and this assistant. The floating chat button links you to module chats too.",
        bm: "SapePunya mempunyai enam bahagian utama: Hilang & Dijumpai, Pinjaman Pintar (termasuk Pinjaman Pantas), Ganjaran, Profil, Pet Saya, dan pembantu ini.",
      },
      actions: ["open_lf", "browse", "open_rewards"],
    },
    {
      id: "general_assistant", category: "General", weight: 1.5,
      q: {
        en: ["how does the assistant work", "what can you do", "are you a real ai", "how do you answer"],
        bm: ["bagaimana pembantu berfungsi", "apa yang anda boleh buat", "adakah anda ai sebenar"],
      },
      k: ["assistant", "how", "work", "real", "ai", "bot"],
      a: {
        en: "I'm Sape Assistant, an automated FAQ helper — not a general AI. I match your question against a knowledge base about SapePunya's real features and give guided answers with helpful navigation buttons. I can't perform actions like approving requests for you.",
        bm: "Saya Sape Assistant, pembantu FAQ automatik — bukan AI umum. Saya padankan soalan anda dengan pangkalan pengetahuan tentang ciri sebenar SapePunya dan beri jawapan dengan butang navigasi. Saya tidak boleh lakukan tindakan seperti meluluskan permintaan.",
      },
      qr: { en: ["What features are available?", "How do I earn points?"],
             bm: ["Apakah ciri yang tersedia?", "Bagaimana kumpul mata?"] },
    },

    /* ---------- Lost & Found ---------- */
    {
      id: "lf_report_lost", category: "Lost & Found", weight: 3,
      q: {
        en: ["i lost an item", "i lost my", "lost my water bottle", "my bottle is missing", "where can i report my lost", "report a lost item", "how to report lost", "something went missing", "lost item report", "report missing"],
        bm: ["saya kehilangan", "hilang botol air", "botol saya hilang", "cara laporkan item hilang", "lapor barang hilang", "barang saya hilang"],
      },
      k: ["lost", "missing", "hilang", "report", "lapor", "gone"],
      a: {
        en: "I'm sorry to hear that! Open Lost & Found and use Report Lost. Describe the item — colour, brand, model, where and when you last saw it — and add a photo if you have one. Your report becomes searchable, and the demo matcher can flag potential matches with found items.",
        bm: "Maaf mendengar itu! Buka Hilang & Dijumpai dan gunakan Lapor Hilang. Nyatakan butiran item — warna, jenama, model, lokasi dan masa terakhir dilihat — dan tambah foto jika ada. Laporan anda jadi boleh dicari dan pemadan boleh menandakan padanan.",
      },
      actions: ["report_lost"],
      qr: { en: ["How do potential matches work?", "How do I claim an item?"],
             bm: ["Bagaimana padanan berfungsi?", "Bagaimana nak tuntut item?"] },
    },
    {
      id: "lf_report_found", category: "Lost & Found", weight: 3,
      q: {
        en: ["i found an item", "i found someone's", "found a wallet", "found item", "how to report found", "report a found item", "someone left", "picked up"],
        bm: ["saya jumpa", "jumpa dompet", "cara laporkan item dijumpai", "lapor barang dijumpai", "barang dijumpai"],
      },
      k: ["found", "jumpa", "dijumpai", "picked", "found something"],
      a: {
        en: "Great job! Post a found-item report in Lost & Found with the item's general description and where you found it. Keep unique identifying details (like engravings) private — they're used later to verify the real owner's claim.",
        bm: "Bagus! Hantar laporan item dijumpai di Hilang & Dijumpai dengan penerangan umum dan lokasi jumpaan. Simpan butiran unik (seperti ukiran) sebagai rahsia — ia digunakan untuk mengesahkan tuntutan pemilik sebenar.",
      },
      actions: ["report_found"],
      qr: { en: ["How does ownership verification work?"],
             bm: ["Bagaimana pengesahan pemilik berfungsi?"] },
    },
    {
      id: "lf_search", category: "Lost & Found", weight: 2,
      q: {
        en: ["how to search for missing items", "search lost items", "look for my item", "check found items", "browse lost and found"],
        bm: ["cara cari item hilang", "cari barang hilang", "semak item dijumpai"],
      },
      k: ["search", "find", "cari", "browse", "look"],
      a: {
        en: "In Lost & Found, open the Browse Items tab. You can search by item name, filter by category (lost/found), and sort by report date. Every report card is a flip card — tap it for full details like location and collection point.",
        bm: "Di Hilang & Dijumpai, buka tab Lihat Item. Cari mengikut nama item, tapis mengikut kategori (hilang/dijumpai), dan susun ikut tarikh laporan. Setiap kad boleh diklik untuk butiran penuh seperti lokasi dan titik kutipan.",
      },
      actions: ["open_lf"],
    },
    {
      id: "lf_photo", category: "Lost & Found", weight: 1.5,
      q: {
        en: ["how to upload an item photo", "add photo to report", "attach picture"],
        bm: ["cara muat naik foto item", "tambah foto laporan", "lampir gambar"],
      },
      k: ["photo", "upload", "picture", "gambar", "foto", "attach"],
      a: {
        en: "When filling the Report Lost or Report Found form, use the photo upload area to attach one image of the item. It helps the demo matcher and makes your report easier to recognise.",
        bm: "Semasa mengisi borang Lapor Hilang atau Lapor Dijumpai, gunakan kawasan muat naik foto untuk lampirkan satu gambar item. Ia membantu pemadan dan memudahkan laporan anda dikenali.",
      },
      actions: ["open_lf"],
    },
    {
      id: "lf_matches", category: "Lost & Found", weight: 2.5,
      q: {
        en: ["how do potential matches work", "what is a potential match", "matching score meaning", "how does matching work", "ai match"],
        bm: ["bagaimana padanan berfungsi", "apa itu padanan berpotensi", "maksud skor padanan"],
      },
      k: ["match", "matching", "score", "padanan", "potential", "ai"],
      a: {
        en: "The demo matcher compares lost and found reports on colour, category and location, and flags potential matches with a similarity percentage. A match is only a lead — it does not prove ownership. The real owner must complete the verification process before any handover.",
        bm: "Pemadan demo membandingkan laporan hilang dan dijumpai berdasarkan warna, kategori dan lokasi, lalu menandakan padanan dengan peratusan persamaan. Padanan hanya petunjuk — ia tidak membuktikan pemilikan. Pemilik sebenar mesti lengkapkan proses pengesahan.",
      },
      actions: ["open_lf"],
      qr: { en: ["How does ownership verification work?", "How do I claim an item?"],
             bm: ["Bagaimana pengesahan pemilik berfungsi?", "Bagaimana nak tuntut item?"] },
    },
    {
      id: "lf_claim", category: "Lost & Found", weight: 2.5,
      q: {
        en: ["how do i claim an item", "claim a found item", "claim process", "get my item back", "how do i claim it", "claim my item"],
        bm: ["bagaimana nak tuntut item", "tuntut barang dijumpai", "proses tuntutan", "nak ambil balik barang"],
      },
      k: ["claim", "tuntut", "get back", "recover"],
      a: {
        en: "When you see your item in a potential match or found report, open Claim Requests and submit a claim. Describe unique identifying details only the owner would know — the finder verifies them before the item is marked ready for collection.",
        bm: "Bila andajumpa item anda dalam padanan atau laporan dijumpai, buka Permintaan Tuntutan dan hantar tuntutan. Nyatakan butiran unik yang hanya pemilik tahu — pemberi mengesahkannya sebelum item ditanda sedia untuk kutipan.",
      },
      actions: ["lf_claims"],
      qr: { en: ["How does ownership verification work?"],
             bm: ["Bagaimana pengesahan pemilik berfungsi?"] },
    },
    {
      id: "lf_verify", category: "Lost & Found", weight: 2,
      q: {
        en: ["how does ownership verification work", "verify ownership", "ownership check", "prove it is mine"],
        bm: ["bagaimana pengesahan pemilik berfungsi", "sahkan pemilikan", "buktikan ia milik saya"],
      },
      k: ["verify", "verification", "ownership", "prove", "pengesahan", "pemilik"],
      a: {
        en: "The finder checks the claimant's identifying details (like marks or contents) against the item. Only after the finder confirms does the status move to Ready for Collection. This keeps found items safe and prevents false claims.",
        bm: "Pemberi menyemak butiran pengakuan (seperti tanda atau kandungan) dengan item. Selepas pemberi mengesahkan sahaja status bertukar ke Sedia untuk Kutipan. Ini menjaga keselamatan item dan menghalang tuntutan palsu.",
      },
      actions: ["lf_claims"],
    },
    {
      id: "lf_contact", category: "Lost & Found", weight: 1.5,
      q: {
        en: ["how to contact the finder", "contact the person who found", "message the finder", "talk to reporter"],
        bm: ["cara hubungi pemberi", "hubungi penemu", "mesej kepada pelapor"],
      },
      k: ["contact", "message", "finder", "hubungi", "mesej", "chat"],
      a: {
        en: "Use the floating chat button and choose Lost & Found — it opens the Lost & Found chat where you can discuss items with the reporter directly.",
        bm: "Gunakan butang sembang terapung dan pilih Hilang & Dijumpai — ia membuka sembang Hilang & Dijumpai untuk berbincang terus dengan pelapor.",
      },
      actions: ["lf_claims"],
    },
    {
      id: "lf_nomatch", category: "Lost & Found", weight: 1.5,
      q: {
        en: ["what to do if no match is found", "no matches yet", "nobody found my item", "still missing"],
        bm: ["apa perlu buat jika tiada padanan", "tiada padanan", "barang masih hilang"],
      },
      k: ["no match", "nothing", "still missing", "tiada padanan", "waiting"],
      a: {
        en: "Keep your lost report active — new found reports are matched automatically as they come in. Meanwhile, try Browse Items with different keywords, or ask in the Lost & Found chat in case someone handed it in without filing a report.",
        bm: "Pastikan laporan hilang anda kekal aktif — laporan dijumpai baharu akan dipadan secara automatik. Sementara itu, cuba Lihat Item dengan kata kunci lain, atau tanya dalam sembang Hilang & Dijumpai.",
      },
      actions: ["open_lf"],
    },
    {
      id: "lf_confirm_return", category: "Lost & Found", weight: 1.5,
      q: {
        en: ["how to confirm the return of a lost item", "confirm item returned", "mark item as returned", "close my lost report", "return a lost item", "return my lost item", "lost item returned"],
        bm: ["cara sahkan pemulangan item hilang", "sahkan item dipulangkan", "tanda item dipulangkan", "pulangkan item hilang"],
      },
      k: ["confirm", "return", "returned", "close", "sahkan", "pulang", "lost"],
      a: {
        en: "Once you physically get your item back, open your report or the claim record and use the mark-as-returned / mark-collected action. The report status moves through Verified → Ready for Collection → Returned, and the demo history is updated.",
        bm: "Selepas anda terima item secara fizikal, buka laporan atau rekod tuntutan dan gunakan tindakan tanda-dipulangkan / tanda-dikutip. Status laporan bergerak melalui Disahkan → Sedia untuk Kutipan → Dipulangkan.",
      },
      actions: ["lf_claims"],
    },

    /* ---------- Smart Borrowing ---------- */
    {
      id: "sb_borrow_how", category: "Smart Borrowing", weight: 3,
      q: {
        en: ["how to borrow an item", "i need to borrow something", "how do i borrow", "borrow process", "how to borrow", "how to borow an item", "how to borrow item"],
        bm: ["cara pinjam item", "saya nak pinjam", "bagaimana nak pinjam", "proses pinjam"],
      },
      k: ["borrow", "pinjam", "loan", "take"],
      a: {
        en: "Open Smart Borrowing → Browse Items, pick a card and tap Borrow. Choose your collection date and location, then send the request. The lender must accept before you can collect. You'll see the whole lifecycle under My Activity.",
        bm: "Buka Pinjaman Pintar → Lihat Item, pilih kad dan tekan Pinjam. Pilih tarikh kutipan dan lokasi, kemudian hantar permintaan. Pemberi mesti terima dahulu sebelum anda boleh kutip. Seluruh kitaran boleh dilihat di Aktiviti Saya.",
      },
      actions: ["browse"],
      qr: { en: ["How do I use Quick Borrow?", "Does borrowing cost points?"],
             bm: ["Bagaimana guna Pinjaman Pantas?", "Adakah pinjaman guna mata?"] },
    },
    {
      id: "sb_quickborrow", category: "Smart Borrowing", weight: 2.5,
      q: {
        en: ["how to use quick borrow", "what is quick borrow", "quick borrow", "i need a calculator", "i need something urgently", "urgent borrow", "i forgot my charger", "need an umbrella"],
        bm: ["bagaimana guna pinjaman pantas", "apa itu pinjaman pantas", "saya perlukan kalkulator", "saya perlukan item segera", "nak pinjam calculator", "saya nak pinjam payung", "saya tertinggal pen cas"],
      },
      k: ["quick borrow", "urgent", "urgently", "segera", "quickborrow", "pinjaman pantas", "forgot", "tertinggal"],
      a: {
        en: "Quick Borrow finds available items near your campus location fast. Describe what you need, pick your location and needed time, then Find matches. Results are ranked suggestions — send a request and the lender must still approve before collection.",
        bm: "Pinjaman Pantas mencari item tersedia berhampiran lokasi kampus anda dengan pantas. Nyatakan keperluan, pilih lokasi dan masa, kemudian Cari padanan. Keputusan adalah cadangan — hantar permintaan dan pemberi tetap perlu luluskan sebelum kutipan.",
      },
      actions: ["open_qb"],
    },
    {
      id: "sb_search", category: "Smart Borrowing", weight: 1.5,
      q: {
        en: ["how to search for available items", "find available items", "search items", "can i borrow an umbrella", "is there a charger available"],
        bm: ["cara cari item tersedia", "cari item tersedia", "ada payung tersedia", "ada pen cas tersedia"],
      },
      k: ["search", "available", "tersedia", "find", "cari"],
      a: {
        en: "Use the search bar and filters on Browse Items — category, subcategory, campus area, availability, brand and condition. Available items show a Borrow button; items on loan show Unavailable until returned.",
        bm: "Gunakan bar carian dan penapis di Lihat Item — kategori, subkategori, kawasan kampus, ketersediaan, jenama dan keadaan. Item tersedia tunjukkan butang Pinjam; item sedang dipinjam tunjukkan Tidak Tersedia.",
      },
      actions: ["browse"],
    },
    {
      id: "sb_nearby", category: "Smart Borrowing", weight: 1.5,
      q: {
        en: ["how to find nearby items", "items near me", "closest items", "location filter"],
        bm: ["cara cari item berhampiran", "item dekat saya", "penapis lokasi"],
      },
      k: ["nearby", "near", "location", "berhampiran", "dekat", "close"],
      a: {
        en: "Set the Campus area filter on Browse Items, or choose your current location in Quick Borrow — matches are ranked with your location in mind. Each card shows the exact spot (e.g. INASIS MAS, Library).",
        bm: "Tetapkan penapis Kawasan kampus di Lihat Item, atau pilih lokasi semasa dalam Pinjaman Pantas — padanan diberi ranking mengikut lokasi anda. Setiap kad menunjukkan lokasi tepat (cth. INASIS MAS, Perpustakaan).",
      },
      actions: ["browse", "open_qb"],
    },
    {
      id: "sb_lend", category: "Smart Borrowing", weight: 2.5,
      q: {
        en: ["how do i lend an item", "how to upload a lending item", "lend something", "share my item", "list my item", "how to lend"],
        bm: ["bagaimana nak pinjamkan item", "cara muat naik item pinjaman", "nak pinjamkan barang", "kongsi item saya", "cara pinjamkan"],
      },
      k: ["lend", "upload", "list", "share", "pinjamkan", "kongsi"],
      a: {
        en: "Open Lend an Item, fill in the item details, add photos, set the campus location and maximum borrowing duration, then publish. Your listing appears in Browse Items immediately and others can send you borrowing requests.",
        bm: "Buka Pinjamkan Item, isi butiran, tambah foto, tetapkan lokasi kampus dan tempoh pinjaman maksimum, kemudian terbitkan. Senarai anda terus muncul di Lihat Item dan orang lain boleh hantar permintaan.",
      },
      actions: ["lend"],
      qr: { en: ["When do I earn lending points?"],
             bm: ["Bila saya dapat mata pinjaman?"] },
    },
    {
      id: "sb_post_request", category: "Smart Borrowing", weight: 2,
      q: {
        en: ["how to post a borrowing request", "post a request", "request an item nobody has", "no one is lending", "ask for an item"],
        bm: ["cara hantar permintaan pinjaman", "hantar permintaan", "minta item tiada siapa pinjamkan"],
      },
      k: ["request", "post", "permintaan", "hantar", "ask"],
      a: {
        en: "Go to Post a Request and fill in the item, urgency, needed date, duration and preferred collection location. Owners browsing Community Requests can then offer their item — it's the best route when nothing is listed in Browse.",
        bm: "Pergi ke Hantar Permintaan dan isi item, kecemasan, tarikh diperlukan, tempoh dan lokasi kutipan. Pemilik yang melihat Permintaan Komuniti boleh menawarkan item mereka — cara terbaik bila tiada dalam Lihat Item.",
      },
      actions: ["post_request"],
    },
    {
      id: "sb_accept_reject", category: "Smart Borrowing", weight: 2,
      q: {
        en: ["how to accept or reject a request", "approve a borrow request", "incoming request", "someone wants to borrow"],
        bm: ["cara terima atau tolak permintaan", "luluskan permintaan pinjam", "ada orang nak pinjam"],
      },
      k: ["accept", "reject", "approve", "incoming", "terima", "tolak", "lulus"],
      a: {
        en: "As a lender, open Messages or My Activity to see incoming borrowing requests. Open the request and choose accept or decline — the borrower is notified and, if accepted, you arrange collection from there.",
        bm: "Sebagai pemberi, buka Mesej atau Aktiviti Saya untuk lihat permintaan masuk. Buka permintaan dan pilih terima atau tolak — peminjam diberitahu dan, jika diterima, aturkan kutipan dari situ.",
      },
      actions: ["open_inbox", "my_listings"],
    },
    {
      id: "sb_cancel", category: "Smart Borrowing", weight: 1.5,
      q: {
        en: ["how to cancel a request", "cancel my borrowing", "withdraw request"],
        bm: ["cara batalkan permintaan", "batalkan pinjaman saya", "tarik balik permintaan"],
      },
      k: ["cancel", "withdraw", "batalkan"],
      a: {
        en: "Open My Activity, find the request under the right status, and use its cancel action before collection. Once a transaction is actively borrowed it follows the return flow instead of simple cancellation.",
        bm: "Buka Aktiviti Saya, cari permintaan mengikut status, dan gunakan tindakan batal sebelum kutipan. Selepas item dipinjam secara aktif, ia mengikut aliran pemulangan.",
      },
      actions: ["my_listings"],
    },
    {
      id: "sb_collection", category: "Smart Borrowing", weight: 2,
      q: {
        en: ["how to arrange collection", "where do i pick up", "collection modal", "meet the lender", "handover"],
        bm: ["cara atur kutipan", "di mana nak ambil", "atur penyerahan", "jumpa pemberi"],
      },
      k: ["collection", "pick up", "handover", "kutipan", "penyerahan", "meet"],
      a: {
        en: "After a request is accepted, a collection modal lets you agree on the exact spot and time. Both parties must confirm the physical handover in the app before the item is marked as actively borrowed.",
        bm: "Selepas permintaan diterima, modal kutipan membolehkan anda bersetuju lokasi dan masa tepat. Kedua-dua pihak mesti sahkan penyerahan fizikal dalam aplikasi sebelum item ditanda sedang dipinjam.",
      },
      actions: ["my_listings"],
    },
    {
      id: "sb_handover_confirm", category: "Smart Borrowing", weight: 1.8,
      q: {
        en: ["how to confirm physical handover", "confirm collection", "confirm i received", "mark as borrowed"],
        bm: ["cara sahkan penyerahan", "sahkan kutipan", "sahkan saya terima"],
      },
      k: ["confirm", "handover", "received", "sahkan", "terima"],
      a: {
        en: "Both lender and borrower use the confirm buttons on the transaction card in My Activity. When both sides confirm the handover, the status changes to Currently Borrowed and return deadlines start tracking.",
        bm: "Pemberi dan peminjam gunakan butang pengesahan pada kad transaksi di Aktiviti Saya. Bila kedua-dua pihak sahkan penyerahan, status bertukar ke Sedang Dipinjam dan tarikh pemulangan mula dipantau.",
      },
      actions: ["my_listings"],
    },
    {
      id: "sb_contact", category: "Smart Borrowing", weight: 1.5,
      q: {
        en: ["how to contact a borrower or lender", "message the lender", "chat with borrower"],
        bm: ["cara hubungi peminjam atau pemberi", "mesej pemberi", "sembang dengan peminjam"],
      },
      k: ["contact", "message", "chat", "hubungi", "mesej"],
      a: {
        en: "Use the floating chat button and choose Smart Borrowing — it opens the Module 2 inbox where your borrowing and lending conversations live.",
        bm: "Gunakan butang sembang terapung dan pilih Pinjaman Pintar — ia membuka peti mesej Modul 2 untuk perbualan pinjaman anda.",
      },
      actions: ["open_inbox"],
    },
    {
      id: "sb_extend", category: "Smart Borrowing", weight: 1.8,
      q: {
        en: ["how to extend borrowing duration", "extend my borrowing time", "need more time", "can i extend", "longer loan"],
        bm: ["cara lanjutkan tempoh pinjaman", "lanjut masa pinjaman", "perlukan masa lebih", "boleh lanjut"],
      },
      k: ["extend", "more time", "longer", "lanjut", "tambah masa"],
      a: {
        en: "Message the lender through Smart Borrowing chat and agree on a new return date first. Then update the transaction return details in My Activity so the deadline reflects the agreement. Always settle it before the original due date.",
        bm: "Mesej pemberi melalui sembang Pinjaman Pintar dan bersetuju tarikh pemulangan baharu dahulu. Kemudian kemas kini butiran transaksi di Aktiviti Saya supaya tarikh akhir mencerminkan persetujuan. Selesaikan sebelum tarikh asal.",
      },
      actions: ["open_inbox", "my_listings"],
    },
    {
      id: "sb_return", category: "Smart Borrowing", weight: 2.5,
      q: {
        en: ["how to arrange an item return", "how do i return my borrowed calculator", "return process", "give back the item", "how do i return an item"],
        bm: ["cara atur pemulangan item", "cara pulangkan kalkulator pinjaman", "proses pemulangan", "pulangkan barang", "cara pulang item"],
      },
      k: ["return", "give back", "pulang", "pulangkan"],
      a: {
        en: "Open My Activity, find the transaction under Currently Borrowed, and use the return action to arrange the hand-back. Both parties must confirm the return before the transaction completes — that's also when lending points are awarded.",
        bm: "Buka Aktiviti Saya, cari transaksi di bawah Sedang Dipinjam, dan gunakan tindakan pemulangan untuk aturkan serahan balik. Kedua-dua pihak mesti sahkan pemulangan sebelum transaksi selesai — itulah masa mata pinjaman diberikan.",
      },
      actions: ["my_listings"],
      qr: { en: ["What happens when an item is overdue?"],
             bm: ["Apakah berlaku jika item lewat?"] },
    },
    {
      id: "sb_return_confirm", category: "Smart Borrowing", weight: 1.8,
      q: {
        en: ["how to confirm item return", "confirm return", "both confirm return", "complete transaction"],
        bm: ["cara sahkan pemulangan item", "sahkan pemulangan", "kedua sahkan", "selesaikan transaksi"],
      },
      k: ["confirm", "return", "complete", "sahkan"],
      a: {
        en: "The borrower marks the item returned after hand-back, then the lender confirms receiving it. Once both confirmations are in, the transaction closes as Returned / Completed and the lender's 10-point reward is granted.",
        bm: "Peminjam tanda item dipulangkan selepas serahan, kemudian pemberi sahkan penerimaan. Selepas kedua-dua pengesahan, transaksi tertutup sebagai Dipulangkan dan ganjaran 10 mata pemberi diberikan.",
      },
      actions: ["my_listings"],
    },
    {
      id: "sb_overdue", category: "Smart Borrowing", weight: 2,
      q: {
        en: ["what happens when an item is overdue", "overdue item", "late return", "missed the deadline"],
        bm: ["apakah berlaku jika item lewat", "item lewat", "pulang lewat", "terlebih tarikh"],
      },
      k: ["overdue", "late", "deadline", "lewat", "terlambat"],
      a: {
        en: "The app tracks return deadlines and flags transactions as Return Pending or Overdue in My Activity. If you're running late, contact the lender early and agree on an extension — there are no automatic fines, but timely returns keep your reputation healthy.",
        bm: "Aplikasi memantau tarikh pemulangan dan menanda transaksi sebagai Menunggu Pulang atau Lewat di Aktiviti Saya. Jika lewat, hubungi pemberi awal dan bersetuju lanjutan — tiada denda automatik, tetapi pemulangan tepat masa menjaga reputasi anda.",
      },
      actions: ["my_listings", "open_inbox"],
    },
    {
      id: "sb_issue", category: "Smart Borrowing", weight: 1.5,
      q: {
        en: ["how to report a borrowing issue", "item is damaged", "problem with lender", "report problem"],
        bm: ["cara laporkan masalah pinjaman", "item rosak", "masalah dengan pemberi", "lapor masalah"],
      },
      k: ["report issue", "problem", "damage", "rosak", "masalah"],
      a: {
        en: "If something goes wrong in a transaction, use the report option on the transaction record in My Activity. Reports are stored as private demonstration records for this demo build — no administrator is notified.",
        bm: "Jika ada masalah dalam transaksi, gunakan pilihan laporan pada rekod transaksi di Aktiviti Saya. Laporan disimpan sebagai rekod demonstrasi peribadi untuk binaan demo ini — tiada pentadbir diberitahu.",
      },
      actions: ["my_listings"],
    },
    {
      id: "sb_availability", category: "Smart Borrowing", weight: 1.5,
      q: {
        en: ["how to manage item availability", "hide my listing", "make item unavailable", "pause my listing", "remove listing"],
        bm: ["cara urus ketersediaan item", "sembunyikan senarai", "tanda tidak tersedia", "buang senarai"],
      },
      k: ["availability", "unavailable", "hide", "remove", "manage", "tersedia", "buang"],
      a: {
        en: "Your listings are managed from My Listings (inside My Activity). You can edit details or delete a listing entirely — while it's on loan its card automatically shows On loan / Unavailable in Browse.",
        bm: "Senarai anda diurus dari Senarai Saya (dalam Aktiviti Saya). Anda boleh sunting butiran atau buang senarai sepenuhnya — semasa dipinjam, kadnya automatik tunjukkan Sedang Dipinjam / Tidak Tersedia.",
      },
      actions: ["my_listings"],
    },
    {
      id: "sb_wishlist", category: "Smart Borrowing", weight: 1.8,
      q: {
        en: ["how to use the wishlist", "what is the wishlist", "save items", "heart button"],
        bm: ["bagaimana guna senarai idaman", "apa itu senarai idaman", "simpan item", "butang hati"],
      },
      k: ["wishlist", "wish", "save", "heart", "hati", "idaman"],
      a: {
        en: "Tap the heart on any item card to save it to your Wishlist. Saving never reserves the item — anyone can still borrow it. Open the Wishlist tab to see all your saved cards in one place.",
        bm: "Tekan hati pada mana-mana kad untuk simpan ke Senarai Idaman. Menyimpan tidak menempah item — orang lain masih boleh pinjam. Buka tab Senarai Idaman untuk lihat semua kad simpanan.",
      },
      actions: ["wishlist"],
    },
    {
      id: "sb_history", category: "Smart Borrowing", weight: 1.5,
      q: {
        en: ["how to access borrowing and lending history", "my past transactions", "transaction history", "my activity"],
        bm: ["cara akses sejarah pinjaman", "transaksi lepas", "sejarah transaksi", "aktiviti saya"],
      },
      k: ["history", "past", "activity", "sejarah", "aktiviti"],
      a: {
        en: "My Activity groups everything: My Borrowing, My Lending and My Listings, with status filters like Pending, Accepted, Currently Borrowed, Overdue and Returned / Completed. Your Profile's My Activity tab shows a summary dashboard too.",
        bm: "Aktiviti Saya mengumpulkan segalanya: Pinjaman Saya, Pemberian Saya dan Senarai Saya, dengan penapis status seperti Menunggu, Diterima, Sedang Dipinjam, Lewat dan Dipulangkan. Profil juga ada ringkasan Aktiviti Saya.",
      },
      actions: ["my_listings", "my_activity_pf"],
    },

    /* ---------- Rewards ---------- */
    {
      id: "rw_earn", category: "Rewards", weight: 2.5,
      q: {
        en: ["how do i earn points", "earn reward points", "how to get points", "collect points"],
        bm: ["bagaimana kumpul mata", "kumpul mata ganjaran", "cara dapat mata"],
      },
      k: ["earn", "points", "mata", "reward", "collect", "kumpul"],
      a: {
        en: "You can earn points through eligible activities: completing a lending transaction (+10 points after both return confirmations), daily check-ins and reward games like the spin wheel and scratch card on the Rewards page.",
        bm: "Anda boleh kumpul mata melalui aktiviti layak: melengkapkan transaksi pinjaman (+10 mata selepas kedua-dua pengesahan pemulangan), daftar masuk harian dan permainan ganjaran seperti roda dan kad gores di halaman Ganjaran.",
      },
      actions: ["open_rewards"],
      qr: { en: ["How do I redeem vouchers?", "Does borrowing cost points?"],
             bm: ["Bagaimana tebus vaucer?", "Adakah pinjaman guna mata?"] },
    },
    {
      id: "rw_borrow_cost", category: "Rewards", weight: 3,
      q: {
        en: ["does borrowing cost points", "do i need points to borrow", "borrow deduct points", "points for borrowing", "is it free to borrow"],
        bm: ["adakah pinjaman guna mata", "perlu mata untuk pinjam", "pinjam potong mata", "percuma pinjam"],
      },
      k: ["borrow", "cost", "points", "deduct", "free"],
      a: {
        en: "No! Borrowing on SapePunya is completely free. You do not need to spend reward points or pay any deposit. Points are only used for reward redemption on the Rewards page.",
        bm: "Tidak! Pinjaman di SapePunya sepenuhnya percuma. Anda tidak perlu guna mata ganjaran atau bayar deposit. Mata hanya untuk penebusan ganjaran di halaman Ganjaran.",
      },
      qr: { en: ["How do I earn points?"],
             bm: ["Bagaimana kumpul mata?"] },
    },
    {
      id: "rw_checkin", category: "Rewards", weight: 2,
      q: {
        en: ["how do i claim daily rewards", "daily check-in", "check in reward", "how to claim daily check-in rewards", "streak"],
        bm: ["bagaimana dapat ganjaran harian", "daftar masuk harian", "ganjaran harian", "streak"],
      },
      k: ["check", "daily", "checkin", "streak", "harian", "daftar"],
      a: {
        en: "Open Rewards → Daily Check-in and press the Check in button once per day. Your streak builds across the stamp card, and consecutive days keep the streak bonus going.",
        bm: "Buka Ganjaran → Daftar Masuk Harian dan tekan butang Daftar masuk sekali sehari. Rentak anda terbina pada kad setem, dan hari berturut-turut mengekalkan bonus rentak.",
      },
      actions: ["checkin"],
    },
    {
      id: "rw_invite", category: "Rewards", weight: 1.5,
      q: {
        en: ["how do i invite friends", "invite friends reward", "referral"],
        bm: ["cara jemput rakan", "ganjaran jemput rakan", "rujukan"],
      },
      k: ["invite", "friends", "referral", "jemput", "rakan"],
      a: {
        en: "On the Rewards page there's an Invite Friends card — open it to get your invite flow. Invite-based points are part of the Rewards demo.",
        bm: "Di halaman Ganjaran ada kad Jemput Rakan — buka untuk mula aliran jemputan. Mata jemputan sebahagian daripada demo Ganjaran.",
      },
      actions: ["open_rewards"],
    },
    {
      id: "rw_voucher", category: "Rewards", weight: 2.5,
      q: {
        en: ["how do i redeem vouchers", "redeem a voucher", "voucher store", "exchange points for voucher", "how do i redeem rewards"],
        bm: ["cara tebus vaucer", "tebus vaucer", "kedai vaucer", "tukar mata kepada vaucer", "cara tebus ganjaran"],
      },
      k: ["redeem", "voucher", "exchange", "tebus", "vaucer", "store"],
      a: {
        en: "Open Rewards → Voucher Store, pick a voucher and press Redeem if you have enough points. Redeemed vouchers appear under My Rewards with their status (active, used or past).",
        bm: "Buka Ganjaran → Kedai Vaucer, pilih vaucer dan tekan Tebus jika mata cukup. Vaucer ditebus muncul di Ganjaran Saya dengan status (aktif, digunakan atau lepas).",
      },
      actions: ["open_rewards"],
      qr: { en: ["How do I earn points?"],
             bm: ["Bagaimana kumpul mata?"] },
    },
    {
      id: "rw_merch", category: "Rewards", weight: 1.5,
      q: {
        en: ["how to redeem merchandise", "merchandise tote bag", "physical rewards", "merch"],
        bm: ["cara tebus barang cenderamata", "beg tote", "ganjaran fizikal", "cenderamata"],
      },
      k: ["merchandise", "merch", "tote", "physical", "cenderamata"],
      a: {
        en: "Merchandise items like the Campus Merchandise Tote Bag appear in the Voucher Store with their point price. Redeem them the same way as vouchers — your Profile shows progress toward the next merchandise goal.",
        bm: "Barang seperti Beg Tote Kampus muncul di Kedai Vaucer dengan harga mata. Tebus seperti vaucer — Profil menunjukkan kemajuan ke gcedok merch seterusnya.",
      },
      actions: ["open_rewards", "open_profile"],
    },
    {
      id: "rw_balance", category: "Rewards", weight: 1.5,
      q: {
        en: ["how to check points balance", "my points", "points balance", "how many points do i have"],
        bm: ["cara semak baki mata", "mata saya", "baki mata", "berapa mata saya"],
      },
      k: ["balance", "points", "check", "baki", "berapa"],
      a: {
        en: "Your points balance shows in the header (★ chip) and at the top of the Rewards page. The Points History tab lists every earn and redeem entry.",
        bm: "Baki mata dipaparkan di pengepala (cip ★) dan di atas halaman Ganjaran. Tab Sejarah Mata menyenaraikan setiap kumpulan dan tebusan.",
      },
      actions: ["open_rewards"],
    },
    {
      id: "rw_history", category: "Rewards", weight: 1.2,
      q: {
        en: ["how to view reward history", "points history", "past redemptions"],
        bm: ["cara lihat sejarah ganjaran", "sejarah mata", "tebusan lepas"],
      },
      k: ["history", "reward", "past", "sejarah"],
      a: {
        en: "Rewards → Points History lists all point movements, searchable by keyword. My Rewards groups vouchers by Active, Used and Past.",
        bm: "Ganjaran → Sejarah Mata menyenaraikan semua pergerakan mata, boleh dicari. Ganjaran Saya kumpulkan vaucer mengikut Aktif, Digunakan dan Lepas.",
      },
      actions: ["open_rewards"],
    },
    {
      id: "rw_when_lend", category: "Rewards", weight: 2,
      q: {
        en: ["when are lending rewards awarded", "when do i get lending points", "10 points when"],
        bm: ["bila ganjaran pinjaman diberi", "bila dapat mata pinjaman", "10 mata bila"],
      },
      k: ["when", "lending", "award", "bila", "10"],
      a: {
        en: "The 10-point lending reward is granted when a transaction fully completes — that means both the lender and borrower have confirmed the item return. Partial handover alone doesn't award it.",
        bm: "Ganjaran 10 mata diberikan bila transaksi selesai sepenuhnya — iaitu pemberi dan peminjam telah sahkan pemulangan item. Penyerahan sahaja tidak memberikannya.",
      },
      actions: ["my_listings", "open_rewards"],
    },
    {
      id: "rw_games", category: "Rewards", weight: 1.5,
      q: {
        en: ["how do daily reward games work", "spin wheel", "scratch card", "games"],
        bm: ["bagaimana permainan ganjaran berfungsi", "roda", "kad gores", "permainan"],
      },
      k: ["spin", "wheel", "scratch", "game", "roda", "gores"],
      a: {
        en: "The Rewards page includes a daily spin wheel and a scratch card — one free play each per day, with random point prizes. They sit next to the stamp-card check-in.",
        bm: "Halaman Ganjaran ada roda harian dan kad gores — satu permainan percuma setiap satu hari, dengan hadiah mata rawak. Ia bersebelahan kad setem.",
      },
      actions: ["open_rewards"],
    },

    /* ---------- Profile / My Pet ---------- */
    {
      id: "pf_update", category: "Profile", weight: 1.8,
      q: {
        en: ["how to update profile information", "edit my profile", "change my name", "update display name"],
        bm: ["cara kemas kini maklumat profil", "sunting profil", "tukar nama"],
      },
      k: ["update", "profile", "edit", "name", "profil", "sunting"],
      a: {
        en: "Open Profile → Account and use Edit profile to change your display name, faculty and other details. Changes are stored for your demo account.",
        bm: "Buka Profil → Akaun dan gunakan Sunting profil untuk ubah nama paparan, fakulti dan butiran lain. Perubahan disimpan untuk akaun demo anda.",
      },
      actions: ["open_profile"],
    },
    {
      id: "pf_location", category: "Profile", weight: 1.5,
      q: {
        en: ["how to change campus location", "set my campus area", "location setting"],
        bm: ["cara tukar lokasi kampus", "tetap kawasan kampus", "tetapan lokasi"],
      },
      k: ["campus", "location", "area", "lokasi", "kawasan"],
      a: {
        en: "In Profile → Account, use Edit profile to set your preferred campus area. Location also appears in borrowing forms and filters across Smart Borrowing.",
        bm: "Di Profil → Akaun, gunakan Sunting profil untuk tetapkan kawasan kampus pilihan. Lokasi juga muncul dalam borang dan penapis pinjaman.",
      },
      actions: ["open_profile"],
    },
    {
      id: "pf_language", category: "Profile", weight: 1.8,
      q: {
        en: ["how to change language", "switch to malay", "english or bm", "bahasa melayu"],
        bm: ["cara tukar bahasa", "tukar ke inggeris", "bahasa melayu atau inggeris"],
      },
      k: ["language", "bm", "english", "malay", "bahasa", "translate"],
      a: {
        en: "Use the EN / BM switch in the top header — it changes the whole site instantly and remembers your choice. This assistant answers in the selected language too.",
        bm: "Gunakan suis EN / BM di pengepala atas — ia menukar seluruh laman serta-merta dan mengingati pilihan anda. Pembantu ini juga menjawab dalam bahasa yang dipilih.",
      },
    },
    {
      id: "pf_theme", category: "Profile", weight: 1.5,
      q: {
        en: ["how to switch between light and dark mode", "dark mode", "light mode", "theme"],
        bm: ["cara tukar mod gelap", "mod gelap", "mod cerah", "tema"],
      },
      k: ["dark", "light", "mode", "theme", "gelap", "cerah", "tema"],
      a: {
        en: "Tap the ☀️ / 🌙 toggle in the top header. The whole site — including this assistant — switches between light and dark themes and remembers your preference.",
        bm: "Tekan suis ☀️ / 🌙 di pengepala atas. Seluruh laman — termasuk pembantu ini — bertukar antara tema cerah dan gelap serta mengingati pilihan anda.",
      },
    },
    {
      id: "pf_pet", category: "My Pet", weight: 2,
      q: {
        en: ["how does the my pet feature work", "my pet", "virtual pet", "feed my pet", "pet points"],
        bm: ["bagaimana ciri pet saya berfungsi", "pet saya", "haiwan maya", "beri makan pet"],
      },
      k: ["pet", "my pet", "virtual", "feed", "haiwan"],
      a: {
        en: "My Pet is a virtual companion that grows with your SapePunya activity. Open My Pet from the profile tabs to see your pet, interact with it and follow pet-related activities like feeding.",
        bm: "Pet Saya ialah rakan maya yang membesar dengan aktiviti SapePunya anda. Buka Pet Saya dari tab profil untuk lihat pet, berinteraksi dan ikuti aktiviti seperti memberi makan.",
      },
      actions: ["open_pet"],
    },
    {
      id: "pf_pet_activities", category: "My Pet", weight: 1.2,
      q: {
        en: ["how to access pet activities", "pet games", "pet shop"],
        bm: ["cara akses aktiviti pet", "permainan pet", "kedai pet"],
      },
      k: ["pet activities", "pet shop", "pet game"],
      a: {
        en: "Pet activities live inside the My Pet page — check the tabs there for interactions available in this demo build.",
        bm: "Aktiviti pet berada dalam halaman Pet Saya — semak tab di sana untuk interaksi yang tersedia dalam binaan demo ini.",
      },
      actions: ["open_pet"],
    },

    /* ---------- Conversation ---------- */
    {
      id: "conv_greeting", category: "Conversation", weight: 2.2,
      q: {
        en: ["hello", "hi", "hey", "good morning", "good evening", "halo", "hai"],
        bm: ["hello", "hai", "selamat pagi", "selamat petang", "apa khabar"],
      },
      k: ["hello", "hi", "hey", "hai", "morning"],
      a: {
        en: "Hello! 👋 I'm Sape Assistant. Ask me anything about lost items, borrowing, lending, rewards or your account — or tap one of the quick replies below.",
        bm: "Helo! 👋 Saya Sape Assistant. Tanya apa saja tentang item hilang, pinjaman, ganjaran atau akaun anda — atau tekan balasan pantas di bawah.",
      },
      qr: { en: ["I lost an item", "I need to borrow something", "How do I earn points?"],
             bm: ["Saya hilang item", "Saya nak pinjam", "Bagaimana kumpul mata?"] },
    },
    {
      id: "conv_thanks", category: "Conversation", weight: 1.8,
      q: {
        en: ["thank you", "thanks", "thx", "appreciate"],
        bm: ["terima kasih", "makasih", "thank you"],
      },
      k: ["thank", "thanks", "terima kasih"],
      a: {
        en: "You're welcome! Happy to help anytime. Good luck with your campus adventures! 🎉",
        bm: "Sama-sama! Sedia membantu bila-bila masa. Semoga berjaya dengan aktiviti kampus anda! 🎉",
      },
    },
    {
      id: "conv_bye", category: "Conversation", weight: 1.5,
      q: {
        en: ["bye", "goodbye", "see you", "good night"],
        bm: ["selamat tinggal", "bye", "jumpa lagi"],
      },
      k: ["bye", "goodbye", "tinggal", "jumpa"],
      a: {
        en: "Goodbye! The floating chat button is always here if you need me again. 👋",
        bm: "Selamat tinggal! Butang sembang terapung sentiasa di sini jika anda perlukan saya lagi. 👋",
      },
    },
    {
      id: "conv_help", category: "Conversation", weight: 2,
      q: {
        en: ["what can you help me with", "help me", "i need help", "options"],
        bm: ["apa yang boleh anda bantu", "bantu saya", "perlukan bantuan"],
      },
      k: ["help", "assist", "bantu"],
      a: {
        en: "I can help with: reporting lost or found items, borrowing and lending items, requests, rewards and points, your profile, and My Pet. What would you like to explore?",
        bm: "Saya boleh bantu dengan: laporan item hilang atau dijumpai, pinjaman, permintaan, ganjaran dan mata, profil anda, dan Pet Saya. Apa yang anda ingin tahu?",
      },
      qr: { en: ["I lost an item", "I found an item", "I need to borrow something", "How do I earn points?"],
             bm: ["Saya hilang item", "Saya jumpa item", "Saya nak pinjam", "Bagaimana kumpul mata?"] },
    },
    {
      id: "conv_restart", category: "Conversation", weight: 1.2,
      q: {
        en: ["restart conversation", "start over", "reset chat", "clear"],
        bm: ["mula semula", "reset sembang", "kosongkan"],
      },
      k: ["restart", "start over", "reset", "clear", "mula semula"],
      a: {
        en: "Sure — press the Clear conversation button (broom icon) at the top of this chat to start fresh anytime.",
        bm: "Baik — tekan butang Kosongkan perbualan (ikon penyapu) di atas sembang ini untuk mula baharu bila-bila masa.",
      },
    },
  ];

  // Chinese / mixed-language recognition (small set): respond in current site language
  const ZH_HINTS = [
    { re: /丢|遗失|失物/, intent: "lf_report_lost" },
    { re: /捡到|拾获|找到了/, intent: "lf_report_found" },
    { re: /借|借用/, intent: "sb_borrow_how" },
    { re: /积分|点数|奖励/, intent: "rw_earn" },
    { re: /你好|您好|嗨/, intent: "conv_greeting" },
  ];

  window.SapeAssistantKnowledge = { INTENTS, ACTIONS, ZH_HINTS };
})();
