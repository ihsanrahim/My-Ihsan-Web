/* My Ihsan 0.8.53 (owner): quiz help. A small, faint "?" at the top right of every quiz question, the same in every quiz
   (School, Islamic quiz, Letters, Quran words, Kids World, and the rest). It helps without giving the answer away.
   - AI first when AI is on and its last test passed (dot green). Before the person answers, the AI explains the idea only;
     after they answer, it may say why the right answer is right. What it writes is checked: a sentence that holds the answer is dropped.
   - AI fails (no internet, limit, server, about 8 s, empty): the offline help shows at once and the dot turns red with the reason.
     Later presses stay offline until a test passes again (quietly when a quiz opens or every 5 minutes, or at once when the red dot is tapped).
   - Offline: Darjah 1 crosses out ONE wrong choice, once per question, nothing else. Darjah 2 to Form 5 (and other quizzes): a short
     note (source / root, and how to weigh the choices) that never holds the answer.
   - One video for that exact question (0.8.54): the app searches YouTube for the question (natively, no key) and plays the top
     playable result in a locked player (quizhelp/ytplay.html on myihsan.app): no search, no other videos, nothing in YouTube can be
     tapped, full screen in the app, closed at the end or with ✕ / back. Islamic topics only from channels the owner approves (CH).
     Videos the owner adds (I.vid: id, start, end) play the same way.
   QuizHelp.add(host, I): host = the question card; I = {off (parent turned it off; default: ihsan_qhelp.off), id, q, o, a, els, lv:"d1"|"", lvn, subj, topic, sk, src, poss, after, done, isl, kind, yt, vid, en}
   Works in the app and inside the School frame (it then uses the parent's AI, browser and language). */
