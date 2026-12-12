/* My Ihsan 0.8.08 (owner "All"): nine more Utility tools, loaded before utility.js, which merges them (🔢 Calculator first, top left).
   🔢 Calculator (simple ↔ scientific) · 🔭 Measure (camera + tilt) · 🖌 Room planner · 🛰 Land & GPS · 🏦 Loan & hire purchase
   🔳 QR · 📑 Text grabber (photo → Online AI) · ⚡ Electricity · 🌓 Light, colour & angle.
   window.UtilityMore(api) → {tools, fn, pure}. api = helpers from utility.js (L, E, num, fmt, money, db, put, keep, vib, perm, H()). ES5. */
(function(){ "use strict";
var A = null, L, E, num, fmt, money;
function H(){ return A.H(); }
function N(){ return H().N || {}; }
function db(){ return A.db(); }
function put(d){ A.put(d); }
function toast(t){ try{ H().toast(t); }catch(e){} }
function copy(t){ try{ if(N().copyText){ N().copyText(t); toast(L("Disalin", "Copied")); return; } navigator.clipboard.writeText(t); toast(L("Disalin", "Copied")); }catch(e){} }
function shareT(t){ try{ if(N().shareText) N().shareText(t); else if(navigator.share) navigator.share({text: t}); else copy(t); }catch(e){} }
function r1(x, n){ var p = Math.pow(10, n == null ? 2 : n); return Math.round(x * p) / p; }
function inp(id, lb, val, mode){ return '<label class="utF"><span>' + lb + '</span><input class="rin" id="' + id + '" type="text" inputmode="' + (mode || "decimal") + '" value="' + E(val == null ? "" : val) + '"></label>'; }
function chips(list, cur, attr){ return '<div class="chips utCats">' + list.map(function(x){ return '<button class="chip' + (x[0] === cur ? " on" : "") + '" ' + attr + '="' + x[0] + '">' + E(x[1]) + '</button>'; }).join("") + '</div>'; }
function deg(r){ return r * 180 / Math.PI; }
function rad(d){ return d * Math.PI / 180; }
// gravity → camera pitch below horizontal (°): upright 0, flat face-up 90; edge angle in the screen plane (°)
function pitch(g){ return deg(Math.atan2(g.z, Math.sqrt(g.x * g.x + g.y * g.y))); }
function motion(cb){ var on = function(e){ var g = e.accelerationIncludingGravity; if(g && g.x != null) cb({x: g.x, y: g.y, z: g.z}); }; window.addEventListener("devicemotion", on); A.keep(function(){ window.removeEventListener("devicemotion", on); }); }
function camera(video, done){ A.perm("camera", function(){ if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ done(null); return; }
  navigator.mediaDevices.getUserMedia({video: {facingMode: "environment"}, audio: false}).then(function(s){ video.srcObject = s; try{ video.play(); }catch(e){} A.keep(function(){ s.getTracks().forEach(function(t){ t.stop(); }); }); done(s); }, function(){ done(null); }); }); }

/* ---------------- 🔢 Calculator ---------------- */
// safe expression evaluator (no eval): + − × ÷ ^ ( ) % ! π e Ans, functions, implicit ×
function calcEval(src, o){ o = o || {}; var degm = o.deg !== false, ans = o.ans || 0, s = String(src).replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/π/g, "(pi)").replace(/√/g, "sqrt"), i = 0;
  var F = {sin: function(x){ return Math.sin(degm ? rad(x) : x); }, cos: function(x){ return Math.cos(degm ? rad(x) : x); }, tan: function(x){ var a = degm ? rad(x) : x; if(degm && Math.abs((x % 180 + 180) % 180 - 90) < 1e-9) return NaN; return Math.tan(a); },
    asin: function(x){ var r = Math.asin(x); return degm ? deg(r) : r; }, acos: function(x){ var r = Math.acos(x); return degm ? deg(r) : r; }, atan: function(x){ var r = Math.atan(x); return degm ? deg(r) : r; },
    ln: Math.log, log: function(x){ return Math.log(x) / Math.LN10; }, sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, cbrt: function(x){ return x < 0 ? -Math.pow(-x, 1 / 3) : Math.pow(x, 1 / 3); } };
  function sp(){ while(s[i] === " ") i++; }
  function fact(n){ if(n < 0 || n > 170 || Math.floor(n) !== n) return NaN; var r = 1; for(var k = 2; k <= n; k++) r *= k; return r; }
  function primary(){ sp(); var c = s[i];
    if(c === "("){ i++; var v = expr(); sp(); if(s[i] === ")") i++; return v; }
    if(/[0-9.]/.test(c)){ var m = /^(\d*\.?\d+(?:[eE][-+]?\d+)?|\d+\.)/.exec(s.slice(i)); if(!m) throw 0; i += m[0].length; return parseFloat(m[0]); }
    var w = /^[a-zA-Z]+/.exec(s.slice(i)); if(w){ var n = w[0]; i += n.length;
      if(n === "pi") return Math.PI; if(n === "e") return Math.E; if(n === "Ans" || n === "ans") return ans;
      if(F[n]){ sp(); var a; if(s[i] === "("){ i++; a = expr(); sp(); if(s[i] === ")") i++; } else a = unary(); return F[n](a); } throw 0; }
    throw 0; }
  function postfix(){ var v = primary(); for(;;){ sp(); if(s[i] === "!"){ i++; v = fact(v); } else if(s[i] === "%"){ i++; v = v / 100; } else break; } return v; }
  function power(){ var b = postfix(); sp(); if(s[i] === "^"){ i++; var e = unary(); return Math.pow(b, e); } return b; }
  function unary(){ sp(); if(s[i] === "-"){ i++; return -unary(); } if(s[i] === "+"){ i++; return unary(); } return power(); }
  function term(){ var v = unary(); for(;;){ sp(); var c = s[i]; if(c === "*"){ i++; v *= unary(); } else if(c === "/"){ i++; v /= unary(); } else if(c && (c === "(" || /[a-zA-Z0-9.]/.test(c))){ v *= unary(); } else break; } return v; }   // 2π, 3(4)
  function expr(){ var v = term(); for(;;){ sp(); if(s[i] === "+"){ i++; v += term(); } else if(s[i] === "-"){ i++; v -= term(); } else break; } return v; }
  var v; try{ v = expr(); sp(); if(i < s.length) return NaN; }catch(e){ return NaN; } return v; }
