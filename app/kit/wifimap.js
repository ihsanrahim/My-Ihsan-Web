/* My Ihsan 0.8.85 · Peta Wi-Fi / Wi-Fi Map (plan docs/plans/utility-five.md §4), a tile in Suite › Kit › Utility (Android only).
   Draw the house as a rectangle (or take the Room planner size), walk around and tap where you stand: each tap records the signal (dBm),
   link speed, band and router (BSSID, for mesh). Heat map by inverse-distance weighting on a canvas, colour bands with plain labels,
   advice by simple rules (no AI), channel check from a Wi-Fi scan, before/after compare, share as PDF. No internet speed test here.
   Data: ihsan_wifimap = {maps:[{id, name, w, h, router:{x, y}, pts:[{x, y, rssi, mbps, f, bssid, t}], t}]} (metres).
   WifiMap.open(el, H) · WifiMap.pure (tests). ES5. */
(function(){ "use strict";
var H = null, root = null, KEY = "ihsan_wifimap", view = {p: "home"}, live = null, poll = 0, mode = "pt", scan = null, sp = {serve: "", run: null}, hooked = false;
function L(a, b){ return H.L(a, b); }
function E(s){ return H.esc(s == null ? "" : String(s)); }
function N(){ return H.N(); }
function db(){ var d = H.load(KEY, null); return d && d.maps ? d : {maps: []}; }
function put(d){ H.save(KEY, d); }
function uid(){ return "w" + Date.now().toString(36) + Math.floor(Math.random() * 1e3).toString(36); }

/* ---------- pure ---------- */
var BANDS = [[-55, "ex", "#2fbf71", "Sangat baik", "Excellent"], [-67, "good", "#9ccc3a", "Baik untuk video", "Good for video"], [-75, "fair", "#f2b233", "Sederhana: melayari web", "Fair: browsing"], [-200, "weak", "#e0533b", "Lemah", "Weak"]];
function band(rssi){ for(var i = 0; i < BANDS.length; i++) if(rssi >= BANDS[i][0]) return {k: BANDS[i][1], col: BANDS[i][2], ms: BANDS[i][3], en: BANDS[i][4]}; return null; }
// inverse-distance weighting (power 2); a point exactly on a sample takes that sample
function idw(pts, x, y){ var sw = 0, s = 0; for(var i = 0; i < pts.length; i++){ var dx = pts[i].x - x, dy = pts[i].y - y, d2 = dx * dx + dy * dy; if(d2 < 1e-6) return pts[i].rssi; var w = 1 / d2; sw += w; s += w * pts[i].rssi; } return sw ? s / sw : null; }
function rgb(rssi){ var t = Math.max(0, Math.min(1, (rssi + 85) / 35)), stops = [[224, 83, 59], [242, 178, 51], [156, 204, 58], [47, 191, 113]], f = t * 3, i = Math.min(2, Math.floor(f)), k = f - i, a = stops[i], b = stops[i + 1];
  return [Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k), Math.round(a[2] + (b[2] - a[2]) * k)]; }
function chOf(f){ f = +f || 0; if(f === 2484) return 14; if(f >= 2412 && f <= 2472) return (f - 2407) / 5; if(f >= 5160 && f <= 5885) return (f - 5000) / 5; if(f >= 5955) return (f - 5950) / 5; return 0; }
function bandName(f){ return f >= 5925 ? "6 GHz" : f >= 5000 ? "5 GHz" : f ? "2.4 GHz" : ""; }
// 2.4 GHz crowding: every neighbour within ±4 channels counts, stronger ones count more
function crowd(list, mine){ var c = {}; for(var ch = 1; ch <= 13; ch++){ var s = 0; list.forEach(function(r){ if(r.f > 3000 || (mine && r.b === mine)) return; var d = Math.abs(r.ch - ch); if(d <= 4) s += (1 - d / 5) * (r.rssi > -70 ? 1 : 0.5); }); c[ch] = Math.round(s * 10) / 10; } return c; }
function bestCh(list, myCh, mine){ var c = crowd(list, mine), best = [1, 6, 11].sort(function(a, b){ return c[a] - c[b]; })[0]; return {best: best, crowd: c, change: !!myCh && myCh <= 13 && c[myCh] > c[best] + 1.5}; }
function stats(m){ var p = m.pts || [], n = p.length, w = p.filter(function(x){ return x.rssi < -75; }).length, avg = n ? Math.round(p.reduce(function(s, x){ return s + x.rssi; }, 0) / n) : 0; return {n: n, weak: w, weakPct: n ? Math.round(w * 100 / n) : 0, avg: avg}; }
// advice: [{ms, en, x?, y?}] (x/y = a spot to draw on the plan)
function advice(m){ var p = m.pts || [], out = [];
  if(p.length < 5){ out.push({ms: "Tandakan sekurang-kurangnya 5 tempat di seluruh rumah untuk peta yang tepat.", en: "Mark at least 5 spots around the house for a useful map."}); if(!p.length) return out; }
  var weak = p.filter(function(x){ return x.rssi < -72; });
  if(!weak.length) out.push({ms: "Liputan baik di semua tempat yang diukur.", en: "Good coverage everywhere you measured."});
  else { var sw = 0, cx = 0, cy = 0; weak.forEach(function(x){ var w = -60 - x.rssi; sw += w; cx += x.x * w; cy += x.y * w; }); cx /= sw; cy /= sw;
    out.push({ms: weak.length + " tempat lemah, terutamanya di sekitar titik merah bertanda ✕.", en: weak.length + " weak spot(s), mostly around the red ✕.", x: cx, y: cy, k: "weak"});
    var r = m.router;
    if(r){ var dx = r.x - m.w / 2, dy = r.y - m.h / 2, off = Math.sqrt(dx * dx + dy * dy) / Math.sqrt(m.w * m.w + m.h * m.h);
      if(off > 0.25) out.push({ms: "Router di tepi rumah. Alihkan ke arah tengah dan letak lebih tinggi (atas almari, bukan di lantai).", en: "The router is at the edge of the house. Move it towards the middle and higher up (on a shelf, not the floor)."});
      out.push({ms: "Titik mesh atau extender di tengah antara router dan kawasan lemah akan bantu (bulatan putus-putus).", en: "A mesh point or extender halfway between the router and the weak area would help (dashed circle).", x: (r.x + cx) / 2, y: (r.y + cy) / 2, k: "mesh"}); }
    else out.push({ms: "Tandakan kedudukan router (butang 📍 Router) untuk nasihat kedudukan.", en: "Mark where the router is (📍 Router button) for placement advice."}); }
  if(p.some(function(x){ return x.f && x.f < 3000 && x.rssi > -60; })) out.push({ms: "Isyarat kuat tetapi 2.4 GHz di sesetengah tempat: tukar ke 5 GHz di situ untuk kelajuan lebih tinggi.", en: "Strong signal but on 2.4 GHz in some spots: switch to 5 GHz there for more speed."});
  var bs = {}; p.forEach(function(x){ if(x.bssid) bs[x.bssid] = 1; }); var nb = Object.keys(bs).length; if(nb > 1) out.push({ms: "Mesh: " + nb + " titik akses dikesan.", en: "Mesh: " + nb + " access points seen."});
  return out; }

/* ---------- live reading ---------- */
function read(){ var n = N(); if(!(n && n.wifiInfo)) return null; try { var o = JSON.parse(n.wifiInfo() || "{}"); return o.rssi != null ? o : (o.on === false ? {off: true} : {none: true}); } catch(e){ return null; } }
function startPoll(){ stopPoll(); poll = setInterval(function(){ if(!root || !document.body.contains(root)){ stopPoll(); return; } live = read(); paintLive(); }, 1000); live = read(); }
function stopPoll(){ if(poll) clearInterval(poll); poll = 0; }
function liveHtml(){ var o = live;
  if(!o) return '<div class="card kaWarn">' + L("Isyarat Wi-Fi hanya boleh dibaca dalam aplikasi Android.", "Wi-Fi signal can only be read in the Android app.") + '</div>';
  if(o.off) return '<div class="card kaWarn">📶 ' + L("Wi-Fi tutup. Hidupkan Wi-Fi dan sambung ke rangkaian rumah.", "Wi-Fi is off. Turn it on and join your home network.") + '</div>';
  if(o.none) return '<div class="card kaWarn">📶 ' + L("Tidak bersambung ke Wi-Fi.", "Not connected to Wi-Fi.") + '</div>';
  var b = band(o.rssi); return '<div class="card wmLive" style="--wb:' + b.col + '"><div class="wmDb"><b>' + o.rssi + '</b><small>dBm</small></div><div class="wmInfo"><b>' + L(b.ms, b.en) + '</b><span>' + (o.mbps ? o.mbps + " Mbps · " : "") + bandName(o.f) + (o.f ? " · " + L("saluran ", "channel ") + chOf(o.f) : "") + '</span>' + (o.ssid ? '<small>' + E(o.ssid) + '</small>' : '') + '</div></div>'; }
function paintLive(){ var l = root && root.querySelector("#wmLive"); if(l) l.innerHTML = liveHtml(); }

/* ---------- speed test between two phones on this Wi-Fi (0.8.86): no internet server ---------- */
function hook(){ if(hooked || !H.on) return; hooked = true;
  H.on("speed", function(o){ if(!root || !document.body.contains(root)) return;
    if(o.serve === false){ sp.serve = ""; if(view.p === "home") draw(); return; }
    if(o.phase === "up"){ sp.run = {phase: "up", ping: o.ping, down: o.down}; if(view.p === "home") draw(); return; }
    sp.run = null; if(o.err){ H.toast(L("Ujian gagal. Telefon lain buka \"Jadi pelayan\" di Wi-Fi yang sama?", "The test failed. Is the other phone on \"Be the server\" on the same Wi-Fi?")); }
    else { var d = db(); d.speed = d.speed || []; d.speed.unshift({t: Date.now(), ping: o.ping, down: o.down, up: o.up, rssi: live && live.rssi, f: live && live.f}); d.speed = d.speed.slice(0, 10); put(d); }
    if(view.p === "home") draw(); }); }
function speedLabel(m){ return m >= 200 ? L("Sangat laju: 4K & banyak peranti", "Very fast: 4K & many devices") : m >= 50 ? L("Laju: video HD", "Fast: HD video") : m >= 15 ? L("Sederhana: video SD, panggilan video", "Fair: SD video, video calls") : L("Perlahan", "Slow"); }
function speedHtml(){ var n = N(), d = db(); if(!(n && n.speedTest)) return '';
  var h = '<div class="card"><h4>⚡ ' + L("Laju Wi-Fi dalam rumah", "Wi-Fi speed inside the house") + '</h4><p class="small mut">' + L("Antara dua telefon di Wi-Fi yang sama: satu jadi pelayan, satu lagi uji. Tiada internet digunakan, jadi ia ukur Wi-Fi anda sahaja.", "Between two phones on the same Wi-Fi: one is the server, the other tests. No internet is used, so it measures your Wi-Fi only.") + '</p>';
  if(sp.serve) h += '<div class="wmSrv"><div class="hcQrBox">' + (H.qrSvg ? H.qrSvg("IHSANSPEED|" + sp.serve) : '') + '</div><p><b>' + E(sp.serve) + '</b></p><p class="small">' + L("Imbas dengan telefon lain (Peta Wi-Fi › Uji ke telefon lain).", "Scan with the other phone (Wi-Fi Map › Test to another phone).") + '</p><button class="btn alt" id="wmSrvX">■ ' + L("Berhenti", "Stop") + '</button></div>';
  else if(sp.run) h += '<div class="wmRun"><div class="wmSpin"></div><b>' + (sp.run.phase === "up" ? L("Menguji muat naik…", "Testing upload…") + ' ↓ ' + sp.run.down + ' Mbps' : L("Menguji muat turun…", "Testing download…")) + '</b></div>';
  else h += '<div class="kaRow"><button class="btn" id="wmSpGo">▶ ' + L("Uji ke telefon lain", "Test to another phone") + '</button><button class="btn alt" id="wmSrv">📡 ' + L("Jadi pelayan", "Be the server") + '</button></div>';
  (d.speed || []).slice(0, 5).forEach(function(r, i){ h += '<div class="wmSp' + (i ? "" : " new") + '"><div><b>↓ ' + r.down + '</b><small>Mbps</small></div><div><b>↑ ' + r.up + '</b><small>Mbps</small></div><div><b>' + r.ping + '</b><small>ms</small></div><span>' + E(speedLabel(Math.min(r.down, r.up))) + '<small>' + new Date(r.t).toLocaleString() + (r.rssi ? ' · ' + r.rssi + ' dBm' : '') + '</small></span></div>'; });
  return h + '</div>'; }
function wireSpeed(){ var q = function(s){ return root.querySelector(s); }, n = N();
  if(q("#wmSrv")) q("#wmSrv").onclick = function(){ var ip = n.speedServe(true); if(!ip){ H.toast(L("Tidak dapat mula (bersambung ke Wi-Fi?)", "Could not start (connected to Wi-Fi?)")); return; } sp.serve = ip; draw(); };
  if(q("#wmSrvX")) q("#wmSrvX").onclick = function(){ n.speedServe(false); sp.serve = ""; draw(); };
  if(q("#wmSpGo")) q("#wmSpGo").onclick = function(){ var go_ = function(ip){ if(!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip || "")){ H.toast(L("Alamat tidak sah", "Not a valid address")); return; } sp.run = {phase: "down"}; draw(); n.speedTest(ip); };
    if(H.qrScan) H.qrScan(function(t){ var m = /^IHSANSPEED\|([\d.]+)$/.exec(String(t || "")); go_(m ? m[1] : String(t || "").trim()); }); else go_(prompt(L("Alamat IP telefon pelayan", "The server phone's IP address"), "")); }; }