(function(){
"use strict";
var W = window, P = W, K = "ihsan_qhelp", MEM = {}, busy = false, iv = null;
try{ if(W.parent && W.parent !== W && W.parent.ibQuizAI) P = W.parent; }catch(e){ P = W; }
// approved YouTube channel handles for Islamic topics (owner's list; empty = no video links on Islamic topics)
var CH = [];
function S0(){ try{ return JSON.parse(localStorage.getItem("ihsan_settings") || "{}") || {}; }catch(e){ return {}; } }
function isEn(I){ if(I && I.en != null) return !!I.en; return S0().lang === "en"; }
function L(I, ms, en){ return isEn(I) ? en : ms; }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function strip(h){ return String(h == null ? "" : h).replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'"); }
function norm(s){ return strip(s).toLowerCase().replace(/\s+/g, " ").trim(); }
function reEsc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function ansText(I){ var a = I.a; if(a == null) return ""; if(typeof a === "number" && I.o && I.o[a] != null) return strip(I.o[a]); if(Array.isArray(a)) return ""; if(typeof a === "object") return ""; return strip(a); }
// does this text hold the answer? (short answers such as "5" only as a whole word)
function hasAns(t, ans){ var a = norm(ans); if(!a) return false; t = norm(t); if(a.length >= 3) return t.indexOf(a) >= 0;
  return new RegExp("(^|[^0-9a-z\\u00c0-\\u024f\\u0600-\\u06ff])" + reEsc(a) + "($|[^0-9a-z\\u00c0-\\u024f\\u0600-\\u06ff])").test(t); }
// keeps only the sentences without the answer (and, before answering, without "option B" style pointers)
function clean(t, ans, before){ var parts = String(t || "").match(/[^.!?\n]+[.!?]*/g) || [];
  return parts.filter(function(s){ if(hasAns(s, ans)) return false; if(before && /\b(option|choice|pilihan|jawapan(nya)? (ialah|adalah)|the answer is|answer:|jawapan:)\s*[a-e]?\b/i.test(s)) return false; return true; }).join(" ").replace(/\s+/g, " ").trim(); }
function done(I){ return typeof I.done === "function" ? !!I.done() : !!I.done; }
function st0(){ try{ return JSON.parse(localStorage.getItem(K) || "{}") || {}; }catch(e){ return {}; } }
function st1(o){ try{ localStorage.setItem(K, JSON.stringify(o)); }catch(e){} }
function aiCfg(){ try{ return JSON.parse(localStorage.getItem("ihsan_halal_ai") || "null"); }catch(e){ return null; } }
// none = AI not set up (no dot) · off = turned off in settings (red) · g = tested and working · r = failed (reason) · w = testing
function state(){ var c = aiCfg(); if(!c || c.on == null) return {k: "none"}; if(!c.on) return {k: "r", why: "off"};
  var s = st0(); if(busy) return {k: "w"}; if(s.bad && (!s.ok || s.bad.t > s.ok)) return {k: "r", why: s.bad.why || "server"}; if(s.ok) return {k: "g"}; return {k: "w"}; }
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
// a quiet test: when a quiz opens, every 5 minutes while red, or at once when the red dot is tapped
function test(cb){ var c = aiCfg(); if(!c || !c.on){ paintAll(); if(cb) cb(false); return; } if(busy){ if(cb) cb(null); return; }
  busy = true; var s = st0(); s.try = Date.now(); st1(s); paintAll();
  ask([{role: "user", content: "Reply with the single word OK."}]).then(function(){ busy = false; mark(true); if(cb) cb(true); },
    function(e){ busy = false; mark(false, why(e)); if(cb) cb(false); }); }
function maybeTest(){ var s = state(), t = st0().try || 0; if(s.k === "none" || s.k === "g" || (s.k === "r" && s.why === "off")) return; if(Date.now() - t >= QH.re) test(); }
function anyHost(){ return !!document.querySelector(".qhHost"); }
function tick(){ if(!iv) iv = setInterval(function(){ if(anyHost()) maybeTest(); }, 30000); }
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
    ".qhYt{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 6px}.qhYt button{-webkit-appearance:none;appearance:none;border:1px solid rgba(127,127,127,.35);background:rgba(127,127,127,.1);color:inherit;border-radius:999px;padding:4px 10px;font:inherit;font-size:.9em;cursor:pointer;min-height:0;box-shadow:none}" +
    ".qhFoot{font-size:.74em;opacity:.6;margin-top:2px}.qhFoot .qhRed{color:#ff3b30;opacity:1}.qhWait{opacity:.7}.qhWait i{display:inline-block;animation:qhPu 1s infinite}" +
    ".qhV{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483000;background:#000;color:#fff;display:flex;flex-direction:column}.qhV iframe{flex:1;width:100%;border:0;background:#000}" +
    ".qhVh{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 6px) 10px 6px;background:#111;font:600 14px/1.3 system-ui,-apple-system,sans-serif}.qhVh b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".qhVx{-webkit-appearance:none;appearance:none;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.2);color:#fff;font-size:18px;flex:none}" +
    ".qhV.big .qhVh{position:absolute;top:0;left:0;background:transparent;z-index:2}.qhV.big .qhVh b{display:none}.qhVm{position:absolute;left:0;right:0;top:45%;text-align:center;font-size:14px;opacity:.85;pointer-events:none}" +
    ".qhYt button[disabled]{opacity:.6}";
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
function keyword(I, ans){ var m = String(I.q || "").match(/<b>([^<]{2,40})<\/b>/i); if(!m) return ""; var k = strip(m[1]).trim(); return hasAns(k, ans) ? "" : k; }
// the offline note: where it comes from, and how to weigh the choices; never the answer
function note(I){ var ans = ansText(I), k = kindOf(I), n = I.o ? I.o.length : 0, kw = keyword(I, ans), h = "", src, poss, aft;
  src = I.src || [I.subj, I.lvn, I.topic ? L(I, "Topik: ", "Topic: ") + strip(I.topic) : "", I.sk ? "SK " + I.sk : ""].filter(Boolean).join(" · ");
  poss = I.poss || (k === "num" ? L(I, "Kira dahulu di kertas tanpa melihat pilihan, kemudian bandingkan. Semak unit, dan anggarkan: pilihan yang terlalu besar atau terlalu kecil boleh dibuang.", "Work it out on paper first without looking at the choices, then compare. Check the units, and estimate: choices far too big or too small can go.") :
    k === "tf" ? L(I, "Hanya dua pilihan. Baca soalan sekali lagi dan cari perkataan seperti semua, sentiasa, tidak atau hanya, kerana ia mengubah maksud.", "Only two choices. Read the question again and look for words like all, always, not or only, because they change the meaning.") :
    k === "isi" ? L(I, "Baca ayat itu dengan setiap perkataan di tempat kosong. Hanya satu yang betul dari segi makna dan tatabahasa.", "Read the sentence with each word in the gap. Only one is right in both meaning and grammar.") :
    k === "susun" ? L(I, "Cari langkah yang mesti berlaku dahulu, kemudian yang mesti mengikutinya. Langkah terakhir biasanya hasil atau kesimpulan.", "Find the step that must come first, then the one that must follow it. The last step is usually the result or conclusion.") :
    k === "padankan" ? L(I, "Mulakan dengan pasangan yang paling pasti. Yang tinggal menjadi lebih mudah.", "Start with the pair you are surest of. The rest gets easier.") :
    k === "open" ? L(I, "Tanya diri: soalan ini meminta makna, sebab, contoh atau langkah? Jawab dengan kata kunci daripada topik.", "Ask yourself: is it asking for a meaning, a reason, an example or a step? Answer with the key words of the topic.") :
    L(I, "Ada " + n + " pilihan. Cari kata kunci dalam soalan" + (kw ? " (" + kw + ")" : "") + ", kemudian buang pilihan yang bercakap tentang perkara lain. Hanya satu yang sepadan sepenuhnya.", "There are " + n + " choices. Find the key word in the question" + (kw ? " (" + kw + ")" : "") + ", then rule out the choices about something else. Only one fits it fully."));
  src = clean(src, ans, true); poss = clean(poss, ans, true);
  if(src) h += '<b class="qhH">📖 ' + L(I, "Sumber / asas", "Source / root") + '</b><p>' + esc(src) + '</p>';
  if(poss) h += '<b class="qhH">🧭 ' + L(I, "Kemungkinan", "Possibilities") + '</b><p>' + esc(poss) + '</p>';
  if(done(I) && I.after){ aft = strip(I.after).trim(); if(aft) h += '<b class="qhH">✅ ' + L(I, "Kenapa", "Why") + '</b><p>' + esc(aft) + '</p>'; }
  return h; }
function lvTxt(I){ return I.lvn || (I.lv === "d1" ? L(I, "Darjah 1", "Year 1") : ""); }
function prompt(I){ var en = isEn(I), d = done(I), ans = ansText(I), o = I.o || [], abc = "ABCDEFGH";
  var sys = "You help a " + (I.lv === "d1" ? "young child (about 7 years old)" : "school student") + (lvTxt(I) ? " (" + lvTxt(I) + ", Malaysia)" : "") + " with one quiz question. " +
    "Write 3 to 5 short, kind sentences in " + (en ? "English" : "Bahasa Melayu (Malaysia)") + ". Plain text only: no lists, no headings, no markdown. " +
    (d ? "The student has already answered. The right answer is: " + ans + ". Explain simply why it is right." :
      "The student has NOT answered yet. Explain the idea, rule or meaning behind the question so they can work it out themselves. " +
      "Never give the answer. Never say, hint at, rule out, rank or compare any of the choices, and never name an option letter. Do not use the words of the right choice.") +
    (I.rule && !d ? " " + I.rule : "") +
    (I.isl ? " For Islamic topics keep to the mainstream Sunni teaching used in Malaysian schools, and do not invent hadith or verse numbers." : "");
  var u = (I.subj ? "Subject: " + strip(I.subj) + "\n" : "") + (I.topic ? "Topic: " + strip(I.topic) + "\n" : "") + "Question: " + strip(I.q) + "\n" +
    (o.length ? "Choices: " + o.map(function(x, i){ return abc[i] + ") " + strip(x); }).join("  ") : "");
  return [{role: "system", content: sys}, {role: "user", content: u}]; }
// 0.8.54 (owner: "the YouTube is full and can search, kids can be distracted; just 1 video for that exact question, in the app player,
// so they can't go to any other video"): one video, found by searching the exact question (natively, no key), played locked in ytplay.html
function vq(I){ var q = strip(I.q || "").replace(/_{2,}|＿+/g, " ").replace(/[^0-9A-Za-z\u00c0-\u024f\u0600-\u06ff'\s-]/g, " ").replace(/\s+/g, " ").trim(), s = strip(I.subj || ""), lv = lvTxt(I);
  if(q.length > 90) q = q.slice(0, 90).replace(/\s+\S*$/, ""); q = (q + " " + s + " " + lv).replace(/\s+/g, " ").trim();
  return q.length < 6 || hasAns(q, ansText(I)) ? "" : q; }
function vSrc(I){ var q = vq(I); if(!q) return []; if(I.isl) return (QH.CH || []).map(function(c){ return "https://www.youtube.com/@" + encodeURIComponent(c) + "/search?query=" + encodeURIComponent(q); });
  return ["https://www.youtube.com/results?search_query=" + encodeURIComponent(q) + "&sp=EgIQAQ%253D%253D"]; }
// real video ids from a YouTube results page (plain or escaped JSON), videos first, at most 5
function vIds(h){ var out = [], m, re = /(?:"|\\x22)videoRenderer(?:"|\\x22):(?:\{|\\x7b)(?:"|\\x22)videoId(?:"|\\x22):(?:"|\\x22)([A-Za-z0-9_-]{11})/g; h = String(h || "");
  while((m = re.exec(h)) && out.length < 5){ if(out.indexOf(m[1]) < 0) out.push(m[1]); }
  if(!out.length){ re = /(?:"|\\x22)videoId(?:"|\\x22):(?:"|\\x22)([A-Za-z0-9_-]{11})/g; while((m = re.exec(h)) && out.length < 5){ if(out.indexOf(m[1]) < 0) out.push(m[1]); } }
  return out; }
function findVids(I, cb){ var m = MEM[I.id] = MEM[I.id] || {}; if(m.vids){ cb(m.vids); return; } var l = vSrc(I), f = P.ibFetch || W.ibFetch, k = 0;
  if(!l.length || !f){ cb([]); return; }
  var next = function(){ if(k >= l.length){ m.vids = []; cb([]); return; } f(l[k++], function(st, body){ var v = st >= 200 && st < 300 ? vIds(body) : []; if(v.length){ m.vids = v; cb(v); } else next(); }); };
  next(); }
// the locked player: always in the top window (so it covers the whole app and the back button closes it)
function play(v){ if(P !== W && P.QuizHelp && P.QuizHelp.play) return P.QuizHelp.play(v);
  var ids = v.ids || [v.id], en = v.en != null ? v.en : isEn(null), url = QH.player + "?v=" + ids.map(encodeURIComponent).join(",") + (v.s ? "&s=" + (+v.s) : "") + (v.e ? "&e=" + (+v.e) : "") + "&l=" + (en ? "en" : "ms");
  // Android: its own window with no app bridge, so YouTube's code never reaches the app (MainActivity.playVideo)
  var N = W.Native; if(N && N.playVideo){ N.playVideo(url); return null; }
  css(); shutV(); var d = document.createElement("div"); d.className = "qhV"; d.id = "qhV";
  d.innerHTML = '<div class="qhVh"><button type="button" class="qhVx" aria-label="' + esc(en ? "Close" : "Tutup") + '">✕</button><b>' + esc(v.t || "Video") + '</b></div><iframe allow="autoplay; encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><div class="qhVm"></div>';
  var f = d.querySelector("iframe"),
    load = function(){ f.src = url; },
    msg = function(e){ if(e.source !== f.contentWindow) return; var j; try{ j = typeof e.data === "string" ? JSON.parse(e.data) : e.data; }catch(x){ return; } if(!j || !j.qhv) return;
      if(j.ev === "end") close(); else if(j.ev === "big") d.classList.toggle("big"); } ,
    close = function(){ W.removeEventListener("message", msg); f.src = "about:blank"; if(d.parentNode) d.parentNode.removeChild(d); QH._open = null; };
  W.addEventListener("message", msg); d.querySelector(".qhVx").onclick = close; QH._open = close;
  document.body.appendChild(d); load(); return d; }
function shutV(){ if(QH && QH._open){ QH._open(); return true; } return false; }
function pop(host, I){ var p = host.querySelector(".qhPop"); if(!p){ p = document.createElement("div"); p.className = "qhPop"; p.setAttribute("dir", "auto"); var at = I.at && (typeof I.at === "string" ? host.querySelector(I.at) : I.at); if(at && at.parentNode) at.parentNode.insertBefore(p, at.nextSibling); else host.appendChild(p); } return p; }
function fill(host, I, body, foot){ var p = pop(host, I), v = I.vid || [], can = v.length || vSrc(I).length, mv = MEM[I.id] && MEM[I.id].vids;
  p.innerHTML = '<button type="button" class="qhClose" aria-label="' + esc(L(I, "Tutup", "Close")) + '">×</button>' + body +
    (can ? '<div class="qhYt"><button type="button" data-qhv="1"' + (mv && !mv.length ? " disabled" : "") + '>' + (mv && !mv.length ? esc(L(I, "Tiada video untuk soalan ini", "No video for this question")) : "▶ " + esc(L(I, "Video soalan ini", "Video for this question"))) + '</button></div>' : "") +
    (foot ? '<div class="qhFoot">' + foot + '</div>' : "");
  p.querySelector(".qhClose").onclick = function(e){ e.stopPropagation(); shut(host, I); };
  var vb = p.querySelector("[data-qhv]"); if(vb) vb.onclick = function(e){ e.stopPropagation(); var t = strip(I.q || "").slice(0, 60);
    if(v.length){ play({id: v[0].id, s: v[0].s, e: v[0].e, t: v[0].n || t, en: isEn(I)}); return; }
    vb.disabled = true; vb.textContent = "… " + L(I, "Mencari video", "Finding a video");
    findVids(I, function(ids){ if(!document.body.contains(vb)) return; if(ids.length){ vb.disabled = false; vb.textContent = "▶ " + L(I, "Video soalan ini", "Video for this question"); play({ids: ids, t: t, en: isEn(I)}); }
      else vb.textContent = L(I, "Tiada video untuk soalan ini", "No video for this question"); }); };
  var m = MEM[I.id] = MEM[I.id] || {}; m.open = {body: body, foot: foot}; var b = host.querySelector(".qhB"); if(b) b.classList.add("on"); return p; }
function shut(host, I){ var p = host.querySelector(".qhPop"); if(p && p.parentNode) p.parentNode.removeChild(p); if(MEM[I.id]) MEM[I.id].open = null; var b = host.querySelector(".qhB"); if(b) b.classList.remove("on"); }
function offline(host, I, foot){ if(I.lv === "d1" && crossable(host, I)){ cross(host, I); if(foot) fill(host, I, "", foot); return; } fill(host, I, note(I), foot); }
function press(host, I){ if(host.querySelector(".qhPop")){ shut(host, I); return; }
  var s = state(), m = MEM[I.id] = MEM[I.id] || {}, key = done(I) ? "ai1" : "ai0";
  if(s.k !== "g" && s.k !== "w"){ offline(host, I, s.k === "r" && I.lv !== "d1" ? '<span class="qhRed">●</span> ' + esc(whyText(I, s.why)) + " · " + esc(L(I, "bantuan luar talian", "offline help")) : ""); return; }
  if(m[key]){ fill(host, I, "<p>" + esc(m[key]) + "</p>", "✨ AI"); return; }
  fill(host, I, '<p class="qhWait">✨ ' + esc(L(I, "AI sedang menerangkan", "AI is explaining")) + ' <i>…</i></p>', "");
  var ans = ansText(I), before = !done(I);
  ask(prompt(I)).then(function(t){ mark(true); var c = before ? clean(t, ans, true) : t.trim();
      if(!host.querySelector(".qhPop")) { if(c.length >= 20) m[key] = c; return; }
      if(c.length < 20){ offline(host, I, "✨ AI · " + esc(L(I, "nota luar talian", "offline note"))); return; }
      m[key] = c; fill(host, I, "<p>" + esc(c) + "</p>", "✨ AI"); },
    function(e){ var w = why(e); mark(false, w); if(!host.querySelector(".qhPop")) return; shut(host, I);
      offline(host, I, '<span class="qhRed">●</span> ' + esc(whyText(I, w)) + " · " + esc(L(I, "bantuan luar talian", "offline help"))); }); }
function dotTap(host, I, d){ var s = state(); if(s.k === "r"){ fill(host, I, "<p>" + esc(whyText(I, s.why)) + ". " + esc(s.why === "off" ? L(I, "Hidupkan dalam Tetapan › AI.", "Turn it on in Settings › AI.") : L(I, "Menguji AI semula…", "Testing the AI again…")) + "</p>", "");
    if(s.why !== "off") test(function(ok){ if(!host.querySelector(".qhPop")) return; fill(host, I, "<p>" + esc(ok ? L(I, "AI berfungsi semula. Tekan ? untuk penerangan.", "AI is working again. Press ? for an explanation.") : whyText(I, state().why) + ". " + L(I, "Bantuan luar talian masih ada.", "Offline help is still there.")) + "</p>", ""); }); return; }
  if(s.k === "g") fill(host, I, "<p>" + esc(L(I, "AI diuji dan berfungsi.", "AI tested and working.")) + "</p>", ""); }
function add(host, I){ if(!host || !I) return; css(); I.id = String(I.id || hash(strip(I.q) + "|" + (I.o || []).join("|")));
  var old = host.querySelector(":scope > .qhW"); if(old) old.parentNode.removeChild(old);
  if(I.off || (I.off == null && st0().off)) return;
  host.classList.add("qhHost");
  var w = document.createElement("span"); w.className = "qhW";
  w.innerHTML = '<button type="button" class="qhDot" aria-label="AI"></button><button type="button" class="qhB" aria-label="' + esc(L(I, "Bantuan (tanpa jawapan)", "Help (no answer)")) + '">?</button>';
  host.appendChild(w); var d = w.querySelector(".qhDot"), b = w.querySelector(".qhB"); d._I = I; paintDot(d);
  b.onclick = function(e){ e.preventDefault(); e.stopPropagation(); press(host, I); };
  d.onclick = function(e){ e.preventDefault(); e.stopPropagation(); dotTap(host, I, d); };
  applyCross(host, I); var m = MEM[I.id]; if(m && m.open) fill(host, I, m.open.body, m.open.foot);
  maybeTest(); tick(); }
var QH = W.QuizHelp = {add: add, test: test, state: state, play: play, back: shutV, player: "https://myihsan.app/app/quizhelp/ytplay.html", CH: CH, ms: 8000, re: 300000, _: {hasAns: hasAns, clean: clean, note: note, prompt: prompt, vq: vq, vSrc: vSrc, vIds: vIds, kindOf: kindOf, MEM: MEM, reset: function(){ var k; for(k in MEM) delete MEM[k]; busy = false; }}};
})();
