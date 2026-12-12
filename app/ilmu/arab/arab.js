/* My Ihsan 0.8.25 · Ilmu › 🗣 Sebut › Bertutur: Arabic lessons (owner: "make arab lesson speak, in ilmu > say (replace listen) > new subtab
   (speak) + (listen); start bottom; arab desert"). Spec: docs ilmu-arabic-spec.md (P1 + P2 parts listed in the notes).
   - Map: a 3D low-poly desert (extra/pathworld.js): one region per unit, the path starts at the bottom and climbs; the next lesson glows,
     any later lesson can be opened early (skip ahead).
   - Lesson = 10–14 exercises, the first ones being cards that are due today (Leitner boxes 0–5, due 0/1/3/7/16/35 days). A wrong answer
     drops the card one box and the exercise comes back 3–5 later. No hearts: mistakes just come back. Every wrong answer goes into the
     mistakes bank (max 200), replayed by "🔁 Kesilapan".
   - Exercise kinds: pic (word → picture), mean (word → meaning), tiles (meaning → tap Arabic words right-to-left), build (tap the
     letters; the word joins as you go), listen (hear → pick the Arabic), speak (say it; speech recogniser scored on normalised letters,
     ≥85% good, 60–84% close, else self-check), match (5 pairs), dialog (pick the reply, then say it), shout (Umrah: hear it, 3 s).
   - XP per day, daily goal 10/20/50, streak 🔥 with freezes ❄ earned every 7 days (max 2, nothing to buy), badges.
   Storage ihsan_arab {v, goal, set:{harakat, rom}, xp:{day:n}, streak:{n,best,last,fz}, done:{lessonId:stars}, cards:{id:[box,due,right,wrong]},
   miss:[ids], badges:{}}. ArabView.open(el, H) · ArabView._t (pure engines for tests). ES5. */