/* ---------- screens ---------- */
function draw(){ if(!root || !document.body.contains(root)) return;
  root.innerHTML = '<div class="wmW">' + (view.p === "map" ? vMap() : view.p === "new" ? vNew() : view.p === "ch" ? vCh() : vHome()) + '</div>'; wire(); if(view.p === "map") paint(); }
function vHome(){ var d = db(), h = '<div id="wmLive">' + liveHtml() + '</div>';
  h += '<div class="kaRow"><button class="btn" id="wmNew">＋ ' + L("Peta baharu", "New map") + '</button><button class="btn alt" id="wmCh">📊 ' + L("Semak saluran", "Channel check") + '</button></div>';
  if(!d.maps.length) h += '<p class="small mut">' + L("Buat peta rumah, kemudian berjalan dan tekan di mana anda berdiri setiap beberapa langkah. Peta haba menunjukkan kawasan lemah.", "Make a map of the house, then walk around and tap where you stand every few steps. The heat map shows the weak areas.") + '</p>';
  d.maps.slice().reverse().forEach(function(m){ var s = stats(m); h += '<button class="card wmItem" data-map="' + E(m.id) + '"><b>' + E(m.name) + '</b><span>' + m.w + ' × ' + m.h + ' m · ' + s.n + ' ' + L("titik", "points") + (s.n ? ' · ' + L("purata ", "avg ") + s.avg + ' dBm · ' + s.weakPct + '% ' + L("lemah", "weak") : '') + '</span></button>'; });
  return h + speedHtml() + '<p class="small mut">' + L("Data kekal dalam telefon ini. Ujian laju internet tidak disertakan.", "Data stays on this phone. No internet speed test is included.") + '</p>'; }
