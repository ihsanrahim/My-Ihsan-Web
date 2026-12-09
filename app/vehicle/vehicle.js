/* My Ihsan 0.8.59 (owner: "Review vehicle features to be like an expensive car/vehicle management app, sleek system, polished and exclusive,
   can upload car photo, all receipts, and saved like any other upload in phone or web app, can also ai photo to save info, like from
   service records, receipts, etc."). Time › Travel › 🚘 Vehicle (was Tools › Life › Car).
   - Garage: one hero card per vehicle (its photo, name, make/model/year, number plate, odometer, how many things are due).
   - Renewals: road tax, insurance, service, tyres/battery, driving licence, each with a ring of days left and a reminder 14 days before.
   - Log: fill-ups, services, and any receipt (tyres, parts, insurance, road tax, toll, parking, wash, fines…) with photos.
   - Insights: spent this month / this year, cost per km, L/100 km, a bar of where the money went, the next service by date or km.
   - Documents: registration (geran), insurance cover, road tax, licence and others, as photos.
   - ✨ Scan: a photo of a receipt, service record or document is read by the AI into a draft you check before saving.
   Photos go to the shared photo store (att/att.js, src "vehicle:car" / "vehicle:rc"): kept on the phone, on Drive, shown in the web app
   and in Settings › Photos. Data: ihsan_car (synced, Finance), the same shape as before plus new fields: car {make, model, yr, col, fuel,
   ph, dates{tax,ins,svc,tyre,lic}, fuel[], svc[], rc[]}; entries get an id and att[] (photo ids). VehicleView.view(el, H) · VehicleView._t */
