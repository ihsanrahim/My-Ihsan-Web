/* My Ihsan 0.8.11: Ibadah 3D player (solat and wudhu). Ib3DGuide.open("solat" | "wudhu", H)
   H (from app.js): {L: function(ms, en), esc, openUrl, say (Arabic → 🔊 button html), BACAAN: BACAAN_SOLAT, WUDHU: WUDHU_STEPS, sex: "m"|"f", onClose}.
   The 3D view is on top, the step below with three tabs: the exact movement, the readings, the references; ◀ ▶ and a dot per step. */
window.Ib3DGuide = (function(){
"use strict";
var C = Ib3D;
function open(kind, H){
  var L = H.L, esc = H.esc, M = kind === "wudhu" ? window.Ib3DWudu : window.Ib3DSolat, STEPS = M.STEPS.filter(function(s){ return !s.hide; });
  var ov = document.getElementById("overlay"); ov.className = "ib3dov"; ov.classList.remove("hidden");
  ov.innerHTML = '<div class="ib3dW"><div class="ib3dTop"><button class="ib3dB" id="i3X" aria-label="' + L("Tutup", "Close") + '">‹</button><div class="ib3dTt"><b>' + (kind === "wudhu" ? "💧 " + L("Cara berwuduk 3D", "Wudhu in 3D") : "🕌 " + L("Cara solat 3D", "Solat in 3D")) + '</b><small id="i3N"></small></div>' +
    '<button class="ib3dB" id="i3S" aria-label="' + L("Lelaki / perempuan", "Man / woman") + '"></button><button class="ib3dB" id="i3P" aria-label="' + L("Main", "Play") + '">⏸</button></div>' +
    '<div class="ib3dV" id="i3V"><div class="ib3dHint">' + L("Seret untuk melihat sekeliling · cubit untuk zum", "Drag to look around · pinch to zoom") + '</div><button class="ib3dRe" id="i3R" aria-label="' + L("Kembali ke pandangan", "Back to the view") + '">🎯</button></div>' +
    '<div class="ib3dP"><div class="ib3dH"><span id="i3No"></span><b id="i3T"></b></div><div class="ib3dTabs"><button data-t="how" class="on">🧍 ' + L("Gerakan", "Movement") + '</button><button data-t="rd">📖 ' + L("Bacaan", "Reading") + '</button><button data-t="ref">📚 ' + L("Rujukan", "References") + '</button></div><div class="ib3dBody" id="i3Bd"></div></div>' +
    '<div class="ib3dNav"><button class="ib3dB" id="i3Pr">◀</button><div class="ib3dDots" id="i3D">' + STEPS.map(function(s, i){ return '<i data-i="' + i + '"' + (s.sub ? ' class="sub"' : '') + '></i>'; }).join("") + '</div><button class="ib3dB" id="i3Nx">▶</button></div></div>';
  var q = function(s){ return ov.querySelector(s); }, box = q("#i3V"), st = C.Stage(box, {exposure: kind === "wudhu" ? 1.0 : 1.05});
  if(!st){ q("#i3V").innerHTML = '<div class="ib3dNo">' + L("3D tidak disokong pada peranti ini.", "3D is not supported on this device.") + '</div>'; }
  var sex = H.sex === "f" ? "f" : "m", fig = null, world = st ? M.scene(st) : null, marks = st ? C.Marks(st.sc) : null, idx = 0, tab = "how", playing = true, t = 0, from = null, cur = null, cache = {}, auto = false, hold = 0, looped = false;
  function poseOf(n){ var key = sex + n; if(!cache[key]) cache[key] = M.P[n](sex === "f"); return cache[key]; }
  function build(){ if(!st) return; if(fig){ st.sc.remove(fig.g); fig.dispose(); } fig = C.Figure(sex, {cap: sex === "m" ? 1 : 0}); st.sc.add(fig.g); cache = {}; from = null; t = 0; if(M.onFigure) M.onFigure(fig, st); }
  function total(s){ return s.k.reduce(function(a, k){ return a + k[1]; }, 0); }
  // the pose at time tt of a step: keyframe i blends from keyframe i-1 (the first one from wherever the figure was)
  function poseAt(s, tt){ var acc = 0, prev = from || poseOf(s.k[0][0]);
    for(var i = 0; i < s.k.length; i++){ if(looped && i === s.loop) prev = poseOf(s.k[s.k.length - 1][0]); var d = s.k[i][1], P = poseOf(s.k[i][0]); if(tt < acc + d) return C.mixPose(prev, P, C.ease((tt - acc) / d)); acc += d; prev = P; }
    return prev; }
  if(st) st.onFrame(function(dt, now){ if(!fig) return; var s = STEPS[idx], T0 = total(s);
    if(playing) t += dt;
    if(t > T0 + 0.9){ if(s.loop != null){ var acc = 0; for(var i = 0; i < s.loop; i++) acc += s.k[i][1]; looped = true; t = acc; }
      else if(auto && playing){ hold += dt; if(hold > (s.wait || 2.6)){ hold = 0; if(idx < STEPS.length - 1) go(idx + 1); else auto = false; } } }
    cur = poseAt(s, Math.min(t, T0)); fig.pose(cur);
    if(M.frame) M.frame(fig, s, t, dt, now, st);
    if(marks){ var on = s.mark && t >= T0 - 0.05 && M.CONTACT[s.mark]; marks.set(on ? M.CONTACT[s.mark](fig) : []); marks.pulse(now); } });
  function go(i){ if(!STEPS[i]) return; from = cur; idx = i; t = 0; hold = 0; looped = false; var s = STEPS[i];
    if(st){ st.fly(s.cam[0], s.cam[1]); }
    q("#i3No").textContent = (i + 1) + "/" + STEPS.length; q("#i3T").textContent = L(s.t[0], s.t[1]); q("#i3N").textContent = s.sub ? L("Bila berkaitan", "When it applies") : "";
    [].forEach.call(q("#i3D").children, function(d, k){ d.classList.toggle("on", k === i); d.classList.toggle("done", k < i); });
    draw(); }
  function readHtml(r){ var B = H.BACAAN || [], x, rm;
    if(typeof r === "number"){ x = B[r]; if(!x) return ""; rm = (M.RUMI || [])[r]; return item(L(x.t_ms, x.t_en), x.ar, rm, L(x.ms, x.en), x.src, L(x.note_ms || "", x.note_en || "")); }
    x = (M.XR || {})[r]; if(!x) return ""; return item(L(x.t[0], x.t[1]), x.ar, x.rm, L(x.ms, x.en), x.src || "", L(x.n_ms || "", x.n_en || "")); }
  function item(title, ar, rm, mean, src, note){ return '<div class="ib3dRd"><div class="ib3dRt">' + esc(title) + '</div>' + (ar ? '<div class="ar ib3dAr" dir="rtl" lang="ar">' + ar + '</div>' : '') + (rm ? '<div class="ib3dRm">' + esc(rm) + '</div>' : '') +
    '<div class="ib3dMn">' + esc(mean) + '</div>' + (note ? '<div class="ib3dNt">' + esc(note) + '</div>' : '') + '<div class="ib3dRs">' + (src ? '<span>📚 ' + esc(src) + '</span>' : '') + (ar && H.say ? H.say(ar) : '') + '</div></div>'; }
  function draw(){ var s = STEPS[idx], h = "";
    [].forEach.call(ov.querySelectorAll(".ib3dTabs button"), function(b){ b.classList.toggle("on", b.getAttribute("data-t") === tab); });
    if(tab === "how") h = '<ol class="ib3dHow">' + s.how.map(function(x){ return '<li>' + esc(L(x[0], x[1])) + '</li>'; }).join("") + '</ol>' + (s.mark ? '<div class="ib3dNt">✨ ' + L("Tanda emas: anggota yang mesti menyentuh lantai.", "Gold marks: the parts that must touch the floor.") + '</div>' : '');
    else if(tab === "rd") h = (s.rd && s.rd.length ? s.rd.map(readHtml).join("") : '<div class="ib3dNt">' + L("Tiada bacaan khusus untuk langkah ini.", "No set reading for this step.") + '</div>') + (M.RUMI ? '<div class="ib3dNt">' + L("Rumi hanya panduan sebutan; ikut tulisan Arab.", "The Rumi line is only a reading aid; follow the Arabic.") + '</div>' : '');
    else h = '<div class="ib3dRefs">' + s.ref.map(function(r){ return '<button class="ib3dRef" data-u="' + esc(r.u) + '">🔗 ' + esc(r.l) + '</button>'; }).join("") + '</div>' +
      '<div class="ib3dNt">' + L("Mengikut mazhab Syafi'i seperti yang diajar di Malaysia (al-Nawawi, Minhaj al-Talibin). Draf: perlu disemak oleh ustaz.", "Follows the Shafi'i school as taught in Malaysia (al-Nawawi, Minhaj al-Talibin). Draft: needs an ustaz's review.") + '</div>';
    var bd = q("#i3Bd"); bd.innerHTML = h; bd.scrollTop = 0;
    [].forEach.call(bd.querySelectorAll("[data-u]"), function(b){ b.onclick = function(){ if(H.openUrl) H.openUrl(b.getAttribute("data-u")); }; }); }
  [].forEach.call(ov.querySelectorAll(".ib3dTabs button"), function(b){ b.onclick = function(){ tab = b.getAttribute("data-t"); draw(); }; });
  q("#i3Pr").onclick = function(){ auto = false; go(Math.max(0, idx - 1)); };
  q("#i3Nx").onclick = function(){ auto = false; go(Math.min(STEPS.length - 1, idx + 1)); };
  [].forEach.call(q("#i3D").children, function(d){ d.onclick = function(){ auto = false; go(+d.getAttribute("data-i")); }; });
  q("#i3P").onclick = function(){ playing = !playing; if(playing){ auto = true; } q("#i3P").textContent = playing ? "⏸" : "▶"; };
  q("#i3R").onclick = function(){ if(st) st.look(); };
  var sexB = q("#i3S"); function sexLbl(){ sexB.textContent = sex === "f" ? "🧕" : "👳"; } sexLbl();
  sexB.onclick = function(){ sex = sex === "f" ? "m" : "f"; sexLbl(); build(); if(H.onSex) H.onSex(sex); };
  function close(){ if(st) st.dispose(); if(fig) fig.dispose(); ov.innerHTML = ""; ov._close = null; ov.className = "hidden"; if(H.onClose) H.onClose(); }
  q("#i3X").onclick = close; ov._close = close;
  // swipe the text panel sideways for the next / previous step
  var sx = null; q(".ib3dP").addEventListener("touchstart", function(e){ sx = e.touches[0].clientX; }, {passive: true});
  q(".ib3dP").addEventListener("touchend", function(e){ if(sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if(Math.abs(dx) > 70){ auto = false; go(Math.max(0, Math.min(STEPS.length - 1, idx + (dx < 0 ? 1 : -1)))); } });
  build(); go(H.step || 0); if(st) st.fly(STEPS[idx].cam[0], STEPS[idx].cam[1], true);
  return {go: go, close: close, idx: function(){ return idx; }, fig: function(){ return fig; }, stage: st, steps: STEPS};
}
return {open: open};
})();
