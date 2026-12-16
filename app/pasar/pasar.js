/* My Ihsan · Pasar / Bazaar screens (0.8.73). ES5. docs/plans/bazaar-pasar.md Part A; design from docs/mockup/bazaar-pasar/pasar.
   Opened from the 🏪 button next to 🔔 in the top bar (hidden in kids mode with the rest of the top-bar buttons).
   A full-screen page (#psPage) with its own small router: browse → listing / post / mine / saved. Back (phone or ‹) steps back. */
(function(){
"use strict";
var H=window.PSH, A=window.PasarApi, ST={scr:"browse", stack:[], f:{sec:"goods", scope:"zone", cat:"all", sub:"", q:""}, items:[], page:0, more:true, busy:false, cur:null, draft:null, mineTab:"active"};
var COLS_K="ihsan_pasar_cols", HRULES_K="ihsan_pasar_hrules2", SAVED_K="ihsan_pasar_saved", BLOCK_K="ihsan_pasar_block", TERMS_K="ihsan_pasar_terms2", PHONE_K="ihsan_pasar_phone", NAME_K="ihsan_pasar_name", DRAFT_K="ihsan_pasar_draft";
function L(ms, en){ return L2x(ms, en); }
function E(s){ return H.esc(s); }
function ld(k, d){ return H.load(k, d); }
function save(k, v){ H.save(k, v); }
function toast(m){ H.toast(m); }
function N_(){ return H.N(); }

// inline stroke icons (no living beings)
var I={
  all:'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z',
  gift:'M4 8h16v4H4zM12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5',
  books:'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
  kids:'M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M8 21v-5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v5',
  home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  clothing:'M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z',
  food:'M2 12h20M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8M4 8l16-4M8.86 6.78l-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8',
  services:'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
  electronics:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.01',
  livestock:'M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6',
  others:'M12 2l2.4 7.2H22l-6 4.6 2.3 7.2-6.3-4.5-6.3 4.5L8 13.8 2 9.2h7.6z',
  pin:'M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  heart:'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z',
  search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  back:'M15 18l-6-6 6-6',
  plus:'M12 5v14M5 12h14',
  wa:'M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.5A8.4 8.4 0 1 1 21 11.5z',
  call:'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2z',
  flag:'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7',
  block:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM4.9 4.9l14.2 14.2',
  share:'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13',
  refresh:'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
  shield:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  camera:'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  stall:'M3 9l1.5-5h15L21 9M3 9h18M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M5 12v9h14v-9M10 21v-5h4v5',
  goods:'M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0',
  hantar:'M1 4h14v12H1zM15 8h4l4 4v4h-8zM5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  baby:'M10 3v8H3a7 7 0 0 0 14 0V7a4 4 0 0 0-4-4zM17 7h3M7 22a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 22a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  appliance:'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM4 10h16M8 5v2M8 13v3',
  sport:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
  vehicle:'M3 13l2-6h14l2 6v5H3zM3 13h18M6 21v-3M18 21v-3M7 15.5h.01M17 15.5h.01',
  pet:'M2 12h20a10 7 0 0 1-20 0zM6 21h12M9 8l1-3M15 8l-1-3',
  edu:'M22 9 12 4 2 9l10 5 10-5zM6 11v5c3 2 9 2 12 0v-5M22 9v6',
  clean:'M9 2h6v4H9zM7 6h10l1 16H6zM12 10v7',
  event:'M12 3 2 20h20zM12 3v17M8 20l4-7 4 7',
  tailor:'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12',
  care:'M12 2.7s6 6.6 6 11.3a6 6 0 0 1-12 0c0-4.7 6-11.3 6-11.3z',
  auto:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1',
  digital:'M3 4h18v12H3zM8 20h8M12 16v4',
  bike:'M5 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5 16h5l3-6h3l3 6M13 10l-2-3H8',
  cycle:'M5.5 19a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM18.5 19a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5.5 15.5l4-7h6l3 7M9.5 8.5H7M15.5 8.5 14 5h2.5',
  suv:'M2 16v-5l2.5-5h12l3 5H22v5zM2 11h20M6.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  pickup:'M1 16v-5h9V6h6l3.5 5H23v5zM10 11h13M5.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  van:'M2 6h13l5 5v6H2zM15 6v5h5M6.5 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16.5 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  tolong:'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7zM12 8v6M9 11h6',
  info:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
  map:'M9 3 3 6v15l6-3 6 3 6-3V3l-6 3zM9 3v15M15 6v15',
  eye:'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6'
};
I.services=I.services; I.repair=I.services; I.school=I.kids; I.tech=I.electronics; I.caring=I.heart; I.othersvc=I.others; I.lorry=I.hantar; I.car=I.vehicle;
function ic(n, sz, extra){ return '<svg class="psI" width="'+(sz||18)+'" height="'+(sz||18)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'+(extra||'')+'><path d="'+(I[n]||I.others)+'"/></svg>'; }
// 0.8.78 (owner): three sections, Goods · Services · Hantar (delivery), each with main categories and subs (codes in api.js TREE)
var NM={goods:["Barang","Goods"], services:["Servis","Services"], hantar:["Hantar","Delivery"], all:["Semua","All"], free:["Percuma","Free"],
  books:["Buku & Islamik","Books & Islamic"], quran:["Al-Quran & mushaf","Quran & mushaf"], kitab:["Kitab agama","Religious books"], schoolbk:["Buku sekolah","School books"], novel:["Novel & bacaan","Novels & reading"], ibadah:["Barang ibadah","Prayer items"],
  baby:["Anak & bayi","Kids & baby"], kidwear:["Pakaian kanak-kanak","Kids' clothes"], stroller:["Stroller & kerusi kereta","Strollers & car seats"], babyfurn:["Katil & perabot bayi","Cots & baby furniture"], toys:["Mainan","Toys"], feed:["Penyusuan","Feeding"],
  school:["Sekolah","School"], uniform:["Pakaian seragam","Uniforms"], bag:["Beg & alat tulis","Bags & stationery"], textbook:["Buku teks & latihan","Textbooks & workbooks"], hostel:["Barang asrama","Hostel items"],
  clothing:["Pakaian","Clothing"], men:["Lelaki","Men"], women:["Wanita","Women"], shoes:["Kasut","Shoes"], bags:["Beg","Bags"], watch:["Jam & aksesori","Watches & accessories"],
  home:["Rumah & perabot","Home & furniture"], furniture:["Perabot","Furniture"], kitchen:["Dapur & pinggan","Kitchen & dishes"], decor:["Hiasan & langsir","Decor & curtains"], bedding:["Tilam & cadar","Mattresses & bedding"], tools:["Alatan & taman","Tools & garden"],
  appliance:["Perkakas elektrik","Appliances"], fridge:["Peti ais & mesin basuh","Fridges & washers"], cooling:["Kipas & aircond","Fans & air-cond"], cooker:["Periuk & dapur","Cookers & stoves"], tv:["TV & audio","TV & audio"], clean:["Pembersihan","Cleaning"],
  tech:["Telefon & komputer","Phones & computers"], phone:["Telefon & tablet","Phones & tablets"], laptop:["Komputer & laptop","Computers & laptops"], acc:["Aksesori","Accessories"], camera:["Kamera","Cameras"], console:["Konsol & permainan","Consoles & games"],
  food:["Makanan buatan sendiri","Homemade food"], kuih:["Kuih & kek","Kuih & cakes"], lauk:["Lauk & masakan","Cooked dishes"], sambal:["Sambal & perencah","Sambal & paste"], drink:["Minuman","Drinks"], dry:["Makanan kering","Dry food & snacks"],
  sport:["Sukan & riadah","Sports & outdoors"], bike:["Basikal","Bicycles"], fitness:["Kecergasan","Fitness"], sports:["Peralatan sukan","Sports gear"], outdoor:["Khemah & luar","Camping & outdoor"],
  vehicle:["Aksesori kenderaan","Vehicle parts"], car:["Kereta","Car"], moto:["Motosikal","Motorcycle"], helmet:["Topi keledar","Helmets"], tyre:["Tayar & rim","Tyres & rims"],
  pet:["Kelengkapan haiwan","Pet supplies"], petfood:["Makanan haiwan","Pet food"], cage:["Sangkar & rumah","Cages & houses"], litter:["Pasir & kebersihan","Litter & grooming"], petacc:["Aksesori haiwan","Pet accessories"],
  others:["Lain-lain","Others"], craft:["Kraf & buatan tangan","Crafts & handmade"], bulk:["Barang pukal","Bulk lots"], misc:["Pelbagai","Miscellaneous"],
  edu:["Pendidikan","Lessons"], tuition:["Tuisyen","Tuition"], mengaji:["Mengaji, Iqra' & tajwid","Quran reading & tajwid"], fardu:["Fardu ain","Fardu ain"], lang:["Bahasa","Languages"], swim:["Renang","Swimming"], skill:["Kemahiran","Skills"],
  repair:["Baiki rumah","Home repair"], plumb:["Paip","Plumbing"], elec:["Pendawaian elektrik","Electrical wiring"], aircond:["Aircond","Air-cond"], carpentry:["Tukang kayu","Carpentry"], paint:["Cat rumah","Painting"], roof:["Bumbung & bocor","Roof & leaks"], lock:["Tukang kunci","Locksmith"],
  house:["Cuci rumah","House cleaning"], sofa:["Cuci sofa & tilam","Sofa & mattress"], laundry:["Dobi","Laundry"], tank:["Tangki air","Water tank"], pest:["Kawalan serangga","Pest control"], garden:["Rumput & taman","Grass & garden"],
  event:["Majlis","Events"], catering:["Katering","Catering"], kenduri:["Masak kenduri","Kenduri cooking"], cake:["Kek tempahan","Cakes to order"], tent:["Khemah & kerusi","Tents & chairs"], ware:["Sewa pinggan & periuk","Dish & pot rental"], marhaban:["Marhaban & nasyid","Marhaban & nasyid"], photo:["Jurugambar","Photography"],
  tailor:["Jahitan","Tailoring"], sew:["Jahit baju","Dressmaking"], alter:["Ubah & baiki","Alterations"], curtain:["Langsir","Curtains"], embroid:["Sulaman","Embroidery"], tudung:["Tudung","Tudung"],
  care:["Kesihatan & dandanan","Wellness & grooming"], bekam:["Bekam","Cupping"], urut:["Urut (sama jantina)","Massage (same gender)"], andam:["Andaman","Bridal make-up"], hair:["Gunting rambut","Haircut"], pantang:["Jaga pantang","Postnatal care"],
  caring:["Penjagaan","Care"], child:["Jaga anak","Childcare"], elder:["Jaga warga emas","Elder care"], patient:["Jaga pesakit","Patient care"], petcare:["Jaga haiwan","Pet sitting"],
  auto:["Kenderaan","Vehicle services"], mechanic:["Mekanik","Mechanic"], battery:["Bateri & tayar","Battery & tyres"], wash:["Cuci kereta","Car wash"], motosvc:["Baiki motosikal","Motorcycle repair"],
  digital:["Digital & cetak","Digital & print"], fix:["Baiki telefon & komputer","Phone & PC repair"], design:["Reka bentuk","Design"], type:["Taip & terjemah","Typing & translation"], video:["Video & suntingan","Video editing"], web:["Laman web","Websites"], print:["Cetak & fotostat","Printing"],
  othersvc:["Servis lain","Other services"], lift:["Tolong angkat (tanpa kenderaan)","Moving help (no vehicle)"], help:["Pembantu am","General help"], svcmisc:["Pelbagai","Miscellaneous"],
  van:["Van","Van"], lorry:["Lori","Lorry"], cycle:["Basikal","Bicycle"], suv:["SUV / MPV","SUV / MPV"], pickup:["Pikap","Pickup"], tolong:["Tolong (percuma)","Tolong (free help)"], moto_r:["Motosikal","Motorcycle"]};
var TINT={books:["#17402b","#8fe3b5"],baby:["#3f2c17","#f2c27a"],school:["#3a3317","#ecd77a"],clothing:["#2b2547","#c4b5ff"],home:["#1d3d38","#8fe0d2"],appliance:["#1d3340","#9fd4f0"],tech:["#22284a","#b3bcff"],food:["#45321a","#f5cf7e"],
  sport:["#173a2a","#9be8b0"],vehicle:["#2e2e33","#cfd3dc"],pet:["#3a2a1c","#e8b98f"],others:["#3a2236","#f2b3de"],
  edu:["#17402b","#8fe3b5"],repair:["#143350","#8cc4ff"],clean:["#173a3a","#8fe8e0"],event:["#45321a","#f5cf7e"],tailor:["#2b2547","#c4b5ff"],care:["#3a1f2a","#f2a8c0"],caring:["#3a2236","#f2b3de"],auto:["#2e2e33","#cfd3dc"],digital:["#22284a","#b3bcff"],othersvc:["#3a3317","#ecd77a"],
  bike:["#143350","#8cc4ff"],cycle:["#173a2a","#9be8b0"],car:["#2e2e33","#cfd3dc"],suv:["#22284a","#b3bcff"],pickup:["#3a2a1c","#e8b98f"],van:["#1d3d38","#8fe0d2"],lorry:["#45321a","#f5cf7e"],tolong:["#17402b","#8fe3b5"]};
function nm(c){ if(c==="bike" && arguments[1]==="hantar") c="moto_r"; var r=NM[c]; return r?L(r[0], r[1]):E(String(c||"")); }   /* unknown codes from the server are escaped too */
function catName(c, sec){ return nm(c, sec||A.secOf(c)); }
function secOf(it){ return it && it.section || "goods"; }
function cols(){ var n=+ld(COLS_K, 3); return n>=2 && n<=5 ? n : 3; }
// 0.9.23 (safe launch): no starting rate card and no trip estimate. The rider types their own rates; My Ihsan never prices a trip.
var LICS=[["B2","B2 (motosikal ≤ 250 cc)","B2 (motorcycle ≤ 250 cc)"],["B","B (motosikal)","B (motorcycle)"],["D","D (kereta / van)","D (car / van)"],["E","E (lori)","E (lorry)"],["GDL","GDL (barang)","GDL (goods)"]];
var BANNER=["My Ihsan ialah papan notis percuma. Kami tidak mengatur, menetapkan harga atau membayar penghantaran. Berurusan terus dengan penghantar, yang bertanggungjawab ke atas lesen dan insurans mereka sendiri.","My Ihsan is a free noticeboard. We do not arrange, price or pay for deliveries. Deal directly with the rider, who is responsible for their own licences and insurance."];
var DECLT={reg:["Kenderaan saya didaftarkan untuk kegunaan komersial / barang","My vehicle is registered for commercial / goods use"],apad:["Saya ada permit pengangkutan barang APAD yang sah","I hold a valid APAD goods carrier permit"],ins:["Insurans saya meliputi penghantaran komersial","My insurance covers commercial deliveries"],goods:["Barang sahaja. Saya tidak membawa penumpang","Goods only. I don't carry passengers"]};
var BANLIST=["Ubat (preskripsi, ubat kuat, insulin)","Medicines (prescription, sex pills, insulin)","Vape, rokok, tembakau, shisha","Vapes, cigarettes, tobacco, shisha","Senjata, peluru, airsoft, semburan lada","Weapons, bullets, airsoft, pepper spray","Arak, babi, judi, dadah","Alcohol, pork, gambling, drugs","Haiwan peliharaan yang perlu permit dan hidupan liar","Pets that need a permit, and wildlife","Barang tiruan, IC atau lesen palsu","Counterfeits, fake IC or licences"];
function banList(){ var o=[]; for(var i=0;i<BANLIST.length;i+=2) o.push('<li>'+L(BANLIST[i],BANLIST[i+1])+'</li>'); return '<ul class="psBanL">'+o.join("")+'</ul>'; }
var US="myihsan.app@gmail.com";
var STN={JHR:"Johor",KDH:"Kedah",KTN:"Kelantan",MLK:"Melaka",NGS:"Negeri Sembilan",NSN:"Negeri Sembilan",PHG:"Pahang",PRK:"Perak",PLS:"Perlis",PNG:"Pulau Pinang",SBH:"Sabah",SWK:"Sarawak",SGR:"Selangor",TRG:"Terengganu",WLY:"W.P.",KUL:"Kuala Lumpur",PJY:"Putrajaya",LBN:"Labuan"};
function stName(c){ return STN[String(c||"").toUpperCase()]||String(c||""); }

// ---------- where am I (prayer data only, never GPS) ----------
function here(){ return H.here(); }

// ---------- small helpers ----------
function age(iso){ var m=Math.max(1, Math.round((Date.now()-new Date(iso).getTime())/6e4)); if(m<60) return m+" min"; var h=Math.round(m/60); if(h<24) return h+(H.S().lang==="en"?" h":" j"); return Math.round(h/24)+(H.S().lang==="en"?" d":" h"); }
function left(iso){ var d=Math.ceil((new Date(iso).getTime()-Date.now())/864e5); return d; }
function priceChip(it){ if(secOf(it)==="hantar") return it.cat==="tolong"?'<span class="psPc free">'+L("PERCUMA","FREE")+'</span>':'<span class="psPc svc">'+L("dari RM ","from RM ")+fmtP(((it.extra||{}).rate||{}).base||0)+'</span>'; if(it.kind==="free") return '<span class="psPc free">'+L("PERCUMA","FREE")+'</span>'; if(it.kind==="service") return '<span class="psPc svc">'+(it.price!=null?"RM "+fmtP(it.price):L("SERVIS","SERVICE"))+'</span>'; return '<span class="psPc rm">'+(it.currency&&it.currency!=="MYR"?E(it.currency)+" ":"RM ")+fmtP(it.price)+'</span>'; }
function fmtP(p){ var n=+p; return (n%1?n.toFixed(2):String(n)); }
function saved(){ return ld(SAVED_K, {}) || {}; }
function blocked(){ return ld(BLOCK_K, []) || []; }
function waNum(p){ var t=String(p||"").replace(/\D/g,""); if(t[0]==="0") t="6"+t; return t; }
function errText(e){ var k=e && e.err; return ({signin:L("Sila log masuk dahulu.","Please sign in first."), offline:L("Tiada sambungan. Cuba lagi.","No connection. Try again."),
  limit_day:L("Had 5 iklan sehari dicapai. Cuba esok.","You've reached 5 posts today. Try tomorrow."), limit_live:L("Anda sudah ada 30 iklan aktif.","You already have 30 live listings."),
  duplicate:L("Tajuk yang sama sudah dihantar hari ini.","You posted the same title today."), banned_words:L("Barang ini tidak dibenarkan dalam Pasar.","This item isn't allowed in Pasar."),
  renew_limit:L("Iklan ini sudah diperbaharui 3 kali.","This listing was renewed 3 times already."), limit_reveal:L("Had 30 nombor sehari dicapai.","You've reached 30 numbers today."),
  platform:L("Log masuk tidak tersedia di sini. Kemas kini aplikasi dan cuba lagi.","Sign-in isn't available here. Update the app and try again."), noapple:L("Log masuk dengan Apple belum sedia dalam versi ini. Guna Google.","Sign in with Apple isn't ready in this version. Use Google."),
  title:L("Tajuk 3 hingga 60 aksara.","Title: 3 to 60 characters."), body:L("Teks paling banyak 200 aksara.","Text: 200 characters at most."), price:L("Harga tidak sah.","That price isn't valid."), section:L("Pilih bahagian.","Choose a section."), cat:L("Pilih kategori.","Choose a category."), sub:L("Pilih jenis.","Choose a type."),
  passenger:L("Hantar untuk barang sahaja. Tawaran tumpang atau penumpang tidak dibenarkan.","Hantar is for goods only. Rides and passenger offers aren't allowed."), decl:L("Kereta dan SUV: tandakan keempat-empat pengakuan dahulu.","Car and SUV: tick all four declarations first."), halal:L("Jangan tulis \"halal\" kecuali makanan ini ada sijil halal JAKIM. Tandakan kotak sijil, atau buang perkataan itu.","Don't write \"halal\" unless this food has a JAKIM halal certificate. Tick the certificate box, or remove the word."), seller:L("Nama penjual: 2 hingga 40 aksara.","Seller name: 2 to 40 characters."),
  lic:L("Servis ini perlu lesen atau sijil. Tandakan pengakuan anda.","This service needs a licence or certificate. Tick your declaration."), rate:L("Semak kad kadar: tambang asas, km dan had jarak.","Check the rate card: base fare, km and distance limit."),
  tolong_money:L("Tolong adalah bantuan percuma: jangan sebut harga, bayaran atau upah.","Tolong is free help: no prices, payment or fees."), phone:L("Nombor telefon tidak sah.","That phone number isn't valid."), zone:L("Pilih zon waktu solat dahulu.","Choose your prayer zone first."), not_admin:L("Akaun ini bukan moderator.","This account isn't a moderator."), gone:L("Iklan ini sudah tiada.","This listing is gone."), self:L("Anda tidak boleh menyekat diri sendiri.","You can't ban yourself.")}[k]) || (L("Ada masalah. Cuba lagi.","Something went wrong. Try again.")+(e && e.status?" ("+e.status+(e.where?" · "+e.where:"")+(e.msg?" · "+e.msg:"")+")":"")); }   // 0.8.79: unknown errors show the server's short reason, so a screenshot tells what failed

// ---------- page ----------
// 0.8.75: open(host, onExit) puts the page inside a host (the Donate · Gifts · Bazaar tabs page); Back at the first screen then calls onExit
function page(){ var el=document.getElementById("psPage"); if(el && ST.host && el.parentNode!==ST.host){ el.parentNode.removeChild(el); el=null; }
  if(!el){ el=document.createElement("div"); el.id="psPage"; el.className="psPage"+(ST.host?" psEmbed":""); el.setAttribute("role", ST.host?"region":"dialog"); el.setAttribute("aria-label", L("Pasar","Bazaar")); (ST.host||document.body).appendChild(el); } return el; }
function isOpen(){ var el=document.getElementById("psPage"); return !!(el && !el.classList.contains("hidden")); }
function open(host, onExit){ ST.host=host||null; ST.onExit=onExit||null; var el=page(); el.classList.remove("hidden"); document.body.classList.add("psOpen"); ST.scr="browse"; ST.stack=[]; if(!here().abroad && ST.f.scope==="all" && !ST._userScope) ST.f.scope="zone"; if(here().abroad) ST.f.scope="all";
  draw(); load0(); A.refreshCfg(function(){ if(isOpen() && ST.scr==="browse") { draw(); load0(); } }); }
function close(){ var el=document.getElementById("psPage"); if(el){ el.classList.add("hidden"); el.innerHTML=""; if(ST.host && el.parentNode) el.parentNode.removeChild(el); } ST.host=null; ST.onExit=null; document.body.classList.remove("psOpen"); }
function nav(scr, data){ ST.stack.push({scr:ST.scr, cur:ST.cur, y:page().querySelector(".psBody")?page().querySelector(".psBody").scrollTop:0}); ST.scr=scr; if(data!==undefined) ST.cur=data; draw(); var b=page().querySelector(".psBody"); if(b) b.scrollTop=0; }
function back(){ var sh=page().querySelector(".psSheet"); if(sh){ sh.parentNode.removeChild(sh); return true; }
  if(!ST.stack.length){ if(ST.onExit){ var ex=ST.onExit; ex(); } else close(); return true; } var p=ST.stack.pop(); ST.scr=p.scr; ST.cur=p.cur; draw(); var b=page().querySelector(".psBody"); if(b) b.scrollTop=p.y||0; return true; }

function head(title, sub, right){ return '<header class="psHead">'+(ST.host && !ST.stack.length ? '' : '<button class="psRB" data-a="back" aria-label="'+L("Kembali","Back")+'">'+ic("back",20)+'</button>')+'<div class="psHT"><small>'+E(sub||L("SUITE","SUITE"))+'</small><h1>'+title+'</h1></div>'+(right||"")+'</header>'; }
function previewBar(){ return A.live()?'':'<div class="psPrev">'+ic("shield",14)+' <span><b>'+L("Pratonton","Preview")+':</b> '+L("Pasar belum disambungkan. Iklan contoh sahaja; iklan anda kekal dalam telefon ini.","Pasar isn't connected yet. Sample listings only; your posts stay on this phone.")+'</span></div>'; }

function draw(){ var el=page(); if(!A.on()){ el.innerHTML=head('Pasar <span>· '+L("Bazaar","Bazaar")+'</span>')+'<div class="psBody">'+resting()+'</div>'; bind(el); return; }
  var f={browse:vBrowse, listing:vListing, post:vPost, mine:vMine, saved:vSaved, account:vAccount, mod:vMod}[ST.scr]||vBrowse; el.innerHTML=f(); bind(el); }
function resting(){ return '<div class="psEmpty">'+ic("stall",64)+'<h3>'+L("Pasar sedang berehat","Pasar is resting")+'</h3><p>'+L("Kami sedang membuat penyelenggaraan. Cuba lagi sebentar nanti.","We're doing some maintenance. Try again soon.")+'</p></div>'; }

// ---------- browse ----------
function sizer(){ var n=cols(); return '<div class="psSz" role="group" aria-label="'+L("Saiz jubin","Tile size")+'"><button data-gz="1" aria-label="'+L("Lebih kecil (lebih banyak)","Smaller (more)")+'">−</button><b>'+n+'</b><button data-gz="-1" aria-label="'+L("Lebih besar","Bigger")+'">＋</button></div>'; }
function chips(sec){ var a=[["all"]]; if(sec==="goods") a.push(["free","gift"]); A.TREE[sec].forEach(function(c){ a.push([c[0]]); }); return a; }
function vBrowse(){ var h=here(), s=ST.f, hn=s.sec==="hantar", subs=s.cat && s.cat!=="all" && s.cat!=="free" ? A.subsOf(s.cat) : [];
  var scopeTxt=s.scope==="zone"&&!h.abroad?E(h.town)+" · "+E(h.zone):s.scope==="state"&&!h.abroad?L("Negeri ","State ")+E(h.state):L("Seluruh Malaysia","All Malaysia");
  var r=(hn?'':sizer())+'<button class="psRB" data-a="saved" aria-label="'+L("Disimpan","Saved")+'">'+ic("heart",18)+'</button><button class="psRB" data-a="mine" aria-label="'+L("Iklan saya","My listings")+'">'+ic("list",18)+'</button>';
  var x=head('Pasar <span>· '+L("Pasar","Bazaar")+'</span>', L("SUITE","SUITE"), r)+previewBar()+
    '<div class="psSecs" role="tablist">'+A.SECS.map(function(k){ return '<button role="tab" aria-selected="'+(s.sec===k)+'" class="psSec'+(s.sec===k?' on':'')+'" data-sec="'+k+'">'+ic(k==="services"?"services":k,17)+'<span>'+nm(k)+'</span></button>'; }).join("")+'</div>'+
    '<div class="psSearch"><label>'+ic("search",17)+'<input id="psQ" type="search" enterkeyhint="search" maxlength="40" placeholder="'+(hn?L("Cari penghantar","Search riders"):s.sec==="services"?L("Cari servis","Search services"):L("Cari barang","Search items"))+'" value="'+E(s.q)+'"></label><button class="psScope" data-a="scope">'+ic("pin",15)+'<span>'+scopeTxt+'</span> ▾</button></div>'+
    '<div class="psCats">'+chips(s.sec).map(function(c){ return '<button class="psCat'+(s.cat===c[0]?' on':'')+'" data-cat="'+c[0]+'">'+ic(c[1]||c[0],15)+'<span>'+nm(c[0], s.sec)+'</span></button>'; }).join("")+'</div>'+
    (subs.length?'<div class="psSubs">'+[""].concat(subs).map(function(k){ return '<button class="psSub'+(s.sub===k?' on':'')+'" data-sub="'+k+'">'+(k?nm(k):L("Semua","All"))+'</button>'; }).join("")+'</div>':'')+
    '<div class="psBody" id="psScroll">'+(hn?'<div class="psBan">'+ic("info",15)+'<span>'+L(BANNER[0],BANNER[1])+'</span></div><button class="psRule" data-a="hrules">'+ic("info",15)+'<span>'+L("Cara Hantar berfungsi: direktori sahaja, harga dipersetujui sendiri","How Hantar works: a directory only, you agree the price yourselves")+'</span> ›</button>':'')+
    '<div class="psRow"><b>'+(hn?L("Penghantar & Tolong berdekatan","Riders & Tolong near you"):L("Terkini berdekatan","Fresh near you"))+'</b> <span class="mut">· '+ST.items.length+(ST.more?'+':'')+'</span><button class="psMini" data-a="refresh" aria-label="'+L("Muat semula","Refresh")+'">'+ic("refresh",14)+'</button></div>';
  var bl=blocked(), its=ST.items.filter(function(it){ return bl.indexOf(it.owner)<0; });
  if(!its.length && !ST.busy) x+='<div class="psEmpty">'+ic(hn?"hantar":"gift",64)+'<h3>'+L("Belum ada iklan di sini","Nothing here yet")+'</h3><p>'+(hn?L("Daftar sebagai penghantar dengan kad kadar anda sendiri, atau tawarkan Tolong percuma kepada jiran.","List yourself as a rider with your own rate card, or offer free Tolong to neighbours."):L("Jadilah yang pertama: beri sesuatu percuma, jual barang terpakai atau iklankan servis anda.","Be the first: give something away, sell something you don't use or list your service."))+'</p><button class="btn gold" data-a="post">⊕ '+L("Iklan","Post")+'</button></div>';
  x+=(hn?'<div class="psRiders">'+its.map(rider).join("")+'</div>':'<div class="psGrid c'+cols()+'">'+its.map(card).join("")+'</div>')+(ST.busy?'<div class="psLoad"><i></i>'+L("Memuatkan…","Loading…")+'</div>':(!ST.more && its.length?'<div class="psEnd">'+L("Itu sahaja buat masa ini","That's all for now")+'</div>':''))+'</div>'+
    '<button class="psFab" data-a="post">'+ic("plus",22)+'<span>'+L("Iklan","Post")+'</span></button>';
  return x; }
function card(it, i){ if(secOf(it)==="hantar") return rider(it, i); var t=TINT[it.cat]||TINT.others, sv=!!saved()[it.id], th=it.photos&&it.photos[0]?A.photoUrl(it.photos[0], true):"";
  return '<div class="psCard" style="animation-delay:'+Math.min(i||0,10)*40+'ms"><button class="psCardB" data-open="'+E(it.id)+'"><div class="psTh" style="background:'+t[0]+'">'+(th?'<img src="'+E(th)+'" alt="" loading="lazy">':'<i class="psDots"></i>'+ic(it.cat, 54, ' style="color:'+t[1]+'"'))+priceChip(it)+
    (it.kind==="free"&&it.status==="live"?'<span class="psRib">'+L("PERCUMA","FREE")+'</span>':'')+(it.status==="sold"?'<span class="psStamp">'+(it.kind==="free"?L("DIBERI","GIVEN"):it.kind==="service"?L("TUTUP","CLOSED"):L("TERJUAL","SOLD"))+'</span>':'')+'</div>'+
    '<div class="psCT"><div class="psTt">'+E(it.title)+'</div><div class="psMeta">'+ic("pin",11)+'<span>'+E(it.town)+' · '+age(it.created_at)+'</span></div></div></button>'+
    '<button class="psHeart'+(sv?' on':'')+'" data-save="'+E(it.id)+'" aria-label="'+L("Simpan","Save")+'" aria-pressed="'+sv+'">'+ic("heart",17, sv?' fill="currentColor"':'')+'</button></div>'; }
// Hantar: one row per rider (vehicle, own rate card) or Tolong offer
function rider(it, i){ var t=TINT[it.cat]||TINT.others, sv=!!saved()[it.id], tol=it.cat==="tolong", r=(it.extra||{}).rate||{};
  return '<div class="psRider" style="animation-delay:'+Math.min(i||0,10)*40+'ms"><button class="psRiderB" data-open="'+E(it.id)+'"><span class="psRv" style="background:'+t[0]+';color:'+t[1]+'">'+ic(it.cat,26)+'</span>'+
    '<span class="psRt"><b>'+E(it.title)+'</b><small>'+catName(it.cat, "hantar")+' · '+E(it.town)+' · '+age(it.created_at)+'</small></span>'+
    '<span class="psRp">'+(tol?'<em>'+L("PERCUMA","FREE")+'</em>':'<small>'+L("dari","from")+'</small><b>RM '+fmtP(r.base||0)+'</b>')+'</span></button>'+
    '<button class="psHeart'+(sv?' on':'')+'" data-save="'+E(it.id)+'" aria-label="'+L("Simpan","Save")+'" aria-pressed="'+sv+'">'+ic("heart",16, sv?' fill="currentColor"':'')+'</button></div>'; }
function load0(){ ST.items=[]; ST.page=0; ST.more=true; more(); }
function more(){ if(ST.busy || !ST.more || !A.on()) return; ST.busy=true; var h=here(), f={sec:ST.f.sec, scope:ST.f.scope, cat:ST.f.cat, sub:ST.f.sub, q:ST.f.q, zone:h.zone, state:h.state};
  if(ST.scr==="browse") redrawGrid();
  A.list(f, ST.page, function(e, rows){ ST.busy=false; if(e){ ST.more=false; if(e.err==="offline") toast(errText(e)); } else { rows=rows||[]; ST.items=ST.items.concat(rows); ST.page++; ST.more=rows.length===20; }
    if(isOpen() && ST.scr==="browse") redrawGrid(); }); }
function redrawGrid(){ var b=page().querySelector("#psScroll"); if(!b){ draw(); return; } var y=b.scrollTop; draw(); var b2=page().querySelector("#psScroll"); if(b2) b2.scrollTop=y; }

// ---------- listing ----------
function vListing(){ var it=ST.cur; if(!it) return head(L("Iklan","Listing"))+'<div class="psBody">'+resting()+'</div>';
  var sec=secOf(it), hn=sec==="hantar", tol=hn && it.cat==="tolong", xt=it.extra||{}, t=TINT[it.cat]||TINT.others, ph=(it.photos||[]), mine=it.owner===(A.uid()||"me") && !it.sample, sv=!!saved()[it.id];
  var x=head(E(catName(it.cat, sec)), E(nm(sec)).toUpperCase(), '<button class="psRB'+(sv?' on':'')+'" data-save="'+E(it.id)+'" aria-label="'+L("Simpan","Save")+'">'+ic("heart",18, sv?' fill="currentColor"':'')+'</button>')+'<div class="psBody psLst">'+
    '<div class="psCar">'+(ph.length?ph.map(function(p, i){ return '<button class="psPh" data-zoom="'+i+'"><img src="'+E(A.photoUrl(p, false)||A.photoUrl(p, true))+'" alt=""></button>'; }).join(""):'<div class="psPh none" style="background:'+t[0]+'"><i class="psDots"></i>'+ic(it.cat, 90, ' style="color:'+t[1]+'"')+'</div>')+'</div>'+
    (ph.length>1?'<div class="psDotsN">'+ph.map(function(p,i){ return '<i'+(i?'':' class="on"')+'></i>'; }).join("")+'</div>':'')+
    '<div class="psLB">'+priceChip(it)+(it.status==="sold"?' <span class="psPc sold">'+(it.kind==="free"?L("SUDAH DIBERI","GIVEN"):it.kind==="service"?L("DITUTUP","CLOSED"):L("SUDAH DIJUAL","SOLD"))+'</span>':'')+
    (it.sub?' <span class="psPc sub">'+E(nm(it.sub))+'</span>':'')+
    '<h2>'+E(it.title)+'</h2><div class="psMeta">'+ic("pin",12)+'<span>'+E(it.town)+' · '+E(it.zone||"")+' · '+age(it.created_at)+'</span></div>'+
    '<div class="psSeller">'+(hn?L("Penghantar","Rider"):L("Penjual","Seller"))+': <b>'+E(it.seller||L("(tiada nama)","(no name)"))+'</b>'+(it.state?' · '+E(stName(it.state)):'')+'</div>'+
    (it.body?'<p class="psTxt">'+E(it.body)+'</p>':'')+
    (sec==="services"?svcInfo(it):'')+(hn && !tol?rateCard(it):'')+
    (tol?'<div class="psNote">'+ic("tolong",14)+' '+L("Tolong ialah bantuan percuma antara jiran. Tiada bayaran, tiada upah.","Tolong is free help between neighbours. No payment, no fee.")+'</div>':'')+
    (it.cat==="food"?'<div class="psNote">'+(it.halal_own?'✓ '+L("Penjual menyatakan makanan ini ada sijil halal JAKIM.","The seller says this food has a JAKIM halal certificate.")+' ':L("Tiada sijil halal dinyatakan.","No halal certificate stated.")+' ')+L("Tidak disemak oleh My Ihsan. Tanya penjual untuk melihat sijil.","Not checked by My Ihsan. Ask the seller to show the certificate.")+'</div>':'')+
    (it.cat==="books"?'<div class="psNote">'+L("Mushaf: kendalikan dengan hormat semasa serah terima.","Mushaf: please handle it with respect when handing over.")+'</div>':'')+
    (mine?'<div class="btns"><button class="btn alt" data-a="mine">'+ic("list",16)+' '+L("Urus dalam Iklan saya","Manage in My listings")+'</button></div>':
    '<div class="psCta"><button class="psWa" data-a="wa">'+ic("wa",20)+'WhatsApp</button><button class="psCall" data-a="call">'+ic("call",18)+L("Telefon","Call")+'</button></div>'+
    '<div class="psSafe">'+ic("shield",15)+'<span>'+(hn?L(BANNER[0],BANNER[1]):L("Berjumpa di tempat awam. Jangan bayar deposit kepada orang yang tidak dikenali.","Meet in a public place. Never pay a deposit to a stranger."))+'</span></div>'+
    '<div class="psActs"><button data-a="report">'+ic("flag",15)+L("Lapor","Report")+'</button><button data-a="block">'+ic("block",15)+L("Sekat pengiklan","Block poster")+'</button><button data-a="share">'+ic("share",15)+L("Kongsi","Share")+'</button></div>')+
    '<div class="psUs"><a href="mailto:'+US+'" data-a="mailus">'+L("Hubungi My Ihsan","Contact My Ihsan")+'</a> · '+US+'</div>'+
    '</div></div>';
  return x; }
function svcInfo(it){ var xt=it.extra||{}, ar={zone:L("Zon saya","My zone"), state:L("Seluruh negeri","Whole state"), online:L("Dalam talian","Online")}[xt.area]||"";
  return '<div class="psInfo">'+(ar?'<div><span>'+L("Kawasan","Area")+'</span><b>'+E(ar)+'</b></div>':'')+(xt.times?'<div><span>'+L("Masa","Times")+'</span><b>'+E(xt.times)+'</b></div>':'')+
    (it.price!=null?'<div><span>'+L("Harga dari","Price from")+'</span><b>RM '+fmtP(it.price)+'</b></div>':'')+
    (xt.lic?'<div><span>'+L("Lesen / sijil","Licence")+'</span><b>✓ '+L("Diakui oleh pengiklan","Declared by the poster")+'</b></div>':'')+'</div>'+
    (it.sub==="urut"?'<div class="psNote">'+L("Urut: pengamal dan pelanggan sama jantina sahaja.","Massage: same-gender practitioner and client only.")+'</div>':''); }
function rateCard(it){ var xt=it.extra||{}, r=xt.rate||{};
  return '<div class="psInfo"><div><span>'+L("Kenderaan","Vehicle")+'</span><b>'+catName(it.cat, "hantar")+'</b></div>'+((xt.lic||[]).length?'<div><span>'+L("Lesen","Licences")+'</span><b>'+E(xt.lic.join(", "))+'</b></div>':'')+
    '<div><span>'+L("Tambang asas","Base fare")+'</span><b>RM '+fmtP(r.base||0)+' · '+E(String(r.inc||0))+' km '+L("pertama","included")+'</b></div>'+
    '<div><span>'+L("Seterusnya","Then")+'</span><b>RM '+fmtP(r.perkm||0)+' / km</b></div>'+(+r.helper?'<div><span>'+L("Pembantu","Helper")+'</span><b>RM '+fmtP(r.helper)+' '+L("seorang","each")+'</b></div>':'')+
    '<div><span>'+L("Jarak maksimum","Max distance")+'</span><b>'+E(String(r.max||0))+' km</b></div></div>'+
    (DECLV_().indexOf(it.cat)>=0?'<div class="psInfo psDecl"><div><span>'+L("Pengakuan penghantar","Rider's declarations")+'</span><b>'+DECLK().map(function(k){ return ((xt.decl||{})[k]?'✓ ':'✕ ')+E(L(DECLT[k][0],DECLT[k][1])); }).join("<br>")+'</b></div></div>':'')+
    '<small class="mut">'+L("Kadar ditulis oleh penghantar sendiri. My Ihsan tidak mengira atau menyemak harga.","Rates are written by the rider. My Ihsan doesn't calculate or check prices.")+'</small>'; }
function DECLK(){ return A.DECL||["reg","apad","ins","goods"]; }
function DECLV_(){ return A.DECLV||["car","suv"]; }
function contact(how){ var it=ST.cur; if(!it) return; var sec=secOf(it), km="";
  needSign(function(){ A.reveal(it.id, function(e, ph){ if(e) return toast(errText(e)); if(!ph) return toast(L("Pengiklan tidak meletakkan nombor.","The poster didn't leave a number."));
    if(how==="call"){ N_().openUrl("tel:+"+waNum(ph)); return; }
    var msg=sec==="services"?L("Assalamualaikum, saya ingin bertanya tentang servis anda '"+it.title+"' di My Ihsan Pasar…","Assalamualaikum, I'd like to ask about your service '"+it.title+"' on My Ihsan Bazaar…"):
      sec==="hantar" && it.cat!=="tolong"?L("Assalamualaikum, saya perlukan penghantaran (My Ihsan Pasar).\nDari: \nKe: \nJarak: "+(km?km+" km":"")+"\nBarang: ","Assalamualaikum, I need a delivery (My Ihsan Bazaar).\nFrom: \nTo: \nDistance: "+(km?km+" km":"")+"\nItems: "):
      sec==="hantar"?L("Assalamualaikum, tentang tawaran Tolong anda '"+it.title+"' di My Ihsan Pasar…","Assalamualaikum, about your Tolong offer '"+it.title+"' on My Ihsan Bazaar…"):
      L("Assalamualaikum, tentang iklan anda '"+it.title+"' di My Ihsan Pasar…","Assalamualaikum, about your listing '"+it.title+"' on My Ihsan Bazaar…");
    sheet(L("Hantar di WhatsApp","Send on WhatsApp"), '<div class="psWaMsg"><textarea id="psWaT" rows="5" maxlength="400">'+E(msg)+'</textarea></div><div class="mut tiny">'+L("Nombor: ","Number: ")+'+'+E(waNum(ph))+'</div><button class="btn gold full" id="psWaGo" style="margin-top:10px">'+ic("wa",18)+' '+L("Buka WhatsApp","Open WhatsApp")+'</button>', function(sh){
      sh.querySelector("#psWaGo").onclick=function(){ var t=sh.querySelector("#psWaT").value; N_().openUrl("https://wa.me/"+waNum(ph)+"?text="+encodeURIComponent(t)); closeSheet(); }; }); }); }); }
// 0.9.23 (safe launch): goods only, no passengers; cars and SUVs only with 4 declarations; the noticeboard banner first
function hRules(cb){ var T=[BANNER,
    ["My Ihsan hanya direktori. Kami tidak memadankan kerja, menetapkan tambang, menerima bayaran atau menjejak sesiapa.","My Ihsan is only a directory. We don't match jobs, set fares, take payment or track anyone."],
    ["Penghantar menulis kad kadar sendiri. Harga sebenar dipersetujui terus antara pelanggan dan penghantar.","Riders write their own rate cards. The real price is agreed directly between customer and rider."],
    ["BARANG SAHAJA. Tiada penumpang, tiada tumpang, tiada e-hailing. Iklan yang menawarkan tumpang ditolak.","GOODS ONLY. No passengers, no lifts, no e-hailing. Posts offering rides are refused."],
    ["Kereta dan SUV hanya dengan 4 pengakuan: pendaftaran komersial, permit barang APAD, insurans penghantaran komersial dan barang sahaja.","Cars and SUVs only with 4 declarations: commercial registration, APAD goods permit, commercial delivery insurance and goods only."],
    ["Anda sendiri bertanggungjawab ke atas lesen, insurans dan permit yang sah (cth. GDL untuk kenderaan barang).","You are responsible for your own valid licence, insurance and permits (e.g. GDL for goods vehicles)."],
    ["Tolong ialah bantuan percuma tanpa bayaran atau upah.","Tolong is free help with no payment or fee."],
    ["Tiada barang larangan. Laporkan penipuan dengan butang Lapor.","No banned goods. Report scams with the Report button."]];
  sheet(L("Cara Hantar berfungsi","How Hantar works"), '<ol class="psTerms">'+T.map(function(t){ return '<li>'+L(t[0],t[1])+'</li>'; }).join("")+'</ol><button class="btn gold full" id="psHok">'+(cb?L("Saya faham","I understand"):"OK")+'</button>', function(sh){ sh.querySelector("#psHok").onclick=function(){ save(HRULES_K, Date.now()); closeSheet(); if(cb) cb(); }; }); }

// ---------- report / block ----------
function reportSheet(){ var it=ST.cur; if(!it) return;
  var R=[["scam","Penipuan / minta deposit","Scam / asks for a deposit"],["haram","Barang haram atau dilarang","Haram or banned item"],["wrong","Kategori atau harga salah","Wrong category or price"],["spam","Spam atau iklan berulang","Spam or repeated post"],["rude","Kasar atau menyinggung","Rude or offensive"],["other","Lain-lain","Something else"]];
  sheet(L("Lapor iklan ini","Report this listing"), '<div class="psRep">'+R.map(function(r, i){ return '<label class="psRepR"><input type="radio" name="psRep" value="'+r[0]+'"'+(i?'':' checked')+'><span>'+L(r[1], r[2])+'</span></label>'; }).join("")+
    '<label class="psRepR blk"><input type="checkbox" id="psRepB" checked><span>'+L("Sekat juga pengiklan ini (iklan mereka tidak dipaparkan lagi)","Also block this poster (you won't see their listings)")+'</span></label></div>'+
    '<div class="mut tiny" style="margin:6px 0 10px">'+L("3 laporan daripada orang berbeza menyembunyikan iklan serta-merta. Kami menyemak setiap laporan dalam 24 jam.","3 reports from different people hide a listing at once. We review every report within 24 hours.")+'</div><button class="btn gold full" id="psRepGo">'+L("Hantar laporan","Send report")+'</button>', function(sh){
      sh.querySelector("#psRepGo").onclick=function(){ var r=sh.querySelector('input[name="psRep"]:checked').value, b=sh.querySelector("#psRepB").checked;
        needSign(function(){ A.report(it.id, r, function(e){ if(e) return toast(errText(e)); if(b) block(it.owner, true); closeSheet();
          sheet(L("Terima kasih","Thank you"), '<div class="psThanks">'+ic("shield",54)+'<p>'+L("Laporan anda membantu memastikan Pasar selamat untuk semua.","Your report helps keep Pasar safe for everyone.")+'</p></div><button class="btn gold full" id="psTY">OK</button>', function(s2){ s2.querySelector("#psTY").onclick=function(){ closeSheet(); if(b) back(); }; }); }); }); }; }); }
function block(owner, quiet){ if(!owner || owner==="me") return; var b=blocked(); if(b.indexOf(owner)<0){ b.push(owner); save(BLOCK_K, b.slice(-500)); } if(!quiet) toast(L("Pengiklan disekat","Poster blocked")); }

// ---------- sign-in and terms ----------
// 0.9.12: Android signs in with the Drive account; the web app shows Google's own button; iPhone offers Google and Sign in with Apple
function needSign(cb){ if(A.signedIn()) return cb();
  var and=!!window.Native, ap=A.canApple(), GL=L("Log masuk dengan Google","Sign in with Google"), AL=L("Log masuk dengan Apple","Sign in with Apple");
  sheet(L("Log masuk untuk teruskan","Sign in to continue"), '<p class="psSm">'+(and?L("Melayari Pasar tidak perlu log masuk. Untuk mengiklan, melihat nombor atau melapor, log masuk dengan akaun Google yang sama seperti sandaran Drive.","Browsing needs no sign-in. To post, see a number or report, sign in with the same Google account as your Drive backup."):L("Melayari Pasar tidak perlu log masuk. Untuk mengiklan, melihat nombor atau melapor, log masuk sekali. Kami hanya menyimpan e-mel anda untuk akaun Pasar.","Browsing needs no sign-in. To post, see a number or report, sign in once. We only keep your email for your Pasar account."))+'</p>'+
    (ap?'<button class="btn full psApple" id="psSa"><svg viewBox="0 0 22 24" width="17" height="19" aria-hidden="true"><path fill="currentColor" d="M18.1 12.7c0-2.9 2.4-4.3 2.5-4.4-1.4-2-3.5-2.3-4.2-2.3-1.8-.2-3.5 1.1-4.4 1.1-.9 0-2.3-1-3.8-1-2 0-3.8 1.2-4.8 2.9-2 3.5-.5 8.7 1.5 11.6 1 1.4 2.1 3 3.6 2.9 1.5-.1 2-.9 3.8-.9 1.8 0 2.3.9 3.8.9 1.6 0 2.6-1.4 3.5-2.8 1.1-1.6 1.6-3.2 1.6-3.3 0 0-3.1-1.2-3.1-4.7zM15.2 4.1c.8-1 1.4-2.3 1.2-3.7-1.2 0-2.6.8-3.4 1.8-.8.9-1.4 2.2-1.2 3.6 1.3.1 2.6-.7 3.4-1.7z"/></svg> <span>'+AL+'</span></button>':'')+
    '<button class="btn gold full" id="psSi">'+GL+'</button>', function(sh){
    var tx=function(b, t){ (b.querySelector("span")||b).textContent=t; };
    var go=function(b, lab, prov){ b.disabled=true; tx(b, L("Sedang log masuk…","Signing in…"));
      A.signIn(function(e){ if(e){ b.disabled=false; tx(b, lab);
          if(e.err==="cancel") return;
          if(e.err==="signin" && and){ toast(L("Pilih akaun Google dahulu (⟳ di bar atas).","Choose a Google account first (⟳ in the top bar).")); return; } toast(errText(e)); return; }
        closeSheet(); cb(); }, prov); };
    sh.querySelector("#psSi").onclick=function(){ go(this, GL, "google"); };
    var sa=sh.querySelector("#psSa"); if(sa) sa.onclick=function(){ go(this, AL, "apple"); }; }); }
// 0.9.23 (safe launch): short Terms of use, the prohibited list and an 18+ confirmation, accepted once before the first post
function needTerms(cb){ if(ld(TERMS_K, 0)) return cb();
  var T=[["My Ihsan ialah papan notis percuma. Kami hanya memaparkan iklan; kami bukan penjual, pembeli, penghantar atau ejen, dan tidak menerima bayaran.","My Ihsan is a free noticeboard. We only show listings; we are not the seller, buyer, rider or agent, and we take no payment."],
    ["Urusan jual beli, harga, penghantaran dan bayaran adalah antara anda dan pihak lain sahaja. Anda bertanggungjawab ke atas iklan anda, lesen, permit dan insurans anda.","Deals, prices, delivery and payment are only between you and the other person. You are responsible for your listing, licences, permits and insurance."],
    ["Hanya barang dan servis yang halal dan sah di Malaysia. Jangan tulis \"halal\" untuk makanan kecuali ada sijil halal JAKIM.","Only halal items and services that are legal in Malaysia. Don't write \"halal\" for food unless it has a JAKIM halal certificate."],
    ["Iklan anda awam. Nama penjual dan negeri dipaparkan; nombor anda hanya untuk pengguna log masuk. Jangan tulis alamat rumah.","Your listing is public. Your seller name and state are shown; your number only to signed-in users. Don't write your home address."],
    ["Kami menyimpan rekod teks setiap iklan (tajuk, penjual, tarikh, harga, tanpa gambar) selama 3 tahun seperti dikehendaki undang-undang perdagangan elektronik, kemudian memadamnya.","We keep a text record of every listing (title, seller, date, price, no photos) for 3 years as e-commerce law requires, then delete it."],
    ["Iklan yang dilaporkan boleh dibuang dan akaun boleh disekat. Aduan: "+US,"Reported listings can be removed and accounts can be banned. Complaints: "+US]];
  sheet(L("Terma penggunaan Pasar","Pasar terms of use"), '<ol class="psTerms">'+T.map(function(t){ return '<li>'+L(t[0],t[1])+'</li>'; }).join("")+'</ol>'+
    '<div class="psBanH">'+L("Tidak dibenarkan","Not allowed")+'</div>'+banList()+
    '<label class="psChk"><input type="checkbox" id="psT18"><span>'+L("Saya berumur 18 tahun atau lebih","I am 18 or older")+'</span></label>'+
    '<label class="psChk"><input type="checkbox" id="psTag"><span>'+L("Saya bersetuju dengan terma ini","I agree to these terms")+'</span></label>'+
    '<button class="btn gold full" id="psTok" disabled>'+L("Saya setuju","I agree")+'</button>', function(sh){
      var a=sh.querySelector("#psT18"), b=sh.querySelector("#psTag"), ok=sh.querySelector("#psTok"), up=function(){ ok.disabled=!(a.checked && b.checked); };
      a.onchange=up; b.onchange=up;
      ok.onclick=function(){ if(!(a.checked && b.checked)) return; save(TERMS_K, {at:Date.now(), adult:true, v:2}); closeSheet(); cb(); }; }); }

// ---------- post: one compact screen (0.8.78 owner: 3 photos in a row, details under them, Preview + Post) ----------
function fresh(sec){ return {section:sec||"goods", cat:"", sub:"", title:"", body:"", price:"", phone:ld(PHONE_K, ""), seller:ld(NAME_K, ""), halal_own:false, extra:{}, pics:[]}; }
function startPost(edit){ var h=here(); if(h.abroad && !edit) return toast(L("Pasar untuk Malaysia buat masa ini.","Pasar is for Malaysia for now."));
  needTerms(function(){ needSign(function(){ var d;
    if(edit) d={id:edit.id, section:secOf(edit), cat:edit.cat, sub:edit.sub||"", title:edit.title, body:edit.body||"", price:edit.price==null?"":(+edit.price).toFixed(2), phone:"", halal_own:!!edit.halal_own, extra:JSON.parse(JSON.stringify(edit.extra||{})), seller:edit.seller||ld(NAME_K, ""), pics:[], edit:true};
    else { d=ld(DRAFT_K, null); if(!d || !d.section || A.SECS.indexOf(d.section)<0 || (d.cat && A.secOf(d.cat)!==d.section)){ d=fresh(ST.f.sec); } d.extra=d.extra||{}; d.pics=(d.pics||[]).slice(0, A.LIM.photos);
      if(!d.title && !d.pics.length && d.section!==ST.f.sec){ d.section=ST.f.sec; d.cat=""; d.sub=""; } }
    if(d.section==="hantar" && !d.cat) setVeh(d, "bike");
    if(d.ai && d.ai.busy) d.ai=null; ST.draft=d; nav("post"); }); }); }
function setVeh(d, v){ d.cat=v; d.sub=""; if(v!=="tolong"){ var r=d.extra.rate||{}; if(!d.extra.rate){ d.extra.rate={base:"", inc:"", perkm:"", helper:"", max:""}; } d.extra.veh=v; d.extra.lic=d.extra.lic||[]; d.extra.decl=d.extra.decl||{}; d.price=""; } else { d.extra={}; d.price=""; } }
function keepDraft(){ if(ST.draft && !ST.draft.edit){ var d={}; for(var k in ST.draft) if(ST.draft.hasOwnProperty(k)) d[k]=ST.draft[k]; save(DRAFT_K, d); } }
function fmtIn(p){ return p===""||p==null||!(+p>0)?"":"RM "+(+p).toFixed(2); }
function vPost(){ var d=ST.draft, h=here(), sec=d.section, hn=sec==="hantar", tol=hn && d.cat==="tolong", rid=hn && !tol, xt=d.extra||{}, tl=A.clen(d.title), bl=A.clen(d.body), pct=Math.min(1, bl/200), col=bl>200?"#e0605a":bl>=170?"#c9a646":"#3ec27f";
  var x=head(d.edit?L("Ubah iklan","Edit listing"):L("Iklan baharu","New listing"), L("PASAR","BAZAAR"))+previewBar()+'<div class="psBody psForm">';
  if(!d.edit) x+='<div class="psTog psTogS">'+A.SECS.map(function(k){ return '<button data-psec="'+k+'" class="'+(sec===k?'on':'')+'">'+ic(k,15)+' '+nm(k)+'</button>'; }).join("")+'</div>';
  x+='<div class="psPics3">';
  for(var i=0;i<A.LIM.photos;i++){ var p=d.pics[i];
    x+=p?'<div class="psPic"><img src="'+p.thumb+'" alt=""><button data-rmpic="'+i+'" aria-label="'+L("Buang","Remove")+'">✕</button><small>'+(i?'':L("Utama","Cover"))+'</small></div>':
      i===d.pics.length?'<button class="psAddPic" data-a="addpic">'+ic("camera",24)+'<span>'+(i?L("Tambah","Add"):L("Gambar","Photo"))+' '+(i+1)+'/'+A.LIM.photos+'</span></button>':'<div class="psSlot"></div>'; }
  x+='</div>'+(hn?'':aiBox(d))+
    (d.ai && d.ai.done && d.ai.price && !hn?'<div class="psAiN">✨ '+L("Anggaran harga AI: ","AI price guide: ")+'<b>RM '+E(String(d.ai.price))+'</b> <button class="psAiB sm" data-a="aiprice">'+L("Guna","Use")+'</button></div>':'');
  if(hn) x+='<div class="psVeh">'+["cycle","bike","car","suv","van","pickup","lorry","tolong"].map(function(v){ return '<button data-veh="'+v+'" class="'+(d.cat===v?'on':'')+'">'+ic(v==="car"?"vehicle":v,18)+'<span>'+catName(v, "hantar")+'</span></button>'; }).join("")+'</div>';
  x+='<label class="psF">'+L("Tajuk","Title")+' <small id="psTl">'+tl+'/60</small><input id="psT" maxlength="70" value="'+E(d.title)+'" placeholder="'+(rid?L("cth. Penghantar motosikal, Subang","e.g. Motorcycle rider, Subang"):tol?L("cth. Boleh tolong angkat barang","e.g. Can help move small items"):sec==="services"?L("cth. Kelas mengaji kanak-kanak","e.g. Quran class for children"):L("cth. Rehal kayu, masih elok","e.g. Wooden Quran stand, good condition"))+'"></label>';
  if(!hn){ var subs=d.cat?A.subsOf(d.cat):[];
    x+='<div class="psF2"><label class="psF">'+L("Kategori","Category")+'<select id="psC"><option value="">'+L("Pilih…","Choose…")+'</option>'+A.TREE[sec].map(function(c){ return '<option value="'+c[0]+'"'+(d.cat===c[0]?' selected':'')+'>'+nm(c[0])+'</option>'; }).join("")+'</select></label>'+
      '<label class="psF">'+L("Jenis","Type")+'<select id="psS"'+(subs.length?'':' disabled')+'><option value="">'+L("Pilih…","Choose…")+'</option>'+subs.map(function(k){ return '<option value="'+k+'"'+(d.sub===k?' selected':'')+'>'+nm(k)+(A.LICSUB.indexOf(k)>=0?' *':'')+'</option>'; }).join("")+'</select></label></div>'+
      '<div class="psF2"><label class="psF">'+(sec==="services"?L("Harga dari","Price from"):L("Harga","Price"))+'<input id="psP" class="psPrice" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="14" value="'+fmtIn(d.price)+'" placeholder="'+(sec==="services"?L("Tanya / Ask","Ask"):L("Percuma / Free","Free"))+'"></label>'+
      (d.edit?'':'<label class="psF">'+L("WhatsApp / telefon","WhatsApp / phone")+'<input id="psN" inputmode="tel" maxlength="16" value="'+E(d.phone)+'" placeholder="0123456789"></label>')+'</div>'; }
  x+='<label class="psF">'+L("Keterangan","Description")+'<div class="psTA"><textarea id="psB" rows="3" maxlength="240" placeholder="'+(rid?L("Kawasan yang anda liputi, saiz barang, masa bekerja.","Areas you cover, item sizes, working hours."):L("Keadaan, cara ambil, masa sesuai. Jangan tulis alamat rumah.","Condition, pick-up, good times. Don't write your home address."))+'">'+E(d.body)+'</textarea><svg class="psRing" width="30" height="30" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" stroke-width="3"/><circle id="psRingC" cx="18" cy="18" r="15" fill="none" stroke="'+col+'" stroke-width="3" stroke-linecap="round" stroke-dasharray="'+(94.2*pct).toFixed(1)+' 94.2" transform="rotate(-90 18 18)"/></svg><small id="psBl">'+(200-bl)+'</small></div></label>';
  if(d.cat==="food") x+='<div class="psNote warn">'+L("Jangan tulis \"halal\" kecuali makanan ini ada sijil halal JAKIM (atau JAIN negeri).","Don't write \"halal\" unless this food has a JAKIM (or state JAIN) halal certificate.")+'</div><label class="psChk"><input type="checkbox" id="psH"'+(d.halal_own?' checked':'')+'><span>'+L("Makanan ini ada sijil halal JAKIM yang sah","This food has a valid JAKIM halal certificate")+'</span></label>';
  if(sec==="services"){ x+='<div class="psF2"><label class="psF">'+L("Kawasan","Area")+'<select id="psAr">'+[["zone","Zon saya","My zone"],["state","Seluruh negeri","Whole state"],["online","Dalam talian","Online"]].map(function(o){ return '<option value="'+o[0]+'"'+((xt.area||"zone")===o[0]?' selected':'')+'>'+L(o[1],o[2])+'</option>'; }).join("")+'</select></label>'+
      '<label class="psF">'+L("Masa","Times")+'<input id="psTm" maxlength="40" value="'+E(xt.times||"")+'" placeholder="'+L("cth. Isnin–Jumaat","e.g. Mon–Fri")+'"></label></div>';
    if(A.LICSUB.indexOf(d.sub)>=0) x+='<label class="psChk"><input type="checkbox" id="psLic"'+(xt.lic?' checked':'')+'><span>'+L("Saya ada lesen / sijil yang diperlukan untuk servis ini","I hold the licence / certificate this service needs")+(d.sub==="urut"?'. '+L("Sama jantina sahaja.","Same gender only."):'')+'</span></label>'; }
  if(rid){ var r=xt.rate||{};
    x+='<div class="psF">'+L("Lesen anda","Your licences")+'<div class="psLics">'+LICS.map(function(l){ return '<button data-lic="'+l[0]+'" class="'+((xt.lic||[]).indexOf(l[0])>=0?'on':'')+'" title="'+E(L(l[1],l[2]))+'">'+l[0]+'</button>'; }).join("")+'</div></div>'+
      '<div class="psF">'+L("Kad kadar anda","Your rate card")+'<div class="psRate">'+[["base","Asas (RM)","Base (RM)"],["inc","km termasuk","km included"],["perkm","RM / km","RM / km"],["helper","Pembantu (RM)","Helper (RM)"],["max","Maks km","Max km"]].map(function(f){ return '<label><span>'+L(f[1],f[2])+'</span><input id="psR_'+f[0]+'" inputmode="decimal" maxlength="6" value="'+E(r[f[0]]==null?"":String(r[f[0]]))+'"></label>'; }).join("")+'</div></div>';
    if(DECLV_().indexOf(d.cat)>=0){ var dc=xt.decl||{}; x+='<div class="psF psDeclF">'+L("Kereta / SUV: pengakuan wajib","Car / SUV: required declarations")+DECLK().map(function(k){ return '<label class="psChk"><input type="checkbox" id="psD_'+k+'"'+(dc[k]?' checked':'')+'><span>'+L(DECLT[k][0],DECLT[k][1])+'</span></label>'; }).join("")+'</div>'; } }
  if(tol) x+='<div class="psNote">'+ic("tolong",14)+' '+L("Tolong ialah bantuan percuma. Jangan sebut harga, bayaran atau upah.","Tolong is free help. Don't mention prices, payment or fees.")+'</div>';
  if(hn && !d.edit) x+='<label class="psF">'+L("WhatsApp / telefon","WhatsApp / phone")+'<input id="psN" inputmode="tel" maxlength="16" value="'+E(d.phone)+'" placeholder="0123456789"></label>';
  x+='<label class="psF">'+(rid||tol?L("Nama anda (dipaparkan)","Your name (shown)"):L("Nama penjual (dipaparkan)","Seller name (shown)"))+'<input id="psName" maxlength="40" autocomplete="name" value="'+E(d.seller||"")+'" placeholder="'+L("cth. Kak Ina","e.g. Kak Ina")+'"></label>'+
    '<details class="psBanD"><summary>'+L("Apa yang tidak dibenarkan","What's not allowed")+'</summary>'+banList()+'</details>';
  x+='<div class="psPlace">'+ic("pin",15)+'<span>'+(h.abroad?L("Luar negara","Overseas"):E(h.town)+' · '+E(h.zone))+'</span><small>'+L("dari zon waktu solat · nombor hanya untuk pengguna log masuk","from your prayer zone · number shown only to signed-in users")+'</small></div>'+
    '<div class="psBtns2">'+(d.edit?'<button class="btn gold" data-a="saveedit">'+L("Simpan","Save")+'</button>':'<button class="btn alt" data-a="preview">'+ic("eye",16)+' '+L("Pratonton","Preview")+'</button><button class="btn gold" data-a="publish">⊕ '+L("Iklankan","Post")+'</button>')+'</div>';
  return x+'</div>'; }
function readForm(){ var d=ST.draft, el=page(), g=function(id){ var n=el.querySelector("#"+id); return n?n.value:null; }; if(!d) return; d.extra=d.extra||{};
  if(g("psT")!==null) d.title=g("psT").trim(); if(g("psB")!==null) d.body=g("psB").trim(); if(g("psC")!==null) d.cat=g("psC"); if(g("psS")!==null) d.sub=g("psS");
  if(g("psP")!==null){ var dg=g("psP").replace(/\D/g,"").replace(/^0+/,""); d.price=dg?(+dg/100).toFixed(2):""; }
  if(g("psN")!==null) d.phone=g("psN").replace(/[^0-9+]/g,""); var hh=el.querySelector("#psH"); if(hh) d.halal_own=hh.checked;
  if(g("psAr")!==null) d.extra.area=g("psAr"); if(g("psTm")!==null) d.extra.times=g("psTm").trim().slice(0,40); var lc=el.querySelector("#psLic"); if(lc) d.extra.lic=lc.checked;
  if(g("psName")!==null) d.seller=g("psName").replace(/\s+/g," ").trim().slice(0,40);
  if(el.querySelector("#psD_reg")){ var dc={}; DECLK().forEach(function(k){ var n=el.querySelector("#psD_"+k); dc[k]=!!(n && n.checked); }); d.extra.decl=dc; }
  if(el.querySelector("#psR_base")){ var r={}; ["base","inc","perkm","helper","max"].forEach(function(k){ var v=String(g("psR_"+k)||"").replace(/[^0-9.]/g,""); r[k]=v===""?"":+v; }); d.extra.rate=r; }
  keepDraft(); }
// the payload that goes to the server: extra only holds what belongs to the section
function payload(){ var d=ST.draft, h=here(), xt=d.extra||{}, ex={};
  if(d.section==="services"){ ex={area:xt.area||"zone", times:xt.times||""}; if(A.LICSUB.indexOf(d.sub)>=0) ex.lic=!!xt.lic; }
  if(d.section==="hantar" && d.cat!=="tolong"){ ex={veh:d.cat, lic:(xt.lic||[]).slice(0,5), rate:xt.rate||{}}; if(DECLV_().indexOf(d.cat)>=0){ var dc=xt.decl||{}; ex.decl={}; DECLK().forEach(function(k){ ex.decl[k]=dc[k]===true; }); } }
  return {section:d.section, cat:d.cat, sub:d.section==="hantar"?"":d.sub, title:d.title, body:d.body, price:d.section==="hantar"?"":d.price, extra:ex, phone:d.phone, seller:d.seller||"", halal_own:d.cat==="food" && !!d.halal_own, zone:h.zone||"x", state:h.state, town:h.town||"x"}; }
function validate(){ readForm(); var d=ST.draft, pl=payload(); if(!d.cat){ toast(errText({err:"cat"})); return null; }
  var e=A.check(pl); if(e){ toast(errText({err:e})); return null; } return pl; }
function preview(){ var pl=validate(); if(!pl) return; var d=ST.draft, h=here(), it={id:"draft", owner:"me", kind:A.kindOf(pl), section:pl.section, cat:pl.cat, sub:pl.sub, extra:pl.extra, title:pl.title, price:A.priceOf(pl), town:h.town, created_at:new Date().toISOString(), photos:d.pics.length?[d.pics[0].thumb]:[], status:"live"};
  sheet(L("Inilah yang orang lain akan lihat","This is what others will see"), (pl.section==="hantar"?'<div class="psRiders">'+rider(it, 0)+'</div>':'<div class="psGrid one">'+card(it, 0)+'</div>')+(pl.body?'<p class="psTxt">'+E(pl.body)+'</p>':'')+
    '<button class="btn gold full" id="psPvGo">⊕ '+L("Iklankan","Post")+'</button>', function(sh){ [].forEach.call(sh.querySelectorAll("[data-open],[data-save]"), function(b){ b.disabled=true; }); sh.querySelector("#psPvGo").onclick=function(){ closeSheet(); publish(); }; }); }
function publish(){ var pl=validate(); if(!pl) return; var d=ST.draft;
  if(pl.section==="hantar" && !ld(HRULES_K, 0)) return hRules(publish);
  var b=page().querySelector('[data-a="publish"]'); if(b){ b.disabled=true; b.textContent=L("Menghantar…","Posting…"); }
  A.post(pl, d.pics, function(e, it){
    if(e){ if(b){ b.disabled=false; b.textContent="⊕ "+L("Iklankan","Post"); } return toast(errText(e)); }
    if(d.phone) save(PHONE_K, d.phone); if(d.seller) save(NAME_K, d.seller); save(DRAFT_K, null); ST.draft=null; remind(it); confetti();
    ST.stack=[]; ST.scr="mine"; ST.mineTab="active"; draw(); load0(); toast(L("Iklan anda kini dipaparkan","Your listing is live")); }); }
function saveEdit(){ var pl=validate(); if(!pl) return; var d=ST.draft;
  A.update(d.id, {cat:pl.cat, sub:pl.sub||null, title:pl.title, body:pl.body, price:A.priceOf(pl), kind:A.kindOf(pl), extra:pl.extra, halal_own:pl.halal_own, seller:pl.seller}, function(err){ if(err) return toast(errText(err)); toast(L("Disimpan","Saved")); ST.draft=null; back(); }); }
function addPic(){ if(ST.draft.pics.length>=A.LIM.photos) return; readForm(); ibPickImage("ask", 1600, function(url){ A.both(url, function(p){ if(!p) return toast(L("Gambar tidak dapat dikecilkan.","The photo couldn't be made smaller.")); if(!ST.draft || ST.draft.pics.length>=A.LIM.photos) return; ST.draft.pics.push(p); keepDraft(); draw(); if(ST.draft.pics.length===1 && !ST.draft.title && !ST.draft.edit && ST.draft.section!=="hantar") aiFill(false); }); }); }
// ---------- ✨ AI: photo → listing (0.8.76, owner: "Use Ai for photos in bazaar") ----------
// The first photo is read by the user's AI (Settings › AI, feature "Bazaar: photo to listing"): it suggests a title, text, section, category,
// type and a fair second-hand price, and flags items Pasar doesn't allow or photos that show a face, plate or address. Only empty fields are
// filled on the automatic run; ✨ "Refill" refills them all. The price is only offered (the price box stays Free until the user taps Use).
function aiPrompt(){ var ms=(H.S().lang||"ms")!=="en", tree=["goods","services"].map(function(k){ return k+": "+A.TREE[k].map(function(c){ return c[0]+"("+c[1].join(",")+")"; }).join(" "); }).join("; ");
  return 'You help someone in Malaysia list an item or a service on a free community bazaar from one photo. Look at the photo and return ONLY JSON: '+
    '{"title":"what it is, max 55 characters, in '+(ms?'Bahasa Melayu':'English')+'","desc":"1-2 short sentences on what is visible (type, colour, size, condition), max 180 characters, in '+(ms?'Bahasa Melayu':'English')+', no address or phone",'+
    '"section":"goods|services","cat":"main category code","sub":"type code inside that category","condition":"new|like_new|used|worn","price_rm":a fair second-hand price in Malaysia as a whole number (null for food or services you cannot judge),'+
    '"allowed":true or false,"reason":"if not allowed, why, short","privacy":"if a face, a car number plate, an IC/card number or a home address can be read, say which, else empty"}. '+
    'Codes, section: category(types): '+tree+'. '+
    'Not allowed: alcohol, pork or non-halal meat, weapons, drugs, cigarettes or vapes, gambling items, adult content, medicine, counterfeit goods, and any live animal (pets, livestock or wildlife). '+
    'If the photo is not an item or service to offer, set allowed false. Do not guess brands you cannot read.'; }
function aiParse(t){ var s=String(t||""), a=s.indexOf("{"), b=s.lastIndexOf("}"); if(a<0 || b<=a) throw new Error(L("Jawapan AI tidak dapat dibaca","The AI's answer could not be read"));
  var o=JSON.parse(s.slice(a, b+1)), r={};
  if(o.title) r.title=String(o.title).replace(/\s+/g," ").trim(); if(r.title && A.clen(r.title)>60) r.title=Array.from ? Array.from(r.title).slice(0,60).join("") : r.title.slice(0,60);
  if(o.desc) r.desc=String(o.desc).replace(/\s+/g," ").trim(); if(r.desc && A.clen(r.desc)>200) r.desc=r.desc.slice(0,197)+"…";
  var sec=A.secOf(o.cat); if(sec==="goods" || sec==="services"){ r.section=sec; r.cat=o.cat; if(A.subsOf(o.cat).indexOf(o.sub)>=0) r.sub=o.sub; }
  var pr=Math.round(+String(o.price_rm==null?"":o.price_rm).replace(/[^0-9.]/g,"")); if(pr>0 && pr<1000000) r.price=pr;
  r.allowed=o.allowed!==false && o.allowed!=="false"; if(!r.allowed) r.reason=String(o.reason||"").slice(0,160); if(o.privacy && String(o.privacy).trim()) r.privacy=String(o.privacy).slice(0,160); return r; }
function aiFill(force){ var d=ST.draft; if(!d || !d.pics.length) return; if(!H.ai){ if(force) toast(L("AI tidak tersedia","AI is not available")); return; }
  readForm(); d.ai={busy:true}; draw(); var tok=d.ai;
  H.ai([{role:"user", content:[{type:"text", text:aiPrompt()}, {type:"image_url", image_url:{url:d.pics[0].full}}]}]).then(aiParse).then(function(r){ if(ST.draft!==d || d.ai!==tok) return; if(isOpen() && ST.scr==="post") readForm();
    if(r.title && (force || !d.title)) d.title=r.title; if(r.desc && (force || !d.body)) d.body=r.desc;
    if(r.cat && d.section!=="hantar" && (force || !d.cat)){ d.section=r.section; d.cat=r.cat; d.sub=r.sub||""; }
    d.ai={done:true, price:r.price||null, allowed:r.allowed, reason:r.reason||"", privacy:r.privacy||""}; keepDraft(); if(isOpen() && ST.scr==="post") draw();
    toast("✨ "+L("AI telah mengisi butiran. Semak sebelum iklankan.","AI filled in the details. Check them before posting.")); },
  function(e){ if(ST.draft!==d || d.ai!==tok) return; d.ai={err:String(e && e.message || e || "")}; if(isOpen() && ST.scr==="post") draw(); }); }
function aiBox(d){ if(!d.pics.length) return ''; var a=d.ai||{};
  if(a.busy) return '<div class="psAi busy"><i class="psAiSp"></i><span>✨ '+L("AI sedang membaca gambar…","AI is reading the photo…")+'</span></div>';
  return '<div class="psAi">'+(a.done?'<span>✨ '+L("Diisi oleh AI dari gambar. Semak sebelum iklankan.","Filled in by AI from the photo. Check before posting.")+'</span>':a.err?'<span>✨ '+L("AI tidak dapat membaca gambar ini. Isi sendiri, atau cuba lagi.","The AI couldn't read this photo. Fill it in yourself, or try again.")+'</span>':'<span>✨ '+L("Biar AI isi butiran dari gambar.","Let AI fill in the details from the photo.")+'</span>')+
    '<button class="psAiB" data-a="aifill">'+(a.done||a.err?L("Isi semula","Refill"):L("Isi dari gambar","Fill from photo"))+'</button></div>'+aiWarn(d); }
function aiWarn(d){ var a=d.ai||{}; if(!a.done) return ''; var w='';
  if(a.allowed===false) w+='<div class="psAiW">⚠ '+L("AI rasa barang ini mungkin tidak dibenarkan dalam Pasar","AI thinks this item may not be allowed in Pasar")+(a.reason?': '+E(a.reason):'')+'. '+L("Iklan yang melanggar peraturan akan dibuang.","Listings that break the rules are removed.")+'</div>';
  if(a.privacy) w+='<div class="psAiW">🔒 '+L("Gambar ini mungkin menunjukkan ","This photo may show ")+E(a.privacy)+'. '+L("Guna gambar lain untuk privasi.","Use another photo for privacy.")+'</div>';
  return w; }
// a reminder 2 days before a listing ends (shared reminders, works offline)
function remind(it){ if(!it || !H.xrem) return; var t=new Date(it.expires_at).getTime()-2*864e5; t=Math.max(t, Date.now()+60000);
  H.xrem("pasar_"+it.id, t, L("Pasar: perbaharui iklan?","Pasar: renew your listing?"), L("'"+it.title+"' tamat dalam 2 hari.","'"+it.title+"' ends in 2 days."), "home"); }
function confetti(){ var c=document.createElement("div"); c.className="psConf"; var h=""; for(var i=0;i<24;i++) h+='<i style="left:'+(4+Math.random()*92)+'%;background:'+["#c9a646","#3ec27f","#4a9be8","#e0605a"][i%4]+';animation-delay:'+(Math.random()*0.3).toFixed(2)+'s"></i>'; c.innerHTML=h; document.body.appendChild(c); setTimeout(function(){ if(c.parentNode) c.parentNode.removeChild(c); }, 1800); }

// ---------- my listings ----------
function vMine(){ var x=head(L("Iklan saya","My listings"), L("PASAR","BAZAAR"), '<button class="psRB" data-a="account" aria-label="'+L("Akaun","Account")+'">'+ic("shield",18)+'</button>')+previewBar()+
    '<div class="psTabs">'+[["active","Aktif","Active"],["expired","Tamat","Expired"],["sold","Terjual / diberi","Sold / given"]].map(function(t){ return '<button data-mt="'+t[0]+'" class="'+(ST.mineTab===t[0]?'on':'')+'">'+L(t[1],t[2])+'</button>'; }).join("")+'</div><div class="psBody" id="psMine"><div class="psLoad"><i></i>'+L("Memuatkan…","Loading…")+'</div></div>'+
    '<button class="psFab" data-a="post">'+ic("plus",22)+'<span>'+L("Iklan","Post")+'</span></button>';
  setTimeout(fillMine, 0); return x; }
function fillMine(){ if(!A.signedIn()){ var m0=page().querySelector("#psMine"); if(m0) m0.innerHTML='<div class="psEmpty">'+ic("list",56)+'<h3>'+L("Log masuk untuk melihat iklan anda","Sign in to see your listings")+'</h3><button class="btn gold" data-a="signin">'+L("Log masuk","Sign in")+'</button></div>'; bind(page()); return; }
  A.mine(function(e, rows){ var m=page().querySelector("#psMine"); if(!m) return; if(e){ m.innerHTML='<div class="psEmpty"><p>'+errText(e)+'</p></div>'; return; }
    var now=Date.now(), t=ST.mineTab, list=(rows||[]).filter(function(it){ var ex=new Date(it.expires_at).getTime()<=now; return t==="sold"?it.status==="sold":t==="expired"?(ex && it.status!=="sold"):(!ex && (it.status==="live"||it.status==="hidden")); });
    if(!list.length){ m.innerHTML='<div class="psEmpty">'+ic("gift",56)+'<h3>'+(t==="active"?L("Tiada iklan aktif","No live listings"):L("Kosong","Nothing here"))+'</h3></div>'; bind(page()); return; }
    m.innerHTML=list.map(function(it){ var d=left(it.expires_at), tn=TINT[it.cat]||TINT.others, th=it.photos&&it.photos[0]?A.photoUrl(it.photos[0], true):"";
      return '<div class="psMine"><button class="psMineT" data-open="'+E(it.id)+'"><i class="psMineI" style="background:'+tn[0]+'">'+(th?'<img src="'+E(th)+'" alt="" loading="lazy">':ic(it.cat, 30, ' style="color:'+tn[1]+'"'))+'</i><div class="psMineX"><b>'+E(it.title)+'</b><small>'+nm(secOf(it))+' › '+catName(it.cat, secOf(it))+(it.sub?' › '+nm(it.sub):'')+'</small><span>'+(it.status==="hidden"?'<em class="psWarn">'+L("Disembunyikan (dilaporkan)","Hidden (reported)")+'</em>':it.status==="sold"?(it.kind==="free"&&secOf(it)==="goods"?L("Sudah diberi","Given"):it.kind==="priced"?L("Sudah dijual","Sold"):L("Ditutup","Closed")):d>0?L("Tamat dalam "+d+" hari","Ends in "+d+" days"):L("Sudah tamat","Expired"))+'</span></div></button>'+
        '<div class="psMineB">'+(it.status!=="sold"&&(it.renews||0)<3?'<button data-renew="'+E(it.id)+'">'+L("Perbaharui +30 hari","Renew +30 days")+'</button>':'')+(it.status==="live"?'<button data-sold="'+E(it.id)+'">'+(it.kind==="free"&&secOf(it)==="goods"?L("Tanda diberi","Mark given"):it.kind==="priced"?L("Tanda terjual","Mark sold"):L("Tutup","Close"))+'</button>':'')+
        (it.status!=="sold"?'<button data-edit="'+E(it.id)+'">'+L("Ubah","Edit")+'</button>':'')+'<button class="del" data-del="'+E(it.id)+'">'+L("Padam","Delete")+'</button></div></div>'; }).join("");
    ST._mine=rows||[]; bind(page()); }); }
function mineItem(id){ return (ST._mine||[]).filter(function(x){ return x.id===id; })[0]; }

// ---------- saved ----------
function vSaved(){ var s=saved(), ids=Object.keys(s).sort(function(a,b){ return s[b].at-s[a].at; }), its=ids.map(function(k){ return s[k].it; }).filter(Boolean);
  return head(L("Disimpan","Saved"), L("PASAR","BAZAAR"))+'<div class="psBody">'+(its.length?'<div class="psGrid c'+cols()+'">'+its.filter(function(x){ return secOf(x)!=="hantar"; }).map(card).join("")+'</div><div class="psRiders">'+its.filter(function(x){ return secOf(x)==="hantar"; }).map(rider).join("")+'</div>':'<div class="psEmpty">'+ic("heart",56)+'<h3>'+L("Belum ada yang disimpan","Nothing saved yet")+'</h3><p>'+L("Ketik ♡ pada iklan untuk menyimpannya di sini.","Tap ♡ on a listing to keep it here.")+'</p></div>')+'</div>'; }
function toggleSave(id){ var s=saved(), it=ST.items.concat(ST._mine||[]).filter(function(x){ return x.id===id; })[0] || (ST.cur && ST.cur.id===id ? ST.cur : null);
  if(s[id]) delete s[id]; else if(it) s[id]={at:Date.now(), it:{id:it.id, owner:it.owner, kind:it.kind, section:it.section, cat:it.cat, sub:it.sub, extra:it.extra, title:it.title, body:it.body, price:it.price, currency:it.currency, town:it.town, zone:it.zone, photos:it.photos, status:it.status, created_at:it.created_at, expires_at:it.expires_at, halal_own:it.halal_own, sample:it.sample}};
  var ks=Object.keys(s); if(ks.length>200) delete s[ks[0]]; save(SAVED_K, s); }

// ---------- account ----------
function vAccount(){ var se=A.sess();
  return head(L("Akaun Pasar","Pasar account"), L("PASAR","BAZAAR"))+previewBar()+'<div class="psBody psForm">'+
    '<div class="psBox"><b>'+(A.signedIn()?(se.preview?L("Log masuk (pratonton)","Signed in (preview)"):E(se.email||"")):L("Belum log masuk","Not signed in"))+'</b>'+
    (A.signedIn()?'<button class="btn alt" data-a="signout">'+L("Log keluar","Sign out")+'</button>':'<button class="btn gold" data-a="signin">'+(A.canApple()?L("Log masuk","Sign in"):L("Log masuk dengan Google","Sign in with Google"))+'</button>')+'</div>'+
    (ST.admin?'<div class="psBox psModBox"><b>'+L("Moderasi","Moderation")+'</b><p class="psSm">'+L("Semak iklan yang dilaporkan atau disembunyikan: kekalkan, buang atau sekat pengiklan.","Review reported or hidden listings: keep, remove or ban the poster.")+'</p><button class="btn gold" data-a="mod">'+L("Buka moderasi","Open moderation")+'</button></div>':'')+'<div class="psBox"><b>'+L("Uji log masuk Google","Test Google sign-in")+'</b><p class="psSm">'+L("Untuk pembangun: semak sama ada telefon ini memberi token ID Google (diperlukan oleh pelayan Pasar). Tiada apa yang dihantar.","For the developer: checks whether this phone gives a Google ID token (the Pasar server needs one). Nothing is sent.")+'</p><button class="btn alt" data-a="gtest">'+L("Uji sekarang","Test now")+'</button><pre id="psGout" class="psPre"></pre></div>'+
    '<div class="psBox"><b>'+L("Disekat","Blocked")+'</b><p class="psSm">'+blocked().length+' '+L("pengiklan","posters")+'</p>'+(blocked().length?'<button class="btn alt" data-a="unblock">'+L("Nyahsekat semua","Unblock all")+'</button>':'')+'</div>'+
    '<div class="psBox"><b>'+L("Padam data Pasar saya","Delete my Pasar data")+'</b><p class="psSm">'+L("Memadam semua iklan, nombor dan laporan anda daripada pelayan Pasar.","Deletes all your listings, numbers and reports from the Pasar server.")+'</p><button class="btn alt del" data-a="delme">'+L("Padam","Delete")+'</button></div></div>'; }
// ---------- 0.9.11 moderation (only accounts in public.admins; the server refuses everyone else) ----------
var REASON={scam:["Penipuan","Scam"], haram:["Haram / dilarang","Haram / banned"], wrong:["Kategori / harga salah","Wrong category / price"], spam:["Spam","Spam"], rude:["Kasar","Rude"], other:["Lain-lain","Other"]};
function checkAdmin(){ A.isAdmin(function(e, ok){ ok=!e && ok; if(ok!==!!ST.admin){ ST.admin=ok; if(isOpen() && ST.scr==="account") draw(); } }); }
function modLoad(){ ST.modBusy=1; ST.modErr=null; A.modList(function(e, j){ ST.modBusy=0; ST.modErr=e||null; ST.modItems=e?[]:j; if(isOpen() && ST.scr==="mod") draw(); }); }
function modStatus(it){ return it.status==="hidden"?L("DISEMBUNYIKAN","HIDDEN"):it.status==="removed"?L("DIBUANG","REMOVED"):it.status==="sold"?L("TERJUAL","SOLD"):L("AKTIF","LIVE"); }
function modRow(it){ var th=it.photos&&it.photos[0]?A.photoUrl(it.photos[0], true):"", cnt={}, rs=[];
  (it.reasons||[]).forEach(function(r){ if(!cnt[r]){ cnt[r]=0; rs.push(r); } cnt[r]++; });
  var done=it.status==="removed";
  return '<div class="psModR'+(it.status==="hidden"?' hid':'')+'" data-mid="'+E(it.id)+'"><div class="psModTop">'+(th?'<img class="psModTh" src="'+E(th)+'" alt="" loading="lazy">':'<span class="psModTh none">'+ic(it.cat||"others", 28)+'</span>')+
    '<div class="psModTx"><b>'+E(it.title)+'</b><small>'+E(it.town||"")+' · '+age(it.created_at)+(it.price!=null?' · RM '+E(fmtP(it.price)):'')+'</small>'+
    '<div class="psModTags"><span class="psModSt st-'+E(it.status)+'">'+modStatus(it)+'</span><span class="psModN">'+(+it.reports||0)+' '+L("laporan",(+it.reports===1)?"report":"reports")+'</span>'+(it.banned?'<span class="psModSt st-removed">'+L("DISEKAT","BANNED")+'</span>':'')+'</div></div></div>'+
    (it.body?'<p class="psModBody">'+E(it.body)+'</p>':'')+
    (rs.length?'<div class="psModRs">'+rs.map(function(r){ var n=REASON[r]; return '<span>'+E(n?L(n[0], n[1]):r)+(cnt[r]>1?' ×'+cnt[r]:'')+'</span>'; }).join("")+'</div>':'')+
    (done?'':'<div class="psModAct"><button class="btn alt" data-a="mod1" data-m="keep" data-id="'+E(it.id)+'">'+L("Kekalkan","Keep")+'</button><button class="btn alt del" data-a="mod1" data-m="remove" data-id="'+E(it.id)+'">'+L("Buang","Remove")+'</button>'+(it.banned?'':'<button class="btn alt del" data-a="mod1" data-m="ban" data-id="'+E(it.id)+'">'+L("Sekat pengiklan","Ban poster")+'</button>')+'</div>')+'</div>'; }
function vMod(){ var I=ST.modItems||[], open_=I.filter(function(x){ return x.status!=="removed"; });
  return head(L("Moderasi","Moderation"), L("PASAR","BAZAAR"), '<button class="psRB" data-a="modre" aria-label="'+L("Muat semula","Reload")+'">'+ic("refresh",18)+'</button>')+'<div class="psBody psForm">'+
    '<p class="psSm">'+L("Kekalkan: laporan dipadam, iklan dipaparkan semula. Buang: iklan ditarik. Sekat: pengiklan tidak boleh mengiklan lagi dan semua iklannya dibuang.","Keep: reports are cleared and the listing shows again. Remove: the listing is taken down. Ban: the poster can't post again and all their listings are removed.")+'</p>'+
    (ST.modBusy&&!ST.modItems?'<p class="psSm">'+L("Memuatkan…","Loading…")+'</p>':ST.modErr?'<p class="psSm">'+errText(ST.modErr)+'</p>':!open_.length?'<div class="psEmpty">'+ic("shield",48)+'<h3>'+L("Tiada laporan","No reports")+'</h3><p>'+L("Semua iklan bersih.","All listings are clear.")+'</p></div>':'')+
    I.map(modRow).join("")+'</div>'; }
function modDo(id, m){ var it=(ST.modItems||[]).filter(function(x){ return x.id===id; })[0]; if(!it) return;
  var run=function(){ A.modAct(id, m, function(e){ closeSheet(); if(e) return toast(errText(e));
    toast(m==="keep"?L("Dikekalkan","Kept"):m==="remove"?L("Dibuang","Removed"):L("Pengiklan disekat","Poster banned"));
    if(m==="keep") ST.modItems=ST.modItems.filter(function(x){ return x!==it; });
    else if(m==="remove") it.status="removed";
    else ST.modItems.forEach(function(x){ if(x.owner===it.owner){ x.status="removed"; x.banned=true; } });
    draw(); }); };
  if(m==="keep") return run();
  sheet(m==="ban"?L("Sekat pengiklan ini?","Ban this poster?"):L("Buang iklan ini?","Remove this listing?"), '<p class="psSm"><b>'+E(it.title)+'</b><br>'+(m==="ban"?L("Mereka tidak boleh mengiklan lagi, dan semua iklan mereka dibuang.","They can't post again, and all their listings are removed."):L("Iklan ditarik daripada Pasar.","The listing is taken down from Pasar."))+'</p><button class="btn alt del full" id="psModOk">'+(m==="ban"?L("Sekat","Ban"):L("Buang","Remove"))+'</button>', function(sh){ sh.querySelector("#psModOk").onclick=run; }); }

function gtest(){ var o=page().querySelector("#psGout"); if(o) o.textContent=L("Menguji…","Testing…");
  A.googleId(true, function(e, g){ var o2=page().querySelector("#psGout"); if(!o2) return;
    if(e){ o2.textContent="✗ "+e.err+(e.err==="signin"?"\n"+L("Pilih akaun Google dahulu: ⟳ di bar atas.","Choose a Google account first: ⟳ in the top bar."):e.err==="platform"?"\n"+L("Ujian ini untuk aplikasi Android.","This test is for the Android app."):""); return; }
    var c=g.claims||{}; o2.textContent="✓ "+L("Token ID diterima","ID token received")+"\naud: "+(c.aud===A.WEB_CID?"OK (web client)":String(c.aud||"?"))+"\niss: "+(c.iss||"?")+"\nemail: "+(c.email||g.email||"?")+"\n"+L("tamat: ","expires: ")+(c.exp?new Date(c.exp*1000).toLocaleTimeString():"?"); }); }

// ---------- sheets inside the page ----------
function sheet(title, body, after){ closeSheet(); var el=page(), s=document.createElement("div"); s.className="psSheet";
  s.innerHTML='<button class="psShBg" aria-label="'+L("Tutup","Close")+'"></button><div class="psShIn" role="dialog"><i class="psGrab"></i><h3>'+title+'</h3>'+body+'</div>'; el.appendChild(s);
  s.querySelector(".psShBg").onclick=closeSheet; if(after) after(s); return s; }
function closeSheet(){ var s=page().querySelector(".psSheet"); if(s) s.parentNode.removeChild(s); }
function scopeSheet(){ var h=here(), O=h.abroad?[["all","Seluruh Malaysia","All Malaysia",""]]:[["zone","Zon saya","My zone",h.town+" · "+h.zone],["state","Negeri saya","My state",h.state],["all","Seluruh Malaysia","All Malaysia",""]];
  sheet(L("Tunjuk iklan dari","Show listings from"), '<p class="psSm">'+L("Diambil daripada zon waktu solat anda. Pasar tidak menggunakan GPS.","Taken from your prayer zone. Pasar never uses GPS.")+'</p>'+O.map(function(o){ return '<button class="psOpt'+(ST.f.scope===o[0]?' on':'')+'" data-scope="'+o[0]+'"><b>'+L(o[1],o[2])+'</b><small>'+E(o[3])+'</small></button>'; }).join(""), function(s){
    [].forEach.call(s.querySelectorAll("[data-scope]"), function(b){ b.onclick=function(){ ST.f.scope=b.getAttribute("data-scope"); ST._userScope=1; closeSheet(); load0(); }; }); }); }

// ---------- events ----------
function openItem(id){ var it=ST.items.concat(ST._mine||[]).filter(function(x){ return x.id===id; })[0]; if(!it){ var s=saved()[id]; it=s&&s.it; }
  if(it){ nav("listing", it); } A.get(id, function(e, fresh){ if(fresh && ST.scr==="listing" && ST.cur && ST.cur.id===id){ ST.cur=fresh; draw(); } else if(!it && fresh) nav("listing", fresh); else if(!it) toast(L("Iklan ini tiada lagi.","This listing is no longer available.")); }); }
// 0.8.79 (owner, foldable screenshot): the phone's own drop-down list could stay painted over the page after the form redrew.
// Every <select> becomes a button that opens Pasar's own picker sheet; a hidden input keeps the id and value, so readForm and
// the onchange handlers work as before.
function selSwap(el){ [].forEach.call(el.querySelectorAll("select"), function(s){
  var o=[].map.call(s.options, function(x){ return [x.value, x.text]; }), lab=s.closest("label"), tt=lab && lab.firstChild && lab.firstChild.nodeType===3 ? lab.firstChild.nodeValue : "";
  var h=document.createElement("input"); h.type="hidden"; h.id=s.id; h.value=s.value;
  var b=document.createElement("button"); b.type="button"; b.className="psSel"; b.disabled=s.disabled; b.setAttribute("data-sel", s.id);
  var show=function(){ var c=o.filter(function(x){ return x[0]===h.value; })[0]||o[0]||["",""]; b.textContent=c[1]; b.classList.toggle("ph", !h.value); }; show();
  b.onclick=function(e){ e.preventDefault(); e.stopPropagation(); if(b.disabled) return;
    sheet(E(tt), '<div class="psPick">'+o.filter(function(x){ return x[0]!==""; }).map(function(x){ return '<button type="button" class="psPk'+(x[0]===h.value?' on':'')+'" data-pk="'+E(x[0])+'">'+E(x[1])+'</button>'; }).join("")+'</div>', function(sh){
      [].forEach.call(sh.querySelectorAll("[data-pk]"), function(k){ k.onclick=function(){ h.value=k.getAttribute("data-pk"); closeSheet(); show(); if(h.onchange) h.onchange(); }; }); }); };
  s.parentNode.insertBefore(h, s); s.parentNode.replaceChild(b, s); }); }
function bind(el){
  selSwap(el);
  [].forEach.call(el.querySelectorAll("[data-a]"), function(b){ if(b._pb) return; b._pb=1; b.onclick=function(e){ e.stopPropagation(); act(b.getAttribute("data-a"), b); }; });
  [].forEach.call(el.querySelectorAll("[data-sec]"), function(b){ b.onclick=function(){ var k=b.getAttribute("data-sec"); if(k===ST.f.sec) return; ST.f.sec=k; ST.f.cat="all"; ST.f.sub=""; load0(); var sb=page().querySelector("#psScroll"); if(sb) sb.scrollTop=0; }; });
  [].forEach.call(el.querySelectorAll("[data-cat]"), function(b){ b.onclick=function(){ ST.f.cat=b.getAttribute("data-cat"); ST.f.sub=""; load0(); }; });
  [].forEach.call(el.querySelectorAll("[data-sub]"), function(b){ b.onclick=function(){ ST.f.sub=b.getAttribute("data-sub"); load0(); }; });
  [].forEach.call(el.querySelectorAll("[data-gz]"), function(b){ b.onclick=function(){ var n=Math.max(2, Math.min(5, cols()+(+b.getAttribute("data-gz")))); save(COLS_K, n); var g=page().querySelectorAll(".psGrid"), z=page().querySelector(".psSz b"); [].forEach.call(g, function(x){ if(!x.classList.contains("one")) x.className="psGrid c"+n; }); if(z) z.textContent=n; }; });
  [].forEach.call(el.querySelectorAll("[data-psec]"), function(b){ b.onclick=function(){ readForm(); var d=ST.draft, k=b.getAttribute("data-psec"); if(d.section===k) return; d.section=k; d.cat=""; d.sub=""; d.extra={}; if(k==="hantar") setVeh(d, "bike"); keepDraft(); draw(); if(k==="hantar" && !ld(HRULES_K, 0)) hRules(); }; });
  [].forEach.call(el.querySelectorAll("[data-veh]"), function(b){ b.onclick=function(){ readForm(); var v=b.getAttribute("data-veh");
    setVeh(ST.draft, v); keepDraft(); draw(); }; });
  [].forEach.call(el.querySelectorAll("[data-lic]"), function(b){ b.onclick=function(){ readForm(); var x=ST.draft.extra, k=b.getAttribute("data-lic"); x.lic=x.lic||[]; var i=x.lic.indexOf(k); if(i>=0) x.lic.splice(i,1); else x.lic.push(k); b.classList.toggle("on", i<0); keepDraft(); }; });
  // price fills from the right: 4 5 1 0 → RM 45.10; empty = Free
  var pp=el.querySelector("#psP"); if(pp){ var tail=function(){ try{ var n=pp.value.length; pp.setSelectionRange(n, n); }catch(e){} };
    pp.oninput=function(){ var dg=pp.value.replace(/\D/g,"").replace(/^0+/,"").slice(0,8); pp.value=dg?"RM "+(+dg/100).toFixed(2):""; tail(); };
    pp.onfocus=function(){ setTimeout(tail, 0); }; pp.onclick=tail; }
  var ss=el.querySelector("#psS"); if(ss) ss.onchange=function(){ readForm(); draw(); };
  [].forEach.call(el.querySelectorAll("[data-open]"), function(b){ b.onclick=function(){ openItem(b.getAttribute("data-open")); }; });
  [].forEach.call(el.querySelectorAll("[data-save]"), function(b){ b.onclick=function(e){ e.stopPropagation(); var id=b.getAttribute("data-save"); toggleSave(id); var on_=!!saved()[id]; b.classList.toggle("on", on_); b.setAttribute("aria-pressed", on_); b.innerHTML=ic("heart", ST.scr==="listing"?18:17, on_?' fill="currentColor"':''); if(on_) b.classList.add("pop"); if(ST.scr==="saved") draw(); }; });
  [].forEach.call(el.querySelectorAll("[data-zoom]"), function(b){ b.onclick=function(){ var p=ST.cur.photos[+b.getAttribute("data-zoom")]; H.ibView(A.photoUrl(p, false)||A.photoUrl(p, true)); }; });
  [].forEach.call(el.querySelectorAll("[data-kind]"), function(b){ b.onclick=function(){ readForm(); ST.draft.kind=b.getAttribute("data-kind"); draw(); }; });
  [].forEach.call(el.querySelectorAll("[data-rmpic]"), function(b){ b.onclick=function(){ var ri=+b.getAttribute("data-rmpic"); readForm(); ST.draft.pics.splice(ri, 1); if(ri===0) ST.draft.ai=null; keepDraft(); draw(); }; });
  [].forEach.call(el.querySelectorAll("[data-mt]"), function(b){ b.onclick=function(){ ST.mineTab=b.getAttribute("data-mt"); draw(); }; });
  [].forEach.call(el.querySelectorAll("[data-renew]"), function(b){ b.onclick=function(){ var it=mineItem(b.getAttribute("data-renew")); A.renew(it, function(e, n){ if(e) return toast(errText(e)); if(n) remind(n); toast(L("Diperbaharui 30 hari","Renewed for 30 days")); fillMine(); }); }; });
  [].forEach.call(el.querySelectorAll("[data-sold]"), function(b){ b.onclick=function(){ var it=mineItem(b.getAttribute("data-sold")); A.update(it.id, {status:"sold"}, function(e){ if(e) return toast(errText(e)); if(H.xrem) H.xrem("pasar_"+it.id, 0); toast(it.kind==="free"?L("Ditanda diberi","Marked as given"):L("Ditanda terjual","Marked as sold")); fillMine(); load0(); }); }; });
  [].forEach.call(el.querySelectorAll("[data-edit]"), function(b){ b.onclick=function(){ startPost(mineItem(b.getAttribute("data-edit"))); }; });
  [].forEach.call(el.querySelectorAll("[data-del]"), function(b){ b.onclick=function(){ var it=mineItem(b.getAttribute("data-del"));
    sheet(L("Padam iklan ini?","Delete this listing?"), '<p class="psSm">'+E(it.title)+'</p><button class="btn alt del full" id="psDelOk">'+L("Padam","Delete")+'</button>', function(s){ s.querySelector("#psDelOk").onclick=function(){ A.remove(it, function(e){ if(e) return toast(errText(e)); if(H.xrem) H.xrem("pasar_"+it.id, 0); closeSheet(); fillMine(); load0(); }); }; }); }; });
  var q=el.querySelector("#psQ"); if(q){ q.onkeydown=function(e){ if(e.key==="Enter"){ ST.f.q=q.value.trim(); q.blur(); load0(); } }; q.onsearch=function(){ if(!q.value && ST.f.q){ ST.f.q=""; load0(); } }; }
  var sc=el.querySelector("#psScroll"); if(sc) sc.onscroll=function(){ if(sc.scrollTop+sc.clientHeight > sc.scrollHeight-400) more(); };
  var bt=el.querySelector("#psB"); if(bt) bt.oninput=function(){ var n=A.clen(bt.value), pct=Math.min(1, n/200), c=n>200?"#e0605a":n>=170?"#c9a646":"#3ec27f", r=el.querySelector("#psRingC"), s=el.querySelector("#psBl"); if(r){ r.setAttribute("stroke", c); r.setAttribute("stroke-dasharray", (94.2*pct).toFixed(1)+" 94.2"); } if(s){ s.textContent=200-n; s.style.color=c; } };
  var tt=el.querySelector("#psT"); if(tt) tt.oninput=function(){ var s=el.querySelector("#psTl"), n=A.clen(tt.value); if(s){ s.textContent=n+"/60"; s.style.color=n>60?"#e0605a":""; } };
  var cs=el.querySelector("#psC"); if(cs) cs.onchange=function(){ readForm(); draw(); };
}
function act(a, b){
  if(a==="back") return back();
  if(a==="post") return startPost();
  if(a==="mine") return nav("mine");
  if(a==="saved") return nav("saved");
  if(a==="account"){ checkAdmin(); return nav("account"); }
  if(a==="mod"){ ST.modItems=null; modLoad(); return nav("mod"); }
  if(a==="modre"){ modLoad(); return draw(); }
  if(a==="mod1") return modDo(b.getAttribute("data-id"), b.getAttribute("data-m"));
  if(a==="scope") return scopeSheet();
  if(a==="refresh"){ A.refreshCfg(function(){}); return load0(); }
  if(a==="wa") return contact("wa");
  if(a==="call") return contact("call");
  if(a==="report") return reportSheet();
  if(a==="block"){ block(ST.cur && ST.cur.owner); return back(); }
  if(a==="share"){ var it=ST.cur, t=it.title+" · "+(it.kind==="free"?L("Percuma","Free"):it.price!=null?"RM "+fmtP(it.price):catName(it.cat, secOf(it)))+" · "+it.town+"\nMy Ihsan "+L("Pasar","Bazaar")+": https://myihsan.app/app/";
    if(H.native() && N_().shareText) N_().shareText(t); else if(navigator.share) navigator.share({text:t}); else toast(t); return; }
  if(a==="addpic") return addPic();
  if(a==="aifill") return aiFill(true);
  if(a==="preview") return preview();
  if(a==="publish") return publish();
  if(a==="saveedit") return saveEdit();
  if(a==="aiprice"){ readForm(); if(ST.draft.ai && ST.draft.ai.price) ST.draft.price=(+ST.draft.ai.price).toFixed(2); keepDraft(); return draw(); }
  if(a==="hrules") return hRules();
  if(a==="mailus"){ var ci=ST.cur, mu="mailto:"+US+"?subject="+encodeURIComponent("Pasar: "+(ci?String(ci.title||"").slice(0,60)+" ["+ci.id+"]":"")); if(H.native() && N_().openUrl) N_().openUrl(mu); else window.location.href=mu; return; }
  if(a==="maps"){ var mu="https://www.google.com/maps/dir/"; if(H.native() && N_().openUrl) N_().openUrl(mu); else window.open(mu, "_blank"); return; }
  if(a==="signin") return needSign(function(){ draw(); });
  if(a==="signout"){ A.signOut(); toast(L("Log keluar","Signed out")); return draw(); }
  if(a==="gtest") return gtest();
  if(a==="unblock"){ save(BLOCK_K, []); return draw(); }
  if(a==="delme") return sheet(L("Padam semua data Pasar anda?","Delete all your Pasar data?"), '<p class="psSm">'+L("Tidak boleh dibatalkan.","This can't be undone.")+'</p><button class="btn alt del full" id="psDmOk">'+L("Padam semua","Delete everything")+'</button>', function(s){ s.querySelector("#psDmOk").onclick=function(){ A.deleteMe(function(e){ if(e) return toast(errText(e)); closeSheet(); toast(L("Data Pasar anda telah dipadam","Your Pasar data was deleted")); ST.stack=[]; ST.scr="browse"; draw(); load0(); }); }; });
}

window.PasarView={open:open, close:close, isOpen:isOpen, back:back};
})();
