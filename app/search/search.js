/* My Ihsan 0.8.09 (owner "Go" on the search proposal): one search for the whole app, in the ☰ menu.
   The left bar still filters pages; under it, "Inside the app" shows content results grouped by source, each with its own
   badge, a highlighted snippet and where it is. Sources load only when searched (lazy files), everything stays on the phone.
   AppSearch.run(q, H, onGroup(id, results, done)) · AppSearch.SRC (sources) · AppSearch.norm/terms/score (pure, for tests). ES5. */
(function(){ "use strict";
var H = null, CACHE = {}, SEQ = 0;
// Malay ↔ English ↔ spelling variants: a query word matches any word in its group
var SYN = [["solat","salat","sembahyang","prayer","prayers","shalat","salah"],["wuduk","wudhu","wudu","wuduk","ablution"],["puasa","fasting","fast","saum","shaum"],["zakat","zakah"],["haji","hajj"],["umrah","umra"],
  ["doa","dua","du'a","supplication"],["quran","koran","al-quran","alquran"],["ayat","ayah","verse","ayahs"],["nabi","prophet","rasul","rasulullah"],["masjid","mosque","surau"],["zikir","dhikr","zikr"],["sedekah","sadaqah","charity"],
  ["tahajjud","tahajud","qiyam"],["jenazah","janazah","funeral"],["nikah","kahwin","marriage","munakahat"],["mandi","ghusl","bath"],["tayamum","tayammum"],["haid","period","menstruation"],["kiblat","qibla","qiblah"],
  ["resepi","recipe","recipes"],["ayam","chicken"],["daging","beef","meat"],["ikan","fish"],["nasi","rice"],["buku","book","books"],["nota","note","notes"],["kalkulator","calculator"],["tetapan","settings","setting"],["tema","theme"]];
function uniq(a){ var o = []; a.forEach(function(x){ if(o.indexOf(x) < 0) o.push(x); }); return o; }
function norm(s){ s = String(s == null ? "" : s).toLowerCase(); try{ s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); }catch(e){}
  return s.replace(/[ً-ٰٟـۖ-ۭ]/g, "").replace(/[’'`ʼ‘"]/g, "").replace(/\s+/g, " "); }
// query → [[word, synonyms…], …]; every group must match
function terms(q){ return norm(q).replace(/[^\w؀-ۿÀ-ɏ -]+/g, " ").trim().split(" ").filter(function(w){ return w.length > 0; }).map(function(w){ var alt = [w]; SYN.forEach(function(g){ if(g.indexOf(w) >= 0) alt = alt.concat(g); }); return uniq(alt); }); }
function has(tn, T){ for(var i = 0; i < T.length; i++){ var ok = false; for(var j = 0; j < T[i].length; j++) if(tn.indexOf(T[i][j]) >= 0){ ok = true; break; } if(!ok) return false; } return true; }
// 100 exact title · 80 title starts with it · 60 a title word starts with it · 40 inside the title · 20 inside the text · 0 no match
function score(title, body, T, nt, nb){ var tn = nt != null ? nt : norm(title); if(!T.length) return 0;
  if(has(tn, T)){ var q = T.map(function(g){ return g[0]; }).join(" "); if(tn.trim() === q) return 100; var f = T[0];
    for(var j = 0; j < f.length; j++){ if(tn.indexOf(f[j]) === 0) return 80; } for(j = 0; j < f.length; j++){ if(tn.indexOf(" " + f[j]) >= 0) return 60; } return 40; }
  if(body && has(tn + " " + (nb != null ? nb : norm(body)), T)) return 20; return 0; }
function E(s){ return H && H.esc ? H.esc(String(s == null ? "" : s)) : String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function rx(T){ var w = []; T.forEach(function(g){ g.forEach(function(x){ if(x.length > 1 || T.length === 1) w.push(x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")); }); }); w.sort(function(a, b){ return b.length - a.length; }); return w.length ? new RegExp("(" + w.join("|") + ")", "gi") : null; }
// escaped text with the matched words in <mark>
function mark(s, T){ var r = rx(T), t = E(s); return r ? t.replace(r, "<mark>$1</mark>") : t; }
// ~140 characters of the text around the first match, marked
function snip(s, T, n){ s = String(s || "").replace(/\s+/g, " ").trim(); n = n || 140; var low = s.toLowerCase(), at = -1;
  T.forEach(function(g){ g.forEach(function(x){ var i = low.indexOf(x); if(i >= 0 && (at < 0 || i < at)) at = i; }); });
  var a = Math.max(0, at - Math.floor(n / 3)), b = Math.min(s.length, a + n); if(at < 0){ a = 0; b = Math.min(s.length, n); }
  return (a > 0 ? "…" : "") + mark(s.slice(a, b), T) + (b < s.length ? "…" : ""); }
function L(a, b){ return H.L2x(a, b); }
function once(key, files, build, cb){ if(CACHE[key]){ cb(CACHE[key]); return; } var go = function(){ try{ CACHE[key] = build() || []; }catch(e){ CACHE[key] = []; } cb(CACHE[key]); };
  if(!files || !files.length) go(); else H.loadJs(files, go, function(){ CACHE[key] = []; cb([]); }); }
// rows: {t, b (text), p (where), go, nt, nb (normalised, cached)}
function rank(rows, T, max){ var out = []; for(var i = 0; i < rows.length; i++){ var r = rows[i]; if(r.nt == null){ r.nt = norm(r.t); r.nb = norm(r.b || ""); }
    var s = score(r.t, r.b, T, r.nt, r.nb); if(s) out.push({s: s + (r.w || 0), r: r}); }
  out.sort(function(a, b){ return b.s - a.s; }); return out.slice(0, max || 60).map(function(x){ var r = x.r; return {t: mark(r.t, T), p: r.p ? E(r.p) : "", s: x.s < 40 && r.b ? snip(r.b, T) : (r.sn ? snip(r.b, T) : ""), go: r.go}; }); }

/* ---------------- sources ---------------- */
var SRC = [
 {id: "set", ic: "⚙", ms: "Tetapan", en: "Settings", rows: function(cb){ cb(H.settings().map(function(x){ return {t: x.t, b: x.kw, p: L("Tetapan", "Settings"), go: x.go}; })); }},
 {id: "feat", ic: "📍", ms: "Ciri", en: "Features", rows: function(cb){ cb(H.features().map(function(x){ return {t: x.t, p: x.p, go: x.f}; })); }},
 {id: "quran", ic: "📖", ms: "Al-Quran", en: "Quran", rows: function(cb){ once("quran", ["quran/qmeta.js", "quran/quran_ms.js", "quran/qen.js"], function(){
     var M = window.QMETA, out = [], ms = H.quranMs(), en = window.QEN || [], sa = M.sa, si = 0, nm = window.QNAME_MS || [];
     M.s.forEach(function(s, i){ out.push({t: (i + 1) + ". " + s[1], b: s[2] + " " + (nm[i] || "") + " " + s[0], p: L("Surah", "Surah") + " · " + s[4] + L(" ayat", " ayat"), w: 30, go: H.go.quran(i + 1, 1)}); });
     for(var k = 0; k < en.length; k++){ while(si < sa.length - 1 && k >= sa[si + 1]) si++; var a = k - sa[si] + 1, tx = (H.en() || !ms ? en[k] : ms[k]) || "", other = (H.en() || !ms ? (ms ? ms[k] : "") : en[k]) || "";
       out.push({t: M.s[si][1] + " " + (si + 1) + ":" + a, b: tx + " ¶ " + other, p: L("Ayat", "Verse"), sn: 1, go: H.go.quran(si + 1, a)}); }
     return out; }, cb); }},
 {id: "doa", ic: "🤲", ms: "Doa & hadis", en: "Doa & hadith", rows: function(cb){ var out = [];
     (window.DOA || []).forEach(function(c){ var cat = H.catName(c); (c.items || []).forEach(function(it){ var t = H.L2x(it.t_ms, it.t_en); if(!t) return; out.push({t: t, b: (it.ms || "") + " " + (it.en || "") + " " + (it.ar || "") + " " + (it.src || ""), p: "Doa" + (cat ? " › " + cat : ""), go: H.go.doa(t)}); }); });
     (window.HADITH_DAILY || []).forEach(function(h){ var t = H.L2x(h.ms, h.en); out.push({t: t.length > 70 ? t.slice(0, 68) + "…" : t, b: h.ms + " " + h.en + " " + h.src, p: L("Hadis", "Hadith") + " · " + h.src, go: H.go.hadith(h)}); });
     cb(out); }},
 {id: "fiqh", ic: "⚖", ms: "Fiqh", en: "Fiqh", rows: function(cb){ once("fiqh", ["fiqh/fiqh_data.js"], function(){ var out = [], id = 0;
     var walk = function(n, path){ var me = id++; if(me > 0){ out.push({t: n.t, b: (n.d || []).map(function(d){ return d.x || ""; }).join(" "), p: "Fiqh Syafi'i" + (path.length ? " › " + path.slice(-2).join(" › ") : "") + (n.p ? " · " + L("hlm. ", "p. ") + n.p : ""), sn: 1, go: H.go.fiqh(me)}); }
       (n.c || []).forEach(function(c){ walk(c, me > 0 ? path.concat([n.t]) : path); }); };
     walk(window.FIQH_DATA, []); return out; }, cb); }},
 {id: "rcp", ic: "🍲", ms: "Resepi", en: "Recipes", rows: function(cb){ var l = H.load("ihsan_recipes", []); if(!Array.isArray(l)) l = [];
     cb(l.map(function(r){ var ing = (r.ing || []).map(function(x){ return typeof x === "string" ? x : (x.raw || x.name || ""); }).join(" · "), st = (r.steps || []).map(function(x){ return typeof x === "string" ? x : (x.t || x.text || ""); }).join(" ");
       return {t: r.title || L("Resepi", "Recipe"), b: ing + " ¶ " + st, p: L("Resepi", "Recipes"), sn: 1, go: H.go.recipe(r.id)}; })); }},
 {id: "halal", ic: "🏷", ms: "Halal", en: "Halal", rows: function(cb){ once("halal", ["halal/halal_db.js"], function(){ var D = window.HALAL_DB, out = [], ST = {H: ["✅ Halal", "✅ Halal"], X: ["⛔ Haram", "⛔ Haram"], S: ["⚠️ Syubhah", "⚠️ Doubtful"]};
     Object.keys(D.E).forEach(function(c){ var e = D.E[c], st = ST[e[0]] || ["", ""], nt = Array.isArray(e[3]) ? H.L2x(e[3][0], e[3][1]) : "";
       out.push({t: c + " " + H.L2x(e[1], e[2]), b: e[1] + " " + e[2] + " " + nt, p: H.L2x(st[0], st[1]) + " · " + L("Kod E", "E-number"), sn: !!nt, go: H.go.halal()}); });
     D.K.forEach(function(k){ var st = ST[k[0]] || ["", ""], nt = Array.isArray(k[4]) ? H.L2x(k[4][0], k[4][1]) : ""; out.push({t: H.L2x(k[2], k[3]), b: String(k[1]).replace(/[\\|()[\]?*+^$]/g, " ") + " " + nt, p: H.L2x(st[0], st[1]) + " · " + L("Ramuan", "Ingredient"), sn: !!nt, go: H.go.halal()}); });
     return out; }, cb); }},
 {id: "book", ic: "📚", ms: "Buku", en: "Books", rows: function(cb){ var l = H.load("ihsan_books", []); if(!Array.isArray(l)) l = [];
     cb(l.map(function(b){ return {t: String(b.name || "").replace(/\.pdf$/i, ""), p: L("Buku", "Books") + (b.pages ? " · " + b.pages + L(" hlm.", " pages") : ""), w: 20, go: H.go.book(b.id, 0)}; })); },
   // text inside the PDFs (indexed once on the phone by BooksView.textIndex)
   more: function(T, cb){ H.bookText(function(BV){ if(!BV || !BV.textSearch){ cb([]); return; } BV.textSearch(null, norm, function(t){ return has(t, T); }, 40).then(function(hits){
       cb(hits.map(function(h){ return {t: mark(String(h.name || "").replace(/\.pdf$/i, ""), T), p: E(L("Buku", "Books") + " · " + L("hlm. ", "page ") + h.page), s: snip(h.text, T), go: H.go.book(h.id, h.page)}; })); }, function(){ cb([]); }); }); }},
 {id: "school", ic: "🎒", ms: "Sekolah", en: "School", rows: function(cb){ once("school", ["silibus/sidx.js"], function(){ return (window.SIDX_SK || []).map(function(x){ return {t: x[4], b: x[5], p: x[2] + " · " + x[1], sn: 1, go: H.go.school(x[0], x[3])}; }); }, cb); }},
 {id: "sirah", ic: "🐪", ms: "Sirah & sejarah", en: "Sirah & history", rows: function(cb){ once("sirah", ["sirah_data_0.js", "sirah_data_1.js", "sirah_data_2.js", "sirah_data_3.js", "history/hist.js"], function(){ var out = [];
     (window.SIRAH || []).forEach(function(e){ out.push({t: H.L2x(e.t[0], e.t[1]), b: (e.f ? H.L2x(e.f[0], e.f[1]) : "") + " " + (e.w ? e.w.join(" ") : ""), p: "Sirah ﷺ · " + (e.yt ? H.L2x(e.yt[0], e.yt[1]) : ""), sn: 1, go: H.go.sirah(e.id)}); });
     var EV = window.Hist && window.Hist._t ? window.Hist._t.EV : []; EV.forEach(function(e, i){ out.push({t: e[0] + " · " + H.L2x(e[3], e[4]), b: e[5] + " " + e[6] + " " + H.L2x(e[7], e[8]), p: L("Sejarah Islam", "Islamic history") + " · " + H.L2x(e[5], e[6]), sn: 1, go: H.go.hist(i)}); });
     return out; }, cb); }},
 {id: "mine", ic: "📝", ms: "Data saya", en: "My data", rows: function(cb){ var out = [];
     H.notes().forEach(function(n){ out.push({t: n.t, b: n.b, p: L("Nota", "Notes"), sn: 1, go: H.go.note(n.id)}); });
     var ev = H.load("ihsan_events", {}); ((ev && ev.list) || []).forEach(function(e){ out.push({t: e.n || L("Majlis", "Event"), b: (e.loc || "") + " " + (e.addr || "") + " " + (e.host || ""), p: L("Majlis", "Events") + (e.d ? " · " + e.d : ""), go: H.go.event(e.id)}); });
     var pt = H.load("ihsan_pets", {}), pl = Array.isArray(pt) ? pt : (pt && (pt.pets || pt.list)) || []; pl.forEach(function(p){ out.push({t: p.n || "", b: p.sp || "", p: L("Haiwan", "Pets"), go: H.go.page("alat/pets")}); });
     var ut = H.load("ihsan_util", {}); ((ut && ut.cd) || []).forEach(function(c){ out.push({t: (c.ic || "⏳") + " " + c.t, p: L("Kiraan detik", "Countdown") + " · " + c.d, go: H.go.page("alat/kit/cd")}); });
     cb(out.filter(function(r){ return r.t; })); }}
];

// run every source; onGroup(src, results) is called as each one finishes (books' inside text comes as a second call)
function run(q, h, onGroup){ H = h; var my = ++SEQ, T = terms(q); if(!T.length || norm(q).trim().length < 2) return my;
  SRC.forEach(function(src){ setTimeout(function(){ if(my !== SEQ) return; try{ src.rows(function(rows){ if(my !== SEQ) return; var res = rank(rows, T, 60); onGroup(src, res, !src.more);
        if(src.more) src.more(T, function(x){ if(my !== SEQ) return; onGroup(src, res.concat(x), true); }); }); }catch(e){ if(window.console) console.error(e); onGroup(src, [], true); } }, 0); });
  return my; }
function stop(){ SEQ++; }
window.AppSearch = {run: run, stop: stop, SRC: SRC, norm: norm, terms: terms, score: score, snip: snip, has: has, reset: function(k){ if(k) delete CACHE[k]; else CACHE = {}; }};
})();