window.ArabView = (function(){
"use strict";
var H = null, en = false, host = null, layer = null, world = null, CUR = null;
var IV = [0, 1, 3, 7, 16, 35];
function L(a, b){ return en ? b : a; }
function m2(m){ return m ? (en ? m[1] : m[0]) : ""; }
function esc(s){ return H.esc(s == null ? "" : String(s)); }
function D(){ return window.ARAB_A1 || {units: [], words: {}, sents: {}, dialogs: {}}; }
function ymd(d){ d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function addDays(day, n){ var d = new Date(day + "T12:00:00"); d.setDate(d.getDate() + n); return ymd(d); }
function dayDiff(a, b){ return Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5); }
function st(){ var s = H.load("ihsan_arab", null) || {}; s.v = 1; s.goal = s.goal || 20; s.set = s.set || {harakat: 1, rom: 1}; s.xp = s.xp || {}; s.streak = s.streak || {n: 0, best: 0, last: "", fz: 0}; s.done = s.done || {}; s.cards = s.cards || {}; s.miss = s.miss || []; s.badges = s.badges || {}; return s; }
function save(s){ var ks = Object.keys(s.xp).sort(); if(ks.length > 120) ks.slice(0, ks.length - 120).forEach(function(k){ delete s.xp[k]; }); H.save("ihsan_arab", s); }
function item(id){ var d = D(); return d.words[id] ? {id: id, k: "w", x: d.words[id]} : d.sents[id] ? {id: id, k: "s", x: d.sents[id]} : null; }
function lessons(){ var out = []; D().units.forEach(function(u, ui){ u.lessons.forEach(function(l, li){ out.push({u: u, ui: ui, l: l, li: li}); }); }); return out; }

// ---------- Leitner (spec §6.1) ----------
function grade(s, id, ok, day){ day = day || ymd(); var c = s.cards[id] || [0, day, 0, 0];
  if(ok){ c[0] = Math.min(5, c[0] + 1); c[2]++; } else { c[0] = Math.max(0, c[0] - 1); c[3]++; if(s.miss.indexOf(id) < 0){ s.miss.unshift(id); s.miss = s.miss.slice(0, 200); } }
  c[1] = addDays(day, IV[c[0]]); s.cards[id] = c; return c; }
function due(s, day){ day = day || ymd(); return Object.keys(s.cards).filter(function(id){ return s.cards[id][1] <= day && item(id); }).sort(function(a, b){ return s.cards[a][0] - s.cards[b][0]; }); }
function known(s, id){ var c = s.cards[id]; return !!c && c[0] >= 3; }
// ---------- streak (spec §8): goal met today; a missed day uses a freeze; a freeze is earned every 7 days, max 2 ----------
function addXp(s, n, day){ day = day || ymd(); var before = s.xp[day] || 0; s.xp[day] = before + n;
  if(before < s.goal && s.xp[day] >= s.goal && s.streak.last !== day){ var k = s.streak, gap = k.last ? dayDiff(k.last, day) : 0;
    if(!k.last || gap > 1 + k.fz){ k.n = 1; } else { if(gap > 1) k.fz -= gap - 1; k.n++; }
    k.last = day; k.best = Math.max(k.best, k.n); if(k.n % 7 === 0) k.fz = Math.min(2, k.fz + 1); return true; } return false; }
function streakNow(s, day){ day = day || ymd(); var k = s.streak; if(!k.last) return 0; var gap = dayDiff(k.last, day); return gap <= 1 + k.fz ? k.n : 0; }

// ---------- speech (spec §7) ----------
function norm(t){ return String(t || "").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/[^ء-ي\s]/g, " ").replace(/\s+/g, " ").trim(); }
function lev(a, b){ var m = a.length, n = b.length, d = [], i, j; for(i = 0; i <= m; i++){ d[i] = [i]; } for(j = 1; j <= n; j++) d[0][j] = j;
  for(i = 1; i <= m; i++) for(j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
function score(heard, target){ var a = norm(heard).replace(/ /g, ""), b = norm(target).replace(/ /g, ""); if(!b) return 0; return Math.max(0, Math.round((1 - lev(a, b) / Math.max(a.length, b.length)) * 100)); }
function say(t, slow){ var x = slow ? String(t).split(/\s+/).join(" ، ") : t; ttsWatch(); if(!window.Native && (!window.speechSynthesis || (speechSynthesis.getVoices().length && !speechSynthesis.getVoices().some(function(v){ return /^ar/i.test(v.lang); })))) TTSBAD = true; try{ if(H.speakAr) H.speakAr(x); }catch(e){} }
function canListen(){ if(window.Native && H.N && H.N.listen && H.on) return !H.N.canListen || H.N.canListen(); return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
// 0.8.25b (owner: "the listen doesn't work"): the phone's recogniser needs the microphone permission first; a phone without an Arabic
// voice reports "nolang" (Settings › Text-to-speech): the lesson then says so and every listening exercise offers 👁 to show the text
var TTSBAD = false;
function ttsWatch(){ if(ttsWatch.on || !H.on) return; ttsWatch.on = 1; H.on("tts", function(r){ if(r && r.error){ TTSBAD = true; var w = document.getElementById("arTtsW"); if(w) w.style.display = ""; } }); }
function listen(cb){ if(window.Native && H.N && H.N.listen && H.on && H.N.hasPerm && !H.N.hasPerm("mic")){ var hp = function(p){ if(p.which !== "mic") return; H.off("perm", hp); if(p.granted) listen(cb); else { H.toast("🎤 " + L("Benarkan mikrofon untuk latihan sebutan", "Allow the microphone for speaking practice")); cb(null); } }; H.on("perm", hp); H.N.requestPerm("mic"); return; }
  if(window.Native && H.N && H.N.listen && H.on){ var h = function(r){ if(r.err != null){ H.off("speech", h); cb(null); return; } if(r.final){ H.off("speech", h); cb(String(r.t || "").split(" | ")); } }; H.off("speech", h); H.on("speech", h); H.N.listen("ar-SA"); return; }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition; if(!SR){ cb(null); return; } var r = new SR(), got = false; r.lang = "ar-SA"; r.maxAlternatives = 3;
  r.onresult = function(e){ got = true; var out = []; for(var k = 0; k < e.results[0].length; k++) out.push(e.results[0][k].transcript); cb(out); }; r.onerror = function(){ if(!got){ got = true; cb(null); } }; r.onend = function(){ if(!got){ got = true; cb(null); } }; try{ r.start(); }catch(e){ cb(null); } }

// ---------- building a lesson ----------
function shuffle(a, R){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor((R || Math.random)() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pool(){ var d = D(); return Object.keys(d.words); }
function letters(ar){ return norm(ar).replace(/ /g, "").split(""); }
// 0.8.25b (owner: "always start with lessons first, then the questions, make it more challenging but more fun, not just multiple choices"):
// every new word or sentence is TAUGHT first (a learn card: picture, sound, meaning, transliteration), then questioned twice: once to
// recognise it (picture / listen / meaning) and once to produce it (dictation, build the word, put the sentence together, fill the gap,
// translate back, speak). A memory flip game, matching, the guards' quick shout and a dialogue keep it playful; multiple choice is kept short.
function single(it){ return it.k === "w" && it.x.ar.indexOf(" ") < 0 && letters(it.x.ar).length <= 7; }
function gapOk(it){ return it.k === "s" && (it.x.w || []).some(function(wid){ var w = D().words[wid]; return w && it.x.ar.split(/\s+/).some(function(t){ return norm(t) === norm(w.ar); }); }); }
function recogFor(it){ if(it.k === "s") return ["listen", "rtiles"]; return ["listen"].concat(it.x.pic ? ["pic"] : [], ["mean"]); }
function prodFor(it){ if(it.k === "s") return ["tiles"].concat(gapOk(it) ? ["gap"] : [], ["speak"]); return (single(it) ? ["dict", "build"] : []).concat(["speak"]); }
function kindsFor(it){ return recogFor(it).concat(prodFor(it)); }
function build(lsn, s, R){ R = R || Math.random; var ids = (lsn.items || []).filter(function(id){ return item(id); }), ex = [], last = "", dueIds = due(s).filter(function(id){ return ids.indexOf(id) < 0; }).slice(0, 2), r1 = 0, r2 = 0, nMean = 0;
  var pick = function(list, rot){ var ks = list.filter(function(k){ return k !== last && !(k === "mean" && nMean >= 1); }); if(!ks.length) ks = list; var k = ks[rot % ks.length]; if(k === "mean") nMean++; last = k; return k; };
  ids.forEach(function(id){ ex.push({kind: "learn", id: id}); });                         // 1. lessons first
  last = ""; ids.forEach(function(id){ var it = item(id); ex.push({kind: pick(recogFor(it), r1++), id: id}); });   // 2. recognise
  var ws = ids.filter(function(id){ return D().words[id]; }); if(ws.length >= 3) ex.push({kind: "memory", ids: shuffle(ws, R).slice(0, 3)});
  dueIds.forEach(function(id){ var it = item(id); ex.push({kind: pick(prodFor(it), r2++), id: id}); });
  ids.forEach(function(id){ var it = item(id); ex.push({kind: pick(prodFor(it), r2++), id: id}); });               // 3. produce
  if(ws.length >= 4) ex.push({kind: "match", ids: ws.slice(0, 5)});
  if(lsn.shout) ws.slice(0, 3).forEach(function(id, k){ ex.splice(Math.min(ex.length, ids.length + 2 + k * 3), 0, {kind: "shout", id: id}); });
  if(lsn.dlg) ex.push({kind: "dialog", dlg: lsn.dlg});
  for(var i = ids.length + 1; i < ex.length; i++) if(ex[i].kind === ex[i - 1].kind && i + 1 < ex.length){ var t = ex[i]; ex[i] = ex[i + 1]; ex[i + 1] = t; }
  return ex.slice(0, ids.length + 18); }
function review(s, ids){ var ex = [], r = 0, last = ""; ids.slice(0, 12).forEach(function(id){ var it = item(id); if(!it) return; var ks = (r % 2 ? prodFor(it) : recogFor(it)).filter(function(k){ return k !== last; }); var k = ks[r % ks.length] || "listen"; ex.push({kind: k, id: id}); last = k; r++; }); return ex; }

// ---------- screens ----------
function open(el, h){ H = h; en = !!H.en(); host = el; css(); home(); }
function css(){ if(document.getElementById("arCss")) return; var s = document.createElement("style"); s.id = "arCss"; s.textContent =
  ".arHd{display:flex;align-items:center;gap:10px;padding:12px;border-radius:16px;background:linear-gradient(135deg,#7a4a1c,#c0612b 60%,#e3a857);color:#fff8ea;margin-bottom:8px}.arHd b{font-size:16px}.arHd small{display:block;opacity:.9;font-size:12px}" +
  ".arHd .arR{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#ffe08a calc(var(--p)*1%),rgba(255,255,255,.25) 0);flex:none}.arHd .arR i{width:36px;height:36px;border-radius:50%;background:#9b5a26;display:grid;place-items:center;font:700 13px sans-serif;font-style:normal}" +
  ".arHd .arS{margin-left:auto;text-align:right;font:800 15px sans-serif}.arAct{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:8px}.arAct button{border:1px solid #d2a86a;background:#fff8ea;color:#5a3510;border-radius:12px;padding:8px 4px;font:700 11.5px sans-serif;cursor:pointer}.arAct button span{display:block;font-size:19px}" +
  ".arMap{height:calc(100vh - 340px);min-height:360px;border-radius:16px;overflow:hidden;border:2px solid #c79a62}" +
  "#arLayer{position:fixed;inset:0;z-index:44;display:flex;flex-direction:column;background:linear-gradient(#fbf1dc,#f3e0bb);color:#2a1a0c;--fg:#2a1a0c;--card:#fffaf0;--line:#e2c48f;--mut:#7a6650;padding:env(safe-area-inset-top) 0 0;color-scheme:light}" +
  ".arTop{display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(#5a3510,#7a4a1c);color:#fbe9c4}.arTop .chip{background:rgba(255,255,255,.16);color:#fff}.arBar{flex:1;height:14px;border-radius:8px;background:rgba(255,255,255,.2);overflow:hidden}.arBar i{display:block;height:100%;background:linear-gradient(90deg,#e3b45a,#c0612b);transition:width .3s}" +
  ".arBody{flex:1;overflow:auto;padding:14px}.arQ small{display:block;font:800 11.5px sans-serif;letter-spacing:1.5px;color:#c0612b}.arQ b{display:block;font-size:19px;margin:4px 0 12px}" +
  ".arW{font-family:ScheherazadeL,var(--ar),serif;direction:rtl;font-size:40px;line-height:1.6;text-align:center;color:#3a230e}.arW.sm{font-size:30px}.arRom{text-align:center;color:#7a6650;font-style:italic;margin-top:-4px}.arTag{display:inline-block;font:700 11px sans-serif;background:#f6dcb0;border-radius:8px;padding:2px 8px;margin:4px auto;color:#7a3a14}" +
  ".arSay{display:flex;justify-content:center;gap:8px;margin:6px 0 10px}.arSay button{border:2px solid #c79a62;background:#fff8ea;border-radius:12px;padding:8px 14px;font-size:20px;cursor:pointer}" +
  ".arOpts{display:grid;grid-template-columns:1fr 1fr;gap:8px}.arOpts.one{grid-template-columns:1fr}.arO{border:2px solid #e2c48f;border-bottom-width:4px;background:#fffaf0;color:#2a1a0c;border-radius:12px;padding:12px;font:700 15px sans-serif;cursor:pointer;text-align:center}.arO .p{font-size:44px;display:block}.arO.ar{font:400 28px ScheherazadeL,serif;direction:rtl}" +
  ".arO.on{border-color:#2b8a94;background:#e6f4f2}.arO.ok{border-color:#6b7d2a;background:#eef3dc}.arO.no{border-color:#b5473a;background:#f8e1dc}.arO.gone{visibility:hidden}" +
  ".arLine{min-height:64px;border-bottom:2px solid #c79a62;display:flex;flex-wrap:wrap;gap:6px;direction:rtl;padding:8px 0;margin-bottom:12px}.arTiles{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;direction:rtl}" +
  ".arT{border:2px solid #e2c48f;border-bottom-width:4px;background:#fffaf0;border-radius:10px;padding:4px 12px;font:400 26px ScheherazadeL,serif;cursor:pointer;color:#2a1a0c}.arT.used{opacity:.25;pointer-events:none}" +
  ".arMic{display:block;margin:14px auto;width:96px;height:96px;border-radius:50%;border:0;font-size:40px;background:radial-gradient(circle at 35% 30%,#ffd9a8,#c0612b);box-shadow:0 6px 0 #7a3a14;cursor:pointer}.arMic.rec{animation:arPulse 1s infinite}@keyframes arPulse{50%{transform:scale(1.08);box-shadow:0 0 0 14px rgba(192,97,43,.2)}}" +
  ".arHeard{text-align:center;font:400 24px ScheherazadeL,serif;direction:rtl}.arHeard u{text-decoration-color:#b5473a;text-decoration-thickness:3px}.arScore{text-align:center;font:800 15px sans-serif;margin-top:4px}" +
  ".arTimer{height:6px;border-radius:4px;background:#e2c48f;overflow:hidden;margin-bottom:10px}.arTimer i{display:block;height:100%;width:100%;background:#b5473a;transition:width 3s linear}" +
  ".arChat{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}.arBub{max-width:84%;padding:8px 12px;border-radius:14px;background:#fffaf0;border:1px solid #e2c48f}.arBub.b{align-self:flex-end;background:#e6f4f2;border-color:#9fd0cb}.arBub .arW{font-size:24px;text-align:right}.arBub small{color:#7a6650}" +
  ".arFoot{padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:#f6e3bd;border-top:2px solid #d2a86a}.arFoot.good{background:#e4efcf;color:#3d5a14}.arFoot.bad{background:#f6dcd4;color:#8a2c1f}.arFb{margin-bottom:8px}.arFb b{font-size:17px}" +
  ".arGo{display:block;width:100%;border:0;border-radius:10px;padding:14px;font:800 15px sans-serif;letter-spacing:2px;color:#fff;background:linear-gradient(#d0763a,#b0521f);box-shadow:0 4px 0 #7a3a14;cursor:pointer}.arGo:disabled{background:#d8c7a6;box-shadow:0 4px 0 #b49f78}" +
  ".arFoot.good .arGo{background:linear-gradient(#7d9334,#5f7224);box-shadow:0 4px 0 #3d4c12}.arFoot.bad .arGo{background:linear-gradient(#c3583f,#9a3a26);box-shadow:0 4px 0 #6a2416}" +
  ".arDone{text-align:center;padding:30px 10px}.arDone .big{font-size:80px}.arRes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}.arRes div{border:2px solid #c79a62;border-radius:12px;padding:8px}.arRes b{display:block;font-size:20px}" +
  ".arPic{text-align:center;font-size:64px;line-height:1.1}.arBrk{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;direction:rtl;margin:8px 0}.arBrk span{display:flex;flex-direction:column;align-items:center;background:#fff8ea;border:1px solid #e2c48f;border-radius:10px;padding:4px 10px}.arBrk b{font:400 22px ScheherazadeL,serif}.arBrk small{font-size:11px;color:#7a6650;direction:ltr}" +
  ".arEye{text-align:center;min-height:0}.arWarn{background:#f6dcd4;color:#8a2c1f;font:600 12.5px sans-serif;padding:8px 14px;border-bottom:1px solid #e6b6a8}" +
  ".arLine.lat,.arTiles.lat{direction:ltr}.arT.lat{font:700 15px sans-serif;padding:8px 12px}.arGap{display:inline-block;min-width:70px;border-bottom:3px dashed #c0612b;color:#c0612b;text-align:center}.arGap.ok{color:#5f7224;border-color:#5f7224}.arGap.no{color:#b5473a;border-color:#b5473a}" +
  ".arMem{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;perspective:600px}.arC{position:relative;aspect-ratio:3/4;border:0;border-radius:12px;cursor:pointer;background:linear-gradient(135deg,#c0612b,#7a4a1c);color:#fff;transition:transform .35s;transform-style:preserve-3d;padding:4px}" +
  ".arC::after{content:'؟';position:absolute;inset:0;display:grid;place-items:center;font:700 34px ScheherazadeL,serif;color:#fbe9c4;backface-visibility:hidden}.arC span{display:none;color:#2a1a0c}.arC.up{transform:rotateY(180deg);background:#fffaf0;border:2px solid #e2c48f}.arC.up::after{display:none}.arC.up span{display:block;transform:rotateY(180deg)}.arC.got{background:#eef3dc;border-color:#6b7d2a}" +
  ".arC small{font:700 12px sans-serif}.arCombo{display:inline-block;margin-left:6px;font:800 13px sans-serif;color:#c0612b}" +
  ".arBank .row{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)}.arBank .arW{font-size:24px;flex:none;min-width:90px;text-align:right}.arBank small{color:var(--mut)}";
  document.head.appendChild(s); }
function goalPct(s){ return Math.min(100, Math.round((s.xp[ymd()] || 0) / s.goal * 100)); }
function home(){ if(!host || !document.body.contains(host)) return; if(world){ world.destroy(); world = null; } var s = st(), A = lessons(), first = -1, dueN = due(s).length;
  A.forEach(function(x, k){ if(first < 0 && !s.done[x.l.id]) first = k; });
  // 0.8.92 (owner: "if skip, or attempt any lesson, it should go back to the last attempt, not restart at start"): Continue and the map start at the last lesson tried (the next one once it is finished)
  var li = -1; if(s.lastAt) A.forEach(function(x, k){ if(x.l.id === s.lastAt) li = k; }); if(li >= 0){ if(s.done[s.lastAt] && li + 1 < A.length) li++; first = li; }
  host.innerHTML = '<div class="arHd"><div class="arR" style="--p:' + goalPct(s) + '"><i>' + (s.xp[ymd()] || 0) + '</i></div><div><b>🗣 ' + L("Bahasa Arab", "Arabic") + '</b><small>' + L("Fusha & perbualan · 5–10 minit sehari · sasaran ", "Fusha & conversation · 5–10 minutes a day · goal ") + s.goal + ' XP</small></div><div class="arS">🔥 ' + streakNow(s) + (s.streak.fz ? ' <small>❄ ' + s.streak.fz + '</small>' : '') + '</div></div>' +
    '<div class="arAct"><button id="arCont"><span>▶</span>' + L("Teruskan", "Continue") + '</button><button id="arRev"><span>🔁</span>' + L("Ulang ", "Review ") + dueN + '</button><button id="arMis"><span>❌</span>' + L("Kesilapan ", "Mistakes ") + s.miss.length + '</button><button id="arBank"><span>📚</span>' + L("Bank kata", "Word bank") + '</button></div>' +
    '<div class="arMap" id="arMap"></div><div class="mut tiny" style="margin:6px 2px">⚙ <a href="#" id="arSet">' + L("Sasaran & paparan", "Goal & display") + '</a> · ' + L("Teks Arab belum disemak oleh ustaz / guru bahasa Arab.", "The Arabic text is still waiting for review by an ustaz / Arabic teacher.") + '</div>';
  var go = function(n){ if(world){ world.destroy(); world = null; } var s3 = st(); s3.lastAt = A[n].l.id; save(s3); run(A[n].l, A[n]); };
  host.querySelector("#arCont").onclick = function(){ go(first < 0 ? 0 : first); };
  host.querySelector("#arRev").onclick = function(){ var ids = due(st()); if(!ids.length){ H.toast("✅ " + L("Tiada ulangan hari ini", "Nothing due today")); return; } run({id: "rev", t: ["Ulangan", "Review"], ex: review(st(), ids)}, null); };
  host.querySelector("#arMis").onclick = function(){ var s2 = st(); if(!s2.miss.length){ H.toast("🎉 " + L("Tiada kesilapan", "No mistakes")); return; } run({id: "mis", t: ["Kesilapan", "Mistakes"], ex: review(s2, s2.miss)}, null); };
  host.querySelector("#arBank").onclick = bank;
  host.querySelector("#arSet").onclick = function(e){ e.preventDefault(); settings(); };
  var nodes = A.map(function(x, k){ return {ic: x.l.id === "rev" ? "🔁" : ["📜", "🪔", "🏺", "🐪", "⛺", "🌴"][(x.li + x.ui) % 6], label: esc(m2(x.l.t)), st: s.done[x.l.id] ? "done" : k === first ? "cur" : "ahead", sec: x.ui, stars: s.done[x.l.id] || 0}; });
  var secs = D().units.map(function(u, i){ return {ic: u.ic, t: L("Unit ", "Unit ") + (i + 1) + " · " + esc(m2(u.t)), sub: esc(m2(u.d)), kind: u.kind}; });
  var tap = function(n){ if(nodes[n].st === "ahead"){ var ov = H.showSheet("🐪 " + L("Lompat ke hadapan?", "Skip ahead?"), '<div class="small">' + L("Anda boleh buka pelajaran ini sekarang. Laluan anda tetap bermula dari pelajaran pertama yang belum siap.", "You can open this lesson now. Your trail still starts at the first lesson you haven't finished.") + '</div><div class="btns" style="margin-top:12px"><button class="btn alt" id="arSkN">' + L("Batal", "Cancel") + '</button><button class="btn gold" id="arSkY">🐪 ' + L("Lompat ke sini", "Go here") + '</button></div>');
      ov.querySelector("#arSkN").onclick = function(){ H.closeOverlay(); }; ov.querySelector("#arSkY").onclick = function(){ H.closeOverlay(); go(n); }; return; } go(n); };
  var box = host.querySelector("#arMap"), mountW = function(){ if(!document.body.contains(box)) return; world = window.PathWorld.mount(box, {theme: "desert", nodes: nodes, secs: secs, at: first < 0 ? A.length - 1 : first, seed: 21, goLabel: L("MULA", "START"), hint: L("Seret untuk berjalan ↕", "Drag to travel ↕"), onTap: tap}); };
  if(window.PathWorld) window.PathWorld.need(H, mountW); else H.loadJs(["extra/pathworld.js"], function(){ window.PathWorld.need(H, mountW); }, function(){}); }
function settings(){ var s = st(), ov = H.showSheet("⚙ " + L("Bahasa Arab", "Arabic"), '<div class="snl">' + L("Sasaran harian", "Daily goal") + '</div><div class="chips">' + [[10, L("Santai", "Relaxed")], [20, L("Biasa", "Regular")], [50, L("Serius", "Serious")]].map(function(g){ return '<button class="chip' + (s.goal === g[0] ? " on" : "") + '" data-g="' + g[0] + '">' + g[1] + ' · ' + g[0] + ' XP</button>'; }).join("") + '</div>' +
    '<label class="set"><span>' + L("Tunjuk baris (harakat)", "Show harakat") + '</span><input type="checkbox" id="arH"' + (s.set.harakat ? " checked" : "") + '></label><label class="set"><span>' + L("Tunjuk sebutan rumi", "Show transliteration") + '</span><input type="checkbox" id="arRm"' + (s.set.rom ? " checked" : "") + '></label>' +
    '<div class="mut tiny">' + L("Streak ❄: dapat satu setiap 7 hari berturut-turut (paling banyak 2). Tiada apa untuk dibeli.", "Streak ❄: earn one for every 7 days in a row (2 at most). Nothing to buy.") + ' · ' + L("Terbaik: ", "Best: ") + s.streak.best + '</div>');
  ov.querySelectorAll("[data-g]").forEach(function(b){ b.onclick = function(){ var s2 = st(); s2.goal = +b.getAttribute("data-g"); save(s2); H.closeOverlay(); home(); }; });
  ov.querySelector("#arH").onchange = function(){ var s2 = st(); s2.set.harakat = this.checked ? 1 : 0; save(s2); }; ov.querySelector("#arRm").onchange = function(){ var s2 = st(); s2.set.rom = this.checked ? 1 : 0; save(s2); }; }
function bank(){ var s = st(), d = D(), f = "all";
  var ov = H.showSheet("📚 " + L("Bank kata", "Word bank"), '<div class="chips" id="arBf">' + [["all", L("Semua", "All")], ["new", L("Baharu", "New")], ["learn", L("Sedang belajar", "Learning")], ["known", L("Dikuasai", "Known")], ["miss", L("Kesilapan", "Mistakes")]].map(function(x){ return '<button class="chip' + (x[0] === f ? " on" : "") + '" data-f="' + x[0] + '">' + x[1] + '</button>'; }).join("") + '</div><div class="arBank" id="arBl"></div>');
  var paint = function(){ var ids = Object.keys(d.words).filter(function(id){ var c = s.cards[id]; return f === "all" || (f === "new" && !c) || (f === "learn" && c && c[0] < 3) || (f === "known" && c && c[0] >= 3) || (f === "miss" && s.miss.indexOf(id) >= 0); });
    ov.querySelector("#arBl").innerHTML = '<div class="mut tiny">' + ids.length + L(" perkataan", " words") + '</div>' + ids.map(function(id){ var w = d.words[id], c = s.cards[id]; return '<div class="row"><button class="chip" data-sp="' + id + '">🔊</button><span class="arW">' + esc(w.ar) + '</span><span><b>' + esc(m2(w.m)) + '</b><br><small>' + esc(w.rom) + (w.reg === "amm" ? ' · عامية → ' + esc(w.fusha) : '') + ' · ' + (c ? "📦" + c[0] : L("baharu", "new")) + '</small></span></div>'; }).join("");
    ov.querySelectorAll("[data-sp]").forEach(function(b){ b.onclick = function(){ say(d.words[b.getAttribute("data-sp")].ar); }; }); };
  ov.querySelectorAll("[data-f]").forEach(function(b){ b.onclick = function(){ f = b.getAttribute("data-f"); ov.querySelectorAll("[data-f]").forEach(function(x){ x.classList.toggle("on", x === b); }); paint(); }; }); paint(); }
function close(){ if(layer){ layer.remove(); layer = null; } home(); }
function hr(ar, s){ return s.set.harakat ? ar : String(ar).replace(/[ً-ٰٟ]/g, ""); }

// a lesson: x = {u, ui, l, li} for a map lesson, or null for a review
function run(lsn, x){ var s0 = st(), ex = lsn.ex || build(lsn, s0), i = 0, right = 0, wrong = 0, xpGot = 0, t0 = Date.now(), learned = {}, again = {}, combo = 0, bestCombo = 0; ttsWatch();
  if(layer) layer.remove(); layer = document.createElement("div"); layer.id = "arLayer"; layer.className = "noico"; document.body.appendChild(layer);
  var top = function(){ return '<div class="arTop"><button class="chip" id="arX">✕</button><div class="arBar"><i style="width:' + Math.round(i / Math.max(1, ex.length) * 100) + '%"></i></div><b>' + (combo >= 2 ? '🔥×' + combo + ' · ' : '') + '+' + xpGot + ' XP</b></div><div id="arTtsW" class="arWarn"' + (TTSBAD ? '' : ' style="display:none"') + '>🔇 ' + L("Tiada suara Arab pada telefon ini. Pasang di Tetapan › Teks ke pertuturan (pilih Arab). Sementara itu, ketik 👁 untuk melihat tulisan.", "No Arabic voice on this phone. Install it in Settings › Text-to-speech (choose Arabic). Meanwhile, tap 👁 to see the text.") + '</div>'; };
  var step = function(){ if(i >= ex.length){ finish(); return; } var e = ex[i], s = st(), it = e.id ? item(e.id) : null, w = it ? it.x : null, done = false, pick = null, extra = null;
    var opts = function(n, key, good){ var ids = shuffle(pool().filter(function(id){ return id !== e.id && D().words[id][key] && (key !== "pic" || D().words[id].pic !== w.pic); })).slice(0, n - 1); return shuffle(ids.concat([e.id])); };
    var head = function(sm, q){ return '<div class="arQ"><small>' + sm + '</small><b>' + q + '</b></div>'; };
    var word = function(big, rom){ return '<div class="arW' + (big ? "" : " sm") + '">' + esc(hr(w.ar, s)) + '</div>' + (rom && s.set.rom && w.rom ? '<div class="arRom">' + esc(w.rom) + '</div>' : '') + (w.reg === "amm" ? '<div style="text-align:center"><span class="arTag">عامية · fusha: ' + esc(w.fusha) + '</span></div>' : ''); };
    var sayBtns = function(eye){ return '<div class="arSay"><button data-say="0">🔊</button><button data-say="1">🐢</button>' + (eye ? '<button data-eye="1" title="' + esc(L("Tunjuk tulisan", "Show the text")) + '">👁</button>' : '') + '</div>' + (eye ? '<div class="arEye" id="arEye"></div>' : ''); };
    var body = "", canGo = false;
    if(e.kind === "learn"){ body = head("📖 " + L("BELAJAR", "LEARN") + (it.k === "s" ? " · " + L("AYAT", "SENTENCE") : ""), esc(m2(w.m))) + (w.pic ? '<div class="arPic">' + w.pic + '</div>' : '') + word(it.k === "w", true) + sayBtns() +
        (it.k === "s" && (w.w || []).length ? '<div class="arBrk">' + w.w.map(function(wid){ var ww = D().words[wid]; return ww ? '<span><b>' + esc(hr(ww.ar, s)) + '</b><small>' + esc(m2(ww.m)) + '</small></span>' : ''; }).join("") + '</div>' : '') +
        '<div class="mut small" style="text-align:center;margin-top:6px">' + L("Dengar, kemudian sebut sekali dengan kuat.", "Listen, then say it once out loud.") + '</div>'; }
    else if(e.kind === "dict"){ var lt0 = letters(w.ar), ds0 = shuffle("ابتثجحدرسعلمنهوي".split("").filter(function(c){ return lt0.indexOf(c) < 0; })).slice(0, 3), al0 = shuffle(lt0.concat(ds0)); pick = [];
      extra = {lt: lt0, al: al0}; body = head("✍️ " + L("DENGAR & EJA", "LISTEN & SPELL"), L("Dengar, kemudian bina perkataan itu", "Listen, then build the word")) + sayBtns(1) + '<div class="arW" id="arBw" style="min-height:70px"></div><div class="arTiles">' + al0.map(function(c, k){ return '<button class="arT" data-l="' + k + '">' + c + '</button>'; }).join("") + '</div><div style="text-align:center;margin-top:8px"><button class="chip" id="arBk">⌫</button></div>'; }
    else if(e.kind === "rtiles"){ var cl = function(t){ return String(t).replace(/[.,!?¿،؟:;()"]/g, "").split(/\s+/).filter(Boolean); }, mw = cl(m2(w.m)), dw = shuffle(Object.keys(D().sents).filter(function(id){ return id !== e.id; })).map(function(id){ return cl(m2(D().sents[id].m)); }).reduce(function(a, b){ return a.concat(b); }, []).filter(function(t){ return mw.indexOf(t) < 0; }).slice(0, 2), alm = shuffle(mw.concat(dw)); pick = [];
      extra = {toks: mw, all: alm, lat: true}; body = head("🔁 " + L("TERJEMAH", "TRANSLATE"), L("Susun maksud ayat ini", "Put the meaning together")) + word(false) + sayBtns() + '<div class="arLine lat" id="arLn"></div><div class="arTiles lat">' + alm.map(function(t, k){ return '<button class="arT lat" data-t="' + k + '">' + esc(t) + '</button>'; }).join("") + '</div>'; }
    else if(e.kind === "gap"){ var tk = w.ar.split(/\s+/), gi = -1; (w.w || []).forEach(function(wid){ var ww = D().words[wid]; if(gi < 0 && ww) tk.forEach(function(t, k){ if(gi < 0 && norm(t) === norm(ww.ar)) gi = k; }); }); if(gi < 0) gi = 0;
      var ans = tk[gi], gop = shuffle([ans].concat(shuffle(pool()).map(function(id){ return D().words[id].ar; }).filter(function(a){ return norm(a) !== norm(ans) && a.indexOf(" ") < 0; }).slice(0, 2))); pick = null; extra = {ans: ans, opts: gop};
      body = head("🧩 " + L("ISI TEMPAT KOSONG", "FILL THE GAP"), esc(m2(w.m))) + '<div class="arW sm">' + tk.map(function(t, k){ return k === gi ? '<span class="arGap" id="arGp">＿＿＿</span>' : esc(hr(t, s)); }).join(" ") + '</div><div class="arTiles" style="margin-top:12px">' + gop.map(function(t, k){ return '<button class="arT" data-g="' + k + '">' + esc(hr(t, s)) + '</button>'; }).join("") + '</div>'; }
    else if(e.kind === "memory"){ var cards = shuffle(e.ids.map(function(id){ return {id: id, a: 1}; }).concat(e.ids.map(function(id){ return {id: id, a: 0}; }))); pick = {up: [], got: 0, flips: 0}; extra = {cards: cards};
      body = head("🃏 " + L("PERMAINAN INGATAN", "MEMORY GAME"), L("Terbalikkan dua kad yang sepadan: Arab dan maksudnya", "Flip two cards that match: the Arabic and its meaning")) + '<div class="arMem">' + cards.map(function(c, k){ var ww = D().words[c.id]; return '<button class="arC" data-c="' + k + '"><span>' + (c.a ? '<b class="arW sm">' + esc(hr(ww.ar, s)) + '</b>' : (ww.pic ? '<b style="font-size:30px">' + ww.pic + '</b><br>' : '') + '<small>' + esc(m2(ww.m)) + '</small>') + '</span></button>'; }).join("") + '</div><div class="mut small" id="arMemN" style="text-align:center"></div>'; }
    else if(e.kind === "pic"){ var o = opts(4, "pic"); body = head(L("PILIH GAMBAR", "PICK THE PICTURE"), L("Yang mana satu?", "Which one is it?")) + word(1) + sayBtns() + '<div class="arOpts">' + o.map(function(id){ return '<button class="arO" data-o="' + id + '"><span class="p">' + D().words[id].pic + '</span></button>'; }).join("") + '</div>'; }
    else if(e.kind === "mean"){ var o2 = it.k === "w" ? opts(4, "ar") : shuffle(Object.keys(D().sents).filter(function(id){ return id !== e.id; })).slice(0, 2).concat([e.id]); o2 = shuffle(o2);
      body = head(L("MAKSUD", "MEANING"), L("Apa maksudnya?", "What does it mean?")) + word(it.k === "w") + sayBtns() + '<div class="arOpts one">' + o2.map(function(id){ return '<button class="arO" data-o="' + id + '">' + esc(m2(item(id).x.m)) + '</button>'; }).join("") + '</div>'; }
    else if(e.kind === "listen" || e.kind === "shout"){ var o3 = it.k === "w" ? opts(4, "ar") : shuffle(Object.keys(D().sents).filter(function(id){ return id !== e.id; })).slice(0, 3).concat([e.id]); o3 = shuffle(o3);
      body = (e.kind === "shout" ? head("📢 " + L("ASKAR MENJERIT!", "THE GUARD SHOUTS!"), L("Pilih maksudnya dalam 3 saat", "Pick the meaning within 3 seconds")) + '<div class="arTimer"><i id="arTm"></i></div>' : head("🎧 " + L("DENGAR", "LISTEN"), L("Ketik apa yang anda dengar", "Tap what you hear"))) + sayBtns(e.kind === "listen") +
        '<div class="arOpts' + (e.kind === "shout" || it.k === "s" ? " one" : "") + '">' + o3.map(function(id){ return '<button class="arO' + (e.kind === "shout" ? "" : " ar") + '" data-o="' + id + '">' + (e.kind === "shout" ? esc(m2(item(id).x.m)) : esc(hr(item(id).x.ar, s))) + '</button>'; }).join("") + '</div>'; }
    else if(e.kind === "tiles"){ var toks = w.ar.replace(/[،؟!.]/g, "").split(/\s+/).filter(Boolean), dist = shuffle(pool()).slice(0, 2).map(function(id){ return D().words[id].ar; }), all = shuffle(toks.concat(dist)); pick = [];
      extra = {toks: toks, all: all}; body = head(L("SUSUN AYAT", "TAP TO TRANSLATE"), esc(m2(w.m))) + sayBtns() + '<div class="arLine" id="arLn"></div><div class="arTiles">' + all.map(function(t, k){ return '<button class="arT" data-t="' + k + '">' + esc(hr(t, s)) + '</button>'; }).join("") + '</div>'; }
    else if(e.kind === "build"){ var lt = letters(w.ar), ds = shuffle("ابتثجحدرسعلمنهوي".split("").filter(function(c){ return lt.indexOf(c) < 0; })).slice(0, 2), al = shuffle(lt.concat(ds)); pick = [];
      extra = {lt: lt, al: al}; body = head(L("BINA PERKATAAN", "BUILD THE WORD"), esc(m2(w.m)) + (s.set.rom ? ' · <i>' + esc(w.rom) + '</i>' : '')) + sayBtns() + '<div class="arW" id="arBw" style="min-height:70px"></div><div class="arTiles">' + al.map(function(c, k){ return '<button class="arT" data-l="' + k + '">' + c + '</button>'; }).join("") + '</div><div style="text-align:center;margin-top:8px"><button class="chip" id="arBk">⌫</button></div>'; }
    else if(e.kind === "speak"){ body = head("🎤 " + L("SEBUT", "SPEAK"), L("Sebut dengan kuat", "Say it out loud")) + word(it.k === "w", true) + '<div style="text-align:center">' + esc(m2(w.m)) + '</div>' + sayBtns() + '<button class="arMic" id="arMic">🎤</button><div id="arHr"></div>' + (canListen() ? '' : '<div class="mut small" style="text-align:center">' + L("Tiada pengecaman suara: dengar, ulang dengan kuat, kemudian tanda sendiri.", "No speech recogniser: listen, say it aloud, then mark it yourself.") + '</div>'); }
    else if(e.kind === "match"){ var ids = e.ids, left = shuffle(ids), right2 = shuffle(ids); pick = {a: null, got: 0, miss: 0};
      body = head(L("PADANKAN", "MATCH THE PAIRS"), L("Ketik Arab, kemudian maksudnya", "Tap the Arabic, then its meaning")) + '<div class="arOpts">' + left.map(function(id, k){ return '<button class="arO ar" data-ma="' + id + '">' + esc(hr(D().words[id].ar, s)) + '</button><button class="arO" data-mb="' + right2[k] + '">' + esc(m2(D().words[right2[k]].m)) + '</button>'; }).join("") + '</div>'; }
    else if(e.kind === "dialog"){ var dl = D().dialogs[e.dlg] || [], pos = 0; extra = {dl: dl}; body = head(L("DIALOG", "DIALOGUE"), L("Pilih jawapan anda", "Choose your reply")) + '<div class="arChat" id="arCh"></div><div id="arDo"></div>'; }
    CUR = {e: e, w: w, extra: extra};
    layer.innerHTML = top() + '<div class="arBody">' + body + '</div><div class="arFoot" id="arF"><button class="arGo" id="arGo"' + (e.kind === "speak" || e.kind === "match" || e.kind === "dialog" || e.kind === "memory" ? ' style="display:none"' : e.kind === "learn" ? '' : ' disabled') + '>' + (e.kind === "learn" ? L("TERUSKAN", "CONTINUE") : L("SEMAK", "CHECK")) + '</button></div>';
    layer.querySelector("#arX").onclick = function(){ if(confirm(L("Keluar? Kemajuan pelajaran ini disimpan setakat ini.", "Leave? What you answered so far is kept."))) close(); };
    var B = layer.querySelector(".arBody"), go = layer.querySelector("#arGo");
    B.querySelectorAll("[data-say]").forEach(function(b){ b.onclick = function(){ say(w ? w.ar : "", b.getAttribute("data-say") === "1"); }; });
    var eye = B.querySelector("[data-eye]"); if(eye) eye.onclick = function(){ var ey = B.querySelector("#arEye"); if(ey) ey.innerHTML = '<span class="arW sm">' + esc(hr(w.ar, s)) + '</span>'; extra = extra || {}; extra.eye = 1; };
    if(w && (e.kind === "listen" || e.kind === "shout" || e.kind === "pic" || e.kind === "learn" || e.kind === "dict")) setTimeout(function(){ say(w.ar); }, 250);
    var fb = function(ok, msg){ if(done) return; done = true; var s2 = st(); if(e.id){ grade(s2, e.id, ok); learned[e.id] = 1; } if(ok){ right++; xpGot++; combo++; bestCombo = Math.max(bestCombo, combo); if(combo >= 3) xpGot++; } else { combo = 0; wrong++; if(!again[i] && e.kind !== "dialog" && e.kind !== "match"){ again[i] = 1; var back = Object.assign({}, e); ex.splice(Math.min(ex.length, i + 3 + Math.floor(Math.random() * 3)), 0, back); } }
      save(s2); try{ if(H.N && H.N.vibrate) H.N.vibrate(ok ? 15 : 60); }catch(e2){}
      var f = layer.querySelector("#arF"); f.className = "arFoot " + (ok ? "good" : "bad");
      f.innerHTML = '<div class="arFb"><b>' + (ok ? ["🎉 " + L("Bagus!", "Great!"), "✅ " + L("Betul!", "Correct!"), "🌟 " + L("Hebat!", "Well done!")][right % 3] : "💡 " + L("Hampir, ia akan datang semula", "Almost; it will come back")) + '</b>' + (ok && combo >= 3 ? ' <span class="arCombo">🔥 ' + L("Kombo ×", "Combo ×") + combo + ' · +1 XP</span>' : '') + (msg ? '<div>' + msg + '</div>' : '') + '</div><button class="arGo" id="arNx">' + L("TERUSKAN", "CONTINUE") + '</button>';
      f.querySelector("#arNx").onclick = function(){ i++; step(); }; };
    var answerTxt = w ? '<span class="arW sm" style="display:inline">' + esc(w.ar) + '</span> = ' + esc(m2(w.m)) : "";
    // 0.8.53 (owner): the faint "?" hint on the choice steps (not the 3-second shout); the meaning is the answer, so the AI never gives it
    if(window.QuizHelp && (e.kind === "pic" || e.kind === "mean" || e.kind === "listen")){ var qob = [].slice.call(B.querySelectorAll("[data-o]")), qhb = B.querySelector(".arOpts");
      if(qhb && qhb.parentNode) QuizHelp.add(qhb.parentNode, {id: "ar|" + e.kind + "|" + e.id, lv: "d1", isl: true, q: (function(){ var c = B.cloneNode(true), x = c.querySelector(".arOpts"); if(x) x.parentNode.removeChild(x); return (c.textContent || "").replace(/\s+/g, " ").trim().slice(0, 200); })(), o: qob.map(function(x){ return x.textContent; }), a: qob.map(function(x){ return x.getAttribute("data-o"); }).indexOf(e.id), els: function(){ return B.querySelectorAll("[data-o]"); },
        subj: L("Bahasa Arab", "Arabic"), topic: L("Kosa kata", "Vocabulary"), rule: "Do not translate, define or describe the word or sentence being asked, and do not describe any picture. Only give a general tip for learning Arabic words (sounds, roots, context).", done: function(){ return done; }}); }
    if(e.kind === "learn"){ var s1 = st(); if(!s1.cards[e.id]){ s1.cards[e.id] = [0, ymd(), 0, 0]; save(s1); } learned[e.id] = 1; go.onclick = function(){ i++; step(); }; }
    else if(e.kind === "gap"){ B.querySelectorAll("[data-g]").forEach(function(b){ b.onclick = function(){ if(done) return; pick = +b.getAttribute("data-g"); B.querySelector("#arGp").textContent = hr(extra.opts[pick], s); B.querySelectorAll("[data-g]").forEach(function(x){ x.classList.toggle("used", x === b); }); go.disabled = false; }; });
      go.onclick = function(){ if(pick == null) return; var ok = norm(extra.opts[pick]) === norm(extra.ans); B.querySelector("#arGp").classList.add(ok ? "ok" : "no"); say(w.ar); fb(ok, '<span class="arW sm" style="display:inline">' + esc(w.ar) + '</span>'); }; }
    else if(e.kind === "memory"){ var cs = B.querySelectorAll("[data-c]"), mn = B.querySelector("#arMemN");
      cs.forEach(function(b){ b.onclick = function(){ if(done || b.classList.contains("up") || pick.up.length >= 2) return; var c = extra.cards[+b.getAttribute("data-c")]; b.classList.add("up"); if(c.a) say(D().words[c.id].ar); pick.up.push(b);
        if(pick.up.length === 2){ pick.flips++; var a1 = extra.cards[+pick.up[0].getAttribute("data-c")], a2 = extra.cards[+pick.up[1].getAttribute("data-c")];
          if(a1.id === a2.id && a1.a !== a2.a){ pick.up.forEach(function(x){ x.classList.add("got"); }); pick.up = []; pick.got++; var s2 = st(); grade(s2, a1.id, true); save(s2); if(pick.got === e.ids.length) fb(pick.flips <= e.ids.length + 3, pick.flips + L(" pusingan", " turns")); }
          else setTimeout(function(){ pick.up.forEach(function(x){ x.classList.remove("up"); }); pick.up = []; }, 800); }
        mn.textContent = pick.flips + L(" pusingan", " turns"); }; }); }
    else if(e.kind === "pic" || e.kind === "mean" || e.kind === "listen" || e.kind === "shout"){ B.querySelectorAll("[data-o]").forEach(function(b){ b.onclick = function(){ if(done) return; pick = b.getAttribute("data-o"); B.querySelectorAll("[data-o]").forEach(function(x){ x.classList.toggle("on", x === b); }); go.disabled = false; if(e.kind === "shout") go.onclick(); }; });
      go.onclick = function(){ if(!pick || done) return; var ok = pick === e.id; B.querySelectorAll("[data-o]").forEach(function(x){ var id = x.getAttribute("data-o"); x.classList.toggle("ok", id === e.id); x.classList.toggle("no", id === pick && !ok); }); fb(ok, answerTxt); };
      if(e.kind === "shout"){ var tm = B.querySelector("#arTm"); setTimeout(function(){ if(tm) tm.style.width = "0%"; }, 60); setTimeout(function(){ if(!done && layer && document.body.contains(B)){ B.querySelectorAll("[data-o]").forEach(function(x){ x.classList.toggle("ok", x.getAttribute("data-o") === e.id); }); fb(false, "⏱ " + L("Masa tamat. ", "Time's up. ") + answerTxt); } }, 3300); } }
    else if(e.kind === "tiles" || e.kind === "rtiles"){ var ln = B.querySelector("#arLn"), paintT = function(){ ln.innerHTML = pick.map(function(k, j){ return '<button class="arT' + (extra.lat ? " lat" : "") + '" data-u="' + j + '">' + esc(extra.lat ? extra.all[k] : hr(extra.all[k], s)) + '</button>'; }).join(""); B.querySelectorAll("[data-t]").forEach(function(b){ b.classList.toggle("used", pick.indexOf(+b.getAttribute("data-t")) >= 0); }); go.disabled = !pick.length;
        ln.querySelectorAll("[data-u]").forEach(function(b){ b.onclick = function(){ if(done) return; pick.splice(+b.getAttribute("data-u"), 1); paintT(); }; }); };
      B.querySelectorAll("[data-t]").forEach(function(b){ b.onclick = function(){ if(done) return; pick.push(+b.getAttribute("data-t")); paintT(); }; });
      go.onclick = function(){ var nf = extra.lat ? function(t){ return String(t).toLowerCase(); } : norm, got = pick.map(function(k){ return nf(extra.all[k]); }).join(" "), want = extra.toks.map(nf).join(" "); if(extra.lat) say(w.ar); fb(got === want, (extra.lat ? esc(m2(w.m)) + ' · ' : '') + '<span class="arW sm" style="display:inline">' + esc(w.ar) + '</span>' + (s.set.rom && w.rom ? '<br><i>' + esc(w.rom) + '</i>' : '')); }; }
    else if(e.kind === "build" || e.kind === "dict"){ var bw = B.querySelector("#arBw"), paintB = function(){ bw.textContent = pick.map(function(k){ return extra.al[k]; }).join(""); B.querySelectorAll("[data-l]").forEach(function(b){ b.classList.toggle("used", pick.indexOf(+b.getAttribute("data-l")) >= 0); }); go.disabled = !pick.length; };
      B.querySelectorAll("[data-l]").forEach(function(b){ b.onclick = function(){ if(done) return; pick.push(+b.getAttribute("data-l")); paintB(); }; }); B.querySelector("#arBk").onclick = function(){ if(done) return; pick.pop(); paintB(); };
      go.onclick = function(){ fb(pick.map(function(k){ return extra.al[k]; }).join("") === extra.lt.join(""), answerTxt + (w.rom ? ' · <i>' + esc(w.rom) + '</i>' : '')); }; }
    else if(e.kind === "speak"){ var mic = B.querySelector("#arMic"), hrd = B.querySelector("#arHr"), tries = 0;
      var self = function(){ hrd.innerHTML = '<div class="btns" style="justify-content:center;margin-top:8px"><button class="btn alt" id="arSn">' + L("Belum betul", "Not yet") + '</button><button class="btn gold" id="arSy">✔ ' + L("Saya sebut dengan betul", "I said it right") + '</button></div>';
        hrd.querySelector("#arSy").onclick = function(){ fb(true, answerTxt); }; hrd.querySelector("#arSn").onclick = function(){ fb(false, answerTxt); }; };
      if(!canListen()) self();
      mic.onclick = function(){ if(done) return; if(!canListen()){ say(w.ar); return; } mic.classList.add("rec"); mic.textContent = "⏺"; listen(function(res){ if(!layer || !document.body.contains(mic)) return; mic.classList.remove("rec"); mic.textContent = "🎤"; tries++;
        if(!res || !res.length){ hrd.innerHTML = '<div class="mut small" style="text-align:center">' + L("Tidak dengar apa-apa. Cuba lagi.", "Heard nothing. Try again.") + '</div>'; if(tries >= 2) self(); return; }
        var best = res.map(function(r){ return {r: r, sc: score(r, w.ar)}; }).sort(function(a, b){ return b.sc - a.sc; })[0];
        hrd.innerHTML = '<div class="arHeard">' + esc(best.r) + '</div><div class="arScore">' + best.sc + '% · ' + (best.sc >= 85 ? "✔ " + L("Bagus!", "Great!") : best.sc >= 60 ? L("Hampir! Dengar sekali lagi.", "Close! Listen once more.") : L("Dengar dan cuba lagi.", "Listen and try again.")) + '</div>';
        if(best.sc >= 85) fb(true, answerTxt); else if(tries >= 2) self(); }); }; }
    else if(e.kind === "match"){ B.querySelectorAll("[data-ma]").forEach(function(b){ b.onclick = function(){ if(b.classList.contains("gone")) return; pick.a = b; B.querySelectorAll("[data-ma]").forEach(function(x){ x.classList.toggle("on", x === b); }); say(D().words[b.getAttribute("data-ma")].ar); }; });
      B.querySelectorAll("[data-mb]").forEach(function(b){ b.onclick = function(){ if(!pick.a || b.classList.contains("gone")) return; var a = pick.a.getAttribute("data-ma"), ok = a === b.getAttribute("data-mb");
        if(ok){ pick.a.classList.add("gone"); b.classList.add("gone"); pick.got++; var s2 = st(); grade(s2, a, true); save(s2); pick.a = null; if(pick.got === e.ids.length) fb(pick.miss < 2, ""); }
        else { pick.miss++; b.classList.add("no"); setTimeout(function(){ b.classList.remove("no"); }, 500); var s3 = st(); grade(s3, a, false); save(s3); } }; }); }
    else if(e.kind === "dialog"){ var ch = B.querySelector("#arCh"), dd = B.querySelector("#arDo"), k = 0, miss = 0;
      var next = function(){ if(k >= extra.dl.length){ fb(miss === 0, ""); return; } var ln2 = extra.dl[k];
        if(ln2.who === "a" || !ln2.pick){ ch.insertAdjacentHTML("beforeend", '<div class="arBub ' + ln2.who + '"><div class="arW">' + esc(hr(ln2.ar, s)) + '</div><small>' + esc(m2(ln2.m)) + '</small></div>'); say(ln2.ar); k++; setTimeout(next, 700); return; }
        var op = shuffle(ln2.pick); dd.innerHTML = '<div class="arOpts one">' + op.map(function(p, j){ return '<button class="arO ar" data-dp="' + j + '">' + esc(hr(p[0], s)) + '</button>'; }).join("") + '</div>';
        dd.querySelectorAll("[data-dp]").forEach(function(b){ b.onclick = function(){ var p = op[+b.getAttribute("data-dp")]; if(p[0] !== ln2.pick[0][0]){ miss++; b.classList.add("no"); return; } dd.innerHTML = ""; ch.insertAdjacentHTML("beforeend", '<div class="arBub b"><div class="arW">' + esc(hr(ln2.ar, s)) + '</div><small>' + esc(m2(ln2.m)) + '</small></div>'); say(ln2.ar); k++; setTimeout(next, 900); }; }); };
      next(); } };
  var finish = function(){ var s = st(), stars = wrong === 0 ? 3 : wrong <= 2 ? 2 : 1, gain = xpGot + (x && !s.done[x.l.id] ? 5 : 2), acc = Math.round(right / Math.max(1, right + wrong) * 100), mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
    if(x) s.done[x.l.id] = Math.max(s.done[x.l.id] || 0, stars); var hit = addXp(s, gain);
    var nKnown = Object.keys(s.cards).filter(function(id){ return known(s, id); }).length, B0 = [["first", Object.keys(s.done).length >= 1, "🥇", L("Pelajaran pertama", "First lesson")], ["s7", s.streak.n >= 7, "🔥", L("7 hari", "7 days")], ["s30", s.streak.n >= 30, "🔥", L("30 hari", "30 days")], ["w100", nKnown >= 100, "📚", L("100 perkataan", "100 words")],
      ["umrah", ["u1l1", "u1l2", "u1l3"].every(function(id){ return s.done[id]; }), "🕋", L("Siap Umrah", "Umrah ready")]], newB = [];
    B0.forEach(function(b){ if(b[1] && !s.badges[b[0]]){ s.badges[b[0]] = ymd(); newB.push(b[2] + " " + b[3]); } }); save(s);
    layer.innerHTML = '<div class="arBody"><div class="arDone"><div class="big">' + (hit ? "🔥" : "🌴") + '</div><h2>' + (hit ? L("Sasaran tercapai! Streak ", "Goal reached! Streak ") + s.streak.n : L("Pelajaran selesai!", "Lesson done!")) + '</h2><div style="font-size:30px">' + "⭐".repeat(stars) + '</div>' +
      '<div class="arRes"><div><small>XP</small><b>+' + gain + '</b></div><div><small>' + L("Ketepatan", "Accuracy") + '</small><b>' + acc + '%</b></div><div><small>' + L("Masa", "Time") + '</small><b>' + mins + ' ' + L("min", "min") + '</b></div></div>' +
      '<div>' + Object.keys(learned).length + L(" perkataan & ayat dilatih", " words & sentences practised") + '</div>' + (newB.length ? '<div style="margin-top:10px"><b>🏅 ' + L("Lencana baharu: ", "New badge: ") + esc(newB.join(", ")) + '</b></div>' : '') + '</div></div><div class="arFoot"><button class="arGo" id="arOk">' + L("TERUSKAN", "CONTINUE") + '</button></div>';
    layer.querySelector("#arOk").onclick = close; };
  step(); }
function back(){ if(layer){ close(); return true; } return false; }
return {open: open, back: back, leave: function(){ if(world){ world.destroy(); world = null; } if(layer){ layer.remove(); layer = null; } host = null; },
  _t: {grade: grade, due: due, addXp: addXp, streakNow: streakNow, norm: norm, score: score, build: function(l, s, R){ return build(l, s, R); }, letters: letters, st: function(){ return st(); }, cur: function(){ return CUR; }, world: function(){ return world; }, init: function(h){ H = h; en = !!h.en(); }}};
})();
