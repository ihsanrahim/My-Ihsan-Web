/* My Ihsan 0.8.52 (owner spec "Footwear app", runner module): what fit/run.js gains, kept compact and hidden until it is useful.
   👟 the pair worn on each run or ride (from Footwear › My shoes): picked once per type, changeable after saving; km per pair; a
   "check the soles" toast when a pair passes its km. ✍️ log a run without GPS (treadmill, watch). 📅 a training plan to a race date
   (easy, intervals, tempo, long runs, taper) with today's session, moving a session, auto-done, and an effort check that suggests
   easing off or building up, which the runner can decline. ⏱ guided intervals with voice cues during the run. 🏁 race estimates
   from best efforts (Riegel). 🔥 a personal heatmap of every route. 📍 share where you are now (a one-off link, not live tracking).
   RunPlus.hook(ctx) is called by run.js with its helpers. Storage: ihsan_shoes (shared with fit/shoe.js), ihsan_runplan. */
(function(){
"use strict";
var C = null, H, L2, E;
function hook(ctx){ C = ctx; H = ctx.H; L2 = H.L2x; E = H.esc; }
function ymd(d){ d = d || new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2, "0")+"-"+String(d.getDate()).padStart(2, "0"); }
function addD(s, n){ var d = new Date(s+"T12:00:00"); d.setDate(d.getDate()+n); return ymd(d); }

// ---------- 👟 shoes ----------
function sd(){ return H.load("ihsan_shoes", null) || {}; }
function pairs(t){ var d = sd(), l = (d.pairs||[]).filter(function(p){ return !p.st || p.st === "on"; }), want = t === "ride" ? ["cycle"] : ["run", "walk", "hike", "gym"];
  return l.slice().sort(function(a, b){ return (want.indexOf(b.cat) >= 0)-(want.indexOf(a.cat) >= 0); }); }
function defShoe(t){ var d = sd(), l = pairs(t), id = (d.runDef||{})[t]; if(id === "none") return ""; if(l.some(function(p){ return p.id === id; })) return id;
  var m = l.filter(function(p){ return t === "ride" ? p.cat === "cycle" : p.cat === "run"; })[0]; return m ? m.id : ""; }
function pairById(id){ return (sd().pairs||[]).filter(function(p){ return p.id === id; })[0]; }
function pairKm(id, skip){ var m = 0; C.runs().forEach(function(r){ if(r.shoe === id && r.id !== skip) m += r.dist||0; }); return m/1000; }
function shoeLabel(id){ var p = pairById(id); return p ? (p.nick || [p.brand, p.model].filter(Boolean).join(" ") || "👟") : L2("Tiada kasut", "No shoe"); }
function shoeChip(t){ if(!pairs(t).length) return ''; var id = defShoe(t);
  return '<button class="chip rnShoe" id="rnShoe">👟 '+E(shoeLabel(id))+(id ? ' · '+pairKm(id).toFixed(0)+' km' : '')+' ▾</button>'; }
function pickShoe(t, cur, done){ var l = pairs(t);
  var ov = H.showSheet("👟 "+L2("Kasut untuk ini", "Shoes for this"), '<div class="btns" style="flex-direction:column;gap:6px">'+l.map(function(p){ var k = pairKm(p.id), lim = p.rem;
    return '<button class="btn '+(p.id === cur ? "gold" : "alt")+' full" data-ps="'+p.id+'">'+E(shoeLabel(p.id))+' · '+k.toFixed(0)+' km'+(lim ? ' / '+lim : '')+'</button>'; }).join("")+
    '<button class="btn alt full" data-ps="none">'+L2("Tiada / tidak pasti", "None / not sure")+'</button></div>');
  ov.querySelectorAll("[data-ps]").forEach(function(b){ b.onclick = function(){ H.closeOverlay(); done(b.getAttribute("data-ps")); }; }); }
function setDef(t, id){ var d = sd(); d.runDef = d.runDef || {}; d.runDef[t] = id; H.save("ihsan_shoes", d); }
// after a run: the pair's new km, and a one-time nudge when it passes its limit (O05)
function shoeAfter(rec){ var p = rec.shoe && pairById(rec.shoe); if(!p || !p.rem) return; var before = pairKm(p.id, rec.id), after = before+rec.dist/1000;
  if(before < p.rem && after >= p.rem) setTimeout(function(){ H.toast("👟 "+shoeLabel(p.id)+" "+L2("melepasi ", "passed ")+p.rem+" km: "+L2("semak tapak dan kusyen", "check the soles and cushioning")); }, 1200); }

// ---------- 📅 training plan ----------
var GOAL = {"5": [5, "5 km"], "10": [10, "10 km"], "21": [21.1, "21.1 km"], "42": [42.2, "42.2 km"]};
var KIND = {easy: ["🟢", "Mudah", "Easy"], int: ["⚡", "Selang", "Intervals"], tempo: ["🔶", "Tempo", "Tempo"], long: ["🛣", "Jauh", "Long run"], race: ["🏁", "Lumba", "Race"], rest: ["😴", "Rehat", "Rest"]};
function plan(){ return H.load("ihsan_runplan", null); }
function savePlan(p){ H.save("ihsan_runplan", p); }
// weeks to the race; long run builds to ~75% (5/10 km: ~100%) of the race, peaks 2–3 weeks out, then tapers
function makePlan(g, date, days, longDay){ var G = GOAL[g][0], today = ymd(), out = [];
  var peakLong = G <= 10 ? G*1.1 : G*0.75, startLong = Math.min(peakLong*0.5, Math.max(4, G*0.4)), base = Math.max(3, Math.min(8, G*0.3));
  var mon0 = addD(today, -((new Date(today+"T12:00:00").getDay()+6)%7)), wks = Math.max(1, Math.min(26, Math.floor((new Date(date+"T12:00:00")-new Date(mon0+"T12:00:00"))/864e5/7)+1)), ld = longDay === "sat" ? 5 : 6, pat = days >= 5 ? [0, 1, 3, 4, ld] : days === 4 ? [1, 3, 4, ld] : [1, 3, ld];
  for(var w = 0; w < wks; w++){ var left = wks-1-w, prog = Math.min(1, w/Math.max(1, wks-3)), lr = left === 0 ? 0 : left <= 2 ? peakLong*(left === 1 ? 0.5 : 0.7) : startLong+(peakLong-startLong)*prog;
    if(w && w%4 === 3 && left > 2) lr *= 0.8;   /* every 4th week is easier */
    var wk = []; pat.forEach(function(dow, i){ var d = addD(mon0, w*7+dow); if(d < today || d > date) return;
      var k = dow === ld ? "long" : i === 1 ? "int" : (i === 2 && days >= 4) ? "tempo" : "easy", kmv = k === "long" ? lr : k === "easy" ? base : base*0.9;
      if(d === date){ k = "race"; kmv = G; } else if(left === 0){ k = "easy"; kmv = base*0.6; }   /* race week: short and easy */
      wk.push({d: d, k: k, km: Math.round(kmv*2)/2, done: 0}); });
    if(date >= addD(mon0, w*7) && date <= addD(mon0, w*7+6) && !wk.some(function(s){ return s.d === date; })) wk.push({d: date, k: "race", km: G, done: 0});
    out.push(wk); }
  return {g: g, date: date, days: days, ld: longDay, wk: out, adj: 1, feel: [], t: Date.now()}; }
function sessions(p){ var l = []; (p.wk||[]).forEach(function(w){ w.forEach(function(s){ l.push(s); }); }); return l.sort(function(a, b){ return a.d < b.d ? -1 : 1; }); }
function todayS(p){ var t = ymd(); return sessions(p).filter(function(s){ return s.d === t; })[0] || null; }
function nextS(p){ var t = ymd(); return sessions(p).filter(function(s){ return s.d >= t && !s.done; })[0] || null; }
function skm(p, s){ return Math.round(s.km*(s.k === "race" ? 1 : (p.adj||1))*2)/2; }
function planCard(t){ var p = plan(); if(t !== "run") return '';
  if(!p) return '';
  var s = todayS(p), n = nextS(p), t0 = ymd(), daysTo = Math.round((new Date(p.date+"T12:00:00")-new Date(t0+"T12:00:00"))/864e5), wk = (p.wk||[]).filter(function(w){ return w.some(function(x){ return x.d >= addD(t0, -((new Date(t0+"T12:00:00").getDay()+6)%7)) && x.d <= addD(t0, 6-((new Date(t0+"T12:00:00").getDay()+6)%7)); }); })[0] || [];
  if(daysTo < -1) return '<div class="card rnPlan"><b>🏁 '+L2("Pelan tamat", "Plan finished")+'</b> <button class="chip" id="rnPlanNew">'+L2("Pelan baharu", "New plan")+'</button></div>';
  var miss = sessions(p).filter(function(x){ return x.d < t0 && !x.done && x.k !== "rest"; }).length, sug = suggest(p);
  return '<div class="card rnPlan"><div class="rnPlanH"><b>📅 '+E(GOAL[p.g][1])+'</b><span class="mut small">'+(daysTo > 0 ? daysTo+" "+L2("hari lagi", "days to go") : L2("Hari lumba!", "Race day!"))+'</span><button class="chip" id="rnPlanAll">'+L2("Kalendar", "Calendar")+'</button></div>'+
    '<div class="rnWk">'+wk.map(function(x){ var K = KIND[x.k]; return '<span class="'+(x.done ? "ok" : x.d < t0 ? "miss" : x.d === t0 ? "now" : "")+'" title="'+x.d+'"><i>'+K[0]+'</i>'+["I", "S", "R", "K", "J", "S", "A"][(new Date(x.d+"T12:00:00").getDay()+6)%7]+'</span>'; }).join("")+'</div>'+
    (s ? '<div class="rnToday">'+L2("Hari ini", "Today")+': <b>'+KIND[s.k][0]+' '+E(L2(KIND[s.k][1], KIND[s.k][2]))+' · '+skm(p, s)+' km</b>'+(s.done ? ' ✓' : '')+(s.k === "int" && !s.done ? '<div class="mut tiny">⏱ '+L2("Jurulatih selang akan membimbing semasa larian", "The interval coach guides you during the run")+'</div>' : '')+(!s.done ? ' <button class="chip" data-rpmv="'+s.d+'">'+L2("Esok", "Tomorrow")+' →</button>' : '')+'</div>'
      : n ? '<div class="rnToday mut small">'+L2("Seterusnya", "Next")+': '+KIND[n.k][0]+' '+E(L2(KIND[n.k][1], KIND[n.k][2]))+' · '+skm(p, n)+' km · '+n.d+'</div>' : '')+
    (miss ? '<div class="mut tiny">'+miss+' '+L2("sesi terlepas: tidak mengapa, teruskan dengan yang seterusnya", "missed: that's fine, carry on with the next one")+'</div>' : '')+
    (sug ? '<div class="rnSug">'+E(sug.t)+'<div class="btns"><button class="btn gold" id="rnSugY">'+L2("Guna", "Apply")+'</button><button class="btn alt" id="rnSugN">'+L2("Tidak", "Not now")+'</button></div></div>' : '')+'</div>'; }
// adaptive (11): two hard sessions in a row → ease 10%; three easy → build 5%. Explained, and the runner can decline.
function suggest(p){ var f = (p.feel||[]).slice(-3), last = f.length ? f[f.length-1].t : 0; if(p.sugT && p.sugT >= last) return null;
  if(f.length >= 2 && f[f.length-1].v === "hard" && f[f.length-2].v === "hard" && (p.adj||1) > 0.75) return {k: 0.9, t: "💡 "+L2("Dua sesi terakhir terasa berat. Kurangkan jarak 10% minggu ini?", "Your last two sessions felt hard. Ease the distances by 10% this week?")};
  if(f.length >= 3 && f.every(function(x){ return x.v === "easy"; }) && (p.adj||1) < 1.15) return {k: 1.05, t: "💡 "+L2("Tiga sesi terasa mudah. Tambah jarak 5%?", "Three sessions felt easy. Build distances by 5%?")};
  return null; }
function planSheet(){ var p = plan(), t0 = ymd();
  if(!p){ var d0 = addD(t0, 70);
    var ov = H.showSheet("📅 "+L2("Pelan latihan", "Training plan"), '<div class="rnPS"><div class="mut small">'+L2("Matlamat", "Goal")+'</div><div class="chips" id="pg">'+Object.keys(GOAL).map(function(g, i){ return '<button class="chip'+(i === 1 ? " on" : "")+'" data-v="'+g+'">'+GOAL[g][1]+'</button>'; }).join("")+'</div>'+
      '<div class="mut small">'+L2("Tarikh lumba", "Race date")+'</div><input type="date" class="ftxt" id="pd" value="'+d0+'" min="'+addD(t0, 14)+'">'+
      '<div class="mut small">'+L2("Hari seminggu", "Days a week")+'</div><div class="chips" id="pn">'+[3, 4, 5].map(function(n){ return '<button class="chip'+(n === 3 ? " on" : "")+'" data-v="'+n+'">'+n+'</button>'; }).join("")+'</div>'+
      '<div class="mut small">'+L2("Larian jauh pada", "Long run on")+'</div><div class="chips" id="pl"><button class="chip on" data-v="sat">'+L2("Sabtu", "Saturday")+'</button><button class="chip" data-v="sun">'+L2("Ahad", "Sunday")+'</button></div>'+
      '<div id="pPrev" class="mut small" style="margin-top:8px"></div><button class="btn gold full" id="pGo" style="margin-top:10px">✓ '+L2("Mulakan pelan", "Start the plan")+'</button></div>');
    var val = function(id){ var b = ov.querySelector("#"+id+" .on"); return b ? b.getAttribute("data-v") : ""; };
    var prev = function(){ var x = makePlan(val("pg"), ov.querySelector("#pd").value, +val("pn"), val("pl")), all = sessions(x), longest = 0; all.forEach(function(s){ if(s.k === "long") longest = Math.max(longest, s.km); });
      ov.querySelector("#pPrev").textContent = x.wk.length+" "+L2("minggu", "weeks")+" · "+all.length+" "+L2("sesi", "sessions")+" · "+L2("larian jauh terpanjang ", "longest run ")+longest+" km"; };
    ["pg", "pn", "pl"].forEach(function(id){ ov.querySelectorAll("#"+id+" .chip").forEach(function(b){ b.onclick = function(){ ov.querySelectorAll("#"+id+" .chip").forEach(function(x){ x.classList.toggle("on", x === b); }); prev(); }; }); });
    ov.querySelector("#pd").onchange = prev; prev();
    ov.querySelector("#pGo").onclick = function(){ var dt = ov.querySelector("#pd").value; if(!dt || dt < addD(t0, 14)){ H.toast(L2("Pilih tarikh sekurang-kurangnya 2 minggu lagi", "Pick a date at least 2 weeks away")); return; }
      savePlan(makePlan(val("pg"), dt, +val("pn"), val("pl"))); H.closeOverlay(); C.draw(); };
    return; }
  var ov2 = H.showSheet("📅 "+E(GOAL[p.g][1])+" · "+p.date, '<div class="rnPS">'+(p.wk||[]).map(function(w, i){ return w.length ? '<div class="mut small" style="margin-top:8px">'+L2("Minggu ", "Week ")+(i+1)+'</div>'+w.map(function(s){ var K = KIND[s.k];
      return '<div class="rnPSr'+(s.done ? " ok" : s.d < t0 ? " miss" : s.d === t0 ? " now" : "")+'"><span>'+s.d.slice(5)+'</span><b>'+K[0]+' '+E(L2(K[1], K[2]))+'</b><span>'+skm(p, s)+' km</span>'+(s.done ? '✓' : s.d >= t0 ? '<button class="chip" data-rpmv="'+s.d+'">→</button>' : '')+'</div>'; }).join("") : ''; }).join("")+
    '<button class="btn alt full" id="pDel" style="margin-top:12px">🗑 '+L2("Tamatkan pelan", "End the plan")+'</button></div>');
  ov2.querySelectorAll("[data-rpmv]").forEach(function(b){ b.onclick = function(){ move(b.getAttribute("data-rpmv")); H.closeOverlay(); planSheet(); C.draw(); }; });
  ov2.querySelector("#pDel").onclick = function(){ if(!confirm(L2("Tamatkan pelan ini?", "End this plan?"))) return; H.save("ihsan_runplan", null); H.closeOverlay(); C.draw(); }; }
// move a session one day later (9); if that day already has one, they swap
function move(d){ var p = plan(); if(!p) return; var all = sessions(p), a = all.filter(function(s){ return s.d === d && !s.done; })[0], to = addD(d, 1); if(!a || to > p.date) return;
  var b = all.filter(function(s){ return s.d === to; })[0]; if(b) b.d = d; a.d = to;
  p.wk.forEach(function(w){ w.sort(function(x, y){ return x.d < y.d ? -1 : 1; }); }); savePlan(p); }
// a finished run marks today's session done when it covers most of it
function planAfter(rec){ var p = plan(); if(!p || rec.ty === "ride") return null; var d = ymd(new Date(rec.t0)), s = sessions(p).filter(function(x){ return x.d === d && !x.done; })[0];
  if(!s || rec.dist/1000 < skm(p, s)*0.6) return null; s.done = 1; s.run = rec.id; savePlan(p); return s; }
function feel(id, v){ var p = plan(); if(!p) return; p.feel = (p.feel||[]).filter(function(x){ return x.r !== id; }); p.feel.push({r: id, v: v, t: Date.now()}); p.feel = p.feel.slice(-10); savePlan(p); }

// ---------- ⏱ interval coach (10): warm-up 10 min, 6 × (2 min fast, 2 min easy), cool-down; follows moving time, so pauses keep the place ----------
var STEPS = [[600, "w"], [120, "f"], [120, "e"], [120, "f"], [120, "e"], [120, "f"], [120, "e"], [120, "f"], [120, "e"], [120, "f"], [120, "e"], [120, "f"], [120, "e"], [600, "c"]];
var SN = {w: ["Memanaskan badan", "Warm-up"], f: ["Laju", "Fast"], e: ["Perlahan", "Easy"], c: ["Menyejukkan badan", "Cool-down"]};
function stepAt(sec){ var t = 0; for(var i = 0; i < STEPS.length; i++){ if(sec < t+STEPS[i][0]) return {i: i, k: STEPS[i][1], left: t+STEPS[i][0]-sec}; t += STEPS[i][0]; } return null; }
function coachOn(R){ var p = plan(); if(!p || !R || R.ty === "ride") return false; var s = todayS(p); return !!(s && s.k === "int" && !s.done); }
function liveExtra(R){ return coachOn(R) ? '<div class="rnCoach" id="rnCoach"></div>' : ''; }
function liveTick(R, box){ if(!coachOn(R)) return; var el = box.querySelector("#rnCoach"); if(!el) return; var st = stepAt(R.mov), n = SN[st ? st.k : "c"];
  el.className = "rnCoach "+(st ? st.k : "c"); el.innerHTML = st ? '<b>'+E(L2(n[0], n[1]))+'</b> · '+C.hms(st.left)+' <span class="mut small">('+(st.i+1)+'/'+STEPS.length+')</span>' : '✓ '+L2("Sesi selang selesai", "Intervals done");
  if(st && R._step !== st.i){ var first = R._step == null; R._step = st.i; if(!first){ if(H.N.vibrate) H.N.vibrate([120, 80, 120]); if(H.N.speak && R.voice !== false) try{ H.N.speak(L2(n[0], n[1]), H.en() ? "en" : "ms"); }catch(e){} } } }

// ---------- 🏁 race estimates (18) ----------
function estimates(bestOf){ var src = [[10000, "10 km"], [5000, "5 km"], [21097, "21.1 km"]].map(function(x){ return [x[0], bestOf(x[0])]; }).filter(function(x){ return x[1]; })[0]; if(!src) return '';
  var T = function(d){ return src[1]*Math.pow(d/src[0], 1.06); };
  return '<div class="rnEst"><span class="mut small">🏁 '+L2("Anggaran masa lumba", "Race estimates")+'</span>'+[[5000, "5K"], [10000, "10K"], [21097, "21.1K"], [42195, "42.2K"]].map(function(x){ return '<span><b>'+C.hms(T(x[0]))+'</b>'+x[1]+'</span>'; }).join("")+
    '<span class="mut tiny">'+L2("Anggaran dari rekod terbaik anda, bukan jaminan.", "Modelled from your best effort, not a promise.")+'</span></div>'; }

// ---------- ✍️ log without GPS (6) ----------
function manual(t){ var shoe = defShoe(t), l0 = pairs(t);
  var ov = H.showSheet("✍️ "+(t === "ride" ? L2("Rekod kayuhan tanpa GPS", "Log a ride without GPS") : L2("Rekod larian tanpa GPS", "Log a run without GPS")), '<div class="rnPS"><div class="mut small">'+L2("Treadmill, jam tangan atau larian yang terlupa direkod.", "Treadmill, a watch, or a run you forgot to record.")+'</div>'+
    '<div class="rnG2"><label class="mut small">'+L2("Tarikh", "Date")+'<input type="date" class="ftxt" id="mlD" value="'+ymd()+'" max="'+ymd()+'"></label><label class="mut small">'+L2("Jarak (km)", "Distance (km)")+'<input class="ftxt" id="mlK" inputmode="decimal"></label>'+
    '<label class="mut small">'+L2("Masa (minit)", "Time (minutes)")+'<input class="ftxt" id="mlM" inputmode="decimal"></label><label class="mut small">'+L2("Tempat", "Where")+'<select class="ftxt" id="mlW"><option value="tread">'+L2("Treadmill / dalam", "Treadmill / indoor")+'</option><option value="out">'+L2("Luar (jam tangan)", "Outdoor (watch)")+'</option></select></label></div>'+
    (l0.length ? '<div class="mut small">👟</div><select class="ftxt" id="mlS"><option value="">'+L2("Tiada", "None")+'</option>'+l0.map(function(p){ return '<option value="'+p.id+'"'+(p.id === shoe ? " selected" : "")+'>'+E(shoeLabel(p.id))+'</option>'; }).join("")+'</select>' : '')+
    '<button class="btn gold full" id="mlOk" style="margin-top:10px">✓ '+L2("Simpan", "Save")+'</button></div>');
  ov.querySelector("#mlOk").onclick = function(){ var k = parseFloat(String(ov.querySelector("#mlK").value).replace(",", ".")), m = parseFloat(String(ov.querySelector("#mlM").value).replace(",", ".")), d = ov.querySelector("#mlD").value;
    if(!(k > 0) || !(m > 0) || !d){ H.toast(L2("Isi jarak dan masa", "Fill in the distance and time")); return; }
    var t0 = new Date(d+"T"+(d === ymd() ? String(new Date().getHours()).padStart(2, "0")+":00" : "07:00")+":00").getTime(), dist = Math.round(k*1000), mov = Math.round(m*60);
    var l = C.runs(), dup = l.some(function(r){ return r.man && ymd(new Date(r.t0)) === d && Math.abs(r.dist-dist) < 50 && Math.abs(r.mov-mov) < 60; });
    if(dup){ H.toast(L2("Rekod yang sama sudah ada", "That record is already there")); return; }
    var sEl = ov.querySelector("#mlS"), rec = {id: "r"+Date.now().toString(36), ty: t, t0: t0, t1: t0+mov*1000, dist: dist, mov: mov, gain: 0, kcal: Math.round(C.kg()*dist/1000*C.TY[t].kcal), pts: [], splits: [], ph: [], pz: [], man: ov.querySelector("#mlW").value, shoe: sEl ? sEl.value : ""};
    l.push(rec); l.sort(function(a, b){ return a.t0-b.t0; }); C.saveRuns(l); C.addLog({k: "a", ic: C.TY[t].ic, n: C.title(rec)+" "+C.km(dist)+" km", min: Math.round(mov/60), kcal: rec.kcal, run: rec.id, d: d});
    shoeAfter(rec); planAfter(rec); H.closeOverlay(); C.open(rec.id); }; }

// ---------- 🔥 personal heatmap (14) ----------
function heat(t){ var l = C.runs().filter(function(r){ return (r.ty === "ride" ? "ride" : "run") === t && r.pts && r.pts.length > 1; });
  if(!l.length){ H.toast(L2("Belum ada laluan GPS", "No GPS routes yet")); return; }
  var ov = document.getElementById("overlay"); ov.className = "rnPlanOv"; ov.classList.remove("hidden");
  ov.innerHTML = '<div class="rnPlanTop"><button class="chip" id="hmX">✕</button><b>🔥 '+L2("Peta haba saya", "My heatmap")+' · '+l.length+'</b><span></span></div><div class="rnPlanMap"><canvas id="hmM"></canvas></div><div class="mut small rnPlanHint">🔒 '+L2("Peribadi: hanya di telefon anda.", "Private: only on your phone.")+'</div>';
  var cv = ov.querySelector("#hmM"), wrap = cv.parentNode; cv.width = wrap.clientWidth*(window.devicePixelRatio > 1 ? 1.5 : 1); cv.height = wrap.clientHeight*(window.devicePixelRatio > 1 ? 1.5 : 1);
  var all = []; l.forEach(function(r){ all = all.concat(r.pts.filter(function(p, i){ return i%4 === 0; })); });
  var M = C.MapCtl(cv, {cv: cv, onTap: function(){}, layers: function(cx, M2){ cx.save(); cx.globalCompositeOperation = "lighter"; cx.lineJoin = cx.lineCap = "round"; cx.lineWidth = 4; cx.strokeStyle = "rgba(255,90,40,.28)";
    l.forEach(function(r){ cx.beginPath(); r.pts.forEach(function(p, i){ var q = M2.P(p); if(i) cx.lineTo(q[0], q[1]); else cx.moveTo(q[0], q[1]); }); cx.stroke(); }); cx.restore(); }});
  M.o.cv = cv; C.zoomBtns(wrap, M); M.fit(all); M.draw();
  ov.querySelector("#hmX").onclick = function(){ ov.className = "hidden"; ov.innerHTML = ""; C.draw(); }; }

// ---------- 📍 share where I am now (7, one-off) ----------
function shareHere(R){ var p = R && (R.here || R.pts[R.pts.length-1]); if(!p){ H.toast(L2("Belum ada lokasi", "No location yet")); return; }
  var t = (R.ty === "ride" ? "🚴 " : "🏃 ")+L2("Saya di sini sekarang", "I'm here now")+" ("+C.km(R.dist)+" km, "+new Date().toTimeString().slice(0, 5)+"): https://maps.google.com/?q="+p[0].toFixed(5)+","+p[1].toFixed(5);
  if(window.Native && H.N.shareText) H.N.shareText(t); else if(navigator.share) navigator.share({text: t}).catch(function(){}); else if(navigator.clipboard) navigator.clipboard.writeText(t).then(function(){ H.toast(L2("Disalin", "Copied")); }); }

// ---------- the pieces run.js shows ----------
function homeHtml(t){ var p = plan();
  return (t === "run" ? planCard(t) : '')+'<div class="chips rnMore">'+(t === "run" && !p ? '<button class="chip" id="rnPlanNew">📅 '+L2("Pelan latihan", "Training plan")+'</button>' : '')+
    '<button class="chip" id="rnMan">✍️ '+L2("Tanpa GPS", "No GPS")+'</button>'+(C.runs().some(function(r){ return r.pts && r.pts.length > 1; }) ? '<button class="chip" id="rnHeat">🔥 '+L2("Peta haba", "Heatmap")+'</button>' : '')+'</div>'; }
function bindHome(box, t){ var q = function(s){ return box.querySelector(s); };
  if(q("#rnShoe")) q("#rnShoe").onclick = function(){ pickShoe(t, defShoe(t), function(id){ setDef(t, id); C.draw(); }); };
  if(q("#rnPlanNew")) q("#rnPlanNew").onclick = function(){ if(plan() && !confirm(L2("Ganti pelan semasa?", "Replace the current plan?"))) return; if(plan()) H.save("ihsan_runplan", null); planSheet(); };
  if(q("#rnPlanAll")) q("#rnPlanAll").onclick = planSheet;
  if(q("#rnMan")) q("#rnMan").onclick = function(){ manual(t); };
  if(q("#rnHeat")) q("#rnHeat").onclick = function(){ heat(t); };
  box.querySelectorAll("[data-rpmv]").forEach(function(b){ b.onclick = function(){ move(b.getAttribute("data-rpmv")); C.draw(); }; });
  var sug = plan() && suggest(plan());
  if(q("#rnSugY")) q("#rnSugY").onclick = function(){ var p = plan(); p.adj = Math.round((p.adj||1)*sug.k*100)/100; p.sugT = Date.now(); savePlan(p); C.draw(); };
  if(q("#rnSugN")) q("#rnSugN").onclick = function(){ var p = plan(); p.sugT = Date.now(); savePlan(p); C.draw(); }; }
function summaryHtml(r){ var t = r.ty === "ride" ? "ride" : "run", p = plan(), s = p && sessions(p).filter(function(x){ return x.run === r.id; })[0], f = p && (p.feel||[]).filter(function(x){ return x.r === r.id; })[0];
  return (pairs(t).length || r.shoe ? '<button class="chip rnShoe" id="rnShoeR">👟 '+E(shoeLabel(r.shoe))+' ▾</button>' : '')+(r.man ? ' <span class="chip">✍️ '+(r.man === "tread" ? L2("Treadmill", "Treadmill") : L2("Tanpa GPS", "No GPS"))+'</span>' : '')+
    (s ? '<div class="rnFeel"><span class="mut small">📅 '+KIND[s.k][0]+' '+E(L2(KIND[s.k][1], KIND[s.k][2]))+' ✓ · '+L2("Rasanya?", "How did it feel?")+'</span>'+[["easy", "😌", "Mudah", "Easy"], ["ok", "🙂", "Sederhana", "OK"], ["hard", "😮‍💨", "Berat", "Hard"]].map(function(x){ return '<button class="chip'+(f && f.v === x[0] ? " on" : "")+'" data-rfeel="'+x[0]+'">'+x[1]+' '+E(L2(x[2], x[3]))+'</button>'; }).join("")+'</div>' : ''); }
function bindSummary(box, r){ var b = box.querySelector("#rnShoeR"), t = r.ty === "ride" ? "ride" : "run";
  if(b) b.onclick = function(){ pickShoe(t, r.shoe, function(id){ var l = C.runs(); l.forEach(function(x){ if(x.id === r.id) x.shoe = id === "none" ? "" : id; }); C.saveRuns(l); C.draw(); }); };
  box.querySelectorAll("[data-rfeel]").forEach(function(x){ x.onclick = function(){ feel(r.id, x.getAttribute("data-rfeel")); C.draw(); }; }); }
function onBegin(R){ R.shoe = defShoe(R.ty); }
function onFinish(rec){ shoeAfter(rec); var s = planAfter(rec); if(s) setTimeout(function(){ H.toast("📅 "+L2("Sesi pelan selesai", "Plan session done")+" ✓"); }, 600); }
window.RunPlus = {hook: hook, homeTop: shoeChip, homeHtml: homeHtml, bindHome: bindHome, summaryHtml: summaryHtml, bindSummary: bindSummary, onBegin: onBegin, onFinish: onFinish, liveExtra: liveExtra, liveTick: liveTick, estimates: estimates, shareHere: shareHere,
  _: {makePlan: makePlan, sessions: sessions, stepAt: stepAt, suggest: suggest, move: move}};
})();
