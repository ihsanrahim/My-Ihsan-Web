/* My Ihsan 0.8.53 (owner): quiz help. A small, faint "?" at the top right of every quiz question, the same in every quiz
   (School, Islamic quiz, Letters, Quran words, Kids World, and the rest). It helps without giving the answer away.
   - 0.8.56: every press shows the offline help at once and asks the AI at the same time (AI counts as on unless switched off in
     Settings). The AI's answer goes on top when it comes (about 25 s at most); if it fails, a red line says why and the offline help stays.
     Before the person answers, the AI gives a clue, never the answer: what it writes is checked and a sentence that gives it away is dropped.
     The dot shows the last press: green worked, red failed (tap it to test again), pulsing while asking.
   - Offline: Darjah 1 crosses out ONE wrong choice, once per question, nothing else. Darjah 2 to Form 5 (and other quizzes): a short
     note (source / root, and how to weigh the choices) that never holds the answer.
   - 0.8.55 (owner): no video at all. Offline, the hint quotes the topic notes that bear on the question (never a line with the answer).
   QuizHelp.add(host, I): host = the question card; I = {off (parent turned it off; default: ihsan_qhelp.off), id, q, o, a, els, lv:"d1"|"", lvn, subj, topic, sk, src, poss, after, done, isl, kind, en, notes, gloss, pairs, seq}
   Works in the app and inside the School frame (it then uses the parent's AI, browser and language). */
