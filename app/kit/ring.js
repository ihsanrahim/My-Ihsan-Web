/* My Ihsan 0.8.85 · Super Alarm ring screen and wake-up tasks (plan docs/plans/utility-five.md §1).
   Used by kit/ring.html inside the native AlarmActivity (shows over the lock screen) and by the in-app "Try" preview.
   RingKit.mount(el, alarm, api, mode)  mode: "ring" | "check" | "sun"
   api = {L, dismiss(), snooze(), vib(ms), listen(lang, cb) → stop, speak(text, lang, cb), bright(0–1), quiet(sec), again(), preview}
   RingKit.pure = {mathQ, speechScore, Peaks} (tests). ES5. */
(function(){ "use strict";
var A = null, AL = null, root = null, live = [], tmr = [];
function L(a, b){ return A.L(a, b); }
function E(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function pad(n){ return (n < 10 ? "0" : "") + n; }
function clock(){ var d = new Date(), h = d.getHours(); return (h % 12 || 12) + ":" + pad(d.getMinutes()); }
function ampm(){ return new Date().getHours() < 12 ? "AM" : "PM"; }
function stop(){ live.forEach(function(f){ try{ f(); }catch(e){} }); live = []; tmr.forEach(clearInterval); tmr.forEach(clearTimeout); tmr = []; }
function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }

/* ---------- pure task logic ---------- */
// one sum for the level; r = random source (for tests)
function mathQ(level, r){ r = r || Math.random; var R = function(a, b){ return a + Math.floor(r() * (b - a + 1)); }, a, b, c;
  if(level === "hard"){ a = R(12, 49); b = R(3, 9); c = R(11, 99); return {q: a + " × " + b + " + " + c, a: a * b + c}; }
  if(level === "medium"){ a = R(6, 19); b = R(3, 9); c = R(2, 30); return {q: a + " × " + b + " − " + c, a: a * b - c}; }
  a = R(11, 59); b = R(11, 49); return {q: a + " + " + b, a: a + b}; }
// how much of the wanted sentence was said (0–1): words matched in order-free, accents and case ignored
function norm(t){ return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9؀-ۿ\s]/g, " ").replace(/\s+/g, " ").trim(); }
function speechScore(want, said){ var w = norm(want).split(" ").filter(Boolean), s = norm(said).split(" ").filter(Boolean), n = 0, used = {};
  if(!w.length) return 0;
  w.forEach(function(x){ for(var i = 0; i < s.length; i++){ if(used[i]) continue; var y = s[i]; if(y === x || (x.length > 4 && (y.indexOf(x.slice(0, 4)) === 0 || x.indexOf(y.slice(0, 4)) === 0))){ used[i] = 1; n++; return; } } });
  return n / w.length; }
// counts peaks in a stream of acceleration magnitudes (m/s²): above hi, then back below lo, at least gap ms apart
function Peaks(hi, lo, gap){ var up = false, last = 0, n = 0;
  return {feed: function(m, t){ if(!up && m > hi && t - last >= gap){ up = true; last = t; n++; } else if(up && m < lo) up = false; return n; }, n: function(){ return n; }}; }

/* ---------- screens ---------- */
var DOA = {ar: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", rm: "Alhamdulillahil-lazi ahyana ba'da ma amatana wa ilaihin-nusyur",
  ms: "Segala puji bagi Allah yang menghidupkan kami setelah mematikan kami, dan kepada-Nya kami kembali.", en: "Praise be to Allah who gave us life after He made us die, and to Him is the return."};
var TASKS = {maths: ["🧮", "Kira", "Maths"], shake: ["📳", "Goncang", "Shake"], walk: ["🚶", "Berjalan", "Walk"], scan: ["🔳", "Imbas kod", "Scan code"], say: ["🗣", "Sebut", "Say"], memory: ["🧠", "Ingatan", "Memory"], type: ["⌨️", "Taip", "Type"], none: ["✋", "Tiada", "None"]};
function task(){ return AL.task || {type: "none"}; }
function ringHtml(){ var t = task(), sn = AL.snooze || {}, left = sn.min > 0 ? Math.max(0, (sn.max == null ? 3 : sn.max) - (AL.snoozed || 0)) : 0;
  return '<div class="rgTop"><div class="rgClock"><b id="rgT">' + clock() + '</b><small>' + ampm() + '</small></div><div class="rgLb">' + E(AL.label || L("Loceng", "Alarm")) + '</div>' + (AL.info ? '<div class="rgInfo">' + E(AL.info) + '</div>' : '') + '</div>' +
    '<div class="rgSun"><i></i><i></i><i></i></div>' +
    '<div class="rgBot"><button class="rgGo" id="rgGo">' + (t.type === "none" ? "✋ " + E(L("Matikan", "Turn off")) : TASKS[t.type][0] + " " + E(L("Mula tugasan", "Start the task"))) + '</button>' +
    (left ? '<button class="rgSn" id="rgSn">💤 ' + E(L("Tunda", "Snooze")) + ' ' + sn.min + ' min <small>(' + left + ' ' + E(L("lagi", "left")) + ')</small></button>' : '') + '</div>'; }
