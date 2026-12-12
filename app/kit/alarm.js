/* My Ihsan 0.8.85 · Jam Loceng Super / Super Alarm (plan docs/plans/utility-five.md §1), a tile in Suite › Kit › Utility.
   Clock alarms (time, repeat days, skip public holidays), prayer alarms that move with the prayer times every day (e.g. 20 min before
   Subuh, Tahajjud = last third of the night, Imsak, before Iftar) and naps (10/20/30/90 min). Gentle start (volume ramp), sunrise screen,
   torch flash, wake-up tasks (maths, shake, walk, scan, say, memory, type), snooze with a limit, "still awake?" check, louder backup after
   10 min, morning briefing with the doa on waking. Rings through Android's alarm clock (setAlarmClock, USAGE_ALARM): over silent and DND.
   Data: ihsan_alarms. JS works out the next 21 days of rings and hands them to Native.alarmSet; the native side rings them.
   SuperAlarm.open(el, H) · SuperAlarm.add(t, label) → id (Tanya Ihsan) · SuperAlarm.del(id) · SuperAlarm.pure (tests). ES5. */
(function(){ "use strict";
var H = null, root = null, KEY = "ihsan_alarms", ed = null, page = "list", tick = 0;
function L(a, b){ return H.L(a, b); }
function E(s){ return H.esc(s == null ? "" : String(s)); }
function N(){ return H.N(); }
function pad(n){ return (n < 10 ? "0" : "") + n; }
function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function hm12(ms){ var d = new Date(ms), h = d.getHours(); return (h % 12 || 12) + ":" + pad(d.getMinutes()) + " " + (h < 12 ? L("PG", "AM") : L("PTG", "PM")); }
function all(){ var a = H.load(KEY, []) || []; return Array.isArray(a) ? a : []; }
function put(a){ H.save(KEY, a); push(); }
function uid(){ return "a" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }
var PR = [["imsak", "Imsak", "Imsak"], ["subuh", "Subuh", "Subuh (Fajr)"], ["syuruk", "Syuruk", "Sunrise"], ["zohor", "Zohor", "Zohor (Dhuhr)"], ["asar", "Asar", "Asar"], ["maghrib", "Maghrib / berbuka", "Maghrib / Iftar"], ["isyak", "Isyak", "Isyak"], ["tahajjud", "Tahajjud (⅓ malam akhir)", "Tahajjud (last third)"]];
var DAYS = [["Ah", "Su"], ["Is", "Mo"], ["Se", "Tu"], ["Ra", "We"], ["Kh", "Th"], ["Ju", "Fr"], ["Sa", "Sa"]];
var SOUNDS = [["sys", "🔔", "Bunyi loceng telefon", "Phone alarm sound"], ["chime", "🎐", "Loceng lembut", "Soft chime"], ["beep", "⏰", "Bip klasik", "Classic beep"], ["rise", "🌅", "Naik perlahan", "Gentle rise"], ["own", "🎵", "Pilih bunyi sendiri…", "Pick my own sound…"]];
function newAlarm(kind){ return {id: uid(), on: true, kind: kind || "clock", hm: "05:00", prayer: {k: "subuh", off: -20}, days: kind === "prayer" ? [0, 1, 2, 3, 4, 5, 6] : [], skipHol: false, sound: "chime", ramp: 60, vib: true, flash: false, sun: false,
  task: {type: "maths", level: "easy", n: 3}, snooze: {min: 5, max: 2}, check: true, brief: true, label: ""}; }

/* ---------- times (pure with an injected prayer clock) ---------- */
// every ring of one alarm from now for `days` days. P(dateObj, k) → ms of that prayer time; hol(ymd) → true on a public holiday
function occ(a, now, days, P, hol){ var out = [], base = new Date(now); base.setHours(0, 0, 0, 0);
  if(!a || !a.on) return out;
  if(a.kind === "nap"){ if(a.t > now) out.push(a.t); return out; }
  for(var i = 0; i <= days; i++){ var d = new Date(base.getTime()); d.setDate(d.getDate() + i);
    if(a.days && a.days.length && a.days.indexOf(d.getDay()) < 0) continue;
    if(a.skipHol && hol && hol(ymd(d))) continue;
    var t; if(a.kind === "prayer"){ var p = P ? P(d, a.prayer.k) : null; if(!p) continue; t = p + (+a.prayer.off || 0) * 60000; }
    else { var q = String(a.hm || "05:00").split(":"); var x = new Date(d.getTime()); x.setHours(+q[0] || 0, +q[1] || 0, 0, 0); t = x.getTime(); }
    if(t > now){ out.push(t); if(!a.days || !a.days.length) break; } }   // no repeat days = once
  return out; }
function prayerOf(d, k){ return H.prayerMs ? H.prayerMs(d, k) : null; }
function holOf(ds){ return H.holiday ? H.holiday(ds) : false; }
function nextOf(a, now){ return occ(a, now || Date.now(), 21, prayerOf, holOf)[0] || 0; }
function describe(a){ if(a.kind === "nap") return L("Tidur sekejap", "Nap");
  if(a.kind === "prayer"){ var p = PR.filter(function(x){ return x[0] === a.prayer.k; })[0] || PR[1], o = +a.prayer.off || 0;
    return (o ? Math.abs(o) + " min " + (o < 0 ? L("sebelum ", "before ") : L("selepas ", "after ")) : L("Waktu ", "At ")) + L(p[1], p[2]); }
  return ""; }
function daysTxt(a){ if(a.kind === "nap") return ""; if(!a.days || !a.days.length) return L("Sekali", "Once"); if(a.days.length === 7) return L("Setiap hari", "Every day");
  if(a.days.join() === "1,2,3,4,5") return L("Isnin–Jumaat", "Mon–Fri"); return a.days.map(function(d){ return L(DAYS[d][0], DAYS[d][1]); }).join(" "); }
function when(ms){ var d = new Date(ms), t = new Date(); t.setHours(0, 0, 0, 0); var dd = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - t) / 864e5);
  return (dd === 0 ? L("Hari ini", "Today") : dd === 1 ? L("Esok", "Tomorrow") : d.toLocaleDateString(L("ms-MY", "en-GB"), {weekday: "short", day: "numeric", month: "short"})) + " " + hm12(ms); }