function vNew(){ var r = H.plans ? H.plans() : null;
  return '<button class="irBack" id="wmBk">‹ ' + L("Kembali", "Back") + '</button><h3>' + L("Peta baharu", "New map") + '</h3><div class="card"><label class="small">' + L("Nama", "Name") + '<input id="wmN" maxlength="40" value="' + E(L("Rumah", "Home")) + '"></label>' +
    '<div class="utG2"><label class="small">' + L("Lebar (m)", "Width (m)") + '<input id="wmWd" type="number" min="2" max="100" value="12"></label><label class="small">' + L("Panjang (m)", "Length (m)") + '<input id="wmHt" type="number" min="2" max="100" value="9"></label></div>' +
    (r && r.L ? '<button class="btn alt" id="wmRoom">📐 ' + L("Guna saiz Perancang bilik (" + r.L + " × " + r.W + " m)", "Use the Room planner size (" + r.L + " × " + r.W + " m)") + '</button>' : '') +
    '<button class="btn" id="wmMake">' + L("Buat peta", "Make the map") + '</button></div>'; }
function cur(){ var d = db(); return {d: d, m: d.maps.filter(function(x){ return x.id === view.id; })[0]}; }
function vMap(){ var c = cur(), m = c.m; if(!m){ view = {p: "home"}; return vHome(); } var s = stats(m), d = c.d;
  var h = '<button class="irBack" id="wmBk">‹ ' + L("Peta", "Maps") + '</button><div class="irTop"><h3>' + E(m.name) + '</h3><button class="irMini" id="wmDel">🗑</button></div><div id="wmLive">' + liveHtml() + '</div>' +
    '<div class="seg kaSeg wmMode"><button class="' + (mode === "pt" ? "on" : "") + '" data-mode="pt">📍 ' + L("Saya di sini", "I'm here") + '</button><button class="' + (mode === "router" ? "on" : "") + '" data-mode="router">📡 Router</button></div>' +
    '<div class="wmPlan"><canvas id="wmCv"></canvas></div><p class="small mut">' + (mode === "pt" ? L("Berdiri di satu tempat, tekan kedudukan anda pada pelan. Ulang setiap beberapa langkah.", "Stand still, tap your position on the plan. Repeat every few steps.") : L("Tekan di mana router berada.", "Tap where the router is.")) + '</p>' +
    '<div class="kaRow"><button class="btn alt" id="wmUndo"' + (s.n ? '' : ' disabled') + '>↶ ' + L("Buang titik terakhir", "Remove last point") + '</button><button class="btn alt" id="wmPdf">⤴ PDF</button></div>' +
    '<div class="wmLeg">' + BANDS.map(function(b){ return '<span><i style="background:' + b[2] + '"></i>' + L(b[3], b[4]) + '</span>'; }).join("") + '</div>' +
    '<div class="card"><h4>💡 ' + L("Nasihat", "Advice") + '</h4><ul class="wmAdv">' + advice(m).map(function(a){ return '<li>' + E(L(a.ms, a.en)) + '</li>'; }).join("") + '</ul></div>';
  var others = d.maps.filter(function(x){ return x !== m && (x.pts || []).length; });
  if(others.length && s.n){ var cmp = view.cmp ? others.filter(function(x){ return x.id === view.cmp; })[0] : null;
    h += '<div class="card"><h4>⇄ ' + L("Banding sebelum / selepas", "Compare before / after") + '</h4><select id="wmCmp"><option value="">—</option>' + others.map(function(x){ return '<option value="' + E(x.id) + '"' + (cmp === x ? " selected" : "") + '>' + E(x.name) + '</option>'; }).join("") + '</select>';
    if(cmp){ var a = stats(cmp), dv = s.avg - a.avg; h += '<div class="wmCmp"><div><small>' + E(cmp.name) + '</small><b>' + a.avg + ' dBm</b><span>' + a.weakPct + '% ' + L("lemah", "weak") + '</span></div><div><small>' + E(m.name) + '</small><b>' + s.avg + ' dBm</b><span>' + s.weakPct + '% ' + L("lemah", "weak") + '</span></div></div><p class="small">' +
      (dv > 0 ? L("Lebih baik sebanyak " + dv + " dB secara purata.", "Better by " + dv + " dB on average.") : dv < 0 ? L("Lebih lemah sebanyak " + (-dv) + " dB secara purata.", "Weaker by " + (-dv) + " dB on average.") : L("Sama secara purata.", "The same on average.")) + '</p>'; }
    h += '</div>'; }
  return h; }
