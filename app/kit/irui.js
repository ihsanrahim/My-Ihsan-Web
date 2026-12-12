/* My Ihsan 0.8.85 · Alat Kawalan Jauh / Universal Remote (plan docs/plans/utility-five.md §3), a tile in Suite › Kit › Utility.
   Phones with an IR blaster (many Xiaomi, Redmi, POCO, some Huawei/Honor/vivo) control aircond and TVs. Setup: pick the brand,
   "Cuba kod ini" sends power (TV) or 24°C cool (aircond); "Berfungsi" saves it, "Seterusnya" tries the next code set.
   Aircond: on/off, mode, temperature, fan, swing, turbo, electricity estimate (TNB rates). TV: power, volume, channel, arrows, numbers.
   Not in this version (said on screen): Astro box codes. Schedules and Wi-Fi TVs since 0.8.86. Data: ihsan_remote. Encoders: kit/ir.js.
   IrRemote.open(el, H) · IrRemote.pure (tests). ES5. */
(function(){ "use strict";
var H = null, root = null, KEY = "ihsan_remote", view = {p: "home"}, IR = window.IR, tv = {found: null, st: {}}, hooked = false;
function L(a, b){ return H.L(a, b); }
function E(s){ return H.esc(s == null ? "" : String(s)); }
function N(){ return H.N(); }
function db(){ var d = H.load(KEY, null); if(!d || !d.rooms) d = {rooms: [{id: "r1", name: L("Bilik tidur", "Bedroom"), devs: []}, {id: "r2", name: L("Ruang tamu", "Living room"), devs: []}]}; return d; }
function put(d){ H.save(KEY, d); }
function uid(){ return "d" + Date.now().toString(36) + Math.floor(Math.random() * 1e3).toString(36); }
function hasIr(){ var n = N(); try { return !!(n && n.irHas && String(n.irHas()) === "1"); } catch(e){ return false; } }
function vib(){ try { var n = N(); if(n && n.vibrate) n.vibrate(12); } catch(e){} }
// one IR send: {f, p} → Native. Patterns longer than ~2 s are refused by Android, our longest (Mitsubishi) is ≈ 0.45 s
function send(code){ if(!code) return false; vib(); var n = N(); if(!(n && n.irSend)) return false;
  try { return String(n.irSend(String(code.f), code.p.join(","))) === "1"; } catch(e){ return false; } }

/* ---------- pure helpers (tests) ---------- */
// every TV code set to try for a brand: its own first, then every other brand's
function tvTries(brand){ var out = []; (IR.TV[brand] || []).forEach(function(s, v){ out.push(brand + ":" + v); });
  IR.TVB.forEach(function(b){ if(b[0] !== brand) (IR.TV[b[0]] || []).forEach(function(s, v){ out.push(b[0] + ":" + v); }); }); return out; }
function tvCode(proto, key){ var q = String(proto || "").split(":"); return IR.tvSend(q[0], +q[1] || 0, key); }
// RM per month: kW × hours a day × 30 days × the TNB rate (energy + capacity + network, sen/kWh)
function acCost(kw, hrs, sen){ return Math.round((+kw || 0) * (+hrs || 0) * 30 * (sen || 44.43)) / 100; }
var HP = [["1.0", 0.8], ["1.5", 1.1], ["2.0", 1.6], ["2.5", 2.0]];
var MODES = [["cool", "❄️", "Sejuk", "Cool"], ["dry", "💧", "Kering", "Dry"], ["fan", "🌀", "Kipas", "Fan"], ["auto", "🅰️", "Auto", "Auto"]];
var FANS = [["auto", "Auto"], [1, "1"], [2, "2"], [3, "3"]];
function kindName(k){ return {ac: L("Penghawa dingin", "Aircond"), tv: "TV"}[k] || k; }
function brandName(kind, b){ var l = kind === "ac" ? IR.ACB : IR.TVB, x = l.filter(function(r){ return r[0] === b; })[0]; return x ? x[1] : b; }

/* ---------- smart TVs over Wi-Fi (0.8.86): native TvNet does discovery, pairing and keys ---------- */
var TVK = {roku: "Roku", samsung: "Samsung (Tizen)", lg: "LG webOS"};
function hasNet(){ var n = N(); return !!(n && n.tvFind); }
function hook(){ if(hooked || !H.on) return; hooked = true;
  H.on("tv", function(o){ if(!root || !document.body.contains(root)) return; if(o.found){ tv.found = o.found; if(view.p === "wtv") draw(); return; }
    tv.st[o.id] = o; if(o.st === "on" && view.p === "wtv" && view.want === o.id) saveNet(o.id); else if(view.p === "dev" || view.p === "wtv") draw(); }); }
function saveNet(id){ var x = (tv.found || []).filter(function(f){ return f.id === id; })[0] || {id: id, kind: id.split("@")[0], name: TVK[id.split("@")[0]] || "TV"}, d = db(), r = d.rooms.filter(function(z){ return z.id === view.room; })[0] || d.rooms[0];
  if(!r){ r = {id: uid(), name: L("Bilik", "Room"), devs: []}; d.rooms.push(r); }
  var v = {id: uid(), kind: "tv", net: id, brand: x.kind, name: x.name || TVK[x.kind]}; r.devs.push(v); put(d); H.toast(L("Disimpan", "Saved")); view = {p: "dev", id: r.id + "|" + v.id}; draw(); }
function tvStatus(id){ var o = tv.st[id] || {}; return o.st === "on" ? '<span class="irNet on">● ' + L("Bersambung", "Connected") + '</span>' : o.st === "pairing" ? '<span class="irNet">' + L("Terima permintaan pada skrin TV…", "Accept the request on the TV screen…") + '</span>'
  : o.st === "err" ? '<span class="irNet err">' + (o.err === "pin" ? L("Sijil TV berubah. Lupakan dan sambung semula.", "The TV's certificate changed. Forget it and connect again.") : L("Tidak dapat bersambung. TV hidup dan di Wi-Fi yang sama?", "Could not connect. Is the TV on and on the same Wi-Fi?")) + '</span>' : '<span class="irNet">' + L("Menyambung…", "Connecting…") + '</span>'; }
function vWtv(){ var f = tv.found;
  return '<button class="irBack" id="irBk">‹ ' + L("Kembali", "Back") + '</button><h3>📶 ' + L("TV pintar melalui Wi-Fi", "Smart TV over Wi-Fi") + '</h3><div class="card"><p class="small">' +
    L("Untuk Samsung (2016+), LG webOS dan Roku di Wi-Fi yang sama. Tiada pemancar IR diperlukan.", "For Samsung (2016+), LG webOS and Roku on the same Wi-Fi. No IR blaster needed.") + '</p><button class="btn" id="irFind">🔍 ' + L("Cari TV", "Find TVs") + '</button>' +
    (f === undefined ? '' : f === "busy" ? '<p class="small mut">' + L("Mencari…", "Searching…") + '</p>' : f && f.length ? f.map(function(x){ return '<button class="card irDev irTvF" data-tv="' + E(x.id) + '"><span>📺</span><b>' + E(x.name) + '</b><small>' + E(TVK[x.kind] || x.kind) + ' · ' + E(x.host) + '</small>' + (view.want === x.id ? tvStatus(x.id) : '') + '</button>'; }).join("")
      : f ? '<p class="small mut">' + L("Tiada TV ditemui. Pastikan TV hidup dan di Wi-Fi yang sama.", "No TV found. Make sure the TV is on and on the same Wi-Fi.") + '</p>' : '') +
    '</div><p class="small mut">' + L("Android TV / Google TV belum disokong. Sambungan kekal di rangkaian rumah anda.", "Android TV / Google TV is not supported yet. The connection stays on your home network.") + '</p>'; }

/* ---------- schedules (0.8.86): the phone must stay in the room facing the aircond/TV, like an "IR hub" ---------- */
// s = {id, dev:"room|dev", when:{kind:"prayer"|"clock"|"after", k, off, hm, t}, days:[0–6] (empty = every day), act:{kind:"off"|"on"|"power", temp}}
var PRS = [["subuh", "Subuh", "Subuh"], ["syuruk", "Syuruk", "Sunrise"], ["zohor", "Zohor", "Zohor"], ["asar", "Asar", "Asar"], ["maghrib", "Maghrib", "Maghrib"], ["isyak", "Isyak", "Isyak"], ["imsak", "Imsak", "Imsak"]];
function schedOcc(s, now, days, P){ var out = [], w = s.when || {}, base = new Date(now); base.setHours(0, 0, 0, 0);
  if(w.kind === "after"){ if(w.t > now) out.push(w.t); return out; }
  for(var i = 0; i <= days; i++){ var d = new Date(base.getTime()); d.setDate(d.getDate() + i); if(s.days && s.days.length && s.days.indexOf(d.getDay()) < 0) continue; var t;
    if(w.kind === "prayer"){ var p = P ? P(d, w.k) : null; if(!p) continue; t = p + (+w.off || 0) * 60000; }
    else { var q = String(w.hm || "06:00").split(":"), x = new Date(d.getTime()); x.setHours(+q[0] || 0, +q[1] || 0, 0, 0); t = x.getTime(); }
    if(t > now) out.push(t); }
  return out; }
function actState(st, act){ var n = JSON.parse(JSON.stringify(st || {on: true, mode: "cool", temp: 24, fan: "auto"})); if(act.kind === "off") n.on = false; else { n.on = true; if(act.temp) n.temp = Math.max(16, Math.min(30, +act.temp)); } return n; }
function schedText(s){ var w = s.when || {}, a = s.act || {}, at = w.kind === "after" ? L("pada ", "at ") + new Date(w.t).toTimeString().slice(0, 5) : w.kind === "prayer" ? ((+w.off ? Math.abs(w.off) + " min " + (w.off < 0 ? L("sebelum ", "before ") : L("selepas ", "after ")) : L("waktu ", "at ")) + L((PRS.filter(function(x){ return x[0] === w.k; })[0] || PRS[0])[1], (PRS.filter(function(x){ return x[0] === w.k; })[0] || PRS[0])[2])) : w.hm;
  return (a.kind === "off" ? L("Tutup", "Off") : a.kind === "power" ? L("Butang kuasa", "Power button") : L("Hidup ", "On ") + a.temp + "°C") + " · " + at; }
// every ring of every schedule for 14 days → ready-made IR frames for the phone
function schedList(d, now, P){ var out = [];
  (d.sched || []).forEach(function(s){ var q = String(s.dev || "").split("|"), r = d.rooms.filter(function(x){ return x.id === q[0]; })[0], v = r ? r.devs.filter(function(x){ return x.id === q[1]; })[0] : null; if(!v) return;
    var st = v.kind === "ac" ? actState(v.state, s.act || {kind: "off"}) : null, code = v.kind === "ac" ? IR.acSend(v.proto, st) : tvCode(v.proto, "power"); if(!code) return;
    schedOcc(s, now, 14, P).forEach(function(t){ var o = {k: s.id + "@" + t, t: t, f: code.f, p: code.p.join(","), label: (v.name || brandName(v.kind, v.brand)) + " · " + schedText(s), dev: s.dev}; if(st) o.st = st; out.push(o); }); });
  return out.sort(function(a, b){ return a.t - b.t; }).slice(0, 200); }
function push(){ var n = N(); if(!(n && n.irSched)) return; try { n.irSched(JSON.stringify(schedList(db(), Date.now(), H.prayerMs))); } catch(e){} }
// states the schedules set while the page was closed
function applyFired(){ var n = N(); if(!(n && n.irFired)) return; var f; try { f = JSON.parse(n.irFired() || "[]"); } catch(e){ f = []; } if(!f.length) return; var d = db();
  f.forEach(function(x){ var q = String(x.dev).split("|"); d.rooms.forEach(function(r){ if(r.id === q[0]) r.devs.forEach(function(v){ if(v.id === q[1] && x.st) v.state = x.st; }); }); }); put(d); }

/* ---------- screens ---------- */
function draw(){ if(!root || !document.body.contains(root)) return; var p = view.p;
  root.innerHTML = '<div class="irW">' + (p === "add" ? vAdd() : p === "wtv" ? vWtv() : p === "setup" ? vSetup() : p === "dev" ? vDev() : vHome()) + '</div>'; wire(); }
function noIr(){ return '<div class="card kaWarn"><b>📡 ' + L("Telefon ini tiada pemancar IR", "This phone has no IR blaster") + '</b><p class="small">' +
  L("Alat kawalan jauh IR perlukan telefon dengan pemancar inframerah (biasanya Xiaomi, Redmi, POCO dan sesetengah Huawei, Honor, vivo). Anda masih boleh kawal TV pintar melalui Wi-Fi (＋ Tambah alat › TV Wi-Fi).",
    "An IR remote needs a phone with an infrared blaster (usually Xiaomi, Redmi, POCO and some Huawei, Honor, vivo). You can still control smart TVs over Wi-Fi (＋ Add a device › TV Wi-Fi).") + '</p></div>'; }
function soon(){ return '<p class="small mut irSoon">' + L("Belum ada dalam versi ini: kod kotak Astro.",
  "Not in this version yet: Astro box codes.") + '</p>'; }
function vHome(){ var d = db(), h = '<div class="card kaHero"><small>' + L("Alat Kawalan Jauh", "Universal Remote") + '</small><b>📡</b><span>' + L("Aircond dan TV melalui inframerah", "Aircond and TV over infrared") + '</span></div>';
  if(!hasIr()) h += noIr();
  d.rooms.forEach(function(r){ h += '<div class="irRoom"><div class="irRh"><b>' + E(r.name) + '</b><button class="irMini" data-ren="' + E(r.id) + '">✎</button></div><div class="irDevs">';
    r.devs.forEach(function(v){ h += '<button class="card irDev" data-dev="' + E(r.id) + '|' + E(v.id) + '"><span>' + (v.kind === "ac" ? "❄️" : v.net ? "📶" : "📺") + '</span><b>' + E(v.name || brandName(v.kind, v.brand)) + '</b><small>' +
      (v.kind === "ac" ? (v.state && v.state.on ? v.state.temp + "°C · " + L("Hidup", "On") : L("Tutup", "Off")) : E(brandName(v.kind, v.brand))) + '</small></button>'; });
    h += '<button class="irDev irPlus" data-add="' + E(r.id) + '">＋<small>' + L("Tambah alat", "Add a device") + '</small></button></div></div>'; });
  h += '<button class="btn alt" id="irRoom">＋ ' + L("Bilik baharu", "New room") + '</button>' + soon();
  return h; }
function vAdd(){ var a = view.a = view.a || {kind: "ac", brand: ""}, l = a.kind === "ac" ? IR.ACB : IR.TVB;
  return '<button class="irBack" id="irBk">‹ ' + L("Kembali", "Back") + '</button><h3>' + L("Tambah alat", "Add a device") + '</h3>' +
    '<div class="seg kaSeg">' + [["ac", "❄️ " + L("Aircond", "Aircond")], ["tv", "📺 TV (IR)"]].concat(hasNet() ? [["wtv", "📶 TV Wi-Fi"]] : []).map(function(k){ return '<button class="' + (a.kind === k[0] ? "on" : "") + '" data-kind="' + k[0] + '">' + k[1] + '</button>'; }).join("") + '</div>' +
    '<p class="small mut">' + L("Pilih jenama:", "Pick the brand:") + '</p><div class="irBrands">' + l.map(function(b){ return '<button class="irBr' + (a.brand === b[0] ? " on" : "") + '" data-br="' + b[0] + '">' + E(b[1]) + '</button>'; }).join("") + '</div>'; }
function vSetup(){ var s = view.s, n = s.tries.length, cur = s.tries[s.i];
  var label = s.kind === "ac" ? IR.ACNAME[cur] : brandName("tv", cur.split(":")[0]) + (cur.split(":")[1] > 0 ? " B" : "");
  return '<button class="irBack" id="irBk">‹ ' + L("Kembali", "Back") + '</button><h3>' + E(brandName(s.kind, s.brand)) + '</h3>' +
    '<div class="card irSetup"><p>' + (s.kind === "ac" ? L("Halakan telefon ke aircond (bahagian atas telefon), kemudian tekan Cuba. Ia hantar <b>Hidup · Sejuk · 24°C</b>.",
      "Point the top of the phone at the aircond, then tap Try. It sends <b>On · Cool · 24°C</b>.") : L("Halakan telefon ke TV dan tekan Cuba. Ia hantar butang <b>Kuasa</b>.", "Point the phone at the TV and tap Try. It sends the <b>Power</b> button.")) + '</p>' +
    '<div class="irStep">' + L("Kod", "Code") + ' ' + (s.i + 1) + ' / ' + n + ' · <span class="mut">' + E(label) + '</span></div>' +
    '<button class="btn irTry" id="irTry">📡 ' + L("Cuba kod ini", "Try this code") + '</button>' +
    (s.sent ? '<p class="small">' + L("Adakah ia bertindak balas?", "Did it respond?") + '</p><div class="kaRow"><button class="btn" id="irWork">✓ ' + L("Berfungsi", "It works") + '</button><button class="btn alt" id="irNext">' + L("Seterusnya", "Next") + ' ›</button></div>' : '') +
    '</div>' + (s.i >= n - 1 && s.sent ? '<p class="small mut">' + L("Itu kod terakhir. Jenama ini mungkin guna kod yang belum ada; beritahu kami model aircond/TV anda.", "That was the last code. This brand may use a code we don't have yet; tell us your aircond/TV model.") + '</p>' : ''); }
function find(){ var q = String(view.id || "").split("|"), d = db(), r = d.rooms.filter(function(x){ return x.id === q[0]; })[0], v = r ? r.devs.filter(function(x){ return x.id === q[1]; })[0] : null; return {d: d, r: r, v: v}; }
function vDev(){ var f = find(), v = f.v; if(!v){ view = {p: "home"}; return vHome(); }
  var h = '<button class="irBack" id="irBk">‹ ' + E(f.r.name) + '</button><div class="irTop"><h3>' + E(v.name || brandName(v.kind, v.brand)) + '</h3><button class="irMini" id="irDel" title="' + L("Buang", "Remove") + '">🗑</button></div>';
  if(v.net) h += '<div class="irNetRow">📶 ' + E(TVK[v.brand] || "TV") + ' · ' + tvStatus(v.net) + '</div>'; else if(!hasIr()) h += noIr();
  if(v.kind === "ac"){ var st = v.state;
    h += '<div class="card irAc' + (st.on ? " on" : "") + '"><button class="irPow" id="irPow">⏻</button><div class="irTemp"><button id="irTm">−</button><b>' + st.temp + '<small>°C</small></b><button id="irTp">＋</button></div>' +
      '<small class="mut">' + (st.on ? L("Hidup", "On") : L("Tutup", "Off")) + ' · ' + E(IR.ACNAME[v.proto] || v.proto) + '</small></div>' +
      '<div class="irGrid">' + MODES.map(function(m){ return '<button class="' + (st.mode === m[0] ? "on" : "") + '" data-mode="' + m[0] + '"><span>' + m[1] + '</span>' + L(m[2], m[3]) + '</button>'; }).join("") + '</div>' +
      '<p class="small mut">' + L("Kipas", "Fan") + '</p><div class="seg kaSeg">' + FANS.map(function(x){ return '<button class="' + (String(st.fan) === String(x[0]) ? "on" : "") + '" data-fan="' + x[0] + '">' + x[1] + '</button>'; }).join("") + '</div>' +
      '<div class="kaRow"><button class="btn alt' + (st.swing ? " on" : "") + '" id="irSw">↕ ' + L("Ayun", "Swing") + (st.swing ? " ✓" : "") + '</button><button class="btn alt' + (st.turbo ? " on" : "") + '" id="irTb">⚡ Turbo' + (st.turbo ? " ✓" : "") + '</button></div>';
    var hp = v.hp || "1.0", kw = (HP.filter(function(x){ return x[0] === hp; })[0] || HP[0])[1], hrs = v.hrs == null ? 8 : v.hrs;
    h += '<details class="card"><summary>⚡ ' + L("Anggaran elektrik", "Electricity estimate") + '</summary><div class="utG2"><label class="small">' + L("Kuasa kuda", "Horsepower") + '<select id="irHp">' +
      HP.map(function(x){ return '<option' + (x[0] === hp ? " selected" : "") + '>' + x[0] + '</option>'; }).join("") + '</select></label><label class="small">' + L("Jam sehari", "Hours a day") + '<input id="irHr" type="number" min="0" max="24" step="0.5" value="' + hrs + '"></label></div>' +
      '<p><b>≈ RM ' + acCost(kw, hrs).toFixed(2) + '</b> ' + L("sebulan", "a month") + '</p><p class="small mut">' + L("Anggaran: " + kw + " kW × jam × 30 hari × 44.43 sen/kWh (tenaga, kapasiti, rangkaian TNB). Aircond inverter selalunya guna kurang. Kira semua alat di ⚡ Elektrik.",
        "Rough guide: " + kw + " kW × hours × 30 days × 44.43 sen/kWh (TNB energy, capacity, network). Inverter units often use less. Work out every appliance in ⚡ Electricity.") + '</p></details>';
  } else {
    var b = function(k, t, c){ return '<button class="irK' + (c ? " " + c : "") + '" data-key="' + k + '">' + t + '</button>'; };
    h += '<div class="card irTv"><div class="irTvRow">' + b("power", "⏻", "pw") + b("input", "⇄ " + L("Sumber", "Input")) + b("mute", "🔇") + '</div>' +
      '<div class="irPad">' + b("up", "▲", "u") + b("left", "◀", "l") + b("ok", "OK", "ok") + b("right", "▶", "r") + b("down", "▼", "d") + '</div>' +
      '<div class="irTvRow">' + b("back", "↩") + b("home", "⌂") + '</div>' +
      '<div class="irTvRow2"><div class="irRock">' + b("volup", "＋") + '<small>VOL</small>' + b("voldn", "−") + '</div><div class="irRock">' + b("chup", "＋") + '<small>CH</small>' + b("chdn", "−") + '</div></div>' +
      '<div class="irNum">' + ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", ""].map(function(k){ return k ? b(k, k) : '<span></span>'; }).join("") + '</div></div>';
  }
  if(v.net) return h + '<button class="btn alt" id="irForget">' + L("Lupakan pasangan TV ini", "Forget this TV pairing") + '</button>';
  var mine = (db().sched || []).filter(function(x){ return x.dev === view.id; });
  h += '<div class="card"><h4>⏰ ' + L("Jadual", "Schedules") + '</h4>' + mine.map(function(x){ return '<div class="irSch"><span>' + E(schedText(x)) + (x.days && x.days.length && x.days.length < 7 ? ' <small class="mut">' + x.days.map(function(k){ return ["Ah", "Is", "Se", "Ra", "Kh", "Ju", "Sa"][k]; }).join(" ") + '</small>' : '') + '</span><button class="irMini" data-sdel="' + E(x.id) + '">✕</button></div>'; }).join("") +
    (view.sa ? schedForm(v) : '<button class="btn alt" id="irSAdd">＋ ' + L("Tambah jadual", "Add a schedule") + '</button>') +
    '<p class="small mut">' + L("Jadual hanya berfungsi jika telefon kekal di bilik, menghala ke " + (v.kind === "ac" ? "aircond" : "TV") + " dan dicas (telefon lama sebagai \"hab IR\").", "Schedules only work if the phone stays in the room, facing the " + (v.kind === "ac" ? "aircond" : "TV") + " and charging (an old phone as an \"IR hub\").") + '</p></div>';
  return h + '<button class="btn alt" id="irRe">↻ ' + L("Sediakan semula (cuba kod lain)", "Set up again (try another code)") + '</button>'; }

function schedForm(v){ var f = view.sa, w = f.when;
  return '<div class="irSf"><div class="seg kaSeg">' + [["prayer", L("Waktu solat", "Prayer time")], ["clock", L("Jam", "Clock")], ["after", L("Selepas", "After")]].map(function(k){ return '<button class="' + (w.kind === k[0] ? "on" : "") + '" data-sk="' + k[0] + '">' + k[1] + '</button>'; }).join("") + '</div>' +
    (w.kind === "prayer" ? '<div class="utG2"><select id="irSp">' + PRS.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === w.k ? " selected" : "") + '>' + L(x[1], x[2]) + '</option>'; }).join("") + '</select><select id="irSo">' + [-30, -15, 0, 15, 30, 60, 120].map(function(m){ return '<option value="' + m + '"' + (m === +w.off ? " selected" : "") + '>' + (m ? (m > 0 ? "+" : "") + m + " min" : L("tepat", "on time")) + '</option>'; }).join("") + '</select></div>'
      : w.kind === "clock" ? '<input id="irSh" type="time" value="' + E(w.hm || "06:00") + '">' : '<select id="irSa">' + [1, 2, 3, 4, 6, 8].map(function(hh){ return '<option value="' + hh + '"' + (hh === (f.hrs || 2) ? " selected" : "") + '>' + hh + " " + L("jam lagi", "hours from now") + '</option>'; }).join("") + '</select>') +
    (w.kind === "after" ? '' : '<div class="kaDays irDays">' + ["Ah", "Is", "Se", "Ra", "Kh", "Ju", "Sa"].map(function(k, i){ return '<button class="' + (f.days.indexOf(i) >= 0 ? "on" : "") + '" data-sd="' + i + '">' + k + '</button>'; }).join("") + '</div>') +
    (v.kind === "ac" ? '<div class="seg kaSeg">' + [["off", L("Tutup", "Off")], ["on", L("Hidup / suhu", "On / temperature")]].map(function(k){ return '<button class="' + (f.act.kind === k[0] ? "on" : "") + '" data-sa="' + k[0] + '">' + k[1] + '</button>'; }).join("") + '</div>' +
      (f.act.kind === "on" ? '<label class="small">' + L("Suhu", "Temperature") + ' <b id="irStv">' + f.act.temp + '°C</b><input id="irSt" type="range" min="16" max="30" value="' + f.act.temp + '"></label>' : '') : '<p class="small">' + L("Hantar butang kuasa", "Sends the power button") + '</p>') +
    '<div class="kaRow"><button class="btn" id="irSSave">✓ ' + L("Simpan", "Save") + '</button><button class="btn alt" id="irSX">' + L("Batal", "Cancel") + '</button></div></div>'; }
