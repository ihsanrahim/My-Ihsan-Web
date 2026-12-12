/* My Ihsan 0.8.85 · Kamera Rumah / Home Camera and baby monitor (plan docs/plans/utility-five.md §5), a tile in Suite › Kit › Utility (Android).
   An old phone becomes the camera; another phone on the SAME Wi-Fi watches. Pair by QR (a 32-byte key; every message is sealed with
   AES-GCM by the native side). Camera: always shows "● LIVE" and a notification. Viewer: live picture, sound, hold to talk, torch,
   front/back, photo, white noise, motion zone drawn on the picture, loud-sound alert. Not here: clips, watching from outside the house.
   Data: ihsan_homecam = {role, name, motion, sound, front}; paired cameras and keys live in the native side (never in page storage).
   HomeCam.open(el, H) · HomeCam.pure (tests). ES5. */
(function(){ "use strict";
var H = null, root = null, KEY = "ihsan_homecam", view = "home", st = {}, cst = {}, alerts = [], img = null, hooked = false, zoneMode = false, listen = true, dim = false, clips = null, playing = null;
function L(a, b){ return H.L(a, b); }
function E(s){ return H.esc(s == null ? "" : String(s)); }
function N(){ return H.N(); }
function n0(){ return H.N() || {}; }
function cfg(){ var c = H.load(KEY, null) || {}; if(c.clips == null) c.clips = true; if(c.motion == null) c.motion = 50; if(c.sound == null) c.sound = 50; if(!c.name) c.name = L("Kamera rumah", "Home camera"); return c; }
function putCfg(c){ H.save(KEY, c); }
function has(){ var n = N(); return !!(n && n.camServe); }
function pairs(){ try { return JSON.parse(N().camList() || "[]"); } catch(e){ return []; } }
function hm(t){ var d = new Date(t), h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + " " + (h < 12 ? "AM" : "PM"); }

/* ---------- pure: display ↔ camera-frame coordinates (rotation from the sensor, mirrored for the front camera) ---------- */
function toFrame(u, v, rot, front){ if(front) u = 1 - u; rot = ((rot % 360) + 360) % 360;
  if(rot === 90) return [v, 1 - u]; if(rot === 180) return [1 - u, 1 - v]; if(rot === 270) return [1 - v, u]; return [u, v]; }
function zoneOf(a, b, rot, front){ var p = toFrame(a[0], a[1], rot, front), q = toFrame(b[0], b[1], rot, front), x = Math.max(0, Math.min(p[0], q[0])), y = Math.max(0, Math.min(p[1], q[1]));
  return [Math.round(x * 100) / 100, Math.round(y * 100) / 100, Math.round(Math.min(1 - x, Math.abs(p[0] - q[0])) * 100) / 100, Math.round(Math.min(1 - y, Math.abs(p[1] - q[1])) * 100) / 100]; }
// a zone in frame coordinates back to display coordinates (for drawing): the four corners through the inverse map
function zoneShow(z, rot, front){ var cs = [[z[0], z[1]], [z[0] + z[2], z[1] + z[3]]].map(function(p){ var u, v, r = ((rot % 360) + 360) % 360;
    if(r === 90){ u = 1 - p[1]; v = p[0]; } else if(r === 180){ u = 1 - p[0]; v = 1 - p[1]; } else if(r === 270){ u = p[1]; v = 1 - p[0]; } else { u = p[0]; v = p[1]; } if(front) u = 1 - u; return [u, v]; });
  return [Math.min(cs[0][0], cs[1][0]), Math.min(cs[0][1], cs[1][1]), Math.abs(cs[0][0] - cs[1][0]), Math.abs(cs[0][1] - cs[1][1])]; }

/* ---------- events from the native side ---------- */
function alive(){ return root && document.body.contains(root); }
function hook(){ if(hooked) return; hooked = true;
  H.on("cam", function(o){ if(!alive()) return; if(o.role === "cam"){ cst = o; if(view === "cam" || view === "home") draw(); } else { st = o; if(view === "view") paintState(); } });
  H.on("camframe", function(o){ if(!alive() || view !== "view") return; var im = new Image(); im.onload = function(){ img = im; paintFrame(); }; im.src = "data:image/jpeg;base64," + o.b; });
  H.on("camalert", function(o){ if(!alive()) return; alerts.unshift({kind: o.kind, t: o.t || Date.now()}); alerts = alerts.slice(0, 20); if(view === "view") paintState(); else if(view === "cam") draw(); });
  H.on("camclips", function(o){ if(!alive()) return; clips = Array.isArray(o) ? o : []; if(view === "view") paintClips(); else if(view === "cam") draw(); });
  H.on("camclip", function(o){ if(!alive() || !o.url) return; playing = o; if(view === "view") paintClips(); });
  H.on("camphoto", function(o){ if(!alive() || !o.b) return; var n = N(); if(n && n.shareBinary) n.shareBinary("kamera-" + Date.now() + ".jpg", o.b, "image/jpeg", ""); }); }

function size(b){ return b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.round(b / 1e3) + " KB"; }
function clipRows(list, del){ if(!list) return '<div class="small mut">' + L("Memuatkan…", "Loading…") + '</div>'; if(!list.length) return '<div class="small mut">' + L("Tiada klip. Klip 20 saat dirakam pada telefon kamera bila ada amaran, dan dipadam selepas 7 hari.", "No clips. A 20-second clip is saved on the camera phone when an alert fires, and deleted after 7 days.") + '</div>';
  return list.map(function(c){ return '<div class="hcClip"><button class="hcPlay" data-clip="' + E(c.n) + '"' + (c.url ? ' data-url="' + E(c.url) + '"' : '') + '>▶</button><div><b>' + (c.kind === "motion" ? "🚶 " + L("Pergerakan", "Motion") : "🔊 " + L("Bunyi kuat", "Loud sound")) + '</b><small>' + new Date(c.t).toLocaleString() + ' · ' + size(c.size) + '</small></div>' + (del ? '<button class="irMini" data-cdel="' + E(c.n) + '">✕</button>' : '') + '</div>'; }).join(""); }
function player(){ return playing ? '<video class="hcVid" src="' + E(playing.url) + '" controls autoplay playsinline></video>' : ''; }
function paintClips(){ var b = root.querySelector("#hcClips"); if(!b) return; b.innerHTML = player() + clipRows(clips, true); wireClips(); }
function wireClips(){ var n = N(), cam = view === "cam";
  root.querySelectorAll("[data-clip]").forEach(function(b){ b.onclick = function(){ var u = b.getAttribute("data-url"); if(cam && u){ playing = {n: b.getAttribute("data-clip"), url: u}; draw(); return; } H.toast(L("Mengambil klip…", "Fetching the clip…")); cmd({clip: b.getAttribute("data-clip")}); }; });
  root.querySelectorAll("[data-cdel]").forEach(function(b){ b.onclick = function(){ if(!confirm(L("Padam klip ini?", "Delete this clip?"))) return; var nm = b.getAttribute("data-cdel"); if(playing && playing.n === nm) playing = null;
    if(cam){ n.camClipDel(nm); draw(); } else cmd({clipDel: nm}); }; }); }

/* ---------- screens ---------- */
function draw(){ if(!alive()) return; root.innerHTML = '<div class="hcW">' + (view === "cam" ? vCam() : view === "view" ? vView() : vHome()) + '</div>'; wire(); if(view === "view"){ paintFrame(); paintState(); } }
function vHome(){ if(!has()) return '<div class="card kaWarn">' + L("Kamera Rumah perlukan aplikasi Android.", "Home Camera needs the Android app.") + '</div>';
  var ps = pairs(), h = '<div class="card kaHero"><small>' + L("Kamera Rumah", "Home Camera") + '</small><b>📹</b><span>' + L("Telefon lama jadi kamera & monitor bayi", "An old phone as a camera & baby monitor") + '</span></div>' +
    '<div class="hcRoles"><button class="card hcRole" id="hcBeCam"><span>📹</span><b>' + L("Jadikan telefon ini kamera", "Make this phone the camera") + '</b><small>' + L("Letak di bilik bayi, pintu pagar…", "Put it in the baby's room, by the gate…") + '</small></button>' +
    '<button class="card hcRole" id="hcScan"><span>👀</span><b>' + L("Tonton kamera", "Watch a camera") + '</b><small>' + L("Imbas kod QR pada telefon kamera", "Scan the QR on the camera phone") + '</small></button></div>';
  if(ps.length){ h += '<h4>' + L("Kamera saya", "My cameras") + '</h4>'; ps.forEach(function(p){ h += '<div class="card hcPair"><div><b>' + E(p.name) + '</b><small>' + E(p.host) + '</small></div><button class="btn" data-watch="' + E(p.id) + '">▶ ' + L("Tonton", "Watch") + '</button><button class="irMini" data-forget="' + E(p.id) + '">✕</button></div>'; }); }
  return h + '<p class="small mut">' + L("Hanya di Wi-Fi rumah yang sama: tiada pelayan, tiada internet. Untuk menonton dari luar rumah, VPN anda sendiri (cth. Tailscale) pada kedua-dua telefon boleh membantu. Hormati privasi: rakam hanya rumah anda sendiri.",
    "Same home Wi-Fi only: no server, no internet. To watch from outside the house, your own VPN (e.g. Tailscale) on both phones can help. Respect privacy: film only your own home.") + '</p>'; }
function vCam(){ var c = cfg(), on = cst.st === "on";
  var h = '<button class="irBack" id="hcBk">‹ ' + L("Kembali", "Back") + '</button>';
  if(on){ var qr = ""; try { qr = H.qrSvg(N().camQr(c.name)); } catch(e){}
    h += '<div class="hcLive"><span class="hcDot"></span>' + L("MERAKAM", "LIVE") + '</div><div class="card hcQr"><p>' + L("Imbas dengan telefon pemantau (Kamera Rumah › Tonton kamera):", "Scan with the viewer phone (Home Camera › Watch a camera):") + '</p><div class="hcQrBox">' + qr + '</div>' +
      '<p class="small">' + (cst.viewers ? L(cst.viewers + " telefon sedang menonton", cst.viewers + " phone(s) watching") : L("Menunggu telefon pemantau…", "Waiting for a viewer phone…")) + (cst.mic === false ? ' · ' + L("tiada mikrofon", "no microphone") : '') + '</p></div>' +
      (alerts.length ? '<div class="card"><h4>' + L("Amaran", "Alerts") + '</h4>' + alerts.slice(0, 5).map(function(a){ return '<div class="small">' + hm(a.t) + ' · ' + (a.kind === "motion" ? L("Pergerakan", "Motion") : L("Bunyi kuat", "Loud sound")) + '</div>'; }).join("") + '</div>' : '') +
      '<div class="card"><h4>🎞 ' + L("Klip pada telefon ini", "Clips on this phone") + '</h4><div id="hcClips">' + player() + clipRows(n0().camClips ? JSON.parse(n0().camClips() || "[]") : [], true) + '</div></div>' +
      '<div class="kaRow"><button class="btn alt" id="hcDim">🌙 ' + L("Skrin gelap", "Dark screen") + '</button><button class="btn alt" id="hcKey">🔑 ' + L("Kunci baharu", "New key") + '</button></div>' +
      '<button class="btn hcStop" id="hcStop">■ ' + L("Berhenti merakam", "Stop the camera") + '</button>' +
      '<p class="small mut">' + L("Biarkan telefon dicas. Notifikasi \"● MERAKAM\" sentiasa kelihatan semasa kamera hidup. \"Kunci baharu\" memutuskan semua pemantau; mereka perlu imbas semula.", "Keep the phone charging. The \"● LIVE\" notification shows whenever the camera is on. \"New key\" disconnects every viewer; they need to scan again.") + '</p>';
    if(dim) h += '<div class="hcBlack" id="hcBlack"><span class="hcDot"></span> ' + L("MERAKAM · ketik untuk kembali", "LIVE · tap to come back") + '</div>';
    return h; }
  return h + '<h3>📹 ' + L("Telefon ini sebagai kamera", "This phone as the camera") + '</h3><div class="card"><label class="small">' + L("Nama kamera", "Camera name") + '<input id="hcName" maxlength="30" value="' + E(c.name) + '"></label>' +
    '<div class="seg kaSeg"><button class="' + (!c.front ? "on" : "") + '" data-front="0">' + L("Kamera belakang", "Back camera") + '</button><button class="' + (c.front ? "on" : "") + '" data-front="1">' + L("Kamera depan", "Front camera") + '</button></div>' +
    '<label class="small">' + L("Amaran pergerakan", "Motion alert") + ': <b id="hcMv">' + (c.motion ? c.motion : L("tutup", "off")) + '</b><input type="range" id="hcMot" min="0" max="100" step="5" value="' + c.motion + '"></label>' +
    '<label class="small">' + L("Amaran bunyi kuat", "Loud-sound alert") + ': <b id="hcSv">' + (c.sound ? c.sound : L("tutup", "off")) + '</b><input type="range" id="hcSnd" min="0" max="100" step="5" value="' + c.sound + '"></label>' +
    '<label class="hrow"><span>🎞 ' + L("Simpan klip 20 saat bila ada amaran (dipadam selepas 7 hari)", "Save a 20-second clip on each alert (deleted after 7 days)") + '</span><input type="checkbox" id="hcClipOn"' + (c.clips ? " checked" : "") + '></label>' +
    '<p class="small mut">' + L("Zon pergerakan dilukis dari telefon pemantau, pada gambar langsung.", "The motion zone is drawn from the viewer phone, on the live picture.") + '</p>' +
    '<button class="btn hcGo" id="hcStart">● ' + L("Mula kamera", "Start the camera") + '</button></div>'; }
function vView(){ var name = st.name || L("Kamera", "Camera");
  return '<button class="irBack" id="hcBk">‹ ' + L("Kembali", "Back") + '</button><div class="hcStage"><canvas id="hcCv"></canvas><div class="hcSt" id="hcSt"></div><div class="hcZh" id="hcZh"></div></div>' +
    '<div class="hcCtl"><button class="hcB" id="hcTalk"><span>🎙</span>' + L("Tahan untuk bercakap", "Hold to talk") + '</button><button class="hcB" id="hcLis"><span>' + (listen ? "🔈" : "🔇") + '</span>' + L("Dengar", "Listen") + '</button>' +
    '<button class="hcB" id="hcTorch"><span>🔦</span>' + L("Lampu", "Torch") + '</button><button class="hcB" id="hcFlip"><span>🔄</span>' + L("Tukar", "Flip") + '</button><button class="hcB" id="hcSnap"><span>📸</span>' + L("Foto", "Photo") + '</button>' +
    '<button class="hcB" id="hcNoise"><span>🌊</span>' + L("Bunyi tenang", "White noise") + '</button><button class="hcB" id="hcZone"><span>✏️</span>' + L("Zon", "Zone") + '</button><button class="hcB" id="hcNight"><span>🌙</span>' + L("Malam", "Night") + '</button><button class="hcB" id="hcClipB"><span>🎞</span>' + L("Klip", "Clips") + '</button></div>' +
    '<div class="card hcClipC" id="hcClipC"' + (clips ? '' : ' hidden') + '><h4>🎞 ' + L("Klip pada telefon kamera", "Clips on the camera phone") + '</h4><div id="hcClips"></div></div>' +
    '<div class="card"><label class="small">' + L("Amaran pergerakan", "Motion alert") + ' <input type="range" id="hcVMot" min="0" max="100" step="5"></label><label class="small">' + L("Amaran bunyi kuat (mungkin menangis)", "Loud-sound alert (maybe crying)") + ' <input type="range" id="hcVSnd" min="0" max="100" step="5"></label></div>' +
    '<div class="card"><h4>' + L("Amaran", "Alerts") + '</h4><div id="hcAl"></div></div><button class="btn hcStop" id="hcVStop">■ ' + L("Berhenti menonton", "Stop watching") + ' · ' + E(name) + '</button>'; }
function paintState(){ var s = root.querySelector("#hcSt"); if(!s) return;
  s.className = "hcSt " + (st.st || "connecting"); s.innerHTML = st.st === "on" ? '<span class="hcDot"></span> ' + E(st.name || "") : st.st === "lost" ? L("Terputus, cuba semula…", "Disconnected, retrying…") : L("Menyambung…", "Connecting…");
  var t = root.querySelector("#hcTorch"); if(t) t.classList.toggle("on", !!st.torch); var nz = root.querySelector("#hcNoise"); if(nz) nz.classList.toggle("on", !!st.noise); var ng = root.querySelector("#hcNight"); if(ng) ng.classList.toggle("on", !!st.night);
  var m = root.querySelector("#hcVMot"), so = root.querySelector("#hcVSnd"); if(m && st.motion != null && document.activeElement !== m) m.value = st.motion; if(so && st.sound != null && document.activeElement !== so) so.value = st.sound;
  var a = root.querySelector("#hcAl"); if(a) a.innerHTML = alerts.length ? alerts.map(function(x){ return '<div class="small hcAlr ' + x.kind + '">' + hm(x.t) + ' · ' + (x.kind === "motion" ? L("Pergerakan dalam zon", "Motion in the zone") : L("Bunyi kuat · mungkin menangis", "Loud sound · maybe crying")) + '</div>'; }).join("") : '<div class="small mut">' + L("Tiada amaran lagi.", "No alerts yet.") + '</div>';
  paintFrame(); }
var drag = null;
function paintFrame(){ var cv = root && root.querySelector("#hcCv"); if(!cv) return; var rot = st.rot || 0, side = rot % 180 !== 0, iw = img ? img.width : 640, ih = img ? img.height : 480, w = side ? ih : iw, h = side ? iw : ih;
  if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
  var g = cv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0b1018"; g.fillRect(0, 0, w, h);
  if(img){ g.save(); g.translate(w / 2, h / 2); if(st.front) g.scale(-1, 1); g.rotate(rot * Math.PI / 180); g.drawImage(img, -iw / 2, -ih / 2); g.restore(); }
  var z = drag ? [Math.min(drag.a[0], drag.b[0]), Math.min(drag.a[1], drag.b[1]), Math.abs(drag.a[0] - drag.b[0]), Math.abs(drag.a[1] - drag.b[1])] : (zoneMode || st.motion) && st.zone ? zoneShow(st.zone, rot, st.front) : null;
  if(z && !(z[2] >= .99 && z[3] >= .99 && !zoneMode)){ g.strokeStyle = "#ffd34d"; g.lineWidth = Math.max(2, w / 160); if(g.setLineDash) g.setLineDash([10, 8]); g.strokeRect(z[0] * w, z[1] * h, z[2] * w, z[3] * h); if(g.setLineDash) g.setLineDash([]); }
  var zh = root.querySelector("#hcZh"); if(zh) zh.textContent = zoneMode ? L("Lukis kotak pada gambar untuk zon pergerakan", "Draw a box on the picture for the motion zone") : ""; }
function cmd(o){ var n = N(); if(n && n.camCmd) n.camCmd(JSON.stringify(o)); }
function watch(id){ H.perm("notif", function(){ var n = N(); n.camView(id); st = {st: "connecting"}; img = null; alerts = []; view = "view"; draw(); }); }

function wire(){ var q = function(s){ return root.querySelector(s); }, n = N();
  if(q("#hcBk")) q("#hcBk").onclick = function(){ view = "home"; draw(); };
  if(view === "home"){
    if(q("#hcBeCam")) q("#hcBeCam").onclick = function(){ try { cst = JSON.parse(n.camState() || "{}"); } catch(e){ cst = {}; } view = "cam"; draw(); };
    if(q("#hcScan")) q("#hcScan").onclick = function(){ H.qrScan(function(t){ var id = n.camPair(String(t || "")); if(!id){ H.toast(L("Bukan kod Kamera Rumah", "Not a Home Camera code")); return; } watch(id); }); };
    root.querySelectorAll("[data-watch]").forEach(function(b){ b.onclick = function(){ watch(b.getAttribute("data-watch")); }; });
    root.querySelectorAll("[data-forget]").forEach(function(b){ b.onclick = function(){ if(!confirm(L("Lupakan kamera ini?", "Forget this camera?"))) return; n.camForget(b.getAttribute("data-forget")); draw(); }; });
  }
  if(view === "cam"){ var c = cfg();
    root.querySelectorAll("[data-front]").forEach(function(b){ b.onclick = function(){ c.front = b.getAttribute("data-front") === "1"; putCfg(c); draw(); }; });
    if(q("#hcMot")) q("#hcMot").oninput = function(){ c.motion = +this.value; q("#hcMv").textContent = c.motion || L("tutup", "off"); putCfg(c); };
    if(q("#hcSnd")) q("#hcSnd").oninput = function(){ c.sound = +this.value; q("#hcSv").textContent = c.sound || L("tutup", "off"); putCfg(c); };
    if(q("#hcClipOn")) q("#hcClipOn").onchange = function(){ c.clips = this.checked; putCfg(c); };
    if(q("#hcName")) q("#hcName").onchange = function(){ c.name = this.value.trim().slice(0, 30) || L("Kamera rumah", "Home camera"); putCfg(c); };
    if(q("#hcStart")) q("#hcStart").onclick = function(){ if(q("#hcName")){ c.name = q("#hcName").value.trim().slice(0, 30) || c.name; putCfg(c); }
      H.perm("camera", function(ok){ if(!ok){ H.toast(L("Perlukan kebenaran kamera", "Camera permission needed")); return; }
        H.perm("mic", function(){ H.perm("notif", function(){ n.camServe(JSON.stringify({name: c.name, front: !!c.front, motion: c.motion, sound: c.sound, clips: c.clips !== false, keepDays: 7})); cst = {st: "on"}; setTimeout(function(){ try { cst = JSON.parse(n.camState()); } catch(e){} draw(); }, 600); draw(); }); }); }); };
    if(q("#hcStop")) q("#hcStop").onclick = function(){ n.camStop(); cst = {st: "off"}; dim = false; draw(); };
    if(q("#hcKey")) q("#hcKey").onclick = function(){ if(!confirm(L("Buat kunci baharu? Semua pemantau perlu imbas semula.", "Make a new key? Every viewer will need to scan again."))) return; n.camNewKey(); draw(); };
    wireClips();
    if(q("#hcDim")) q("#hcDim").onclick = function(){ dim = true; draw(); };
    if(q("#hcBlack")) q("#hcBlack").onclick = function(){ dim = false; draw(); };
  }
  if(view === "view"){ var cv = q("#hcCv"), tk = q("#hcTalk");
    var stop = function(){ n.camTalk(false); tk.classList.remove("on"); };
    tk.onpointerdown = function(e){ e.preventDefault(); H.perm("mic", function(ok){ if(!ok) return; n.camTalk(true); tk.classList.add("on"); }); };
    tk.onpointerup = stop; tk.onpointerleave = stop; tk.onpointercancel = stop; tk.oncontextmenu = function(e){ e.preventDefault(); };
    q("#hcLis").onclick = function(){ listen = !listen; n.camListen(listen); draw(); };
    q("#hcTorch").onclick = function(){ cmd({torch: !st.torch}); };
    q("#hcFlip").onclick = function(){ cmd({flip: true}); };
    q("#hcSnap").onclick = function(){ cmd({snap: true}); H.toast(L("Mengambil foto…", "Taking a photo…")); };
    q("#hcNoise").onclick = function(){ cmd({noise: !st.noise}); };
    q("#hcNight").onclick = function(){ cmd({night: !st.night}); };
    q("#hcClipB").onclick = function(){ var c = q("#hcClipC"); if(!c.hidden && clips){ c.hidden = true; return; } c.hidden = false; clips = null; paintClips(); cmd({clips: "list"}); };
    paintClips();
    q("#hcZone").onclick = function(){ zoneMode = !zoneMode; q("#hcZone").classList.toggle("on", zoneMode); paintFrame(); };
    q("#hcVMot").onchange = function(){ cmd({motion: +this.value}); };
    q("#hcVSnd").onchange = function(){ cmd({sound: +this.value}); };
    q("#hcVStop").onclick = function(){ n.camViewStop(); view = "home"; draw(); };
    var pt = function(e){ var r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
    cv.onpointerdown = function(e){ if(!zoneMode) return; e.preventDefault(); drag = {a: pt(e), b: pt(e)}; try { cv.setPointerCapture(e.pointerId); } catch(x){} };
    cv.onpointermove = function(e){ if(!drag) return; drag.b = pt(e); paintFrame(); };
    cv.onpointerup = function(){ if(!drag) return; var d = drag; drag = null; zoneMode = false; q("#hcZone").classList.remove("on");
      var z = Math.abs(d.a[0] - d.b[0]) < .05 || Math.abs(d.a[1] - d.b[1]) < .05 ? [0, 0, 1, 1] : zoneOf(d.a, d.b, st.rot || 0, !!st.front);
      st.zone = z; cmd({zone: z, motion: st.motion || 50}); H.toast(L("Zon disimpan pada kamera", "Zone saved on the camera")); paintFrame(); };
  } }
window.HomeCam = {open: function(el, h){ H = h; root = el; hook(); var n = N(); view = "home";
    try { if(n && n.camState && JSON.parse(n.camState()).st === "on"){ cst = JSON.parse(n.camState()); view = "cam"; } else if(n && n.camViewing && n.camViewing()){ view = "view"; st = JSON.parse(n.camViewing()); } } catch(e){}
    draw(); },
  pure: {toFrame: toFrame, zoneOf: zoneOf, zoneShow: zoneShow}};
})();
