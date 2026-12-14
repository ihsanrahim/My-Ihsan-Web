/* My Ihsan 0.9.05 (owner): "Review whole app for anything that can read aloud text on screen, while phone is speaking, also show a small
   now playing, which can play, pause, or stop, also highlight the word which its speaking".
   One place for every screen: it watches the voice itself, not each page.
   - Android: the native voice says "ttsstart" {t, l, id} before it speaks, then "ttsrange" {s, e} per word, then "ttsdone".
   - Web / iPhone: every SpeechSynthesisUtterance passes through speechSynthesis.speak, so its "boundary" events give the word.
   Pause on Android: the phone voice cannot pause, so it stops quietly (the pages never hear that stop) and Play speaks the rest
   from the word it was on; the ranges of the rest are shifted back, so a page's own highlight (Books) still lines up. */
(function(){
"use strict";
if(window.NowPlay) return;
var MIN = 20, SP = null, SW = "", RES = null, hideTm = 0, EL = null, TOUCH = 0;
function L(a, b){ return window.L2x ? window.L2x(a, b) : b; }
function E(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function NV(){ return window.Native || null; }
function norm(w){ return String(w).toLowerCase().replace(/[ً-ٰٟۖ-ۭـ]/g, "").replace(/[^0-9a-zÀ-ɏ؀-ۿ]+/g, ""); }
function words(t){ var r = [], re = /\S+/g, m, k; while((m = re.exec(t))){ k = norm(m[0]); if(k) r.push({s: m.index, e: m.index + m[0].length, k: k}); } return r; }

// ---------- find the spoken text on screen (top layer first) ----------
function shown(el){ return !!el && !el.classList.contains("hidden") && el.getClientRects().length > 0; }
function roots(){ var r = [], ov = document.getElementById("overlay"), sp = document.getElementById("setp");
  if(shown(ov)) r.push(ov);
  if(document.body.classList.contains("setOn") && sp) r.push(sp); r.push(document.body); return r; }
function domWords(){ var out = [], seen = [], last = null, lastOk = false;
  roots().forEach(function(root){
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false), n, p, re, m, k;
    while((n = w.nextNode())){ p = n.parentElement; if(!p || !/\S/.test(n.data)) continue;
      if(seen.length && root === document.body && seen.some(function(x){ return x.contains(p); })) continue;
      if(p !== last){ last = p; lastOk = !p.closest("#npTts,script,style,noscript,[hidden],[aria-hidden=true]") && p.getClientRects().length > 0; }
      if(!lastOk) continue; re = /\S+/g; while((m = re.exec(n.data))){ k = norm(m[0]); if(k) out.push({n: n, s: m.index, e: m.index + m[0].length, k: k}); } }
    seen.push(root); });
  return out; }
function locate(){ if(!SP) return; SP.map = []; SP.dw = []; var sw = SP.words, dw, a, j, i, n, ok, d, need;
  if(!sw.length) return; try{ dw = domWords(); }catch(e){ return; } SP.dw = dw;
  for(a = 0; a < Math.min(6, sw.length); a++){ need = Math.min(3, sw.length - a);
    for(j = 0; j + need <= dw.length; j++){ ok = true; for(n = 0; n < need; n++) if(dw[j + n].k !== sw[a + n].k){ ok = false; break; } if(ok) break; }
    if(ok && j + need <= dw.length) break; }
  if(a >= Math.min(6, sw.length)) return;
  for(i = a; i < sw.length && j < dw.length; i++){
    if(dw[j].k === sw[i].k){ SP.map[i] = j; j++; continue; }
    for(d = 1; d <= 4 && j + d < dw.length; d++) if(dw[j + d].k === sw[i].k) break;
    if(d <= 4 && j + d < dw.length){ SP.map[i] = j + d; j = j + d + 1; } }
}
function hlClear(){ try{ if(window.CSS && CSS.highlights) CSS.highlights["delete"]("ibtts"); }catch(e){} }
function hlSet(x){ var r; try{ r = document.createRange(); r.setStart(x.n, x.s); r.setEnd(x.n, x.e); }catch(e){ return null; }
  try{ if(window.CSS && CSS.highlights && window.Highlight) CSS.highlights.set("ibtts", new window.Highlight(r)); }catch(e){}
  return r; }
function follow(r){ if(!r || Date.now() - TOUCH < 4000) return; var b = r.getBoundingClientRect(), bar = EL && EL.getBoundingClientRect(), lo = window.innerHeight - 150, hi = 70;
  if(bar && EL.classList.contains("top")) hi = bar.bottom + 10; else if(bar && bar.height) lo = Math.min(lo, bar.top - 20);
  if(!b.height || (b.top >= hi && b.bottom <= lo)) return; var p = r.startContainer.parentElement; if(p && p.scrollIntoView) try{ p.scrollIntoView({block: "center", behavior: "smooth"}); }catch(e){ p.scrollIntoView(); } }
function word(s, e){ if(!SP) return; SP.pos = s; SP.end = e; var sw = SP.words, i = SP.wi || 0;
  if(i >= sw.length || (sw[i] && sw[i].s > s)) i = 0; while(i + 1 < sw.length && sw[i + 1].s <= s) i++; SP.wi = i;
  var j = SP.map ? SP.map[i] : undefined, x = j != null ? SP.dw[j] : null;
  if(x && !x.n.isConnected){ locate(); j = SP.map[i]; x = j != null ? SP.dw[j] : null; }
  if(x){ SP.r = hlSet(x); follow(SP.r); } else { hlClear(); SP.r = null; }
  draw(); }

// ---------- the bar ----------
function box(){ if(EL && EL.isConnected) return EL; EL = document.createElement("div"); EL.id = "npTts"; EL.className = "hidden"; EL.setAttribute("role", "region"); EL.setAttribute("aria-label", L("Sedang dibaca", "Now playing"));
  document.body.appendChild(EL);
  EL.onclick = function(ev){ var b = ev.target.closest("[data-np]"), a = b ? b.getAttribute("data-np") : "";
    if(a === "tog"){ if(SP && SP.st === "pause") resume(); else pause(); return; } if(a === "stop"){ stop(); return; }
    if(SP && SP.r){ TOUCH = 0; follow(SP.r); var p = SP.r.startContainer.parentElement; if(p && p.scrollIntoView) try{ p.scrollIntoView({block: "center", behavior: "smooth"}); }catch(e){} } };
  return EL; }
function place(){ var el = box(), ov = document.getElementById("overlay"), top = shown(ov) || document.body.classList.contains("setOn") || document.body.classList.contains("tyOpen");
  el.classList.toggle("top", !!top); if(top){ el.style.bottom = ""; return; }
  var b = 8, ih = window.innerHeight;
  ["nav", "subnav", "qtBar", "mini"].forEach(function(id){ var x = document.getElementById(id); if(!x || x.classList.contains("hidden") || !x.getClientRects().length) return; var r = x.getBoundingClientRect();
    if(r.height > ih * 0.5) return;   /* side tabs (foldable): the bar is centred and at most 560 px wide, so it clears them */ if(r.bottom >= ih - 140 && r.top > ih * 0.4) b = Math.max(b, ih - r.top + 6); });
  el.style.bottom = b + "px"; }
function langLb(l){ l = String(l || "").slice(0, 2); return l === "ar" ? "عربي" : l === "en" ? "EN" : l === "ms" || l === "id" ? "BM" : l.toUpperCase(); }
function draw(){ if(!SP || !SP.vis) return; var el = box(), t = SP.t, s = SP.pos || 0, e = SP.end || s, w = SP.words[SP.wi || 0];
  if(w && (SP.pos != null)){ s = w.s; e = w.e; } var a = Math.max(0, s - 26), z = Math.min(t.length, e + 70);
  if(a > 0){ var sp = t.indexOf(" ", a); if(sp > -1 && sp < s) a = sp + 1; } var pre = (a > 0 ? "…" : "") + t.slice(a, s), cur = SP.started ? t.slice(s, e) : "", post = t.slice(SP.started ? e : s, z) + (z < t.length ? "…" : "");
  var pct = t.length ? Math.min(100, (SP.started ? e : 0) * 100 / t.length) : 0, pz = SP.st === "pause";
  el.innerHTML = '<div class="npP" style="width:' + pct.toFixed(1) + '%"></div><span class="npI' + (pz ? '' : ' on') + '">🔊</span>' +
    '<div class="npT"><b>' + (pz ? L("Dijeda", "Paused") : L("Sedang dibaca", "Reading aloud")) + ' · ' + E(langLb(SP.l)) + '</b><span class="npS" dir="auto">' + E(pre) + (cur ? '<mark>' + E(cur) + '</mark>' : '') + E(post) + '</span></div>' +
    '<button class="npB" data-np="tog" aria-label="' + (pz ? L("Main", "Play") : L("Jeda", "Pause")) + '">' + (pz ? "▶" : "⏸") + '</button><button class="npB x" data-np="stop" aria-label="' + L("Henti", "Stop") + '">⏹</button>';
  if(el.classList.contains("hidden")) el.classList.remove("hidden"); place(); }
function hide(){ hlClear(); if(EL){ EL.classList.add("hidden"); EL.innerHTML = ""; } }

// ---------- what is speaking ----------
function begin(o){ clearTimeout(hideTm); SP = o; o.base = 0; o.pos = null; o.wi = 0; o.st = "play"; o.words = words(o.t); o.map = null; o.started = false;
  o.vis = o.t.replace(/\s+/g, " ").trim().length >= MIN; try{ locate(); }catch(e){} if(o.vis) draw(); else hide(); }
function end(o){ if(o && SP !== o) return; if(!SP) return; SP.st = "done"; hlClear(); var me = SP; clearTimeout(hideTm); hideTm = setTimeout(function(){ if(SP === me){ SP = null; hide(); } }, 1200); }
function pause(){ if(!SP || SP.st !== "play") return;
  if(SP.web){ try{ speechSynthesis.pause(); }catch(e){} SP.st = "pause"; draw(); return; }
  var n = NV(); if(!n || !n.stopSpeak) return; SW = SP.id || "?"; setTimeout(function(){ SW = ""; }, 2500); SP.st = "pause"; try{ n.stopSpeak(); }catch(e){} draw(); }
function resume(){ if(!SP || SP.st !== "pause") return;
  if(SP.web){ try{ speechSynthesis.resume(); }catch(e){} SP.st = "play"; draw(); return; }
  var n = NV(); if(!n || !n.speak) return; var b = SP.msv || SP.pos == null ? 0 : SP.words[SP.wi || 0] ? SP.words[SP.wi || 0].s : 0, rest = SP.t.slice(b);
  if(!/\S/.test(rest)){ end(); return; } RES = {base: b, rest: rest}; SW = ""; SP.st = "play"; draw(); try{ n.speak(rest, SP.l); }catch(e){} }
function stop(){ var was = SP; RES = null; SW = ""; clearTimeout(hideTm); SP = null; hide(); if(!was) return;
  if(was.web){ try{ speechSynthesis.cancel(); }catch(e){} }
  else { var n = NV(); try{ if(n && n.stopSpeak) n.stopSpeak(); }catch(e){} }
  if(window.ibSpeakStop) try{ window.ibSpeakStop(); }catch(e){}
  if(was.st === "pause" && !was.web) try{ window.onNative("ttsdone", {id: was.id, stopped: true}); }catch(e){}
  try{ window.dispatchEvent(new CustomEvent("ibttsstop")); }catch(e){} }

// Android events (the pause's own stop is kept from the pages; the rest's ranges are shifted back)
var on0 = window.onNative;
window.onNative = function(type, data){
  if(type === "ttsdone" && SW && data && (data.id === SW || (SW === "?" && data.stopped))){ SW = ""; return; }
  if(type === "ttsrange" && SP && SP.base && data && !SP.web) data = {s: data.s + SP.base, e: data.e + SP.base};
  return on0 ? on0(type, data) : undefined; };
var on = window.ibOn;
if(on){
  on("ttsstart", function(d){ if(!d) return; var t = String(d.t || "");
    if(RES && SP && t === RES.rest){ SP.id = d.id; SP.base = RES.base; SP.msv = !!d.msv; RES = null; SP.st = "play"; draw(); return; }
    RES = null; begin({t: t, l: d.l, id: d.id, msv: !!d.msv, nat: true}); });
  on("ttsrange", function(d){ if(SP && SP.nat && d && SP.st === "play"){ SP.started = true; word(d.s, d.e); } });
  on("ttsdone", function(d){ if(!SP || !SP.nat || SP.st === "pause") return; if(d && d.id && SP.id && d.id !== SP.id) return; end(); });
}
// web / iPhone voice
try{ var SS = window.SpeechSynthesis && window.SpeechSynthesis.prototype, sp0 = SS && SS.speak;
  if(sp0) SS.speak = function(u){ try{ track(u, this); }catch(e){} return sp0.apply(this, arguments); }; }catch(e){}
function track(u, ss){ if(!u || u.__np) return; u.__np = 1; var o = {t: String(u.text || ""), l: String(u.lang || "").slice(0, 2), web: true};
  var go = function(){ if(SP !== o) begin(o); };
  u.addEventListener("start", go);
  u.addEventListener("boundary", function(e){ if(e.name && e.name !== "word") return; go(); var i = e.charIndex || 0, n = e.charLength || ((/^\S+/.exec(o.t.slice(i)) || [""])[0].length); o.started = true; word(i, i + n); });
  var fin = function(){ end(o); }; u.addEventListener("end", fin); u.addEventListener("error", fin);
  var busy = false; try{ busy = !!(ss && ss.speaking && SP && SP.web && SP.st === "play"); }catch(e){}
  if(!busy) begin(o); }

["touchmove", "wheel"].forEach(function(k){ window.addEventListener(k, function(ev){ if(!EL || !EL.contains(ev.target)) TOUCH = Date.now(); }, {passive: true, capture: true}); });
window.addEventListener("resize", function(){ if(SP && SP.vis) place(); });
setInterval(function(){ if(SP && SP.vis && EL && !EL.classList.contains("hidden")) place(); }, 1000);
window.NowPlay = {state: function(){ return SP ? {t: SP.t, l: SP.l, st: SP.st, pos: SP.pos, mapped: !!(SP.map && SP.map.length), word: SP.words[SP.wi || 0] ? SP.t.slice(SP.words[SP.wi || 0].s, SP.words[SP.wi || 0].e) : ""} : null; },
  pause: pause, resume: resume, stop: stop, _locate: locate};
})();