function done(){ stop(); A.dismiss(); if(AL.brief) brief(); else bye(); }
function bye(){ root.innerHTML = '<div class="rgBye">🌅<b>' + E(L("Selamat pagi", "Good morning")) + '</b></div>'; }
function brief(){ var b = AL.briefText || "";
  root.innerHTML = '<div class="rgBrief"><h2>🌅 ' + E(L("Selamat pagi", "Good morning")) + '</h2><div class="rgDoa"><div class="ar" dir="rtl" lang="ar">' + DOA.ar + '</div><i>' + E(DOA.rm) + '</i><p>' + E(L(DOA.ms, DOA.en)) + '</p></div>' +
    (b ? '<div class="rgBt">' + E(b).replace(/\n/g, "<br>") + '</div>' : '') + '<button class="rgGo" id="rgOk">' + E(L("Tutup", "Close")) + '</button></div>';
  root.querySelector("#rgOk").onclick = function(){ if(A.close) A.close(); };
  if(b && A.speak) A.speak(b, AL.lang || "ms"); }
function ring(){ root.className = "rgRoot rg-ring" + (AL.sun ? " sun" : ""); root.innerHTML = ringHtml();
  tmr.push(setInterval(function(){ var x = root.querySelector("#rgT"); if(x) x.textContent = clock(); }, 5000));
  root.querySelector("#rgGo").onclick = function(){ if(task().type === "none") done(); else start(); };
  var s = root.querySelector("#rgSn"); if(s) s.onclick = function(){ stop(); A.snooze(); root.innerHTML = '<div class="rgBye">💤<b>' + E(L("Ditunda " + AL.snooze.min + " minit", "Snoozed " + AL.snooze.min + " min")) + '</b></div>'; }; }