function wireSched(v){ var q = function(x){ return root.querySelector(x); }, f = view.sa;
  root.querySelectorAll("[data-sdel]").forEach(function(b){ b.onclick = function(){ var d = db(); d.sched = (d.sched || []).filter(function(x){ return x.id !== b.getAttribute("data-sdel"); }); put(d); push(); draw(); }; });
  if(q("#irSAdd")) q("#irSAdd").onclick = function(){ view.sa = {when: {kind: "prayer", k: "subuh", off: 0}, days: [], act: v.kind === "ac" ? {kind: "off", temp: 26} : {kind: "power"}, hrs: 2}; draw(); };
  if(!f) return;
  root.querySelectorAll("[data-sk]").forEach(function(b){ b.onclick = function(){ f.when = {kind: b.getAttribute("data-sk"), k: "subuh", off: 0, hm: "06:00"}; draw(); }; });
  root.querySelectorAll("[data-sd]").forEach(function(b){ b.onclick = function(){ var i = +b.getAttribute("data-sd"), k = f.days.indexOf(i); if(k >= 0) f.days.splice(k, 1); else f.days.push(i); draw(); }; });
  root.querySelectorAll("[data-sa]").forEach(function(b){ b.onclick = function(){ f.act.kind = b.getAttribute("data-sa"); draw(); }; });
  if(q("#irSp")) q("#irSp").onchange = function(){ f.when.k = this.value; }; if(q("#irSo")) q("#irSo").onchange = function(){ f.when.off = +this.value; };
  if(q("#irSh")) q("#irSh").onchange = function(){ f.when.hm = this.value; }; if(q("#irSa")) q("#irSa").onchange = function(){ f.hrs = +this.value; };
  if(q("#irSt")) q("#irSt").oninput = function(){ f.act.temp = +this.value; q("#irStv").textContent = f.act.temp + "°C"; };
  q("#irSX").onclick = function(){ view.sa = null; draw(); };
  q("#irSSave").onclick = function(){ var d = db(), w = JSON.parse(JSON.stringify(f.when)); if(w.kind === "after") w.t = Date.now() + (f.hrs || 2) * 3600000;
    d.sched = d.sched || []; d.sched.push({id: "s" + Date.now().toString(36), dev: view.id, when: w, days: w.kind === "after" ? [] : f.days.slice().sort(), act: JSON.parse(JSON.stringify(f.act))});
    put(d); push(); view.sa = null; H.toast(L("Jadual disimpan", "Schedule saved")); draw(); }; }