function calcFmt(v){ if(v == null || isNaN(v)) return L("Ralat", "Error"); if(!isFinite(v)) return "∞"; var a = Math.abs(v); if(a !== 0 && (a >= 1e15 || a < 1e-9)) return v.toExponential(8).replace(/\.?0+e/, "e"); return String(parseFloat(v.toPrecision(12))); }
function vSci(el){ var d = db(), c = d.sci = d.sci || {}; c.hist = c.hist || []; var sci = c.mode === "sci" || (window.matchMedia && matchMedia("(orientation: landscape)").matches && c.mode !== "simple"), ex = c.ex || "", res = "", mem = +c.mem || 0;
  var K1 = [["C","clr"],["⌫","bk"],["%","op"],["÷","op"],["7"],["8"],["9"],["×","op"],["4"],["5"],["6"],["−","op"],["1"],["2"],["3"],["+","op"],["±","neg"],["0"],["."],["=","eq"]];
  var K2 = [["sin(","fn","sin"],["cos(","fn","cos"],["tan(","fn","tan"],["(","p"],[")","p"],["asin(","fn","sin⁻¹"],["acos(","fn","cos⁻¹"],["atan(","fn","tan⁻¹"],["π","c"],["e","c"],["ln(","fn","ln"],["log(","fn","log"],["√(","fn","√"],["^2","pw","x²"],["^","pw","xʸ"],["!","pw","x!"],["1/(","fn","1/x"],["E","exp","EXP"],["Ans","c"],["deg","dg", c.rad ? "RAD" : "DEG"],["mc","m"],["m+","m"],["m-","m","m−"],["mr","m"],["cbrt(","fn","∛"]];
  var key = function(k){ return '<button class="ck' + (k[1] ? " k-" + k[1] : "") + '" data-k="' + E(k[0]) + '" data-t="' + (k[1] || "n") + '">' + E(k[2] || k[0]) + '</button>'; };
  el.innerHTML = '<div class="cTop">' + chips([["simple", L("Asas", "Basic")], ["sci", L("Saintifik", "Scientific")]], sci ? "sci" : "simple", "data-cmode") + (mem ? '<span class="cMem">M ' + E(calcFmt(mem)) + '</span>' : '') + '</div>' +
    '<div class="cDisp"><div class="cEx" id="cEx"></div><div class="cRes" id="cRes"></div></div>' + (sci ? '<div class="cKeys cSci">' + K2.map(key).join("") + '</div>' : '') + '<div class="cKeys">' + K1.map(key).join("") + '</div>' +
    (c.hist.length ? '<div class="card utList cHist"><div class="mut tiny" style="padding:6px 2px">' + L("Sejarah (ketik untuk guna semula)", "History (tap to reuse)") + '</div>' + c.hist.slice(0, 12).map(function(h, k){ return '<button class="utRow" data-ch="' + k + '"><span>' + E(h[0]) + '</span><b>= ' + E(h[1]) + '</b></button>'; }).join("") + '</div>' : '');
  var exEl = el.querySelector("#cEx"), reEl = el.querySelector("#cRes");
  var show = function(){ exEl.textContent = ex || "0"; var v = ex ? calcEval(ex, {deg: !c.rad, ans: +c.ans || 0}) : null; res = ex && !isNaN(v) ? calcFmt(v) : ""; reEl.textContent = res ? "= " + res : ""; c.ex = ex; };
  var save = function(){ put(d); };
  el.querySelectorAll("[data-cmode]").forEach(function(b){ b.onclick = function(){ c.mode = b.getAttribute("data-cmode"); save(); vSci(el); }; });
  el.querySelectorAll("[data-ch]").forEach(function(b){ b.onclick = function(){ ex = c.hist[+b.getAttribute("data-ch")][0]; show(); save(); }; b.oncontextmenu = function(e){ e.preventDefault(); copy(c.hist[+b.getAttribute("data-ch")][1]); }; });
  el.querySelectorAll("[data-k]").forEach(function(b){ b.onclick = function(){ var k = b.getAttribute("data-k"), t = b.getAttribute("data-t"); A.vib(8);
      if(t === "clr"){ ex = ""; }
      else if(t === "bk"){ ex = ex.replace(/(sin|cos|tan|asin|acos|atan|ln|log|cbrt)\($|√\($|1\/\($|Ans$|.$/, ""); }
      else if(t === "eq"){ var v = calcEval(ex, {deg: !c.rad, ans: +c.ans || 0}); if(ex && !isNaN(v)){ var r = calcFmt(v); c.hist.unshift([ex, r]); c.hist = c.hist.slice(0, 30); c.ans = v; ex = c.ex = r.indexOf("e") >= 0 ? String(v) : r; save(); vSci(el); return; } reEl.textContent = L("Ralat", "Error"); return; }
      else if(t === "neg"){ ex = ex ? (/^-\(.*\)$/.test(ex) ? ex.slice(2, -1) : "-(" + ex + ")") : "-"; }
      else if(t === "dg"){ c.rad = !c.rad; save(); vSci(el); return; }
      else if(t === "m"){ var cur = ex ? calcEval(ex, {deg: !c.rad, ans: +c.ans || 0}) : 0; if(k === "mc") c.mem = 0; else if(k === "m+" && !isNaN(cur)) c.mem = mem + cur; else if(k === "m-" && !isNaN(cur)) c.mem = mem - cur; else if(k === "mr"){ ex += calcFmt(mem); show(); return; } save(); vSci(el); return; }
      else if(t === "exp"){ ex += "e"; }
      else ex += k;
      show(); save(); }; });
  reEl.onclick = function(){ if(res) copy(res); };
  show();
}

/* ---------------- 🔭 Measure (camera + tilt) ---------------- */
// h = camera height (m); a = camera pitch below horizontal (°). Pure, for tests.
function measDist(h, a){ return a > 0.5 && a < 89.5 ? h / Math.tan(rad(a)) : null; }
function measHeight(h, D, a2){ return D == null ? null : h - D * Math.tan(rad(a2)); }
function vMeas(el){ var d = db(), m = d.meas = d.meas || {h: 1.5, list: []}; m.list = m.list || []; var st = {a: null, D: null, H: null};
  el.innerHTML = '<div class="msCam"><video id="msV" autoplay muted playsinline></video><div class="msX"></div><div class="msRead" id="msR">' + L("Halakan tanda + ke lantai", "Aim the + at the floor") + '</div></div>' +
    '<div class="card"><div class="utG2">' + inp("msH", L("Tinggi kamera dari lantai (m)", "Camera height from the floor (m)"), m.h) + '<div class="msBig"><small>' + L("Jarak", "Distance") + '</small><b id="msD">–</b></div></div>' +
    '<div class="btns" style="margin-top:8px"><button class="btn gold" id="msBase">① ' + L("Kunci jarak (tapak)", "Lock distance (base)") + '</button><button class="btn alt" id="msTop">② ' + L("Tinggi (puncak)", "Height (top)") + '</button></div>' +
    '<div class="utRes" id="msOut"></div><div class="btns"><button class="btn alt" id="msSave">💾 ' + L("Simpan", "Save") + '</button></div></div>' +
    (m.list.length ? '<div class="card utList">' + m.list.slice(0, 12).map(function(x, k){ return '<div class="utRow"><span>' + E(x.n || "#" + (k + 1)) + '</span><b>' + E(x.v) + '</b></div>'; }).join("") + '</div>' : '') +
    '<div class="mut tiny utFoot">' + L("Pegang telefon setinggi biasa (contoh paras dada), kamera ke hadapan. ① halakan tanda + ke tapak objek di lantai, ketik Kunci. ② halakan ke puncaknya untuk tinggi. Anggaran ±5–10%; lebih tepat bila tinggi kamera betul.", "Hold the phone at a steady height (e.g. chest level), camera facing forward. ① aim the + at the object's base on the floor and tap Lock. ② aim at its top for the height. About ±5–10%; best when the camera height is right.") + '</div>';
  var hIn = el.querySelector("#msH"), out = el.querySelector("#msOut"), rd = el.querySelector("#msR");
  var h = function(){ var v = num(hIn.value); return v && v > 0.1 && v < 5 ? v : 1.5; };
  hIn.onchange = function(){ m.h = h(); put(d); };
  camera(el.querySelector("#msV"), function(s){ if(!s) rd.textContent = L("Kamera tidak tersedia: bacaan sudut masih berfungsi", "No camera: the angle reading still works"); });
  var got = false; motion(function(g){ got = true; st.a = pitch(g); var D = measDist(h(), st.a); el.querySelector("#msD").textContent = D != null ? r1(D, 2) + " m" : "–";
    rd.textContent = (st.a > 0 ? "↓ " : "↑ ") + Math.abs(r1(st.a, 1)) + "°" + (st.D != null && st.a < 89 ? " · " + L("tinggi ", "height ") + r1(measHeight(h(), st.D, st.a), 2) + " m" : ""); });
  setTimeout(function(){ if(!got && document.body.contains(el)) rd.textContent = L("Sensor kecondongan tiada pada peranti ini", "No tilt sensor on this device"); }, 2500);
  el.querySelector("#msBase").onclick = function(){ var D = measDist(h(), st.a); if(D == null){ toast(L("Halakan ke lantai di hadapan", "Aim at the floor ahead")); return; } st.D = D; st.H = null; out.innerHTML = '<div class="utRow"><span>' + L("Jarak", "Distance") + '</span><b>' + r1(D, 2) + ' m</b></div>'; A.vib(20); };
  el.querySelector("#msTop").onclick = function(){ if(st.D == null){ toast(L("Kunci jarak dahulu (①)", "Lock the distance first (①)")); return; } st.H = measHeight(h(), st.D, st.a); out.innerHTML = '<div class="utRow"><span>' + L("Jarak", "Distance") + '</span><b>' + r1(st.D, 2) + ' m</b></div><div class="utRow"><span>' + L("Tinggi", "Height") + '</span><b>' + r1(st.H, 2) + ' m</b></div>'; A.vib(20); };
  el.querySelector("#msSave").onclick = function(){ if(st.D == null){ toast(L("Tiada ukuran lagi", "Nothing measured yet")); return; } var n = prompt(L("Nama ukuran (contoh: dinding dapur)", "Name (e.g. kitchen wall)"), "") || ""; m.list.unshift({n: n, v: r1(st.D, 2) + " m" + (st.H != null ? " · ↑" + r1(st.H, 2) + " m" : ""), D: st.D, H: st.H, t: Date.now()}); m.list = m.list.slice(0, 40); put(d); vMeas(el); };
}

/* ---------------- 🖌 Room planner ---------------- */
// o: L, W, Ht (m), doors, wins, coats, cov (m²/L), ceil (bool), tile (cm, w×h), perBox, waste %, roll (w m, len m), prices. Pure.
function roomCalc(o){ var Lg = +o.L || 0, W = +o.W || 0, Ht = +o.Ht || 0, doors = +o.doors || 0, wins = +o.wins || 0, waste = (+o.waste || 0) / 100;
  var floor = Lg * W, per = 2 * (Lg + W), wallG = per * Ht, open = doors * 1.89 + wins * 1.44, wall = Math.max(0, wallG - open), ceil = o.ceil ? floor : 0;
  var paintArea = wall + ceil, litres = paintArea * (+o.coats || 2) / (+o.cov || 10);
  var tw = (+o.tw || 60) / 100, th = (+o.th || 60) / 100, tiles = tw > 0 && th > 0 ? Math.ceil(floor * (1 + waste) / (tw * th)) : 0, boxes = Math.ceil(tiles / (+o.perBox || 4));
  var rw = +o.rw || 0.53, rl = +o.rl || 10, strips = Math.ceil(per / rw), perRoll = Math.max(1, Math.floor(rl / (Ht + 0.1 || 1))), rolls = Ht > 0 ? Math.ceil(strips / perRoll) : 0;
  var flooring = floor * (1 + waste), skirting = Math.max(0, per - doors * 0.9);
  var cost = {paint: Math.ceil(litres) * (+o.pPaint || 0), tiles: boxes * (+o.pBox || 0), flooring: flooring * (+o.pFloor || 0), wallpaper: rolls * (+o.pRoll || 0)};
  return {floor: floor, wall: wall, ceil: ceil, vol: floor * Ht, per: per, litres: litres, cans: cans(litres), tiles: tiles, boxes: boxes, flooring: flooring, skirting: skirting, rolls: rolls, cost: cost, total: cost.paint + cost.tiles + cost.flooring + cost.wallpaper}; }
function cans(l){ var n5 = Math.floor(l / 5), rest = l - n5 * 5, n1 = Math.ceil(rest - 1e-9); if(n1 >= 4){ n5++; n1 = 0; } return {five: n5, one: n1}; }
function vRoom(el){ var d = db(), o = d.room = d.room || {L: 4, W: 3, Ht: 2.7, doors: 1, wins: 1, coats: 2, cov: 10, ceil: false, tw: 60, th: 60, perBox: 4, waste: 10, rw: 0.53, rl: 10, pPaint: 45, pBox: 60, pFloor: 0, pRoll: 0};
  var meas = (d.meas && d.meas.list) || [];
  el.innerHTML = '<div class="card"><div class="snl">📐 ' + L("Bilik (m)", "Room (m)") + '</div><div class="utG2">' + inp("rL", L("Panjang", "Length"), o.L) + inp("rW", L("Lebar", "Width"), o.W) + inp("rHt", L("Tinggi siling", "Ceiling height"), o.Ht) + inp("rDoors", L("Pintu", "Doors"), o.doors, "numeric") + inp("rWins", L("Tingkap", "Windows"), o.wins, "numeric") + '</div>' +
    (meas.length ? '<div class="chips utCats">' + meas.slice(0, 6).map(function(x, k){ return '<button class="chip" data-rm="' + k + '">📏 ' + E((x.n || "#" + (k + 1)) + " " + r1(x.D, 2)) + '</button>'; }).join("") + '</div><div class="mut tiny">' + L("Ketik ukuran tersimpan untuk isi Panjang, kemudian Lebar.", "Tap a saved measurement to fill Length, then Width.") + '</div>' : '') +
    '</div><div class="card"><div class="snl">🎨 ' + L("Cat", "Paint") + '</div><div class="utG2">' + inp("rCoats", L("Lapisan", "Coats"), o.coats, "numeric") + inp("rCov", L("Liputan (m²/L)", "Coverage (m²/L)"), o.cov) + inp("rPPaint", L("Harga / L (RM)", "Price / L (RM)"), o.pPaint) + '</div><label class="set"><span>' + L("Cat siling sekali", "Paint the ceiling too") + '</span><input type="checkbox" id="rCeil"' + (o.ceil ? " checked" : "") + '></label></div>' +
    '<div class="card"><div class="snl">🔲 ' + L("Jubin & lantai", "Tiles & flooring") + '</div><div class="utG2">' + inp("rTw", L("Jubin lebar (cm)", "Tile width (cm)"), o.tw) + inp("rTh", L("Jubin panjang (cm)", "Tile length (cm)"), o.th) + inp("rPerBox", L("Jubin sekotak", "Tiles per box"), o.perBox, "numeric") + inp("rWaste", L("Lebihan (%)", "Waste (%)"), o.waste) + inp("rPBox", L("Harga sekotak (RM)", "Price per box (RM)"), o.pBox) + inp("rPFloor", L("Lantai lain / m² (RM)", "Other flooring / m² (RM)"), o.pFloor) + '</div></div>' +
    '<div class="card"><div class="snl">🧻 ' + L("Kertas dinding", "Wallpaper") + '</div><div class="utG2">' + inp("rRw", L("Lebar gulung (m)", "Roll width (m)"), o.rw) + inp("rRl", L("Panjang gulung (m)", "Roll length (m)"), o.rl) + inp("rPRoll", L("Harga segulung (RM)", "Price per roll (RM)"), o.pRoll) + '</div></div>' +
    '<div class="card utList" id="rOut"></div><div class="btns"><button class="btn gold full" id="rShare">📤 ' + L("Kongsi senarai beli", "Share the shopping list") + '</button></div>' +
    '<div class="mut tiny utFoot">' + L("Pintu dikira 0.9×2.1 m dan tingkap 1.2×1.2 m. Anggaran sahaja: semak dengan kedai.", "Doors count as 0.9×2.1 m and windows 1.2×1.2 m. Estimates only: check with the shop.") + '</div>';
  var K = ["L","W","Ht","Doors","Wins","Coats","Cov","PPaint","Tw","Th","PerBox","Waste","PBox","PFloor","Rw","Rl","PRoll"], fill = 0, R;
  var keyOf = function(k){ return k.charAt(0).toLowerCase() + k.slice(1); };
  var calc = function(){ K.forEach(function(k){ var v = num(el.querySelector("#r" + k).value); if(v != null) o[k === "L" || k === "W" || k === "Ht" ? k : keyOf(k)] = v; }); o.ceil = el.querySelector("#rCeil").checked; put(d); R = roomCalc(o);
    var row = function(a, b){ return '<div class="utRow"><span>' + a + '</span><b>' + b + '</b></div>'; };
    el.querySelector("#rOut").innerHTML = row(L("Luas lantai", "Floor area"), r1(R.floor) + " m² · " + r1(R.floor * 10.7639, 1) + " ft²") + row(L("Luas dinding (bersih)", "Wall area (net)"), r1(R.wall) + " m²") + row(L("Isi padu", "Volume"), r1(R.vol) + " m³") +
      row("🎨 " + L("Cat", "Paint"), r1(R.litres, 1) + " L → " + (R.cans.five ? R.cans.five + "×5L " : "") + (R.cans.one ? R.cans.one + "×1L" : "")) + row("🔲 " + L("Jubin", "Tiles"), R.tiles + " · " + R.boxes + " " + L("kotak", "boxes")) +
      row(L("Lantai (dengan lebihan)", "Flooring (with waste)"), r1(R.flooring) + " m²") + row(L("Skirting", "Skirting"), r1(R.skirting, 1) + " m") + row("🧻 " + L("Kertas dinding", "Wallpaper"), R.rolls + " " + L("gulung", "rolls")) +
      (R.total ? row("💰 " + L("Anggaran kos", "Estimated cost"), "RM " + money(R.total)) : ""); };
  el.querySelectorAll("input").forEach(function(x){ x.oninput = calc; x.onchange = calc; });
  el.querySelectorAll("[data-rm]").forEach(function(b){ b.onclick = function(){ var x = meas[+b.getAttribute("data-rm")]; el.querySelector(fill % 2 ? "#rW" : "#rL").value = r1(x.D, 2); fill++; calc(); }; });
  el.querySelector("#rShare").onclick = function(){ shareT("🏠 " + L("Bilik ", "Room ") + o.L + "×" + o.W + "×" + o.Ht + " m\n• " + L("Cat: ", "Paint: ") + r1(R.litres, 1) + " L (" + o.coats + L(" lapisan", " coats") + ")\n• " + L("Jubin: ", "Tiles: ") + R.tiles + " (" + R.boxes + L(" kotak", " boxes") + ", " + o.tw + "×" + o.th + " cm)\n• " + L("Lantai: ", "Flooring: ") + r1(R.flooring) + " m²\n• Skirting: " + r1(R.skirting, 1) + " m\n• " + L("Kertas dinding: ", "Wallpaper: ") + R.rolls + L(" gulung", " rolls") + (R.total ? "\n💰 RM " + money(R.total) : "") + "\n— My Ihsan"); };
  calc();
}

/* ---------------- 🛰 Land & GPS ---------------- */
function hav(a, b){ var R = 6371008.8, p1 = rad(a[0]), p2 = rad(b[0]), dp = p2 - p1, dl = rad(b[1] - a[1]), x = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2); return 2 * R * Math.asin(Math.min(1, Math.sqrt(x))); }
function bearing(a, b){ var p1 = rad(a[0]), p2 = rad(b[0]), dl = rad(b[1] - a[1]), y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl); return (deg(Math.atan2(y, x)) + 360) % 360; }
// polygon [[lat,lon],…] → {area m², per m} (local flat projection; fine for land plots)
function polyArea(pts){ if(!pts || pts.length < 3) return {area: 0, per: 0}; var la0 = rad(pts[0][0]), R = 6371008.8, xy = pts.map(function(p){ return [rad(p[1] - pts[0][1]) * R * Math.cos(la0), rad(p[0] - pts[0][0]) * R]; }), s = 0, per = 0;
  for(var i = 0; i < xy.length; i++){ var j = (i + 1) % xy.length; s += xy[i][0] * xy[j][1] - xy[j][0] * xy[i][1]; per += hav(pts[i], pts[j]); } return {area: Math.abs(s) / 2, per: per}; }
function dms(v, pos, neg){ var a = Math.abs(v), dd = Math.floor(a), mm = Math.floor((a - dd) * 60), ss = ((a - dd) * 60 - mm) * 60; return dd + "°" + mm + "′" + ss.toFixed(1) + "″" + (v >= 0 ? pos : neg); }
var DIRS = ["U","TL","T","TG","S","BD","B","BL"], DIRS_EN = ["N","NE","E","SE","S","SW","W","NW"];
function dir(b){ var k = Math.round(b / 45) % 8; return L(DIRS[k], DIRS_EN[k]); }
function vLand(el){ var d = db(), g = d.land = d.land || {pts: [], walks: []}; g.pts = g.pts || []; g.walks = g.walks || []; var cur = null, walk = null, head = null;
  el.innerHTML = '<div class="card"><div class="lgNow" id="lgNow">📡 ' + L("Mencari GPS…", "Finding GPS…") + '</div><div class="btns" style="margin-top:8px"><button class="btn gold" id="lgPt">📍 ' + L("Simpan titik", "Save point") + '</button><button class="btn alt" id="lgWalk">🚶 ' + L("Ukur luas (jalan keliling)", "Measure area (walk around)") + '</button></div><div id="lgW"></div></div>' +
    '<div class="card utList" id="lgPts"></div><div id="lgWalks"></div>' +
    '<div class="mut tiny utFoot">' + L("Ketepatan GPS telefon biasanya 3–10 m: luas tanah kecil boleh lari. Untuk sempadan rasmi, rujuk juruukur berlesen.", "Phone GPS is usually accurate to 3–10 m, so small plots can be off. For official boundaries, ask a licensed surveyor.") + '</div>';
  var nowEl = el.querySelector("#lgNow");
  var drawPts = function(){ var h = g.pts.map(function(p, k){ var nx = g.pts[k + 1]; return '<div class="utRow"><span>📍 ' + E(p.n) + '<br><small class="mut">' + p.la.toFixed(6) + ", " + p.lo.toFixed(6) + (nx ? " → " + E(nx.n) + ": " + distTxt(hav([p.la, p.lo], [nx.la, nx.lo])) + " " + dir(bearing([p.la, p.lo], [nx.la, nx.lo])) + " " + Math.round(bearing([p.la, p.lo], [nx.la, nx.lo])) + "°" : "") + '</small></span><button class="chip" data-lgm="' + k + '">🗺</button><button class="chip" data-lgx="' + k + '">✕</button></div>'; }).join("");
    el.querySelector("#lgPts").innerHTML = h || '<div class="mut small" style="padding:10px 2px">' + L("Tiada titik disimpan.", "No saved points.") + '</div>';
    el.querySelectorAll("[data-lgx]").forEach(function(b){ b.onclick = function(){ g.pts.splice(+b.getAttribute("data-lgx"), 1); put(d); drawPts(); }; });
    el.querySelectorAll("[data-lgm]").forEach(function(b){ b.onclick = function(){ var p = g.pts[+b.getAttribute("data-lgm")]; N().openUrl("https://www.google.com/maps/search/?api=1&query=" + p.la + "," + p.lo); }; });
    el.querySelector("#lgWalks").innerHTML = g.walks.length ? '<div class="card utList">' + g.walks.slice(0, 10).map(function(w, k){ return '<div class="utRow"><span>🟩 ' + E(w.n) + '<br><small class="mut">' + areaTxt(w.area) + ' · ' + L("perimeter ", "perimeter ") + distTxt(w.per) + '</small></span><button class="chip" data-lws="' + k + '">📤</button></div>'; }).join("") + '</div>' : '';
    el.querySelectorAll("[data-lws]").forEach(function(b){ b.onclick = function(){ var w = g.walks[+b.getAttribute("data-lws")]; shareT("🟩 " + w.n + "\n" + areaTxt(w.area) + "\n" + L("Perimeter ", "Perimeter ") + distTxt(w.per) + "\n" + w.pts.map(function(p){ return p[0].toFixed(6) + "," + p[1].toFixed(6); }).join("\n")); }; }); };
  var fix = function(p){ if(!p || p.err || p.lat == null) { if(p && p.err) nowEl.textContent = "⚠️ " + (p.err === "disabled" ? L("Hidupkan lokasi telefon", "Turn on phone location") : L("Benarkan lokasi tepat", "Allow precise location")); return; }
    cur = p; var spd = p.spd != null && p.spd >= 0 ? r1(p.spd * 3.6, 1) + L(" km/j", " km/h") : "–";
    nowEl.innerHTML = '<b>' + p.lat.toFixed(6) + ', ' + p.lon.toFixed(6) + '</b><br><small>' + dms(p.lat, L("U", "N"), "S") + ' ' + dms(p.lon, L("T", "E"), L("B", "W")) + '</small><br><small>± ' + Math.round(p.acc || 0) + ' m · ' + L("Ketinggian ", "Altitude ") + Math.round(p.alt || 0) + ' m · ' + L("Laju ", "Speed ") + spd + (head != null ? ' · 🧭 ' + Math.round(head) + '° ' + dir(head) : '') + '</small>';
    if(walk && (p.acc || 99) < 25){ var last = walk.pts[walk.pts.length - 1]; if(!last || hav(last, [p.lat, p.lon]) >= 3) walk.pts.push([p.lat, p.lon]); var a = polyArea(walk.pts); el.querySelector("#lgW").innerHTML = '<div class="utRes"><div class="utRow"><span>' + walk.pts.length + L(" titik", " points") + '</span><b>' + areaTxt(a.area) + '</b></div></div>'; } };
  var gw = function(on){ var n = N(); if(window.Native && n.gpsWatch){ if(on){ H().on("gps", fix); n.gpsWatch(true); } else { H().off("gps", fix); n.gpsWatch(false); } return; }
    if(on && navigator.geolocation){ var id = navigator.geolocation.watchPosition(function(x){ fix({lat: x.coords.latitude, lon: x.coords.longitude, acc: x.coords.accuracy, alt: x.coords.altitude || 0, spd: x.coords.speed == null ? -1 : x.coords.speed}); }, function(){ fix({err: "perm"}); }, {enableHighAccuracy: true}); A.keep(function(){ navigator.geolocation.clearWatch(id); }); } };
  A.perm("location", function(){ gw(true); A.keep(function(){ gw(false); }); });
  var oh = function(e){ var h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null); if(h != null) head = h; };
  window.addEventListener("deviceorientationabsolute", oh); window.addEventListener("deviceorientation", oh); A.keep(function(){ window.removeEventListener("deviceorientationabsolute", oh); window.removeEventListener("deviceorientation", oh); });
  el.querySelector("#lgPt").onclick = function(){ if(!cur){ toast(L("Tunggu GPS…", "Waiting for GPS…")); return; } var n = prompt(L("Nama titik", "Point name"), L("Titik ", "Point ") + (g.pts.length + 1)); if(n == null) return; g.pts.push({n: n || L("Titik", "Point"), la: cur.lat, lo: cur.lon, acc: cur.acc, t: Date.now()}); put(d); drawPts(); };
  var wb = el.querySelector("#lgWalk"); wb.onclick = function(){ if(!walk){ walk = {pts: []}; wb.textContent = "⏹ " + L("Tamat & kira luas", "Finish & get the area"); toast(L("Jalan mengelilingi sempadan, kemudian tamat", "Walk around the boundary, then finish")); return; }
    var a = polyArea(walk.pts); if(walk.pts.length < 3){ toast(L("Perlu sekurang-kurangnya 3 titik", "Need at least 3 points")); } else { var n = prompt(L("Nama kawasan", "Name of the area"), L("Tanah ", "Plot ") + (g.walks.length + 1)) || L("Tanah", "Plot"); g.walks.unshift({n: n, area: a.area, per: a.per, pts: walk.pts, t: Date.now()}); put(d); }
    walk = null; wb.textContent = "🚶 " + L("Ukur luas (jalan keliling)", "Measure area (walk around)"); el.querySelector("#lgW").innerHTML = ""; drawPts(); };
  drawPts();
}
function distTxt(m){ return m >= 1000 ? r1(m / 1000, 2) + " km" : Math.round(m) + " m"; }
function areaTxt(a){ return r1(a, 0).toLocaleString("en-US") + " m² · " + r1(a / 4046.8564, 3) + " " + L("ekar", "acres") + " · " + r1(a / 1e4, 3) + " " + L("hektar", "ha") + " · " + r1(a / 2877.6, 2) + " relung"; }