function left(ms){ var m = Math.max(0, Math.round((ms - Date.now()) / 60000)), h = Math.floor(m / 60); m %= 60; return L("dalam ", "in ") + (h ? h + L(" j ", " h ") : "") + m + " min"; }

/* ---------- hand the rings to the phone ---------- */
function push(){ var n = N(); if(!n || !n.alarmSet) return; var now = Date.now(), list = [], lang = H.S().lang === "en" ? "en" : "ms";
  all().forEach(function(a){ if(!a.on) return; occ(a, now, 21, prayerOf, holOf).forEach(function(t){
    var info = a.kind === "prayer" ? describe(a) + (H.prayerMs ? " · " + hm12(prayerOf(new Date(t - (+a.prayer.off || 0) * 60000), a.prayer.k) || t) : "") : "";
    list.push({id: a.id, k: a.id + "@" + t, t: t, label: a.label || describe(a) || L("Loceng", "Alarm"), info: info, sound: a.sound, uri: a.uri || "", ramp: +a.ramp || 0, vib: a.vib !== false, flash: !!a.flash, sun: !!a.sun,
      task: a.task || {type: "none"}, snooze: a.snooze || {min: 0}, check: !!a.check, brief: !!a.brief, briefText: a.brief && H.brief ? H.brief(new Date(t), lang) : "", lang: lang, once: !a.days || !a.days.length || a.kind === "nap"}); }); });
  list.sort(function(x, y){ return x.t - y.t; }); try{ n.alarmSet(JSON.stringify(list.slice(0, 240))); }catch(e){} }
// one-time alarms that already rang switch themselves off
function tidy(){ var a = all(), ch = false, now = Date.now(); a.forEach(function(x){ if(x.on && (x.kind === "nap" || !x.days || !x.days.length) && x.t && x.t < now - 60000){ x.on = false; ch = true; } });
  a = a.filter(function(x){ return !(x.kind === "nap" && !x.on && x.t < now - 864e5); }); if(ch) H.save(KEY, a); return a; }
function stamp(a){ if(a.kind !== "nap") a.t = nextOf(a); return a; }