/* ---------- actions ---------- */
function acPush(v, d){ put(d); send(IR.acSend(v.proto, v.state)); draw(); }
function startSetup(kind, brand, room){ view = {p: "setup", s: {kind: kind, brand: brand, room: room, i: 0, sent: false, tries: kind === "ac" ? IR.acTries(brand) : tvTries(brand)}}; draw(); }
function wire(){ var q = function(s){ return root.querySelector(s); }, qa = function(s, f){ root.querySelectorAll(s).forEach(function(b){ b.onclick = function(){ f(b); }; }); };
  if(q("#irBk")) q("#irBk").onclick = function(){ view = view.p === "dev" || view.p === "add" ? {p: "home"} : view.p === "wtv" ? {p: "add", room: view.room, a: {kind: "tv", brand: ""}} : view.s && view.s.dev ? {p: "dev", id: view.s.dev} : {p: "add", room: view.s && view.s.room, a: {kind: view.s.kind, brand: view.s.brand}}; draw(); };
  if(view.p === "home"){
    qa("[data-dev]", function(b){ view = {p: "dev", id: b.getAttribute("data-dev")}; draw(); });
    qa("[data-add]", function(b){ view = {p: "add", room: b.getAttribute("data-add")}; draw(); });
    qa("[data-ren]", function(b){ var d = db(), r = d.rooms.filter(function(x){ return x.id === b.getAttribute("data-ren"); })[0]; if(!r) return;
      var nm = prompt(L("Nama bilik (kosongkan untuk buang bilik ini)", "Room name (empty to remove this room)"), r.name); if(nm == null) return;
      nm = nm.trim(); if(!nm){ if(r.devs.length && !confirm(L("Buang bilik dan alatnya?", "Remove the room and its devices?"))) return; d.rooms = d.rooms.filter(function(x){ return x !== r; }); } else r.name = nm.slice(0, 40); put(d); draw(); });
    if(q("#irRoom")) q("#irRoom").onclick = function(){ var nm = prompt(L("Nama bilik", "Room name"), ""); if(!nm || !nm.trim()) return; var d = db(); d.rooms.push({id: uid(), name: nm.trim().slice(0, 40), devs: []}); put(d); draw(); };
  }
  if(view.p === "add"){ qa("[data-kind]", function(b){ var k = b.getAttribute("data-kind"); if(k === "wtv"){ view = {p: "wtv", room: view.room}; tv.found = undefined; draw(); return; } view.a = {kind: k, brand: ""}; draw(); });
    qa("[data-br]", function(b){ startSetup(view.a.kind, b.getAttribute("data-br"), view.room); }); }
  if(view.p === "wtv"){ if(q("#irFind")) q("#irFind").onclick = function(){ tv.found = "busy"; draw(); N().tvFind(); setTimeout(function(){ if(tv.found === "busy"){ tv.found = []; if(view.p === "wtv") draw(); } }, 9000); };
    qa("[data-tv]", function(b){ var id = b.getAttribute("data-tv"); view.want = id; tv.st[id] = {st: "connecting"}; N().tvConnect(id); draw(); }); }
  if(view.p === "setup"){ var s = view.s;
    q("#irTry").onclick = function(){ var cur = s.tries[s.i], ok = send(s.kind === "ac" ? IR.acSend(cur, {on: true, mode: "cool", temp: 24, fan: "auto", swing: false}) : tvCode(cur, "power"));
      if(!ok && !hasIr()) H.toast(L("Tiada pemancar IR pada telefon ini", "No IR blaster on this phone")); s.sent = true; draw(); };
    if(q("#irNext")) q("#irNext").onclick = function(){ s.i = (s.i + 1) % s.tries.length; s.sent = false; draw(); };
    if(q("#irWork")) q("#irWork").onclick = function(){ var d = db(), cur = s.tries[s.i];
      if(s.dev){ var f0 = (view = {p: "dev", id: s.dev}, find()); if(f0.v){ f0.v.proto = cur; put(f0.d); } draw(); return; }
      var r = d.rooms.filter(function(x){ return x.id === s.room; })[0] || d.rooms[0]; if(!r){ r = {id: uid(), name: L("Bilik", "Room"), devs: []}; d.rooms.push(r); }
      var v = {id: uid(), kind: s.kind, brand: s.brand, proto: cur, name: (s.kind === "ac" ? L("Aircond ", "Aircond ") : "TV ") + brandName(s.kind, s.brand)};
      if(s.kind === "ac") v.state = {on: true, mode: "cool", temp: 24, fan: "auto", swing: false, turbo: false};
      r.devs.push(v); put(d); H.toast(L("Disimpan", "Saved")); view = {p: "dev", id: r.id + "|" + v.id}; draw(); };
  }
  if(view.p === "dev"){ var f = find(), v = f.v; if(!v) return; wireSched(v);
    if(q("#irDel")) q("#irDel").onclick = function(){ if(!confirm(L("Buang alat ini?", "Remove this device?"))) return; if(v.net && N().tvForget) N().tvForget(v.net); f.r.devs = f.r.devs.filter(function(x){ return x !== v; }); f.d.sched = (f.d.sched || []).filter(function(x){ return x.dev !== view.id; }); put(f.d); push(); view = {p: "home"}; draw(); };
    if(q("#irRe")) q("#irRe").onclick = function(){ startSetup(v.kind, v.brand, f.r.id); view.s.dev = view.id || (f.r.id + "|" + v.id); var t = view.s.tries.indexOf(v.proto); if(t >= 0) view.s.i = t; draw(); };
    if(v.kind === "ac"){ var st = v.state;
      q("#irPow").onclick = function(){ st.on = !st.on; acPush(v, f.d); };
      q("#irTm").onclick = function(){ st.temp = Math.max(16, st.temp - 1); st.on = true; acPush(v, f.d); };
      q("#irTp").onclick = function(){ st.temp = Math.min(30, st.temp + 1); st.on = true; acPush(v, f.d); };
      qa("[data-mode]", function(b){ st.mode = b.getAttribute("data-mode"); st.on = true; acPush(v, f.d); });
      qa("[data-fan]", function(b){ var x = b.getAttribute("data-fan"); st.fan = x === "auto" ? "auto" : +x; st.on = true; acPush(v, f.d); });
      q("#irSw").onclick = function(){ st.swing = !st.swing; acPush(v, f.d); };
      q("#irTb").onclick = function(){ st.turbo = !st.turbo; acPush(v, f.d); };
      q("#irHp").onchange = function(){ v.hp = this.value; put(f.d); draw(); };
      q("#irHr").onchange = function(){ v.hrs = Math.max(0, Math.min(24, +this.value || 0)); put(f.d); draw(); };
    } else if(v.net){ if(!tv.st[v.net] || tv.st[v.net].st !== "on" && tv.st[v.net].st !== "pairing"){ tv.st[v.net] = {st: "connecting"}; N().tvConnect(v.net); }
      qa("[data-key]", function(b){ vib(); N().tvKey(v.net, b.getAttribute("data-key")); });
      if(q("#irForget")) q("#irForget").onclick = function(){ N().tvForget(v.net); delete tv.st[v.net]; H.toast(L("Pasangan dilupakan; sambung semula untuk bergandingan lagi", "Pairing forgotten; connect again to pair")); draw(); };
    } else qa("[data-key]", function(b){ if(!send(tvCode(v.proto, b.getAttribute("data-key"))) && !hasIr()) H.toast(L("Tiada pemancar IR pada telefon ini", "No IR blaster on this phone")); });
  } }
window.IrRemote = {open: function(el, h){ H = h; root = el; IR = window.IR; view = {p: "home"}; hook(); applyFired(); push(); draw(); },
  push: function(h){ H = h; IR = window.IR; applyFired(); push(); },
  pure: {schedOcc: schedOcc, actState: actState, schedList: function(d, now, P){ IR = window.IR; return schedList(d, now, P); }, tvTries: function(b){ IR = window.IR; return tvTries(b); }, acCost: acCost, tvCode: function(p, k){ IR = window.IR; return tvCode(p, k); }}};
})();
