/* My Ihsan 0.8.63 (owner): a floating splash screen for each of the 5 tabs in the bottom bar.
   It covers the app between the top bar and the tab bar, in a frame that follows the theme. A 3-second countdown bar closes it;
   a tap anywhere on it stops the countdown so it can be read, and ✕ closes it. A tick box at the top stops it for that tab;
   the same five boxes are in Settings › Display under Explore progress (Splash.card()).
   Home: a welcome and how to use the widgets. Iman, Learn, Time, Suite: every second-level tab with its third-level tabs, one line each;
   tapping one drops down the full explanation, and it gets a ✓ once read. Words: guide/splash_data.js.
   Shown on every tap of a tab in the bottom bar (and Home when the app opens), unless turned off. Stored on the device: ihsan_splash {off:{tab:1}, r:{key:1}}. */
(function(){
"use strict";
var KEY = "ihsan_splash", D = null, box = null, timer = 0, cur = "", MS = 3000;
var TABS = [["home", "🏠", "Utama", "Home"], ["iman", "🕌", "Iman", "Iman"], ["learn", "📚", "Ilmu", "Learn"], ["cal", "⌚", "Masa", "Time"], ["alat", "🧰", "Suite", "Suite"]];
var LEAD = {
  iman: ["Ibadah harian anda: Al-Quran, solat, amalan dan asas membaca. Tekan mana-mana untuk penerangan penuh.", "Your daily worship: the Quran, prayer, good deeds and the basics of reading. Tap any of them for the full explanation."],
  learn: ["Belajar untuk semua umur: sekolah, buku, penerokaan, bahasa Arab dan kanak-kanak. Tekan mana-mana untuk penerangan penuh.", "Learning for every age: school, books, exploring, Arabic and children. Tap any of them for the full explanation."],
  cal: ["Masa anda, diurus dengan baik: rancangan, himpunan, perjalanan, senaman dan jejak. Tekan mana-mana untuk penerangan penuh.", "Your time, well spent: plans, gatherings, travel, exercise and tracking. Tap any of them for the full explanation."],
  alat: ["Alat untuk hidup, rumah, kerja dan wang. Tekan mana-mana untuk penerangan penuh.", "Tools for life, home, work and money. Tap any of them for the full explanation."]
};
function load(){ if(D) return D; try{ D = JSON.parse(localStorage.getItem(KEY) || "null"); }catch(e){} if(!D || typeof D !== "object") D = {}; D.off = D.off || {}; D.r = D.r || {}; return D; }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(D)); }catch(e){} }
function S(){ try{ return JSON.parse(localStorage.getItem("ihsan_settings") || "{}") || {}; }catch(e){ return {}; } }
function L(ms, en){ try{ return window.IBH && IBH.L2x ? IBH.L2x(ms, en) : (S().lang === "en" ? en : ms); }catch(e){ return en; } }
function E(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function plat(){ return window.IHSAN_IOS ? "i" : (window.IHSAN_WEB && !window.Native) ? "w" : "a"; }
// a row shows when its button exists on this platform (Explore catalog); rows without a catalog key always show
function here(k){ var C = window.EXPL_CAT; if(k && k.charAt(0) === "@") k = k.slice(1).split("|")[0]; if(!k || !C || !C.k) return true; var i = C.k.indexOf(k); return i < 0 || C.p[i].indexOf(plat()) >= 0; }
function rk(row){ return row[0] || ("x/" + row[3]); }
// "\n" = new paragraph, "1." = a numbered step
function full(t){ var out = "", ol = false; String(t).split("\n").forEach(function(p){ var m = /^(\d+)\.\s*(.*)$/.exec(p);
    if(m){ if(!ol){ out += '<ol class="splSteps">'; ol = true; } out += '<li>' + E(m[2]) + '</li>'; }
    else { if(ol){ out += '</ol>'; ol = false; } if(p.trim()) out += '<p>' + E(p) + '</p>'; } });
  return out + (ol ? '</ol>' : ''); }
// Go, on the right of each row: a bar button (Explore key) or "@<tab key>|<selector>" = open that tab, then tap the item on its page
function goBtn(k){ return k && window.Explore && Explore.go ? '<button class="splGo" data-sgo="' + E(k) + '" aria-label="' + E(L("Pergi", "Go")) + '">' + E(L("Pergi", "Go")) + ' ›</button>' : ''; }
function goTo(k){ close(); if(k.charAt(0) !== "@"){ setTimeout(function(){ Explore.go(k); }, 60); return; }
  var p = k.slice(1).split("|"), sel = p.slice(1).join("|"), n = 0; setTimeout(function(){ Explore.go(p[0]); }, 60);
  var t = setInterval(function(){ var e = document.querySelector("#view " + sel); if(e && n > 3){ clearInterval(t); e.click(); return; } if(++n > 30) clearInterval(t); }, 200); }
function item(row, lvl, inner){ var k = rk(row), read = !inner && !!load().r[k];
  return '<details class="splIt l' + lvl + (read ? ' read' : '') + '" data-rk="' + E(k) + '"><summary><span class="splIc">' + E(row[1]) + '</span><span class="splTx"><b>' + E(L(row[2], row[3])) + '</b><span>' + E(L(row[4], row[5])) + '</span></span><i class="splTk" aria-label="' + E(L("Sudah dibaca", "Read")) + '">✓</i>' + goBtn(row[0]) + '<i class="splCh">▾</i></summary>' +
    '<div class="splFull">' + full(L(row[6], row[7])) + '</div>' + (inner || '') + '</details>'; }
function tabName(v){ var t = TABS.filter(function(x){ return x[0] === v; })[0]; return t ? L(t[2], t[3]) : v; }
function body(v){ var Dt = window.SPLASH_DATA || {};
  if(v === "home"){ var h = Dt.home; if(!h) return "";
    return '<h2 class="splH">' + E(L(h.hi[0], h.hi[1])) + '</h2><p class="splLead">' + E(L(h.why[0], h.why[1])) + '</p>' +
      '<div class="splOrn" aria-hidden="true">✦</div><h3 class="splH3">' + E(L(h.page[0], h.page[1])) + '</h3><p>' + E(L(h.pageS[0], h.pageS[1])) + '</p>' +
      '<ul class="splHow">' + h.how.map(function(x){ return '<li><span class="splIc">' + E(x[0]) + '</span><span>' + E(L(x[1], x[2])) + '</span></li>'; }).join("") + '</ul>' +
      '<p class="splNote">' + E(L(h.tabs[0], h.tabs[1])) + '</p>'; }
  var rows = (Dt[v] || []).filter(function(r){ return here(r[0]); }); if(!rows.length) return "";
  return '<h2 class="splH">' + E(tabName(v)) + '</h2><p class="splLead">' + E(L(LEAD[v][0], LEAD[v][1])) + '</p><div class="splCount" id="splCount"></div>' +
    rows.map(function(r){ var kids = (r[8] || []).filter(function(c){ return here(c[0]); });
      // 0.8.63 (owner): each 2nd-level tab is a highlighted header with its short line; its full text and 3rd-level tabs drop down, closed at the start
      return '<section class="splSec">' + item(r, 2, kids.length ? '<div class="splSub"><div class="splSubH">' + E(kids[0][0].charAt(0) === "@" ? L("Di dalamnya", "Inside") : L("Tab di dalamnya", "Its tabs")) + '</div>' + kids.map(function(c){ return item(c, 3); }).join("") + '</div>' : '') + '</section>'; }).join(""); }
// phone: from under the top bar down to the tab bar; wide screens with the tab bar as a side rail: down to the bottom, beside the rail
function place(){ if(!box) return; var t = document.getElementById("top"), n = document.getElementById("nav"), top = t ? t.getBoundingClientRect().bottom : 0, r = n ? n.getBoundingClientRect() : null;
  box.style.top = Math.max(0, top) + "px"; box.style.left = box.style.right = "";
  if(r && r.height > r.width * 2){ box.style.bottom = "0px"; if(r.left > innerWidth / 2) box.style.right = (innerWidth - r.left + 8) + "px"; else box.style.left = (r.right + 8) + "px"; return; }
  var lim = r && r.height ? r.top : innerHeight, sn = document.getElementById("subnav"), q = sn && getComputedStyle(sn).display !== "none" ? sn.getBoundingClientRect() : null;
  if(q && q.height && q.width > q.height && q.top < lim && q.top > innerHeight / 2) lim = q.top;   /* 0.8.63 (owner): the 2nd-level bar stays uncovered */
  box.style.bottom = Math.max(0, innerHeight - lim) + "px"; }
function stop(){ if(!box || !timer) return; clearTimeout(timer); timer = 0; box.classList.add("held"); }
function close(){ clearTimeout(timer); timer = 0; if(!box) return; var b = box; box = null; cur = ""; b.classList.add("out"); setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); }, 220); window.removeEventListener("resize", place); }
// a header's tick is a ring that fills as the tabs under it are read, and turns into ✓ when all are
function count(){ if(!box) return; [].slice.call(box.querySelectorAll(".splIt.l2")).forEach(function(h){ var k = h.querySelectorAll(".splIt.l3"), n = h.querySelectorAll(".splIt.l3.read").length; if(!k.length) return;
    var tk = h.querySelector(":scope > summary .splTk"); tk.classList.add("ring"); tk.style.setProperty("--p", (n / k.length * 360).toFixed(1) + "deg"); tk.setAttribute("aria-label", n + " / " + k.length); h.classList.toggle("read", n === k.length); });
  var c = box.querySelector("#splCount"); if(!c) return; var all = box.querySelectorAll(".splIt"), m = box.querySelectorAll(".splIt.read").length; c.textContent = m + " / " + all.length + " " + L("dibaca", "read"); }
