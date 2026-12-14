/* My Ihsan 0.9.06 (owner plan "Halal & Toyyib + Mohon Halal"): Malaysian halal certification guide data.
   A guide only. Figures were checked on CHECKED from secondary sources (listed in SRC) and are shown with "semak / check":
   confirm every figure with MPPHM 2020, its 2026 amendment and the MYeHALAL portal before relying on it. */
(function(){
"use strict";
var CHECKED = "2026-12-13";
// size: id, BM, EN, yearly fee (RM, domestic), Muslim full-time staff minimum (sources differ: "check")
var SIZE = [
  ["mikro", "Mikro", "Micro", 100, 1, "Jualan tahunan bawah RM300,000 atau kurang 5 pekerja (pembuatan).", "Yearly sales under RM300,000 or fewer than 5 staff (manufacturing)."],
  ["kecil", "Kecil", "Small", 400, 1, "Jualan RM300,000 hingga bawah RM15 juta atau 5–74 pekerja (pembuatan).", "Sales RM300,000 to under RM15 million or 5–74 staff (manufacturing)."],
  ["sederhana", "Sederhana", "Medium", 700, 2, "Jualan RM15 juta hingga RM50 juta atau 75–200 pekerja (pembuatan).", "Sales RM15 million to RM50 million or 75–200 staff (manufacturing)."],
  ["besar", "Besar", "Large", 1000, 2, "Melebihi had sederhana, atau syarikat multinasional.", "Above the medium limits, or a multinational."]];
var SIZE_NOTE = ["Sektor perkhidmatan mempunyai had lebih rendah (mikro bawah RM300,000; kecil bawah RM3 juta; sederhana hingga RM20 juta).", "Services have lower limits (micro under RM300,000; small under RM3 million; medium up to RM20 million)."];
var PROC_FEE = 20, YEARS = 2;
// scheme: id, icon, BM, EN
var CAT = [
  ["produk", "🥫", "Produk makanan / minuman", "Food or drink product"],
  ["premis", "🍽️", "Premis makanan (restoran, kafe, katering, kiosk)", "Food premises (restaurant, café, catering, kiosk)"],
  ["gunaan", "🧴", "Barang gunaan (pembersih, pembungkusan)", "Consumer goods (cleaners, packaging)"],
  ["kosmetik", "💄", "Kosmetik & dandanan diri", "Cosmetics & personal care"],
  ["farmasi", "💊", "Farmaseutikal & suplemen", "Pharmaceuticals & supplements"],
  ["peranti", "🩺", "Peranti perubatan", "Medical devices"],
  ["oem", "🏭", "Pengilang kontrak (OEM)", "Contract manufacturer (OEM)"],
  ["logistik", "🚚", "Logistik (gudang, pengangkutan, peruncitan)", "Logistics (warehouse, transport, retail)"],
  ["sembelih", "🐄", "Rumah sembelihan", "Slaughterhouse"]];
// guide steps: id, icon, BM, EN, BM text, EN text
var STEPS = [
  ["size", "📏", "Saiz perniagaan", "Business size", "Pilih saiz mengikut jualan tahunan atau bilangan pekerja. Saiz menentukan yuran dan bilangan minimum pekerja Muslim.", "Pick the size from yearly sales or staff numbers. The size sets the fee and the minimum number of Muslim staff."],
  ["cat", "🗂️", "Kategori (skim)", "Category (scheme)", "Pilih skim yang sepadan. Satu permohonan untuk satu skim; premis dan produk dimohon berasingan.", "Pick the matching scheme. One application per scheme; premises and products are applied for separately."],
  ["issuer", "🏛️", "Siapa yang mengeluarkan sijil", "Who issues the certificate", "JAKIM: untuk eksport, syarikat sederhana dan besar, atau operasi di lebih dari satu negeri. Selain itu: Jabatan / Majlis Agama Islam Negeri (JAIN / MAIN).", "JAKIM: for export, medium and large companies, or operations in more than one state. Otherwise: the state religious department or council (JAIN / MAIN)."],
  ["elig", "✅", "Syarat kelayakan", "Eligibility", "Berdaftar dengan SSM atau pihak berkuasa tempatan, beroperasi sekurang-kurangnya 3 bulan sebelum memohon (biasanya), produk halal dan tiada bahan haram di premis, cukup pekerja Muslim sepenuh masa.", "Registered with SSM or the local authority, operating for at least 3 months before applying (usually), halal products and nothing haram on site, enough full-time Muslim staff."],
  ["docs", "📂", "Dokumen", "Documents", "Lengkapkan Senarai semak: syarikat, bahan & pembekal, pekerja, kebersihan & keselamatan makanan, dan HAS. Imbas dengan jelas (PDF).", "Complete the Checklist: company, ingredients & suppliers, people, hygiene & food safety, and HAS. Scan clearly (PDF)."],
  ["mock", "🔎", "Audit olok-olok", "Mock audit", "Jawab 30 soalan audit. Sedia apabila semua dijawab, skor sekurang-kurangnya 90% dan tiada perkara kritikal ⛔ gagal.", "Answer the 30 audit questions. Ready when all are answered, the score is at least 90% and no critical ⛔ item failed."],
  ["submit", "🖥️", "Hantar & bayar di MYeHALAL", "Submit & pay on MYeHALAL", "Mohon dalam talian di myehalal.halal.gov.my. Bayar hanya di portal, selepas dokumen diterima. Jangan bayar \"ejen\".", "Apply online at myehalal.halal.gov.my. Pay only on the portal, after the documents are accepted. Never pay \"agents\"."],
  ["after", "🏅", "Selepas lulus", "After approval", "Paparkan sijil dan logo mengikut peraturan, kekalkan HAS, beritahu jika ada produk, pembekal atau premis baharu, dan perbaharui sekurang-kurangnya 3 bulan sebelum tamat.", "Display the certificate and logo by the rules, keep the HAS running, notify any new product, supplier or premises, and renew at least 3 months before expiry."]];
// checklist: id, group, BM, EN, cats ("*" = all; else comma list), min size (0 = all; 2 = medium and up), has expiry
var GROUPS = [["co", "🏢", "Syarikat", "Company"], ["ing", "🧂", "Bahan & pembekal", "Ingredients & suppliers"], ["ppl", "👥", "Pekerja", "People"], ["fs", "🧼", "Keselamatan & kebersihan makanan", "Food safety & hygiene"], ["has", "📘", "Sistem Jaminan Halal (HAS)", "Halal Assurance System (HAS)"]];
var CHECK = [
  ["ssm", "co", "Sijil pendaftaran SSM (Borang 9/13/24/49 atau e-Info)", "SSM registration (Form 9/13/24/49 or e-Info)", "*", 0, 0],
  ["lesen", "co", "Lesen perniagaan PBT (premis)", "Local authority business licence (premises)", "*", 0, 1],
  ["sewa", "co", "Perjanjian sewa / geran premis", "Tenancy agreement / title of the premises", "*", 0, 1],
  ["peta", "co", "Peta lokasi premis", "Location map of the premises", "*", 0, 0],
  ["pelan", "co", "Pelan lantai premis (aliran proses)", "Floor plan of the premises (process flow)", "*", 0, 0],
  ["carta", "co", "Carta organisasi", "Organisation chart", "*", 0, 0],
  ["lesenkkm", "co", "Lesen / pendaftaran KKM (NPRA, MDA, notifikasi kosmetik)", "Ministry of Health licence / registration (NPRA, MDA, cosmetic notification)", "farmasi,peranti,kosmetik", 0, 1],
  ["vet", "co", "Kelulusan DVS (Jabatan Perkhidmatan Veterinar)", "Department of Veterinary Services (DVS) approval", "sembelih", 0, 1],
  ["menu", "co", "Senarai menu / produk yang dimohon", "List of the menu items / products applied for", "*", 0, 0],
  ["label", "co", "Label produk dan pembungkusan", "Product labels and packaging", "produk,gunaan,kosmetik,farmasi,peranti,oem", 0, 0],
  ["proses", "co", "Carta aliran proses setiap produk", "Process flow chart for each product", "produk,gunaan,kosmetik,farmasi,peranti,oem,sembelih", 0, 0],
  ["ingl", "ing", "Senarai semua bahan (termasuk perisa, pewarna, pengemulsi)", "List of all ingredients (including flavours, colours, emulsifiers)", "*", 0, 0],
  ["ingc", "ing", "Sijil halal bahan kritikal yang sah", "Valid halal certificates for critical ingredients", "*", 0, 1],
  ["spec", "ing", "Spesifikasi / COA bahan tanpa sijil (asal tumbuhan / sintetik)", "Specification / COA for uncertified ingredients (plant / synthetic origin)", "*", 0, 0],
  ["supl", "ing", "Senarai pembekal dan alamat", "Supplier list and addresses", "*", 0, 0],
  ["pack", "ing", "Maklumat bahan pembungkusan", "Packaging material details", "produk,gunaan,kosmetik,farmasi,oem", 0, 0],
  ["muslim", "ppl", "Bukti pekerja Muslim sepenuh masa (IC, slip gaji / KWSP)", "Proof of full-time Muslim staff (IC, payslip / EPF)", "*", 0, 0],
  ["pengendali", "ppl", "Sijil kursus pengendali makanan", "Food handler course certificates", "produk,premis,oem,sembelih", 0, 1],
  ["tifoid", "ppl", "Suntikan anti-tifoid semua pengendali", "Anti-typhoid jabs for all food handlers", "produk,premis,oem,sembelih", 0, 1],
  ["latihan", "ppl", "Sijil latihan halal (Kesedaran Halal)", "Halal training certificates (Halal Awareness)", "*", 0, 1],
  ["hexec", "ppl", "Eksekutif Halal (sederhana & besar)", "Halal Executive (medium & large)", "*", 2, 1],
  ["jkh", "ppl", "Jawatankuasa Halal Dalaman (sederhana & besar)", "Internal Halal Committee (medium & large)", "*", 2, 0],
  ["sembelihan", "ppl", "Penyembelih Muslim bertauliah", "Certified Muslim slaughtermen", "sembelih", 0, 1],
  ["seragam", "ppl", "Pakaian seragam & kebersihan diri", "Uniforms & personal hygiene", "produk,premis,oem,sembelih", 0, 0],
  ["mesti", "fs", "MeSTI / HACCP / GMP (jika berkenaan)", "MeSTI / HACCP / GMP (where it applies)", "produk,oem,farmasi,kosmetik", 0, 1],
  ["perosak", "fs", "Kawalan perosak (kontrak & log)", "Pest control (contract & log)", "*", 0, 1],
  ["sanitasi", "fs", "Jadual pembersihan & sanitasi", "Cleaning & sanitation schedule", "*", 0, 0],
  ["air", "fs", "Analisis air (bekalan bukan awam)", "Water analysis (non-public supply)", "produk,oem,sembelih", 0, 1],
  ["sisa", "fs", "Pengurusan sisa", "Waste management", "*", 0, 0],
  ["simpan", "fs", "Penyimpanan bahan berasingan & berlabel", "Separate, labelled ingredient storage", "*", 0, 0],
  ["peralatan", "fs", "Peralatan bersih & tiada bulu babi (berus)", "Clean equipment with no pig-bristle brushes", "*", 0, 0],
  ["ketelusan", "fs", "Rekod kesan semula (traceability)", "Traceability records", "produk,oem,farmasi,kosmetik,logistik,sembelih", 0, 0],
  ["haspol", "has", "Polisi halal ditandatangani", "Signed halal policy", "*", 0, 0],
  ["hasman", "has", "Manual HAS (10 bahagian)", "HAS manual (10 sections)", "*", 0, 0],
  ["hasrisk", "has", "Analisis risiko titik kawalan halal", "Halal control point risk analysis", "*", 0, 0],
  ["hasaudit", "has", "Rekod audit dalaman halal", "Internal halal audit records", "*", 0, 0],
  ["hasncr", "has", "Prosedur tindakan pembetulan", "Corrective action procedure", "*", 0, 0],
  ["haslatih", "has", "Rekod latihan halal tahunan", "Yearly halal training records", "*", 0, 0]];
// mock audit: id, area, critical, BM, EN
var AREAS = [["dok", "📂", "Dokumen", "Documents"], ["bahan", "🧂", "Bahan", "Ingredients"], ["premis", "🏠", "Premis", "Premises"], ["alat", "🍳", "Peralatan", "Equipment"], ["pekerja", "👥", "Pekerja", "People"], ["simpan", "📦", "Penyimpanan & logistik", "Storage & logistics"], ["has", "📘", "HAS", "HAS"]];
var AUDIT = [
  ["d1", "dok", 0, "Semua dokumen dalam permohonan masih sah dan sama dengan yang di premis?", "Are all documents in the application still valid and the same as on site?"],
  ["d2", "dok", 0, "Lesen PBT dan pendaftaran SSM dipamerkan / tersedia?", "Are the local authority licence and SSM registration displayed / at hand?"],
  ["d3", "dok", 0, "Rekod pembelian bahan sepadan dengan senarai bahan yang dihantar?", "Do the ingredient purchase records match the ingredient list sent?"],
  ["d4", "dok", 0, "Rekod kawalan perosak dan pembersihan dikemas kini?", "Are pest control and cleaning records up to date?"],
  ["b1", "bahan", 1, "Setiap bahan kritikal (daging, gelatin, perisa, pengemulsi, pewarna) ada sijil halal yang sah?", "Does every critical ingredient (meat, gelatine, flavour, emulsifier, colour) have a valid halal certificate?"],
  ["b2", "bahan", 1, "Tiada sijil bahan yang tamat tempoh sebelum tarikh audit?", "Is no ingredient certificate expiring before the audit date?"],
  ["b3", "bahan", 0, "Sijil luar negara dikeluarkan oleh badan yang diiktiraf JAKIM?", "Are foreign certificates from bodies JAKIM recognises?"],
  ["b4", "bahan", 1, "Tiada bahan digunakan yang tiada dalam senarai yang dihantar?", "Is no ingredient in use that is missing from the list sent?"],
  ["b5", "bahan", 0, "Bahan diterima diperiksa (logo, label, tarikh) sebelum disimpan?", "Are ingredients checked (logo, label, date) on arrival before storage?"],
  ["p1", "premis", 1, "Tiada bahan atau barang tidak halal di premis (termasuk makanan pekerja dan haiwan peliharaan)?", "Nothing non-halal on site (including staff food and pets)?"],
  ["p2", "premis", 0, "Tandas bersih, berfungsi dan jauh dari kawasan penyediaan?", "Are the toilets clean, working and away from preparation areas?"],
  ["p3", "premis", 0, "Longkang dan perangkap minyak bersih?", "Are the drains and grease traps clean?"],
  ["p4", "premis", 0, "Tiada tanda perosak (lipas, tikus, lalat)?", "No sign of pests (cockroaches, rats, flies)?"],
  ["p5", "premis", 0, "Aliran proses sehala (bahan mentah → masak → siap)?", "Is the process flow one-way (raw → cooking → finished)?"],
  ["a1", "alat", 1, "Tiada berus bulu babi atau peralatan berkongsi dengan produk tidak halal?", "No pig-bristle brushes or equipment shared with non-halal products?"],
  ["a2", "alat", 0, "Peralatan dibersihkan mengikut jadual dan direkod?", "Is equipment cleaned on schedule and recorded?"],
  ["a3", "alat", 0, "Bahan pembersih dan pelincir mesin berstatus halal / gred makanan?", "Are cleaners and machine lubricants halal / food grade?"],
  ["k1", "pekerja", 1, "Bilangan pekerja Muslim sepenuh masa mencukupi dan hadir semasa audit?", "Are there enough full-time Muslim staff, and present at the audit?"],
  ["k2", "pekerja", 0, "Semua pengendali makanan ada suntikan tifoid dan kursus pengendali makanan yang sah?", "Do all food handlers have valid typhoid jabs and food handler courses?"],
  ["k3", "pekerja", 0, "Pekerja faham polisi halal dan boleh menerangkannya?", "Do staff understand the halal policy and can explain it?"],
  ["k4", "pekerja", 0, "Pakaian bersih, rambut ditutup, kuku pendek, tiada barang kemas?", "Clean clothing, hair covered, short nails, no jewellery?"],
  ["k5", "pekerja", 0, "Eksekutif Halal / Jawatankuasa Halal dilantik (jika diperlukan)?", "Is a Halal Executive / Halal Committee appointed (where needed)?"],
  ["s1", "simpan", 1, "Bahan halal disimpan berasingan daripada apa-apa yang tidak halal?", "Are halal ingredients stored apart from anything non-halal?"],
  ["s2", "simpan", 0, "Stor berlabel, di atas lantai, FIFO diamalkan?", "Is the store labelled, off the floor, with FIFO used?"],
  ["s3", "simpan", 0, "Kenderaan / gudang tidak berkongsi dengan barang tidak halal (atau ada pemisahan yang sah)?", "Are vehicles / warehouses not shared with non-halal goods (or properly segregated)?"],
  ["h1", "has", 0, "Polisi halal ditandatangani dan dipamerkan?", "Is the halal policy signed and displayed?"],
  ["h2", "has", 0, "Audit dalaman halal dibuat dan direkod?", "Is an internal halal audit done and recorded?"],
  ["h3", "has", 0, "Ketidakpatuhan lepas ditutup dengan bukti?", "Are past non-conformances closed with evidence?"],
  ["h4", "has", 0, "Prosedur menerima pembekal / bahan baharu ada dan diikuti?", "Is there a procedure for new suppliers / ingredients, and is it followed?"],
  ["h5", "has", 1, "Nama produk tidak dikaitkan dengan perkara tidak halal (bir, ham, bak kut teh dsb.)?", "Are product names not linked to non-halal things (beer, ham, bak kut teh, etc.)?"]];
// hidden costs: id, BM, EN, default RM
var COSTS = [
  ["latihan", "Latihan / kursus halal", "Halal training / course", 300],
  ["tifoid", "Suntikan tifoid (seorang)", "Typhoid jab (per person)", 50],
  ["pengendali", "Kursus pengendali makanan (seorang)", "Food handler course (per person)", 50],
  ["hexec", "Kursus Eksekutif Halal", "Halal Executive course", 1500],
  ["mesti", "MeSTI / HACCP", "MeSTI / HACCP", 1000],
  ["perosak", "Kawalan perosak (setahun)", "Pest control (a year)", 1200],
  ["renovasi", "Pengubahsuaian premis", "Premises renovation", 0],
  ["makmal", "Ujian makmal", "Lab tests", 0],
  ["bahan", "Beza harga bahan bersijil (setahun)", "Certified ingredient price difference (a year)", 0],
  ["gaji", "Gaji tambahan pekerja Muslim (setahun)", "Extra Muslim staff salary (a year)", 0]];
// HAS manual sections: id, BM, EN
var HAS = [
  ["polisi", "1. Polisi halal", "1. Halal policy"], ["org", "2. Organisasi & tanggungjawab", "2. Organisation & responsibilities"],
  ["skop", "3. Skop & produk", "3. Scope & products"], ["bahan", "4. Kawalan bahan & pembekal", "4. Ingredient & supplier control"],
  ["proses", "5. Kawalan proses & titik kawalan halal", "5. Process control & halal control points"], ["premis", "6. Premis, peralatan & kebersihan", "6. Premises, equipment & hygiene"],
  ["simpan", "7. Penyimpanan, pengangkutan & kesan semula", "7. Storage, transport & traceability"], ["latih", "8. Latihan & kesedaran", "8. Training & awareness"],
  ["audit", "9. Audit dalaman & tindakan pembetulan", "9. Internal audit & corrective action"], ["rekod", "10. Rekod & semakan pengurusan", "10. Records & management review"]];
// traps: kind, BM, EN
var TRAPS = {
  law: [
    ["Guna perkataan \"halal\", logo halal, tulisan Jawi/Arab atau ayat al-Quran untuk membayangkan halal tanpa sijil adalah kesalahan (Akta Perihal Dagangan 2011 dan Perintah Halal 2011).", "Using \"halal\", a halal logo, Arabic script or an ayat to suggest halal without a certificate is an offence (Trade Descriptions Act 2011 and the 2011 Halal Orders)."],
    ["\"Bebas babi\", \"No pork no lard\" dan \"Muslim-friendly\" bukan halal.", "\"Pork-free\", \"No pork no lard\" and \"Muslim-friendly\" are not halal."],
    ["Logo hanya pada produk dan premis yang diluluskan, mengikut saiz dan cara paparan yang ditetapkan.", "The logo goes only on approved products and premises, following the size and display rules."],
    ["Nama yang dikaitkan dengan perkara tidak halal (bir, ham, bacon, bak kut teh) ditolak.", "Names linked to non-halal things (beer, ham, bacon, bak kut teh) are refused."],
    ["Logo luar negara hanya diterima jika badan itu diiktiraf JAKIM.", "A foreign logo counts only if JAKIM recognises the body."],
    ["Produk, pembekal atau premis baharu: maklumkan atau mohon semula.", "A new product, supplier or premises: notify or apply again."],
    ["Sijil tamat tempoh: permohonan baharu, dan logo mesti diturunkan serta-merta.", "An expired certificate means a new application, and the logo comes down at once."]],
  money: [
    ["Bayar hanya di portal MYeHALAL, selepas dokumen diterima. Jangan bayar \"ejen\".", "Pay only on the MYeHALAL portal, after the documents are accepted. Never pay \"agents\"."],
    ["Tiada perunding boleh menjamin kelulusan.", "No consultant can guarantee approval."],
    ["Kos tersembunyi lebih besar daripada yuran.", "Hidden costs are bigger than the fee."],
    ["Bahan bersijil halal lebih mahal: kira semula harga jualan.", "Halal-certified ingredients cost more, so re-cost your prices."],
    ["Yuran biasanya tidak dipulangkan.", "Fees are usually not refunded."]],
  audit: [
    ["Sijil bahan tamat tempoh sebelum audit.", "An ingredient certificate expires before the audit."],
    ["Bahan digunakan tetapi tiada dalam senarai yang dihantar.", "An ingredient is in use but isn't on the list that was sent."],
    ["Perisa, pewarna, pengemulsi atau gelatin tanpa bukti halal.", "Flavour, colour, emulsifier or gelatine without halal proof."],
    ["Berus bulu babi atau peralatan berkongsi.", "Pig-bristle brushes or shared equipment."],
    ["Barang tidak halal di premis, termasuk makanan pekerja dan haiwan peliharaan.", "Non-halal items on site, including staff food and pets."],
    ["Dokumen tidak sama dengan keadaan premis.", "The documents don't match the site."],
    ["Pekerja Muslim tiada atau tidak cukup.", "Muslim staff are absent or too few."],
    ["Tandas atau longkang kotor, log perosak tidak disimpan.", "Dirty toilets or drains, pest log not kept."],
    ["Rekod tidak lengkap.", "Missing records."]]};
// common delays: BM, EN, fix BM, fix EN, tab
var DELAYS = [
  ["Dokumen tidak lengkap atau imbasan kabur", "Incomplete documents or blurry scans", "Lengkapkan Senarai semak; imbas dengan Buku (PDF)", "Finish the Checklist; scan with Books (PDF)", "check"],
  ["Sijil pembekal tiada, tamat atau tidak diiktiraf", "Supplier certificates missing, expired or not recognised", "Tab Pembekal dengan peringatan tamat tempoh", "Suppliers tab with expiry reminders", "sup"],
  ["Kategori atau pengeluar sijil salah", "Wrong category or issuer", "Panduan langkah 2–3", "Guide steps 2–3", "guide"],
  ["Premis belum sedia", "Site not ready", "Audit olok-olok ≥ 90%", "Mock audit ≥ 90%", "audit"],
  ["NCR lambat ditutup", "NCR closed late", "Tab NCR dengan kiraan hari", "NCR tab with countdown", "ncr"],
  ["Bayaran lewat atau lambat membalas", "Late payment or slow replies", "Tarikh dan peringatan di Status", "Status dates and reminders", "status"],
  ["Sijil tamat sebelum diperbaharui", "Certificate expires before renewal", "Peringatan 4 bulan dan 3 bulan + 1 minggu sebelum tamat", "Renewal reminders 4 months and 3 months + 1 week before", "status"]];
var SRC = [
  ["MYeHALAL (rasmi / official)", "https://myehalal.halal.gov.my"], ["Halal Malaysia (JAKIM)", "https://www.halal.gov.my"],
  ["chemlinked: MPPHM 2020", "https://cosmetic.chemlinked.com/cosmepedia/malaysias-halal-certification-procedure-manual-mpphm-2020"],
  ["mishu.my: requirements", "https://mishu.my/blog/business-licenses/halal-certification-requirements/"],
  ["scoop.my: cost for small businesses", "https://www.scoop.my/news/227187/is-it-costly-for-small-businesses-to-obtain-halal-certification/"],
  ["al-barakah.com.my: halal certificate", "https://al-barakah.com.my/halal-certificate/"],
  ["factoryhub.my: recognised foreign bodies 2026", "https://www.factoryhub.my/en/blog/jakim-halal-hub-malaysia-factory-requirements-certification-guide-2026"],
  ["accountingmalaysia.com: renewal", "https://accountingmalaysia.com/guides/halal-cert-renewal-malaysia/"],
  ["bionutricia.com: renewal & surveillance audits", "https://bionutricia.com/2026/09/25/halal-certification-renewal-surveillance-audit/"]];
window.MOHON_DB = {CHECKED: CHECKED, SIZE: SIZE, SIZE_NOTE: SIZE_NOTE, PROC_FEE: PROC_FEE, YEARS: YEARS, CAT: CAT, STEPS: STEPS, GROUPS: GROUPS, CHECK: CHECK,
  AREAS: AREAS, AUDIT: AUDIT, COSTS: COSTS, HAS: HAS, TRAPS: TRAPS, DELAYS: DELAYS, SRC: SRC};
})();
