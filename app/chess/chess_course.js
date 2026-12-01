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
    h += '<i class="' + k.join(" ") + '" data-q="' + i + '">' + (p ? '<b class="' + (p === p.toUpperCase() ? "w" : "k") + '">' + GLY[p.toUpperCase()] + '︎</b>' : '') + (o.dots && o.dots.indexOf(i) >= 0 ? '<u class="' + (p ? "cap" : "") + '"></u>' : '') +
      (ff === (o.flip ? 7 : 0) ? '<em class="rk">' + (8 - rr) + '</em>' : '') + (rr === (o.flip ? 0 : 7) ? '<em class="fl">' + "abcdefgh"[ff] + '</em>' : '') + '</i>'; }
  var ar = (o.ar || []).map(function(a){ var p0 = xy(a[0], o.flip, s), p1 = xy(a[1], o.flip, s); return '<line x1="' + p0[0] + '" y1="' + p0[1] + '" x2="' + p1[0] + '" y2="' + p1[1] + '"/>'; }).join("");
  box.innerHTML = '<div class="ccB" style="width:' + w + 'px;height:' + w + 'px;--s:' + s + 'px">' + h + (ar ? '<svg class="ccAr" width="' + w + '" height="' + w + '" viewBox="0 0 ' + w + ' ' + w + '"><defs><marker id="ccH" markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 z"/></marker></defs>' + ar + '</svg>' : '') + '</div>';
  if(o.onSq) box.querySelectorAll("[data-q]").forEach(function(el){ el.onclick = function(){ o.onSq(+el.getAttribute("data-q")); }; }); }
function xy(n, flip, s){ var i = typeof n === "number" ? n : sqi(n), r = i >> 3, f = i & 7; if(flip){ r = 7 - r; f = 7 - f; } return [f * s + s / 2, r * s + s / 2]; }

// ---------- 3D board (three.js, loaded with the chess page) ----------
function mk3(box, o){ var Tr = window.THREE; if(!Tr) return false; var w = boardW(); stop3();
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
  var loop = function(){ if(!three || !document.body.contains(R.domElement)){ stop3(); return; } R.render(sc, cam); labels(); three.raf = requestAnimationFrame(loop); };
  three = {R: R, o: o, paint: paint, raf: 0}; place(); paint(o); loop(); return true; }
function stop3(){ if(three){ cancelAnimationFrame(three.raf); try{ three.R.dispose(); }catch(e){} three = null; } }
function show(box, o){ var p = prog(); if(p.v3d && window.THREE){ if(three && box.contains(three.R.domElement)){ three.o = o; three.paint(o); } else if(!mk3(box, o)) board(box, o); } else { stop3(); board(box, o); } }