function blocked(){ var s = S(), app = document.getElementById("app");
  if(navigator.webdriver && !localStorage.getItem("ihsan_splash_test")) return true;   // automated runs (tests, crawls, store shots) stay clean
  return !s.onboard || s.kidLock || document.body.classList.contains("touring") || (app && app.classList.contains("kidlock")) || !!document.querySelector("#overlay:not(.hidden)"); }
function show(v, force){ if(!window.SPLASH_DATA || !TABS.some(function(x){ return x[0] === v; })) return false;
  if(!force && (load().off[v] || blocked())) return false;   /* 0.8.63 (owner): every tap on the bottom bar, unless turned off */
  var html = body(v); if(!html) return false; if(box) close();
  var b = document.createElement("div"); b.id = "spl"; b.className = "spl"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", tabName(v)); cur = v;
  b.innerHTML = '<div class="splFr"><div class="splTop"><label class="splOff"><input type="checkbox" id="splOff"' + (load().off[v] ? " checked" : "") + '><span>' + E(L("Jangan tunjuk skrin ini lagi", "Don't show this screen again")) + '</span></label><button class="splX" id="splX" aria-label="' + E(L("Tutup", "Close")) + '">✕</button></div>' +
    '<div class="splBar" aria-hidden="true"><i></i></div><div class="splHint">' + E(L("Tekan untuk terus membaca", "Tap to keep reading")) + '</div>' +
    '<div class="splBody">' + html + '</div></div>';
  document.body.appendChild(b); box = b; place(); window.addEventListener("resize", place);
  var bar = b.querySelector(".splBar i"); bar.style.animationDuration = MS + "ms";
  timer = setTimeout(close, MS);
  b.addEventListener("pointerdown", function(e){ if(e.target.closest && e.target.closest("#splX")) return; stop(); }, true);
  b.addEventListener("scroll", stop, true);
  b.querySelector("#splX").onclick = close;
  b.querySelector("#splOff").onchange = function(){ var d = load(); if(this.checked) d.off[v] = 1; else delete d.off[v]; save(); };
  [].slice.call(b.querySelectorAll(".splIt")).forEach(function(d){ d.addEventListener("toggle", function(){ if(!d.open || d.querySelector(".splIt")) return; var k = d.getAttribute("data-rk"), s = load(); if(!s.r[k]){ s.r[k] = 1; save(); } d.classList.add("read"); count(); }); });
  [].slice.call(b.querySelectorAll("[data-sgo]")).forEach(function(g){ g.onclick = function(e){ e.preventDefault(); e.stopPropagation(); goTo(g.getAttribute("data-sgo")); }; });
  count();
  return true; }
