/* My Ihsan 0.8.85 · Tanya Ihsan button + AI status (plan docs/plans/tanya-ihsan.md §2; owner: "make ai button bottom right of screen instead,
   transparent, floating, not overlap any other floating").
   AIStat.state() → "idle" (online, blue) | "think" (an AI job runs, yellow) | "error" (red) | "off" (grey) · AIStat.on(fn) · AIStat.why()
   The button floats bottom right. Every 1.2 s (and on resize / scroll / page change) it looks up the column it sits in and moves
   above anything else that floats there (tab bar, docks, other floating buttons); it hides under full-screen sheets and while typing.
   Tap → the Tanya Ihsan card (ai/tanya.js, loaded on first tap). Hold → voice mode. The old floating AI pill (airun.js) merges into it. ES5. */
(function(){ "use strict";
var fns = [], lastErr = null, lastOk = 0, btn = null, cur = "", SZ = 50, GAP = 10, placeT = 0, bottomPx = -1, hold = 0, held = false;
function L(a, b){ return window.L2x ? window.L2x(a, b) : b; }
function cfgOn(){ try{ var c = JSON.parse(localStorage.getItem("ihsan_halal_ai") || "{}") || {}; return c.on !== false; }catch(e){ return true; } }
function tset(){ try{ return JSON.parse(localStorage.getItem("ihsan_tanya_set") || "{}") || {}; }catch(e){ return {}; } }
function jobs(){ return window.AIRun && AIRun.jobs ? Object.keys(AIRun.jobs()) : []; }
// the reason the last AI call failed, kept 10 minutes or until an answer arrives
function why(){ if(!navigator.onLine) return {k: "offline", t: L("Tiada internet", "No internet")};
  if(lastErr && Date.now() - lastErr.t < 6e5) return lastErr; return null; }
function classify(e){ var m = String(e && (e.message || e) || ""), d = String(e && e.detail || "");
  if(/HTTP 40[13]|401|403|key|kunci/i.test(m + d)) return {k: "key", t: L("Kunci AI ditolak", "The AI key was refused")};
  if(/HTTP 429|429|quota|kuota|rate/i.test(m + d)) return {k: "quota", t: L("Had penggunaan AI dicapai", "The AI usage limit was reached")};
  if(/HTTP 5\d\d/.test(d)) return {k: "down", t: L("Perkhidmatan AI sedang tergendala", "The AI service is down")};
  return {k: "fail", t: m || L("AI tidak menjawab", "The AI did not answer")}; }
function state(){ if(!cfgOn()) return "off"; if(jobs().length) return "think"; if(why()) return "error"; return "idle"; }
function changed(){ var s = state(); fns.forEach(function(f){ try{ f(s); }catch(e){} }); paint(); }
// every AI feature already reports through AIRun.start(); the button listens there
function hook(){ if(!window.AIRun || AIRun._ty) return; AIRun._ty = 1; var o = AIRun.start;
  AIRun.start = function(feat, img){ var j = o(feat, img), e = j.end; j.end = function(ok, err){ e(ok); if(ok){ lastOk = Date.now(); lastErr = null; } else if(!j.dead && err){ var c = classify(err); c.t0 = c.t; c.t = Date.now(); c.msg = c.t0; lastErr = c; } changed(); }; changed(); return j; }; }
function report(ok, err){ if(ok){ lastOk = Date.now(); lastErr = null; } else { var c = classify(err); lastErr = {k: c.k, msg: c.t, t: Date.now()}; } changed(); }

/* ---------- the button ---------- */
function shown(){ var s = tset(); if(s.btn === false) return false; if(window.TYH && TYH.hidden && TYH.hidden()) return false; return true; }
function make(){ if(btn || !window.IbStar) return; btn = document.createElement("button"); btn.type = "button"; btn.id = "tyBtn"; btn.className = "tyBtn";
  btn.setAttribute("aria-label", L("Tanya Ihsan (AI)", "Ask Ihsan (AI)"));
  btn.innerHTML = '<svg class="tyRing" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="25"/><circle class="tyRingF" cx="27" cy="27" r="25"/></svg>' + IbStar.el(36, "idle");
  document.body.appendChild(btn);
  var down = function(ev){ held = false; clearTimeout(hold); hold = setTimeout(function(){ held = true; try{ if(window.Native && Native.vibrate) Native.vibrate(20); }catch(e){} openCard("voice"); }, 550); btn.classList.add("press"); };
  var up = function(){ clearTimeout(hold); btn.classList.remove("press"); };
  btn.addEventListener("pointerdown", down); btn.addEventListener("pointerup", up); btn.addEventListener("pointercancel", up); btn.addEventListener("pointerleave", up);
  btn.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  btn.addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); if(held){ held = false; return; } if(state() === "error" && !reviving){ revive(); return; } openCard(""); });
  document.body.classList.add("tyOn"); paint(); place(); }