// ---------- home: the path ----------
function home(){ stop3(); var p = prog(), A = all(), hn = hearts(p), today = ymd(), dx = p.day.d === today ? p.day.xp : 0, firstOpen = -1; saveP(p);
  A.forEach(function(x, k){ if(firstOpen < 0 && !p.done[x.l.id]) firstOpen = k; });
  var OFF = [0, 46, 70, 46, 0, -46, -70, -46], h = '<div class="ccTop"><button class="chip" id="ccBack">‹</button><span class="ccSt">🔥 <b>' + streakN(p) + '</b></span><span class="ccSt">💎 <b>' + p.xp + '</b></span><span class="ccSt">❤️ <b>' + hn + '</b></span></div>' +
    '<div class="ccGoal"><div class="ccRing" style="--p:' + Math.min(100, Math.round(dx / p.goal * 100)) + '"><b>' + dx + '</b></div><div><b>' + L("Sasaran hari ini", "Today's goal") + '</b><div class="mut small">' + dx + ' / ' + p.goal + ' XP · ' + Object.keys(p.done).length + '/' + A.length + L(" pelajaran", " lessons") + '</div></div><button class="chip" id="ccGuide">📖 ' + L("Panduan", "Guide") + '</button></div>';
  var k = 0; C().ch.forEach(function(c, ci){ var dn = c.ls.filter(function(l){ return p.done[l.id]; }).length;
    h += '<div class="ccUnit" style="--c:' + c.col + '"><div><small>' + L("BAB ", "CHAPTER ") + (ci + 1) + '</small><b>' + c.ic + ' ' + esc(tx(c.t)) + '</b><span>' + esc(tx(c.d)) + '</span></div><em>' + dn + '/' + c.ls.length + '</em></div><div class="ccPath">';
    c.ls.forEach(function(l, li){ var st = p.done[l.id] ? "done" : k === firstOpen ? "cur" : k < firstOpen || firstOpen < 0 ? "done" : "lock";
      h += '<div class="ccRow" style="transform:translateX(' + OFF[li % 8] + 'px)"><button class="ccNode ' + st + '" style="--c:' + c.col + '" data-l="' + k + '">' + (st === "lock" ? "🔒" : l.ic) +
        (st === "cur" ? '<span class="ccBub">' + L("MULA", "START") + '</span>' : '') + (p.done[l.id] ? '<span class="ccStars">' + "⭐".repeat(p.done[l.id]) + '</span>' : '') + '</button><div class="ccNl">' + esc(tx(l.t)) + '</div></div>'; k++; });
    h += '</div>'; });
  root.innerHTML = '<div class="ccHome">' + h + '</div>';
  root.querySelector("#ccBack").onclick = function(){ onBack(); };
  root.querySelector("#ccGuide").onclick = function(){ if(window.ChessView && ChessView.guide) ChessView.guide(); };
  root.querySelectorAll("[data-l]").forEach(function(b){ b.onclick = function(){ var n = +b.getAttribute("data-l"); if(b.classList.contains("lock")){ H.toast(L("Habiskan pelajaran sebelum ini dahulu 🔒", "Finish the lessons before this one first 🔒")); return; }
    if(hearts(prog()) <= 0){ H.toast("💔 " + L("Tiada nyawa. Ulang pelajaran yang sudah siap untuk dapatkan nyawa, atau tunggu sebentar.", "No hearts left. Redo a finished lesson to earn one, or wait a little.")); if(!prog().done[A[n].l.id]) return; }
    lesson(A[n]); }; });
  var cur = root.querySelector(".ccNode.cur"); if(cur && cur.scrollIntoView) setTimeout(function(){ try{ cur.scrollIntoView({block: "center"}); }catch(e){} }, 60); }
function streakN(p){ var t = ymd(), y = ymd(new Date(Date.now() - 864e5)); return p.streak.d === t || p.streak.d === y ? p.streak.n : 0; }