/* ---------------- 🏦 Loan & hire purchase ---------------- */
// Car hire purchase (flat rate): loan P, rate % a year, years. Early settlement: Rule of 78 rebate (Ibra'), n = instalments left. Pure.
function hpFlat(P, rate, years){ var n = Math.round(years * 12), I = P * rate / 100 * years; return {n: n, interest: I, total: P + I, monthly: n ? (P + I) / n : 0}; }
function rule78(I, N0, left){ return N0 ? I * left * (left + 1) / (N0 * (N0 + 1)) : 0; }
function hpSettle(P, rate, years, paid){ var h = hpFlat(P, rate, years), left = Math.max(0, h.n - paid), reb = rule78(h.interest, h.n, left); return {left: left, owed: left * h.monthly, rebate: reb, pay: left * h.monthly - reb}; }
// House / personal financing (reducing balance, profit rate % a year)
function reducing(P, rate, years){ var n = Math.round(years * 12), i = rate / 1200, m = i ? P * i / (1 - Math.pow(1 + i, -n)) : P / n; return {n: n, monthly: m, total: m * n, profit: m * n - P}; }
function balanceAfter(P, rate, years, k){ var i = rate / 1200, m = reducing(P, rate, years).monthly; return i ? P * Math.pow(1 + i, k) - m * (Math.pow(1 + i, k) - 1) / i : P - m * k; }
function vLoan(el){ var d = db(), o = d.loan = d.loan || {mode: "hp", price: 90000, down: 10, rate: 3.5, years: 9, paid: 24, P: 500000, hr: 4.2, hy: 35, P2: 500000, hr2: 3.9, hy2: 35}, hp = o.mode === "hp";
  var row = function(a, b){ return '<div class="utRow"><span>' + a + '</span><b>' + b + '</b></div>'; };
  el.innerHTML = chips([["hp", "🚗 " + L("Kereta (kadar rata)", "Car (flat rate)")], ["home", "🏠 " + L("Rumah / peribadi", "Home / personal")]], o.mode, "data-lmode") +
    (hp ? '<div class="card"><div class="utG2">' + inp("lPrice", L("Harga kereta (RM)", "Car price (RM)"), o.price) + inp("lDown", L("Deposit (%)", "Down payment (%)"), o.down) + inp("lRate", L("Kadar rata setahun (%)", "Flat rate a year (%)"), o.rate) + inp("lYears", L("Tempoh (tahun)", "Years"), o.years) + '</div><div class="utList" id="lOut"></div></div>' +
        '<div class="card"><div class="snl">⚡ ' + L("Selesai awal (rebat Ibra’, Peraturan 78)", "Early settlement (Ibra’ rebate, Rule of 78)") + '</div><div class="utG2">' + inp("lPaid", L("Ansuran sudah dibayar", "Instalments already paid"), o.paid, "numeric") + '</div><div class="utList" id="lSet"></div></div>'
      : '<div class="card"><div class="snl">A</div><div class="utG2">' + inp("lP", L("Jumlah pembiayaan (RM)", "Financing amount (RM)"), o.P) + inp("lHr", L("Kadar keuntungan setahun (%)", "Profit rate a year (%)"), o.hr) + inp("lHy", L("Tempoh (tahun)", "Years"), o.hy) + '</div><div class="utList" id="lOut"></div></div>' +
        '<div class="card"><div class="snl">B · ' + L("bandingkan tawaran lain", "compare another offer") + '</div><div class="utG2">' + inp("lP2", L("Jumlah (RM)", "Amount (RM)"), o.P2) + inp("lHr2", L("Kadar (%)", "Rate (%)"), o.hr2) + inp("lHy2", L("Tahun", "Years"), o.hy2) + '</div><div class="utList" id="lCmp"></div></div><div class="card utList" id="lSch"></div>') +
    '<div class="mut tiny utFoot">' + L("Anggaran untuk perancangan. Jumlah sebenar ikut perjanjian bank (insurans, caj, kadar terapung).", "Estimates for planning. Real figures follow the bank's agreement (insurance, fees, floating rates).") + '</div>';
  el.querySelectorAll("[data-lmode]").forEach(function(b){ b.onclick = function(){ o.mode = b.getAttribute("data-lmode"); put(d); vLoan(el); }; });
  var v = function(id, k){ var x = el.querySelector("#" + id); if(!x) return; var n = num(x.value); if(n != null) o[k] = n; };
  var calc = function(){ if(hp){ v("lPrice", "price"); v("lDown", "down"); v("lRate", "rate"); v("lYears", "years"); v("lPaid", "paid"); var P = o.price * (1 - o.down / 100), h = hpFlat(P, o.rate, o.years), s = hpSettle(P, o.rate, o.years, Math.round(o.paid));
      el.querySelector("#lOut").innerHTML = row(L("Jumlah pinjaman", "Loan amount"), "RM " + money(P)) + row(L("Ansuran bulanan", "Monthly instalment"), "<span class='utBigN'>RM " + money(h.monthly) + "</span>") + row(L("Jumlah faedah / keuntungan", "Total interest / profit"), "RM " + money(h.interest)) + row(L("Jumlah dibayar", "Total paid"), "RM " + money(h.total + o.price * o.down / 100)) + row(L("Kadar efektif lebih kurang", "Effective rate, about"), r1(h.n ? effRate(P, h.monthly, h.n) : 0, 2) + "%");
      el.querySelector("#lSet").innerHTML = row(L("Ansuran berbaki", "Instalments left"), s.left) + row(L("Baki ansuran", "Instalments owed"), "RM " + money(s.owed)) + row(L("Rebat Ibra’", "Ibra’ rebate"), "− RM " + money(s.rebate)) + row(L("Bayar untuk selesai", "Pay to settle"), "<b>RM " + money(s.pay) + "</b>"); }
    else { v("lP", "P"); v("lHr", "hr"); v("lHy", "hy"); v("lP2", "P2"); v("lHr2", "hr2"); v("lHy2", "hy2"); var a = reducing(o.P, o.hr, o.hy), b = reducing(o.P2, o.hr2, o.hy2);
      el.querySelector("#lOut").innerHTML = row(L("Ansuran bulanan", "Monthly"), "<span class='utBigN'>RM " + money(a.monthly) + "</span>") + row(L("Jumlah keuntungan bank", "Total profit to the bank"), "RM " + money(a.profit)) + row(L("Jumlah dibayar", "Total paid"), "RM " + money(a.total));
      el.querySelector("#lCmp").innerHTML = row(L("Ansuran bulanan", "Monthly"), "RM " + money(b.monthly)) + row(L("Jumlah dibayar", "Total paid"), "RM " + money(b.total)) + row(L("Beza dengan A", "Difference from A"), (b.total < a.total ? "✅ " + L("jimat ", "saves ") : "❌ " + L("lebih ", "costs ")) + "RM " + money(Math.abs(a.total - b.total)));
      var sch = ""; for(var y = 1; y <= Math.min(o.hy, 40); y++){ var bal = Math.max(0, balanceAfter(o.P, o.hr, o.hy, y * 12)); if(y <= 5 || y % 5 === 0 || y === o.hy) sch += row(L("Tahun ", "Year ") + y, L("baki ", "owed ") + "RM " + money(bal)); }
      el.querySelector("#lSch").innerHTML = '<div class="mut tiny" style="padding:6px 2px">' + L("Baki pembiayaan A (untuk selesai awal)", "Financing A still owed (to settle early)") + '</div>' + sch; }
    put(d); };
  el.querySelectorAll("input").forEach(function(x){ x.oninput = calc; }); calc();
}
function effRate(P, m, n){ var lo = 0, hi = 1; for(var k = 0; k < 60; k++){ var i = (lo + hi) / 2, pm = P * i / (1 - Math.pow(1 + i, -n)); if(pm > m) hi = i; else lo = i; } return lo * 1200; }