/* 0.8.99 (owner: "Make ai button if red, if press will automatically same function as save & test key, because thats whats needed to
   reactivate ai"). A tap on the red button does what AI settings › Save & test keys does: AI on, every saved key tested.
   A key that works clears the red; if none works, Ask opens on its AI settings so the key can be fixed. */
var reviving = false;
function revive(){ reviving = true; if(window.TYH && TYH.toast) TYH.toast("🔄 " + L("Menguji kunci AI…", "Testing the AI keys…"));
  var done = function(ok, name){ reviving = false; paint();
    if(ok){ if(window.TYH && TYH.toast) TYH.toast("✓ " + L("AI aktif semula", "The AI is back on") + (name ? " (" + name + ")" : "")); return; }
    if(window.TYH && TYH.toast) TYH.toast("⚠️ " + L("Kunci AI masih tidak berfungsi. Semak dalam Tetapan AI.", "The AI keys still do not work. Check them in AI settings."));
    openCard(""); };
  var go_ = function(){ var A = window.HalalAI; if(!A || !A.cfg || !A.listModels){ done(false); return; }
    if(!A._on && window.ibOn){ A._on = window.ibOn; A._off = window.ibOff; }
    var c = A.cfg(), ps = Object.keys(c.keys || {}).filter(function(p){ return c.keys[p] && A.PROV[p] && !A.PROV[p].nokey && p !== "custom"; });
    c.on = true; A.saveCfg(c); paint();
    if(!ps.length){ done(false); return; }
    var left = ps.length, good = "";
    ps.forEach(function(p){ var fin = function(l){ if(l && l.length && !good){ good = p; if(A.rememberLive) A.rememberLive(p, l); }
        if(--left) return; if(good){ report(true); done(true, A.shortName ? A.shortName(good) : good); } else done(false); };
      try{ A.listModels(p, c.keys[p]).then(fin, function(){ fin(null); }); }catch(e){ fin(null); } }); };
  if(window.HalalAI) go_(); else if(window.TYH && TYH.loadJs) TYH.loadJs(["halal/halal_ai.js"], go_, function(){ done(false); }); else done(false); }
function openCard(mode){ btn && btn.classList.add("pop"); setTimeout(function(){ btn && btn.classList.remove("pop"); }, 420);
  var go_ = function(){ if(window.Tanya) Tanya.open(mode, btn); };
  if(window.Tanya) go_(); else if(window.TYH && TYH.loadJs){ TYH.loadJs(["ai/tanya.js"], go_, function(){ if(window.TYH) TYH.toast(L("Tanya Ihsan gagal dimuatkan", "Ask Ihsan could not load")); }); } }
function paint(){ if(!btn) return; var s = state(), w = window.Tanya && Tanya.isOpen && Tanya.isOpen();
  IbStar.set(btn, s === "off" ? "off" : s === "error" ? "error" : s === "think" ? "think" : "idle");
  btn.className = "tyBtn st-" + s + (btn.classList.contains("press") ? " press" : "") + (btn.classList.contains("gone") ? " gone" : "") + (w ? " open" : "");
  var j = jobs(), rf = btn.querySelector(".tyRingF");
  if(j.length && window.AIRun && AIRun.jobs){ var jj = AIRun.jobs()[j[j.length - 1]], p = AIRun.est ? AIRun.est(jj) : 0.4; rf.style.strokeDashoffset = (157.08 * (1 - p)).toFixed(1); }
  else rf.style.strokeDashoffset = "157.08";
  var t = s === "think" ? L("AI sedang bekerja", "AI is working") : s === "error" ? (why() || {}).msg || (why() || {}).t || L("AI tidak berfungsi", "AI is not working") : s === "off" ? L("AI ditutup", "AI is off") : L("AI sedia", "AI ready");
  btn.title = t; btn.setAttribute("aria-label", L("Tanya Ihsan", "Ask Ihsan") + " · " + t); }