/* ---------- screens ---------- */
function draw(){ if(!root || !document.body.contains(root)){ clearInterval(tick); return; } if(page === "edit" && ed) drawEdit(); else drawList(); }
function warnHtml(){ var n = N(), w = [];
  if(!n || !n.alarmSet) return '<div class="card kaWarn">📱 ' + E(L("Loceng berbunyi dalam aplikasi Android. Di sini anda boleh menyusun dan mencuba tugasan.", "Alarms ring in the Android app. Here you can set them up and try the tasks.")) + '</div>';
  if(n.hasPerm && !n.hasPerm("exact")) w.push(["exact", L("Benarkan penggera tepat supaya loceng berbunyi tepat pada masanya", "Allow exact alarms so alarms ring on time")]);
  if(n.hasPerm && !n.hasPerm("fsi")) w.push(["fsi", L("Benarkan skrin penuh supaya loceng muncul walaupun telefon berkunci", "Allow full screen so the alarm shows on the lock screen")]);
  if(n.hasPerm && !n.hasPerm("notif")) w.push(["notif", L("Benarkan pemberitahuan", "Allow notifications")]);
  var oem = !(H.load("ihsan_alarm_oem", 0)) && n.alarmOem;
  return (w.length ? '<div class="card kaWarn"><b>⚠️ ' + E(L("Pastikan loceng berbunyi", "Make sure alarms ring")) + '</b>' + w.map(function(x){ return '<button class="kaFix" data-kp="' + x[0] + '">' + E(x[1]) + ' ›</button>'; }).join("") + '</div>' : '') +
    (oem ? '<div class="card kaWarn soft"><b>🔋 ' + E(L("Telefon Xiaomi, Oppo, Vivo, Huawei, Samsung…", "Xiaomi, Oppo, Vivo, Huawei, Samsung phones…")) + '</b><div class="mut small">' + E(L("Sesetengah telefon menutup aplikasi untuk jimat bateri. Benarkan \"Auto-mula\" dan \"Tiada had bateri\" untuk My Ihsan.", "Some phones close apps to save battery. Allow \"Auto-start\" and \"No battery restrictions\" for My Ihsan.")) + '</div><div class="kaRow"><button class="btn small" data-ko="go">' + E(L("Buka tetapan", "Open settings")) + '</button><button class="btn alt small" data-ko="ok">' + E(L("Sudah", "Done")) + '</button></div></div>' : ''); }
function drawList(){ var a = tidy(), now = Date.now(), nx = null;
  a.forEach(function(x){ var t = nextOf(x, now); if(t && (!nx || t < nx.t)) nx = {t: t, a: x}; });
  root.innerHTML = '<div class="kaHero card">' + (nx ? '<small>' + E(L("Loceng seterusnya", "Next alarm")) + '</small><b>' + E(when(nx.t)) + '</b><span>' + E(nx.a.label || describe(nx.a) || "") + ' · ' + E(left(nx.t)) + '</span>' : '<small>' + E(L("Tiada loceng dihidupkan", "No alarm is on")) + '</small><b>⏰</b>') + '</div>' +
    warnHtml() +
    '<div class="kaNap"><span>😴 ' + E(L("Tidur sekejap", "Nap")) + '</span>' + [10, 20, 30, 90].map(function(m){ return '<button class="chip" data-nap="' + m + '">' + m + ' min</button>'; }).join("") + '</div>' +
    '<div class="kaList">' + (a.length ? a.slice().sort(function(x, y){ return (nextOf(x) || 9e15) - (nextOf(y) || 9e15); }).map(function(x){ var t = x.on ? nextOf(x, now) : 0, tk = (x.task || {}).type || "none";
      return '<div class="kaCard card' + (x.on ? '' : ' off') + '" data-ke="' + x.id + '"><div class="kaT"><b>' + (x.kind === "prayer" ? (t ? hm12(t) : "–") : x.kind === "nap" ? hm12(x.t) : E(hm12(new Date(2000, 0, 1, +x.hm.split(":")[0], +x.hm.split(":")[1]).getTime()))) + '</b>' +
        '<span>' + (x.kind === "prayer" ? '🕌 ' + E(describe(x)) : E(x.label || daysTxt(x))) + '</span><small>' + E(x.kind === "prayer" ? (x.label ? x.label + " · " : "") + daysTxt(x) : x.label ? daysTxt(x) : "") + (t ? " · " + E(left(t)) : "") + '</small></div>' +
        '<span class="kaTk" title="' + E(L(RingKit.TASKS[tk][1], RingKit.TASKS[tk][2])) + '">' + RingKit.TASKS[tk][0] + '</span><label class="sw" data-noop="1"><input type="checkbox" data-kon="' + x.id + '"' + (x.on ? " checked" : "") + '><i></i></label></div>'; }).join("") :
      '<div class="card mut">' + E(L("Belum ada loceng. Tambah loceng jam atau loceng waktu solat.", "No alarms yet. Add a clock alarm or a prayer-time alarm.")) + '</div>') + '</div>' +
    '<div class="kaAdd"><button class="btn gold" data-kadd="clock">＋ ' + E(L("Loceng jam", "Clock alarm")) + '</button><button class="btn gold" data-kadd="prayer">🕌 ' + E(L("Loceng waktu solat", "Prayer alarm")) + '</button></div>' +
    sleepHtml() +
    '<div class="mut tiny utFoot">' + E(L("Loceng berbunyi walaupun telefon dalam mod senyap atau Jangan Ganggu, seperti aplikasi jam. Tiada bunyi azan dipakai sebagai loceng.", "Alarms ring even on silent or Do Not Disturb, like the clock app. Azan audio is never used as an alarm sound.")) + '</div>';
  bindList(); }