// while a task is open the sound drops for 30 s; any touch keeps it down
function start(){ var t = task(), n = Math.max(1, +t.n || (t.type === "shake" ? 30 : t.type === "walk" ? 30 : t.type === "maths" ? 3 : 1));
  if(A.quiet) A.quiet(30); root.className = "rgRoot rg-task";
  var poke = function(){ if(A.quiet) A.quiet(30); }; root.addEventListener("pointerdown", poke); live.push(function(){ root.removeEventListener("pointerdown", poke); });
  var head = '<div class="rgTh"><button class="rgBk" id="rgBk">‹</button><b>' + TASKS[t.type][0] + ' ' + E(L(TASKS[t.type][1], TASKS[t.type][2])) + '</b></div>';
  var back = function(){ var b = root.querySelector("#rgBk"); if(b) b.onclick = function(){ stop(); ring(); }; };
  var bar = function(k){ return '<div class="rgPb"><i style="width:' + Math.round(k * 100) + '%"></i></div>'; };
  if(t.type === "maths"){ var left = n, q = mathQ(t.level || "easy"), val = "";
    var draw = function(err){ root.innerHTML = head + '<div class="rgMq">' + E(q.q) + ' = <b>' + E(val || "?") + '</b></div>' + bar((n - left) / n) + (err ? '<div class="rgErr">' + E(L("Cuba lagi", "Try again")) + '</div>' : '') +
        '<div class="rgPad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, "−", 0, "⌫"].map(function(k){ return '<button data-k="' + k + '">' + k + '</button>'; }).join("") + '</div><button class="rgGo" id="rgOkM">✓ ' + E(L("Semak", "Check")) + '</button>';
      back(); root.querySelectorAll("[data-k]").forEach(function(b){ b.onclick = function(){ var k = b.getAttribute("data-k"); if(k === "⌫") val = val.slice(0, -1); else if(k === "−") val = val[0] === "-" ? val.slice(1) : "-" + val; else if(val.replace("-", "").length < 5) val += k; draw(); }; });
      root.querySelector("#rgOkM").onclick = function(){ if(+val === q.a && val !== ""){ left--; if(A.vib) A.vib(30); if(!left){ done(); return; } q = mathQ(t.level || "easy"); val = ""; draw(); } else { val = ""; if(A.vib) A.vib(200); draw(true); } }; };
    draw(); return; }
  if(t.type === "shake" || t.type === "walk"){ var pk = t.type === "shake" ? Peaks(22, 14, 180) : Peaks(11.8, 10.2, 320), shown = -1;
    root.innerHTML = head + '<div class="rgBig" id="rgN">0</div><div class="rgSub">' + E(t.type === "shake" ? L("Goncang telefon " + n + " kali", "Shake the phone " + n + " times") : L("Jalan " + n + " langkah sambil memegang telefon", "Walk " + n + " steps holding the phone")) + '</div>' + bar(0) + (A.preview ? '<button class="rgSn" id="rgSim">+5 ' + E(L("(cuba)", "(try)")) + '</button>' : ''); back();
    var upd = function(c){ if(c === shown) return; shown = c; root.querySelector("#rgN").textContent = Math.min(c, n); root.querySelector(".rgPb i").style.width = Math.min(100, Math.round(c / n * 100)) + "%"; if(c >= n) done(); };
    var mv = function(e){ var g = e.accelerationIncludingGravity; if(!g || g.x == null) return; upd(pk.feed(Math.sqrt(g.x * g.x + g.y * g.y + g.z * g.z), Date.now())); };
    addEventListener("devicemotion", mv); live.push(function(){ removeEventListener("devicemotion", mv); });
    var sim = root.querySelector("#rgSim"); if(sim){ var extra = 0; sim.onclick = function(){ extra += 5; upd(pk.n() + extra); }; } return; }
  if(t.type === "memory"){ var cells = 12, k = Math.min(6, 3 + (t.level === "hard" ? 3 : t.level === "medium" ? 1 : 0)), pat = [], got = [];
    while(pat.length < k){ var x = rnd(0, cells - 1); if(pat.indexOf(x) < 0) pat.push(x); }
    var grid = function(show){ return '<div class="rgMem">' + Array.apply(null, Array(cells)).map(function(_, i){ return '<button data-m="' + i + '" class="' + (show && pat.indexOf(i) >= 0 ? "lit" : got.indexOf(i) >= 0 ? "ok" : "") + '"></button>'; }).join("") + '</div>'; };
    root.innerHTML = head + '<div class="rgSub">' + E(L("Ingat petak yang menyala", "Remember the lit tiles")) + '</div>' + grid(true); back();
    tmr.push(setTimeout(function(){ root.querySelector(".rgSub").textContent = L("Ketik petak tadi", "Tap those tiles"); root.querySelector(".rgMem").outerHTML = grid(false);
      root.querySelectorAll("[data-m]").forEach(function(b){ b.onclick = function(){ var i = +b.getAttribute("data-m"); if(got.indexOf(i) >= 0) return;
        if(pat.indexOf(i) >= 0){ got.push(i); b.className = "ok"; if(got.length === pat.length) done(); } else { if(A.vib) A.vib(200); b.className = "bad"; got = []; tmr.push(setTimeout(function(){ stop(); start(); }, 700)); } }; }); }, 2400)); return; }
  if(t.type === "type"){ var want = t.text || L("Saya bangun untuk solat Subuh", "I am up for the Subuh prayer");
    root.innerHTML = head + '<div class="rgSub">' + E(L("Taip ayat ini:", "Type this sentence:")) + '</div><div class="rgWant">' + E(want) + '</div><input id="rgIn" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="rgErr" id="rgE"></div>'; back();
    var inp = root.querySelector("#rgIn"); inp.focus(); inp.oninput = function(){ if(norm(inp.value) === norm(want)) done(); }; return; }
  if(t.type === "say"){ var ph = t.text || "Alhamdulillahil lazi ahyana ba'da ma amatana";
    root.innerHTML = head + '<div class="rgSub">' + E(L("Sebut dengan kuat:", "Say aloud:")) + '</div><div class="rgWant">' + E(ph) + '</div><div class="rgHeard" id="rgH"></div><button class="rgGo" id="rgMic">🎙 ' + E(L("Cakap", "Speak")) + '</button>' + (A.preview ? '<button class="rgSn" id="rgSim">' + E(L("(cuba) anggap betul", "(try) count as said")) + '</button>' : ''); back();
    var mic = root.querySelector("#rgMic"), hh = root.querySelector("#rgH");
    mic.onclick = function(){ if(!A.listen){ hh.textContent = L("Pengecaman suara tiada", "Speech recognition is not available"); return; } mic.classList.add("rec"); if(A.quiet) A.quiet(15);
      var st = A.listen(AL.lang === "en" ? "en-US" : "ms-MY", function(r){ if(r.err != null){ mic.classList.remove("rec"); hh.textContent = L("Tidak dengar. Cuba lagi.", "Didn't catch that. Try again."); return; }
        var said = String(r.t || "").split(" | "), best = 0; said.forEach(function(s){ best = Math.max(best, speechScore(ph, s)); }); hh.textContent = said[0] + " · " + Math.round(best * 100) + "%";
        if(r.final){ mic.classList.remove("rec"); if(best >= 0.7) done(); } });
      if(st) live.push(st); };
    var sim2 = root.querySelector("#rgSim"); if(sim2) sim2.onclick = done; return; }
  if(t.type === "scan"){ root.innerHTML = head + '<div class="rgSub">' + E(L("Imbas kod yang anda lekatkan", "Scan the code you stuck up")) + (t.where ? ' · ' + E(t.where) : '') + '</div><video id="rgV" autoplay muted playsinline></video><div class="rgErr" id="rgE"></div>' + (A.preview ? '<button class="rgSn" id="rgSim">' + E(L("(cuba) anggap diimbas", "(try) count as scanned")) + '</button>' : ''); back();
    var v = root.querySelector("#rgV"), stream = null, det = ("BarcodeDetector" in window) ? new window.BarcodeDetector({formats: ["qr_code", "ean_13", "code_128", "ean_8", "upc_a"]}) : null, cv = document.createElement("canvas"), cx = cv.getContext("2d"), alive = true;
    live.push(function(){ alive = false; if(stream) stream.getTracks().forEach(function(x){ x.stop(); }); });
    var hit = function(x){ if(String(x) === String(t.code)) done(); else { root.querySelector("#rgE").textContent = L("Bukan kod ini", "Not this code"); if(A.vib) A.vib(150); } };
    var tk = function(){ if(!alive) return; if(v.videoWidth){ if(det){ det.detect(v).then(function(r){ if(r && r[0]) hit(r[0].rawValue); tmr.push(setTimeout(tk, 300)); }, function(){ tmr.push(setTimeout(tk, 400)); }); return; }
        if(window.ZXing){ cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0); try{ var Z = window.ZXing, rr = new Z.MultiFormatReader().decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(cv)))); hit(rr.getText()); }catch(e){} } }
      tmr.push(setTimeout(tk, 350)); };
    if(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) navigator.mediaDevices.getUserMedia({video: {facingMode: "environment"}}).then(function(s){ stream = s; v.srcObject = s; tk(); }, function(){ root.querySelector("#rgE").textContent = L("Kamera tidak tersedia. Pilih tugasan lain dalam tetapan loceng.", "Camera not available. Pick another task in the alarm settings."); });
    var sim3 = root.querySelector("#rgSim"); if(sim3) sim3.onclick = done; return; }
  done(); }
