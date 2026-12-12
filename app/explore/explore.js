/* My Ihsan 0.8.61 (owner: explore progress, ring bottom left): every bar button you have pressed (tab bar, sub tabs, docks; up to 4 levels)
   gets a faint theme tint, and a small ring above the bars fills as you discover more of them ("37 of 210"). The % shows for 2 s when it
   goes up. The full list of buttons per platform comes from tools/explore/crawl.js (explore/explore_cat.js), so 100% is reachable on
   Android, iPhone/iPad and the web. Stored on the device only (ihsan_explore: {on, v:{key:1}}). */
(function(){
var KEY = "ihsan_explore", D = null, ring = null, hideT = 0, lastN = -1, tick = 0;
function load(){ if(D) return D; try{ D = JSON.parse(localStorage.getItem(KEY) || "null"); }catch(e){} if(!D || typeof D !== "object") D = {on: true, v: {}}; if(!D.v) D.v = {}; return D; }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(D)); }catch(e){} }
function L(ms, en){ try{ return window.IBH && IBH.L2x ? IBH.L2x(ms, en) : (JSON.parse(localStorage.getItem("ihsan_settings") || "{}").lang === "en" ? en : ms); }catch(e){ return en; } }
function plat(){ return window.IHSAN_IOS ? "i" : (window.IHSAN_WEB && !window.Native) ? "w" : "a"; }
function cat(){ var C = window.EXPL_CAT, p = plat(), out = []; if(!C || !C.k) return out; C.k.forEach(function(k, i){ if(C.p[i].indexOf(p) >= 0) out.push(k); }); return out; }
// the bar a button belongs to, and its stable key (data attribute, else id, else its place in that dock)
function where(b){ if(!b || !b.closest) return null; if(b.closest("#subnav")) return "sub"; if(b.closest("#nav")) return "nav";   /* 0.8.63: on the wide rail the 2nd row sits inside #nav */ var d = b.closest("#view .dock"); return d ? d : null; }
function navOn(){ var b = document.querySelector("#nav button.on"); return b ? (b.getAttribute("data-v") || "") : ""; }
function subOn(){ var b = document.querySelector("#subnav button.cur") || document.querySelector("#subnav button.on"); return b ? (b.getAttribute("data-sp") || "") : ""; }
function attrKey(b){ for(var i = 0; i < b.attributes.length; i++){ var a = b.attributes[i]; if(/^data-/.test(a.name) && !/^data-(aiset|tip|tt|i18n)$/.test(a.name)) return a.name.slice(5) + "=" + a.value; }
  if(b.id) return "#" + b.id; return null; }
function key(b){ var w = where(b); if(!w) return null;
  if(w === "nav"){ var v = b.getAttribute("data-v"); return v ? "v=" + v : null; }
  if(w === "sub"){ var s = b.getAttribute("data-sp"); return s ? navOn() + "/sp=" + s : null; }
  var k = attrKey(b); if(!k){ var all = [].slice.call(w.querySelectorAll("button")); k = (w.className.split(" ").filter(function(c){ return c && c !== "dock"; })[0] || "dock") + "@" + all.indexOf(b); }
  return navOn() + "/" + subOn() + "/" + k; }
function bars(){ return [].slice.call(document.querySelectorAll("#nav button, #subnav button, #view .dock button")); }
function count(tab){ var C = cat(), v = load().v, n = 0, t = 0; C.forEach(function(k){ if(tab && k !== "v=" + tab && k.indexOf(tab + "/") !== 0) return; t++; if(v[k]) n++; }); return {n: n, t: t}; }
// 0.8.61 (owner: "a progress ring around each of the 5 first-level tabs for its own progress"): --exP on each tab button fills an outline that follows the button's own shape (owner: "not a ring, follow button shape"); full → highlighted
function tabRings(on){ [].slice.call(document.querySelectorAll("#nav button[data-v]")).forEach(function(b){ var c = on ? count(b.getAttribute("data-v")) : {n: 0, t: 0};
  if(!c.t){ b.classList.remove("exT", "exDone"); return; } var p = c.n / c.t; b.classList.add("exT"); if(!b.querySelector(".exTB")){ var o = document.createElement("i"); o.className = "exTB"; o.setAttribute("aria-hidden", "true"); b.appendChild(o); } b.classList.toggle("exDone", c.n >= c.t);
  if(b.style.getPropertyValue("--exP") !== p.toFixed(3)) b.style.setProperty("--exP", p.toFixed(3)); b.setAttribute("data-exp", Math.floor(p*100) + "%"); }); }
function mark(){ var d = load(), on = d.on !== false; document.documentElement.classList.toggle("exOn", on);
  bars().forEach(function(b){ var k = on && key(b); b.classList.toggle("exV", !!(k && d.v[k])); }); tabRings(on); ringDraw(false); }