(function(){ "use strict";
var H = null, EL = null, D = null, SEL = null;
function L(a, b){ return H.L2x(a, b); }
function E(s){ return H.esc(s == null ? "" : String(s)); }
function pad(n){ return (n < 10 ? "0" : "") + n; }
function ymd(d){ d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function pd(s){ var p = String(s || "").split("-"); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
function days(a, b){ return Math.round((pd(b) - pd(a)) / 864e5); }
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function cur(){ return H.cur ? H.cur() : "RM"; }
function money(v, dp){ var n = Math.round((+v || 0) * 100) / 100; return cur() + " " + (dp === 0 ? Math.round(n).toLocaleString() : n.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})); }
function fmtD(s){ if(!s) return "–"; return pd(s).toLocaleDateString(L("ms-MY", "en-GB"), {day: "numeric", month: "short", year: "numeric"}); }
function num(v){ var n = parseFloat(String(v == null ? "" : v).replace(/[^\d.\-]/g, "")); return isFinite(n) ? n : 0; }
function km(v){ return (+v || 0).toLocaleString() + " km"; }
function save(){ H.save("ihsan_car", D); }
function load(){ D = H.load("ihsan_car", null) || {cars: []}; if(!Array.isArray(D.cars)) D.cars = []; D.cars.forEach(mig); }
// older cars (Tools › Life › Car) had fuel/svc entries without ids or photos
function mig(c){ c.dates = c.dates || {}; c.fuel = c.fuel || []; c.svc = c.svc || []; c.rc = c.rc || [];
  [c.fuel, c.svc, c.rc].forEach(function(a){ a.forEach(function(x){ if(!x.id) x.id = uid(); if(!x.att) x.att = []; }); }); return c; }

// ---------- kinds ----------
// id, icon, BM, EN, list it lives in
var KIND = [["fuel","⛽","Minyak","Fuel","fuel"],["service","🔧","Servis","Service","svc"],["tyre","🛞","Tayar & bateri","Tyres & battery","rc"],["parts","⚙️","Alat ganti & baiki","Parts & repairs","rc"],
  ["insurance","🛡️","Insurans","Insurance","rc"],["roadtax","🧾","Cukai jalan","Road tax","rc"],["toll","🛣️","Tol","Toll","rc"],["parking","🅿️","Parkir","Parking","rc"],
  ["wash","🧽","Cuci & dandan","Wash & detailing","rc"],["fine","⚠️","Saman","Fines","rc"],["doc","📄","Dokumen","Document","rc"],["other","📦","Lain-lain","Other","rc"]];
function kind(k){ for(var i=0;i<KIND.length;i++) if(KIND[i][0] === k) return KIND[i]; return KIND[KIND.length-1]; }
var COLS = {fuel: "#e0a640", service: "#5fa8ff", tyre: "#9aa3ad", parts: "#b88cff", insurance: "#4fd1a1", roadtax: "#f07c6c", toll: "#7fd3e6", parking: "#c7b07a", wash: "#8fe3c0", fine: "#ff6b6b", doc: "#8a93a6", other: "#d0d4dc"};
// renewals (the keys of the old Car page, plus the licence)
var REN = [["tax","🧾","Cukai jalan","Road tax"],["ins","🛡️","Insurans","Insurance"],["svc","🔧","Servis seterusnya","Next service"],["tyre","🛞","Tayar / bateri","Tyres / battery"],["lic","🪪","Lesen memandu","Driving licence"]];
var FUELS = [["95","RON95"],["97","RON97"],["diesel","Diesel"],["hybrid","Hybrid"],["ev","EV"]];
function rem(c, k, date){ var r = REN.filter(function(x){ return x[0] === k; })[0]; if(!H.xrem || !r) return; var id = "car_" + c.id + "_" + k;
  if(!date){ H.xrem(id, 0); return; } var t = pd(date); t.setDate(t.getDate() - 14); t.setHours(9, 0, 0, 0);
  H.xrem(id, t.getTime() > Date.now() ? t.getTime() : 0, r[1] + " " + L(r[2], r[3]) + " · " + (c.n || ""), L("Pada ", "On ") + fmtD(date), "cal"); }
function state(date){ if(!date) return {c: "none", n: null, t: L("Tetapkan", "Set date")}; var n = days(ymd(), date);
  return n < 0 ? {c: "x", n: n, t: L("Tamat", "Expired")} : n <= 30 ? {c: "w", n: n, t: n + L(" hari", " days")} : {c: "ok", n: n, t: n > 90 ? Math.round(n / 30.4) + L(" bulan", " months") : n + L(" hari", " days")}; }

// ---------- all entries of a car, newest first ----------
function entries(c){ var a = [];
  c.fuel.forEach(function(x){ a.push({k: "fuel", x: x, d: x.d, rm: +x.rm || 0}); });
  c.svc.forEach(function(x){ a.push({k: "service", x: x, d: x.d, rm: +x.rm || 0}); });
  c.rc.forEach(function(x){ a.push({k: x.k || "other", x: x, d: x.d, rm: +x.rm || 0}); });
  return a.sort(function(p, q){ return p.d < q.d ? 1 : p.d > q.d ? -1 : (q.x.at || 0) - (p.x.at || 0); }); }
function fuelStats(f){ var a = f.filter(function(x){ return +x.odo > 0; }).sort(function(p, q){ return p.odo - q.odo; }); if(a.length < 2) return null;
  var k = a[a.length-1].odo - a[0].odo, rm = 0, l = 0; for(var i=1;i<a.length;i++){ rm += +a[i].rm || 0; l += +a[i].l || 0; } return k > 0 ? {km: k, rm: rm, perKm: rm / k, l100: l ? l / k * 100 : null} : null; }
function spend(c){ var y = String(new Date().getFullYear()), m = ymd().slice(0, 7), out = {m: 0, y: 0, by: {}};
  entries(c).forEach(function(e){ if(e.k === "doc") return; if(String(e.d).slice(0, 4) === y){ out.y += e.rm; out.by[e.k] = (out.by[e.k] || 0) + e.rm; } if(String(e.d).slice(0, 7) === m) out.m += e.rm; }); return out; }
function nextSvc(c){ var last = c.svc.slice().sort(function(p, q){ return p.d < q.d ? 1 : -1; })[0], out = {};
  if(c.dates.svc) out.d = c.dates.svc; if(last && +last.nxk > 0) out.k = +last.nxk; return out; }
function dueCount(c){ var n = 0; REN.forEach(function(r){ var s = state(c.dates[r[0]]); if(s.c === "x" || s.c === "w") n++; }); return n; }

// ---------- pictures ----------
function thumb(id){ return window.Att && id ? Att.thumb(id) : ""; }
function full(img, id){ if(!window.Att || !id || !img) return; Att.get(id).then(function(v){ if(v && img.isConnected) img.src = v; }, function(){}); }
function keepPic(url, src){ return window.Att ? Att.put(url, {src: src}) : Promise.resolve(""); }
function pick(cb, px){ (H.pick || window.ibPickImage)("ask", px || 1600, cb); }
// a generic saloon for a car without a photo
function silhouette(){ return '<svg class="vhSil" viewBox="0 0 320 120" aria-hidden="true"><defs><linearGradient id="vhSg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4560"/><stop offset="1" stop-color="#141a28"/></linearGradient>' +
  '<linearGradient id="vhGl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9fb4d8" stop-opacity=".55"/><stop offset="1" stop-color="#9fb4d8" stop-opacity=".12"/></linearGradient></defs>' +
  '<ellipse cx="160" cy="104" rx="140" ry="7" fill="rgba(0,0,0,.45)"/>' +
  '<path d="M22 86C20 74 28 66 44 63L96 56C112 40 134 30 168 30C196 30 214 38 232 54L276 62C292 66 300 74 298 86L296 92H24Z" fill="url(#vhSg)" stroke="rgba(201,166,70,.55)" stroke-width="1.2"/>' +
  '<path d="M108 56C122 42 140 36 166 36C188 36 204 42 218 54Z" fill="url(#vhGl)"/><path d="M164 36V56" stroke="rgba(0,0,0,.4)" stroke-width="2"/>' +
  '<path d="M30 76H58M262 70L292 74" stroke="rgba(255,236,190,.7)" stroke-width="3" stroke-linecap="round"/>' +
  '<circle cx="82" cy="92" r="17" fill="#0b0e15" stroke="#3b4458" stroke-width="3"/><circle cx="82" cy="92" r="7" fill="#7d8799"/>' +
  '<circle cx="240" cy="92" r="17" fill="#0b0e15" stroke="#3b4458" stroke-width="3"/><circle cx="240" cy="92" r="7" fill="#7d8799"/></svg>'; }
function ring(s){ var p = s.n == null ? 0 : s.n < 0 ? 1 : Math.max(.04, Math.min(1, s.n / 365)), C = 2*Math.PI*17;
  return '<svg viewBox="0 0 40 40" class="vhRing ' + s.c + '"><circle cx="20" cy="20" r="17" class="r0"/><circle cx="20" cy="20" r="17" class="r1" stroke-dasharray="' + (C*p).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 20 20)"/></svg>'; }

// ---------- page ----------
function view(el, h){ H = h; EL = el; load(); draw(); }
function draw(){ if(!EL || !document.body.contains(EL)) return;   // D is loaded once in view(): a photo saved after a redraw must land on the same objects
  if(!D.cars.length){ EL.innerHTML = '<div class="vh"><div class="vhHero empty"><div class="vhK">' + L("GARAJ SAYA", "MY GARAGE") + '</div>' + silhouette() +
      '<h2>' + L("Kenderaan anda, tersusun.", "Your vehicle, beautifully kept.") + '</h2><p>' + L("Gambar kereta, cukai jalan, insurans, servis, setiap resit dan dokumen di satu tempat, dibaca oleh AI dari gambar.", "Its photo, road tax, insurance, service, every receipt and document in one place, read by AI from a photo.") + '</p>' +
      '<button class="vhBtn gold" id="vhAdd">＋ ' + L("Tambah kenderaan", "Add your vehicle") + '</button></div></div>';
    EL.querySelector("#vhAdd").onclick = function(){ carSheet(null); }; return; }
  var c = D.cars.filter(function(x){ return x.id === SEL; })[0] || D.cars[0]; SEL = c.id;
  var due = dueCount(c), sp = spend(c), fs = fuelStats(c.fuel), ns = nextSvc(c), ent = entries(c), docs = c.rc.filter(function(x){ return x.k === "doc"; });
  var plate = c.plate ? '<span class="vhPlate">' + E(c.plate) + '</span>' : '';
  var h = '<div class="vh">';
  if(D.cars.length > 1) h += '<div class="vhCars">' + D.cars.map(function(x){ var t = thumb(x.ph); return '<button class="vhCar' + (x.id === c.id ? " on" : "") + '" data-vcar="' + x.id + '">' + (t ? '<img src="' + E(t) + '" alt="">' : '<span>🚘</span>') + '<b>' + E(x.n) + '</b></button>'; }).join("") + '<button class="vhCar add" id="vhAdd"><span>＋</span><b>' + L("Tambah", "Add") + '</b></button></div>';
  // hero
  var t0 = thumb(c.ph);
  h += '<div class="vhHero' + (t0 ? " ph" : "") + '">' + (t0 ? '<img class="vhHi" id="vhHi" src="' + E(t0) + '" alt="">' : silhouette()) + '<div class="vhShade"></div>' +
    '<div class="vhTop"><span class="vhK">' + L("GARAJ SAYA", "MY GARAGE") + '</span><span class="vhTb"><button class="vhIc" id="vhPh" aria-label="' + E(L("Gambar kenderaan", "Vehicle photo")) + '">📷</button><button class="vhIc" id="vhEd" aria-label="' + E(L("Ubah", "Edit")) + '">✎</button>' + (D.cars.length < 2 ? '<button class="vhIc" id="vhAdd" aria-label="' + E(L("Tambah kenderaan", "Add a vehicle")) + '">＋</button>' : '') + '</span></div>' +
    '<div class="vhId"><h2>' + E(c.n) + '</h2><div class="vhSub">' + E([c.make, c.model, c.yr].filter(Boolean).join(" · ") || L("Tambah jenama dan model", "Add make and model")) + '</div>' + plate + '</div>' +
    '<div class="vhMeta"><div><b>' + (c.odo ? (+c.odo).toLocaleString() : "–") + '</b><small>km</small></div><div><b>' + (FUELS.filter(function(f){ return f[0] === c.ft; })[0] || ["", "–"])[1] + '</b><small>' + L("bahan api", "fuel") + '</small></div>' +
    '<div class="' + (due ? "due" : "okk") + '"><b>' + (due ? due : "✓") + '</b><small>' + (due ? L("perlu perhatian", "need attention") : L("semua teratur", "all in order")) + '</small></div></div></div>';
  // quick actions
  h += '<div class="vhActs"><button data-vnew="fuel"><span>⛽</span>' + L("Isi minyak", "Fill-up") + '</button><button data-vnew="service"><span>🔧</span>' + L("Servis", "Service") + '</button><button data-vnew="other"><span>🧾</span>' + L("Resit", "Receipt") + '</button><button class="ai" id="vhScan"><span>✨</span>' + L("Imbas AI", "AI scan") + '</button></div>';
  // renewals
  h += '<div class="vhCard"><div class="vhH"><b>' + L("Pembaharuan", "Renewals") + '</b><small>' + L("peringatan 14 hari sebelum", "reminder 14 days before") + '</small></div><div class="vhRen">' +
    REN.map(function(r){ var s = state(c.dates[r[0]]); return '<button class="vhR ' + s.c + '" data-vren="' + r[0] + '">' + ring(s) + '<i>' + r[1] + '</i><b>' + E(L(r[2], r[3])) + '</b><small>' + (c.dates[r[0]] ? fmtD(c.dates[r[0]]) : "") + '</small><em>' + s.t + '</em></button>'; }).join("") + '</div></div>';
  // insights
  var by = Object.keys(sp.by).filter(function(k){ return sp.by[k] > 0; }).sort(function(a, b){ return sp.by[b] - sp.by[a]; });
  h += '<div class="vhCard dark"><div class="vhH"><b>' + L("Kos pemilikan", "Cost of ownership") + '</b><small>' + new Date().getFullYear() + '</small></div>' +
    '<div class="vhStats"><div><b>' + money(sp.m, 0) + '</b><small>' + L("bulan ini", "this month") + '</small></div><div><b>' + money(sp.y, 0) + '</b><small>' + L("tahun ini", "this year") + '</small></div>' +
    '<div><b>' + (fs ? money(fs.perKm) : "–") + '</b><small>' + L("sekilometer", "per km") + '</small></div><div><b>' + (fs && fs.l100 ? fs.l100.toFixed(1) : "–") + '</b><small>L/100 km</small></div></div>' +
    (by.length ? '<div class="vhBar">' + by.map(function(k){ return '<i style="flex:' + sp.by[k].toFixed(2) + ';background:' + COLS[k] + '"></i>'; }).join("") + '</div><div class="vhLeg">' + by.slice(0, 6).map(function(k){ var q = kind(k); return '<span><i style="background:' + COLS[k] + '"></i>' + E(L(q[2], q[3])) + ' ' + Math.round(sp.by[k] / sp.y * 100) + '%</span>'; }).join("") + '</div>' : '<div class="vhMut">' + L("Rekod isi minyak dan resit untuk melihat ke mana wang pergi.", "Log fill-ups and receipts to see where the money goes.") + '</div>') +
    ((ns.d || ns.k) ? '<div class="vhNext">🔧 ' + L("Servis seterusnya", "Next service") + ': <b>' + [ns.d ? fmtD(ns.d) : "", ns.k ? km(ns.k) + (c.odo ? " (" + L("lagi ", "in ") + km(Math.max(0, ns.k - c.odo)) + ")" : "") : ""].filter(Boolean).join(L(" atau ", " or ")) + '</b></div>' : '') + '</div>';
  // documents
  h += '<div class="vhCard"><div class="vhH"><b>' + L("Dokumen", "Documents") + '</b><button class="vhLink" data-vnew="doc">＋ ' + L("Tambah", "Add") + '</button></div>' +
    (docs.length ? '<div class="vhDocs">' + docs.map(function(x){ var t = thumb((x.att || [])[0]); return '<button class="vhDoc" data-vent="rc:' + x.id + '">' + (t ? '<img src="' + E(t) + '" alt="">' : '<span>📄</span>') + '<b>' + E(x.t || L("Dokumen", "Document")) + '</b>' + (x.exp ? '<small>' + L("tamat ", "expires ") + fmtD(x.exp) + '</small>' : '') + '</button>'; }).join("") + '</div>'
      : '<div class="vhMut">' + L("Geran, nota perlindungan insurans, cukai jalan dan lesen: simpan gambarnya di sini.", "Registration card, insurance cover note, road tax and licence: keep their photos here.") + '</div>') + '</div>';
  // log
  var logs = ent.filter(function(e){ return e.k !== "doc"; });
  h += '<div class="vhCard"><div class="vhH"><b>' + L("Rekod", "History") + '</b><small>' + logs.length + '</small></div>' +
    (logs.length ? '<div class="vhLog">' + logs.slice(0, SHOWN).map(function(e){ var q = kind(e.k), x = e.x, t = thumb((x.att || [])[0]);
      var title = e.k === "fuel" ? (x.l ? x.l + " L" : L("Isi minyak", "Fill-up")) + (x.st ? " · " + x.st : "") : (x.t || L(q[2], q[3])) + (x.ws ? " · " + x.ws : "");
      return '<button class="vhE" data-vent="' + KMAP(e.k) + ':' + x.id + '"><span class="vhEi" style="--k:' + COLS[e.k] + '">' + q[1] + '</span><span class="vhEt"><b>' + E(title) + '</b><small>' + fmtD(x.d) + (x.odo ? " · " + km(x.odo) : "") + ((x.att || []).length ? " · 📎 " + x.att.length : "") + '</small></span>' +
        (t ? '<img src="' + E(t) + '" alt="">' : '') + '<span class="vhEa">' + (e.rm ? money(e.rm) : "") + '</span></button>'; }).join("") + '</div>' + (logs.length > SHOWN ? '<button class="vhLink full" id="vhMore">' + L("Tunjuk lagi", "Show more") + ' (' + (logs.length - SHOWN) + ')</button>' : '')
      : '<div class="vhMut">' + L("Belum ada rekod. Tekan ✨ Imbas AI dan ambil gambar resit: ia akan diisi untuk anda.", "Nothing yet. Tap ✨ AI scan and photograph a receipt: it fills itself in.") + '</div>') + '</div>';
  h += '<div class="vhFoot">🔒 ' + L("Gambar disimpan dalam telefon, disalin ke Google Drive anda dan dipaparkan dalam aplikasi web (Tetapan › Gambar).", "Photos stay on your phone, are copied to your Google Drive and show in the web app (Settings › Photos).") + '</div></div>';
  EL.innerHTML = h; bind(c);
  var hi = EL.querySelector("#vhHi"); if(hi) full(hi, c.ph); }
var SHOWN = 12;
function KMAP(k){ return k === "fuel" ? "fuel" : k === "service" ? "svc" : "rc"; }
function on(sel, f){ var b = EL.querySelector(sel); if(b) b.onclick = f; }
function bind(c){
  EL.querySelectorAll("[data-vcar]").forEach(function(b){ b.onclick = function(){ SEL = b.getAttribute("data-vcar"); SHOWN = 12; draw(); }; });
  EL.querySelectorAll("#vhAdd").forEach(function(b){ b.onclick = function(){ carSheet(null); }; });
  on("#vhEd", function(){ carSheet(c); });
  on("#vhPh", function(){ pick(function(url){ keepPic(url, "vehicle:car").then(function(id){ if(!id) return; var old = c.ph; c.ph = id; save(); if(old && window.Att) Att.del(old); draw(); H.toast("📷 " + L("Gambar disimpan", "Photo saved")); }); }, 1600); });
  on("#vhScan", function(){ scan(c); });
  on("#vhMore", function(){ SHOWN += 30; draw(); });
  EL.querySelectorAll("[data-vnew]").forEach(function(b){ b.onclick = function(){ entrySheet(c, b.getAttribute("data-vnew"), null, null); }; });
  EL.querySelectorAll("[data-vren]").forEach(function(b){ b.onclick = function(){ renSheet(c, b.getAttribute("data-vren")); }; });
  EL.querySelectorAll("[data-vent]").forEach(function(b){ b.onclick = function(){ var p = b.getAttribute("data-vent").split(":"), list = c[p[0]] || [], x = list.filter(function(y){ return y.id === p[1]; })[0]; if(x) entrySheet(c, p[0] === "fuel" ? "fuel" : p[0] === "svc" ? "service" : (x.k || "other"), x, null); }; });
  try{ if(H.dockFix) H.dockFix(); }catch(e){} }

// ---------- sheets ----------
function fld(id, lb, type, val, extra){ return '<label class="vhF"><span>' + lb + '</span><input id="' + id + '" type="' + type + '" value="' + E(val == null ? "" : val) + '"' + (extra || "") + '></label>'; }
function carSheet(c){ var isNew = !c; c = c || mig({id: uid()});
  var ov = H.showSheet("🚘 " + (isNew ? L("Kenderaan baharu", "New vehicle") : E(c.n)), '<div class="vhS">' +
    '<button class="vhSc" id="ceAi">✨ ' + L("Isi dari gambar geran / cukai jalan", "Fill in from a registration or road tax photo") + '</button>' +
    fld("ceN", L("Nama panggilan", "Nickname"), "text", c.n, ' maxlength="30" placeholder="' + E(L("cth. Kereta keluarga", "e.g. Family car")) + '"') +
    '<div class="vhG2">' + fld("ceMk", L("Jenama", "Make"), "text", c.make, ' maxlength="24" placeholder="Perodua"') + fld("ceMd", L("Model", "Model"), "text", c.model, ' maxlength="30" placeholder="Myvi 1.5 AV"') + '</div>' +
    '<div class="vhG2">' + fld("ceY", L("Tahun", "Year"), "number", c.yr, ' inputmode="numeric" min="1950" max="2100"') + fld("ceP", L("No. pendaftaran", "Number plate"), "text", c.plate, ' maxlength="12" style="text-transform:uppercase"') + '</div>' +
    '<div class="vhG2">' + fld("ceC", L("Warna", "Colour"), "text", c.col, ' maxlength="20"') + fld("ceO", L("Odometer (km)", "Odometer (km)"), "number", c.odo, ' inputmode="numeric"') + '</div>' +
    '<label class="vhF"><span>' + L("Bahan api", "Fuel") + '</span><select id="ceF">' + FUELS.map(function(f){ return '<option value="' + f[0] + '"' + (c.ft === f[0] ? " selected" : "") + '>' + f[1] + '</option>'; }).join("") + '</select></label>' +
    '<div class="vhBtns">' + (isNew ? '' : '<button class="vhBtn alt" id="ceDel">🗑 ' + L("Padam", "Delete") + '</button>') + '<button class="vhBtn gold" id="ceOk">' + L("Simpan", "Save") + '</button></div></div>');
  var q = function(s){ return ov.querySelector(s); };
  q("#ceAi").onclick = function(){ pick(function(url){ var b = q("#ceAi"); b.disabled = true; b.textContent = "✨ " + L("Membaca…", "Reading…");
    readPhoto(url).then(function(r){ b.disabled = false; b.textContent = "✨ " + L("Dibaca. Semak di bawah.", "Read. Check below.");
      if(r.make && !q("#ceMk").value) q("#ceMk").value = r.make; if(r.model && !q("#ceMd").value) q("#ceMd").value = r.model; if(r.year && !q("#ceY").value) q("#ceY").value = r.year;
      if(r.plate && !q("#ceP").value) q("#ceP").value = String(r.plate).toUpperCase(); if(r.colour && !q("#ceC").value) q("#ceC").value = r.colour; if(r.odometer && !q("#ceO").value) q("#ceO").value = r.odometer;
      if(!q("#ceN").value && (r.make || r.model)) q("#ceN").value = [r.make, r.model].filter(Boolean).join(" ").slice(0, 30);
      if(r.kind === "roadtax" && r.expiry) c.dates.tax = r.expiry; if(r.kind === "insurance" && r.expiry) c.dates.ins = r.expiry;
      c._doc = {url: url, r: r}; }, function(e){ b.disabled = false; b.textContent = "✨ " + L("Tidak dapat dibaca", "Could not read it"); H.toast(String(e && e.message || e)); }); }, 1800); };
  q("#ceOk").onclick = function(){ var n = q("#ceN").value.trim() || [q("#ceMk").value.trim(), q("#ceMd").value.trim()].filter(Boolean).join(" "); if(!n){ H.toast(L("Beri nama", "Give it a name")); return; }
    c.n = n.slice(0, 30); c.make = q("#ceMk").value.trim(); c.model = q("#ceMd").value.trim(); c.yr = parseInt(q("#ceY").value, 10) || ""; c.plate = q("#ceP").value.trim().toUpperCase(); c.col = q("#ceC").value.trim();
    var o = num(q("#ceO").value); if(o) c.odo = o; c.ft = q("#ceF").value;
    var doc = c._doc; delete c._doc; if(isNew) D.cars.push(c); SEL = c.id; save(); ["tax", "ins"].forEach(function(k){ if(c.dates[k]) rem(c, k, c.dates[k]); });
    if(doc) keepPic(doc.url, "vehicle:rc").then(function(id){ if(!id) return; var r = doc.r, k = r.kind === "roadtax" || r.kind === "insurance" ? r.kind : "doc";
      c.rc.push({id: uid(), k: "doc", t: r.title || (r.kind === "roadtax" ? L("Cukai jalan", "Road tax") : r.kind === "insurance" ? L("Insurans", "Insurance") : L("Geran", "Registration")), d: r.date || ymd(), exp: r.expiry || "", rm: 0, att: [id], at: Date.now(), ai: 1}); save(); draw(); });
    H.closeOverlay(); draw(); };
  var dl = q("#ceDel"); if(dl) dl.onclick = function(){ if(!confirm(L("Padam kenderaan ini dan semua rekodnya? Gambar resit kekal dalam Tetapan › Gambar.", "Delete this vehicle and all its records? Receipt photos stay in Settings › Photos."))) return;
    D.cars = D.cars.filter(function(x){ return x.id !== c.id; }); REN.forEach(function(r){ rem(c, r[0], ""); }); SEL = null; save(); H.closeOverlay(); draw(); }; }

function renSheet(c, k){ var r = REN.filter(function(x){ return x[0] === k; })[0], v = c.dates[k] || "";
  var ov = H.showSheet(r[1] + " " + E(L(r[2], r[3])), '<div class="vhS">' + fld("rnD", L("Tarikh tamat / seterusnya", "Expiry / next date"), "date", v) +
    '<div class="vhMut">' + L("Peringatan dihantar 14 hari sebelum.", "You'll get a reminder 14 days before.") + '</div>' +
    '<button class="vhSc" id="rnAi">✨ ' + L("Baca tarikh dari gambar", "Read the date from a photo") + '</button>' +
    '<div class="vhBtns">' + (v ? '<button class="vhBtn alt" id="rnX">' + L("Kosongkan", "Clear") + '</button>' : '') + '<button class="vhBtn gold" id="rnOk">' + L("Simpan", "Save") + '</button></div></div>');
  var q = function(s){ return ov.querySelector(s); }, shot = null;
  q("#rnAi").onclick = function(){ pick(function(url){ var b = q("#rnAi"); b.disabled = true; b.textContent = "✨ " + L("Membaca…", "Reading…");
    readPhoto(url).then(function(x){ b.disabled = false; var d = x.expiry || x.next_service_date || ""; if(d){ q("#rnD").value = d; b.textContent = "✨ " + fmtD(d); } else b.textContent = "✨ " + L("Tiada tarikh dijumpai", "No date found"); shot = {url: url, r: x}; },
      function(e){ b.disabled = false; b.textContent = "✨ " + L("Tidak dapat dibaca", "Could not read it"); H.toast(String(e && e.message || e)); }); }, 1800); };
  q("#rnOk").onclick = function(){ var d = q("#rnD").value; c.dates[k] = d; save(); rem(c, k, d);
    if(shot) keepPic(shot.url, "vehicle:rc").then(function(id){ if(!id) return; c.rc.push({id: uid(), k: "doc", t: L(r[2], r[3]), d: ymd(), exp: d, rm: +shot.r.amount || 0, att: [id], at: Date.now(), ai: 1}); save(); draw(); });
    H.closeOverlay(); draw(); };
  var x = q("#rnX"); if(x) x.onclick = function(){ delete c.dates[k]; save(); rem(c, k, ""); H.closeOverlay(); draw(); }; }

// entrySheet(car, kind, existing entry or null, draft {url, r} from a scan or null)
function entrySheet(c, k, x, draft){ var isNew = !x, q0 = kind(k), r = draft ? draft.r || {} : {};
  x = x || {id: uid(), d: r.date || ymd(), att: [], at: Date.now()};
  var att = (x.att || []).slice(), pend = draft && draft.pend ? draft.pend.slice() : draft && draft.url ? [draft.url] : [];
  var kinds = KIND.filter(function(z){ return z[0] !== "fuel" && z[0] !== "service"; });
  var html = '<div class="vhS">' + (draft && !draft.hand ? '<div class="vhAiN">✨ ' + L("Diisi oleh AI dari gambar. Semak sebelum simpan.", "Filled in by AI from the photo. Check before saving.") + '</div>' : '') +
    (k === "fuel" || k === "service" ? '' : '<label class="vhF"><span>' + L("Jenis", "Type") + '</span><select id="enK">' + kinds.map(function(z){ return '<option value="' + z[0] + '"' + (z[0] === k ? " selected" : "") + '>' + z[1] + ' ' + E(L(z[2], z[3])) + '</option>'; }).join("") + '</select></label>') +
    '<div class="vhG2">' + fld("enD", L("Tarikh", "Date"), "date", x.d) + fld("enR", L("Jumlah", "Amount") + " (" + cur() + ")", "number", x.rm != null && x.rm !== "" ? x.rm : (r.amount || ""), ' inputmode="decimal" step="0.01"') + '</div>' +
    (k === "fuel" ? '<div class="vhG2">' + fld("enL", L("Liter", "Litres"), "number", x.l || r.litres || "", ' inputmode="decimal" step="0.01"') + fld("enO", "Odometer (km)", "number", x.odo || r.odometer || "", ' inputmode="numeric"') + '</div>' + fld("enP", L("Stesen", "Station"), "text", x.st || r.place || "", ' maxlength="40"')
      : (k === "doc" ? fld("enT", L("Nama dokumen", "Document"), "text", x.t || r.title || "", ' maxlength="60" placeholder="' + E(L("cth. Geran, nota perlindungan", "e.g. Registration card, cover note")) + '"') + fld("enX", L("Tarikh tamat (jika ada)", "Expiry (if any)"), "date", x.exp || r.expiry || "")
      : fld("enT", L("Butiran", "Details"), "text", x.t || r.title || "", ' maxlength="80" placeholder="' + E(k === "service" ? L("cth. Servis 40,000 km, minyak hitam & penapis", "e.g. 40,000 km service, oil & filter") : L("cth. 4 tayar baharu", "e.g. 4 new tyres")) + '"') +
        '<div class="vhG2">' + fld("enO", "Odometer (km)", "number", x.odo || r.odometer || "", ' inputmode="numeric"') + fld("enP", L("Bengkel / kedai", "Workshop / shop"), "text", x.ws || r.place || "", ' maxlength="40"') + '</div>' +
        (k === "service" ? '<div class="vhG2">' + fld("enNd", L("Servis seterusnya (tarikh)", "Next service (date)"), "date", c.dates.svc || r.next_service_date || "") + fld("enNk", L("Servis seterusnya (km)", "Next service (km)"), "number", x.nxk || r.next_service_km || "", ' inputmode="numeric"') + '</div>' : '') +
        (k === "insurance" || k === "roadtax" ? fld("enX", L("Sah sehingga", "Valid until"), "date", x.exp || r.expiry || "") : ''))) +
    ((r.items || []).length ? '<div class="vhItems">' + r.items.slice(0, 12).map(function(t){ return '<span>' + E(t) + '</span>'; }).join("") + '</div>' : '') +
    fld("enN", L("Nota", "Note"), "text", x.note || "", ' maxlength="140"') +
    '<div class="vhH sm"><b>📎 ' + L("Resit & gambar", "Receipts & photos") + '</b></div><div id="enPh"></div>' +
    '<div class="vhBtns">' + (isNew ? '' : '<button class="vhBtn alt" id="enDel">🗑</button>') + '<button class="vhBtn gold" id="enOk">' + L("Simpan", "Save") + '</button></div></div>';
  var ov = H.showSheet(q0[1] + " " + (isNew ? E(L(q0[2], q0[3])) : E(x.t || L(q0[2], q0[3]))), html), q = function(s){ return ov.querySelector(s); };
  var phs = function(){ var box = q("#enPh"); if(!box) return; box.innerHTML = (window.Att ? Att.strip(att, {del: true, add: true}) : '') + (pend.length ? '<div class="vhPend">' + pend.map(function(u, i){ return '<span><img src="' + E(u) + '" alt=""><button data-pdx="' + i + '">✕</button></span>'; }).join("") + '</div>' : '');
    if(window.Att) Att.bind(box, {onAdd: function(){ pick(function(url){ pend.push(url); phs(); }); }, onDel: function(id){ att = att.filter(function(a){ return a !== id; }); phs(); }});
    box.querySelectorAll("[data-pdx]").forEach(function(b){ b.onclick = function(){ pend.splice(+b.getAttribute("data-pdx"), 1); phs(); }; }); };
  phs();
  // a new type shows its own fields; what was typed is kept
  if(q("#enK")) q("#enK").onchange = function(){ var v = function(id){ var e = q(id); return e ? e.value : ""; }, r2 = {};
    Object.keys(r).forEach(function(z){ r2[z] = r[z]; }); r2.date = v("#enD"); r2.amount = num(v("#enR")); r2.title = v("#enT"); r2.odometer = num(v("#enO")); r2.place = v("#enP"); r2.expiry = v("#enX");
    if(!isNew){ x.note = v("#enN"); x.t = r2.title; x.rm = r2.amount; x.d = r2.date; } var nk = q("#enK").value;
    setTimeout(function(){ entrySheet(c, nk, isNew ? null : x, {pend: pend, r: r2, hand: !draft || draft.hand}); }, 0); };
  q("#enOk").onclick = function(){ var kk = q("#enK") ? q("#enK").value : k, list = kk === "fuel" ? c.fuel : kk === "service" ? c.svc : c.rc;
    x.d = q("#enD").value || ymd(); x.rm = num(q("#enR").value); x.note = q("#enN").value.trim();
    if(kk === "fuel"){ x.l = num(q("#enL").value); x.odo = num(q("#enO").value); x.st = q("#enP").value.trim(); if(!(x.rm > 0)){ H.toast(L("Isi jumlah", "Fill in the amount")); return; } }
    else { x.t = q("#enT").value.trim(); if(q("#enO")) x.odo = num(q("#enO").value); if(q("#enP")) x.ws = q("#enP").value.trim(); if(q("#enX")) x.exp = q("#enX").value;
      if(kk !== "service" && kk !== "doc") x.k = kk; if(kk === "doc") x.k = "doc";
      if(kk === "service"){ x.nxk = num(q("#enNk").value); var nd = q("#enNd").value; if(nd){ c.dates.svc = nd; rem(c, "svc", nd); } }
      if(kk === "roadtax" && x.exp){ c.dates.tax = x.exp; rem(c, "tax", x.exp); } if(kk === "insurance" && x.exp){ c.dates.ins = x.exp; rem(c, "ins", x.exp); }
      if(!x.t && kk !== "doc" && !(x.rm > 0) && !pend.length && !att.length){ H.toast(L("Isi butiran atau jumlah", "Add details or an amount")); return; } }
    if(x.odo > (+c.odo || 0)) c.odo = x.odo; if(draft) x.ai = 1;
    // moving between lists when the type changed
    [c.fuel, c.svc, c.rc].forEach(function(a){ var i = a.indexOf(x); if(i >= 0 && a !== list) a.splice(i, 1); }); if(list.indexOf(x) < 0) list.push(x);
    x.att = att; save(); H.closeOverlay();
    if(pend.length){ var ch = Promise.resolve(); pend.forEach(function(u){ ch = ch.then(function(){ return keepPic(u, "vehicle:rc").then(function(id){ if(id){ x.att.push(id); save(); } }); }); }); ch.then(draw, draw); H.toast("📎 " + L("Disimpan", "Saved")); }
    draw(); };
  var dl = q("#enDel"); if(dl) dl.onclick = function(){ if(!confirm(L("Padam rekod ini?", "Delete this record?"))) return; [c.fuel, c.svc, c.rc].forEach(function(a){ var i = a.indexOf(x); if(i >= 0) a.splice(i, 1); }); save(); H.closeOverlay(); draw(); }; }

// ---------- ✨ AI ----------
function prompt(){ return 'You read a photo for a car owner\'s log in Malaysia (receipts, service records, fuel receipts, insurance cover notes, road tax, registration card (geran), driving licence, toll/parking/fines). ' +
  'Return ONLY JSON: {"kind":"fuel|service|tyre|parts|insurance|roadtax|toll|parking|wash|fine|doc|other","title":"short description of the work or item, in the receipt\'s language","date":"YYYY-MM-DD","amount":total paid as a number,' +
  '"litres":number,"odometer":km as a number,"place":"workshop, shop or station name","items":["each line item, short"],"expiry":"YYYY-MM-DD (insurance, road tax, licence)","next_service_date":"YYYY-MM-DD","next_service_km":number,' +
  '"plate":"number plate","make":"","model":"","year":number,"colour":""}. Use null for anything not shown. Do not guess. A registration card, licence or cover note with no payment is kind "doc" (or "insurance"/"roadtax" when it states a validity date).'; }
function parse(t){ var s = String(t || ""), a = s.indexOf("{"), b = s.lastIndexOf("}"); if(a < 0 || b <= a) throw new Error(L("AI tidak memberi jawapan yang boleh dibaca", "The AI's answer could not be read"));
  var o = JSON.parse(s.slice(a, b+1)), out = {};
  Object.keys(o).forEach(function(k){ var v = o[k]; if(v === null || v === "" || v === "null") return; out[k] = v; });
  ["date", "expiry", "next_service_date"].forEach(function(k){ if(out[k] && !/^\d{4}-\d{2}-\d{2}$/.test(String(out[k]))) delete out[k]; });
  ["amount", "litres", "odometer", "next_service_km", "year"].forEach(function(k){ if(out[k] != null){ var n = num(out[k]); if(n > 0) out[k] = n; else delete out[k]; } });
  if(out.kind && !KIND.some(function(z){ return z[0] === out.kind; })) out.kind = "other"; if(out.items && !Array.isArray(out.items)) delete out.items;
  return out; }
function readPhoto(url){ if(!H.ai) return Promise.reject(new Error(L("AI tidak tersedia", "AI is not available")));
  return H.ai([{role: "user", content: [{type: "text", text: prompt()}, {type: "image_url", image_url: {url: url}}]}]).then(parse); }
function scan(c){ pick(function(url){
  var live = true, ov = H.showSheet("✨ " + L("Imbas AI", "AI scan"), '<div class="vhS vhScan"><img src="' + E(url) + '" alt=""><div class="vhSpin"></div><b>' + L("Membaca gambar…", "Reading the photo…") + '</b><div class="vhMut">' + L("Resit, rekod servis, nota perlindungan, cukai jalan atau geran.", "Receipt, service record, cover note, road tax or registration card.") + '</div></div>', function(){ live = false; });
  readPhoto(url).then(function(r){ if(!live) return; H.closeOverlay(); setTimeout(function(){ entrySheet(c, r.kind || "other", null, {url: url, r: r}); }, 60); },
    function(e){ if(!live) return; H.closeOverlay(); H.toast("✨ " + L("Tidak dapat dibaca: isi sendiri. ", "Could not read it: fill it in yourself. ") + String(e && e.message || "")); setTimeout(function(){ entrySheet(c, "other", null, {url: url, r: {}}); }, 60); }); }, 1800); }

window.VehicleView = {view: view, _t: {parse: parse, entries: entries, spend: spend, fuelStats: fuelStats, state: state, mig: mig, dueCount: dueCount}};
})();