/* ---------- not overlapping other floating things ---------- */
// an element "floats" when it, or a parent, is position fixed or sticky. Full-screen fixed layers (sheets, players) hide the button.
function floatOf(el){ var n = el, vw = innerWidth, vh = innerHeight;
  while(n && n !== document.body && n !== document.documentElement){
    if(n === btn || n.id === "tyCard" || n.id === "tyScrim") return null;
    var cs = getComputedStyle(n);
    if(cs.position === "fixed" || cs.position === "sticky"){ var r = n.getBoundingClientRect();
      if(r.width >= vw * 0.9 && r.height >= vh * 0.8) return cs.position === "fixed" && n.id !== "view" && n.id !== "app" ? "full" : null;
      if(cs.visibility === "hidden" || +cs.opacity < 0.05) return null;
      return n; }
    n = n.parentNode; }
  return null; }
function typing(){ var a = document.activeElement; if(!a) return false; if(a.closest && a.closest("#tyCard")) return false; return /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|range|button)$/i.test(a.type || "") || a.isContentEditable; }
// 0.8.92 (owner: "Align ai with the progress circle. Make ai fix place at bottom right, and anything else overlap like edit or next
// button will position to the left of it. Also on bottom left, the previous button will show on right side if circular bar.
// Standardize all"). One line for both: just above the bottom bars (tabs, sub tabs, shortcut row, now playing, a page's own dock).
// The Explore ring sits on it bottom left, the star bottom right, centre to centre. A small floating button that would sit under
// the star moves to its left; one under the ring moves to its right.
function floatTop(){ var top = innerHeight, vh = innerHeight;
  ["#nav", "#subnav", "#qtBar", "#mini"].forEach(function(s){ var e = document.querySelector(s); if(!e) return; var cs = getComputedStyle(e); if(cs.display === "none" || cs.visibility === "hidden" || e.classList.contains("hidden")) return; var r = e.getBoundingClientRect(); if(r.height && r.width > innerWidth * 0.5 && r.top > vh * 0.4 && r.top < top) top = r.top; });   /* a side rail (foldable) is not a bottom bar */
  [].slice.call(document.querySelectorAll("#view .dock")).forEach(function(e){ var r = e.getBoundingClientRect(), cs = getComputedStyle(e); if(r.height && ((cs.position === "fixed" && r.bottom >= vh * 0.6) || (cs.position === "sticky" && r.bottom >= vh - 160)) && r.top > vh * 0.4) top = Math.min(top, r.top); });
  return top; }
window.ibFloatTop = floatTop;
var moved = [];
function unnudge(){ moved.forEach(function(m){ m.el.style.transform = m.tf; m.el.removeAttribute("data-tynudge"); }); moved = []; }
function nudge(rect, dir){ if(!rect) return; var seen = [], pts = [[rect.left + rect.width / 2, rect.top + rect.height / 2], [rect.left + 4, rect.top + 4], [rect.right - 4, rect.top + 4], [rect.left + 4, rect.bottom - 4], [rect.right - 4, rect.bottom - 4]];
  pts.forEach(function(pt){ (document.elementsFromPoint(pt[0], pt[1]) || []).forEach(function(el){ var f = floatOf(el); if(!f || f === "full" || f === btn || f.id === "exRing" || f.id === "kpFab" || (f.classList && (f.classList.contains("ibarr") || f.classList.contains("edgeNav"))) || seen.indexOf(f) >= 0) return; var r = f.getBoundingClientRect();
    if(r.width > innerWidth * 0.45 || r.height > 140) return;   // bars and cards stay; only small floating buttons move
    seen.push(f);
    if(f.id === "edgeL" || f.id === "edgeR"){ var nv = document.getElementById(f.id === "edgeL" ? "edgeNvB" : "edgeNvF"), dy = -(r.bottom - rect.top + 8 + (nv && !nv.classList.contains("hidden") ? 52 : 0));   /* its ‹ / › button below moves up with it */ moved.push({el: f, tf: f.style.transform || ""}); f.setAttribute("data-tynudge", "u"); f.style.transform = (f.style.transform ? f.style.transform + " " : "") + "translateY(" + Math.round(dy) + "px)"; return; }   // side tabs step up, never sideways
    var dx = dir < 0 ? -(r.right - rect.left + 8) : (rect.right - r.left + 8); if(dir < 0 ? dx >= 0 : dx <= 0) return;
    moved.push({el: f, tf: f.style.transform || ""}); f.setAttribute("data-tynudge", dir < 0 ? "l" : "r"); f.style.transform = (f.style.transform ? f.style.transform + " " : "") + "translateX(" + Math.round(dx) + "px)"; }); }); }