function place(){ if(!ring) return; if(window.ibFloatTop){ ring.style.bottom = Math.max(8, innerHeight - ibFloatTop() + 8) + "px"; return; } var top = innerHeight; ["#nav", "#subnav", "#qtBar"].forEach(function(s){ var e = document.querySelector(s); if(e && getComputedStyle(e).display !== "none"){ var r = e.getBoundingClientRect(); if(r.height && r.top > innerHeight*0.4) top = Math.min(top, r.top); } });
  [].slice.call(document.querySelectorAll("#view .dock")).forEach(function(e){ var r = e.getBoundingClientRect(), cs = getComputedStyle(e); if(r.height && (cs.position === "fixed" || cs.position === "sticky") && r.bottom >= innerHeight - 160) top = Math.min(top, r.top); });
  ring.style.bottom = Math.max(8, innerHeight - top + 8) + "px"; }
function ringDraw(up){ var d = load(), c = count(), show = d.on !== false && c.t > 0 && !document.body.classList.contains("sideOn") && !(document.getElementById("app") || {classList: {contains: function(){ return false; }}}).classList.contains("kidlock");
  if(!ring){ ring = document.createElement("button"); ring.id = "exRing"; ring.type = "button"; ring.onclick = function(){ if(window.IBH && IBH.openSet) IBH.openSet("paparan", "exCard"); }; document.body.appendChild(ring); }
  ring.style.display = show ? "" : "none"; if(!show) return; ring.classList.toggle("exDone", c.n >= c.t);
  var p = c.n / c.t, R = 15, L0 = 2*Math.PI*R, pc = Math.floor(p*100);
  ring.setAttribute("aria-label", L("Diterokai ", "Explored ") + c.n + L(" daripada ", " of ") + c.t);
  ring.innerHTML = '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="' + R + '" class="exBg"/><circle cx="18" cy="18" r="' + R + '" class="exFg" stroke-dasharray="' + (L0*p).toFixed(1) + ' ' + L0.toFixed(1) + '" transform="rotate(-90 18 18)"/></svg><b>' + pc + '%</b>';
  if(up){ ring.classList.add("pct"); clearTimeout(hideT); hideT = setTimeout(function(){ ring.classList.remove("pct"); }, 2000); }
  place(); }
function visit(b){ var d = load(); if(d.on === false) return; var k = key(b); if(!k || d.v[k]) return; d.v[k] = 1; save();
  var before = lastN, c = count(); lastN = c.n; setTimeout(function(){ mark(); ringDraw(c.n > before); }, 60); }
document.addEventListener("click", function(e){ var b = e.target && e.target.closest && e.target.closest("button"); if(b && where(b)) visit(b); }, true);
// re-mark after any render (throttled)
var mo = new MutationObserver(function(){ if(tick) return; tick = setTimeout(function(){ tick = 0; mark(); }, 200); });
function start(){ load(); lastN = count().n; mark(); try{ mo.observe(document.body, {childList: true, subtree: true}); }catch(e){} addEventListener("resize", function(){ ringDraw(false); }); }
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", function(){ setTimeout(start, 400); }); else setTimeout(start, 400);
// 0.8.61 (owner: "1 main dropdown autohide … under each 5, all the buttons, tick after explored, also act as shortcut to the button")
function lang(){ try{ return JSON.parse(localStorage.getItem("ihsan_settings") || "{}").lang === "en" ? "en" : "ms"; }catch(e){ return "ms"; } }
function idx(k){ var C = window.EXPL_CAT; return C && C.k ? C.k.indexOf(k) : -1; }
function label(k){ var C = window.EXPL_CAT, i = idx(k), g = lang(); if(i < 0 || !C.l) return k; return (C.l[g] && C.l[g][i]) || (C.l.en && C.l.en[i]) || k.split("/").pop(); }
function via(k){ var C = window.EXPL_CAT, i = idx(k); return i >= 0 && C.v && C.v[i] ? C.v[i].map(function(j){ return C.k[j]; }) : []; }
function find(k){ return bars().filter(function(b){ return key(b) === k; })[0]; }
var going = false;
function go(k){ if(going) return; going = true; var steps = via(k).concat([k]), i = 0;
  try{ if(window.IBH && IBH.setShow) IBH.setShow(false); }catch(e){}
  var next = function(){ if(i >= steps.length){ going = false; var b = find(k); if(b){ b.classList.add("exFlash"); try{ b.scrollIntoView({block: "nearest", inline: "center"}); }catch(e){} setTimeout(function(){ b.classList.remove("exFlash"); }, 1600); } return; }
    var s = steps[i], tries = 0, att = function(){ var b = find(s); if(b){ b.click(); i++; setTimeout(next, 450); return; }
      if(++tries > 12){ going = false; return; } setTimeout(att, 150); }; att(); };
  setTimeout(next, 350); }