// 90-minute sleep cycles, 15 minutes to fall asleep
function cycles(from){ var out = []; for(var c = 4; c <= 6; c++) out.push(from + 15 * 60000 + c * 90 * 60000); return out; }
function sleepHtml(){ var s = H.load("ihsan_alarm_sleep", {}) || {}, now = Date.now();
  return '<div class="card kaSleep"><h3>🛏 ' + E(L("Kalkulator tidur", "Sleep calculator")) + '</h3><div class="mut small">' + E(L("Tidur sekarang, bangun pada hujung kitaran 90 minit:", "Sleep now and wake at the end of a 90-minute cycle:")) + '</div><div class="kaCyc">' +
    cycles(now).map(function(t, i){ return '<button class="chip" data-kcy="' + t + '">' + hm12(t) + ' <small>' + (i + 4) + 'x</small></button>'; }).join("") + '</div>' +
    '<label class="hrow"><span>' + E(L("Peringatan waktu tidur", "Bedtime reminder")) + ' <small class="mut">(' + E(L("matlamat", "goal")) + ' ' + (s.goal || 7) + ' ' + E(L("jam sebelum loceng pertama", "h before the first alarm")) + ')</small></span><input type="checkbox" id="kaBed"' + (s.on ? " checked" : "") + '></label>' +
    '<div class="kaRow">' + [6, 7, 8].map(function(g){ return '<button class="chip' + ((s.goal || 7) === g ? " on" : "") + '" data-kgoal="' + g + '">' + g + ' ' + E(L("jam", "h")) + '</button>'; }).join("") + '</div></div>'; }
function bedtime(){ var s = H.load("ihsan_alarm_sleep", {}) || {}, nx = 0, now = Date.now(); if(!H.xrem) return;
  all().forEach(function(a){ var t = nextOf(a, now); if(t && (!nx || t < nx)) nx = t; });
  var bt = nx - (s.goal || 7) * 3600000 - 15 * 60000;
  H.xrem("kabed", s.on && nx && bt > now ? bt : 0, "🛏 " + L("Masa tidur", "Bedtime"), L("Loceng anda ", "Your alarm is ") + hm12(nx) + L(". Tidur sekarang untuk " + (s.goal || 7) + " jam.", ". Sleep now for " + (s.goal || 7) + " hours."), "alat/kit/alarm"); }
function bindList(){ root.querySelectorAll("[data-kon]").forEach(function(c){ c.onclick = function(e){ e.stopPropagation(); }; c.onchange = function(){ var a = all(), x = a.filter(function(y){ return y.id === c.getAttribute("data-kon"); })[0]; if(!x) return; x.on = c.checked; stamp(x); put(a); bedtime(); if(x.on){ var t = nextOf(x); if(t) H.toast(L("Loceng ", "Alarm ") + left(t)); } draw(); }; });
  root.querySelectorAll("[data-ke]").forEach(function(c){ c.onclick = function(e){ if(e.target.closest("[data-noop]")) return; var x = all().filter(function(y){ return y.id === c.getAttribute("data-ke"); })[0]; if(x){ ed = JSON.parse(JSON.stringify(x)); page = "edit"; draw(); } }; });
  root.querySelectorAll("[data-kadd]").forEach(function(b){ b.onclick = function(){ ed = newAlarm(b.getAttribute("data-kadd")); ed.isNew = true; page = "edit"; draw(); }; });
  root.querySelectorAll("[data-nap]").forEach(function(b){ b.onclick = function(){ var m = +b.getAttribute("data-nap"), a = all(), x = newAlarm("nap"); x.t = Date.now() + m * 60000; x.label = L("Tidur sekejap " + m + " min", "Nap " + m + " min"); x.task = {type: "none"}; x.check = false; x.brief = false; x.ramp = 30; a.push(x); put(a); H.toast(L("Loceng pada ", "Alarm at ") + hm12(x.t)); draw(); }; });
  root.querySelectorAll("[data-kcy]").forEach(function(b){ b.onclick = function(){ var t = +b.getAttribute("data-kcy"), d = new Date(t); ed = newAlarm("clock"); ed.isNew = true; ed.hm = pad(d.getHours()) + ":" + pad(d.getMinutes()); ed.label = L("Bangun (kitaran tidur)", "Wake (sleep cycle)"); page = "edit"; draw(); }; });
  root.querySelectorAll("[data-kp]").forEach(function(b){ b.onclick = function(){ H.perm(b.getAttribute("data-kp"), function(){ draw(); }); setTimeout(draw, 1500); }; });
  root.querySelectorAll("[data-ko]").forEach(function(b){ b.onclick = function(){ if(b.getAttribute("data-ko") === "go"){ try{ N().alarmOem(); }catch(e){} } H.save("ihsan_alarm_oem", 1); draw(); }; });
  var bd = root.querySelector("#kaBed"); if(bd) bd.onchange = function(){ var s = H.load("ihsan_alarm_sleep", {}) || {}; s.on = bd.checked; H.save("ihsan_alarm_sleep", s); bedtime(); };
  root.querySelectorAll("[data-kgoal]").forEach(function(b){ b.onclick = function(){ var s = H.load("ihsan_alarm_sleep", {}) || {}; s.goal = +b.getAttribute("data-kgoal"); H.save("ihsan_alarm_sleep", s); bedtime(); draw(); }; }); }