function vCh(){ var h = '<button class="irBack" id="wmBk">‹ ' + L("Kembali", "Back") + '</button><h3>📊 ' + L("Semak saluran", "Channel check") + '</h3>';
  if(!scan) return h + '<div class="card mut">' + L("Mengimbas…", "Scanning…") + '</div>';
  if(scan.err) return h + '<div class="card kaWarn">' + L("Perlukan kebenaran \"Peranti berdekatan\" untuk melihat rangkaian jiran.", "Needs the \"Nearby devices\" permission to see neighbouring networks.") + '<button class="kaFix" id="wmPerm">' + L("Benarkan", "Allow") + ' ›</button></div>';
  var me = live && live.rssi != null ? live : null, my = me ? chOf(me.f) : 0, r = bestCh(scan, my, me && me.bssid), mx = 1; for(var k in r.crowd) mx = Math.max(mx, r.crowd[k]);
  h += '<div class="card"><p class="small">' + scan.length + ' ' + L("rangkaian dikesan", "networks seen") + (me ? ' · ' + L("anda di saluran ", "you are on channel ") + my + ' (' + bandName(me.f) + ')' : '') + '</p><div class="wmBars">';
  for(var ch = 1; ch <= 13; ch++) h += '<div class="wmBar' + (ch === my ? " me" : "") + (ch === r.best ? " best" : "") + '"><i style="height:' + Math.round(4 + r.crowd[ch] / mx * 90) + '%"></i><small>' + ch + '</small></div>';
  h += '</div><p>' + (my && my > 13 ? L("Anda di 5/6 GHz: kurang sesak. Bagus.", "You are on 5/6 GHz: less crowded. Good.") : r.change ? L("Saluran 2.4 GHz " + my + " anda sesak. Cuba saluran " + r.best + " dalam tetapan router.", "Your 2.4 GHz channel " + my + " is crowded. Try channel " + r.best + " in the router's settings.") : L("Saluran paling lapang untuk 2.4 GHz: " + r.best + ".", "Least crowded 2.4 GHz channel: " + r.best + ".")) + '</p>' +
    '<p class="small mut">' + L("Android hadkan 4 imbasan setiap 2 minit, jadi carta dikemas kini perlahan.", "Android allows 4 scans per 2 minutes, so the chart refreshes slowly.") + '</p><button class="btn alt" id="wmRescan">↻ ' + L("Imbas semula", "Scan again") + '</button></div>';
  var five = scan.filter(function(x){ return x.f > 4900; }).length; if(five) h += '<p class="small mut">' + five + ' ' + L("rangkaian di 5/6 GHz.", "networks on 5/6 GHz.") + '</p>';
  return h; }

