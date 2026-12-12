/* My Ihsan 0.8.22 (owner): chess lessons as a game. Explore › 3D chess › 🎓 Learn chess.
   - Path: 7 chapters of short lessons (chess_course_data.js) on a winding path; each lesson unlocks the next. ⭐ 1–3 per lesson,
     💎 XP, 🔥 daily streak, ❤️ 5 hearts (a mistake costs one; one comes back every 20 minutes, and redoing a finished lesson gives
     one back), a daily goal ring.
   - A lesson is a run of steps: friendly cards, "tap the squares", "make the move", quick questions and opening lines. A wrong
     answer shows the right one and comes back at the end of the lesson. Every answer is checked with chess_engine.js.
   - The 2D board keeps a fixed square size (worked out once from the screen, whole pixels per square), so it never shrinks or
     stretches. 🧊 3D shows the same position as a 3D board you can turn, and ℹ️ (learn mode) puts the name, value and moves of a
     piece over the board when you tap it, in 2D or 3D.
   Progress: ihsan_chess.course {xp, done:{lessonId:stars}, streak:{d,n}, hearts:{n,t}, day:{d,xp}, v3d, info}. ChessCourse.open(el, H, {back}) */
window.ChessCourse = (function(){
"use strict";
var H = null, en = false, root = null, E = null, onBack = null, LS = null, BW = 0, three = null;
function L(a, b){ return en ? b : a; }
function tx(o){ return o ? (en ? o.en : o.ms) : ""; }
function esc(s){ return H.esc(s == null ? "" : String(s)); }
function ymd(d){ d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function C(){ return window.CHESS_COURSE || {ch: []}; }
function all(){ var out = []; C().ch.forEach(function(c, ci){ c.ls.forEach(function(l, li){ out.push({c: c, ci: ci, l: l, li: li}); }); }); return out; }
function cfg(){ return H.load("ihsan_chess", {}) || {}; }
function prog(){ var c = cfg(), p = c.course || {}; p.xp = p.xp || 0; p.done = p.done || {}; p.streak = p.streak || {d: "", n: 0}; p.hearts = p.hearts || {n: 5, t: 0}; p.day = p.day || {d: "", xp: 0}; p.goal = p.goal || 20; return p; }
function saveP(p){ var c = cfg(); c.course = p; H.save("ihsan_chess", c); }
var HMAX = 5, HREF = 20 * 60000;
function hearts(p){ var h = p.hearts; if(h.n < HMAX && h.t){ var k = Math.floor((Date.now() - h.t) / HREF); if(k > 0){ h.n = Math.min(HMAX, h.n + k); h.t = h.n < HMAX ? h.t + k * HREF : 0; } } return h.n; }

// ---------- squares and positions ----------
function sqi(n){ return (8 - (+n.charAt(1))) * 8 + "abcdefgh".indexOf(n.charAt(0)); }
function sqn(i){ return "abcdefgh"[i & 7] + (8 - (i >> 3)); }
function load(g, fen){ var p = String(fen || "").split(/\s+/), rows = (p[0] || "").split("/"), b = []; g.reset();
  if(!fen) return g;
  rows.forEach(function(r){ r.split("").forEach(function(ch){ if(/\d/.test(ch)){ for(var k = 0; k < +ch; k++) b.push(null); } else b.push(ch); }); });
  while(b.length < 64) b.push(null); g.b = b.slice(0, 64); g.turn = p[1] === "b" ? "b" : "w"; var cs = p[2] || "-";
  g.cast = {K: cs.indexOf("K") >= 0, Q: cs.indexOf("Q") >= 0, k: cs.indexOf("k") >= 0, q: cs.indexOf("q") >= 0}; g.ep = p[3] && p[3] !== "-" ? sqi(p[3]) : -1;
  g.half = 0; g.full = 1; g.hist = []; g.san = []; g.keys = {}; g.keys[g.key()] = 1; return g; }
function game(fen){ return load(new E.Game(), fen); }
function strip(s){ return String(s || "").replace(/[+#!?]/g, "").replace(/=Q$/, ""); }
function movesFrom(g, s){ return g.legal().filter(function(m){ return m.from === s; }); }
// does move m (legal in g) meet the step's goal?
function meets(g, m, st){ var goal = st.goal; if(st.from && m.from !== sqi(st.from)) return false; var legal = g.legal(), san = strip(g.sanOf(m, legal));
  var g2 = game(null); g2.b = g.b.slice(); g2.turn = g.turn; g2.cast = Object.assign({}, g.cast); g2.ep = g.ep; g2.keys = {}; g2.hist = []; g2.san = []; var mv = g2.play({from: m.from, to: m.to, promo: m.promo ? "q" : undefined});
  if(!mv) return false; var s2 = g2.status();
  if(goal === "mate") return !!s2.mate; if(goal === "check") return g2.inCheck(); if(goal === "legal") return true; if(goal === "ep") return m.flag === "ep"; if(goal === "promo") return !!m.promo;
  if(goal && goal.to) return m.to === sqi(goal.to); if(goal && goal.san) return goal.san.map(strip).indexOf(san) >= 0; return false; }
function answers(st){ var g = game(st.fen); return g.legal().filter(function(m){ return meets(g, m, st); }); }
function tapAns(st){ if(st.ans) return st.ans.map(sqi).sort(); var g = game(st.fen); return movesFrom(g, sqi(st.pc)).map(function(m){ return m.to; }).filter(function(v, i, a){ return a.indexOf(v) === i; }).sort(); }
var GLY = {K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟"};
var INFO = {k: [T("Raja", "King"), "∞", T("Satu petak ke mana-mana arah. Mesti dijaga!", "One square any way. Keep it safe!")], q: [T("Menteri", "Queen"), "9", T("Lurus dan serong, sejauh mana pun.", "Straight and diagonal, any distance.")],
  r: [T("Tir", "Rook"), "5", T("Lurus: atas, bawah, kiri, kanan.", "Straight: up, down, left, right.")], b: [T("Gajah", "Bishop"), "3", T("Serong, kekal pada satu warna.", "Diagonal, stays on one colour.")],
  n: [T("Kuda", "Knight"), "3", T("Bentuk L, boleh melompat.", "An L shape, and it jumps.")], p: [T("Bidak", "Pawn"), "1", T("Maju ke hadapan, tawan serong. Promosi di baris akhir.", "Forward; captures diagonally. Promotes on the last rank.")]};
function T(ms, en2){ return {ms: ms, en: en2}; }

// ---------- 2D board (fixed size) ----------
function boardW(){ if(BW) return BW; var w = Math.min((root && root.clientWidth ? root.clientWidth : window.innerWidth) - 28, 400, Math.max(240, window.innerHeight * 0.48)); BW = Math.max(224, Math.floor(w / 8) * 8); return BW; }
// o: {g, flip, hl:[i], ar:[[f,t]], sel:i, dots:[i], good:[i], bad:[i], last:{from,to}, onSq(i)}
function board(box, o){ var w = boardW(), s = w / 8, h = '', i;
  for(var r = 0; r < 8; r++) for(var f = 0; f < 8; f++){ var rr = o.flip ? 7 - r : r, ff = o.flip ? 7 - f : f; i = rr * 8 + ff; var p = o.g ? o.g.b[i] : null, cl = (rr + ff) % 2 ? "d" : "l";
    var k = [cl]; if(o.hl && o.hl.indexOf(i) >= 0) k.push("hl"); if(o.sel === i) k.push("sel"); if(o.good && o.good.indexOf(i) >= 0) k.push("ok"); if(o.bad && o.bad.indexOf(i) >= 0) k.push("no"); if(o.last && (o.last.from === i || o.last.to === i)) k.push("lm"); if(o.pick && o.pick.indexOf(i) >= 0) k.push("pk");
    h += '<i class="' + k.join(" ") + '" data-q="' + i + '">' + (p ? '<b class="pc ' + (p === p.toUpperCase() ? "w" : "k") + '">' + (window.ChessPieces ? ChessPieces.svg(p) : GLY[p.toUpperCase()] + '︎') + '</b>' : '') + (o.dots && o.dots.indexOf(i) >= 0 ? '<u class="' + (p ? "cap" : "") + '"></u>' : '') +
      (ff === (o.flip ? 7 : 0) ? '<em class="rk">' + (8 - rr) + '</em>' : '') + (rr === (o.flip ? 0 : 7) ? '<em class="fl">' + "abcdefgh"[ff] + '</em>' : '') + '</i>'; }
  var ar = (o.ar || []).map(function(a){ var p0 = xy(a[0], o.flip, s), p1 = xy(a[1], o.flip, s); return '<line x1="' + p0[0] + '" y1="' + p0[1] + '" x2="' + p1[0] + '" y2="' + p1[1] + '"/>'; }).join("");
  box.innerHTML = '<div class="ccB" style="width:' + w + 'px;height:' + w + 'px;--s:' + s + 'px">' + h + (ar ? '<svg class="ccAr" width="' + w + '" height="' + w + '" viewBox="0 0 ' + w + ' ' + w + '"><defs><marker id="ccH" markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 z"/></marker></defs>' + ar + '</svg>' : '') + '</div>';
  if(o.onSq) box.querySelectorAll("[data-q]").forEach(function(el){ el.onclick = function(){ o.onSq(+el.getAttribute("data-q")); }; }); }
function xy(n, flip, s){ var i = typeof n === "number" ? n : sqi(n), r = i >> 3, f = i & 7; if(flip){ r = 7 - r; f = 7 - f; } return [f * s + s / 2, r * s + s / 2]; }

// ---------- 3D board (three.js, loaded with the chess page) ----------
function mk3(box, o){ var Tr = window.THREE; if(!Tr) return false; var w = o.size || boardW(); stop3();
  var R = new Tr.WebGLRenderer({antialias: true, alpha: true}); try{ R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); }catch(e){} R.setSize(w, w);
  var sc = new Tr.Scene(), cam = new Tr.PerspectiveCamera(38, 1, 0.1, 100), ang = o.flip ? Math.PI : 0, tilt = 0.95;
  sc.add(new Tr.HemisphereLight(0xffffff, 0x445566, 0.9)); var dl = new Tr.DirectionalLight(0xffffff, 0.8); dl.position.set(4, 10, 6); sc.add(dl);
  var base = new Tr.Mesh(new Tr.BoxGeometry(8.8, 0.3, 8.8), new Tr.MeshStandardMaterial({color: 0x5b3a1e, roughness: 0.7})); base.position.y = -0.2; sc.add(base);
  var tiles = [], pcs = [], marks = new Tr.Group(); sc.add(marks);
  for(var i = 0; i < 64; i++){ var t = new Tr.Mesh(new Tr.BoxGeometry(1, 0.12, 1), new Tr.MeshStandardMaterial({color: ((i >> 3) + (i & 7)) % 2 ? 0xa97a4f : 0xecd9b6, roughness: 0.6})); t.position.set((i & 7) - 3.5, 0, (i >> 3) - 3.5); t.userData.i = i; sc.add(t); tiles.push(t); }
  var mat = function(w){ return new Tr.MeshStandardMaterial({color: w ? 0xf3ead8 : 0x2a2522, roughness: 0.35, metalness: 0.05}); };
  var lathe = function(pts, m){ return new Tr.Mesh(new Tr.LatheGeometry(pts.map(function(p){ return new Tr.Vector2(p[0], p[1]); }), 28), m); };
  var piece = function(p){ var t = p.toLowerCase(), m = mat(p === p.toUpperCase()), g = new Tr.Group(), foot = [[0, 0], [0.34, 0], [0.34, 0.08], [0.26, 0.14]];
    if(t === "p"){ g.add(lathe(foot.concat([[0.13, 0.36], [0.2, 0.42], [0, 0.42]]), m)); var hd = new Tr.Mesh(new Tr.SphereGeometry(0.15, 20, 14), m); hd.position.y = 0.55; g.add(hd); }
    else if(t === "r"){ g.add(lathe(foot.concat([[0.2, 0.2], [0.2, 0.62], [0.28, 0.66], [0.28, 0.8], [0, 0.8]]), m)); }
    else if(t === "b"){ g.add(lathe(foot.concat([[0.12, 0.42], [0.2, 0.58], [0.14, 0.78], [0.04, 0.86], [0, 0.88]]), m)); }
    else if(t === "n"){ g.add(lathe(foot.concat([[0.18, 0.22], [0.18, 0.36], [0, 0.36]]), m)); var hb = new Tr.Mesh(new Tr.BoxGeometry(0.22, 0.42, 0.5), m); hb.position.set(0, 0.56, 0.06); hb.rotation.x = -0.35; g.add(hb); }
    else if(t === "q"){ g.add(lathe(foot.concat([[0.13, 0.5], [0.24, 0.82], [0.12, 0.86], [0, 0.88]]), m)); var cr = new Tr.Mesh(new Tr.SphereGeometry(0.07, 14, 10), m); cr.position.y = 0.94; g.add(cr); }
    else { g.add(lathe(foot.concat([[0.14, 0.56], [0.25, 0.88], [0.18, 0.92], [0, 0.94]]), m)); var fi = new Tr.Mesh(new Tr.CylinderGeometry(0.05, 0.08, 0.14, 12), m); fi.position.y = 1.0; g.add(fi); }
    if(p !== p.toUpperCase()) g.rotation.y = Math.PI; g.userData.p = p; return g; };
  var paint = function(o2){ pcs.forEach(function(x){ sc.remove(x); }); pcs = []; while(marks.children.length) marks.remove(marks.children[0]);
    tiles.forEach(function(t, i){ var c = ((i >> 3) + (i & 7)) % 2 ? 0xa97a4f : 0xecd9b6; if(o2.hl && o2.hl.indexOf(i) >= 0) c = 0xf7d34a; if(o2.sel === i) c = 0x7cd36b; if(o2.good && o2.good.indexOf(i) >= 0) c = 0x58cc02; if(o2.bad && o2.bad.indexOf(i) >= 0) c = 0xff4b4b; if(o2.pick && o2.pick.indexOf(i) >= 0) c = 0x1cb0f6; if(o2.last && (o2.last.from === i || o2.last.to === i)) c = 0xe9c46a; t.material.color.setHex(c); });
    (o2.dots || []).forEach(function(i){ var d = new Tr.Mesh(new Tr.CylinderGeometry(0.16, 0.16, 0.04, 20), new Tr.MeshStandardMaterial({color: 0x1cb0f6, transparent: true, opacity: 0.75})); d.position.set((i & 7) - 3.5, 0.08, (i >> 3) - 3.5); marks.add(d); });
    (o2.ar || []).forEach(function(a){ var f = sqi(a[0]), t2 = sqi(a[1]), p0 = new Tr.Vector3((f & 7) - 3.5, 0.12, (f >> 3) - 3.5), p1 = new Tr.Vector3((t2 & 7) - 3.5, 0.12, (t2 >> 3) - 3.5), dir = p1.clone().sub(p0); marks.add(new Tr.ArrowHelper(dir.clone().normalize(), p0, dir.length(), 0x58cc02, 0.35, 0.25)); });
    if(o2.g) o2.g.b.forEach(function(p, i){ if(!p) return; var m = piece(p); m.position.set((i & 7) - 3.5, 0.06, (i >> 3) - 3.5); m.userData.i = i; sc.add(m); pcs.push(m); }); };
  var place = function(){ var d = 11.2; cam.position.set(Math.sin(ang) * d * Math.cos(tilt), d * Math.sin(tilt), Math.cos(ang) * d * Math.cos(tilt)); cam.lookAt(0, 0, 0); };
  box.innerHTML = ''; var wrap = document.createElement("div"); wrap.className = "cc3"; wrap.style.width = wrap.style.height = w + "px"; wrap.appendChild(R.domElement); var lab = document.createElement("div"); lab.className = "cc3L"; wrap.appendChild(lab); box.appendChild(wrap);
  var ray = new Tr.Raycaster(), v2 = new Tr.Vector2(), down = null, moved = 0;
  R.domElement.addEventListener("pointerdown", function(e){ down = [e.clientX, e.clientY]; moved = 0; });
  R.domElement.addEventListener("pointermove", function(e){ if(!down) return; var dx = e.clientX - down[0], dy = e.clientY - down[1]; if(Math.abs(dx) + Math.abs(dy) > 4) moved = 1; ang -= dx * 0.01; tilt = Math.max(0.45, Math.min(1.45, tilt + dy * 0.006)); down = [e.clientX, e.clientY]; place(); });
  R.domElement.addEventListener("pointerup", function(e){ var was = down; down = null; if(moved || !was || !three || !three.o.onSq) return; var rc = R.domElement.getBoundingClientRect(); v2.set((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1); ray.setFromCamera(v2, cam);
    var hit = ray.intersectObjects(pcs.concat(tiles), true)[0]; if(!hit) return; var ob = hit.object; while(ob && ob.userData.i == null) ob = ob.parent; if(ob) three.o.onSq(ob.userData.i); });
  var labels = function(){ if(!three || !three.o.info || !three.o.g){ lab.innerHTML = ""; return; } var v = new Tr.Vector3(), h2 = '';
    three.o.g.b.forEach(function(p, i){ if(!p) return; v.set((i & 7) - 3.5, 1.15, (i >> 3) - 3.5).project(cam); var x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * w; var inf = INFO[p.toLowerCase()];
      h2 += '<span style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px" class="' + (p === p.toUpperCase() ? "w" : "k") + '">' + esc(tx(inf[0])) + ' · ' + inf[1] + '</span>'; }); lab.innerHTML = h2; };
  var loop = function(){ if(!three || !document.body.contains(R.domElement)){ stop3(); return; } if(three.o.spin && !down){ ang += 0.004; place(); } R.render(sc, cam); labels(); three.raf = requestAnimationFrame(loop); };
  three = {R: R, o: o, paint: paint, raf: 0}; place(); paint(o); loop(); return true; }
function stop3(){ if(three){ cancelAnimationFrame(three.raf); try{ var wr = three.R.domElement.parentNode; three.R.dispose(); if(wr && wr.className === "cc3" && wr.parentNode) wr.parentNode.removeChild(wr); }catch(e){} three = null; } }
function show(box, o){ var p = prog(); if(p.v3d && window.THREE){ if(three && box.contains(three.R.domElement)){ three.o = o; three.paint(o); } else if(!mk3(box, o)) board(box, o); } else { stop3(); board(box, o); } }

// ---------- home: the path ----------
// 0.8.25 (owner: "start from bottom and go up, can skip stage but still start at first, dont look like duolingo, a detailed low poly
// threejs desert with fortresses, oasis, dunes, seaside; the chess guide also part of it, option to learn basic or guide"):
// 0.8.25 (owner, after: "Switch the desert and palace, chess palace, arab desert"): the course map is a 3D Persian/Arabian palace (extra/pathworld.js). 🎓 Basics = the lessons; 📜 Guide = the guide's chapters as stops on the
// same path of halls. The trail starts at the bottom; the next lesson glows; any stop further on can be opened early (skip ahead).
var world = null;
function guideCh(){ var md = (window.CHESS_GUIDE_MD || {})[en ? "en" : "ms"] || "", out = []; md.split("\n").forEach(function(ln){ var m = ln.match(/^## ((Chapter|Bab) (\d+)[^{]*)/); if(m) out.push(m[1].trim()); }); return [L("Pengenalan", "Introduction")].concat(out); }
function home(){ stop3(); if(world){ world.destroy(); world = null; } var p = prog(), mode = p.mode || "basic", A = mode === "guide" ? allG() : all(), CH = mode === "guide" ? guideLessons().ch : C().ch, hn = hearts(p), today = ymd(), dx = p.day.d === today ? p.day.xp : 0, firstOpen = -1; saveP(p);
  A.forEach(function(x, k){ if(firstOpen < 0 && !p.done[x.l.id]) firstOpen = k; });
  var nodes = A.map(function(x, k){ return {ic: x.l.ic, label: esc(tx(x.l.t)), st: p.done[x.l.id] ? "done" : k === firstOpen ? "cur" : "ahead", sec: x.ci, stars: p.done[x.l.id] || 0}; });
  var secs = CH.map(function(c, ci){ return {ic: c.ic, t: mode === "guide" ? esc(tx(c.t)) : L("Bab ", "Chapter ") + (ci + 1) + " · " + esc(tx(c.t)), sub: esc(tx(c.d))}; }), at = firstOpen < 0 ? A.length - 1 : firstOpen;
  // 0.8.92 (owner: "if skip, or attempt any lesson, it should go back to the last attempt, not restart at start"): the palace opens at the last lesson tried
  var lastId = (p.lastAt || {})[mode], li = -1; if(lastId) A.forEach(function(x, k){ if(x.l.id === lastId) li = k; });
  if(li >= 0){ if(p.done[lastId] && li + 1 < A.length) li++; at = li; if(nodes[li].st === "ahead"){ if(firstOpen >= 0 && firstOpen !== li) nodes[firstOpen].st = "ahead"; nodes[li].st = "cur"; } }   // finished it: carry on from the one after
  var nDone = A.filter(function(x){ return p.done[x.l.id]; }).length;
  root.innerHTML = '<div class="ccHome2"><div class="ccTop2"><button class="chip" id="ccBack">‹</button><b>♟ ' + L("Istana Catur", "Chess Palace") + '</b><span class="ccSt" title="' + E2(L("Hari berturut-turut", "Days in a row")) + '">🔥 <b>' + streakN(p) + '</b></span><span class="ccSt" title="' + E2(L("Dinar", "Dinars")) + '">🪙 <b>' + p.xp + '</b></span><span class="ccSt" title="' + E2(L("Lilin", "Candles")) + '">🕯️ <b>' + hn + '</b></span></div>' +
    '<div class="ccMode"><button class="' + (mode === "basic" ? "on" : "") + '" data-md="basic">🎓 ' + L("Asas: belajar sambil main", "Basics: learn by playing") + '</button><button class="' + (mode === "guide" ? "on" : "") + '" data-md="guide">📜 ' + L("Panduan: pelajaran pendek", "Guide: short lessons") + '</button></div>' +
    '<div class="ccGoal2"><div class="ccRing" style="--p:' + Math.min(100, Math.round(dx / p.goal * 100)) + '"><b>' + dx + '</b></div><span>' + nDone + '/' + A.length + L(" pelajaran · sasaran ", " lessons · goal ") + dx + '/' + p.goal + '</span>' + (mode === "guide" ? '<button class="chip" id="ccRead" style="margin-left:auto">📖 ' + L("Baca penuh", "Full text") + '</button>' : '') + '</div>' +
    '<div class="ccWorld" id="ccWorld"></div></div>';
  root.querySelector("#ccBack").onclick = function(){ onBack(); };
  var rd = root.querySelector("#ccRead"); if(rd) rd.onclick = function(){ openGuide(Math.max(0, (A[at] || {}).ci || 0)); };
  root.querySelectorAll("[data-md]").forEach(function(b){ b.onclick = function(){ var p2 = prog(); p2.mode = b.getAttribute("data-md"); saveP(p2); home(); }; });
  var box = root.querySelector("#ccWorld");
  var tap = function(n){ var x = A[n], st = nodes[n].st;
    var go = function(){ if(hearts(prog()) <= 0 && !prog().done[x.l.id]){ H.toast("🕯️ " + L("Lilin habis. Ulang pelajaran yang sudah siap untuk nyalakan semula, atau tunggu sebentar.", "Out of candles. Redo a finished lesson to relight one, or wait a little.")); return; } if(world){ world.destroy(); world = null; } lesson(x); };
    if(st === "ahead"){ var ov = H.showSheet("🕯️ " + L("Lompat ke hadapan?", "Skip ahead?"), '<div class="small">' + L("Anda boleh buka ", "You can open ") + '<b>' + esc(tx(x.l.t)) + '</b>' + L(" sekarang. Laluan istana anda tetap bermula dari pelajaran pertama yang belum siap, jadi anda boleh kembali bila-bila masa.", " now. Your path through the palace still starts at the first lesson you haven't finished, so you can come back any time.") + '</div><div class="btns" style="margin-top:12px"><button class="btn alt" id="ccSkN">' + L("Batal", "Cancel") + '</button><button class="btn gold" id="ccSkY">🚪 ' + L("Lompat ke sini", "Go here") + '</button></div>');
      ov.querySelector("#ccSkN").onclick = function(){ H.closeOverlay(); }; ov.querySelector("#ccSkY").onclick = function(){ H.closeOverlay(); go(); }; return; }
    go(); };
  var mountW = function(){ if(!root || !document.body.contains(box)) return; world = window.PathWorld.mount(box, {theme: "palace", nodes: nodes, secs: secs, at: at, seed: mode === "guide" ? 11 : 7, goLabel: L("MULA", "START"), hint: L("Seret untuk berjalan di dewan ↕", "Drag to walk the halls ↕"), onTap: tap}); };
  if(window.PathWorld) window.PathWorld.need(H, mountW); else H.loadJs(["extra/pathworld.js"], function(){ window.PathWorld.need(H, mountW); }, function(){}); }
function E2(s){ return esc(s); }
function openGuide(i){ if(!window.ChessGuide){ H.loadJs(["chess/chess_guide_md.js", "chess/chess_guide.js"], function(){ openGuide(i); }, function(){}); return; }
  if(world){ world.destroy(); world = null; } var c = cfg(); c.guide = c.guide || {}; c.guide.ch = i; c.guide.read = c.guide.read || {}; c.guide.read[i] = 1; H.save("ihsan_chess", c);
  root.innerHTML = '<div class="ccGuide" id="ccGd"></div>'; ChessGuide.open(root.querySelector("#ccGd"), H, {back: function(){ home(); }, play: function(moves, mode, turn){ if(playFn) playFn(moves, mode, turn); }}); root.scrollTop = 0; }
var playFn = null;
// 0.8.25b (owner: "reorganize the panduan as short lessons in the 3d palace, with actual simple chess game"): the guide's markdown is cut
// into short lessons, one per section: 1–4 reading cards, then the section's move lines to play on the board (you play one side, the app
// the other), then a mini game against the easy robot from where the line ends. Chapters become halls of the palace.
var GL = null, GLlang = "";
function gtoks(s){ return s.replace(/\d+\.(\.\.)?/g, " ").split(/\s+/).filter(Boolean).map(function(t){ return t.replace(/[!?]+$/, ""); }); }
function gplay(list){ var g = new E.Game(), out = []; for(var i = 0; i < list.length; i++){ var lg = g.legal(), want = String(list[i]).replace(/[+#]/g, ""), hit = lg.filter(function(x){ return strip(g.sanOf(x, lg)) === want; }); if(hit.length !== 1) break; var m = g.play(hit[0]); out.push(m.san || g.san[g.san.length - 1]); } return {san: out, ok: out.length === list.length, over: g.status().over}; }
function mdTxt(s){ return String(s).replace(/\*\*([^*]+)\*\*/g, "$1").replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1$2").replace(/`([^`]+)`/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\s*\{#[^}]+\}/g, "").trim(); }
// 0.8.27 (owner: "For the cards, make font bigger and fun and clear to read, bold, highlights or underline important facts, use lists in rows"):
// card bodies keep the guide's structure as items: p (paragraph), li / oli (list rows), row (table rows, the first one a header), h (a small
// heading). Inline markdown survives: **bold** → highlighted, *italic* → underlined, `1.e4` → a move chip. Puzzles get a title (the section)
// and an explainer (the sentence just before the moves in the guide).
function guideLessons(){ var lg = en ? "en" : "ms"; if(GL && GLlang === lg) return GL; E = window.ChessEngine; var md = (window.CHESS_GUIDE_MD || {})[lg] || "", lines = md.split("\n"), chs = [], ch = null, sec = null, inCode = false, code = [], lastFull = null, tblRow = 0;
  var newCh = function(t){ ch = {t: t, secs: []}; chs.push(ch); sec = null; lastFull = null; }, newSec = function(t){ sec = {t: t, items: [], blocks: [], lastP: ""}; ch.secs.push(sec); };
  newCh(L("Pengenalan", "Introduction"));
  lines.forEach(function(ln){
    if(/^```/.test(ln)){ if(inCode){ var t = code.join("\n").trim(), m = t.match(/^(\d+)\.(\.\.)?/); if(m && sec){ var tk = gtoks(t), pre = [];
        if(m[1] !== "1" && lastFull) pre = lastFull.slice(0, 2 * (+m[1] - 1) + (m[2] ? 1 : 0)); else if(m[1] === "1") lastFull = tk; var full = pre.concat(tk), r = gplay(full); if(r.ok && r.san.length >= 2) sec.blocks.push({txt: t, san: r.san, over: r.over, ex: sec.lastP}); }
        code = []; inCode = false; } else inCode = true; return; }
    if(inCode){ code.push(ln); return; }
    var h = ln.match(/^(#{1,4}) (.*)$/);
    if(h){ var lvl = h[1].length, tt = mdTxt(h[2]); tblRow = 0; if(lvl === 1) return; if(lvl === 2 && /^(Chapter|Bab) \d/.test(tt)){ newCh(tt); return; } if(lvl === 2 || lvl === 3){ newSec(tt); return; } if(sec) sec.items.push({k: "h", t: h[2].replace(/\s*\{#[^}]+\}/g, "")}); return; }
    if(!sec || /^---\s*$/.test(ln)) return;
    if(/^\|/.test(ln)){ if(/^\|?\s*:?-{3,}/.test(ln)) return; var cells = ln.replace(/^\||\|$/g, "").split("|").map(function(c){ return c.trim(); }); sec.items.push({k: "row", cells: cells, head: tblRow === 0}); tblRow++; return; }
    tblRow = 0;
    var ol = ln.match(/^\s*(\d+)\.\s+(.*)$/); if(ol){ sec.items.push({k: "oli", t: ol[2], n: +ol[1]}); return; }
    var ul = ln.match(/^\s*[-*]\s+(.*)$/); if(ul){ sec.items.push({k: "li", t: ul[1]}); return; }
    if(/^>/.test(ln)){ sec.items.push({k: "p", t: ln.replace(/^>\s?/, ""), q: 1}); return; }
    if(ln.trim()){ var last = sec.items[sec.items.length - 1]; if(last && last.k === "p" && !last.end) last.t += " " + ln.trim(); else sec.items.push({k: "p", t: ln.trim()}); sec.lastP = mdTxt(ln).slice(0, 220); }
    else { var l2 = sec.items[sec.items.length - 1]; if(l2) l2.end = 1; } });
  var size = function(it){ return it.k === "row" ? it.cells.join(" ").length + 12 : (it.t || "").length + 10; };
  var cols = ["#1f4e8c", "#16775a", "#6b2d7a", "#9b2335", "#1c8c94", "#b07a2a"], ics = ["📜", "♞", "♝", "♜", "♛", "🏆"];
  GL = {ch: chs.filter(function(c){ return c.secs.length; }).map(function(c, ci){ return {id: "g" + ci, ic: ics[ci % ics.length], col: cols[ci % cols.length], t: {ms: c.t, en: c.t}, d: {ms: "", en: ""},
    ls: c.secs.map(function(s, si){ var cards = [], cur = [], n = 0;
      s.items.forEach(function(it){ var z = size(it); if(cur.length && n + z > 360 && !(it.k === "row" && !it.head && cur[cur.length - 1].k === "row" && n < 520)){ cards.push(cur); cur = []; n = 0; } cur.push(it); n += z; }); if(cur.length) cards.push(cur);
      if(cards.length > 4){ cards = cards.slice(0, 4); cards[3].push({k: "p", t: "*" + L("Teks penuh: Panduan › 📖", "Full text: Guide › 📖") + "*"}); }
      var title = function(k){ return s.t + (cards.length > 1 ? " (" + (k + 1) + "/" + cards.length + ")" : ""); };
      var steps = cards.map(function(items, k){ var plain = items.map(function(it){ return it.k === "row" ? it.cells.map(mdTxt).join(" · ") : mdTxt(it.t); }).join("\n"); return {t: "card", h: {ms: title(k), en: title(k)}, b: {ms: plain, en: plain}, items: items}; });
      var black = /black wins|hitam menang/i.test(s.t), last = null;
      s.blocks.slice(0, 2).forEach(function(bk, bi){ last = bk; var p0 = s.items.filter(function(it){ return it.k === "p"; })[0]; steps.push({t: "line", h: s.t + (s.blocks.length > 1 ? " · " + (bi + 1) : ""), ex: bk.ex || (p0 ? mdTxt(p0.t).slice(0, 220) : ""), q: {ms: black ? "Anda hitam. Mainkan langkah di bawah; app bermain putih." : "Anda putih. Mainkan langkah di bawah; app bermain hitam.", en: black ? "You are black. Play the moves below; the app plays white." : "You are white. Play the moves below; the app plays black."}, mv: bk.san, you: black ? "b" : "w"}); });
      steps.push({t: "play", q: {ms: "Permainan mini: main 4 langkah melawan robot" + (last && !last.over ? " dari kedudukan ini" : ""), en: "Mini game: play 4 moves against the robot" + (last && !last.over ? " from here" : "")}, pre: last && !last.over ? last.san : [], n: 4});
      return {id: "g" + ci + "_" + si, ic: s.blocks.length ? "♟️" : "📖", t: {ms: s.t, en: s.t}, steps: steps}; })}; })};
  GLlang = lg; return GL; }
// rich text for cards: escaped first, then **bold** → highlight, *italic* → underline, `1.e4` → a move chip
function fmt(t){ var h = esc(String(t || "").replace(/\s*\{#[^}]+\}/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1"));
  return h.replace(/\*\*([^*]+)\*\*/g, '<mark>$1</mark>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<u>$2</u>').replace(/`([^`]+)`/g, '<span class="mvc">$1</span>'); }
function cardHtml(s){ if(s.items){ var out = "", list = null;
    s.items.forEach(function(it){ var lk = it.k === "li" || it.k === "oli" ? it.k : null; if(list && list !== lk){ out += list === "oli" ? '</ol>' : '</ul>'; list = null; } if(lk && !list){ out += lk === "oli" ? '<ol class="ccList">' : '<ul class="ccList">'; list = lk; }
      if(lk) out += '<li>' + fmt(it.t) + '</li>'; else if(it.k === "row") out += '<div class="ccRow' + (it.head ? " hd" : "") + '">' + it.cells.map(function(c){ return '<span>' + fmt(c) + '</span>'; }).join("") + '</div>';
      else if(it.k === "h") out += '<h4>' + fmt(it.t) + '</h4>'; else out += '<p' + (it.q ? ' class="ccQt"' : '') + '>' + fmt(it.t) + '</p>'; });
    if(list) out += list === "oli" ? '</ol>' : '</ul>'; return out; }
  // the basic lessons' plain cards: the first sentence is the key fact (highlighted), the rest become rows
  var sen = String(tx(s.b) || "").replace(/([.!?])\s+(?=[A-Z0-9"“(])/g, "$1\n").split("\n").filter(Boolean);
  if(sen.length < 2) return '<p>' + fmt(sen[0] || "") + '</p>';
  return '<p><mark>' + esc(sen[0]) + '</mark></p><ul class="ccList">' + sen.slice(1).map(function(x){ return '<li>' + fmt(x) + '</li>'; }).join("") + '</ul>'; }
function allG(){ var out = []; guideLessons().ch.forEach(function(c, ci){ c.ls.forEach(function(l, li){ out.push({c: c, ci: ci, l: l, li: li}); }); }); return out; }
// the page's 3D preview: a slowly turning board replaying a famous short game (the Opera Game, Morphy 1858)
var OPERA = ["e4", "e5", "Nf3", "d6", "d4", "Bg4", "dxe5", "Bxf3", "Qxf3", "dxe5", "Bc4", "Nf6", "Qb3", "Qe7", "Nc3", "c6", "Bg5", "b5", "Nxb5", "cxb5", "Bxb5+", "Nbd7", "O-O-O", "Rd8", "Rxd7", "Rxd7", "Rd1", "Qe6", "Bxd7+", "Nxd7", "Qb8+", "Nxb8", "Rd8#"];
function preview(box, h){ H = H || h; en = !!(h && h.en()); E = window.ChessEngine; if(!window.THREE || !E) return false; var g = new E.Game(), k = 0, t0 = 0;
  var o = {g: g, spin: true, size: Math.min(box.clientWidth || 340, 420)}; if(!mk3(box, o)) return false;
  var tick = function(){ if(!three || !document.body.contains(box) || three.o !== o) return; var lg = g.legal(), want = (OPERA[k] || "").replace(/[+#]/g, ""), mv = lg.filter(function(x){ return strip(g.sanOf(x, lg)) === want; })[0];
    if(mv){ g.play(mv); o.last = {from: mv.from, to: mv.to}; k++; } else { g = new E.Game(); o.g = g; o.last = null; k = 0; } three.paint(o); setTimeout(tick, k ? 1300 : 2600); };
  setTimeout(tick, 1500); return true; }
function streakN(p){ var t = ymd(), y = ymd(new Date(Date.now() - 864e5)); return p.streak.d === t || p.streak.d === y ? p.streak.n : 0; }

// ---------- a lesson ----------
function lesson(x){ try{ var lp = prog(); lp.lastAt = lp.lastAt || {}; lp.lastAt[lp.mode || "basic"] = x.l.id; saveP(lp); }catch(e){}   // 0.8.92: remember the last lesson tried
  var Q = x.l.steps.map(function(s){ return {s: s, again: false}; }), i = 0, total = Q.length, right = 0, wrong = 0, xpGot = 0, replay = !!prog().done[x.l.id];
  var top = function(){ var hn = hearts(prog()); return '<div class="ccLTop"><button class="chip" id="ccX">✕</button><div class="ccBar"><i style="width:' + Math.round(Math.min(i, total) / total * 100) + '%;background:' + x.c.col + '"></i></div><span class="ccSt">🕯️ <b>' + hn + '</b></span></div>'; };
  var tools = function(t){ var p = prog(); return '<div class="ccTools"><button class="chip' + (p.v3d ? " on" : "") + '" id="cc3d">🧊 3D</button><button class="chip' + (p.info ? " on" : "") + '" id="ccInfo">ℹ️ ' + L("Info buah", "Piece info") + '</button>' +
    (t === "line" || t === "play" ? '<button class="chip" id="ccHint">💡 ' + L("Petunjuk", "Hint") + '</button><button class="chip" id="ccUndo">↩ ' + L("Undur", "Undo") + '</button>' : '') + (t === "play" ? '<button class="chip" id="ccSkip">⏭ ' + L("Langkau", "Skip") + '</button>' : '') + '</div>'; };
  var step = function(){ if(root) root.scrollTop = 0; if(i >= Q.length) return finish(); var q = Q[i], s = q.s, ans = null, sel = [], st = {g: s.fen || s.t === "line" || s.t === "play" ? game(s.fen) : null}; if(s.t === "play"){ (s.pre || []).forEach(function(sn){ var lg = st.g.legal(), m = lg.filter(function(x){ return strip(st.g.sanOf(x, lg)) === strip(sn); })[0]; if(m) st.g.play(m); }); st.you = st.g.turn; st.cnt = 0; st.base = st.g.hist.length; }
    root.innerHTML = top() + '<div class="ccStep"><div class="ccQ">' + (s.t === "card" ? '<small>' + L("BELAJAR", "LEARN") + '</small><b>' + esc(tx(s.h)) + '</b>' : '<small>' + ({tap: L("KETIK", "TAP"), move: L("LANGKAH", "MOVE"), mc: L("SOALAN", "QUESTION"), line: L("MAINKAN", "PLAY"), play: L("PERMAINAN MINI", "MINI GAME")}[s.t] || "") + (q.again ? ' · ' + L("cuba lagi", "try again") : '') + '</small>' + (s.h ? '<em class="ccT">' + esc(typeof s.h === "string" ? s.h : tx(s.h)) + '</em>' : '') + '<b>' + esc(tx(s.q)) + '</b>' + (s.ex ? '<div class="ccEx">💡 ' + fmt(s.ex) + '</div>' : '')) + '</div>' +
      (s.t === "card" ? '<div class="ccCard">' + cardHtml(s) + '</div>' : '') + (st.g ? (s.t === "line" ? '<div class="ccSeq" id="ccSeq"></div>' : '') + '<div class="ccBd" id="ccBd"></div>' + tools(s.t) + (s.t === "play" ? '<div class="ccMvs" id="ccMvs"></div>' : '') + '<div class="ccInf" id="ccInf"></div>' : '') + (s.t === "mc" ? '<div class="ccOpts">' + s.o.map(function(o, k){ return '<button class="ccOpt" data-o="' + k + '">' + esc(tx(o)) + '</button>'; }).join("") + '</div>' : '') +
      '</div><div class="ccFoot" id="ccFoot"><button class="ccGo" id="ccGo"' + (s.t === "card" ? '' : ' disabled') + '>' + (s.t === "card" ? L("TERUSKAN", "CONTINUE") : L("SEMAK", "CHECK")) + '</button></div>';
    root.querySelector("#ccX").onclick = function(){ if(confirm(L("Keluar dari pelajaran? Kemajuan pelajaran ini hilang.", "Quit the lesson? Progress in this lesson is lost."))){ stop3(); home(); } };
    var bd = root.querySelector("#ccBd"), inf = root.querySelector("#ccInf"), go = root.querySelector("#ccGo");
    var info = function(sq){ if(!prog().info || !st.g || !inf) return; var p = st.g.b[sq]; if(!p){ inf.innerHTML = ""; return; } var I = INFO[p.toLowerCase()];
      inf.innerHTML = '<div class="ccInfC"><b>' + GLY[p.toUpperCase()] + '︎ ' + esc(tx(I[0])) + '</b> · ' + L("nilai ", "worth ") + I[1] + '<div class="small">' + esc(tx(I[2])) + '</div></div>'; };
    var draw = function(extra){ if(!bd) return; var sq0 = root.querySelector("#ccSeq"); if(sq0 && st.g){ var n0 = st.g.hist.length, w0 = !s.fen || / w /.test(s.fen) ? 0 : 1;
      sq0.innerHTML = s.mv.map(function(m, k){ var ply = k + w0, mine = (ply % 2 === 0 ? "w" : "b") === s.you; return (ply % 2 === 0 || k === 0 ? '<i>' + (Math.floor(ply / 2) + 1) + (ply % 2 ? "…" : ".") + '</i>' : '') + '<span class="' + (k < n0 ? "done" : k === n0 ? "cur" : "") + (mine ? " me" : "") + '">' + esc(m) + '</span>'; }).join(""); }
    var mvs = root.querySelector("#ccMvs"); if(mvs && st.g) mvs.innerHTML = (st.g.san || []).map(function(x, k){ return (k % 2 ? "" : "<i>" + (k / 2 + 1) + ".</i>") + "<b>" + esc(x) + "</b>"; }).join(" ") || "<i>" + L("Belum ada langkah", "No moves yet") + "</i>"; var o = Object.assign({g: st.g, flip: s.t === "line" && s.you === "b" || s.t === "play" && st.you === "b" || (s.fen && / b /.test(s.fen) && s.t !== "card" && s.t !== "mc"), hl: (s.hl || []).map(sqi), ar: s.ar}, st.o || {}, extra || {}); o.info = prog().info; o.onSq = onSq; show(bd, o); };
    var onSq = function(sq){ info(sq);
      if(s.t === "tap" && !st.done){ var k = sel.indexOf(sq); if(k >= 0) sel.splice(k, 1); else sel.push(sq); st.o = {pick: sel.slice()}; go.disabled = !sel.length; draw(); return; }
      if((s.t === "move" || s.t === "line" || s.t === "play") && !st.done && !st.busy){ var g = st.g, p = g.b[sq];
        if(st.from != null){ var mv = movesFrom(g, st.from).filter(function(m){ return m.to === sq; })[0]; if(mv){ st.pick = mv; st.o = {sel: st.from, last: {from: st.from, to: sq}, dots: []}; draw(); if(s.t === "move"){ go.disabled = false; } else if(s.t === "play") playMove(mv); else lineMove(mv); return; } }
        if(p && (p === p.toUpperCase() ? "w" : "b") === g.turn && (s.t !== "line" || g.turn === s.you) && (s.t !== "play" || g.turn === st.you)){ st.from = sq; st.pick = null; go.disabled = true; st.o = {sel: sq, dots: movesFrom(g, sq).map(function(m){ return m.to; })}; draw(); }
        return; } };
    var fb = function(ok, msg){ var foot = root.querySelector("#ccFoot"); st.done = true; if(ok){ right++; if(!q.again) xpGot += 2; } else { wrong++; var p = prog(); hearts(p); p.hearts.n = Math.max(0, p.hearts.n - 1); if(!p.hearts.t) p.hearts.t = Date.now(); saveP(p); if(!q.again) Q.push({s: s, again: true}); }
      try{ if(H.N && H.N.vibrate) H.N.vibrate(ok ? 15 : 60); }catch(e){}
      foot.className = "ccFoot " + (ok ? "good" : "bad"); foot.innerHTML = '<div class="ccFb"><b>' + (ok ? ["🎉 " + L("Hebat!", "Great!"), "✅ " + L("Betul!", "Correct!"), "🌟 " + L("Bagus sekali!", "Nicely done!")][right % 3] : "❌ " + L("Belum tepat", "Not quite")) + '</b>' + (msg ? '<div class="small">' + msg + '</div>' : '') + '</div><button class="ccGo" id="ccNx">' + L("TERUSKAN", "CONTINUE") + '</button>';
      foot.querySelector("#ccNx").onclick = function(){ i++; if(prog().hearts.n <= 0 && !replay && i < Q.length){ stop3(); H.toast("🕯️ " + L("Lilin habis. Cuba lagi sebentar lagi.", "Out of candles. Try again a little later.")); home(); return; } step(); }; };
    // 0.8.25b mini game: you play n moves, the easy robot answers; passing = not getting mated
    var playMove = function(mv){ var g = st.g; g.play(mv); st.from = null; st.cnt++; st.o = {last: {from: mv.from, to: mv.to}}; draw();
      var end = function(){ var sc = 0, V = {p: 1, n: 3, b: 3, r: 5, q: 9}; g.b.forEach(function(pc){ if(pc && V[pc.toLowerCase()]) sc += (pc === pc.toUpperCase() ? 1 : -1) * V[pc.toLowerCase()]; }); if(st.you === "b") sc = -sc;
        var stt = g.status(), lost = stt.over && stt.mate && g.turn === st.you; fb(!lost, (stt.mate ? (lost ? "♚ " + L("Anda kena mat.", "You were mated.") : "🏆 " + L("Mat! Anda menang.", "Checkmate! You win.")) : L("Bahan: ", "Material: ") + (sc > 0 ? "+" : "") + sc) + " · " + st.cnt + L(" langkah", " moves")); };
      if(g.status().over || st.cnt >= (s.n || 4)){ end(); return; } st.busy = true;
      setTimeout(function(){ if(!document.body.contains(bd)) return; var r = g.best(1); if(r){ g.play(r); st.o = {last: {from: r.from, to: r.to}}; } st.busy = false; draw(); if(g.status().over) end(); }, 500); };
    // lines: the app plays the other side
    var lineMove = function(mv){ var g = st.g, want = s.mv[g.hist.length], played = g.sanOf(mv, g.legal());
      if(strip(played) !== strip(want)){ st.miss = (st.miss || 0) + 1; st.from = null; st.o = {bad: [mv.to]}; draw(); if(st.miss >= 2){ var h = game(null); load(h, s.fen); for(var k = 0; k < g.hist.length; k++) h.play(g.hist[k].m); var ok2 = h.legal().filter(function(m){ return strip(h.sanOf(m, h.legal())) === strip(want); })[0]; if(ok2) st.o = {ar: [[sqn(ok2.from), sqn(ok2.to)]], hl: [ok2.from]}; draw(); }
        if(st.miss === 1){ var p = prog(); p.hearts.n = Math.max(0, hearts(p) - 1); if(!p.hearts.t) p.hearts.t = Date.now(); saveP(p); } return; }
      g.play(mv); st.from = null; st.o = {last: {from: mv.from, to: mv.to}}; draw(); auto(); };
    var auto = function(){ var g = st.g; if(g.hist.length >= s.mv.length){ fb(!st.miss, '<span class="ccMv">' + esc(s.mv.join(" ")) + '</span>'); return; }
      if(g.turn !== s.you){ setTimeout(function(){ if(!document.body.contains(bd)) return; var want = s.mv[g.hist.length], m = g.legal().filter(function(x){ return strip(g.sanOf(x, g.legal())) === strip(want); })[0]; if(!m) return; g.play(m); st.o = {last: {from: m.from, to: m.to}}; draw(); auto(); }, 550); } };
    if(s.t === "card"){ draw(); go.onclick = function(){ i++; if(!q.again) xpGot += 1; step(); }; }
    else if(s.t === "mc"){ if(st.g) draw(); root.querySelectorAll("[data-o]").forEach(function(b){ b.onclick = function(){ if(st.done) return; ans = +b.getAttribute("data-o"); root.querySelectorAll("[data-o]").forEach(function(x){ x.classList.toggle("on", x === b); }); go.disabled = false; }; });
      go.onclick = function(){ var ok = ans === s.a; root.querySelectorAll("[data-o]").forEach(function(x, k){ x.classList.toggle("ok", k === s.a); x.classList.toggle("no", k === ans && !ok); }); fb(ok, esc(tx(s.why))); }; }
    else if(s.t === "tap"){ draw(); go.onclick = function(){ var want = tapAns(s), got = sel.slice().sort(), ok = want.length === got.length && want.every(function(v, k){ return v === got[k]; });
      st.o = {good: want, bad: got.filter(function(v){ return want.indexOf(v) < 0; })}; draw(); fb(ok, ok ? "" : L("Petak hijau ialah jawapannya.", "The green squares are the answer.")); }; }
    else if(s.t === "move"){ draw(); go.onclick = function(){ var g = st.g, mv = st.pick; if(!mv) return; var ok = meets(g, mv, s);
      if(ok){ g.play({from: mv.from, to: mv.to, promo: mv.promo ? "q" : undefined}); st.o = {last: {from: mv.from, to: mv.to}, good: [mv.to]}; draw(); fb(true, esc(g.san[g.san.length - 1] || "")); }
      else { var a = answers(s)[0]; st.o = a ? {ar: [[sqn(a.from), sqn(a.to)]], good: [a.to], bad: [mv.to]} : {bad: [mv.to]}; draw(); fb(false, a ? L("Jawapan: ", "Answer: ") + esc(g.sanOf(a, g.legal())) : ""); } }; }
    else if(s.t === "line"){ draw(); go.style.display = "none"; auto(); }
    else if(s.t === "play"){ draw(); go.style.display = "none"; }
    // 0.8.27 (owner: "after every move, cross out done, and provide a button that hints the next step, also undo button", "mini games have skip option")
    var rebuild = function(len){ var g0 = st.g, g2 = game(s.fen); for(var k = 0; k < len; k++) g2.play(g0.hist[k].m); st.g = g2; st.from = null; st.o = {}; };
    var bh = root.querySelector("#ccHint"); if(bh) bh.onclick = function(){ if(st.done || st.busy) return; var g = st.g, mv = null;
      if(s.t === "line"){ var want = s.mv[g.hist.length]; if(want == null || (g.turn !== s.you)) return; mv = g.legal().filter(function(x){ return strip(g.sanOf(x, g.legal())) === strip(want); })[0]; }
      else { mv = g.best(2); } if(!mv) return; st.hints = (st.hints || 0) + 1; st.o = {ar: [[sqn(mv.from), sqn(mv.to)]], hl: [mv.from]}; draw(); };
    var bu = root.querySelector("#ccUndo"); if(bu) bu.onclick = function(){ if(st.done || st.busy) return; var g = st.g, me = s.t === "line" ? s.you : st.you, w0 = (s.fen && / b /.test(s.fen)) ? 1 : 0, base = st.base || 0, j = g.hist.length - 1;
      while(j >= base && ((j + w0) % 2 === 0 ? "w" : "b") !== me) j--; if(j < base) return; rebuild(j); if(s.t === "play") st.cnt = Math.max(0, st.cnt - 1); draw(); };
    var bs = root.querySelector("#ccSkip"); if(bs) bs.onclick = function(){ if(st.done) return; st.done = true; i++; step(); };
    var b3 = root.querySelector("#cc3d"); if(b3) b3.onclick = function(){ var p = prog(); p.v3d = !p.v3d; saveP(p); b3.classList.toggle("on", p.v3d); if(!p.v3d) stop3(); draw(); };
    var bi = root.querySelector("#ccInfo"); if(bi) bi.onclick = function(){ var p = prog(); p.info = !p.info; saveP(p); bi.classList.toggle("on", p.info); if(!p.info && inf) inf.innerHTML = ""; else if(inf) inf.innerHTML = '<div class="ccInfC small">' + L("Ketik mana-mana buah untuk lihat nama, nilai dan cara ia bergerak.", "Tap any piece to see its name, value and how it moves.") + '</div>'; draw(); }; };
  var finish = function(){ stop3(); var p = prog(), acc = Math.round(right / Math.max(1, right + wrong) * 100), stars = wrong === 0 ? 3 : wrong <= 2 ? 2 : 1, t = ymd(), y = ymd(new Date(Date.now() - 864e5));
    var gain = xpGot + (replay ? 0 : 5); p.xp += gain; if(p.day.d !== t) p.day = {d: t, xp: 0}; p.day.xp += gain;
    if(p.streak.d !== t){ p.streak = {d: t, n: p.streak.d === y ? p.streak.n + 1 : 1}; }
    p.done[x.l.id] = Math.max(p.done[x.l.id] || 0, stars); if(replay){ hearts(p); p.hearts.n = Math.min(HMAX, p.hearts.n + 1); } saveP(p);
    var lastOfCh = x.li === x.c.ls.length - 1;
    root.innerHTML = '<div class="ccDone"><div class="ccBig">' + (lastOfCh ? "🏆" : "🎉") + '</div><h2>' + (lastOfCh ? L("Bab selesai!", "Chapter complete!") : L("Pelajaran selesai!", "Lesson complete!")) + '</h2><div class="ccStarsB">' + "⭐".repeat(stars) + '<span>' + "☆".repeat(3 - stars) + '</span></div>' +
      '<div class="ccRes"><div style="--c:#c9962e"><small>' + L("DINAR", "DINARS") + '</small><b>🪙 ' + gain + '</b></div><div style="--c:#2b8a94"><small>' + L("KETEPATAN", "ACCURACY") + '</small><b>🎯 ' + acc + '%</b></div><div style="--c:#c0612b"><small>' + L("STREAK", "STREAK") + '</small><b>🔥 ' + p.streak.n + '</b></div></div>' +
      (p.day.xp >= p.goal ? '<div class="ccGoalOk">✅ ' + L("Sasaran harian tercapai!", "Daily goal reached!") + '</div>' : '') +
      '<button class="ccGo" id="ccOk">' + L("TERUSKAN", "CONTINUE") + '</button></div>';
    root.querySelector("#ccOk").onclick = home; };
  step(); }

// 0.8.23 (owner: "Chess teruskan make it sticky at bottom, close gap floating"): the course runs in its own full-screen layer, so the
// CHECK / CONTINUE bar sits right at the bottom of the screen instead of floating above the app's bars
function open(el, helpers, opts){ H = helpers; en = !!H.en(); E = window.ChessEngine; onBack = opts && opts.back || function(){}; playFn = opts && opts.play || null; BW = 0; layerOff();
  root = document.createElement("div"); root.id = "ccLayer"; document.body.appendChild(root); home(); }
function layerOff(){ var x = document.getElementById("ccLayer"); if(x) x.remove(); }
function leave(){ stop3(); if(world){ world.destroy(); world = null; } layerOff(); root = null; }
return {open: open, leave: leave, preview: function(box, h){ return preview(box, h); }, view: function(box, o, h){ H = H || h; E = window.ChessEngine; if(o.v3d && mk3(box, o)) return true; stop3(); board(box, o); return false; }, _t: {guideLessons: function(){ return guideLessons(); }, load: function(fen){ E = window.ChessEngine; return game(fen); }, meets: meets, answers: function(st){ E = window.ChessEngine; return answers(st); }, tapAns: function(st){ E = window.ChessEngine; return tapAns(st); }, sqi: sqi, sqn: sqn, strip: strip, all: function(){ return all(); }, world: function(){ return world; }}};
})();