function esc(x){ return String(x).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function listHtml(){ var C = cat(), v = load().v, out = "", tabs = [].slice.call(document.querySelectorAll("#nav button[data-v]")).map(function(b){ return [b.getAttribute("data-v"), (b.innerText || "").replace(/\s+/g, " ").trim()]; });
  if(!tabs.length) tabs = [["home", "Home"], ["iman", "Iman"], ["learn", "Learn"], ["cal", "Time"], ["alat", "Suite"]];
  tabs.forEach(function(t){ var ks = C.filter(function(k){ return k === "v=" + t[0] || k.indexOf(t[0] + "/") === 0; }); if(!ks.length) return; var n = ks.filter(function(k){ return v[k]; }).length;
    out += '<div class="exGrp"><div class="exGh' + (n >= ks.length ? " exDone" : "") + '"><b>' + esc(t[1] || label("v=" + t[0])) + '</b><small>' + n + '/' + ks.length + '</small></div>' +
      ks.map(function(k){ var pth = via(k).map(label).join(" › "); return '<button class="exIt' + (v[k] ? " on" : "") + '" data-exgo="' + esc(k) + '"><i>' + (v[k] ? "✓" : "") + '</i><span>' + esc(label(k)) + (pth ? '<small>' + esc(pth) + '</small>' : '') + '</span><em>›</em></button>'; }).join("") + '</div>'; });
  return out; }
// Settings › Display card
function card(){ var c = document.createElement("div"); c.className = "card"; c.id = "exCard"; var d = load(), n = count();
  c.innerHTML = '<h3>🖥 ' + L("Kemajuan penerokaan", "Explore progress") + '</h3>' +
    '<label class="set"><span>' + L("Warnakan butang bar yang telah ditekan dan tunjuk cincin kemajuan", "Tint bar buttons you've pressed and show the progress ring") + '</span><input type="checkbox" id="exOnC"' + (d.on !== false ? " checked" : "") + '></label>' +
    '<div class="exSum"><b>' + n.n + '</b> ' + L("daripada", "of") + ' <b>' + n.t + '</b> ' + L("butang diterokai", "buttons explored") + ' · ' + (n.t ? Math.floor(n.n/n.t*100) : 0) + '%</div>' +
    '<div class="exBar' + (n.t && n.n >= n.t ? ' exDone' : '') + '"><i style="width:' + (n.t ? (n.n/n.t*100).toFixed(1) : 0) + '%"></i></div>' +
    '<div class="exTabs">' + [].slice.call(document.querySelectorAll("#nav button[data-v]")).map(function(b){ var t = b.getAttribute("data-v"), q = count(t), lb = (b.textContent || t).trim(); if(!q.t) return ""; return '<div class="exTr' + (q.n >= q.t ? ' exDone' : '') + '"><span>' + lb.replace(/[<>&"]/g, "") + '</span><div class="exBar"><i style="width:' + (q.n/q.t*100).toFixed(1) + '%"></i></div><small>' + q.n + '/' + q.t + '</small></div>'; }).join("") + '</div>' +
    '<details class="exAll"><summary>📋 ' + L("Semua butang · tekan untuk pergi", "All buttons · tap to go there") + '</summary><div class="exList"></div></details>' +
    '<div class="mut tiny">' + L("Tab, sub tab dan dok bawah (hingga 4 aras). Hanya butang yang ada pada peranti ini dikira. Disimpan dalam peranti sahaja.", "Tabs, sub tabs and bottom docks (up to 4 levels). Only buttons that exist on this device count. Saved on this device only.") + '</div>' +
    '<div class="btns" style="margin-top:8px"><button class="btn alt g3d" id="exReset">↺ ' + L("Set semula", "Reset") + '</button></div>';
  // the list is built when opened and closes itself again after a shortcut, or when Settings is opened next time
  var dd = c.querySelector(".exAll"); dd.addEventListener("toggle", function(){ var L_ = dd.querySelector(".exList"); if(dd.open && !L_.innerHTML) L_.innerHTML = listHtml(); });
  dd.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-exgo]"); if(!b) return; e.preventDefault(); dd.open = false; go(b.getAttribute("data-exgo")); });
  c.querySelector("#exOnC").onchange = function(){ load().on = this.checked; save(); mark(); };
  c.querySelector("#exReset").onclick = function(){ if(!confirm(L("Set semula kemajuan penerokaan?", "Reset explore progress?"))) return; load().v = {}; save(); lastN = 0; mark(); var nc = card(); c.parentNode.replaceChild(nc, c); };
  return c; }
window.Explore = {card: card, count: count, key: key, mark: mark, plat: plat, go: go, label: label, via: via, keys: function(){ return bars().map(key).filter(Boolean); }};
})();
