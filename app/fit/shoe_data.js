/* My Ihsan 0.8.52 (owner spec "Footwear app — complete feature specification"): the data behind Exercise › Travel › 👟 Footwear.
   CATS: what the shoes are for (D01). Each has a type, what to look for and what to skip, and its own quick questions (Q).
   An answer adds look-for / skip lines, can change the type and adds search words. COND: conditions that combine with any use.
   CARE: material care (O06). MAT: the materials and construction guide (D04). All text is [Malay, English]. */
(function(){
"use strict";
// option: [value, icon, ms, en, {t:[ms,en] new type, L:[[ms,en]] look for, S:[[ms,en]] skip, q:"search words"}]
var Q = {
  dur: {t: ["Berapa lama dipakai sehari?", "How long are you on your feet?"], o: [
    ["s", "⏱", "Bawah 2 jam", "Under 2 hours", {}],
    ["h", "🕓", "Separuh hari", "Half a day", {L: [["Kusyen sederhana dan tapak kaki yang menyokong", "Medium cushioning and a supportive footbed"]]}],
    ["a", "🕘", "Sepanjang hari", "All day", {L: [["Kusyen tebal, tapak dalam boleh tanggal dan tumit yang kukuh", "Thick cushioning, a removable insole and a firm heel"]], S: [["Tapak nipis dan keras untuk hari yang panjang", "Thin, hard soles for long days"]]}]]},
  budget: {t: ["Bajet?", "Budget?"], o: [
    ["b1", "💵", "Bawah RM100", "Under RM100", {L: [["Pada bajet ini: model musim lepas selalunya 30–50% lebih murah", "At this budget: last season's models are often 30–50% cheaper"]]}],
    ["b2", "💵", "RM100–250", "RM100–250", {}],
    ["b3", "💳", "RM250–450", "RM250–450", {}],
    ["b4", "💎", "Lebih RM450", "Over RM450", {L: [["Bayar untuk apa yang anda rasa: cuba dahulu, jangan beli kerana nama", "Pay for what you can feel: try first, don't pay for the name"]]}]]},
  col: {t: ["Warna?", "Colour?"], o: [
    ["black", "⚫", "Hitam", "Black", {q: "black"}], ["white", "⚪", "Putih", "White", {q: "white"}], ["brown", "🟤", "Coklat", "Brown", {q: "brown"}],
    ["neutral", "🩶", "Neutral", "Neutral", {q: "grey"}], ["bold", "🌈", "Berwarna", "Bold", {}]]},
  dress: {t: ["Kod pakaian?", "Dress code?"], o: [
    ["sc", "👕", "Santai kemas", "Smart casual", {t: ["Loafer atau kasut sneaker kulit yang kemas", "Loafers or clean leather sneakers"], q: "loafer"}],
    ["biz", "👔", "Pejabat", "Business", {t: ["Kasut derby atau loafer kulit", "Leather derby or loafer"], q: "derby"}],
    ["fm", "🤵", "Formal", "Formal", {t: ["Kasut oxford kulit atau pump", "Leather oxford or pump"], q: "oxford"}]]},
  heel: {t: ["Tumit?", "Heel?"], o: [
    ["flat", "🥿", "Rata", "Flat", {L: [["Kasut rata atau loafer dengan tapak berpad", "Flats or loafers with a padded footbed"]]}],
    ["low", "👞", "Rendah 2–5 cm", "Low 2–5 cm", {L: [["Tumit blok 2–5 cm: lebih stabil daripada stiletto", "A block heel of 2–5 cm: steadier than a stiletto"]]}],
    ["high", "👠", "Tinggi", "High", {L: [["Tumit tinggi: pilih platform di depan dan tumit lebih lebar; pakai untuk majlis singkat", "High heels: choose a platform front and a wider heel; keep them for shorter events"]], S: [["Tumit tinggi untuk berdiri lama", "High heels for long standing"]]}]]},
  surf: {t: ["Di mana anda berlari?", "Where do you run?"], o: [
    ["road", "🛣", "Jalan raya", "Road", {}],
    ["trail", "🌳", "Denai", "Trail", {t: ["Kasut lari denai", "Trail running shoe"], L: [["Bunga tapak 4–6 mm untuk lumpur dan akar", "Lugs of 4–6 mm for mud and roots"], ["Plat batu atau midsole lebih keras", "A rock plate or a firmer midsole"]], q: "trail"}],
    ["track", "🏟", "Trek", "Track", {L: [["Kasut spike untuk lumba di trek; kasut ringan untuk latihan", "Spikes for track racing; a light trainer for training"]]}],
    ["mix", "🔀", "Campuran", "Mixed", {L: [["Kasut 'road-to-trail' dengan tapak bergerigi sederhana", "A road-to-trail shoe with medium lugs"]]}]]},
  dist: {t: ["Jarak biasa?", "Usual distance?"], o: [
    ["d1", "5️⃣", "Hingga 10 km", "Up to 10 km", {L: [["Kusyen ringan dan responsif", "Light, responsive cushioning"]]}],
    ["d2", "🛣", "Separuh maraton", "Half marathon", {L: [["Kusyen tinggi untuk larian jauh", "High cushioning for long runs"]]}],
    ["d3", "🏅", "Maraton", "Marathon", {L: [["Kasut kusyen maksimum untuk larian jauh, dan sepasang kedua untuk bergilir", "A max-cushion trainer for long runs, and a second pair to rotate"]]}]]},
  feel: {t: ["Rasa yang anda suka?", "Preferred feel?"], o: [
    ["soft", "☁️", "Lembut", "Soft", {L: [["Busa lembut dan tebal", "Soft, thick foam"]], q: "cushioned"}],
    ["bal", "⚖️", "Seimbang", "Balanced", {}],
    ["firm", "⚡", "Pantas", "Firm, fast", {L: [["Busa responsif dan lebih rendah", "Responsive, lower foam"]]}]]},
  race: {t: ["Untuk latihan atau lumba?", "Training or race day?"], o: [
    ["tr", "📅", "Latihan harian", "Daily training", {}],
    ["rc", "🏁", "Hari lumba", "Race day", {t: ["Kasut lumba berplat", "Plated race shoe"], L: [["Plat karbon atau nilon untuk hari lumba sahaja; berlatih dengan kasut harian", "A carbon or nylon plate for race day only; train in a daily trainer"]], q: "racing"}]]},
  age: {t: ["Peringkat?", "Stage?"], o: [
    ["k", "🧸", "Tadika", "Kindergarten", {L: [["Velkro supaya anak boleh pakai sendiri", "Hook-and-loop straps so they can fasten them alone"]], q: "kids"}],
    ["p", "🎒", "Sekolah rendah", "Primary", {q: "kids"}],
    ["s", "🏫", "Sekolah menengah", "Secondary", {}]]},
  fasten: {t: ["Ikatan?", "Fastening?"], o: [
    ["v", "🩹", "Velkro", "Hook-and-loop", {q: "velcro"}], ["l", "🪢", "Tali", "Laces", {}], ["e", "🤷", "Mana-mana", "Either", {}]]},
  rule: {t: ["Peraturan sekolah?", "School rule?"], o: [
    ["w", "⚪", "Putih", "White", {q: "white canvas"}], ["b", "⚫", "Hitam", "Black", {q: "black"}]]},
  sport: {t: ["Sukan?", "Sport?"], o: [
    ["bad", "🏸", "Badminton / skuasy", "Badminton / squash", {t: ["Kasut badminton", "Badminton shoe"], L: [["Tapak getah gam yang rendah untuk langkah sisi", "A low gum-rubber sole for side steps"]], q: "badminton"}],
    ["ten", "🎾", "Tenis", "Tennis", {t: ["Kasut tenis", "Tennis shoe"], L: [["Tapak corak herringbone dan hujung jari yang tahan lasak", "A herringbone outsole and a tough toe"]], q: "tennis"}],
    ["bb", "🏀", "Bola keranjang", "Basketball", {t: ["Kasut bola keranjang", "Basketball shoe"], L: [["Potongan tengah atau tinggi, berkusyen untuk lompatan", "Mid or high cut, cushioned for jumps"]], q: "basketball"}],
    ["vb", "🏐", "Bola tampar / sepak takraw", "Volleyball / sepak takraw", {t: ["Kasut gelanggang dalaman", "Indoor court shoe"], q: "volleyball"}]]},
  trail: {t: ["Jenis denai?", "Which trails?"], o: [
    ["park", "🌳", "Taman / bukit", "Park / hill", {t: ["Kasut hiking ringan", "Light hiking shoe"]}],
    ["jung", "🌴", "Hutan & sungai", "Jungle & rivers", {L: [["Di hutan dan sungai Malaysia, jaring cepat kering lebih baik daripada kalis air: but kalis air penuh air dan lambat kering", "In Malaysian jungle and rivers, quick-drain mesh beats waterproof: waterproof boots fill up and stay wet"], ["Stoking pacat", "Leech socks"]], q: "quick dry"}],
    ["mtn", "⛰", "Gunung, berhari-hari", "Mountain, multi-day", {t: ["But hiking separas buku lali", "Mid hiking boot"], L: [["Tapak lebih keras untuk beg berat", "A stiffer sole for a heavy pack"]], q: "boot"}]]},
  ankle: {t: ["Paras buku lali?", "Ankle height?"], o: [
    ["low", "👟", "Rendah", "Low", {}], ["mid", "🥾", "Tengah", "Mid", {L: [["Potongan tengah untuk sokongan buku lali", "A mid cut for ankle support"]], q: "mid"}]]},
  trip: {t: ["Jenis percutian?", "What kind of trip?"], o: [
    ["city", "🏙", "Jalan kaki di bandar", "City walking", {L: [["Kusyen yang baik: 15,000 langkah sehari biasa semasa melancong", "Good cushioning: 15,000 steps a day is normal on a trip"]]}],
    ["beach", "🏖", "Pantai", "Beach", {L: [["Sepasang sandal atau kasut air", "A pair of sandals or water shoes"]]}],
    ["umrah", "🕋", "Umrah / ziarah", "Umrah / ziyarah", {L: [["Selipar atau sandal yang mudah ditanggal dan disarung, ringan untuk berjalan jauh di masjid", "Sandals or slip-ons that come off and on easily, light for long walks between masjids"], ["Beg kasut kecil", "A small shoe bag"]], q: "sandals"}],
    ["mix", "🍽", "Campuran + makan malam", "Mixed + dinners", {L: [["Satu kasut yang sesuai untuk jalan dan makan malam: sneaker kulit kemas", "One shoe for walking and dinners: a clean leather sneaker"]]}]]},
  use: {t: ["Di mana?", "Where?"], o: [
    ["in", "🏠", "Dalam rumah", "Indoors", {}],
    ["wet", "🚿", "Bilik air / basah", "Bathroom / wet", {L: [["Tapak getah yang mencengkam lantai basah", "A rubber sole that grips wet floors"]], q: "anti slip"}],
    ["out", "🌤", "Luar", "Outdoors", {L: [["Tali belakang supaya kekal di kaki", "A back strap so they stay on"]]}]]},
  lift: {t: ["Latihan apa?", "What training?"], o: [
    ["heavy", "🏋️", "Angkat berat", "Heavy lifting", {t: ["Kasut angkat berat", "Lifting shoe"], L: [["Tapak rata dan keras, atau kasut angkat berat bertumit untuk squat", "A flat, firm sole, or a lifting shoe with a raised heel for squats"]], q: "lifting"}],
    ["class", "🤸", "Kelas / HIIT", "Classes / HIIT", {L: [["Kasut latihan berkusyen dengan tapak stabil untuk lompat dan langkah sisi", "A cushioned trainer with a stable base for jumps and side steps"]]}],
    ["mix", "🔀", "Campuran", "Mixed", {}]]},
  pitch: {t: ["Padang?", "Pitch?"], o: [
    ["fg", "🌱", "Rumput asli (FG)", "Natural grass (FG)", {t: ["Kasut bola FG", "Firm-ground (FG) boots"], q: "FG football boots"}],
    ["ag", "🟩", "Rumput tiruan (AG)", "Artificial grass (AG)", {t: ["Kasut bola AG", "Artificial-ground (AG) boots"], L: [["Stud lebih pendek dan lebih banyak", "Shorter, more numerous studs"]], q: "AG football boots"}],
    ["tf", "🧱", "Turf", "Turf", {t: ["Kasut turf (TF)", "Turf (TF) shoes"], L: [["Stud getah kecil", "Small rubber studs"]], q: "turf shoes"}],
    ["in", "🏟", "Futsal dalaman", "Indoor futsal", {t: ["Kasut futsal (IC)", "Indoor futsal shoes (IC)"], L: [["Tapak gam rata yang tidak meninggalkan kesan", "A flat, non-marking gum sole"]], q: "futsal shoes"}]]},
  site: {t: ["Tempat kerja?", "Where do you work?"], o: [
    ["con", "🏗", "Pembinaan", "Construction", {L: [["Midsole tahan tusukan (S1P / S3)", "A puncture-resistant midsole (S1P / S3)"]], q: "S3"}],
    ["fac", "🏭", "Kilang / gudang", "Factory / warehouse", {}],
    ["kit", "🍳", "Dapur", "Kitchen", {L: [["Tapak kalis gelincir yang diuji (SRC) dan atas yang boleh dilap", "A tested slip-resistant (SRC) sole and a wipeable upper"]]}],
    ["elec", "⚡", "Elektrik", "Electrical", {L: [["Penarafan bahaya elektrik (EH) jika majikan memerlukannya", "An electrical-hazard (EH) rating if your employer requires it"]]}]]},
  shift: {t: ["Panjang syif?", "Shift length?"], o: [
    ["8", "🕗", "8 jam", "8 hours", {}],
    ["12", "🕛", "12 jam", "12 hours", {L: [["Tapak rocker dan kusyen tebal untuk syif panjang", "A rocker sole and thick cushioning for long shifts"], ["Stoking mampatan boleh membantu", "Compression socks can help"]]}]]},
  outfit: {t: ["Pakaian?", "Outfit?"], o: [
    ["bm", "🕌", "Baju Melayu / kurung", "Baju Melayu / kurung", {t: ["Capal atau kasut slip-on kulit", "Capal or leather slip-ons"], q: "capal"}],
    ["suit", "🤵", "Sut", "Suit", {t: ["Kasut oxford atau derby kulit", "Leather oxford or derby"], q: "oxford"}],
    ["dress", "👗", "Gaun / jubah", "Gown / dress", {t: ["Sandal majlis atau pump", "Dress sandals or pumps"], q: "dress sandals"}]]},
  vibe: {t: ["Gaya?", "Look?"], o: [
    ["min", "⬜", "Minimal", "Clean minimal", {q: "minimalist"}], ["retro", "📼", "Retro", "Retro", {q: "retro"}], ["chunky", "🧱", "Tebal", "Chunky", {q: "chunky"}],
    ["coll", "🗃", "Koleksi", "Collector", {L: [["Sahkan kod gaya (style code) dan beli dari penjual sah", "Confirm the style code and buy from authorised sellers"]]}]]},
  need: {t: ["Keperluan?", "Need?"], o: [
    ["seat", "🪑", "Pakai sambil duduk", "Dressing seated", {L: [["Bukaan belakang atau zip sisi", "A rear-entry or side-zip opening"]]}],
    ["hand", "✋", "Satu tangan", "One hand", {L: [["Tali magnet, velkro atau tali elastik", "Magnetic, hook-and-loop or elastic laces"]], q: "hands free"}],
    ["brace", "🦿", "Pendakap / insole khas", "Brace / own insert", {L: [["Kasut 'extra depth', selalunya satu saiz lebih besar; bawa pendakap semasa mencuba", "Extra-depth shoes, often a size up; take the brace when trying"]], q: "extra depth"}],
    ["swell", "🎈", "Kaki membengkak", "Swelling", {L: [["Atas yang meregang dengan tali boleh laras", "A stretch upper with adjustable straps"]], q: "adjustable"}]]},
  wuse: {t: ["Untuk apa?", "For what?"], o: [
    ["beach", "🏖", "Pantai", "Beach", {}], ["river", "🏞", "Sungai / air terjun", "River / waterfall", {L: [["Tapak getah melekit untuk batu basah", "Sticky rubber for wet rocks"]]}],
    ["garden", "🪴", "Kebun / lumpur", "Garden / mud", {t: ["But getah", "Rubber boots"], L: [["But getah yang boleh dicuci dengan hos", "Rubber boots that hose clean"]], q: "rubber boots"}]]},
  pedal: {t: ["Pedal?", "Pedals?"], o: [
    ["flat", "▬", "Pedal rata", "Flat pedals", {t: ["Kasut pedal rata", "Flat-pedal shoe"], L: [["Getah lembut yang mencengkam pin pedal", "Soft rubber that grips the pedal pins"]], q: "flat pedal"}],
    ["spd", "⚙️", "SPD 2 bolt (MTB)", "2-bolt SPD (MTB)", {t: ["Kasut SPD MTB", "SPD mountain-bike shoe"], L: [["Klit tersembunyi supaya boleh berjalan", "A recessed cleat you can walk in"]], q: "SPD"}],
    ["road", "🚴", "3 bolt (jalan raya)", "3-bolt (road)", {t: ["Kasut basikal jalan raya", "Road cycling shoe"], L: [["Tapak keras untuk kayuhan cekap", "A stiff sole for efficient pedalling"]], q: "road cycling"}]]},
  kind: {t: ["Aktiviti?", "Activity?"], o: [
    ["dance", "💃", "Tarian", "Dance", {L: [["Tapak terbelah untuk balet / jazz; tapak suede untuk ballroom", "Split sole for ballet / jazz; suede sole for ballroom"]], q: "dance shoes"}],
    ["climb", "🧗", "Panjat", "Climbing", {L: [["Ketat tapi tidak menyakitkan; pemula pilih bentuk rata yang selesa", "Snug, not painful; beginners pick a flat, comfortable shape"]], q: "climbing shoes"}],
    ["bowl", "🎳", "Boling", "Bowling", {L: [["Tapak luncur ikut tangan yang anda guna", "A slide sole that matches your bowling hand"]], q: "bowling shoes"}],
    ["skate", "🛹", "Papan luncur", "Skateboard", {L: [["Tapak rata vulkanis untuk rasa papan", "A flat vulcanised sole for board feel"]], q: "skate shoes"}]]},
  why: {t: ["Sebab?", "Why?"], o: [
    ["orth", "🦶", "Orthotik / insole sendiri", "Orthotic / own insert", {q: "removable insole"}],
    ["diff", "↔️", "Kaki sangat berbeza", "Very different feet", {L: [["Sesetengah penjual menjual pasangan saiz berbeza (split size)", "Some sellers sell split-size pairs"]]}],
    ["mtm", "✂️", "Buatan tempahan", "Made to measure", {L: [["Bawa ukuran dari 'Kaki saya' kepada tukang kasut", "Take your measurements from My feet to a shoemaker"]], q: "custom shoes"}]]}
};
// [id, icon, ms, en, main?, questions, type[ms,en], look[[ms,en]], skip[[ms,en]], search words]
var CATS = [
  ["walk", "🚶", "Harian", "Everyday", 1, ["dur", "col", "budget"], ["Kasut jalan harian berkusyen", "Cushioned everyday walking shoe"],
    [["Midsole berkusyen yang lentur di pangkal jari, bukan di tengah", "A cushioned midsole that bends at the ball of the foot, not the middle"], ["Atas jaring atau knit yang bernafas", "A breathable knit or mesh upper"], ["Tapak getah di tumit dan depan", "Rubber outsole at the heel and forefoot"]],
    [["Tapak nipis dan rata untuk jalan jauh", "Thin, flat soles for long walks"]], "walking shoes"],
  ["office", "💼", "Pejabat", "Office", 1, ["dress", "heel", "dur", "col", "budget"], ["Kasut pejabat yang kemas dan selesa", "Smart, comfortable office shoe"],
    [["Atas kulit atau sintetik berkualiti yang boleh digilap", "A leather or quality synthetic upper you can polish"], ["Tapak dalam berkusyen yang boleh ditanggal", "A cushioned, removable insole"], ["Tapak getah untuk lantai jubin", "A rubber sole for tiled floors"]],
    [["Tapak kulit keras jika lantai basah", "Hard leather soles on wet floors"]], "office shoes"],
  ["run", "🏃", "Lari", "Running", 1, ["surf", "dist", "feel", "race", "budget"], ["Kasut lari jalan raya", "Road running shoe"],
    [["Muat dengan ruang selebar ibu jari di depan jari terpanjang", "A thumb's width of room in front of the longest toe"], ["Tumit yang terkunci, tidak tergelincir", "A heel that locks in without slipping"]],
    [["Membeli kerana warna: cuba berlari di kedai dahulu", "Buying for colour: try a short jog in the shop first"]], "running shoes"],
  ["school", "🎒", "Sekolah", "School", 1, ["age", "rule", "fasten", "budget"], ["Kasut sekolah ikut peraturan", "School shoes that meet the rules"],
    [["Ruang selebar ibu jari (lebih kurang 1 cm) di depan jari terpanjang untuk membesar", "A thumb's width (about 1 cm) in front of the longest toe for growth"], ["Tapak dalam boleh ditanggal untuk semak saiz", "A removable insole to check the fit"], ["Kanvas boleh basuh atau atas boleh dilap", "Washable canvas or a wipeable upper"]],
    [["Membeli 2 saiz lebih besar: kaki tergelincir dan melecet", "Buying 2 sizes up: feet slide and blister"]], "school shoes"],
  ["court", "🏸", "Gelanggang", "Court", 1, ["sport", "budget"], ["Kasut gelanggang", "Court shoe"],
    [["Tapak getah tidak meninggalkan kesan (non-marking)", "A non-marking rubber outsole"], ["Tapak rendah dan stabil dengan sokongan sisi", "A low, stable sole with side support"], ["Hujung jari diperkukuh", "A reinforced toe"]],
    [["Kasut lari di gelanggang: tapak tinggi dan lembut mudah terseliuh", "Running shoes on court: tall, soft soles roll on side steps"]], "court shoes"],
  ["hike", "🥾", "Hiking", "Hiking", 1, ["trail", "ankle", "budget"], ["Kasut hiking", "Hiking shoe"],
    [["Bunga tapak dalam (4 mm+) dengan getah melekit", "Deep lugs (4 mm+) with sticky rubber"], ["Pelindung hujung jari", "A protective toe cap"], ["Tali yang mengunci tumit untuk turun bukit", "Lacing that locks the heel for downhills"]],
    [["Kasut baru pada hari mendaki: pakai beberapa kali dahulu", "Brand-new shoes on hike day: wear them in first"]], "hiking shoes"],
  ["travel", "🧳", "Percutian", "Travel", 1, ["trip", "col", "budget"], ["Kasut perjalanan yang ringan dan serba boleh", "Light, versatile travel shoe"],
    [["Ringan dan boleh dilipat dalam beg", "Light and packs flat"], ["Warna neutral yang sesuai dengan kebanyakan pakaian", "A neutral colour that goes with most outfits"], ["Mudah ditanggal untuk pemeriksaan lapangan terbang dan masjid", "Easy off and on for airport security and masjids"]],
    [["Membawa terlalu banyak kasut: 2 pasang biasanya cukup", "Packing too many: 2 pairs is usually enough"]], "travel shoes"],
  ["home", "🩴", "Sandal & selipar", "Sandals", 1, ["use", "budget"], ["Sandal dan selipar", "Sandals and slip-ons"],
    [["Tapak berkontur yang menyokong lengkung kaki", "A contoured footbed that supports the arch"], ["Mudah ditanggal dan disarung untuk wuduk dan masjid", "Easy off and on for wudu and the masjid"], ["Bahan boleh basuh", "Washable material"]],
    [["Selipar rata nipis untuk berjalan jauh", "Flat, thin flip-flops for long walks"]], "sandals"],
  ["gym", "🏋️", "Gim", "Gym", 0, ["lift", "budget"], ["Kasut latihan", "Training shoe"],
    [["Tapak lebar dan rata", "A wide, flat base"], ["Tumit rendah dan keras", "A low, firm heel"]],
    [["Kasut lari yang tinggi dan lembut untuk angkat berat", "Tall, soft running shoes for lifting"]], "training shoes"],
  ["ball", "⚽", "Bola sepak & futsal", "Football & futsal", 0, ["pitch", "budget"], ["Kasut bola", "Football boots"],
    [["Muat ketat dengan sedikit ruang; cuba dengan stoking perlawanan", "A snug fit with little room; try with match socks"], ["Semak peraturan stud liga", "Check the league's stud rules"]],
    [["Stud FG di rumput tiruan: mudah tersangkut", "FG studs on artificial grass: they catch"]], "football boots"],
  ["work", "👷", "Keselamatan kerja", "Safety work", 0, ["site", "dur"], ["Kasut keselamatan", "Safety footwear"],
    [["Pelindung jari (keluli atau komposit) mengikut piawai yang majikan anda tetapkan", "A toe cap (steel or composite) to the standard your employer names"], ["Semak tanda pada kasut, contoh EN ISO 20345 S1P / S3", "Check the marking, e.g. EN ISO 20345 S1P / S3"], ["Tapak kalis gelincir (SRC)", "A slip-resistant (SRC) sole"]],
    [["Hanya spesifikasi majikan anda yang menentukan: My Ihsan tidak dapat mengesahkan pensijilan", "Only your employer's specification decides: My Ihsan can't verify certification"]], "safety shoes"],
  ["care", "🩺", "Syif kesihatan & hotel", "Healthcare & hotel shifts", 0, ["shift", "col", "budget"], ["Kasut syif untuk berdiri lama", "Shift shoe for long hours standing"],
    [["Hujung dan tumit tertutup", "A closed toe and heel"], ["Tapak kalis gelincir yang diuji", "A tested slip-resistant outsole"], ["Atas yang boleh dilap", "A wipeable upper"]],
    [["Selipar terbuka: tidak dibenarkan di kebanyakan wad dan dapur", "Open backs: not allowed on most wards and kitchens"]], "nursing shoes"],
  ["formal", "💍", "Majlis & kahwin", "Formal & wedding", 0, ["outfit", "heel", "col"], ["Kasut untuk majlis", "Shoes for the event"],
    [["Padankan warna kulit dengan tali pinggang", "Match the leather to your belt"], ["Pakai di rumah beberapa kali dahulu", "Wear them at home a few times first"], ["Tambah insole gel untuk majlis panjang", "Add a gel insert for long events"]],
    [], "formal shoes"],
  ["street", "👟", "Gaya & koleksi", "Style & collecting", 0, ["vibe", "col", "budget"], ["Sneaker bergaya", "Style sneakers"],
    [["Pilih bentuk dahulu, kemudian warna", "Choose the silhouette first, then the colourway"], ["Simpan kotak, resit dan tag jika mahu jual semula", "Keep the box, receipt and tags if you may resell"]],
    [["Pasangan 'hype' dari penjual tidak sah tanpa pengesahan bebas", "Hyped pairs from unofficial sellers without independent authentication"]], "sneakers"],
  ["access", "♿", "Mudah pakai", "Easy-entry", 0, ["need"], ["Kasut adaptif yang mudah dipakai", "Adaptive, easy-entry shoes"],
    [["Bukaan lebar (zip, velkro atau tumit berengsel)", "A wide opening (zip, hook-and-loop or a hinged heel)"], ["Kedalaman lebih dan tapak dalam boleh ditanggal", "Extra depth and a removable insole"], ["Tumit belakang yang kukuh", "A firm heel counter"]],
    [], "adaptive shoes"],
  ["water", "🌊", "Air & kebun", "Water & garden", 0, ["wuse"], ["Kasut air", "Water shoes"],
    [["Lubang saliran dan jaring cepat kering", "Drainage holes and quick-dry mesh"], ["Pengikat yang tidak tertanggal dalam air", "Fastening that won't wash off"]],
    [], "water shoes"],
  ["cycle", "🚴", "Berbasikal", "Cycling", 0, ["pedal", "budget"], ["Kasut berbasikal", "Cycling shoes"],
    [["Padankan corak klit dengan pedal anda", "Match the cleat pattern to your pedals"]], [], "cycling shoes"],
  ["special", "🧗", "Khas", "Specialist", 0, ["kind"], ["Kasut khas", "Specialist shoes"],
    [["Cuba di kedai khusus jika boleh", "Get fitted at a specialist shop if you can"]], [], "shoes"],
  ["fitter", "🦶", "Padanan pakar", "Specialist fitting", 0, ["why"], ["Padanan pakar", "Specialist fitting"],
    [["Tapak dalam boleh ditanggal dan kedalaman lebih untuk orthotik anda", "A removable insole and extra depth for your orthotic"], ["Bawa insole anda semasa mencuba", "Take your insert when trying"], ["Tanya pakar podiatri atau pemadan kasut: kongsi ukuran dari 'Kaki saya'", "Ask a podiatrist or shoe fitter: share your measurements from My feet"]],
    [], "orthopedic shoes"]];
// conditions that combine with any use (e.g. office shoes for a rainy commute)
var COND = [
  ["rain", "🌧", "Hujan", "Rain", {L: [["Atas kalis air dan tapak getah bercengkam dalam", "A water-resistant upper and a deep-grip rubber sole"]], S: [["Suede atau tapak licin dalam hujan", "Suede or smooth soles in the rain"]], q: "waterproof"}],
  ["stand", "🧍", "Berdiri lama", "Long standing", {L: [["Kusyen tebal dan cawan tumit yang kukuh", "Thick cushioning and a firm heel cup"]]}],
  ["walk", "🚶", "Jalan jauh", "Long walks", {L: [["Tapak rocker atau kusyen yang baik", "A rocker or well-cushioned sole"]]}],
  ["light", "🎒", "Ringan", "Light to pack", {L: [["Ringan dan lentur", "Light and flexible"]], q: "lightweight"}]];
// care by upper material (O06): [id, icon, ms, en, [[ms,en] advice]]
var CARE = [
  ["leather", "🟫", "Kulit", "Leather", [["Lap dengan kain lembap; krim kulit sebulan sekali", "Wipe with a damp cloth; leather cream once a month"], ["Keringkan jauh dari matahari dan haba; isi kertas", "Dry away from sun and heat; stuff with paper"], ["Gunakan shoe tree kayu dan gilir dengan pasangan lain", "Use cedar shoe trees and rotate pairs"]]],
  ["suede", "🟤", "Suede / nubuck", "Suede / nubuck", [["Berus suede bila kering, jangan basah", "Brush with a suede brush when dry, never wet"], ["Semburan pelindung sebelum dipakai", "Protector spray before wearing"], ["Pemadam suede untuk kesan", "A suede eraser for marks"]]],
  ["knit", "🧶", "Knit / jaring", "Knit / mesh", [["Berus lembut dengan air sabun suam", "Soft brush with warm soapy water"], ["Jangan masuk mesin basuh melainkan label membenarkan", "No washing machine unless the label allows it"], ["Keringkan di udara, tanggalkan tapak dalam", "Air-dry with the insoles out"]]],
  ["canvas", "⬜", "Kanvas", "Canvas", [["Berus dengan sabun; boleh dibasuh tangan", "Scrub with soap; hand-wash is fine"], ["Ubat gigi putih atau baking soda untuk getah putih", "White toothpaste or baking soda for white rubber"], ["Keringkan di tempat teduh supaya tidak kuning", "Dry in the shade so they don't yellow"]]],
  ["synth", "🔷", "Sintetik", "Synthetic", [["Lap dengan kain lembap dan sabun lembut", "Wipe with a damp cloth and mild soap"], ["Elakkan pelarut", "Avoid solvents"]]],
  ["rubber", "⚫", "Getah / EVA", "Rubber / EVA", [["Cuci dengan air dan sabun", "Rinse with water and soap"], ["Jangan tinggal dalam kereta panas: EVA boleh mengecut", "Don't leave them in a hot car: EVA can shrink"]]],
  ["patent", "✨", "Kulit berkilat", "Patent", [["Lap dengan kain mikrofiber", "Wipe with a microfibre cloth"], ["Simpan dalam beg kain supaya tidak melekat", "Store in a cloth bag so they don't stick"]]]];
// D04: materials and construction, [section ms, en, [[name ms, en, what ms, en]]]
var MAT = [
  ["Atas", "Upper", [["Kulit", "Leather", "Tahan lama, boleh digilap, bentuk ikut kaki", "Durable, polishable, moulds to the foot"], ["Suede", "Suede", "Lembut, kurang tahan air", "Soft, less water-resistant"], ["Knit / jaring", "Knit / mesh", "Ringan dan bernafas", "Light and breathable"], ["Kanvas", "Canvas", "Murah, boleh basuh", "Cheap, washable"], ["Sintetik", "Synthetic", "Ringan, mudah dijaga", "Light, easy care"]]],
  ["Lapik & tapak dalam", "Lining & insole", [["Lapik tekstil", "Textile lining", "Bernafas, cepat kering", "Breathable, dries fast"], ["Lapik kulit", "Leather lining", "Kekal lama, kurang berbau", "Lasts, fewer smells"], ["Tapak dalam boleh tanggal", "Removable insole", "Untuk orthotik dan mudah dibasuh", "For orthotics and easy washing"]]],
  ["Midsole", "Midsole", [["EVA", "EVA", "Ringan dan lembut; mengempis lama-kelamaan", "Light and soft; packs down over time"], ["PU", "PU", "Lebih berat, lebih tahan lama", "Heavier, longer lasting"], ["Busa super (PEBA dll.)", "Super foams (PEBA etc.)", "Sangat melantun, untuk lumba", "Very bouncy, for racing"], ["Plat", "Plate", "Karbon atau nilon untuk kekakuan dan kelajuan", "Carbon or nylon for stiffness and speed"]]],
  ["Tapak luar", "Outsole", [["Getah karbon", "Carbon rubber", "Paling tahan haus", "Most hard-wearing"], ["Getah gam", "Gum rubber", "Cengkaman gelanggang, tidak meninggalkan kesan", "Court grip, non-marking"], ["Bunga tapak (lug)", "Lugs", "Cengkaman di denai", "Grip on trails"]]],
  ["Binaan", "Construction", [["Dilekat (cemented)", "Cemented", "Ringan dan murah; sukar ditukar tapak", "Light and cheap; hard to resole"], ["Dijahit (Blake)", "Stitched (Blake)", "Lentur dan nipis", "Flexible and slim"], ["Goodyear welt", "Goodyear welt", "Boleh ditukar tapak berkali-kali", "Can be resoled many times"]]]];
// what each use is good for in daily picks and packing: shoe use → contexts
var CTX = [["work", "💼", "Kerja", "Work", ["office", "work", "care", "walk"]], ["casual", "😊", "Santai", "Casual", ["walk", "street", "travel", "home"]], ["run", "🏃", "Lari", "Run", ["run"]],
  ["sport", "🏸", "Sukan", "Sport", ["court", "ball", "gym", "cycle", "special"]], ["formal", "💍", "Majlis", "Formal", ["formal", "office"]], ["rain", "🌧", "Hujan", "Rain", ["water", "hike", "walk"]],
  ["hike", "🥾", "Hiking", "Hiking", ["hike", "water"]], ["masjid", "🕌", "Masjid", "Masjid", ["home", "formal", "walk", "street", "travel"]]];
window.ShoeData = {Q: Q, CATS: CATS, COND: COND, CARE: CARE, MAT: MAT, CTX: CTX};
})();