function place(){ if(!btn) return; unnudge(); if(!shown() || typing() || document.hidden){ btn.classList.add("gone"); return; }
  var vw = innerWidth, vh = innerHeight, right = 12, nav = document.getElementById("nav"), nr = nav ? nav.getBoundingClientRect() : null;
  if(nr && nr.height > vh * 0.6 && nr.left > vw * 0.5) right = Math.round(vw - nr.left + 10);   // foldable side rail: just left of it
  var ringB = Math.max(8, vh - floatTop() + 8), b = Math.max(8, ringB - (SZ - 34) / 2);
  btn.style.visibility = "hidden";   // elementsFromPoint must not see the button itself
  var cx = vw - right - SZ / 2, cy = vh - b - SZ / 2, full = false;
  (document.elementsFromPoint(cx, cy) || []).some(function(el){ var f = floatOf(el); if(f === "full"){ full = true; return true; } return !!f; });
  btn.style.visibility = "";
  if(full){ btn.classList.add("gone"); return; }
  if(Math.abs(b - bottomPx) > 1){ bottomPx = b; btn.style.bottom = b + "px"; document.documentElement.style.setProperty("--tyB", b + "px"); }
  btn.style.right = right === 12 ? "" : right + "px";
  btn.classList.remove("gone");
  var ring0 = document.getElementById("exRing"); if(ring0 && ring0.style.display !== "none") ring0.style.bottom = ringB + "px";
  if(window.ibArr) try{ window.ibArr(); }catch(e){}
  if(window.kpFabSync) try{ window.kpFabSync(); }catch(e){}
  if(window.kwFitPad) window.kwFitPad();
   // 0.8.92: Keyboard & Pad grows to this line   // ◀ ▶ take their slots beside the ring and the star first
  nudge({left: vw - right - SZ, right: vw - right, top: vh - b - SZ, bottom: vh - b, width: SZ, height: SZ}, -1);
  var ring = document.getElementById("exRing"); if(ring && ring.style.display !== "none" && ring.offsetWidth){ ring.style.bottom = ringB + "px"; nudge(ring.getBoundingClientRect(), 1); }
  if(window.edgeNavPlace) try{ window.edgeNavPlace(); }catch(e){} }   // 0.8.92: ‹ / › follow their notches after any nudge
function soon(){ clearTimeout(placeT); placeT = setTimeout(place, 120); }
function boot(){ if(!document.body || !window.IbStar){ setTimeout(boot, 300); return; } hook(); make();
  setInterval(function(){ hook(); place(); if(jobs().length) paint(); }, 1200);
  addEventListener("resize", soon); addEventListener("online", changed); addEventListener("offline", changed);
  document.addEventListener("scroll", soon, true); document.addEventListener("focusin", soon); document.addEventListener("focusout", soon);
  document.addEventListener("click", function(e){ if(!btn || e.target === btn || btn.contains(e.target)) return; soon(); setTimeout(place, 450); }, true);
  document.addEventListener("visibilitychange", soon);
  addEventListener("storage", changed); }
window.AIStat = {revive: revive, state: state, on: function(f){ fns.push(f); }, off: function(f){ var i = fns.indexOf(f); if(i >= 0) fns.splice(i, 1); }, why: why, report: report, check: changed, place: place, btn: function(){ return btn; }, classify: classify, open: openCard};
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