function seg(name, cur, opts){ return '<div class="chips kaSeg">' + opts.map(function(o){ return '<button class="chip' + (String(o[0]) === String(cur) ? " on" : "") + '" data-' + name + '="' + o[0] + '">' + E(o[1]) + '</button>'; }).join("") + '</div>'; }
function drawEdit(){ var a = ed, t = a.task || {type: "none"}, tk = t.type, nx = nextOf(a);
  var tm = a.kind === "prayer" ? '<div class="card"><label class="mut small">' + E(L("Waktu solat", "Prayer time")) + '</label><select id="kaPk" class="rin">' + PR.map(function(p){ return '<option value="' + p[0] + '"' + (p[0] === a.prayer.k ? " selected" : "") + '>' + E(L(p[1], p[2])) + '</option>'; }).join("") + '</select>' +
      '<label class="mut small">' + E(L("Beza (minit)", "Offset (minutes)")) + ' · <b id="kaOffT">' + E(describe(a)) + '</b></label><input type="range" id="kaOff" min="-90" max="60" step="5" value="' + (+a.prayer.off || 0) + '">' +
      seg("koff", a.prayer.off, [[-30, "−30"], [-20, "−20"], [-10, "−10"], [0, "0"], [10, "+10"]]) + '</div>'
    : a.kind === "nap" ? '' : '<div class="card kaTime"><input type="time" id="kaHm" value="' + E(a.hm) + '"></div>';
  root.innerHTML = '<div class="utHead"><button class="chip" id="kaBack">‹ ' + E(L("Loceng", "Alarms")) + '</button><b>' + E(a.isNew ? L("Loceng baharu", "New alarm") : L("Ubah loceng", "Edit alarm")) + '</b></div>' +
    (a.kind !== "nap" ? seg("kkind", a.kind, [["clock", "⏰ " + L("Jam", "Clock")], ["prayer", "🕌 " + L("Waktu solat", "Prayer time")]]) : '') + tm +
    '<div class="kaNext mut small">' + (nx ? "🔔 " + E(when(nx)) + " · " + E(left(nx)) : E(L("Tiada bunyi dalam 3 minggu akan datang", "No ring in the next 3 weeks"))) + '</div>' +
    (a.kind !== "nap" ? '<div class="card"><div class="kaDays">' + DAYS.map(function(d, i){ return '<button class="' + (a.days.indexOf(i) >= 0 ? "on" : "") + '" data-kday="' + i + '">' + E(L(d[0], d[1])) + '</button>'; }).join("") + '</div>' +
      '<label class="hrow"><span>' + E(L("Langkau cuti umum", "Skip public holidays")) + '</span><input type="checkbox" id="kaHol"' + (a.skipHol ? " checked" : "") + '></label></div>' : '') +
    '<div class="card"><input id="kaLb" class="rin" maxlength="40" placeholder="' + E(L("Label (cth. Bangun Subuh)", "Label (e.g. Wake for Subuh)")) + '" value="' + E(a.label) + '"></div>' +
    '<div class="card"><h4>🔊 ' + E(L("Bunyi", "Sound")) + '</h4><div class="kaSnd">' + SOUNDS.map(function(s){ return '<button class="chip' + (a.sound === s[0] ? " on" : "") + '" data-ksnd="' + s[0] + '">' + s[1] + ' ' + E(s[0] === "own" && a.uriName ? a.uriName : L(s[2], s[3])) + '</button>'; }).join("") + '</div>' +
      '<button class="btn alt small" id="kaPlay">▶ ' + E(L("Dengar", "Listen")) + '</button>' +
      '<label class="mut small">' + E(L("Naik perlahan", "Gentle start")) + '</label>' + seg("kramp", a.ramp, [[0, L("Tiada", "Off")], [30, "30 s"], [60, "60 s"], [90, "90 s"]]) +
      '<label class="hrow"><span>📳 ' + E(L("Getar", "Vibrate")) + '</span><input type="checkbox" id="kaVib"' + (a.vib !== false ? " checked" : "") + '></label>' +
      '<label class="hrow"><span>🔦 ' + E(L("Lampu suluh berkelip", "Flash the torch")) + '</span><input type="checkbox" id="kaFl"' + (a.flash ? " checked" : "") + '></label>' +
      '<label class="hrow"><span>🌅 ' + E(L("Skrin matahari terbit (10 min sebelum)", "Sunrise screen (10 min before)")) + '</span><input type="checkbox" id="kaSun"' + (a.sun ? " checked" : "") + '></label></div>' +
    '<div class="card"><h4>🎯 ' + E(L("Tugasan untuk mematikan", "Task to turn it off")) + '</h4><div class="kaTasks">' + Object.keys(RingKit.TASKS).map(function(k){ var x = RingKit.TASKS[k]; return '<button class="' + (tk === k ? "on" : "") + '" data-ktk="' + k + '"><span>' + x[0] + '</span>' + E(L(x[1], x[2])) + '</button>'; }).join("") + '</div>' + taskOpts(t) +
      (tk !== "none" ? '<button class="btn alt small" id="kaTry">👆 ' + E(L("Cuba tugasan", "Try the task")) + '</button>' : '') + '</div>' +
    '<div class="card"><h4>💤 ' + E(L("Tunda", "Snooze")) + '</h4>' + seg("ksm", a.snooze.min, [[0, L("Tiada", "Off")], [1, "1"], [3, "3"], [5, "5"], [10, "10 min"]]) + (a.snooze.min ? '<label class="mut small">' + E(L("Paling banyak", "At most")) + '</label>' + seg("ksx", a.snooze.max, [[1, "1×"], [2, "2×"], [3, "3×"], [9, "∞"]]) : '') + '</div>' +
    '<div class="card"><label class="hrow"><span>🙋 ' + E(L("Semakan bangun (3 min selepas): \"Masih jaga?\"", "Wake-up check (3 min after): \"Still awake?\"")) + '</span><input type="checkbox" id="kaChk"' + (a.check ? " checked" : "") + '></label>' +
      '<label class="hrow"><span>📰 ' + E(L("Taklimat pagi (dibaca kuat) & doa bangun tidur", "Morning briefing (read aloud) & doa on waking")) + '</span><input type="checkbox" id="kaBr"' + (a.brief ? " checked" : "") + '></label>' +
      '<div class="mut tiny">🔁 ' + E(L("Jika masih berbunyi selepas 10 minit, bunyi sandaran lebih kuat dimainkan.", "If it still rings after 10 minutes, a louder backup sound plays.")) + '</div></div>' +
    '<div class="kaRow kaSave"><button class="btn gold" id="kaOk">✓ ' + E(L("Simpan", "Save")) + '</button>' + (N() && N().alarmTest ? '<button class="btn alt" id="kaTest">🔔 ' + E(L("Uji sekarang", "Test now")) + '</button>' : '') + (a.isNew ? '' : '<button class="btn alt danger" id="kaDel">🗑</button>') + '</div>';
  bindEdit(); }