// ---------- a lesson ----------
function lesson(x){ var Q = x.l.steps.map(function(s){ return {s: s, again: false}; }), i = 0, total = Q.length, right = 0, wrong = 0, xpGot = 0, replay = !!prog().done[x.l.id];
  var top = function(){ var hn = hearts(prog()); return '<div class="ccLTop"><button class="chip" id="ccX">✕</button><div class="ccBar"><i style="width:' + Math.round(Math.min(i, total) / total * 100) + '%;background:' + x.c.col + '"></i></div><span class="ccSt">❤️ <b>' + hn + '</b></span></div>'; };
  var tools = function(){ var p = prog(); return '<div class="ccTools"><button class="chip' + (p.v3d ? " on" : "") + '" id="cc3d">🧊 3D</button><button class="chip' + (p.info ? " on" : "") + '" id="ccInfo">ℹ️ ' + L("Info buah", "Piece info") + '</button></div>'; };
  var step = function(){ if(root) root.scrollTop = 0; if(i >= Q.length) return finish(); var q = Q[i], s = q.s, ans = null, sel = [], st = {g: s.fen || s.t === "line" ? game(s.fen) : null};
    root.innerHTML = top() + '<div class="ccStep"><div class="ccQ">' + (s.t === "card" ? '<small>' + L("BELAJAR", "LEARN") + '</small><b>' + esc(tx(s.h)) + '</b>' : '<small>' + ({tap: L("KETIK", "TAP"), move: L("LANGKAH", "MOVE"), mc: L("SOALAN", "QUESTION"), line: L("MAINKAN", "PLAY")}[s.t] || "") + (q.again ? ' · ' + L("cuba lagi", "try again") : '') + '</small><b>' + esc(tx(s.q)) + '</b>') + '</div>' +
      (s.t === "card" ? '<div class="ccCard">' + esc(tx(s.b)) + '</div>' : '') + (st.g ? '<div class="ccBd" id="ccBd"></div>' + tools() + '<div class="ccInf" id="ccInf"></div>' : '') + (s.t === "mc" ? '<div class="ccOpts">' + s.o.map(function(o, k){ return '<button class="ccOpt" data-o="' + k + '">' + esc(tx(o)) + '</button>'; }).join("") + '</div>' : '') +
      '</div><div class="ccFoot" id="ccFoot"><button class="ccGo" id="ccGo"' + (s.t === "card" ? '' : ' disabled') + '>' + (s.t === "card" ? L("TERUSKAN", "CONTINUE") : L("SEMAK", "CHECK")) + '</button></div>';
    root.querySelector("#ccX").onclick = function(){ if(confirm(L("Keluar dari pelajaran? Kemajuan pelajaran ini hilang.", "Quit the lesson? Progress in this lesson is lost."))){ stop3(); home(); } };
    var bd = root.querySelector("#ccBd"), inf = root.querySelector("#ccInf"), go = root.querySelector("#ccGo");
    var info = function(sq){ if(!prog().info || !st.g || !inf) return; var p = st.g.b[sq]; if(!p){ inf.innerHTML = ""; return; } var I = INFO[p.toLowerCase()];
      inf.innerHTML = '<div class="ccInfC"><b>' + GLY[p.toUpperCase()] + '︎ ' + esc(tx(I[0])) + '</b> · ' + L("nilai ", "worth ") + I[1] + '<div class="small">' + esc(tx(I[2])) + '</div></div>'; };
    var draw = function(extra){ if(!bd) return; var o = Object.assign({g: st.g, flip: s.t === "line" && s.you === "b" || (s.fen && / b /.test(s.fen) && s.t !== "card" && s.t !== "mc"), hl: (s.hl || []).map(sqi), ar: s.ar}, st.o || {}, extra || {}); o.info = prog().info; o.onSq = onSq; show(bd, o); };
    var onSq = function(sq){ info(sq);
      if(s.t === "tap" && !st.done){ var k = sel.indexOf(sq); if(k >= 0) sel.splice(k, 1); else sel.push(sq); st.o = {pick: sel.slice()}; go.disabled = !sel.length; draw(); return; }
      if((s.t === "move" || s.t === "line") && !st.done){ var g = st.g, p = g.b[sq];
        if(st.from != null){ var mv = movesFrom(g, st.from).filter(function(m){ return m.to === sq; })[0]; if(mv){ st.pick = mv; st.o = {sel: st.from, last: {from: st.from, to: sq}, dots: []}; draw(); if(s.t === "move"){ go.disabled = false; } else lineMove(mv); return; } }
        if(p && (p === p.toUpperCase() ? "w" : "b") === g.turn && (s.t !== "line" || g.turn === s.you)){ st.from = sq; st.pick = null; go.disabled = true; st.o = {sel: sq, dots: movesFrom(g, sq).map(function(m){ return m.to; })}; draw(); }
        return; } };
    var fb = function(ok, msg){ var foot = root.querySelector("#ccFoot"); st.done = true; if(ok){ right++; if(!q.again) xpGot += 2; } else { wrong++; var p = prog(); hearts(p); p.hearts.n = Math.max(0, p.hearts.n - 1); if(!p.hearts.t) p.hearts.t = Date.now(); saveP(p); if(!q.again) Q.push({s: s, again: true}); }
      try{ if(H.N && H.N.vibrate) H.N.vibrate(ok ? 15 : 60); }catch(e){}
      foot.className = "ccFoot " + (ok ? "good" : "bad"); foot.innerHTML = '<div class="ccFb"><b>' + (ok ? ["🎉 " + L("Hebat!", "Great!"), "✅ " + L("Betul!", "Correct!"), "🌟 " + L("Bagus sekali!", "Nicely done!")][right % 3] : "❌ " + L("Belum tepat", "Not quite")) + '</b>' + (msg ? '<div class="small">' + msg + '</div>' : '') + '</div><button class="ccGo" id="ccNx">' + L("TERUSKAN", "CONTINUE") + '</button>';
      foot.querySelector("#ccNx").onclick = function(){ i++; if(prog().hearts.n <= 0 && !replay && i < Q.length){ stop3(); H.toast("💔 " + L("Nyawa habis. Cuba lagi sebentar lagi.", "Out of hearts. Try again a little later.")); home(); return; } step(); }; };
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
    var b3 = root.querySelector("#cc3d"); if(b3) b3.onclick = function(){ var p = prog(); p.v3d = !p.v3d; saveP(p); b3.classList.toggle("on", p.v3d); if(!p.v3d) stop3(); draw(); };
    var bi = root.querySelector("#ccInfo"); if(bi) bi.onclick = function(){ var p = prog(); p.info = !p.info; saveP(p); bi.classList.toggle("on", p.info); if(!p.info && inf) inf.innerHTML = ""; else if(inf) inf.innerHTML = '<div class="ccInfC small">' + L("Ketik mana-mana buah untuk lihat nama, nilai dan cara ia bergerak.", "Tap any piece to see its name, value and how it moves.") + '</div>'; draw(); }; };
  var finish = function(){ stop3(); var p = prog(), acc = Math.round(right / Math.max(1, right + wrong) * 100), stars = wrong === 0 ? 3 : wrong <= 2 ? 2 : 1, t = ymd(), y = ymd(new Date(Date.now() - 864e5));
    var gain = xpGot + (replay ? 0 : 5); p.xp += gain; if(p.day.d !== t) p.day = {d: t, xp: 0}; p.day.xp += gain;
    if(p.streak.d !== t){ p.streak = {d: t, n: p.streak.d === y ? p.streak.n + 1 : 1}; }
    p.done[x.l.id] = Math.max(p.done[x.l.id] || 0, stars); if(replay){ hearts(p); p.hearts.n = Math.min(HMAX, p.hearts.n + 1); } saveP(p);
    var lastOfCh = x.li === x.c.ls.length - 1;
    root.innerHTML = '<div class="ccDone"><div class="ccBig">' + (lastOfCh ? "🏆" : "🎉") + '</div><h2>' + (lastOfCh ? L("Bab selesai!", "Chapter complete!") : L("Pelajaran selesai!", "Lesson complete!")) + '</h2><div class="ccStarsB">' + "⭐".repeat(stars) + '<span>' + "☆".repeat(3 - stars) + '</span></div>' +
      '<div class="ccRes"><div style="--c:#ffc800"><small>' + L("XP DIPEROLEH", "XP EARNED") + '</small><b>💎 ' + gain + '</b></div><div style="--c:#58cc02"><small>' + L("KETEPATAN", "ACCURACY") + '</small><b>🎯 ' + acc + '%</b></div><div style="--c:#ff9600"><small>' + L("STREAK", "STREAK") + '</small><b>🔥 ' + p.streak.n + '</b></div></div>' +
      (p.day.xp >= p.goal ? '<div class="ccGoalOk">✅ ' + L("Sasaran harian tercapai!", "Daily goal reached!") + '</div>' : '') +
      '<button class="ccGo" id="ccOk">' + L("TERUSKAN", "CONTINUE") + '</button></div>';
    root.querySelector("#ccOk").onclick = home; };
  step(); }

// 0.8.23 (owner: "Chess teruskan make it sticky at bottom, close gap floating"): the course runs in its own full-screen layer, so the
// CHECK / CONTINUE bar sits right at the bottom of the screen instead of floating above the app's bars
function open(el, helpers, opts){ H = helpers; en = !!H.en(); E = window.ChessEngine; onBack = opts && opts.back || function(){}; BW = 0; layerOff();
  root = document.createElement("div"); root.id = "ccLayer"; document.body.appendChild(root); home(); }
function layerOff(){ var x = document.getElementById("ccLayer"); if(x) x.remove(); }
function leave(){ stop3(); layerOff(); root = null; }
return {open: open, leave: leave, _t: {load: function(fen){ E = window.ChessEngine; return game(fen); }, meets: meets, answers: function(st){ E = window.ChessEngine; return answers(st); }, tapAns: function(st){ E = window.ChessEngine; return tapAns(st); }, sqi: sqi, sqn: sqn, strip: strip, all: function(){ return all(); }}};
})();