/* ---------------- 🔳 QR ---------------- */
function qrText(t, f){ if(t === "wifi") return "WIFI:T:" + (f.sec || "WPA") + ";S:" + esc2(f.ssid) + ";P:" + esc2(f.pw) + ";;"; if(t === "contact") return "MECARD:N:" + esc2(f.name) + ";TEL:" + esc2(f.tel) + ";EMAIL:" + esc2(f.email) + ";;"; return f.text || ""; }
function esc2(s){ return String(s || "").replace(/([\\;,:"])/g, "\\$1"); }
function vQr(el){ var d = db(), q = d.qr = d.qr || {tab: "scan", hist: [], t: "text"}; q.hist = q.hist || [];
  var T = [["scan", "📷 " + L("Imbas", "Scan")], ["make", "✏️ " + L("Buat", "Make")], ["hist", "🕘 " + L("Sejarah", "History")]];
  var h = chips(T, q.tab, "data-qt") + '<div class="card" id="qB">';
  if(q.tab === "scan") h += '<button class="btn gold full" id="qScan">📷 ' + L("Imbas kod QR", "Scan a QR code") + '</button><div id="qRes"></div>';
  else if(q.tab === "make") h += chips([["text", L("Teks / pautan", "Text / link")], ["wifi", "Wi-Fi"], ["contact", L("Kenalan", "Contact")]], q.t, "data-qk") +
    (q.t === "wifi" ? inp("qSsid", L("Nama Wi-Fi (SSID)", "Wi-Fi name (SSID)"), "", "text") + inp("qPw", L("Kata laluan", "Password"), "", "text") + '<label class="utF"><span>' + L("Keselamatan", "Security") + '</span><select id="qSec"><option>WPA</option><option>WEP</option><option value="nopass">' + L("Tiada", "None") + '</option></select></label>'
     : q.t === "contact" ? inp("qName", L("Nama", "Name"), "", "text") + inp("qTel", L("Telefon", "Phone"), "", "tel") + inp("qEmail", "E-mel", "", "email")
     : '<textarea id="qTxt" rows="3" style="width:100%;box-sizing:border-box" placeholder="https://…"></textarea>') + '<div class="qrBox" id="qImg"></div><div class="btns"><button class="btn alt" id="qSave">📤 ' + L("Kongsi gambar", "Share image") + '</button></div>';
  else h += q.hist.length ? '<div class="utList">' + q.hist.map(function(x, k){ return '<div class="utRow"><span class="qrHt">' + E(x) + '</span><button class="chip" data-qh="' + k + '">📋</button></div>'; }).join("") + '</div><button class="btn alt full" id="qClr">🗑 ' + L("Kosongkan", "Clear") + '</button>' : '<div class="mut small">' + L("Belum ada imbasan.", "Nothing scanned yet.") + '</div>';
  el.innerHTML = h + '</div>';
  el.querySelectorAll("[data-qt]").forEach(function(b){ b.onclick = function(){ q.tab = b.getAttribute("data-qt"); put(d); vQr(el); }; });
  el.querySelectorAll("[data-qk]").forEach(function(b){ b.onclick = function(){ q.t = b.getAttribute("data-qk"); put(d); vQr(el); }; });
  el.querySelectorAll("[data-qh]").forEach(function(b){ b.onclick = function(){ copy(q.hist[+b.getAttribute("data-qh")]); }; });
  var clr = el.querySelector("#qClr"); if(clr) clr.onclick = function(){ q.hist = []; put(d); vQr(el); };
  var sc = el.querySelector("#qScan"); if(sc) sc.onclick = function(){ H().qrScan(function(t){ q.hist.unshift(t); q.hist = q.hist.slice(0, 50); put(d); var url = /^https?:\/\//i.test(t);
      el.querySelector("#qRes").innerHTML = '<div class="utRes"><div class="qrHt">' + E(t) + '</div><div class="btns">' + (url ? '<button class="btn gold" id="qOpen">🌐 ' + L("Buka", "Open") + '</button>' : '') + '<button class="btn alt" id="qCopy">📋 ' + L("Salin", "Copy") + '</button><button class="btn alt" id="qSh">📤</button></div></div>';
      var o2 = el.querySelector("#qOpen"); if(o2) o2.onclick = function(){ N().openUrl(t); }; el.querySelector("#qCopy").onclick = function(){ copy(t); }; el.querySelector("#qSh").onclick = function(){ shareT(t); }; }); };
  if(q.tab === "make"){ var img = el.querySelector("#qImg"), cur = "";
    var make = function(){ var f = {text: (el.querySelector("#qTxt") || {}).value, ssid: (el.querySelector("#qSsid") || {}).value, pw: (el.querySelector("#qPw") || {}).value, sec: (el.querySelector("#qSec") || {}).value, name: (el.querySelector("#qName") || {}).value, tel: (el.querySelector("#qTel") || {}).value, email: (el.querySelector("#qEmail") || {}).value};
      cur = qrText(q.t, f); if(!cur || (q.t === "wifi" && !f.ssid)){ img.innerHTML = '<div class="mut small">' + L("Isi maklumat untuk jana kod.", "Fill in to make the code.") + '</div>'; return; }
      if(cur.length > 1200){ img.innerHTML = '<div class="mut small">' + L("Terlalu panjang", "Too long") + '</div>'; return; }
      H().qrSvg(cur, function(svg){ img.innerHTML = svg; }); };
    el.querySelectorAll("input,textarea,select").forEach(function(x){ x.oninput = make; x.onchange = make; }); make();
    el.querySelector("#qSave").onclick = function(){ var s = img.querySelector("svg"); if(!s){ toast(L("Tiada kod", "No code")); return; } var cv = document.createElement("canvas"), W = 720; cv.width = W; cv.height = W; var cx = cv.getContext("2d"), im = new Image();
      im.onload = function(){ cx.fillStyle = "#fff"; cx.fillRect(0, 0, W, W); cx.drawImage(im, 0, 0, W, W); var u = cv.toDataURL("image/png"); if(N().shareImage) N().shareImage(u, ""); else { var a = document.createElement("a"); a.href = u; a.download = "qr.png"; a.click(); } };
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s)); }; }
}

/* ---------------- 📑 Text grabber (photo → Online AI) ---------------- */
function vOcr(el){ var d = db(), o = d.ocr = d.ocr || {}, img = o.img || "";
  el.innerHTML = '<div class="card"><div class="btns"><button class="btn gold" data-op="camera" data-up="ask">📷 ' + L("Ambil gambar", "Take a photo") + '</button><button class="btn alt" data-op="gallery">🖼 ' + L("Dari galeri", "From the gallery") + '</button></div>' + (img ? '<img class="ocrImg" src="' + E(img) + '" alt="">' + '<button class="btn gold full" id="oGo">🔎 ' + L("Baca teks", "Read the text") + '</button>' : '') + '<div id="oAi"></div></div>' +
    '<div class="card"><textarea id="oTxt" rows="9" style="width:100%;box-sizing:border-box" placeholder="' + L("Teks akan keluar di sini…", "The text appears here…") + '">' + E(o.text || "") + '</textarea><div class="btns ocrAct"><button class="btn alt" id="oCopy">📋</button><button class="btn alt" id="oShare">📤</button><button class="btn alt" id="oNote">📝 ' + L("Ke Nota", "To Notes") + '</button><button class="btn alt" id="oSay">🔊</button><button class="btn alt" id="oTr">🌐 ' + L("Terjemah", "Translate") + '</button></div></div>' +
    '<div class="mut tiny utFoot">' + L("Gambar dihantar kepada AI dalam talian (tetapan ✨ AI) untuk dibaca; ia tidak disimpan di pelayan kami. Semak semula teks penting.", "The photo goes to the online AI (✨ AI settings) to be read; it is not kept on our server. Check important text again.") + '</div>';
  var ta = el.querySelector("#oTxt"), box = el.querySelector("#oAi"), busy = false;
  ta.oninput = function(){ o.text = ta.value; put(d); };
  el.querySelectorAll("[data-op]").forEach(function(b){ b.onclick = function(){ var go = function(u){ if(!u) return; o.img = u; o.text = ""; put(d); vOcr(el); };
    if(window.ibPickImage) window.ibPickImage(b.getAttribute("data-op"), 1600, go); else { var f = document.createElement("input"); f.type = "file"; f.accept = "image/*"; f.onchange = function(){ var r = new FileReader(); r.onload = function(){ go(r.result); }; if(f.files[0]) r.readAsDataURL(f.files[0]); }; f.click(); } }; });
  var ask = function(prompt, withImg, done){ if(busy) return; busy = true; box.innerHTML = '<div class="mut small" style="margin-top:8px">⏳ ' + L("AI sedang membaca…", "The AI is reading…") + '</div>';
    var content = withImg ? [{type: "text", text: prompt}, {type: "image_url", image_url: {url: img}}] : prompt;
    H().ai([{role: "user", content: content}]).then(function(t){ busy = false; box.innerHTML = ""; done(String(t || "").trim()); }, function(e){ busy = false; box.innerHTML = '<div class="small" style="margin-top:8px">⚠️ ' + E(String(e && e.message || e || L("Gagal", "Failed"))) + '</div>'; }); };
  var go = el.querySelector("#oGo"); if(go) go.onclick = function(){ ask("Transcribe ALL the text in this image exactly as written, in its original language (often Malay or English). Keep the line breaks and the order. Output only the text, with no comments or quotation marks.", true, function(t){ o.text = t; put(d); ta.value = t; }); };
  el.querySelector("#oCopy").onclick = function(){ if(ta.value) copy(ta.value); };
  el.querySelector("#oShare").onclick = function(){ if(ta.value) shareT(ta.value); };
  el.querySelector("#oNote").onclick = function(){ if(!ta.value) return; H().saveNote(L("Teks dari gambar", "Text from a photo"), ta.value); toast(L("Disimpan ke Nota ✓", "Saved to Notes ✓")); };
  el.querySelector("#oSay").onclick = function(){ if(ta.value) H().speak(ta.value); };
  el.querySelector("#oTr").onclick = function(){ if(!ta.value) return; var to = /[a-z]/i.test(ta.value) && L("ms", "en") === "ms" ? "Malay" : "English"; ask("Translate this text into " + to + " (if it is already " + to + ", translate it into " + (to === "Malay" ? "English" : "Malay") + "). Output only the translation:\n\n" + ta.value, false, function(t){ ta.value = ta.value + "\n\n— " + L("Terjemahan", "Translation") + " —\n" + t; o.text = ta.value; put(d); }); };
}

/* ---------------- ⚡ Electricity (TNB, estimate) ---------------- */
// Defaults follow TNB's 2025 domestic tariff (energy 27.03 sen ≤1500 kWh / 37.03 above, capacity 4.55, network 12.85, RM10 retail if over 600 kWh,
// KWTBB 1.6% if over 300 kWh, SST 8% on the part above 600 kWh). Every rate is editable. shortcut: no Energy Efficiency Incentive table, add it if owners ask
var TARIFF = {e1: 27.03, e2: 37.03, cap: 4.55, net: 12.85, retail: 10, kwt: 1.6, sst: 8};
function bill(kwh, t){ t = t || TARIFF; var k = Math.max(0, +kwh || 0), en = Math.min(k, 1500) * t.e1 + Math.max(0, k - 1500) * t.e2, base = (en + k * (t.cap + t.net)) / 100, retail = k > 600 ? t.retail : 0, kwtbb = k > 300 ? base * t.kwt / 100 : 0, sst = k > 600 ? (base * (k - 600) / k) * t.sst / 100 : 0;
  return {base: base, retail: retail, kwtbb: kwtbb, sst: sst, total: base + retail + kwtbb + sst}; }
var APPL = [["ac1","❄️","Penghawa dingin 1 HP","Aircond 1 HP",750],["ac15","❄️","Penghawa dingin 1.5 HP","Aircond 1.5 HP",1100],["ac2","❄️","Penghawa dingin 2 HP","Aircond 2 HP",1500],["fridge","🧊","Peti sejuk (purata)","Fridge (average)",60],["wh","🚿","Pemanas air","Water heater",3000],["tv","📺","TV","TV",100],["fan","🌀","Kipas","Fan",60],["light","💡","Lampu LED","LED light",10],["iron","👔","Seterika","Iron",1000],["wash","🧺","Mesin basuh","Washing machine",500],["rice","🍚","Periuk nasi","Rice cooker",700],["pc","💻","Komputer riba","Laptop",60],["kettle","♨️","Cerek elektrik","Electric kettle",1800],["dryer","🌬","Pengering","Dryer",2000]];
function vElec(el){ var d = db(), o = d.elec = d.elec || {items: [{k: "ac15", q: 1, h: 8}, {k: "fridge", q: 1, h: 24}, {k: "fan", q: 3, h: 10}, {k: "light", q: 10, h: 6}, {k: "tv", q: 1, h: 5}, {k: "wh", q: 1, h: 0.5}], t: null, real: ""}, t = o.t || TARIFF;
  var by = {}; APPL.forEach(function(a){ by[a[0]] = a; });
  var calc = function(){ var rows = o.items.map(function(x){ var a = by[x.k] || [x.k, "🔌", x.k, x.k, +x.w || 0]; return {x: x, a: a, kwh: (+x.w || a[4]) * x.q * x.h * 30 / 1000}; }), tot = rows.reduce(function(s, r){ return s + r.kwh; }, 0); return {rows: rows, kwh: tot, b: bill(tot, t)}; };
  var c = calc(), max = Math.max.apply(null, c.rows.map(function(r){ return r.kwh; }).concat([1]));
  el.innerHTML = '<div class="card elBig"><small>' + L("Anggaran bil sebulan", "Estimated monthly bill") + '</small><b>RM ' + money(c.b.total) + '</b><small>' + r1(c.kwh, 0) + ' kWh</small></div>' +
    '<div class="card utList">' + c.rows.sort(function(a, b){ return b.kwh - a.kwh; }).map(function(r){ var i = o.items.indexOf(r.x); return '<div class="elRow"><span>' + r.a[1] + ' ' + E(L(r.a[2], r.a[3])) + '</span><input class="rin" data-eq="' + i + '" inputmode="numeric" value="' + r.x.q + '" aria-label="qty"><span class="mut">×</span><input class="rin" data-eh="' + i + '" inputmode="decimal" value="' + r.x.h + '" aria-label="h"><span class="mut">' + L("j/h", "h/d") + '</span><b>' + r1(r.kwh, 0) + '</b><button class="chip" data-ex="' + i + '">✕</button><i class="elBar" style="width:' + Math.round(r.kwh * 100 / max) + '%"></i></div>'; }).join("") +
      '<div class="utRow"><select id="eAdd" style="flex:1"><option value="">＋ ' + L("Tambah peralatan", "Add an appliance") + '</option>' + APPL.map(function(a){ return '<option value="' + a[0] + '">' + a[1] + ' ' + E(L(a[2], a[3])) + ' (' + a[4] + 'W)</option>'; }).join("") + '</select></div></div>' +
    '<div class="card utList"><div class="utRow"><span>' + L("Tenaga & rangkaian", "Energy & network") + '</span><b>RM ' + money(c.b.base) + '</b></div><div class="utRow"><span>' + L("Caj peruncitan", "Retail charge") + '</span><b>RM ' + money(c.b.retail) + '</b></div><div class="utRow"><span>KWTBB</span><b>RM ' + money(c.b.kwtbb) + '</b></div><div class="utRow"><span>SST</span><b>RM ' + money(c.b.sst) + '</b></div></div>' +
    '<div class="card"><div class="snl">🧾 ' + L("Semak bil sebenar", "Check your real bill") + '</div><div class="utG2">' + inp("eReal", L("kWh dalam bil", "kWh on your bill"), o.real) + '</div><div class="utRes" id="eRealOut"></div></div>' +
    '<details class="card"><summary class="small">⚙ ' + L("Kadar tarif (sen/kWh)", "Tariff rates (sen/kWh)") + '</summary><div class="utG2">' + inp("tE1", L("Tenaga ≤1500 kWh", "Energy ≤1500 kWh"), t.e1) + inp("tE2", L("Tenaga >1500", "Energy >1500"), t.e2) + inp("tCap", L("Kapasiti", "Capacity"), t.cap) + inp("tNet", L("Rangkaian", "Network"), t.net) + inp("tRet", L("Peruncitan RM (>600 kWh)", "Retail RM (>600 kWh)"), t.retail) + inp("tKwt", "KWTBB %", t.kwt) + inp("tSst", "SST %", t.sst) + '</div><button class="btn alt" id="tReset">↺ ' + L("Kadar asal", "Default rates") + '</button></details>' +
    '<div class="mut tiny utFoot">' + L("Anggaran berdasarkan tarif domestik TNB 2025; insentif kecekapan tenaga dan pelarasan bahan api (AFA) tidak dikira. Ubah kadar jika bil anda berbeza.", "An estimate on TNB's 2025 domestic tariff; the energy efficiency incentive and the fuel adjustment (AFA) are not included. Edit the rates if your bill differs.") + '</div>';
  var save = function(){ put(d); vElec(el); };
  el.querySelectorAll("[data-eq],[data-eh]").forEach(function(x){ x.onchange = function(){ var i = +(x.getAttribute("data-eq") || x.getAttribute("data-eh")), v = num(x.value); if(v == null || v < 0) return; if(x.hasAttribute("data-eq")) o.items[i].q = Math.round(v); else o.items[i].h = Math.min(24, v); save(); }; });
  el.querySelectorAll("[data-ex]").forEach(function(b){ b.onclick = function(){ o.items.splice(+b.getAttribute("data-ex"), 1); save(); }; });
  el.querySelector("#eAdd").onchange = function(){ var k = this.value; if(!k) return; o.items.push({k: k, q: 1, h: 4}); save(); };
  var rv = function(){ var k = num(el.querySelector("#eReal").value); o.real = k == null ? "" : k; put(d); el.querySelector("#eRealOut").innerHTML = k ? '<div class="utRow"><span>' + L("Bil untuk ", "Bill for ") + k + ' kWh</span><b>RM ' + money(bill(k, t).total) + '</b></div><div class="utRow"><span>' + L("Beza dengan anggaran peralatan", "Difference from the appliances") + '</span><b>' + (k >= c.kwh ? "+" : "−") + r1(Math.abs(k - c.kwh), 0) + ' kWh</b></div>' : ''; };
  el.querySelector("#eReal").oninput = rv; rv();
  var tk = {tE1: "e1", tE2: "e2", tCap: "cap", tNet: "net", tRet: "retail", tKwt: "kwt", tSst: "sst"};
  Object.keys(tk).forEach(function(id){ el.querySelector("#" + id).onchange = function(){ var v = num(this.value); if(v == null) return; o.t = o.t || JSON.parse(JSON.stringify(TARIFF)); o.t[tk[id]] = v; save(); }; });
  el.querySelector("#tReset").onclick = function(){ o.t = null; save(); };
}

/* ---------------- 🌓 Light, colour & angle ---------------- */
var COLS = [["Putih","White","#ffffff"],["Hitam","Black","#000000"],["Kelabu","Grey","#808080"],["Kelabu cerah","Light grey","#d3d3d3"],["Merah","Red","#e53935"],["Merah hati","Maroon","#800000"],["Merah jambu","Pink","#f48fb1"],["Oren","Orange","#fb8c00"],["Kuning","Yellow","#fdd835"],["Krim","Cream","#fffdd0"],["Beige","Beige","#f5f5dc"],["Coklat","Brown","#795548"],["Coklat muda","Tan","#d2b48c"],["Hijau","Green","#43a047"],["Hijau pucuk pisang","Lime","#cddc39"],["Hijau tua","Dark green","#1b5e20"],["Zaitun","Olive","#808000"],["Hijau laut","Teal","#00897b"],["Biru langit","Sky blue","#87ceeb"],["Biru","Blue","#1e88e5"],["Biru tua","Navy","#1a237e"],["Ungu","Purple","#8e24aa"],["Ungu muda","Lavender","#b39ddb"],["Emas","Gold","#d4af37"],["Perak","Silver","#c0c0c0"],["Pic","Peach","#ffcba4"],["Salmon","Salmon","#fa8072"],["Turquoise","Turquoise","#40e0d0"],["Magenta","Magenta","#d81b60"],["Kelabu batu","Slate","#607d8b"]];
function hex(r, g, b){ return "#" + [r, g, b].map(function(v){ return ("0" + Math.round(v).toString(16)).slice(-2); }).join(""); }
function nearest(r, g, b){ var best = null, bd = 1e9; COLS.forEach(function(c){ var x = parseInt(c[2].slice(1), 16), dr = (x >> 16) - r, dg = ((x >> 8) & 255) - g, db2 = (x & 255) - b, dd = 2 * dr * dr + 4 * dg * dg + 3 * db2 * db2; if(dd < bd){ bd = dd; best = c; } }); return best; }
var LUX = [[0,"🌑","Gelap","Dark"],[50,"🌙","Malap: cukup untuk tidur","Dim: fine for sleep"],[150,"🛋","Ruang tamu / koridor","Living room / corridor"],[300,"📖","Cukup untuk membaca","Enough to read"],[500,"✍️","Baik untuk belajar & kerja meja","Good for study & desk work"],[1000,"🔬","Sangat terang (kerja halus)","Very bright (fine work)"],[10000,"☀️","Siang hari di luar","Daylight outside"]];
function luxLabel(v){ var r = LUX[0]; LUX.forEach(function(x){ if(v >= x[0]) r = x; }); return r; }
function vLux(el){ var d = db(), o = d.lux = d.lux || {tab: "lux"};
  var h = chips([["lux", "💡 " + L("Cahaya (lux)", "Light (lux)")], ["col", "🎨 " + L("Warna", "Colour")], ["ang", "📐 " + L("Sudut", "Angle")]], o.tab, "data-lt");
  if(o.tab === "lux") h += '<div class="card luxBig"><b id="lxV">–</b><small>lux</small><div id="lxL" class="small"></div></div><div class="card utList">' + LUX.slice(1).map(function(x){ return '<div class="utRow"><span>' + x[1] + ' ' + E(L(x[2], x[3])) + '</span><b>' + x[0] + '+</b></div>'; }).join("") + '</div><div class="mut tiny utFoot">' + L("Guna sensor cahaya di hadapan telefon (berdekatan kamera depan). Anggaran sahaja.", "Uses the light sensor on the front of the phone (near the front camera). An estimate.") + '</div>';
  else if(o.tab === "col") h += '<div class="msCam"><video id="lcV" autoplay muted playsinline></video><div class="msX"></div></div><div class="card colCard"><i id="lcSw"></i><div><b id="lcN">–</b><div id="lcH" class="small"></div></div><button class="chip" id="lcF">⏸</button><button class="chip" id="lcC">📋</button></div>';
  else h += '<div class="card angBig"><b id="anV">–</b><small id="anM"></small></div><div class="btns"><button class="btn gold" id="anHold">📌 ' + L("Tahan", "Hold") + '</button><button class="btn alt" id="anZero">0 ' + L("Set kosong", "Zero") + '</button></div><div class="utRes" id="anOut"></div><div class="mut tiny utFoot">' + L("Letak telefon rata di atas permukaan untuk kecerunan, atau tegakkan sisi telefon pada bingkai untuk sudut sisi. Tahan dua kali untuk sudut antara dua permukaan.", "Lay the phone flat on a surface for its slope, or stand its edge against a frame for the edge angle. Hold twice for the angle between two surfaces.") + '</div>';
  el.innerHTML = h;
  el.querySelectorAll("[data-lt]").forEach(function(b){ b.onclick = function(){ A.stop(); o.tab = b.getAttribute("data-lt"); put(d); vLux(el); }; });
  if(o.tab === "lux"){ var n = N(), on = function(r){ var v = el.querySelector("#lxV"); if(!v) return; if(r.none){ v.textContent = "–"; el.querySelector("#lxL").textContent = L("Telefon ini tiada sensor cahaya", "This phone has no light sensor"); return; } var x = luxLabel(r.v); v.textContent = Math.round(r.v); el.querySelector("#lxL").textContent = x[1] + " " + L(x[2], x[3]); };
    if(window.Native && n.luxWatch){ H().on("lux", on); n.luxWatch(true); A.keep(function(){ H().off("lux", on); n.luxWatch(false); }); }
    else if("AmbientLightSensor" in window){ try{ var s = new window.AmbientLightSensor(); s.onreading = function(){ on({v: s.illuminance}); }; s.start(); A.keep(function(){ s.stop(); }); }catch(e){ on({none: true}); } } else on({none: true}); }
  else if(o.tab === "col"){ var v = el.querySelector("#lcV"), cv = document.createElement("canvas"), cx = cv.getContext("2d", {willReadFrequently: true}), frozen = false, last = "";
    camera(v, function(s){ if(!s){ el.querySelector("#lcN").textContent = L("Kamera tidak tersedia", "No camera"); return; } var tick = setInterval(function(){ if(frozen || !v.videoWidth) return; cv.width = 9; cv.height = 9; cx.drawImage(v, v.videoWidth / 2 - 4, v.videoHeight / 2 - 4, 9, 9, 0, 0, 9, 9); var p = cx.getImageData(0, 0, 9, 9).data, r = 0, g = 0, b = 0; for(var i = 0; i < p.length; i += 4){ r += p[i]; g += p[i + 1]; b += p[i + 2]; } var k = p.length / 4; r /= k; g /= k; b /= k;
      var hx = hex(r, g, b), nm = nearest(r, g, b); last = hx; el.querySelector("#lcSw").style.background = hx; el.querySelector("#lcN").textContent = L(nm[0], nm[1]); el.querySelector("#lcH").textContent = hx.toUpperCase() + " · RGB " + Math.round(r) + ", " + Math.round(g) + ", " + Math.round(b); }, 250); A.keep(function(){ clearInterval(tick); }); });
    el.querySelector("#lcF").onclick = function(){ frozen = !frozen; this.textContent = frozen ? "▶" : "⏸"; }; el.querySelector("#lcC").onclick = function(){ if(last) copy(last.toUpperCase()); }; }
  else { var zero = 0, held = [], val = 0, mode = "";
    motion(function(g){ var flat = Math.abs(g.z) > Math.max(Math.abs(g.x), Math.abs(g.y)); if(flat){ val = deg(Math.acos(Math.min(1, Math.abs(g.z) / Math.sqrt(g.x * g.x + g.y * g.y + g.z * g.z)))); mode = L("kecerunan permukaan", "surface slope"); } else { val = deg(Math.atan2(g.x, g.y)); mode = L("sudut sisi", "edge angle"); }
      var v2 = val - zero; el.querySelector("#anV").textContent = r1(v2, 1) + "°"; el.querySelector("#anM").textContent = mode; });
    el.querySelector("#anZero").onclick = function(){ zero = val; A.vib(15); };
    el.querySelector("#anHold").onclick = function(){ held.push(val - zero); if(held.length > 2) held = held.slice(-2); A.vib(15); el.querySelector("#anOut").innerHTML = held.map(function(x, k){ return '<div class="utRow"><span>' + (k + 1) + '</span><b>' + r1(x, 1) + '°</b></div>'; }).join("") + (held.length === 2 ? '<div class="utRow"><span>' + L("Beza (sudut antara)", "Difference (angle between)") + '</span><b>' + r1(Math.abs(held[0] - held[1]), 1) + '°</b></div>' : ''); }; }
}

window.UtilityMore = function(api){ A = api; L = api.L; E = api.E; num = api.num; fmt = api.fmt; money = api.money;
  return {first: ["sci","🔢","Kalkulator","Calculator","Asas ↔ saintifik, sejarah, memori","Basic ↔ scientific, history, memory"],
    tools: [["meas","🔭","Ukur jarak & tinggi","Measure distance & height","Kamera + kecondongan telefon","Camera + phone tilt"],
      ["room","🖌","Perancang bilik","Room planner","Cat, jubin, lantai, kertas dinding","Paint, tiles, floor, wallpaper"],
      ["land","🛰","Tanah & GPS","Land & GPS","Koordinat, jarak, luas tanah","Coordinates, distance, land area"],
      ["loan","🏦","Pinjaman & sewa beli","Loan & hire purchase","Ansuran, rebat Ibra’, banding","Instalments, Ibra’ rebate, compare"],
      ["qr","🔳","Kod QR","QR codes","Imbas & buat (Wi-Fi, kenalan)","Scan & make (Wi-Fi, contact)"],
      ["ocr","📑","Ambil teks","Text grabber","Gambar → teks (AI)","Photo → text (AI)"],
      ["elec","⚡","Elektrik","Electricity","Bil TNB & kos peralatan","TNB bill & appliance cost"],
      ["lux","🌓","Cahaya, warna & sudut","Light, colour & angle","Lux, pemilih warna, protraktor","Lux, colour picker, protractor"],
      ["kawal","⌨️","Kekunci & Pad","Keyboard & Pad","Telefon jadi tetikus & papan kekunci PC / TV","Phone as a PC / TV mouse & keyboard"],   // 0.8.83 (owner: "Put the new mouse here")
      // 0.8.85 (owner plan docs/plans/utility-five.md; "remove obd" = no Car Scanner)
      ["alarm","⏰","Jam Loceng Super","Super Alarm","Subuh, tugasan bangun, taklimat pagi","Subuh, wake tasks, morning brief"],
      ["irr","📡","Alat Kawalan Jauh","Universal Remote","Aircond, TV, Astro (IR)","Aircond, TV, Astro (IR)"],
      ["wifi","📶","Peta Wi-Fi","Wi-Fi Map","Cari kawasan lemah di rumah","Find weak spots at home"],
      ["cam","📹","Kamera Rumah","Home Camera","Telefon lama jadi kamera & monitor bayi","Old phone as camera & baby monitor"]],
    fn: {sci: vSci, meas: vMeas, room: vRoom, land: vLand, loan: vLoan, qr: vQr, ocr: vOcr, elec: vElec, lux: vLux, kawal: function(el){ var h = A.H(); if(h && h.kawal) h.kawal(el); },
      alarm: function(el){ var h = A.H(); if(h && h.kit) h.kit("alarm", el); }, irr: function(el){ var h = A.H(); if(h && h.kit) h.kit("irr", el); },
      wifi: function(el){ var h = A.H(); if(h && h.kit) h.kit("wifi", el); }, cam: function(el){ var h = A.H(); if(h && h.kit) h.kit("cam", el); }},
    pure: {calcEval: calcEval, calcFmt: calcFmt, measDist: measDist, measHeight: measHeight, roomCalc: roomCalc, cans: cans, hav: hav, bearing: bearing, polyArea: polyArea, hpFlat: hpFlat, rule78: rule78, hpSettle: hpSettle, reducing: reducing, balanceAfter: balanceAfter, bill: bill, qrText: qrText, nearest: nearest, luxLabel: luxLabel}};
};
})();