function taskOpts(t){ var k = t.type;
  if(k === "maths") return seg("klv", t.level || "easy", [["easy", L("Mudah", "Easy")], ["medium", L("Sederhana", "Medium")], ["hard", L("Sukar", "Hard")]]) + seg("kn", t.n || 3, [[1, "1"], [3, "3"], [5, "5"]]);
  if(k === "memory") return seg("klv", t.level || "easy", [["easy", L("Mudah", "Easy")], ["medium", L("Sederhana", "Medium")], ["hard", L("Sukar", "Hard")]]);
  if(k === "shake") return seg("kn", t.n || 30, [[15, "15×"], [30, "30×"], [60, "60×"]]);
  if(k === "walk") return seg("kn", t.n || 30, [[20, "20"], [30, "30"], [60, "60 " + L("langkah", "steps")]]);
  if(k === "scan") return '<div class="mut small">' + (t.code ? "✅ " + E(L("Kod didaftar", "Code saved")) + ': <code>' + E(String(t.code).slice(0, 24)) + '</code>' : E(L("Lekat kod QR atau kod bar (cth. botol sabun) di bilik air atau tempat wuduk, kemudian daftarkan di sini.", "Stick a QR or barcode (e.g. a soap bottle) in the bathroom or wudhu area, then save it here."))) + '</div>' +
    '<input id="kaWh" class="rin" maxlength="30" placeholder="' + E(L("Di mana? (cth. tempat wuduk)", "Where? (e.g. wudhu area)")) + '" value="' + E(t.where || "") + '"><button class="btn alt small" id="kaScan">🔳 ' + E(t.code ? L("Daftar semula", "Save again") : L("Daftar kod", "Save a code")) + '</button>';
  if(k === "say" || k === "type") return '<input id="kaTx" class="rin" maxlength="80" placeholder="' + E(k === "say" ? "Alhamdulillahil lazi ahyana ba'da ma amatana" : L("Saya bangun untuk solat Subuh", "I am up for the Subuh prayer")) + '" value="' + E(t.text || "") + '">';
  return ''; }