// "Still awake?" 3 min after turning off: 60 s to answer, else it rings again
function check(){ root.className = "rgRoot rg-check"; var s = 60;
  root.innerHTML = '<div class="rgTop"><div class="rgLb">' + E(L("Masih jaga?", "Still awake?")) + '</div><div class="rgBig" id="rgC">60</div></div><div class="rgBot"><button class="rgGo" id="rgAw">☀️ ' + E(L("Ya, saya sudah bangun", "Yes, I'm up")) + '</button></div>';
  root.querySelector("#rgAw").onclick = function(){ stop(); A.dismiss(); bye(); };
  tmr.push(setInterval(function(){ s--; var c = root.querySelector("#rgC"); if(c) c.textContent = s; if(s <= 0){ stop(); if(A.again) A.again(); } }, 1000)); }
// 10 minutes before: the screen slowly goes from dark orange to white
function sun(){ root.className = "rgRoot rg-sun"; var t0 = Date.now(), dur = (AL.sunMs || 600000);
  root.innerHTML = '<div class="rgTop"><div class="rgClock"><b id="rgT">' + clock() + '</b><small>' + ampm() + '</small></div><div class="rgLb">' + E(AL.label || "") + '</div></div>';
  tmr.push(setInterval(function(){ var k = Math.min(1, (Date.now() - t0) / dur); root.style.setProperty("--sun", k.toFixed(3)); if(A.bright) A.bright(0.02 + k * 0.98); var x = root.querySelector("#rgT"); if(x) x.textContent = clock(); }, 2000)); }
function mount(el, alarm, api, mode){ stop(); root = el; AL = alarm || {}; A = api;
  if(mode === "check") check(); else if(mode === "sun") sun(); else ring(); }
window.RingKit = {mount: mount, stop: stop, TASKS: TASKS, DOA: DOA, pure: {mathQ: mathQ, speechScore: speechScore, Peaks: Peaks, norm: norm}};
})();