// a tap on the 2nd-level bar closes it (the tap still opens that tab)
document.addEventListener("click", function(e){ if(box && e.target.closest && e.target.closest("#subnav button")) close(); }, true);
// a tap on a tab in the bottom bar → that tab's splash, once the page has drawn
document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("#nav button[data-v]"); if(!b) return; if(!e.isTrusted) return; var v = b.getAttribute("data-v");   /* only a real tap: shortcuts (Explore.go, View) press the bar for you */
 
  if(box && cur !== v) close(); setTimeout(function(){ show(v); }, 380); }, true);
// Home on opening the app
function start(){ setTimeout(function(){ var on = document.querySelector("#nav button.on"); if(on && on.getAttribute("data-v") === "home") show("home"); }, 1400); }
if(document.readyState === "complete") start(); else window.addEventListener("load", start);
// Settings › Display, under Explore progress
function card(){ var c = document.createElement("div"); c.className = "card"; c.id = "splCard"; var d = load();
  c.innerHTML = '<h3>🖥 ' + E(L("Skrin pengenalan", "Intro screens")) + '</h3><div class="mut small" style="margin:-2px 0 8px">' + E(L("Skrin ringkas apabila anda menekan tab di bar bawah. Tandakan untuk terus memaparkannya; Lihat membukanya sekarang.", "A short screen when you tap a tab in the bottom bar. Tick to keep showing it; View opens it now.")) + '</div>' +
    TABS.map(function(t){ return '<div class="splRow"><label class="set"><span>' + E(t[1] + " " + L(t[2], t[3])) + '</span><input type="checkbox" data-spl="' + t[0] + '"' + (d.off[t[0]] ? "" : " checked") + '></label><button class="chip" data-splv="' + t[0] + '">' + E(L("Lihat", "View")) + '</button></div>'; }).join("");
  [].slice.call(c.querySelectorAll("[data-spl]")).forEach(function(i){ i.onchange = function(){ var s = load(), k = i.getAttribute("data-spl"); if(i.checked) delete s.off[k]; else s.off[k] = 1; save(); }; });
  [].slice.call(c.querySelectorAll("[data-splv]")).forEach(function(bt){ bt.onclick = function(){ var k = bt.getAttribute("data-splv"); try{ if(window.IBH && IBH.setShow) IBH.setShow(false); }catch(e){}
    var nb = document.querySelector('#nav button[data-v="' + k + '"]'); if(nb && !nb.classList.contains("on")) nb.click(); setTimeout(function(){ show(k, true); if(box) stop(); }, 500); }; });
  return c; }
window.Splash = {show: show, close: close, stop: stop, card: card, here: here, _t: {full: full, body: body}};
})();