function bindEdit(){ var a = ed, q = function(s){ return root.querySelector(s); }, re = function(){ var y = (document.getElementById("view") || {}).scrollTop; drawEdit(); var v = document.getElementById("view"); if(v && y != null) v.scrollTop = y; };
  var grab = function(){ var hm = q("#kaHm"); if(hm && hm.value) a.hm = hm.value; var lb = q("#kaLb"); if(lb) a.label = lb.value.trim(); var tx = q("#kaTx"); if(tx) a.task.text = tx.value.trim(); var wh = q("#kaWh"); if(wh) a.task.where = wh.value.trim();
    [["#kaHol", "skipHol"], ["#kaVib", "vib"], ["#kaFl", "flash"], ["#kaSun", "sun"], ["#kaChk", "check"], ["#kaBr", "brief"]].forEach(function(x){ var c = q(x[0]); if(c) a[x[1]] = c.checked; }); };
  q("#kaBack").onclick = function(){ ed = null; page = "list"; stopPlay(); draw(); };
  var on = function(attr, f){ root.querySelectorAll("[data-" + attr + "]").forEach(function(b){ b.onclick = function(){ grab(); f(b.getAttribute("data-" + attr)); re(); }; }); };
  on("kkind", function(v){ a.kind = v; if(v === "prayer" && !a.days.length) a.days = [0, 1, 2, 3, 4, 5, 6]; });
  on("koff", function(v){ a.prayer.off = +v; }); on("kday", function(v){ v = +v; var i = a.days.indexOf(v); if(i >= 0) a.days.splice(i, 1); else a.days.push(v); a.days.sort(); });
  on("ksnd", function(v){ if(v === "own"){ pickOwn(); return; } a.sound = v; });
  on("kramp", function(v){ a.ramp = +v; }); on("ktk", function(v){ a.task = {type: v, level: "easy", n: v === "maths" ? 3 : v === "shake" || v === "walk" ? 30 : 1, code: a.task.code, where: a.task.where}; });
  on("klv", function(v){ a.task.level = v; }); on("kn", function(v){ a.task.n = +v; }); on("ksm", function(v){ a.snooze.min = +v; if(a.snooze.max == null) a.snooze.max = 2; }); on("ksx", function(v){ a.snooze.max = +v; });
  var pk = q("#kaPk"); if(pk) pk.onchange = function(){ grab(); a.prayer.k = pk.value; re(); };
  var of = q("#kaOff"); if(of){ of.oninput = function(){ a.prayer.off = +of.value; q("#kaOffT").textContent = describe(a); }; of.onchange = function(){ grab(); re(); }; }
  var hm = q("#kaHm"); if(hm) hm.onchange = function(){ grab(); re(); };
  q("#kaPlay").onclick = function(){ grab(); var n = N(); if(n && n.alarmPreview){ if(q("#kaPlay").classList.toggle("on")) n.alarmPreview(a.sound, a.uri || ""); else n.alarmPreview("", ""); } else H.toast(L("Bunyi boleh didengar dalam aplikasi Android", "Sounds play in the Android app")); };
  var sc = q("#kaScan"); if(sc) sc.onclick = function(){ grab(); H.qrScan(function(code){ a.task.code = String(code); re(); H.toast(L("Kod disimpan", "Code saved")); }); };
  var tr = q("#kaTry"); if(tr) tr.onclick = function(){ grab(); tryTask(a); };
  q("#kaOk").onclick = function(){ grab(); stopPlay(); if(a.task.type === "scan" && !a.task.code){ H.toast(L("Daftar kod dahulu, atau pilih tugasan lain", "Save a code first, or pick another task")); return; }
    var list = all(), i = -1; list.forEach(function(x, k){ if(x.id === a.id) i = k; }); delete a.isNew; a.on = true; stamp(a); if(i >= 0) list[i] = a; else list.push(a); put(list); bedtime();
    var t = nextOf(a); H.toast(t ? L("Loceng ", "Alarm ") + left(t) : L("Disimpan", "Saved")); ed = null; page = "list"; draw(); };
  var dl = q("#kaDel"); if(dl) dl.onclick = function(){ put(all().filter(function(x){ return x.id !== a.id; })); bedtime(); ed = null; page = "list"; draw(); };
  var ts = q("#kaTest"); if(ts) ts.onclick = function(){ grab(); stopPlay(); try{ N().alarmTest(JSON.stringify({id: "test", k: "test@" + Date.now(), t: Date.now(), label: a.label || describe(a) || L("Ujian loceng", "Alarm test"), info: describe(a), sound: a.sound, uri: a.uri || "", ramp: a.ramp, vib: a.vib !== false, flash: !!a.flash, task: a.task, snooze: a.snooze, check: false, brief: !!a.brief, briefText: a.brief && H.brief ? H.brief(new Date(), H.S().lang === "en" ? "en" : "ms") : "", lang: H.S().lang === "en" ? "en" : "ms", once: true})); }catch(e){} }; }