/* ---------- the plan canvas ---------- */
var geo = null;
function paint(){ var cv = root.querySelector("#wmCv"); if(!cv) return; var m = cur().m; if(!m) return;
  var box = cv.parentNode.getBoundingClientRect(), W = Math.max(200, box.width || 320), sc = W / m.w, Ht = Math.round(m.h * sc), dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(W * dpr); cv.height = Math.round(Ht * dpr); cv.style.width = W + "px"; cv.style.height = Ht + "px"; geo = {sc: sc};
  var g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "rgba(127,127,127,.08)"; g.fillRect(0, 0, W, Ht);
  var p = m.pts || [];
  if(p.length){ var cell = 8, img = g.createImageData(Math.ceil(W / cell), Math.ceil(Ht / cell));
    for(var y = 0; y < img.height; y++) for(var x = 0; x < img.width; x++){ var v = idw(p, (x + .5) * cell / sc, (y + .5) * cell / sc), c = rgb(v), i = (y * img.width + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 150; }
    var tmp = document.createElement("canvas"); tmp.width = img.width; tmp.height = img.height; tmp.getContext("2d").putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(tmp, 0, 0, W, Ht); }
  g.strokeStyle = "rgba(127,127,127,.25)"; g.lineWidth = 1; for(var gx = 1; gx < m.w; gx++){ g.beginPath(); g.moveTo(gx * sc, 0); g.lineTo(gx * sc, Ht); g.stroke(); } for(var gy = 1; gy < m.h; gy++){ g.beginPath(); g.moveTo(0, gy * sc); g.lineTo(W, gy * sc); g.stroke(); }
  g.strokeStyle = "rgba(127,127,127,.8)"; g.lineWidth = 2; g.strokeRect(1, 1, W - 2, Ht - 2);
  p.forEach(function(q){ g.beginPath(); g.arc(q.x * sc, q.y * sc, 5, 0, 7); g.fillStyle = band(q.rssi).col; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.stroke(); });
  advice(m).forEach(function(a){ if(a.x == null) return; var X = a.x * sc, Y = a.y * sc; g.lineWidth = 2.5;
    if(a.k === "weak"){ g.strokeStyle = "#e0533b"; g.beginPath(); g.moveTo(X - 7, Y - 7); g.lineTo(X + 7, Y + 7); g.moveTo(X + 7, Y - 7); g.lineTo(X - 7, Y + 7); g.stroke(); }
    else { g.strokeStyle = "#4aa8ff"; if(g.setLineDash) g.setLineDash([5, 4]); g.beginPath(); g.arc(X, Y, 14, 0, 7); g.stroke(); if(g.setLineDash) g.setLineDash([]); } });
  if(m.router){ g.font = "22px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("📡", m.router.x * sc, m.router.y * sc); }
  g.fillStyle = "rgba(127,127,127,.9)"; g.font = "11px sans-serif"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(m.w + " m", 6, Ht - 6); }
function tap(ev){ var m0 = cur(), m = m0.m, cv = ev.currentTarget; if(!m || !geo) return; var r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / geo.sc, y = (ev.clientY - r.top) / geo.sc;
  x = Math.max(0, Math.min(m.w, Math.round(x * 10) / 10)); y = Math.max(0, Math.min(m.h, Math.round(y * 10) / 10));
  if(mode === "router"){ m.router = {x: x, y: y}; put(m0.d); mode = "pt"; draw(); return; }
  // average three readings over a second and a half, so a single dip does not mark a spot weak
  var got = [], take = function(){ var o = read(); if(o && o.rssi != null) got.push(o);
    if(got.length < 3 && take.n++ < 5){ setTimeout(take, 500); return; }
    if(!got.length){ H.toast(L("Tiada bacaan Wi-Fi", "No Wi-Fi reading")); return; }
    var last = got[got.length - 1], pt = {x: x, y: y, rssi: Math.round(got.reduce(function(s, o){ return s + o.rssi; }, 0) / got.length), mbps: last.mbps || 0, f: last.f || 0, t: Date.now()}; if(last.bssid) pt.bssid = last.bssid;
    var d = db(), mm = d.maps.filter(function(z){ return z.id === m.id; })[0]; if(!mm) return; mm.pts = mm.pts || []; mm.pts.push(pt); put(d); try { var n = N(); if(n && n.vibrate) n.vibrate(15); } catch(e){} draw(); };
  take.n = 0; H.toast(L("Membaca isyarat…", "Reading the signal…")); take(); }
function wire(){ var q = function(s){ return root.querySelector(s); }; wireSpeed();
  if(q("#wmBk")) q("#wmBk").onclick = function(){ view = {p: "home"}; draw(); };
  if(q("#wmNew")) q("#wmNew").onclick = function(){ view = {p: "new"}; draw(); };
  if(q("#wmCh")) q("#wmCh").onclick = function(){ view = {p: "ch"}; doScan(); };
  root.querySelectorAll("[data-map]").forEach(function(b){ b.onclick = function(){ view = {p: "map", id: b.getAttribute("data-map")}; mode = "pt"; draw(); }; });
  if(q("#wmRoom")) q("#wmRoom").onclick = function(){ var r = H.plans(); q("#wmWd").value = r.L; q("#wmHt").value = r.W; };
  if(q("#wmMake")) q("#wmMake").onclick = function(){ var w = Math.max(2, Math.min(100, +q("#wmWd").value || 10)), h = Math.max(2, Math.min(100, +q("#wmHt").value || 8)), d = db(), m = {id: uid(), name: (q("#wmN").value || L("Rumah", "Home")).trim().slice(0, 40), w: w, h: h, pts: [], t: Date.now()};
    d.maps.push(m); put(d); view = {p: "map", id: m.id}; mode = "router"; draw(); };
  root.querySelectorAll("[data-mode]").forEach(function(b){ b.onclick = function(){ mode = b.getAttribute("data-mode"); draw(); }; });
  if(q("#wmCv")) q("#wmCv").onclick = tap;
  if(q("#wmUndo")) q("#wmUndo").onclick = function(){ var c = cur(); if(c.m && c.m.pts.length){ c.m.pts.pop(); put(c.d); draw(); } };
  if(q("#wmDel")) q("#wmDel").onclick = function(){ if(!confirm(L("Buang peta ini?", "Remove this map?"))) return; var d = db(); d.maps = d.maps.filter(function(x){ return x.id !== view.id; }); put(d); view = {p: "home"}; draw(); };
  if(q("#wmCmp")) q("#wmCmp").onchange = function(){ view.cmp = this.value; draw(); };
  if(q("#wmPdf")) q("#wmPdf").onclick = function(){ var cv = q("#wmCv"), m = cur().m; if(!cv || !m || !H.canvasPdf) return; var out = document.createElement("canvas"), pad = 40, w = cv.width, h0 = cv.height; out.width = w + pad * 2; out.height = h0 + pad * 3;
    var g = out.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, out.width, out.height); g.fillStyle = "#222"; g.font = "bold " + Math.round(pad * .6) + "px sans-serif"; g.fillText(m.name + " · Wi-Fi", pad, pad * .9); g.drawImage(cv, pad, pad * 1.4);
    var s = stats(m); g.font = Math.round(pad * .4) + "px sans-serif"; g.fillText(s.n + " " + L("titik", "points") + " · " + L("purata ", "avg ") + s.avg + " dBm · " + s.weakPct + "% " + L("lemah", "weak"), pad, h0 + pad * 2.3);
    var mmW = 190, mmH = Math.round(mmW * out.height / out.width); H.sharePdf("wifi-map.pdf", H.canvasPdf(out, mmW, mmH), m.name); };
  if(q("#wmRescan")) q("#wmRescan").onclick = function(){ scan = null; draw(); doScan(); };
  if(q("#wmPerm")) q("#wmPerm").onclick = function(){ H.perm("wifi", function(ok){ if(ok){ scan = null; draw(); doScan(); } }); }; }
function doScan(){ var n = N(); scan = null; draw(); if(!(n && n.wifiScan)){ scan = []; draw(); return; }
  var go_ = function(){ var r; try { r = JSON.parse(n.wifiScan() || "[]"); } catch(e){ r = []; } scan = Array.isArray(r) ? r : {err: 1};
    if(Array.isArray(r) && !r.length && !doScan.again){ doScan.again = 1; setTimeout(function(){ if(view.p === "ch") go_(); }, 3000); return; } doScan.again = 0; draw(); };
  if(n.hasPerm && !n.hasPerm("wifi")) H.perm("wifi", function(ok){ if(!ok){ scan = {err: 1}; draw(); return; } go_(); }); else go_(); }
window.WifiMap = {open: function(el, h){ H = h; root = el; view = {p: "home"}; hook(); startPoll(); draw(); },
  pure: {speedLabel: function(m){ return speedLabel(m); }, band: band, idw: idw, rgb: rgb, chOf: chOf, crowd: crowd, bestCh: bestCh, advice: advice, stats: stats}};
})();