(function(){
"use strict";
var W = window, P = W, K = "ihsan_qhelp", MEM = {}, busy = false;
try{ if(W.parent && W.parent !== W && W.parent.ibQuizAI) P = W.parent; }catch(e){ P = W; }
function S0(){ try{ return JSON.parse(localStorage.getItem("ihsan_settings") || "{}") || {}; }catch(e){ return {}; } }
function isEn(I){ if(I && I.en != null) return !!I.en; return S0().lang === "en"; }
function L(I, ms, en){ return isEn(I) ? en : ms; }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function strip(h){ return String(h == null ? "" : h).replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'"); }
// text kept encoded once stripped ("<a>" as an answer is text, not a tag), so a second strip does not eat it
function enc(s){ return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function norm(s){ return strip(s).toLowerCase().replace(/[\u064b-\u0652\u0670\u0640]/g, "").replace(/\s+/g, " ").trim(); }
function reEsc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function ansText(I){ var a = I.a; if(a == null) return ""; if(typeof a === "number" && I.o && I.o[a] != null) return strip(I.o[a]); if(Array.isArray(a)) return ""; if(typeof a === "object") return ""; return strip(a); }
// does this text hold the answer? (short answers such as "5" only as a whole word)
function hasAns(t, ans){ var a = norm(enc(ans)); if(!a) return false; t = norm(t); if(a.length >= 3) return t.indexOf(a) >= 0;
  return new RegExp("(^|[^0-9a-z\\u00c0-\\u024f\\u0600-\\u06ff])" + reEsc(a) + "($|[^0-9a-z\\u00c0-\\u024f\\u0600-\\u06ff])").test(t); }
// keeps only the sentences without the answer (and, before answering, without "option B" style pointers)
function clean(t, ans, before){ var parts = String(t || "").match(/[^.!?\n]+[.!?]*/g) || [];
  return parts.filter(function(s){ if(hasAns(s, ans)) return false; if(before && /\b(option|choice|pilihan|jawapan(nya)? (ialah|adalah)|the answer is|answer:|jawapan:)\s*[a-e]?\b/i.test(s)) return false; return true; }).join(" ").replace(/\s+/g, " ").trim(); }
function done(I){ return typeof I.done === "function" ? !!I.done() : !!I.done; }
function st0(){ try{ return JSON.parse(localStorage.getItem(K) || "{}") || {}; }catch(e){ return {}; } }
function st1(o){ try{ localStorage.setItem(K, JSON.stringify(o)); }catch(e){} }
function aiCfg(){ try{ return JSON.parse(localStorage.getItem("ihsan_halal_ai") || "null"); }catch(e){ return null; } }
// none = AI not set up (no dot) · off = turned off in settings (red) · g = tested and working · r = failed (reason) · w = testing
// 0.8.56 (owner: "after new install all AI doesn't work… make any AI press immediately check it works and proceed, if not fall back
// immediately"): AI counts as on unless switched off; the dot only shows the last press (green worked, red failed, pulsing asking)
function aiOff(){ var c = aiCfg(); return !!(c && c.on === false); }
function state(){ if(aiOff()) return {k: "r", why: "off"};
  var s = st0(); if(busy) return {k: "w"}; if(s.bad && (!s.ok || s.bad.t > s.ok)) return {k: "r", why: s.bad.why || "server"}; if(s.ok) return {k: "g"}; return {k: "none"}; }
function whyText(I, w){ return w === "net" ? L(I, "Tiada internet", "No internet") : w === "limit" ? L(I, "Had AI untuk hari ini dicapai, cuba nanti", "AI limit reached for today, try later") :
  w === "off" ? L(I, "AI ditutup dalam Tetapan", "AI is off in settings") : L(I, "Pelayan AI tidak menjawab", "AI server not responding"); }
function why(e){ if(W.navigator && navigator.onLine === false) return "net"; if(e && e.why) return e.why; var m = String(e && e.message || e || "");
  if(/limit|had |had$|429|quota|kuota/i.test(m)) return "limit"; if(/internet|network|rangkaian|offline|failed to fetch/i.test(m)) return "net"; return "server"; }
function ask(msgs){ return new Promise(function(res, rej){ var f = P.ibQuizAI || W.ibQuizAI, fin = false;
  if(!f){ rej({why: "server"}); return; }
  var t = setTimeout(function(){ if(fin) return; fin = true; rej({why: "server", message: "timeout"}); }, QH.ms);
  f(msgs).then(function(x){ if(fin) return; fin = true; clearTimeout(t); x = String(x || "").trim(); if(!x) rej({why: "server", message: "empty"}); else res(x); },
    function(e){ if(fin) return; fin = true; clearTimeout(t); rej(e || {why: "server"}); }); }); }
function mark(ok, w){ var s = st0(); if(ok){ s.ok = Date.now(); } else { s.bad = {t: Date.now(), why: w || "server"}; } s.try = Date.now(); st1(s); paintAll(); }
// a test, only when the dot is tapped
function test(cb){ if(aiOff()){ paintAll(); if(cb) cb(false); return; } if(busy){ if(cb) cb(null); return; }
  busy = true; var s = st0(); s.try = Date.now(); st1(s); paintAll();
  ask([{role: "user", content: "Reply with the single word OK."}]).then(function(){ busy = false; mark(true); if(cb) cb(true); },
    function(e){ busy = false; mark(false, why(e)); if(cb) cb(false); }); }
function paintDot(d){ var s = state(); d.className = "qhDot" + (s.k === "g" ? " g" : s.k === "r" ? " r" : s.k === "w" ? " w" : "");
  d.title = s.k === "g" ? "AI ✓" : s.k === "r" ? whyText(d._I || {}, s.why) : ""; }
function paintAll(){ var l = document.querySelectorAll(".qhDot"), i; for(i = 0; i < l.length; i++) paintDot(l[i]); }
W.addEventListener("storage", function(e){ if(!e || e.key === K || e.key === "ihsan_halal_ai") paintAll(); });
function css(){ if(document.getElementById("qhCss")) return; var s = document.createElement("style"); s.id = "qhCss";
  s.textContent = ".qhHost{position:relative}.qhHost>:first-child:not(.qhW){padding-right:22px}" +
    ".qhW{position:absolute;top:5px;right:6px;display:flex;align-items:center;gap:1px;z-index:4;direction:ltr}" +
    ".qhB{-webkit-appearance:none;appearance:none;margin:0;padding:0;background:transparent;color:inherit;box-sizing:border-box;width:17px;height:17px;border-radius:50%;border:1px solid currentColor;font:600 9px/15px system-ui,-apple-system,sans-serif;text-align:center;opacity:.28;cursor:pointer;box-shadow:none;min-width:0;min-height:0;transition:opacity .15s}" +
    ".qhB:hover,.qhB:active,.qhB:focus-visible,.qhB.on{opacity:.85}.qhB.used{opacity:.14}" +
    ".qhDot{-webkit-appearance:none;appearance:none;margin:0;padding:0;border:0;background:transparent;width:12px;height:17px;display:none;cursor:pointer;position:relative;min-width:0;min-height:0;box-shadow:none}" +
    ".qhDot:before{content:'';position:absolute;left:3px;top:6px;width:6px;height:6px;border-radius:50%}" +
    ".qhDot.g,.qhDot.r,.qhDot.w{display:block}.qhDot.g:before{background:#34c759}.qhDot.r:before{background:#ff3b30}.qhDot.w:before{background:#8e8e93;animation:qhPu 1.2s infinite}" +
    "@keyframes qhPu{50%{opacity:.25}}@keyframes qhWg{25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}.qhWg{animation:qhWg .3s 2}" +
    ".qhX{text-decoration:line-through!important;opacity:.35!important;filter:grayscale(1);pointer-events:none}.qhX *{text-decoration:line-through}" +
    ".qhPop{margin:10px 0 2px;padding:10px 30px 8px 12px;border-radius:12px;background:rgba(127,127,127,.13);border:1px solid rgba(127,127,127,.22);font-size:.86em;line-height:1.45;position:relative;text-align:start;color:inherit;font-weight:400;white-space:normal}" +
    ".qhPop b.qhH{display:block;font-size:.74em;letter-spacing:.05em;text-transform:uppercase;opacity:.65;margin:0 0 2px}.qhPop p{margin:0 0 7px}" +
    ".qhClose{-webkit-appearance:none;appearance:none;position:absolute;top:4px;right:6px;border:0;background:transparent;color:inherit;opacity:.55;font-size:15px;line-height:1;padding:4px;cursor:pointer;min-width:0;min-height:0;box-shadow:none}" +
    ".qhAi{border-left:3px solid #8fb3ff;padding-left:8px}.qhNote{-webkit-appearance:none;appearance:none;border:1px solid rgba(127,127,127,.35);background:rgba(127,127,127,.1);color:inherit;font:inherit;font-size:.86em;border-radius:14px;padding:4px 10px;margin:0 0 6px;cursor:pointer}.qhFoot{font-size:.74em;opacity:.6;margin-top:2px}.qhFoot .qhRed{color:#ff3b30;opacity:1}.qhWait{opacity:.7}.qhWait i{display:inline-block;animation:qhPu 1s infinite}";
  (document.head || document.documentElement).appendChild(s); }
function hash(s){ var h = 0, i; s = String(s); for(i = 0; i < s.length; i++){ h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); }
function els(host, I){ var e = I.els; if(typeof e === "function") e = e(); else if(typeof e === "string") e = host.querySelectorAll(e); return e ? [].slice.call(e) : []; }
// the index of the right choice among the shown choices
function rightIdx(I){ if(typeof I.a === "number") return I.a; var a = norm(I.a), i; if(!I.o) return -1; for(i = 0; i < I.o.length; i++){ if(norm(I.o[i]) === a) return i; } return -1; }
function crossable(host, I){ return I.o && I.o.length >= 3 && rightIdx(I) >= 0 && els(host, I).length === I.o.length; }
function applyCross(host, I){ var m = MEM[I.id]; if(!m || m.x == null) return; var e = els(host, I)[m.x]; if(e){ e.classList.add("qhX"); e.setAttribute("aria-disabled", "true"); if("disabled" in e) e.disabled = true; } var b = host.querySelector(".qhB"); if(b) b.classList.add("used"); }
function cross(host, I){ var m = MEM[I.id] = MEM[I.id] || {}; var b = host.querySelector(".qhB");
  if(m.x != null){ if(b){ b.classList.remove("qhWg"); void b.offsetWidth; b.classList.add("qhWg"); } return; }
  var r = rightIdx(I), wrong = [], i; for(i = 0; i < I.o.length; i++){ if(i !== r && norm(I.o[i]) !== norm(I.o[r])) wrong.push(i); }
  if(!wrong.length) return; m.x = wrong[hash(I.id) % wrong.length]; applyCross(host, I); }
function kindOf(I){ if(I.kind && I.kind !== "mcq") return I.kind; if(!I.o || !I.o.length) return "open"; if(I.o.length === 2) return "tf";
  if(I.o.every(function(o){ return /^[\s\d.,\/%:+\-−x×÷=()RMm²³°]+[a-zA-Z%]{0,4}$/.test(strip(o)); })) return "num"; return "mcq"; }
// 0.8.55 (owner: "answer offline smarter, online also much more smarter, not all just cuba ingat"): the topic's own notes.
// Every line of the notes (sentences, list items, table rows, glossary) is scored by the words it shares with the question;
// the best two that do not give it away are the clue. A line is left out when it holds the answer (or one of them), both sides
// of a pair to match or sort, two steps of an order, or (true/false) most of the statement itself.
var STOP = {}; ("yang dan ialah adalah bagi untuk dengan dalam kepada pada dari daripada ini itu tersebut berikut antara manakah apakah " +
  "mana siapakah bagaimanakah mengapakah berapakah kenapa boleh akan telah sudah tidak bukan atau juga lebih paling oleh sebagai " +
  "setiap semua soalan pilih pilihan jawapan betul salah benar perkataan kata nyatakan kelaskan padankan susun isikan lengkapkan " +
  "pernyataan item tempat kosong berdasarkan contoh maksud the and for with which what who how why are was were this that these " +
  "those from into choose correct answer statement true false following each word means meaning").split(" ").forEach(function(w){ STOP[w] = 1; });
function words(t){ return norm(t).split(/[^0-9a-zÀ-ɏء-يٱ-ۿ']+/).filter(function(w){
  return !STOP[w] && (w.length >= 3 || (w.length === 2 && /[؀-ۿ]/.test(w))); }); }
// sentences ("..." and "cth." do not end one), each of at least three words unless it is a "word — meaning" row
function sents(t){ return (strip(t).replace(/\.{3}/g, "…").replace(/(\d)\.(?=\d)/g, "$1\u2024").replace(/\b(cth|dll|spt|eg|e\.g|i\.e|etc|no|bil|hlm|Dr|Prof)\./gi, "$1\u2024").match(/[^.!?\n]+[.!?]*/g) || [])
  .map(function(x){ return enc(x.replace(/\u2024/g, ".").trim()); }).filter(function(x){ return x.split(/\s+/).length >= 3; }); }
function ansList(I){ if(Array.isArray(I.a)) return I.a.map(function(x){ return typeof x === "number" && I.o ? strip(I.o[x]) : strip(x); }).filter(Boolean); var a = ansText(I); return a ? [a] : []; }
function keyW(I){ var k = {}, re = /«([^»]{2,60})»|<b>([^<]{2,60})<\/b>|"([^"]{2,60})"|“([^”]{2,60})”/g, m;
  while((m = re.exec(String(I.q || "")))) words(m[1] || m[2] || m[3] || m[4]).forEach(function(w){ k[w] = 1; }); return k; }
// words that tell one group apart (for "sort into groups": a line naming an item and its group's word gives it away)
function pairSides(I){ var ps = I.pairs || [], sec = {}, all = {}, i;
  ps.forEach(function(p){ sec[norm(p[1])] = p[1]; }); var keys = Object.keys(sec);
  keys.forEach(function(k){ words(sec[k]).forEach(function(w){ all[w] = (all[w] || 0) + 1; }); });
  return ps.map(function(p){ return {a: p[0], b: p[1], u: keys.length > 1 ? words(p[1]).filter(function(w){ return all[w] === 1 && w.length >= 4; }) : []}; }); }
// for a clue line: a one-word answer counts as a whole word, or (4 letters or more) inside any word that is not another choice ("dari" in "didari",
// not in "daripada" when that is a choice); true / false only as whole words ("salah" is not in "masalah")
function inLine(t, a, I, tf){ var w = norm(a); if(!/^[0-9a-z\u00c0-\u024f'-]{3,}$/.test(w)){
    if(/^<\w+>$/.test(norm(enc(a))) && hasAns(t, norm(enc(a)).slice(0, -1) + " ")) return true;   // "<a>" also as "<a href>"
    return hasAns(t, a); }
  var ow = {}; (I.o || []).forEach(function(o){ ow[norm(o)] = 1; });
  return norm(t).split(/[^0-9a-z\u00c0-\u024f'-]+/).some(function(x){ return x === w || (!tf && w.length >= 4 && x.indexOf(w) >= 0 && !ow[x]); }); }
function safe(t, I, ps){ var l = ansList(I), i, n = 0, k = kindOf(I);
  for(i = 0; i < l.length; i++) if(inLine(t, l[i], I, k === "tf")) return false;
  for(i = 0; i < ps.length; i++){ if(hasAns(t, ps[i].a) && (hasAns(t, ps[i].b) || ps[i].u.some(function(w){ return hasAns(t, w); }))) return false; }
  (I.seq || []).forEach(function(x){ if(hasAns(t, x)) n++; }); if(n >= 2) return false;
  // a line that says most of a statement to judge (true/false, or the I, II, III, IV kind) would judge it
  var tw = {}; words(t).forEach(function(w){ tw[w] = 1; });
  if(stmts(I).some(function(x){ var qw = words(x), h = 0; qw.forEach(function(w){ if(tw[w]) h++; }); return qw.length && h / qw.length >= 0.5; })) return false;
  if(k === "tf" && (I.o || []).some(function(o){ return inLine(t, o, I, true); })) return false;
  return true; }
function stmts(I){ if(kindOf(I) === "tf") return [strip(I.q)]; var m = strip(String(I.q || "").replace(/<br\s*\/?>/gi, "\n")).match(/^\s*(?:[IVX]{1,4}|[a-dPQRS])[.):]\s+.+$/gm);
  return m && m.length >= 2 ? m.map(function(x){ return x.replace(/^\s*(?:[IVX]{1,4}|[a-dPQRS])[.):]\s+/, ""); }) : []; }
function corpus(I){ var out = [], add = function(t, w){ t = enc(strip(t).replace(/\s+/g, " ").trim()); if(t.length >= 6 && t.length <= 260) out.push({t: t, w: w}); };
  (I.notes || []).forEach(function(b){ if(!b) return; var j = b.j, t = b.t;
    if(j === "t" && b.baris) b.baris.forEach(function(r){ if(Array.isArray(r)) add(r.map(strip).join(" — "), 1); });
    else if(Array.isArray(t)){ if(/^(l|lk|o)$/.test(j)) t.forEach(function(x){ sents(x).forEach(function(y){ add(y, 1); }); }); }
    else if(typeof t === "string" && /^(p|c|tt)$/.test(j)) sents(t).forEach(function(x){ add(x, 1); }); });
  (I.gloss || []).forEach(function(g){ if(Array.isArray(g)) add(strip(g[0]) + " — " + strip(g[1]), 1); });
  return out; }
// the best lines for this question, before it is answered
function clues(I, max){ var qw = words(I.q), key = keyW(I), qs = {}, ps = pairSides(I), seen = {}, k = kindOf(I), l = [], need;
  qw.forEach(function(w){ qs[w] = 1; }); need = Math.min(2, qw.length) || 1;
  // the teacher's explanation, but never its verdict ("Benar: II, III", "Tertib: …") or a worked sum
  sents(I.after || "").forEach(function(x){ if(k === "num" && (x.match(/\d+/g) || []).length >= 3) return;
    if(k === "tf" || /\b(benar|betul|salah|jawapan|answer|true|false|correct|wrong|tertib|urutan|order|padanan|yang lain)\b/i.test(x) || /\b[IVX]{1,4}\s*(,|dan|and)\s*[IVX]{1,4}\b/.test(x)) return; l.push({t: x, w: 3}); });
  l = l.concat(corpus(I));
  // a line about a wrong choice (what "daripada" is for) also helps: it rules one out; at most one such line, and never a line about two
  var al = ansList(I), wr = /^(mcq|isi|num)$/.test(k) ? (I.o || []).filter(function(o){ o = strip(o); return norm(o).length >= 2 && !al.some(function(a){ return norm(a) === norm(o); }); }) : [];
  // a word found in many lines of the topic ("surah", "ayat") counts half
  var lw = l.map(function(c){ return words(c.t); }), df = {}; lw.forEach(function(ws){ var u = {}; ws.forEach(function(w){ if(qs[w] && !u[w]){ u[w] = 1; df[w] = (df[w] || 0) + 1; } }); });
  var big = function(w){ return l.length >= 12 && df[w] > l.length * 0.08; };
  var sc = l.map(function(c, i){ var u = {}, v = 0, nw = wr.filter(function(o){ return inLine(c.t, o, {}, true); }).length, wo = nw === 1; if(nw > 1) return {ok: false}; lw[i].forEach(function(w){ if(qs[w] && !u[w]){ u[w] = 1; v += (key[w] ? 2 : 1) * (big(w) ? 0.5 : 1); } });
    return {t: c.t, v: (c.w === 3 ? v + 3 : v) + (wo ? 2 : 0), wo: wo, ok: c.w === 3 || v >= need || wo, i: i}; })
    .filter(function(c){ if(!c.ok) return false; var n = norm(c.t); if(seen[n]) return false; seen[n] = 1; return safe(c.t, I, ps); });
  sc.sort(function(a, b){ return b.v - a.v || a.t.length - b.t.length || a.i - b.i; });
  // the same fact twice ("عَمٌّ — bapa saudara" and "bapa saudara = عَمٌّ.") counts once
  var out = [], one = false, sig = {}; sc.forEach(function(c){ if(out.length >= (max || 2)) return; var k = words(c.t).sort().filter(function(w, i, a){ return a.indexOf(w) === i; }).join(" ");
    if(sig[k]) return; if(c.wo){ if(one) return; one = true; } sig[k] = 1; out.push(c.t); });
  return out; }
function hows(I, k, n, kw){ var q = kw ? "«" + kw + "»" : "";
  return k === "num" ? (n ? L(I, "Kira dahulu di kertas tanpa melihat pilihan, kemudian bandingkan. Semak unit, dan anggarkan: pilihan yang terlalu besar atau terlalu kecil boleh dibuang.", "Work it out on paper first without looking at the choices, then compare. Check the units, and estimate: choices far too big or too small can go.") :
      L(I, "Tulis langkah demi langkah di kertas. Selepas itu, anggarkan jawapan secara kasar untuk menyemak sama ada hasil anda munasabah.", "Write it step by step on paper. Then estimate roughly to check that your result makes sense.")) :
    k === "tf" ? L(I, "Bandingkan pernyataan itu dengan petunjuk di atas, perkataan demi perkataan. Satu perkataan yang berbeza (semua, sentiasa, tidak, hanya, nama atau nombor) sudah cukup untuk menjadikannya salah.", "Compare the statement with the clue above, word by word. One different word (all, always, not, only, a name or a number) is enough to make it false.") :
    k === "isi" ? L(I, "Baca ayat itu dengan setiap perkataan di tempat kosong. Hanya satu yang betul dari segi makna dan tatabahasa.", "Read the sentence with each word in the gap. Only one is right in both meaning and grammar.") :
    k === "susun" ? L(I, "Cari langkah yang mesti berlaku dahulu, kemudian yang mesti mengikutinya. Langkah terakhir biasanya hasil atau kesimpulan.", "Find the step that must come first, then the one that must follow it. The last step is usually the result or conclusion.") :
    k === "padankan" ? L(I, "Mulakan dengan pasangan yang paling pasti. Yang tinggal menjadi lebih mudah.", "Start with the pair you are surest of. The rest gets easier.") :
    k === "kumpul" ? L(I, "Uji setiap item dengan peraturan setiap kumpulan di atas. Jika ragu, cuba gunakan item itu dalam ayat.", "Test each item against each group's rule above. If unsure, try the item in a sentence.") :
    k === "open" ? L(I, "Tanya diri: soalan ini meminta makna, sebab, contoh atau langkah? Jawab dengan kata kunci daripada topik.", "Ask yourself: is it asking for a meaning, a reason, an example or a step? Answer with the key words of the topic.") :
    L(I, (q ? "Kata kunci: " + q + ". Semak setiap perinciannya, " : "Cari kata kunci dalam soalan, ") + "kemudian uji setiap satu: adakah ia sepadan sepenuhnya, atau hanya hampir sama? Buang yang hampir sama.",
      (q ? "Key words: " + q + ". Check every detail of it, " : "Find the key word in the question, ") + "then test each one: does it fit fully, or only nearly? Rule out the near misses."); }
function keyword(I, ans){ var m = String(I.q || "").match(/«([^»]{2,60})»|<b>([^<]{2,40})<\/b>/i); if(!m) return ""; var k = strip(m[1] || m[2]).trim(); return hasAns(k, ans) ? "" : k; }
// 0.8.56 (owner: "make all the quiz have a reference in notes"): the notes line this question rests on (after answering), for "📖 Lihat dalam nota"
function refLine(I){ var qw = words(I.q), qs = {}, al = ansList(I), best = null, bv = 0; qw.forEach(function(w){ qs[w] = 1; });
  (I.pairs || []).forEach(function(p){ al.push(strip(p[0])); }); (I.seq || []).forEach(function(x){ al.push(strip(x)); });
  corpus(I).forEach(function(c){ var u = {}, v = 0; words(c.t).forEach(function(w){ if(qs[w] && !u[w]){ u[w] = 1; v++; } });
    al.forEach(function(a){ if(inLine(c.t, a, I, false)) v += 4; }); if(v > bv){ bv = v; best = c.t; } });
  return bv >= 4 ? strip(best) : ""; }
// the offline note: a clue from the notes, how to weigh the choices, and where it comes from; never the answer
function note(I){ var ans = ansText(I), k = kindOf(I), n = I.o ? I.o.length : 0, kw = keyword(I, ans), h = "", src, poss, aft, cl = done(I) ? [] : clues(I, 2);
  src = I.src || [I.subj, I.lvn, I.topic ? L(I, "Topik: ", "Topic: ") + strip(I.topic) : "", I.sk ? "SK " + I.sk : ""].filter(Boolean).join(" · ");
  poss = I.poss || hows(I, k, n, kw);
  src = clean(src, ans, true); poss = clean(poss, ans, true);
  var hd = L(I, "Petunjuk · nota topik", "Clue · topic notes"); if(ansList(I).some(function(x){ return hasAns(hd, x); })) hd = "";   // the heading is never the answer ("Petunjuk")
  if(cl.length) h += '<b class="qhH">💡 ' + hd + '</b>' + cl.map(function(c){ var x = strip(c); return '<p' + (/[A-Za-z0-9]/.test(x) ? "" : ' dir="rtl"') + '>' + x.split(" — ").map(function(y){ return "<bdi>" + esc(y) + "</bdi>"; }).join(" — ") + '</p>'; }).join("");
  if(poss) h += '<b class="qhH">🧭 ' + L(I, "Cara", "How") + '</b><p>' + esc(poss) + '</p>';
  if(src) h += '<b class="qhH">📖 ' + L(I, "Sumber / asas", "Source / root") + '</b><p>' + esc(src) + '</p>';
  if(done(I) && I.after){ aft = strip(I.after).trim(); if(aft) h += '<b class="qhH">✅ ' + L(I, "Kenapa", "Why") + '</b><p>' + esc(aft) + '</p>'; }
  var nt = I.openNote ? (done(I) ? refLine(I) : cl.length ? strip(cl[0]) : "") : ""; (MEM[I.id] = MEM[I.id] || {}).nt = nt;
  if(nt) h += '<button type="button" class="qhNote" data-qhn="1">📖 ' + esc(L(I, done(I) ? "Rujukan dalam nota" : "Lihat dalam nota", done(I) ? "Reference in the notes" : "See it in the notes")) + '</button>';
  return h; }
function lvTxt(I){ return I.lvn || (I.lv === "d1" ? L(I, "Darjah 1", "Year 1") : ""); }
// the notes lines that bear on the question, for the AI (answer lines included: what the AI writes is filtered, not what it reads)
function refs(I, max){ var qw = words(I.q), qs = {}; qw.forEach(function(w){ qs[w] = 1; });
  return corpus(I).map(function(c, i){ var u = {}, v = 0; words(c.t).forEach(function(w){ if(qs[w] && !u[w]){ u[w] = 1; v++; } }); return {t: c.t, v: v, i: i}; })
    .filter(function(c){ return c.v > 0; }).sort(function(a, b){ return b.v - a.v || a.i - b.i; }).slice(0, max).map(function(c){ return strip(c.t); }); }
function prompt(I){ var en = isEn(I), d = done(I), ans = ansList(I).join(" | "), o = I.o || [], abc = "ABCDEFGH", k = kindOf(I), kid = I.lv === "d1", sec = "";
  if(ans) sec = "the right answer is: " + ans + (typeof I.a === "number" ? " (" + abc[I.a] + ")" : "");
  else if(I.pairs && I.pairs.length) sec = "the right matches are: " + I.pairs.map(function(p){ return strip(p[0]) + " → " + strip(p[1]); }).join("; ");
  else if(I.seq && I.seq.length) sec = "the right order is: " + I.seq.map(strip).join(" → ");
  var sys = "You are a warm, clever tutor for a " + (kid ? "young child (about 7 years old)" : "school student") + (lvTxt(I) ? " (" + lvTxt(I) + ", Malaysia)" : "") + ", helping with ONE quiz question. " +
    "Write " + (kid ? "2 or 3 very short, simple" : "3 to 5 short") + " sentences in " + (en ? "English" : "Bahasa Melayu (Malaysia)") + ". Plain text only: no lists, no headings, no markdown. " +
    (d ? "The student has already answered" + (sec ? "; " + sec : "") + ". Explain simply why it is right, and end with one short tip to remember it." :
      "The student has NOT answered yet. Give a REAL clue that is specific to THIS question and moves them closer. " +
      "Do NOT just tell them to try to remember, read again, think carefully or check the notes: that is not help. " +
      "Use one or two of these: explain the key word or rule the question tests, in simple words; give a similar example with different words or numbers and show how it works; " +
      (k === "mcq" || k === "num" || k === "isi" ? "say what ONE wrong choice means so they can rule it out (only one); " : "") +
      "point to the exact detail in the question that decides it. " +
      (k === "kumpul" || k === "padankan" ? "Never say which group or match any listed item has; explain the rule using an example that is not in the list. " : "") +
      (k === "susun" ? "Never give the order; explain what makes a step come first, using the idea. " : "") +
      (k === "tf" ? "Never say whether the statement is true or false. " : "") +
      (sec ? "SECRET, for you only: " + sec + ". Never write it, its words or its letter, and never say which choice is right: any sentence that holds it is deleted before the student sees it." : "Never give the answer.")) +
    (I.rule && !d ? " " + I.rule : "") +
    (I.isl ? " For Islamic topics keep to the mainstream Sunni teaching used in Malaysian schools, and do not invent hadith or verse numbers." : "");
  var r = refs(I, 6), u = (I.subj ? "Subject: " + strip(I.subj) + "\n" : "") + (I.topic ? "Topic: " + strip(I.topic) + "\n" : "") + "Question: " + strip(I.q) + "\n" +
    (o.length ? "Choices: " + o.map(function(x, i){ return abc[i] + ") " + strip(x); }).join("  ") + "\n" : "") +
    (I.after ? "Teacher's explanation (secret before answering): " + strip(I.after) + "\n" : "") +
    (r.length ? "From the topic notes:\n- " + r.join("\n- ") : "");
  return [{role: "system", content: sys}, {role: "user", content: u}]; }
// what the AI wrote, before answering: no sentence that gives it away, and at most one sentence about a wrong choice
function guard(t, I){ var ps = pairSides(I), o = I.o || [], one = false;
  return strip(clean((enc(t || "").match(/[^.!?\n]+[.!?]*/g) || []).filter(function(x){ if(!safe(x, I, ps)) return false;
    if(o.some(function(c){ return norm(c).length >= 2 && hasAns(x, c); })){ if(one) return false; one = true; } return true; }).join(" "), ansText(I), true)); }
function pop(host, I){ var p = host.querySelector(".qhPop"); if(!p){ p = document.createElement("div"); p.className = "qhPop"; p.setAttribute("dir", "auto"); var at = I.at && (typeof I.at === "string" ? host.querySelector(I.at) : I.at); if(at && at.parentNode) at.parentNode.insertBefore(p, at.nextSibling); else host.appendChild(p); } return p; }
function fill(host, I, body, foot){ var p = pop(host, I);
  p.innerHTML = '<button type="button" class="qhClose" aria-label="' + esc(L(I, "Tutup", "Close")) + '">×</button>' + body + (foot ? '<div class="qhFoot">' + foot + '</div>' : "");
  p.querySelector(".qhClose").onclick = function(e){ e.stopPropagation(); shut(host, I); };
  var nb = p.querySelector("[data-qhn]"); if(nb) nb.onclick = function(e){ e.stopPropagation(); var m = MEM[I.id]; if(m && m.nt && I.openNote) I.openNote(m.nt); };
  var m = MEM[I.id] = MEM[I.id] || {}; m.open = {body: body, foot: foot}; var b = host.querySelector(".qhB"); if(b) b.classList.add("on"); return p; }
function shut(host, I){ var p = host.querySelector(".qhPop"); if(p && p.parentNode) p.parentNode.removeChild(p); if(MEM[I.id]) MEM[I.id].open = null; var b = host.querySelector(".qhB"); if(b) b.classList.remove("on"); }
// the offline help: Darjah 1 crosses out one wrong choice (nothing to read); the rest get the note
function offBody(host, I){ if(I.lv === "d1" && crossable(host, I)){ cross(host, I); return ""; } return note(I); }
function offline(host, I, foot){ fill(host, I, offBody(host, I), foot); }
function aiP(t){ return '<p class="qhAi">' + esc(t) + '</p>'; }
function redFoot(I, w){ return '<span class="qhRed">●</span> ' + esc(whyText(I, w)) + " · " + esc(L(I, "bantuan luar talian", "offline help")); }
// every press: the offline help at once, and the AI asked at the same time; its answer goes on top when it comes
function press(host, I){ if(host.querySelector(".qhPop")){ shut(host, I); return; }
  var m = MEM[I.id] = MEM[I.id] || {}, key = done(I) ? "ai1" : "ai0", ob = offBody(host, I), before = !done(I);
  if(aiOff()){ fill(host, I, ob, redFoot(I, "off")); return; }
  if(m[key]){ fill(host, I, aiP(m[key]) + ob, "✨ AI"); return; }
  fill(host, I, ob, '<span class="qhWait">✨ ' + esc(L(I, "AI sedang menerangkan", "AI is explaining")) + ' <i>…</i></span>');
  busy = true; paintAll();
  ask(prompt(I)).then(function(t){ busy = false; mark(true); var c = before ? guard(t, I) : t.trim(); if(c.length >= 20) m[key] = c;
      if(!host.querySelector(".qhPop")) return;
      fill(host, I, (c.length >= 20 ? aiP(c) : "") + ob, c.length >= 20 ? "✨ AI" : "✨ AI · " + esc(L(I, "tiada penerangan yang selamat; nota luar talian", "no safe explanation; offline note"))); },
    function(e){ busy = false; var w = why(e); mark(false, w); if(host.querySelector(".qhPop")) fill(host, I, ob, redFoot(I, w)); }); }
// the dot: tapping it tests the AI now; the offline help is shown meanwhile
function dotTap(host, I, d){ var s = state(), ob = offBody(host, I);
  if(s.why === "off"){ fill(host, I, ob, redFoot(I, "off") + " · " + esc(L(I, "Hidupkan dalam Tetapan › AI.", "Turn it on in Settings › AI."))); return; }
  fill(host, I, ob, '<span class="qhWait">✨ ' + esc(L(I, "Menguji AI", "Testing the AI")) + ' <i>…</i></span>');
  test(function(ok){ if(!host.querySelector(".qhPop") || ok === null) return;
    fill(host, I, ob, ok ? "✅ " + esc(L(I, "AI berfungsi. Tekan ? untuk penerangan AI.", "AI works. Press ? for the AI explanation.")) : redFoot(I, state().why)); }); }
function add(host, I){ if(!host || !I) return; css(); I.id = String(I.id || hash(strip(I.q) + "|" + (I.o || []).join("|")));
  var old = host.querySelector(":scope > .qhW"); if(old) old.parentNode.removeChild(old);
  if(I.off || (I.off == null && st0().off)) return;
  host.classList.add("qhHost");
  var w = document.createElement("span"); w.className = "qhW";
  w.innerHTML = '<button type="button" class="qhDot" aria-label="AI"></button><button type="button" class="qhB" aria-label="' + esc(L(I, "Bantuan (tanpa jawapan)", "Help (no answer)")) + '">?</button>';
  host.appendChild(w); var d = w.querySelector(".qhDot"), b = w.querySelector(".qhB"); d._I = I; paintDot(d);
  b.onclick = function(e){ e.preventDefault(); e.stopPropagation(); press(host, I); };
  d.onclick = function(e){ e.preventDefault(); e.stopPropagation(); dotTap(host, I, d); };
  applyCross(host, I); var m = MEM[I.id]; if(m && m.open) fill(host, I, m.open.body, m.open.foot); }
var QH = W.QuizHelp = {add: add, test: test, state: state, ms: 25000, _: {hasAns: hasAns, clean: clean, note: note, prompt: prompt, clues: clues, guard: guard, refLine: refLine, kindOf: kindOf, MEM: MEM, reset: function(){ var k; for(k in MEM) delete MEM[k]; busy = false; }}};
})();
