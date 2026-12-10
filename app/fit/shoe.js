/* My Ihsan 0.8.52 (owner spec "Footwear app — complete feature specification"): Exercise › Travel › 👟 Footwear.
   Three parts on one glass page: ✨ Find (what to buy), 🦶 My feet (measure, foot type, sizes) and 👟 My shoes (wardrobe, today's pair,
   wear, care, repairs, returns, retire). Runs and rides (fit/run.js) carry the pair worn, so each pair's km comes from there.
   Every step gives a result at once; more questions only sharpen it ("soft" chips, never required).
   Sizes: Brannock foot-length formula (US = 3 × length in inches − 22; kids − 9.67), EU by Paris points, mm always shown: brand charts win.
   Foot photo: the 4 corners of an A4 sheet give a perspective map, so heel → toe and the widest points become millimetres.
   The photo stays in memory only and is never saved or sent.
   Storage ihsan_shoes {ppl:[{id,n,kid,sex,arch,toe,sock,meas:[{id,d,L:[len,wid],R:[len,wid],m,u}]}], cur, pairs:[…], wish:[…], find:{cat,ans,cond}, runDef:{run,ride}}
   FitShoe.view(box, H)   pure helpers on FitShoe._ for node tests. */
(function(root){
"use strict";
var H, L2, E, box0, KEY = "ihsan_shoes", ST = {tab: null, ask: false, more: false, open: null};
var SD = function(){ return root.ShoeData || {Q: {}, CATS: [], COND: [], CARE: [], MAT: [], CTX: []}; };

// ---------------- pure helpers ----------------
function r5(x){ return Math.round(x*2)/2; }
function sizesFor(mm, kid){ var inch = mm/25.4, eu = r5((mm+15)/6.667), jp = Math.round(mm/5)*5;
  if(kid){ var c = r5(3*inch-9.67); if(c >= 14) return {usK: "", usY: r5(c-13), uk: r5(c-13)-0.5 < 1 ? r5(c-1) : r5(c-13)-0.5, eu: eu, mm: jp, kid: true, young: true};
    return {usK: Math.max(0, c), uk: Math.max(0, r5(c-1)), eu: eu, mm: jp, kid: true}; }
  var m = r5(3*inch-22); return {usM: m, usW: m+1.5, uk: m-1, eu: eu, mm: jp}; }
// between sizes: the measured length ± its uncertainty lands on two half sizes
function sizeRange(mm, u, kid){ var a = sizesFor(mm-(u||0)/2, kid), b = sizesFor(mm+(u||0)/2, kid), m = sizesFor(mm, kid);
  return {mid: m, lo: a, hi: b, two: a.uk !== b.uk}; }
function widthClass(len, wid){ if(!len || !wid) return null; var r = wid/len;
  return {r: r, k: r < 0.355 ? "n" : r < 0.395 ? "s" : r < 0.415 ? "w" : "x"}; }
var WL = {n: ["Sempit", "Narrow", "B", "AA"], s: ["Standard", "Standard", "D", "B"], w: ["Lebar", "Wide", "2E", "D"], x: ["Sangat lebar", "Extra wide", "4E", "2E"]};
// a known pair → an estimate of foot length (F04)
function fromPair(sys, v, feel){ v = +v; if(!isFinite(v) || v <= 0) return null; var mm;
  if(sys === "EU") mm = v*6.667-15; else { var m = sys === "UK" ? v+1 : sys === "USW" ? v-1.5 : v; mm = (m+22)/3*25.4; }
  if(feel === "tight") mm += 4; else if(feel === "long") mm -= 5;
  return Math.round(mm); }
// homography: 4 image points → a w × h rectangle (mm)
function solve(A, b){ var n = b.length, i, j, k, M = A.map(function(r, x){ return r.concat([b[x]]); });
  for(i = 0; i < n; i++){ var p = i; for(j = i+1; j < n; j++) if(Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; var t = M[i]; M[i] = M[p]; M[p] = t;
    if(Math.abs(M[i][i]) < 1e-12) return null;
    for(j = i+1; j < n; j++){ var f = M[j][i]/M[i][i]; for(k = i; k <= n; k++) M[j][k] -= f*M[i][k]; } }
  var x = []; for(i = n-1; i >= 0; i--){ var s = M[i][n]; for(j = i+1; j < n; j++) s -= M[i][j]*x[j]; x[i] = s/M[i][i]; } return x; }
function order4(c){ var cx = 0, cy = 0; c.forEach(function(p){ cx += p[0]/4; cy += p[1]/4; });
  var s = c.slice().sort(function(a, b){ return Math.atan2(a[1]-cy, a[0]-cx)-Math.atan2(b[1]-cy, b[0]-cx); });
  var k = 0; s.forEach(function(p, i){ if(p[0]+p[1] < s[k][0]+s[k][1]) k = i; }); return s.slice(k).concat(s.slice(0, k)); }
function homog(src, w, h){ var d = [[0, 0], [w, 0], [w, h], [0, h]], A = [], b = [];
  for(var i = 0; i < 4; i++){ var x = src[i][0], y = src[i][1], u = d[i][0], v = d[i][1];
    A.push([x, y, 1, 0, 0, 0, -u*x, -u*y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v*x, -v*y]); b.push(v); }
  var p = solve(A, b); if(!p) return null;
  return function(q){ var z = p[6]*q[0]+p[7]*q[1]+1; return [(p[0]*q[0]+p[1]*q[1]+p[2])/z, (p[3]*q[0]+p[4]*q[1]+p[5])/z]; }; }
// corners (any order) + heel, toe, two width points → {len, wid} mm on A4 (210 × 297)
function measure(corners, heel, toe, w1, w2){ var c = order4(corners), e = function(a, b){ return Math.hypot(a[0]-b[0], a[1]-b[1]); };
  var long = e(c[0], c[1])+e(c[2], c[3]) >= e(c[1], c[2])+e(c[3], c[0]), M = homog(c, long ? 297 : 210, long ? 210 : 297); if(!M) return null;
  return {len: Math.round(e(M(heel), M(toe))), wid: Math.round(e(M(w1), M(w2)))}; }
function ymd(d){ d = d || new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2, "0")+"-"+String(d.getDate()).padStart(2, "0"); }
// wear days: days logged by hand plus days of runs with this pair, each day once (O03)
function wearDays(p, runs){ var s = {}; (p.wear||[]).forEach(function(d){ s[d] = 1; }); (runs||[]).forEach(function(r){ if(r.shoe === p.id) s[ymd(new Date(r.t0))] = 1; }); return Object.keys(s).length; }
function pairKm(p, runs){ var m = 0; (runs||[]).forEach(function(r){ if(r.shoe === p.id) m += r.dist||0; }); return m/1000; }
function cpw(p, runs){ var w = wearDays(p, runs); return p.price > 0 && w > 0 ? p.price/w : null; }
// the smallest set of pairs that covers the chosen activities (O08)
function packSet(pairs, need, ctxOf){ var left = need.slice(), out = [];
  while(left.length){ var best = null, bc = []; pairs.forEach(function(p){ if(out.indexOf(p) >= 0) return; var c = left.filter(function(n){ return ctxOf(p).indexOf(n) >= 0; }); if(c.length > bc.length){ best = p; bc = c; } });
    if(!best) break; out.push(best); left = left.filter(function(n){ return bc.indexOf(n) < 0; }); }
  return {pairs: out, missing: left}; }
var LACE = {3: 80, 4: 90, 5: 110, 6: 120, 7: 140, 8: 160, 9: 180, 10: 200};
// the result for a use + answers + conditions + feet (D01, F06): {type, look, skip, q, asked, total}
function build(catId, ans, cond, foot){ var D = SD(), c = D.CATS.filter(function(x){ return x[0] === catId; })[0]; if(!c) return null; ans = ans || {}; cond = cond || [];
  var o = {cat: c, type: c[6], look: c[7].slice(), skip: c[8].slice(), q: [c[9]], asked: 0, total: c[5].length, next: null};
  c[5].forEach(function(qid){ var q = D.Q[qid], v = ans[qid]; if(!q) return; if(v == null){ if(!o.next) o.next = qid; return; } o.asked++;
    var op = q.o.filter(function(x){ return x[0] === v; })[0]; if(!op) return; var f = op[4]||{};
    if(f.t) o.type = f.t; if(f.L) o.look = f.L.concat(o.look); if(f.S) o.skip = o.skip.concat(f.S); if(f.q) o.q.unshift(f.q); });
  D.COND.forEach(function(x){ if(cond.indexOf(x[0]) < 0) return; var f = x[4]; if(f.L) o.look = o.look.concat(f.L); if(f.S) o.skip = o.skip.concat(f.S); if(f.q) o.q.unshift(f.q); });
  if(foot){ var wc = foot.wc;
    if(wc && (wc.k === "w" || wc.k === "x")){ o.look.unshift(["Versi lebar ("+WL[wc.k][2]+" lelaki / "+WL[wc.k][3]+" wanita) atau jenama dengan acuan lebar", "A wide version ("+WL[wc.k][2]+" men / "+WL[wc.k][3]+" women) or a brand with wide lasts"]); o.q.unshift("wide"); }
    if(wc && wc.k === "n") o.look.unshift(["Versi sempit, atau tali yang boleh diketatkan", "A narrow version, or lacing that cinches"]);
    if(foot.toe === "greek") o.look.push(["Jari kedua lebih panjang: ukur dari jari itu, mungkin perlu setengah saiz lagi", "Your second toe is longer: measure to it; you may need half a size more"]);
    if(foot.toe === "square") o.look.push(["Ruang jari lebar dan bersegi", "A wide, square toe box"]);
    if(foot.toe === "egypt") o.look.push(["Ruang jari ikut bentuk kaki, bukan runcing", "A foot-shaped toe box, not pointed"]);
    if(catId === "run" && foot.arch === "low") o.look.push(["Lengkung rendah: cuba kasut 'stability' dan kasut neutral bertapak lebar, pilih yang terasa stabil", "Low arches: try a stability shoe and a wide-based neutral shoe, keep the one that feels steady"]);
    if(catId === "run" && foot.arch === "high") o.look.push(["Lengkung tinggi: kasut neutral berkusyen lembut", "High arches: a neutral shoe with soft cushioning"]);
    if(foot.diff >= 5) o.look.push(["Kaki berbeza "+foot.diff+" mm: ikut kaki yang lebih panjang; pad lidah atau insole nipis untuk kaki satu lagi", "Feet differ by "+foot.diff+" mm: fit the longer foot; a tongue pad or thin insole for the other"]); }
  return o; }
// foot summary for a person: the latest measurement, longer and wider foot
function footOf(p){ if(!p) return null; var ms = p.meas||[], m = ms[ms.length-1]; if(!m) return null;
  var lastOf = function(k){ for(var i = ms.length-1; i >= 0; i--) if((ms[i][k]||[])[0]) return ms[i]; return null; }, mL = lastOf("L"), mR = lastOf("R"), L = mL ? mL.L : [], R = mR ? mR.R : [];
  m = {d: m.d, m: m.m, u: Math.max(mL ? mL.u||3 : 0, mR ? mR.u||3 : 0) || m.u, L: L, R: R, wh: m.wh};
  var len = Math.max(L[0]||0, R[0]||0), wid = Math.max(L[1]||0, R[1]||0);
  return {m: m, len: len, wid: wid, u: m.u||3, wc: widthClass(len, wid) || (m.wh ? {k: m.wh} : null), diff: L[0] && R[0] ? Math.abs(L[0]-R[0]) : 0, arch: p.arch, toe: p.toe, kid: !!p.kid, sex: p.sex}; }

// ---------------- store ----------------
function ld(){ var d = H.load(KEY, null) || {}; if(!d.ppl || !d.ppl.length) d.ppl = [{id: "me", n: "", meas: []}]; d.pairs = d.pairs || []; d.wish = d.wish || []; d.find = d.find || {ans: {}, cond: []};
  d.find.ans = d.find.ans || {}; d.find.cond = d.find.cond || []; d.runDef = d.runDef || {}; if(!d.ppl.some(function(p){ return p.id === d.cur; })) d.cur = d.ppl[0].id; return d; }
function sv(d){ H.save(KEY, d); }
function uid(p){ return (p||"s")+Date.now().toString(36)+Math.random().toString(36).slice(2, 5); }
function runs(){ return H.load("ihsan_runs", []) || []; }
function person(d){ return d.ppl.filter(function(p){ return p.id === d.cur; })[0] || d.ppl[0]; }
function pName(p){ return p.n || (p.id === "me" ? L2("Saya", "Me") : L2("Ahli", "Member")); }
function T(x){ return x ? L2(x[0], x[1]) : ""; }
function catOf(id){ return SD().CATS.filter(function(c){ return c[0] === id; })[0]; }
function ctxOf(p){ return SD().CTX.filter(function(x){ return x[4].indexOf(p.cat) >= 0; }).map(function(x){ return x[0]; }).concat(p.ctx||[]); }
function active(d){ return d.pairs.filter(function(p){ return !p.st || p.st === "on"; }); }
function sizeTxt(s, sex){ if(!s) return ""; if(s.kid) return s.young ? "US "+s.usY+"Y · UK "+s.uk+" · EU "+s.eu : "US "+s.usK+"C · UK "+s.uk+" · EU "+s.eu;
  return "UK "+s.uk+" · "+(sex === "f" ? "US W "+s.usW : sex === "m" ? "US M "+s.usM : "US M "+s.usM+" / W "+s.usW)+" · EU "+s.eu; }
function money(x){ return "RM"+(Math.round(x*100)/100).toFixed(x < 10 ? 2 : 0); }

// ---------------- page ----------------
function view(box, h){ H = h; L2 = h.L2x; E = h.esc; box0 = box;
  if(!document.getElementById("shoeCss")){ var lk = document.createElement("link"); lk.id = "shoeCss"; lk.rel = "stylesheet"; lk.href = "fit/shoe.css"; document.head.appendChild(lk); }
  var d = ld(); if(!ST.tab) ST.tab = d.pairs.length ? "mine" : "find"; draw(); }
function draw(){ if(!box0 || !document.body.contains(box0)) return; var d = ld(), v = document.getElementById("view"), y = v ? v.scrollTop : 0;
  var seg = [["find", "✨", "Cari", "Find"], ["feet", "🦶", "Kaki saya", "My feet"], ["mine", "👟", "Kasut saya", "My shoes"]];
  box0.innerHTML = '<div class="shz"><div class="shzHead"><h2>👟 '+L2("Kasut", "Footwear")+'</h2><span class="mut small">'+L2("Cari, padankan dan jaga", "Find, fit and look after")+'</span></div>'+
    '<div class="shzSeg" role="tablist">'+seg.map(function(s){ return '<button role="tab" aria-selected="'+(ST.tab === s[0])+'" class="'+(ST.tab === s[0] ? "on" : "")+'" data-shtab="'+s[0]+'"><span>'+s[1]+'</span>'+L2(s[2], s[3])+'</button>'; }).join("")+'</div>'+
    '<div id="shzB">'+(ST.tab === "feet" ? feetHtml(d) : ST.tab === "mine" ? mineHtml(d) : findHtml(d))+'</div></div>';
  bind(d); if(v) v.scrollTop = y; var rw = box0.querySelector("#shRow"), on = rw && rw.querySelector(".on"); if(on) rw.scrollLeft = Math.max(0, on.offsetLeft-rw.clientWidth/2+on.clientWidth/2+(ST.rowX != null ? 0 : 0)); if(rw) rw.onscroll = function(){ ST.rowX = rw.scrollLeft; }; }
function go(tab){ ST.tab = tab; ST.ask = false; draw(); var v = document.getElementById("view"); if(v) v.scrollTop = 0; }

// ---------------- ✨ Find ----------------
function findHtml(d){ var D = SD(), f = d.find, foot = footOf(person(d)), sel = f.cat, o = sel ? build(sel, f.ans, f.cond, foot) : null;
  var tile = function(c){ return '<button class="shzTile'+(sel === c[0] ? " on" : "")+'" data-shcat="'+c[0]+'">'+art(c[0])+'<span class="shzTn">'+E(L2(c[2], c[3]))+'</span></button>'; };
  var main = D.CATS.filter(function(c){ return c[4]; }), more = D.CATS.filter(function(c){ return !c[4]; }), selMore = more.some(function(c){ return c[0] === sel; });
  // once a use is chosen the tiles fold into one sideways row, so the result is on screen at once
  // 0.8.59 (owner "Make the shoes can drop down and see all shoes"): ▾ opens every kind as a grid; picking one folds it back
  var h = '<div class="shzG"><div class="shzRow"><div class="shzQ">'+L2("Untuk apa?", "What are they for?")+'</div>'+'<button class="shzPill sm" id="shAll" aria-expanded="'+(!!ST.all)+'">'+(ST.all ? '▴ '+L2("Tutup", "Close") : '▾ '+L2("Semua "+D.CATS.length, "All "+D.CATS.length))+'</button></div>'+
    (sel ? (ST.all ? '<div class="shzTiles" id="shGrid">'+D.CATS.map(tile).join("")+'</div>' : '<div class="shzTiles row" id="shRow">'+D.CATS.map(tile).join("")+'</div>') : '<div class="shzTiles">'+main.map(tile).join("")+
    (ST.more || ST.all ? '<span id="shGrid" style="display:contents">'+more.map(tile).join("")+'</span>' : '<button class="shzTile soft" id="shMore"><span class="shzBig">⋯</span><span class="shzTn">'+L2("Lagi "+more.length, more.length+" more")+'</span></button>')+'</div>')+
    (sel ? '<div class="shzConds">'+D.COND.map(function(c){ var on = f.cond.indexOf(c[0]) >= 0; return '<button class="shzPill'+(on ? " on" : "")+'" data-shcond="'+c[0]+'">'+c[1]+' '+E(L2(c[2], c[3]))+'</button>'; }).join("")+'</div>' : '')+'</div>';
  if(!o){ var s = d.wish.length; h += '<div class="shzHint">'+L2("Pilih satu untuk terus dapat cadangan. Soalan lanjut hanya jika anda mahu.", "Pick one for an instant suggestion. More questions only if you want them.")+'</div>';
    h += toolsHtml(d, s); return h; }
  // the result first, refining after it
  var sz = foot && foot.len ? sizeRange(foot.len, foot.u, foot.kid) : null;
  h += '<div class="shzG shzRes"><div class="shzResT"><button class="shzArt" data-sh3m="'+o.cat[0]+'" aria-label="'+E(L2("Lihat kasut dalam 3D", "See the shoe in 3D"))+'">'+art(o.cat[0], "big")+'<span class="shzArt3">🧊 3D</span></button><div><div class="shzK">'+L2("Cadangan anda", "Your match")+'</div><b>'+E(T(o.type))+'</b><button class="shzPill sm s3Go" data-sh3d="'+o.cat[0]+'">🔍 '+L2("Lihat di dalam (3D)", "See inside (3D)")+'</button></div></div>'+
    (sz ? '<div class="shzSize"><b>'+(sz.two ? E(sizeTxt(sz.lo, foot.sex).split(" · ")[0])+' '+L2("atau", "or")+' '+E(sizeTxt(sz.hi, foot.sex).split(" · ")[0]) : E(sizeTxt(sz.mid, foot.sex).split(" · ")[0]))+'</b><span>'+E(sizeTxt(sz.mid, foot.sex).split(" · ").slice(1).join(" · "))+' · '+foot.len+' mm'+(foot.wc && WL[foot.wc.k] ? ' · '+E(L2(WL[foot.wc.k][0], WL[foot.wc.k][1])) : '')+'</span>'+(sz.two ? '<i>'+L2("Di antara saiz: cuba kedua-duanya", "Between sizes: try both")+'</i>' : '')+'</div>'
      : '<button class="shzSoft" data-shgo="feet">📏 '+L2("Tambah saiz kaki untuk saiz yang tepat", "Add your foot size for an exact size")+' ›</button>')+
    '<div class="shzList"><div class="shzK">'+L2("Cari", "Look for")+'</div>'+o.look.slice(0, ST.full ? 99 : 5).map(function(x){ return '<div class="shzLi ok">'+E(T(x))+'</div>'; }).join("")+
    (o.skip.length ? '<div class="shzK" style="margin-top:6px">'+L2("Elakkan", "Skip")+'</div>'+o.skip.slice(0, ST.full ? 99 : 2).map(function(x){ return '<div class="shzLi no">'+E(T(x))+'</div>'; }).join("") : '')+
    (o.look.length > 5 || o.skip.length > 2 ? '<button class="shzLink" id="shFull">'+(ST.full ? L2("Kurangkan", "Show less") : L2("Semua butiran", "All details"))+'</button>' : '')+'</div>'+
    '<div class="shzAct"><button class="btn gold" id="shShop">🛍 '+L2("Cari di kedai", "Shop")+'</button><button class="btn alt" id="shSave">♡ '+L2("Simpan", "Save")+'</button><button class="btn alt" id="shAi">✨ AI</button></div>'+
    '<div id="shAiOut"></div></div>';
  // soft refine: one question at a time, never required
  var left = o.total-o.asked;
  if(o.next && ST.ask){ var q = D.Q[o.next];
    h += '<div class="shzG shzAsk"><div class="shzQ">'+E(T(q.t))+'<span class="shzDots">'+dots(o.asked, o.total)+'</span></div><div class="shzOpts">'+q.o.map(function(x){ return '<button class="shzPill" data-shans="'+o.next+'" data-v="'+x[0]+'">'+x[1]+' '+E(L2(x[2], x[3]))+'</button>'; }).join("")+'</div>'+
      '<div class="shzRow"><button class="shzLink" data-shskip="'+o.next+'">'+L2("Langkau", "Skip")+'</button><button class="shzLink" id="shDone">'+L2("Cukup", "That's enough")+'</button></div></div>'; }
  else if(left > 0) h += '<button class="shzSoft" id="shAsk">🎯 '+L2(left+" soalan pantas boleh menajamkan cadangan ini", left+" quick question"+(left > 1 ? "s" : "")+" can sharpen this")+' <span class="shzDots">'+dots(o.asked, o.total)+'</span></button>';
  else h += '<div class="shzHint">✓ '+L2("Semua soalan dijawab.", "All questions answered.")+' <button class="shzLink" id="shReset">'+L2("Ubah jawapan", "Change answers")+'</button></div>';
  if(o.asked && !(o.next && ST.ask)) h += '<div class="shzChips">'+Object.keys(f.ans).filter(function(k){ return o.cat[5].indexOf(k) >= 0; }).map(function(k){ var q = D.Q[k], op = q && q.o.filter(function(x){ return x[0] === f.ans[k]; })[0]; return op ? '<button class="shzPill sm" data-shunset="'+k+'">'+op[1]+' '+E(L2(op[2], op[3]))+' ✕</button>' : ''; }).join("")+'</div>';
  h += toolsHtml(d, d.wish.length); return h; }
function dots(a, n){ var s = ""; for(var i = 0; i < n; i++) s += '<i class="'+(i < a ? "on" : "")+'"></i>'; return s; }
function toolsHtml(d, nw){ var n = d.wish.length+active(d).length;
  return '<div class="shzTools"><button class="shzPill" id="shPhoto">📷 '+L2("Cari dengan gambar", "Find by photo")+'</button>'+
    (nw ? '<button class="shzPill" id="shWish">♡ '+L2("Disimpan", "Saved")+' '+nw+'</button>' : '')+
    (n >= 2 ? '<button class="shzPill" id="shCmp">⚖️ '+L2("Banding", "Compare")+'</button>' : '')+
    '<button class="shzPill" id="shMat">🧵 '+L2("Bahan & binaan", "Materials")+'</button><button class="shzPill" id="shBrief">✏️ '+L2("Reka sendiri", "Custom design")+'</button></div>'; }
function query(d){ var f = d.find, foot = footOf(person(d)), o = build(f.cat, f.ans, f.cond, foot); if(!o) return "";
  var w = o.q.slice(0, 3).join(" "); if(foot && foot.sex === "f") w += " women"; else if(foot && foot.sex === "m") w += " men"; if(foot && foot.kid) w = "kids "+w;
  var c = f.ans.col; if(c && ["black", "white", "brown"].indexOf(c) >= 0 && w.indexOf(c) < 0) w = c+" "+w; return w.replace(/\s+/g, " ").trim(); }
function shopSheet(q){ var shops = [["Shopee", "https://shopee.com.my/search?keyword="], ["Lazada", "https://www.lazada.com.my/catalog/?q="], ["Zalora", "https://www.zalora.com.my/search?q="], ["Google", "https://www.google.com/search?tbm=shop&q="]];
  var ov = H.showSheet("🛍 "+L2("Cari di kedai", "Shop"), '<div class="shz"><div class="shzG"><div class="shzK">'+L2("Carian", "Search")+'</div><input class="shzIn" id="shQ" value="'+E(q)+'">'+
    '<div class="shzShops">'+shops.map(function(s){ return '<button class="btn alt" data-shop="'+s[1]+'">'+s[0]+' ›</button>'; }).join("")+'</div>'+
    '<button class="btn alt full" id="shNear" style="margin-top:8px">📍 '+L2("Kedai kasut berdekatan (cuba dahulu)", "Shoe shops nearby (try first)")+'</button>'+
    '<div class="mut tiny" style="margin-top:8px">'+L2("My Ihsan tidak menyemak stok atau harga. Pastikan saiz, lebar dan model yang tepat pada halaman penjual, dan semak syarat pemulangan.", "My Ihsan doesn't check stock or prices. Confirm the exact size, width and model on the seller's page, and check the return terms.")+'</div></div></div>');
  ov.querySelectorAll("[data-shop]").forEach(function(b){ b.onclick = function(){ H.N.openUrl(b.getAttribute("data-shop")+encodeURIComponent(ov.querySelector("#shQ").value)); }; });
  ov.querySelector("#shNear").onclick = function(){ H.N.openUrl("https://www.google.com/maps/search/"+encodeURIComponent("shoe store")); }; }
function aiAsk(d){ var out = box0.querySelector("#shAiOut"), f = d.find, p = person(d), foot = footOf(p), o = build(f.cat, f.ans, f.cond, foot); if(!out || !o || !H.ai) return;
  out.innerHTML = '<div class="shzAi mut small">✨ '+L2("Mencari model…", "Finding models…")+'</div>';
  var sz = foot && foot.len ? sizeRange(foot.len, foot.u, foot.kid) : null, Dd = SD();
  var facts = ["Use: "+o.cat[3]+" — "+o.type[1], "Answers: "+Object.keys(f.ans).map(function(k){ var q = Dd.Q[k], op = q && q.o.filter(function(x){ return x[0] === f.ans[k]; })[0]; return op ? q.t[1]+" "+op[3] : ""; }).filter(Boolean).join("; "),
    "Conditions: "+(f.cond.join(", ")||"none"), foot ? "Foot: length "+foot.len+" mm ±"+foot.u+(foot.wid ? ", width "+foot.wid+" mm" : "")+(foot.wc ? " ("+WL[foot.wc.k][1]+")" : "")+(foot.arch ? ", arch "+foot.arch : "")+(foot.toe ? ", toe shape "+foot.toe : "")+(foot.kid ? ", child" : "")+(sz ? ", general-chart size "+sizeTxt(sz.mid, foot.sex) : "") : "Foot: not measured",
    "Owned pairs that fit: "+active(d).filter(function(x){ return x.fitL === "ok" || x.fitR === "ok"; }).map(function(x){ return [x.brand, x.model, x.sys, x.size].filter(Boolean).join(" "); }).join("; ")];
  var msgs = [{role: "system", content: "You are a careful footwear fitting assistant for shoppers in Malaysia. Suggest 3 specific current shoe models (brand + model) that match the facts, each with: why it fits, the size and width to try (say to check the brand's own foot-length chart), an approximate RM price range, and one trade-off. Do not invent measurements or certifications; say when you are unsure or when a model may be discontinued. Do not diagnose medical conditions. Plain text, short. Answer in "+(H.en && H.en() ? "English" : "Bahasa Melayu")+"."},
    {role: "user", content: facts.join("\n")}];
  H.ai(msgs).then(function(t){ if(!document.body.contains(out)) return; out.innerHTML = '<div class="shzAi">'+fmt(t)+'<div class="mut tiny">'+L2("Cadangan AI: sahkan model, saiz dan harga di kedai.", "AI suggestions: confirm the model, size and price with the seller.")+'</div></div>'; },
    function(e){ if(document.body.contains(out)) out.innerHTML = '<div class="shzAi mut small">'+E(String(e && e.message || e))+'</div>'; }); }
function fmt(t){ return E(String(t||"")).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/^#+\s*(.*)$/gm, "<b>$1</b>").replace(/\n/g, "<br>"); }
function photoFind(){ if(!root.ibPickImage || !H.ai){ H.toast(L2("Tidak tersedia", "Not available")); return; }
  root.ibPickImage("ask", 1000, function(url){ var ov = H.showSheet("📷 "+L2("Cari dengan gambar", "Find by photo"), '<div class="shz"><div class="shzG"><img class="shzPh" src="'+url+'" alt=""><div id="shPf" class="mut small">✨ '+L2("Mengenal pasti…", "Identifying…")+'</div></div></div>');
    var msgs = [{role: "system", content: "Identify the shoe in the photo for a shopper: category, silhouette, toe shape, closure, likely materials, colours, and the brand/model only if clearly visible (say 'likely' or 'unsure'; visual resemblance does not prove authenticity or the exact model). Then give one line starting SEARCH: with a short shopping search phrase in English. Answer in "+(H.en && H.en() ? "English" : "Bahasa Melayu")+", short."},
      {role: "user", content: [{type: "text", text: "What shoe is this?"}, {type: "image_url", image_url: {url: url}}]}];
    H.ai(msgs).then(function(t){ var b = ov.querySelector("#shPf"); if(!b) return; var m = /SEARCH:\s*(.+)/i.exec(t||""), q = m ? m[1].trim() : "";
      b.innerHTML = '<div class="shzAi">'+fmt(String(t).replace(/SEARCH:.*$/im, ""))+'</div>'+(q ? '<button class="btn gold full" id="shPfS">🛍 '+L2("Cari serupa", "Shop similar")+': '+E(q)+'</button>' : '');
      var s = b.querySelector("#shPfS"); if(s) s.onclick = function(){ H.closeOverlay(); shopSheet(q); }; },
      function(e){ var b = ov.querySelector("#shPf"); if(b) b.textContent = String(e && e.message || e); }); }); }
// 0.8.58 (owner "Do all"): 🧊 the whole shoe in 3D (fit/shoe_model3d.js, same model as the drawing); drag to turn
function model3d(cat){ var c = catOf(cat) || catOf("walk"), go_ = function(){
    var ov = H.showSheet("🧊 "+E(L2(c[2], c[3])), '<div class="shz"><div class="shzM3" id="shM3"></div><div class="shzK" style="text-align:center">'+L2("Seret untuk pusing", "Drag to turn")+'</div><button class="btn gold full" data-sh3d="'+c[0]+'">🔍 '+L2("Lihat di dalam (3D)", "See inside (3D)")+'</button></div>');
    try{ root.ShoeModel3D.mount(ov.querySelector("#shM3"), c[0]); }catch(e){ console.error(e); ov.querySelector("#shM3").innerHTML = '<div class="mut small">'+L2("3D tidak dapat dibuka", "3D could not open")+'</div>'; }
    ov.querySelector("[data-sh3d]").onclick = function(){ H.closeOverlay(); setTimeout(function(){ inside(c[0]); }, 60); }; };
  if(root.ShoeModel3D && root.THREE) go_(); else H.loadJs((root.THREE ? [] : ["hajj/three.min.js"]).concat(root.ShoeModel3D ? [] : ["fit/shoe_model3d.js"]), go_, function(){ H.toast(L2("3D tidak dapat dimuatkan", "3D could not load")); }); }
// 🔍 the exploded 3D view (fit/shoe3d.js, three.js) loads on first use
function inside(cat){ var go_ = function(){ try{ root.ShoeInside.open(H, cat || "walk"); }catch(e){ console.error(e); H.toast(L2("3D tidak dapat dibuka", "3D could not open")); } };
  if(root.ShoeInside && root.ShoeModel3D && root.THREE) go_(); else H.loadJs((root.THREE ? [] : ["hajj/three.min.js"]).concat(root.ShoeModel3D ? [] : ["fit/shoe_model3d.js"]).concat(root.ShoeInside ? [] : ["fit/shoe3d.js"]), go_, function(){ H.toast(L2("3D tidak dapat dimuatkan", "3D could not load")); }); }
function matSheet(){ var D = SD();
  var ov = H.showSheet("🧵 "+L2("Bahan & binaan", "Materials & construction"), '<div class="shz"><button class="btn gold full" data-sh3d="'+(ld().find.cat || "walk")+'">🔍 '+L2("Lihat setiap bahagian dalam 3D", "See every part in 3D")+'</button>'+D.MAT.map(function(s){ return '<div class="shzG"><div class="shzK">'+E(L2(s[0], s[1]))+'</div>'+s[2].map(function(x){ return '<div class="shzLi"><b>'+E(L2(x[0], x[1]))+'</b> · '+E(L2(x[2], x[3]))+'</div>'; }).join("")+'</div>'; }).join("")+
    '<div class="mut tiny">'+L2("Jika halaman produk tidak menyatakannya, anggap 'tidak dinyatakan', bukan 'tiada'.", "If a product page doesn't state it, treat it as 'unspecified', not 'none'.")+'</div></div>');
  ov.querySelector("[data-sh3d]").onclick = function(){ var c = this.getAttribute("data-sh3d"); H.closeOverlay(); setTimeout(function(){ inside(c); }, 60); }; }
function briefSheet(d, w){ w = w || {};
  var ov = H.showSheet("✏️ "+L2("Reka sendiri", "Custom design brief"), '<div class="shz"><div class="shzG">'+
    [["sh", L2("Bentuk", "Shape"), L2("cth. loafer, hujung bulat", "e.g. loafer, round toe")], ["mat", L2("Bahan", "Material"), L2("cth. kulit coklat", "e.g. brown leather")], ["col", L2("Warna", "Colours"), ""], ["cl", L2("Ikatan", "Closure"), L2("cth. tali, slip-on", "e.g. laces, slip-on")], ["nt", L2("Nota", "Notes"), ""]].map(function(f){ return '<label class="shzLab">'+f[1]+'<input class="shzIn" data-bf="'+f[0]+'" placeholder="'+E(f[2])+'" value="'+E((w.br||{})[f[0]]||"")+'"></label>'; }).join("")+
    '<div class="shzAct"><button class="btn gold" id="bfSave">♡ '+L2("Simpan", "Save")+'</button><button class="btn alt" id="bfShare">📤 '+L2("Kongsi dengan tukang kasut", "Share with a shoemaker")+'</button></div></div></div>');
  var get = function(){ var b = {}; ov.querySelectorAll("[data-bf]").forEach(function(i){ b[i.getAttribute("data-bf")] = i.value.trim(); }); return b; };
  ov.querySelector("#bfSave").onclick = function(){ var b = get(), d2 = ld(); if(w.id) d2.wish = d2.wish.filter(function(x){ return x.id !== w.id; }); d2.wish.push({id: w.id || uid("w"), br: b, list: "brief", d: ymd(), t: b.sh || L2("Reka sendiri", "Custom design")}); sv(d2); H.closeOverlay(); H.toast("♡ "+L2("Disimpan", "Saved")); draw(); };
  ov.querySelector("#bfShare").onclick = function(){ var b = get(), f = footOf(person(ld())), t = "✏️ "+L2("Reka bentuk kasut", "Shoe design")+"\n"+[["sh", "Shape"], ["mat", "Material"], ["col", "Colours"], ["cl", "Closure"], ["nt", "Notes"]].map(function(k){ return b[k[0]] ? k[1]+": "+b[k[0]] : ""; }).filter(Boolean).join("\n")+(f && f.len ? "\nFoot: L "+(f.m.L||[])[0]+"×"+((f.m.L||[])[1]||"?")+" mm, R "+(f.m.R||[])[0]+"×"+((f.m.R||[])[1]||"?")+" mm" : "");
    share(t); }; }
function share(t){ if(root.Native && H.N.shareText) H.N.shareText(t); else if(navigator.share) navigator.share({text: t}).catch(function(){}); else if(navigator.clipboard) navigator.clipboard.writeText(t).then(function(){ H.toast(L2("Disalin", "Copied")); }); }
var LISTS = [["next", "🛒", "Pasangan seterusnya", "Next pair"], ["school", "🎒", "Sekolah penggal depan", "School next term"], ["event", "💍", "Majlis", "Event"], ["brief", "✏️", "Reka sendiri", "Custom designs"]];
function saveSheet(d){ var f = d.find, o = build(f.cat, f.ans, f.cond, footOf(person(d))); if(!o) return;
  var ov = H.showSheet("♡ "+L2("Simpan ke senarai", "Save to a list"), '<div class="shz"><div class="shzOpts">'+LISTS.slice(0, 3).map(function(l){ return '<button class="shzPill" data-wl="'+l[0]+'">'+l[1]+' '+E(L2(l[2], l[3]))+'</button>'; }).join("")+'</div>'+
    '<label class="shzLab">'+L2("Harga sasaran (RM, pilihan)", "Target price (RM, optional)")+'<input class="shzIn" id="wlP" inputmode="decimal"></label></div>');
  ov.querySelectorAll("[data-wl]").forEach(function(b){ b.onclick = function(){ var d2 = ld(), foot = footOf(person(d2)), sz = foot && foot.len ? sizeTxt(sizesFor(foot.len, foot.kid), foot.sex) : "";
    d2.wish.push({id: uid("w"), list: b.getAttribute("data-wl"), d: ymd(), cat: f.cat, ans: JSON.parse(JSON.stringify(f.ans)), cond: f.cond.slice(), t: T(o.type), sz: sz, w: foot && foot.wc ? foot.wc.k : "", q: query(d2), pt: +(ov.querySelector("#wlP").value||0) || 0, pp: d2.cur});
    sv(d2); H.closeOverlay(); H.toast("♡ "+L2("Disimpan", "Saved")); draw(); }; }); }
function wishSheet(){ var d = ld();
  var ov = H.showSheet("♡ "+L2("Disimpan", "Saved"), '<div class="shz">'+LISTS.map(function(l){ var it = d.wish.filter(function(w){ return (w.list||"next") === l[0]; }); if(!it.length) return '';
    return '<div class="shzK">'+l[1]+' '+E(L2(l[2], l[3]))+'</div>'+it.map(function(w){ var c = catOf(w.cat);
      return '<div class="shzG shzWi"><div><b>'+(c ? c[1]+' ' : '✏️ ')+E(w.t||"")+'</b><small>'+E([w.sz, w.pt ? L2("sasaran ", "target ")+money(w.pt) : "", w.d].filter(Boolean).join(" · "))+'</small></div><div class="shzRow">'+
        (w.q ? '<button class="shzPill sm" data-wq="'+E(w.q)+'">🛍</button>' : '')+(w.br ? '<button class="shzPill sm" data-wb="'+w.id+'">✏️</button>' : '<button class="shzPill sm" data-wo="'+w.id+'">'+L2("Buka", "Open")+'</button><button class="shzPill sm" data-wbuy="'+w.id+'">✓ '+L2("Dibeli", "Bought")+'</button>')+
        '<button class="shzPill sm" data-wx="'+w.id+'">✕</button></div></div>'; }).join(""); }).join("")+'</div>');
  ov.querySelectorAll("[data-wq]").forEach(function(b){ b.onclick = function(){ H.closeOverlay(); shopSheet(b.getAttribute("data-wq")); }; });
  ov.querySelectorAll("[data-wx]").forEach(function(b){ b.onclick = function(){ var d2 = ld(); d2.wish = d2.wish.filter(function(w){ return w.id !== b.getAttribute("data-wx"); }); sv(d2); H.closeOverlay(); wishSheet(); draw(); }; });
  ov.querySelectorAll("[data-wo]").forEach(function(b){ b.onclick = function(){ var d2 = ld(), w = d2.wish.filter(function(x){ return x.id === b.getAttribute("data-wo"); })[0]; if(!w) return; d2.find = {cat: w.cat, ans: w.ans||{}, cond: w.cond||[]}; sv(d2); H.closeOverlay(); go("find"); }; });
  ov.querySelectorAll("[data-wb]").forEach(function(b){ b.onclick = function(){ var w = ld().wish.filter(function(x){ return x.id === b.getAttribute("data-wb"); })[0]; H.closeOverlay(); briefSheet(ld(), w); }; });
  ov.querySelectorAll("[data-wbuy]").forEach(function(b){ b.onclick = function(){ var w = ld().wish.filter(function(x){ return x.id === b.getAttribute("data-wbuy"); })[0]; if(!w) return; H.closeOverlay(); pairSheet(null, {cat: w.cat, nick: w.t, fromWish: w.id, pp: w.pp}); }; }); }
function cmpSheet(){ var d = ld(), it = d.wish.filter(function(w){ return !w.br; }).map(function(w){ return {id: "w:"+w.id, t: w.t, w: w}; }).concat(active(d).map(function(p){ return {id: "p:"+p.id, t: p.nick || [p.brand, p.model].join(" "), p: p}; })), pick = [];
  var rows = function(){ var R = runs(), un = '<i class="mut">'+L2("Tidak dinyatakan", "Unspecified")+'</i>', sel = it.filter(function(x){ return pick.indexOf(x.id) >= 0; });
    if(sel.length < 2) return '<div class="mut small">'+L2("Pilih 2 atau 3.", "Choose 2 or 3.")+'</div>';
    var F = [[L2("Jenis", "Type"), function(x){ var c = catOf(x.w ? x.w.cat : x.p.cat); return c ? c[1]+" "+E(L2(c[2], c[3])) : ""; }],
      [L2("Saiz", "Size"), function(x){ return x.p ? E([x.p.sys, x.p.size].filter(Boolean).join(" ")) : E(x.w.sz||""); }],
      [L2("Lebar", "Width"), function(x){ var k = x.p ? x.p.w : x.w.w; return k && WL[k] ? E(L2(WL[k][0], WL[k][1])) : ""; }],
      [L2("Atas", "Upper"), function(x){ var m = x.p && x.p.mat, c = m && SD().CARE.filter(function(y){ return y[0] === m; })[0]; return c ? E(L2(c[2], c[3])) : ""; }],
      [L2("Harga", "Price"), function(x){ return x.p && x.p.price ? money(x.p.price) : x.w && x.w.pt ? "≤ "+money(x.w.pt) : ""; }],
      [L2("Kesesuaian", "Fit"), function(x){ return x.p && (x.p.fitL || x.p.fitR) ? E(fitTxt(x.p.fitL)+" / "+fitTxt(x.p.fitR)) : ""; }],
      ["km", function(x){ return x.p ? pairKm(x.p, R).toFixed(0) : ""; }]];
    return '<div class="shzTbl"><table><tr><th></th>'+sel.map(function(x){ return '<th>'+E(x.t)+'</th>'; }).join("")+'</tr>'+F.map(function(f){ var v = sel.map(f[1]), diff = v.some(function(a){ return a !== v[0]; });
      return '<tr class="'+(diff ? "df" : "")+'"><td>'+f[0]+'</td>'+v.map(function(a){ return '<td>'+(a || un)+'</td>'; }).join("")+'</tr>'; }).join("")+'</table></div><div class="mut tiny">'+L2("Baris berwarna = berbeza.", "Highlighted rows differ.")+'</div>'; };
  var ov = H.showSheet("⚖️ "+L2("Banding", "Compare"), '<div class="shz"><div class="shzOpts">'+it.map(function(x){ return '<button class="shzPill" data-cp="'+x.id+'">'+E(x.t)+'</button>'; }).join("")+'</div><div id="cpT"></div></div>');
  var paint = function(){ ov.querySelectorAll("[data-cp]").forEach(function(b){ b.classList.toggle("on", pick.indexOf(b.getAttribute("data-cp")) >= 0); }); ov.querySelector("#cpT").innerHTML = rows(); };
  ov.querySelectorAll("[data-cp]").forEach(function(b){ b.onclick = function(){ var k = b.getAttribute("data-cp"), i = pick.indexOf(k); if(i >= 0) pick.splice(i, 1); else { pick.push(k); if(pick.length > 3) pick.shift(); } paint(); }; }); paint(); }

// ---------------- 🦶 My feet ----------------
var ARCH = [["low", "Rendah / rata", "Low / flat"], ["mid", "Sederhana", "Medium"], ["high", "Tinggi", "High"]];
var TOE = [["egypt", "Ibu jari terpanjang", "Big toe longest"], ["greek", "Jari kedua terpanjang", "Second toe longest"], ["square", "Hampir sama panjang", "Toes nearly even"]];
function archSvg(k){ var w = k === "low" ? 20 : k === "mid" ? 12 : 5; return '<svg viewBox="0 0 40 70" class="shzFp"><path d="M20 4c9 0 13 9 13 20 0 8-2 12-2 20 0 10 2 22-11 22S9 58 9 48c0-5 '+(20-w)+'-6 '+(20-w)+'-14S7 34 7 24C7 13 11 4 20 4z" fill="currentColor"/></svg>'; }
function toeSvg(k){ var t = k === "egypt" ? [14, 12, 10, 8, 6] : k === "greek" ? [12, 14, 10, 8, 6] : [13, 13, 12, 9, 7]; return '<svg viewBox="0 0 50 34" class="shzFp">'+t.map(function(h, i){ return '<ellipse cx="'+(8+i*8.5)+'" cy="'+(30-h)+'" rx="'+(i ? 3.4 : 4.6)+'" ry="4.2" fill="currentColor"/>'; }).join("")+'</svg>'; }
function footSvg(len, wid, side){ var h = 120, w = Math.max(34, Math.min(60, h*(wid||len*0.39)/len)), x = side === "L" ? -1 : 1;
  return '<svg viewBox="0 0 70 130" class="shzFoot"><g transform="translate(35 6) scale('+x+' 1)"><path d="M0 0c'+(w*0.55)+' 0 '+(w*0.55)+' 20 '+(w*0.5)+' 38c-2 14-8 22-8 40 0 18 3 38-10 40S'+(-w*0.36)+' 100 '+(-w*0.36)+' 82c0-20 '+(-w*0.12)+'-24 '+(-w*0.14)+'-44C'+(-w*0.18)+' 14 '+(-w*0.3)+' 0 0 0z" fill="none" stroke="currentColor" stroke-width="2.4"/></g></svg>'; }
function feetHtml(d){ var p = person(d), f = footOf(p), sz = f && f.len ? sizeRange(f.len, f.u, f.kid) : null;
  var h = '<div class="shzPpl">'+d.ppl.map(function(x){ return '<button class="shzPill'+(x.id === p.id ? " on" : "")+'" data-shp="'+x.id+'">'+(x.kid ? "🧒" : "🧑")+' '+E(pName(x))+'</button>'; }).join("")+'<button class="shzPill soft" id="shAddP">＋</button>'+(d.ppl.length > 1 || p.n ? '<button class="shzPill soft" id="shEditP">✎</button>' : '')+'</div>';
  if(!f){ return h+'<div class="shzG"><div class="shzQ">'+L2("Mula dengan satu cara", "Start any way you like")+'</div>'+
    '<button class="shzBigBtn" id="shScan"><span>📏</span><div><b>'+L2("Ukur dengan kertas A4", "Measure with A4 paper")+'</b><small>'+L2("2 minit · gambar dari atas · paling tepat", "2 minutes · photo from above · most accurate")+'</small></div></button>'+
    '<button class="shzBigBtn" id="shMan"><span>✍️</span><div><b>'+L2("Taip ukuran", "Type my measurements")+'</b><small>'+L2("Pembaris atau pita ukur", "Ruler or tape measure")+'</small></div></button>'+
    '<button class="shzBigBtn" id="shKnown"><span>👟</span><div><b>'+L2("Guna kasut yang muat", "Use a pair that fits")+'</b><small>'+L2("Saiz dan rasa kasut anda sekarang", "The size and feel of shoes you own")+'</small></div></button></div>'+
    '<div class="shzHint">🔒 '+L2("Gambar kaki tidak disimpan atau dihantar: hanya ukuran disimpan di telefon anda.", "Foot photos are never saved or sent: only the measurements stay on your phone.")+'</div>'; }
  var m = f.m, L = m.L||[], R = m.R||[], wc = f.wc, meth = {scan: L2("imbasan kertas", "paper scan"), manual: L2("diukur sendiri", "measured by hand"), pair: L2("dari kasut yang dimiliki", "from a pair you own")}[m.m]||"";
  h += '<div class="shzG shzFeet"><div class="shzFeetRow"><div>'+footSvg(L[0]||f.len, L[1], "L")+'<b>'+(L[0] ? L[0]+" mm" : "–")+'</b><small>'+L2("Kiri", "Left")+(L[1] ? " · "+L[1]+" mm" : "")+'</small></div>'+
    '<div class="shzSizeBig"><div class="shzK">'+L2("Saiz anda", "Your size")+'</div><b>'+(sz.two ? 'UK '+sz.lo.uk+' / '+sz.hi.uk : 'UK '+sz.mid.uk)+'</b><span>'+E(sizeTxt(sz.mid, f.sex).split(" · ").slice(1).join(" · "))+'</span>'+(sz.two ? '<i>'+L2("Di antara saiz: cuba kedua-duanya", "Between sizes: try both")+'</i>' : '')+'</div>'+
    '<div>'+footSvg(R[0]||f.len, R[1], "R")+'<b>'+(R[0] ? R[0]+" mm" : "–")+'</b><small>'+L2("Kanan", "Right")+(R[1] ? " · "+R[1]+" mm" : "")+'</small></div></div>'+
    '<div class="shzChips">'+(wc && WL[wc.k] ? '<span class="shzTag">↔ '+E(L2(WL[wc.k][0], WL[wc.k][1]))+' · '+(f.sex === "f" ? WL[wc.k][3] : f.sex === "m" ? WL[wc.k][2] : WL[wc.k][2]+"/"+WL[wc.k][3])+'</span>' : '')+
      (p.arch ? '<span class="shzTag">'+E(L2("Lengkung ", "Arch ")+T(ARCH.filter(function(a){ return a[0] === p.arch; })[0].slice(1)))+'</span>' : '')+
      (p.toe ? '<span class="shzTag">'+E(T(TOE.filter(function(a){ return a[0] === p.toe; })[0].slice(1)))+'</span>' : '')+
      (f.diff >= 5 ? '<span class="shzTag warn">'+L2("Beza ", "Differ ")+f.diff+' mm</span>' : '')+'</div>'+
    '<div class="mut tiny">'+E(m.d+" · "+meth+" · ±"+f.u+" mm")+' · '+L2("Carta jenama berbeza setengah saiz: cari "+f.len+" mm dalam carta jenama.", "Brand charts differ by half a size: look up "+f.len+" mm in the brand's chart.")+'</div>'+
    '<div class="shzAct"><button class="btn alt" id="shScan">📏 '+L2("Ukur semula", "Measure again")+'</button><button class="btn alt" id="shMan">✍️</button><button class="btn alt" id="shChart">📊</button><button class="btn alt" id="shFitter">📤</button></div></div>';
  // soft refine: the next missing detail only
  var ask = !p.arch ? "arch" : !p.toe ? "toe" : !p.sex && !p.kid ? "sex" : null;
  if(ask === "arch") h += '<div class="shzG shzAsk"><div class="shzQ">'+L2("Lengkung kaki?", "Your arch?")+' <span class="mut small">'+L2("(pilihan)", "(optional)")+'</span></div><div class="mut tiny">'+L2("Basahkan kaki, pijak kertas atau jubin gelap, lihat kesannya.", "Wet your foot, step on paper or a dark tile, look at the print.")+'</div><div class="shzOpts">'+ARCH.map(function(a){ return '<button class="shzPill fp" data-sharch="'+a[0]+'">'+archSvg(a[0])+E(L2(a[1], a[2]))+'</button>'; }).join("")+'<button class="shzLink" data-sharch="na">'+L2("Tidak pasti", "Not sure")+'</button></div></div>';
  else if(ask === "toe") h += '<div class="shzG shzAsk"><div class="shzQ">'+L2("Bentuk jari?", "Toe shape?")+' <span class="mut small">'+L2("(pilihan)", "(optional)")+'</span></div><div class="shzOpts">'+TOE.map(function(a){ return '<button class="shzPill fp" data-shtoe="'+a[0]+'">'+toeSvg(a[0])+E(L2(a[1], a[2]))+'</button>'; }).join("")+'<button class="shzLink" data-shtoe="na">'+L2("Langkau", "Skip")+'</button></div></div>';
  else if(ask === "sex") h += '<div class="shzG shzAsk"><div class="shzQ">'+L2("Saiz yang biasa anda beli?", "Which sizes do you usually buy?")+'</div><div class="shzOpts"><button class="shzPill" data-shsex="m">'+L2("Lelaki", "Men's")+'</button><button class="shzPill" data-shsex="f">'+L2("Wanita", "Women's")+'</button><button class="shzLink" data-shsex="u">'+L2("Kedua-dua", "Both")+'</button></div></div>';
  // children: growth history (F08)
  if(p.kid && p.meas.length){ var last = p.meas[p.meas.length-1], age = Math.round((Date.now()-new Date(last.d).getTime())/864e5);
    h += '<div class="shzG"><div class="shzK">📈 '+L2("Sejarah tumbesaran", "Growth history")+'</div>'+p.meas.slice().reverse().map(function(x, i, a){ var nx = a[i+1], l = Math.max((x.L||[])[0]||0, (x.R||[])[0]||0), l0 = nx ? Math.max((nx.L||[])[0]||0, (nx.R||[])[0]||0) : 0;
      return '<div class="shzLi">'+E(x.d)+' · <b>'+l+' mm</b>'+(l0 ? ' <span class="mut">('+(l-l0 >= 0 ? "+" : "")+(l-l0)+' mm)</span>' : '')+'</div>'; }).join("")+
      (age > 90 ? '<div class="shzHint">⏰ '+L2("Kaki kanak-kanak cepat membesar: sudah "+age+" hari, ukur semula.", "Children's feet grow quickly: it's been "+age+" days, measure again.")+'</div>' : '')+'</div>'; }
  return h; }
function chartSheet(f){ var rows = [], i; for(i = -3; i <= 3; i++){ var mm = f.len+i*4, s = sizesFor(mm, f.kid); rows.push('<tr class="'+(i === 0 ? "df" : "")+'"><td>'+mm+'</td><td>'+(s.kid ? (s.young ? s.usY+"Y" : s.usK+"C") : s.usM)+'</td>'+(s.kid ? '' : '<td>'+s.usW+'</td>')+'<td>'+s.uk+'</td><td>'+s.eu+'</td></tr>'); }
  H.showSheet("📊 "+L2("Carta saiz am", "General size chart"), '<div class="shz"><div class="shzTbl"><table><tr><th>mm</th><th>'+(f.kid ? "US" : "US M")+'</th>'+(f.kid ? '' : '<th>US W</th>')+'<th>UK</th><th>EU</th></tr>'+rows.join("")+'</table></div>'+
    '<div class="mut tiny">'+L2("Panjang kaki (Brannock). Jenama berbeza sehingga setengah saiz; carta jenama yang menentukan.", "Foot length (Brannock). Brands differ by up to half a size; the brand's chart decides.")+'</div></div>'); }
function fitterText(d){ var p = person(d), f = footOf(p); if(!f) return ""; var m = f.m, s = sizesFor(f.len, f.kid);
  return "🦶 "+L2("Ukuran kaki", "Foot measurements")+" ("+m.d+", ±"+f.u+" mm)\n"+L2("Kiri", "Left")+": "+((m.L||[])[0]||"?")+" × "+((m.L||[])[1]||"?")+" mm\n"+L2("Kanan", "Right")+": "+((m.R||[])[0]||"?")+" × "+((m.R||[])[1]||"?")+" mm\n"+
    (f.wc && WL[f.wc.k] ? L2("Lebar", "Width")+": "+L2(WL[f.wc.k][0], WL[f.wc.k][1])+"\n" : "")+(p.arch ? "Arch: "+p.arch+"\n" : "")+(p.toe ? "Toe: "+p.toe+"\n" : "")+
    L2("Saiz carta am", "General-chart size")+": "+sizeTxt(s, f.sex)+"\n"+L2("Soalan untuk pemadan:", "Questions for the fitter:")+" "; }
function addMeas(side, len, wid, how, u){ var d = ld(), p = person(d), today = ymd(), m = p.meas[p.meas.length-1];
  if(!m || m.d !== today || m.m !== how){ m = {id: uid("m"), d: today, m: how, u: u, L: [], R: []}; p.meas.push(m); if(p.meas.length > 40) p.meas = p.meas.slice(-40); }
  m[side] = [len, wid||0]; m.u = Math.max(m.u||0, u); sv(d); return m; }
function manSheet(){ var ov = H.showSheet("✍️ "+L2("Taip ukuran", "Type my measurements"), '<div class="shz"><div class="shzG"><div class="mut small" style="line-height:1.5">'+
    L2("Berdiri di atas kertas, tandakan tumit dan hujung jari terpanjang, ukur jarak lurus. Kemudian ukur bahagian paling lebar di depan. Ulang untuk kaki satu lagi.", "Stand on paper, mark the heel and the tip of the longest toe, measure the straight distance. Then measure across the widest part of the forefoot. Repeat for the other foot.")+'</div>'+
    '<div class="shzGrid2">'+["L", "R"].map(function(s){ return '<div><div class="shzK">'+(s === "L" ? L2("Kiri", "Left") : L2("Kanan", "Right"))+'</div><label class="shzLab">'+L2("Panjang", "Length")+'<input class="shzIn" inputmode="decimal" data-mm="'+s+'0" placeholder="mm / cm"></label><label class="shzLab">'+L2("Lebar", "Width")+' <span class="mut">'+L2("(pilihan)", "(optional)")+'</span><input class="shzIn" inputmode="decimal" data-mm="'+s+'1" placeholder="mm / cm"></label></div>'; }).join("")+'</div>'+
    '<button class="btn gold full" id="mnOk">✓ '+L2("Simpan", "Save")+'</button></div></div>');
  ov.querySelector("#mnOk").onclick = function(){ var v = function(k){ var x = parseFloat(String(ov.querySelector('[data-mm="'+k+'"]').value).replace(",", ".")); if(!isFinite(x) || x <= 0) return 0; return Math.round(x < 45 ? x*10 : x); };
    var l0 = v("L0"), r0 = v("R0"); if(!l0 && !r0){ H.toast(L2("Masukkan sekurang-kurangnya satu panjang", "Enter at least one length")); return; }
    if((l0 && (l0 < 80 || l0 > 360)) || (r0 && (r0 < 80 || r0 > 360))){ H.toast(L2("Panjang perlu antara 8 dan 36 cm", "Length should be between 8 and 36 cm")); return; }
    if(l0) addMeas("L", l0, v("L1"), "manual", 2); if(r0) addMeas("R", r0, v("R1"), "manual", 2); H.closeOverlay(); draw(); }; }
function knownSheet(){ var ov = H.showSheet("👟 "+L2("Kasut yang muat", "A pair that fits"), '<div class="shz"><div class="shzG"><label class="shzLab">'+L2("Jenama & model (pilihan)", "Brand & model (optional)")+'<input class="shzIn" id="knB"></label>'+
    '<div class="shzK">'+L2("Saiz", "Size")+'</div><div class="shzOpts" id="knSys">'+["UK", "US", "USW", "EU"].map(function(s, i){ return '<button class="shzPill'+(i ? "" : " on")+'" data-sys="'+s+'">'+(s === "US" ? "US M" : s === "USW" ? "US W" : s)+'</button>'; }).join("")+'</div><input class="shzIn" id="knV" inputmode="decimal" placeholder="8.5">'+
    '<div class="shzK">'+L2("Rasanya?", "How do they feel?")+'</div><div class="shzOpts" id="knF">'+[["ok", "✅", "Muat elok", "Fit well"], ["tight", "🗜", "Jari sempit", "Toes tight"], ["long", "↔️", "Terlalu panjang", "Too long"], ["wide", "📐", "Ketat di tepi", "Tight across"], ["heel", "🦶", "Tumit tergelincir", "Heel slips"]].map(function(x, i){ return '<button class="shzPill'+(i ? "" : " on")+'" data-feel="'+x[0]+'">'+x[1]+' '+E(L2(x[2], x[3]))+'</button>'; }).join("")+'</div>'+
    '<button class="btn gold full" id="knOk">✓ '+L2("Anggarkan saiz kaki", "Estimate my foot size")+'</button></div></div>');
  var pickOne = function(sel){ ov.querySelectorAll(sel+" .shzPill").forEach(function(b){ b.onclick = function(){ ov.querySelectorAll(sel+" .shzPill").forEach(function(x){ x.classList.remove("on"); }); b.classList.add("on"); }; }); };
  pickOne("#knSys"); pickOne("#knF");
  ov.querySelector("#knOk").onclick = function(){ var sys = ov.querySelector("#knSys .on").getAttribute("data-sys"), feel = ov.querySelector("#knF .on").getAttribute("data-feel"), v = ov.querySelector("#knV").value.replace(",", "."), mm = fromPair(sys, v, feel);
    if(!mm || mm < 90 || mm > 360){ H.toast(L2("Semak saiz", "Check the size")); return; }
    addMeas("L", mm, 0, "pair", 6); var m = addMeas("R", mm, 0, "pair", 6); var d = ld(), p = person(d), mm2 = p.meas[p.meas.length-1]; if(feel === "wide") mm2.wh = "w"; if(feel === "heel") mm2.note = "heel";
    var b = ov.querySelector("#knB").value.trim(); if(b){ d.pairs.push({id: uid("p"), pp: p.id, nick: b, brand: b, sys: sys === "US" ? "US M" : sys === "USW" ? "US W" : sys, size: v, cat: "walk", fitL: feel === "ok" ? "ok" : feel, fitR: feel === "ok" ? "ok" : feel, dt: ymd(), wear: []}); }
    sv(d); H.closeOverlay(); draw(); }; }
// paper scan (F01): pick a photo, tap 4 corners, heel, toe and the two widest points
function scanSheet(side){ side = side || "L";
  var ov = H.showSheet("📏 "+L2("Ukur dengan kertas A4", "Measure with A4 paper"), '<div class="shz"><div class="shzG"><div class="shzSteps">'+
    [["📄", L2("Letak kertas A4 rata di lantai yang gelap dan keras, rapat ke dinding.", "Put an A4 sheet flat on a dark, hard floor, against a wall.")],
     ["🦶", L2("Berdiri berkaki ayam, tumit menyentuh dinding, berat seimbang.", "Stand barefoot, heel against the wall, weight balanced.")],
     ["📱", L2("Minta seseorang ambil gambar terus dari atas: keempat-empat bucu kertas kelihatan.", "Have someone photograph straight from above: all four paper corners visible.")]].map(function(s){ return '<div><span>'+s[0]+'</span>'+s[1]+'</div>'; }).join("")+'</div>'+
    '<div class="shzK">'+L2("Kaki", "Foot")+'</div><div class="shzOpts" id="scSide"><button class="shzPill'+(side === "L" ? " on" : "")+'" data-side="L">'+L2("Kiri", "Left")+'</button><button class="shzPill'+(side === "R" ? " on" : "")+'" data-side="R">'+L2("Kanan", "Right")+'</button></div>'+
    '<button class="btn gold full" id="scGo">📷 '+L2("Ambil gambar", "Take the photo")+'</button><div class="mut tiny" style="margin-top:6px">🔒 '+L2("Gambar hanya untuk ukuran ini dan tidak disimpan.", "The photo is used for this measurement only and is not saved.")+'</div></div></div>');
  ov.querySelectorAll("[data-side]").forEach(function(b){ b.onclick = function(){ side = b.getAttribute("data-side"); ov.querySelectorAll("[data-side]").forEach(function(x){ x.classList.toggle("on", x === b); }); }; });
  ov.querySelector("#scGo").onclick = function(){ if(!root.ibPickImage){ H.toast(L2("Kamera tidak tersedia", "The camera is not available")); return; } root.ibPickImage("ask", 1600, function(url){ tapSheet(url, side); }); }; }
function tapSheet(url, side){ var steps = [L2("Ketik 4 bucu kertas", "Tap the 4 corners of the paper"), L2("Ketik belakang tumit", "Tap the back of the heel"), L2("Ketik hujung jari terpanjang", "Tap the tip of the longest toe"), L2("Ketik dua sisi bahagian paling lebar", "Tap both sides of the widest part")];
  var ov = H.showSheet("📏 "+(side === "L" ? L2("Kaki kiri", "Left foot") : L2("Kaki kanan", "Right foot")), '<div class="shz"><div class="shzK" id="tpS"></div><div class="shzTap"><canvas id="tpC"></canvas></div><div class="shzRow"><button class="btn alt" id="tpU">↶ '+L2("Buat semula", "Undo")+'</button><span id="tpR" class="mut small"></span></div><div id="tpOk"></div></div>');
  var im = new Image(), cv = ov.querySelector("#tpC"), cx = cv.getContext("2d"), P = [];
  var need = function(){ return P.length < 4 ? 0 : P.length < 5 ? 1 : P.length < 6 ? 2 : P.length < 8 ? 3 : 4; };
  var paint = function(){ cx.drawImage(im, 0, 0, cv.width, cv.height); var r = Math.max(6, cv.width/90);
    P.forEach(function(p, i){ cx.fillStyle = i < 4 ? "#4a9be8" : i < 6 ? "#f2c94c" : "#3ddc84"; cx.strokeStyle = "#fff"; cx.lineWidth = r/3; cx.beginPath(); cx.arc(p[0], p[1], r, 0, 7); cx.fill(); cx.stroke(); });
    if(P.length >= 4){ var c = order4(P.slice(0, 4)); cx.strokeStyle = "rgba(74,155,232,.9)"; cx.lineWidth = r/2; cx.beginPath(); c.forEach(function(p, i){ if(i) cx.lineTo(p[0], p[1]); else cx.moveTo(p[0], p[1]); }); cx.closePath(); cx.stroke(); }
    if(P.length >= 6){ cx.strokeStyle = "#f2c94c"; cx.beginPath(); cx.moveTo(P[4][0], P[4][1]); cx.lineTo(P[5][0], P[5][1]); cx.stroke(); }
    if(P.length >= 8){ cx.strokeStyle = "#3ddc84"; cx.beginPath(); cx.moveTo(P[6][0], P[6][1]); cx.lineTo(P[7][0], P[7][1]); cx.stroke(); }
    var n = need(); ov.querySelector("#tpS").innerHTML = n < 4 ? '<span class="shzDots">'+dots(n, 4)+'</span> '+E(steps[n])+(n === 0 ? " ("+P.length+"/4)" : "") : "✓ "+L2("Siap", "Done");
    var res = P.length >= 6 ? measure(P.slice(0, 4), P[4], P[5], P[6]||P[4], P[7]||P[4]) : null, out = ov.querySelector("#tpR"), ok = ov.querySelector("#tpOk");
    out.textContent = res ? L2("Panjang ", "Length ")+res.len+" mm"+(P.length >= 8 ? " · "+L2("lebar ", "width ")+res.wid+" mm" : "") : "";
    if(P.length >= 8 && res){ var bad = res.len < 80 || res.len > 300 || res.wid/res.len < 0.28 || res.wid/res.len > 0.5;
      ok.innerHTML = (bad ? '<div class="shzHint warn">'+L2("Ukuran luar biasa: semak titik, atau gunakan ukuran manual jika kaki lebih panjang daripada kertas.", "Unusual result: check the points, or type it in if the foot is longer than the paper.")+'</div>' : '')+
        '<button class="btn gold full" id="tpSave">✓ '+L2("Simpan", "Save")+' '+res.len+' × '+res.wid+' mm</button>';
      ok.querySelector("#tpSave").onclick = function(){ addMeas(side, res.len, res.wid, "scan", 3); H.closeOverlay(); var m = person(ld()).meas.slice(-1)[0], other = side === "L" ? "R" : "L";
        if(!(m[other]||[])[0] && confirm(L2("Ukur kaki satu lagi juga? Kaki selalunya berbeza.", "Measure the other foot too? Feet often differ."))) scanSheet(other); else draw(); }; }
    else ok.innerHTML = ""; };
  im.onload = function(){ var W = Math.min(ov.querySelector(".shzTap").clientWidth || 340, 900); cv.width = im.width; cv.height = im.height; cv.style.width = "100%"; cv.style.maxHeight = "58vh"; cv.style.objectFit = "contain"; paint(); };
  im.src = url;
  cv.onclick = function(e){ if(P.length >= 8) return; var r = cv.getBoundingClientRect(), k = Math.min(r.width/cv.width, r.height/cv.height), ox = (r.width-cv.width*k)/2, oy = (r.height-cv.height*k)/2;
    P.push([(e.clientX-r.left-ox)/k, (e.clientY-r.top-oy)/k]); paint(); };
  ov.querySelector("#tpU").onclick = function(){ P.pop(); paint(); }; }
function personSheet(p){ p = p || {}; var isNew = !p.id;
  var ov = H.showSheet((isNew ? "＋ " : "✎ ")+L2("Ahli keluarga", "Household member"), '<div class="shz"><div class="shzG"><label class="shzLab">'+L2("Nama", "Name")+'<input class="shzIn" id="ppN" value="'+E(p.n||"")+'"></label>'+
    '<label class="obChk"><input type="checkbox" id="ppK"'+(p.kid ? " checked" : "")+'> 🧒 '+L2("Kanak-kanak (saiz kanak-kanak, sejarah tumbesaran)", "Child (children's sizes, growth history)")+'</label>'+
    '<button class="btn gold full" id="ppOk">✓ '+L2("Simpan", "Save")+'</button>'+(!isNew && p.id !== "me" ? '<button class="btn alt full" id="ppX" style="margin-top:8px">🗑 '+L2("Padam ahli dan ukurannya", "Delete this member and their measurements")+'</button>' : '')+
    (!isNew && p.meas && p.meas.length ? '<button class="btn alt full" id="ppM" style="margin-top:8px">🧹 '+L2("Padam semua ukuran", "Delete all measurements")+'</button>' : '')+'</div></div>');
  ov.querySelector("#ppOk").onclick = function(){ var d = ld(), n = ov.querySelector("#ppN").value.trim(), k = ov.querySelector("#ppK").checked;
    if(isNew){ var np = {id: uid("u"), n: n || L2("Ahli", "Member"), kid: k, meas: []}; d.ppl.push(np); d.cur = np.id; } else d.ppl.forEach(function(x){ if(x.id === p.id){ x.n = n; x.kid = k; } });
    sv(d); H.closeOverlay(); draw(); };
  var x = ov.querySelector("#ppX"); if(x) x.onclick = function(){ if(!confirm(L2("Padam?", "Delete?"))) return; var d = ld(); d.ppl = d.ppl.filter(function(y){ return y.id !== p.id; }); sv(d); H.closeOverlay(); draw(); };
  var mx = ov.querySelector("#ppM"); if(mx) mx.onclick = function(){ if(!confirm(L2("Padam semua ukuran?", "Delete all measurements?"))) return; var d = ld(); d.ppl.forEach(function(y){ if(y.id === p.id){ y.meas = []; y.arch = y.toe = ""; } }); sv(d); H.closeOverlay(); draw(); }; }

// ---------------- 👟 My shoes ----------------
var FIT = [["ok", "✅", "Muat", "Fits"], ["tight", "🗜", "Jari sempit", "Toes tight"], ["wide", "📐", "Ketat di tepi", "Tight across"], ["heel", "🦶", "Tumit longgar", "Heel slips"], ["long", "↔️", "Panjang", "Too long"], ["rub", "🩹", "Melecet", "Rubs"]];
function fitTxt(k){ var f = FIT.filter(function(x){ return x[0] === k; })[0]; return f ? f[1]+" "+L2(f[2], f[3]) : "–"; }
var LIFE = [["on", "👟", "Aktif", "Active"], ["ret", "📦", "Bersara", "Retired"], ["sold", "💸", "Dijual", "Sold"], ["don", "🤲", "Disedekahkan", "Donated"], ["rec", "♻️", "Dikitar semula", "Recycled"]];
function due(p, R){ var km = pairKm(p, R), out = [];
  if(p.rem && km >= p.rem) out.push(["warn", "🔍 "+L2("Semak tapak", "Check the soles")+" · "+km.toFixed(0)+" km"]);
  var t = ymd(); if(p.ret && p.ret >= t){ var dd = Math.round((new Date(p.ret).getTime()-new Date(t).getTime())/864e5); if(dd <= 7) out.push(["warn", "↩️ "+L2("Pulang sebelum ", "Return by ")+p.ret]); }
  if(p.war && p.war >= t){ var dw = Math.round((new Date(p.war).getTime()-new Date(t).getTime())/864e5); if(dw <= 30) out.push(["", "🛡 "+L2("Waranti hingga ", "Warranty until ")+p.war]); }
  return out; }
function pairEmoji(p){ var c = catOf(p.cat); return c ? c[1] : "👟"; }
function art(id, cls){ var c = catOf(id); return root.ShoeArt ? root.ShoeArt.svg(c ? id : "walk", cls) : '<span class="shzBig">'+(c ? c[1] : "👟")+'</span>'; }
function mineHtml(d){ var R = runs(), A = active(d), D = SD(), t = ymd(), ctx = ST.ctx || "";
  if(!d.pairs.length) return '<div class="shzG shzEmpty"><span class="shzBig">👟</span><b>'+L2("Belum ada kasut", "No shoes yet")+'</b><div class="mut small">'+L2("Tambah pasangan anda untuk pilihan harian, km setiap kasut, kos setiap pakai dan peringatan penjagaan.", "Add your pairs for daily picks, km per pair, cost per wear and care reminders.")+'</div><button class="btn gold" id="shAdd">＋ '+L2("Tambah pasangan", "Add a pair")+'</button></div>';
  // today's pair (O02): least-recently worn pair for the chosen context
  var cand = A.filter(function(p){ return !ctx || ctxOf(p).indexOf(ctx) >= 0; }), last = function(p){ var w = (p.wear||[]).slice().sort(); var l = w[w.length-1] || ""; R.forEach(function(r){ if(r.shoe === p.id){ var x = ymd(new Date(r.t0)); if(x > l) l = x; } }); return l; };
  cand.sort(function(a, b){ return last(a) < last(b) ? -1 : last(a) > last(b) ? 1 : 0; }); var pick = cand[0], worn = A.filter(function(p){ return (p.wear||[]).indexOf(t) >= 0; });
  var h = '<div class="shzG shzToday"><div class="shzRow"><div class="shzK">'+L2("Hari ini", "Today")+'</div><div class="shzCtx">'+D.CTX.filter(function(c){ return A.some(function(p){ return ctxOf(p).indexOf(c[0]) >= 0; }); }).map(function(c){ return '<button class="shzPill sm'+(ctx === c[0] ? " on" : "")+'" data-shctx="'+c[0]+'">'+c[1]+'</button>'; }).join("")+'</div></div>'+
    (worn.length ? '<div class="shzTodayP">✓ '+worn.map(function(p){ return E(p.nick||p.brand||""); }).join(", ")+' <button class="shzLink" data-shwear="'+worn[0].id+'">'+L2("Batal", "Undo")+'</button></div>'
      : pick ? '<div class="shzTodayP">'+(pick.ph ? '<img class="shzTh" src="'+pick.ph+'" alt="">' : art(pick.cat, "sm"))+'<div><b>'+E(pick.nick||pick.brand||"")+'</b><small>'+(last(pick) ? L2("Terakhir ", "Last worn ")+last(pick) : L2("Belum dipakai", "Not worn yet"))+'</small></div><button class="btn gold" data-shwear="'+pick.id+'">✓ '+L2("Pakai", "Wear")+'</button></div>' : '<div class="mut small">'+L2("Tiada pasangan untuk ini.", "No pair for this.")+' <button class="shzLink" data-shgo="find">'+L2("Cari satu", "Find one")+' ›</button></div>')+'</div>';
  // the wardrobe
  h += '<div class="shzPairs">'+A.map(function(p){ var km = pairKm(p, R), w = wearDays(p, R), c = cpw(p, R), dd = due(p, R), pr = p.rem ? Math.min(1, km/p.rem) : 0;
    return '<button class="shzG shzPair" data-shpair="'+p.id+'">'+(p.ph ? '<img src="'+p.ph+'" alt="">' : art(p.cat, "sm"))+'<div class="shzPairT"><b>'+E(p.nick||[p.brand, p.model].filter(Boolean).join(" ")||L2("Kasut", "Shoes"))+'</b>'+
      '<small>'+[w+" "+L2("pakai", w === 1 ? "wear" : "wears"), km >= 0.1 ? km.toFixed(0)+" km" : "", c != null ? money(c)+"/"+L2("pakai", "wear") : ""].filter(Boolean).join(" · ")+'</small>'+
      (p.rem ? '<i class="shzBar"><em style="width:'+Math.round(pr*100)+'%" class="'+(pr >= 1 ? "full" : "")+'"></em></i>' : '')+dd.map(function(x){ return '<span class="shzTag '+x[0]+'">'+E(x[1])+'</span>'; }).join("")+'</div></button>'; }).join("")+
    '<button class="shzG shzPair add" id="shAdd"><span class="shzBig">＋</span><div class="shzPairT"><b>'+L2("Tambah pasangan", "Add a pair")+'</b></div></button></div>';
  var old = d.pairs.filter(function(p){ return p.st && p.st !== "on"; }), spend = 0, wears = 0; d.pairs.forEach(function(p){ spend += +p.price||0; wears += wearDays(p, R); });
  h += '<div class="shzTools"><button class="shzPill" id="shPack">🧳 '+L2("Kemas untuk trip", "Pack for a trip")+'</button><button class="shzPill" id="shLace">🪢 '+L2("Panjang tali", "Lace length")+'</button>'+(old.length ? '<button class="shzPill" id="shOld">📦 '+L2("Bersara", "Retired")+' '+old.length+'</button>' : '')+'</div>';
  if(spend) h += '<div class="shzHint">'+L2("Jumlah dibelanja ", "Total spent ")+money(spend)+' · '+wears+' '+L2("pakai", wears === 1 ? "wear" : "wears")+(wears ? ' · '+money(spend/wears)+'/'+L2("pakai", "wear") : '')+'</div>';
  return h; }
function toggleWear(id){ var d = ld(), t = ymd(); d.pairs.forEach(function(p){ if(p.id !== id) return; p.wear = p.wear || []; var i = p.wear.indexOf(t); if(i >= 0) p.wear.splice(i, 1); else { p.wear.push(t); if(p.wear.length > 2000) p.wear = p.wear.slice(-2000); } }); sv(d); draw(); }
function pairSheet(id, pre){ var d = ld(), p = id ? d.pairs.filter(function(x){ return x.id === id; })[0] : null, isNew = !p, D = SD();
  if(isNew){ p = {id: uid("p"), pp: (pre && pre.pp) || d.cur, cat: (pre && pre.cat) || (d.find.cat || "walk"), nick: (pre && pre.nick) || "", dt: ymd(), wear: [], cond: [], svc: []}; var f = footOf(person(d)); if(f && f.len){ var s = sizesFor(f.len, f.kid); p.sys = "UK"; p.size = String(s.uk); } }
  var R = runs(), km = pairKm(p, R), w = wearDays(p, R), c = cpw(p, R), care = D.CARE.filter(function(x){ return x[0] === p.mat; })[0];
  var catSel = '<div class="shzOpts sc">'+D.CATS.map(function(x){ return '<button class="shzPill sm'+(p.cat === x[0] ? " on" : "")+'" data-pc="'+x[0]+'">'+x[1]+' '+E(L2(x[2], x[3]))+'</button>'; }).join("")+'</div>';
  var fld = function(k, lb, v, ph, im){ return '<label class="shzLab">'+lb+'<input class="shzIn" data-pf="'+k+'" value="'+E(v == null ? "" : String(v))+'"'+(ph ? ' placeholder="'+E(ph)+'"' : '')+(im ? ' inputmode="'+im+'"' : '')+(k === "ret" || k === "war" || k === "dt" ? ' type="date"' : '')+'></label>'; };
  var h = '<div class="shz">'+(!isNew ? '<div class="shzG shzStats"><div><b>'+w+'</b><span>'+L2("pakai", "wears")+'</span></div><div><b>'+km.toFixed(0)+'</b><span>km</span></div><div><b>'+(c != null ? money(c) : "–")+'</b><span>'+L2("setiap pakai", "per wear")+'</span></div></div>' : '')+
    '<div class="shzG"><div class="shzRow"><button class="shzPh0" id="pPh">'+(p.ph ? '<img src="'+p.ph+'" alt="">' : '📷')+'</button><div style="flex:1">'+fld("nick", L2("Nama panggilan", "Nickname"), p.nick, L2("cth. Kasut lari biru", "e.g. Blue runners"))+'</div></div>'+
    '<div class="shzGrid2">'+fld("brand", L2("Jenama", "Brand"), p.brand)+fld("model", "Model", p.model)+'</div>'+
    '<div class="shzK">'+L2("Untuk", "For")+'</div>'+catSel+
    '<div class="shzGrid3"><label class="shzLab">'+L2("Sistem", "System")+'<select class="shzIn" data-pf="sys">'+["UK", "US M", "US W", "EU", "US C", "JP"].map(function(s){ return '<option'+(p.sys === s ? " selected" : "")+'>'+s+'</option>'; }).join("")+'</select></label>'+fld("size", L2("Saiz", "Size"), p.size, "8.5", "decimal")+
    '<label class="shzLab">'+L2("Lebar", "Width")+'<select class="shzIn" data-pf="w"><option value="">–</option>'+["n", "s", "w", "x"].map(function(k){ return '<option value="'+k+'"'+(p.w === k ? " selected" : "")+'>'+E(L2(WL[k][0], WL[k][1]))+'</option>'; }).join("")+'</select></label></div>'+
    '<details'+(isNew ? "" : " open")+'><summary>'+L2("Harga, tarikh, pemulangan, bahan", "Price, dates, returns, material")+'</summary><div class="shzGrid2">'+fld("price", L2("Harga bersih (RM)", "Net price (RM)"), p.price, "", "decimal")+fld("dt", L2("Tarikh beli", "Bought on"), p.dt)+fld("shop", L2("Kedai", "Shop"), p.shop)+fld("ret", L2("Pulang sebelum", "Return by"), p.ret)+fld("war", L2("Waranti hingga", "Warranty until"), p.war)+
      (p.cat === "run" || p.cat === "cycle" ? fld("rem", L2("Semak tapak pada (km)", "Check soles at (km)"), p.rem || (isNew ? 600 : ""), "600", "numeric") : '')+'</div>'+
      '<div class="shzK">'+L2("Bahan atas", "Upper material")+'</div><div class="shzOpts">'+D.CARE.map(function(x){ return '<button class="shzPill sm'+(p.mat === x[0] ? " on" : "")+'" data-pm="'+x[0]+'">'+x[1]+' '+E(L2(x[2], x[3]))+'</button>'; }).join("")+'</div></details>'+
    '<button class="btn gold full" id="pSave">✓ '+(isNew ? L2("Tambah", "Add") : L2("Simpan", "Save"))+'</button></div>';
  if(!isNew){
    h += '<div class="shzG"><div class="shzK">'+L2("Kesesuaian (kiri / kanan)", "Fit (left / right)")+'</div>'+["fitL", "fitR"].map(function(k){ return '<div class="shzOpts">'+FIT.map(function(x){ return '<button class="shzPill sm'+(p[k] === x[0] ? " on" : "")+'" data-pfit="'+k+'" data-v="'+x[0]+'">'+(k === "fitL" ? "L " : "R ")+x[1]+'</button>'; }).join("")+'</div>'; }).join("")+'</div>'+
      (care ? '<div class="shzG"><div class="shzK">🧴 '+L2("Penjagaan", "Care")+' · '+E(L2(care[2], care[3]))+'</div>'+care[4].map(function(x){ return '<div class="shzLi">'+E(T(x))+'</div>'; }).join("")+'<div class="mut tiny">'+L2("Arahan pengeluar pada label didahulukan.", "The maker's label instructions come first.")+'</div></div>' : '')+
      '<div class="shzG"><div class="shzK">🔍 '+L2("Keadaan", "Condition")+'</div><div class="shzOpts">'+[["Tapak haus", "Tread worn"], ["Jahitan longgar", "Stitching loose"], ["Tapak tertanggal", "Sole separating"], ["Atas koyak", "Upper torn"], ["Muat berubah", "Fit changed"], ["Masih elok", "Still good"]].map(function(x){ return '<button class="shzPill sm" data-pcond="'+E(L2(x[0], x[1]))+'">'+E(L2(x[0], x[1]))+'</button>'; }).join("")+'</div>'+
        (p.cond||[]).slice(-5).reverse().map(function(x){ return '<div class="shzLi">'+E(x.d)+' · '+E(x.t)+'</div>'; }).join("")+'</div>'+
      '<div class="shzG"><div class="shzK">🛠 '+L2("Penjagaan & baiki", "Care & repairs")+'</div><div class="shzOpts">'+[["clean", "🧼", "Cuci", "Cleaned"], ["lace", "🪢", "Tali baru", "New laces"], ["insole", "🦶", "Insole baru", "New insole"], ["resole", "🔧", "Tukar tapak", "Resoled"], ["repair", "🧵", "Baiki", "Repaired"]].map(function(x){ return '<button class="shzPill sm" data-psvc="'+x[0]+'">'+x[1]+' '+E(L2(x[2], x[3]))+'</button>'; }).join("")+'</div>'+
        (p.svc||[]).slice(-6).reverse().map(function(x){ return '<div class="shzLi">'+E(x.d)+' · '+E(x.t)+(x.c ? ' · '+money(x.c) : '')+(x.who ? ' · '+E(x.who) : '')+'</div>'; }).join("")+'</div>'+
      '<details class="shzG"><summary>🗃 '+L2("Butiran koleksi", "Collector details")+'</summary><div class="shzGrid2">'+[["ed", L2("Edisi", "Edition")], ["code", L2("Kod gaya", "Style code")]].map(function(x){ return '<label class="shzLab">'+x[1]+'<input class="shzIn" data-pv="'+x[0]+'" value="'+E((p.prov||{})[x[0]]||"")+'"></label>'; }).join("")+'</div>'+
        '<label class="obChk"><input type="checkbox" data-pvc="box"'+((p.prov||{}).box ? " checked" : "")+'> '+L2("Ada kotak", "Box kept")+'</label><label class="obChk"><input type="checkbox" data-pvc="rcpt"'+((p.prov||{}).rcpt ? " checked" : "")+'> '+L2("Ada resit", "Receipt kept")+'</label>'+
        '<div class="shzK">'+L2("Pengesahan", "Authenticity")+'</div><div class="shzOpts">'+[["", "Tiada", "None"], ["seller", "Kata penjual", "Seller's word"], ["ind", "Disahkan pihak bebas", "Independently authenticated"]].map(function(x){ return '<button class="shzPill sm'+(((p.prov||{}).auth||"") === x[0] ? " on" : "")+'" data-pva="'+x[0]+'">'+E(L2(x[1], x[2]))+'</button>'; }).join("")+'</div>'+
        '<div class="mut tiny">'+L2("Rupa yang serupa tidak membuktikan keaslian.", "Looking alike doesn't prove authenticity.")+'</div></details>'+
      '<div class="shzG"><div class="shzK">'+L2("Status", "Status")+'</div><div class="shzOpts">'+LIFE.map(function(x){ return '<button class="shzPill sm'+((p.st||"on") === x[0] ? " on" : "")+'" data-pst="'+x[0]+'">'+x[1]+' '+E(L2(x[2], x[3]))+'</button>'; }).join("")+'</div>'+
        '<div class="shzAct"><button class="btn alt" id="p3d">🔍 3D</button><button class="btn alt" id="pList">📝 '+L2("Sedia iklan jualan", "Prepare a listing")+'</button><button class="btn alt" id="pDel">🗑</button></div>'+
        ((p.st === "don" || p.st === "rec") ? '<div class="mut tiny">'+L2("Kasut yang masih elok: derma ke masjid, rumah anak yatim atau bank pakaian. Yang rosak: tong kitar semula tekstil.", "Shoes still in good shape: give to a masjid, orphanage or clothing bank. Worn-out ones: a textile recycling bin.")+'</div>' : '')+'</div>'; }
  h += '</div>';
  var ov = H.showSheet((isNew ? "＋ " : pairEmoji(p)+" ")+E(isNew ? L2("Tambah pasangan", "Add a pair") : (p.nick||p.brand||L2("Kasut", "Shoes"))), h);
  var cur = {cat: p.cat, mat: p.mat, ph: p.ph};
  ov.querySelectorAll("[data-pc]").forEach(function(b){ b.onclick = function(){ cur.cat = b.getAttribute("data-pc"); ov.querySelectorAll("[data-pc]").forEach(function(x){ x.classList.toggle("on", x === b); }); }; });
  ov.querySelectorAll("[data-pm]").forEach(function(b){ b.onclick = function(){ cur.mat = b.getAttribute("data-pm"); ov.querySelectorAll("[data-pm]").forEach(function(x){ x.classList.toggle("on", x === b); }); }; });
  ov.querySelector("#pPh").onclick = function(){ if(root.ibPickImage) root.ibPickImage("ask", 240, function(u){ cur.ph = u; ov.querySelector("#pPh").innerHTML = '<img src="'+u+'" alt="">'; }); };
  var upd = function(fn){ var d2 = ld(); d2.pairs.forEach(function(x){ if(x.id === p.id) fn(x); }); sv(d2); };
  ov.querySelector("#pSave").onclick = function(){ var d2 = ld(), x = isNew ? p : d2.pairs.filter(function(y){ return y.id === p.id; })[0];
    ov.querySelectorAll("[data-pf]").forEach(function(i){ var k = i.getAttribute("data-pf"), v = i.value.trim(); x[k] = (k === "price" || k === "rem") ? (+v.replace(",", ".") || 0) : v; });
    x.cat = cur.cat; x.mat = cur.mat; x.ph = cur.ph; if(!x.nick && !x.brand){ H.toast(L2("Beri nama atau jenama", "Give it a name or brand")); return; }
    if(isNew){ d2.pairs.push(x); if(pre && pre.fromWish) d2.wish = d2.wish.filter(function(w){ return w.id !== pre.fromWish; }); }
    sv(d2); H.closeOverlay(); ST.tab = "mine"; draw(); };
  if(isNew) return;
  ov.querySelectorAll("[data-pfit]").forEach(function(b){ b.onclick = function(){ var k = b.getAttribute("data-pfit"), v = b.getAttribute("data-v"); upd(function(x){ x[k] = x[k] === v ? "" : v; }); ov.querySelectorAll('[data-pfit="'+k+'"]').forEach(function(y){ y.classList.toggle("on", y === b && !y.classList.contains("on")); }); }; });
  ov.querySelectorAll("[data-pcond]").forEach(function(b){ b.onclick = function(){ upd(function(x){ x.cond = x.cond || []; x.cond.push({d: ymd(), t: b.getAttribute("data-pcond")}); }); H.closeOverlay(); pairSheet(p.id); }; });
  ov.querySelectorAll("[data-psvc]").forEach(function(b){ b.onclick = function(){ var k = b.getAttribute("data-psvc"), lb = b.textContent.trim(), c = prompt(L2("Kos (RM, kosongkan jika tiada)", "Cost (RM, leave empty if none)"), ""); if(c === null) return;
    var who = k === "resole" || k === "repair" ? (prompt(L2("Siapa / kedai mana? (pilihan)", "Who / which shop? (optional)"), "") || "") : "";
    upd(function(x){ x.svc = x.svc || []; x.svc.push({d: ymd(), k: k, t: lb, c: +String(c).replace(",", ".") || 0, who: who}); }); H.closeOverlay(); pairSheet(p.id); }; });
  ov.querySelectorAll("[data-pv]").forEach(function(i){ i.onchange = function(){ upd(function(x){ x.prov = x.prov || {}; x.prov[i.getAttribute("data-pv")] = i.value.trim(); }); }; });
  ov.querySelectorAll("[data-pvc]").forEach(function(i){ i.onchange = function(){ upd(function(x){ x.prov = x.prov || {}; x.prov[i.getAttribute("data-pvc")] = i.checked; }); }; });
  ov.querySelectorAll("[data-pva]").forEach(function(b){ b.onclick = function(){ upd(function(x){ x.prov = x.prov || {}; x.prov.auth = b.getAttribute("data-pva"); }); ov.querySelectorAll("[data-pva]").forEach(function(y){ y.classList.toggle("on", y === b); }); }; });
  ov.querySelectorAll("[data-pst]").forEach(function(b){ b.onclick = function(){ var v = b.getAttribute("data-pst"); upd(function(x){ x.st = v; x.stD = ymd(); }); H.closeOverlay(); draw(); if(v !== "on") H.toast(L2("Rekod kekal; tidak lagi dicadangkan", "Records kept; no longer suggested")); else pairSheet(p.id); }; });
  ov.querySelector("#p3d").onclick = function(){ H.closeOverlay(); setTimeout(function(){ inside(p.cat); }, 60); };
  ov.querySelector("#pDel").onclick = function(){ if(!confirm(L2("Padam pasangan ini dan rekodnya?", "Delete this pair and its records?"))) return; var d2 = ld(); d2.pairs = d2.pairs.filter(function(x){ return x.id !== p.id; }); sv(d2); H.closeOverlay(); draw(); };
  ov.querySelector("#pList").onclick = function(){ var x = ld().pairs.filter(function(y){ return y.id === p.id; })[0], lc = (x.cond||[]).slice(-1)[0];
    share("👟 "+[x.brand, x.model].filter(Boolean).join(" ")+(x.nick && !x.brand ? x.nick : "")+"\n"+L2("Saiz", "Size")+": "+[x.sys, x.size].filter(Boolean).join(" ")+(x.w && WL[x.w] ? " ("+L2(WL[x.w][0], WL[x.w][1])+")" : "")+"\n"+L2("Dipakai", "Worn")+": "+wearDays(x, runs())+" "+L2("kali", "times")+(pairKm(x, runs()) >= 1 ? ", "+pairKm(x, runs()).toFixed(0)+" km" : "")+"\n"+(lc ? L2("Keadaan", "Condition")+": "+lc.t+"\n" : "")+((x.prov||{}).box ? L2("Dengan kotak", "With box")+"\n" : "")+L2("Harga: ", "Price: ")); }; }
function oldSheet(){ var d = ld(), old = d.pairs.filter(function(p){ return p.st && p.st !== "on"; }), R = runs();
  var ov = H.showSheet("📦 "+L2("Bersara", "Retired"), '<div class="shz">'+old.map(function(p){ var l = LIFE.filter(function(x){ return x[0] === p.st; })[0], sv0 = 0; (p.svc||[]).forEach(function(s){ sv0 += s.c||0; });
    return '<button class="shzG shzPair" data-op="'+p.id+'"><span class="shzBig">'+(l ? l[1] : "📦")+'</span><div class="shzPairT"><b>'+E(p.nick||p.brand||"")+'</b><small>'+wearDays(p, R)+' '+L2("pakai", wearDays(p, R) === 1 ? "wear" : "wears")+' · '+pairKm(p, R).toFixed(0)+' km'+(sv0 ? ' · '+L2("baiki ", "repairs ")+money(sv0) : '')+(p.stD ? ' · '+p.stD : '')+'</small></div></button>'; }).join("")+'</div>');
  ov.querySelectorAll("[data-op]").forEach(function(b){ b.onclick = function(){ H.closeOverlay(); pairSheet(b.getAttribute("data-op")); }; }); }
function packSheet(){ var d = ld(), D = SD(), need = [];
  var ov = H.showSheet("🧳 "+L2("Kemas untuk trip", "Pack for a trip"), '<div class="shz"><div class="shzQ">'+L2("Apa yang anda akan buat?", "What will you do?")+'</div><div class="shzOpts">'+D.CTX.map(function(c){ return '<button class="shzPill" data-pk="'+c[0]+'">'+c[1]+' '+E(L2(c[2], c[3]))+'</button>'; }).join("")+'</div><div id="pkR"></div></div>');
  var paint = function(){ var r = packSet(active(d), need, ctxOf), box = ov.querySelector("#pkR");
    box.innerHTML = need.length ? '<div class="shzG"><div class="shzK">'+L2("Bawa", "Bring")+' '+r.pairs.length+'</div>'+r.pairs.map(function(p){ return '<div class="shzLi ok">'+pairEmoji(p)+' '+E(p.nick||p.brand||"")+' <span class="mut">· '+ctxOf(p).filter(function(x){ return need.indexOf(x) >= 0; }).map(function(x){ var c = D.CTX.filter(function(y){ return y[0] === x; })[0]; return c ? c[1] : ""; }).join("")+'</span></div>'; }).join("")+
      (r.missing.length ? '<div class="shzLi no">'+L2("Tiada pasangan untuk: ", "No pair for: ")+r.missing.map(function(x){ var c = D.CTX.filter(function(y){ return y[0] === x; })[0]; return c ? c[1]+" "+E(L2(c[2], c[3])) : x; }).join(", ")+'</div>' : '')+'</div>' : ''; };
  ov.querySelectorAll("[data-pk]").forEach(function(b){ b.onclick = function(){ var k = b.getAttribute("data-pk"), i = need.indexOf(k); if(i >= 0) need.splice(i, 1); else need.push(k); b.classList.toggle("on", i < 0); paint(); }; }); }
function laceSheet(){ var ov = H.showSheet("🪢 "+L2("Panjang tali", "Lace length"), '<div class="shz"><div class="shzQ">'+L2("Berapa pasang lubang tali sebelah?", "How many eyelet pairs per side?")+'</div><div class="shzOpts">'+[3, 4, 5, 6, 7, 8, 9, 10].map(function(n){ return '<button class="shzPill" data-ln="'+n+'">'+n+'</button>'; }).join("")+'</div><div id="lnR" class="shzG" style="display:none"></div></div>');
  ov.querySelectorAll("[data-ln]").forEach(function(b){ b.onclick = function(){ var n = +b.getAttribute("data-ln"), cm = LACE[n], r = ov.querySelector("#lnR"); ov.querySelectorAll("[data-ln]").forEach(function(x){ x.classList.toggle("on", x === b); });
    r.style.display = ""; r.innerHTML = '<div class="shzSizeBig"><b>'+cm+' cm</b><span>'+Math.round(cm/2.54)+' in · '+L2("silang biasa", "criss-cross")+'</span></div><div class="mut small">'+L2("Tali rata: sama. Ikatan 'bar': kurangkan 10–20 cm. But: tambah 20–30 cm.", "Straight-bar lacing: 10–20 cm shorter. Boots: add 20–30 cm.")+'</div>'; }; }); }

// ---------------- events ----------------
function bind(d){ var q = function(s){ return box0.querySelector(s); }, on = function(s, f){ var e = q(s); if(e) e.onclick = f; };
  box0.querySelectorAll("[data-shtab]").forEach(function(b){ b.onclick = function(){ go(b.getAttribute("data-shtab")); }; });
  box0.querySelectorAll("[data-shgo]").forEach(function(b){ b.onclick = function(){ go(b.getAttribute("data-shgo")); }; });
  box0.querySelectorAll("[data-shcat]").forEach(function(b){ b.onclick = function(){ var d2 = ld(), k = b.getAttribute("data-shcat"); ST.all = false; if(d2.find.cat !== k){ d2.find = {cat: k, ans: pickKeep(d2.find.ans), cond: d2.find.cond}; ST.ask = false; ST.full = false; } sv(d2); draw(); var r = box0.querySelector(".shzRes"); if(r && r.scrollIntoView) try{ r.scrollIntoView({block: "nearest", behavior: "smooth"}); }catch(e){} }; });
  box0.querySelectorAll("[data-shcond]").forEach(function(b){ b.onclick = function(){ var d2 = ld(), k = b.getAttribute("data-shcond"), i = d2.find.cond.indexOf(k); if(i >= 0) d2.find.cond.splice(i, 1); else d2.find.cond.push(k); sv(d2); draw(); }; });
  box0.querySelectorAll("[data-shans]").forEach(function(b){ b.onclick = function(){ var d2 = ld(); d2.find.ans[b.getAttribute("data-shans")] = b.getAttribute("data-v"); sv(d2); draw(); }; });
  box0.querySelectorAll("[data-shskip]").forEach(function(b){ b.onclick = function(){ var d2 = ld(); d2.find.ans[b.getAttribute("data-shskip")] = "_"; sv(d2); draw(); }; });
  box0.querySelectorAll("[data-shunset]").forEach(function(b){ b.onclick = function(){ var d2 = ld(); delete d2.find.ans[b.getAttribute("data-shunset")]; sv(d2); draw(); }; });
  on("#shMore", function(){ ST.more = true; draw(); }); on("#shAll", function(){ ST.all = !ST.all; draw(); }); on("#shAsk", function(){ ST.ask = true; draw(); }); on("#shDone", function(){ ST.ask = false; draw(); });
  on("#shReset", function(){ var d2 = ld(); d2.find.ans = {}; sv(d2); ST.ask = true; draw(); }); on("#shFull", function(){ ST.full = !ST.full; draw(); });
  on("#shShop", function(){ shopSheet(query(ld())); }); on("#shSave", function(){ saveSheet(ld()); }); on("#shAi", function(){ aiAsk(ld()); });
  on("#shPhoto", photoFind); on("#shWish", wishSheet); on("#shCmp", cmpSheet); on("#shMat", matSheet); on("#shBrief", function(){ briefSheet(ld()); });
  box0.querySelectorAll("[data-shp]").forEach(function(b){ b.onclick = function(){ var d2 = ld(); d2.cur = b.getAttribute("data-shp"); sv(d2); draw(); }; });
  on("#shAddP", function(){ personSheet(null); }); on("#shEditP", function(){ personSheet(person(ld())); });
  on("#shScan", function(){ scanSheet("L"); }); on("#shMan", manSheet); on("#shKnown", knownSheet);
  on("#shChart", function(){ chartSheet(footOf(person(ld()))); }); on("#shFitter", function(){ share(fitterText(ld())); });
  box0.querySelectorAll("[data-sharch]").forEach(function(b){ b.onclick = function(){ var d2 = ld(); person(d2).arch = b.getAttribute("data-sharch"); sv(d2); draw(); }; });
  box0.querySelectorAll("[data-shtoe]").forEach(function(b){ b.onclick = function(){ var d2 = ld(); person(d2).toe = b.getAttribute("data-shtoe"); sv(d2); draw(); }; });
  box0.querySelectorAll("[data-shsex]").forEach(function(b){ b.onclick = function(){ var d2 = ld(); person(d2).sex = b.getAttribute("data-shsex"); sv(d2); draw(); }; });
  box0.querySelectorAll("[data-shctx]").forEach(function(b){ b.onclick = function(){ var k = b.getAttribute("data-shctx"); ST.ctx = ST.ctx === k ? "" : k; draw(); }; });
  box0.querySelectorAll("[data-shwear]").forEach(function(b){ b.onclick = function(){ toggleWear(b.getAttribute("data-shwear")); }; });
  box0.querySelectorAll("[data-shpair]").forEach(function(b){ b.onclick = function(){ pairSheet(b.getAttribute("data-shpair")); }; });
  box0.querySelectorAll("[data-sh3d]").forEach(function(b){ b.onclick = function(){ inside(b.getAttribute("data-sh3d")); }; });
  box0.querySelectorAll("[data-sh3m]").forEach(function(b){ b.onclick = function(){ model3d(b.getAttribute("data-sh3m")); }; });
  on("#shAdd", function(){ pairSheet(null); }); on("#shPack", packSheet); on("#shLace", laceSheet); on("#shOld", oldSheet); }
// answers shared between uses (budget, colour, time on feet) carry over when switching
function pickKeep(a){ var o = {}; ["budget", "col", "dur"].forEach(function(k){ if(a && a[k]) o[k] = a[k]; }); return o; }

root.FitShoe = {view: view, _: {sizesFor: sizesFor, sizeRange: sizeRange, widthClass: widthClass, fromPair: fromPair, measure: measure, order4: order4, homog: homog, build: build, footOf: footOf, wearDays: wearDays, pairKm: pairKm, cpw: cpw, packSet: packSet}};
if(typeof module !== "undefined" && module.exports) module.exports = root.FitShoe;
})(typeof window !== "undefined" ? window : this);