function stopPlay(){ try{ var n = N(); if(n && n.alarmPreview) n.alarmPreview("", ""); }catch(e){} }
// "Pick my own sound": Android's sound picker; the choice comes back as the "alarmtone" event
function pickOwn(){ var n = N(); if(!n || !n.alarmTonePick){ H.toast(L("Hanya dalam aplikasi Android", "Android app only")); return; }
  var h = function(r){ H.off("alarmtone", h); if(!r || !r.uri || !ed) return; ed.sound = "own"; ed.uri = r.uri; ed.uriName = r.name || L("Bunyi sendiri", "My sound"); drawEdit(); }; H.on("alarmtone", h); n.alarmTonePick(); }
// the task in a sheet, with a preview api (no sound, buttons to simulate sensors)
function tryTask(a){ var ov = document.createElement("div"); ov.className = "kaTry"; ov.innerHTML = '<div class="rgRoot" id="kaRg"></div><button class="kaTryX">✕</button>'; document.body.appendChild(ov);
  var close = function(){ RingKit.stop(); ov.remove(); };
  ov.querySelector(".kaTryX").onclick = close;
  RingKit.mount(ov.querySelector("#kaRg"), JSON.parse(JSON.stringify({label: a.label || describe(a) || L("Cuba", "Try"), info: describe(a), task: a.task, snooze: {min: 0}, brief: !!a.brief, briefText: a.brief && H.brief ? H.brief(new Date(), "ms") : "", lang: H.S().lang})), {
    L: H.L, preview: true, dismiss: function(){ H.toast("✓ " + L("Tugasan selesai", "Task done")); }, snooze: close, vib: function(ms){ try{ if(N() && N().vibrate) N().vibrate(ms); }catch(e){} }, close: close,
    listen: H.listen, speak: function(t, lg){ H.speak(t, lg); }, quiet: function(){}, bright: function(){}, again: close}, "ring"); }
// 0.8.85: the old Imsak and Tahajjud switches become prayer alarms here, once (plan §1.1)
function migrate(){ var S = H.S(); if(S.alarmMig) return; var a = all(), add = function(k, lb){ var x = newAlarm("prayer"); x.prayer = {k: k, off: 0}; x.label = lb; x.task = {type: "none"}; x.check = false; x.brief = k === "tahajjud"; a.push(x); };
  var moved = []; if(S.tahajjud){ add("tahajjud", L("Tahajjud", "Tahajjud")); S.tahajjud = false; moved.push("Tahajjud"); }
  if(S.imsakOn){ add("imsak", "Imsak"); S.imsakOn = false; moved.push("Imsak"); }
  S.alarmMig = 1; H.saveS(); if(moved.length){ put(a); H.toast(L("Penggera " + moved.join(" & ") + " kini di sini", moved.join(" & ") + " alarm moved here")); } }
function open(el, h){ H = h; root = el; page = ed ? page : "list";
  if(!document.querySelector('link[href="kit/kit.css"]')){ var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "kit/kit.css"; document.head.appendChild(l); }
  try{ migrate(); }catch(e){} push(); draw(); clearInterval(tick); tick = setInterval(function(){ if(page === "list") draw(); }, 30000); }
// Tanya Ihsan: "wake me at 5" → a one-time clock alarm
function add(t, label){ var d = new Date(t), a = all(), x = newAlarm("clock"); x.hm = pad(d.getHours()) + ":" + pad(d.getMinutes()); x.days = []; x.label = label || ""; x.task = {type: "maths", level: "easy", n: 2}; stamp(x); a.push(x); put(a); return x.id; }
function del(id){ put(all().filter(function(x){ return x.id !== id; })); }
window.SuperAlarm = {open: open, push: function(h){ if(h) H = h; if(H) push(); }, add: add, del: del, pure: {occ: occ, cycles: cycles, describe: function(a, h){ H = H || h; return describe(a); }}};
})();
