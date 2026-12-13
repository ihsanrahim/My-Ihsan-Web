/* My Ihsan 0.8.24 — Guru & Ibu Bapa phases 2–7 (owner: "Finish all phases"): the engines behind the templates in presets.js.
   Terms (#18), report card PDF + Ulasan (#28, #55), class grid + CSV (#30), psychometric screening (#49), drop-out risk (#50), SPBT loans (#58),
   weekly update (#74), funder KPIs (#83), term analytics heat-map (#100), template builder + AI scan (§6.3–6.4), timetable / takwim / birthdays (§9),
   Simpanan folders + keepsake book (§10), handover, year-end rollover, letters, child-protection steps.
   window.GuruMore.init(ctx) is called by guru.js with its helpers; every screen here is a sheet (H.showSheet) or paints into a body element. ES5. */
window.GuruMore = (function(){
var X = null;   // ctx from guru.js: H, L, tx, E, T, db, sv, cls, ymd, uid, tpl(id), tplsFor, comment, good, summary, sendToParents, stOf, GV, sealFor, draw, VIS
function init(c){ X = c; return api; }
function L(a, b){ return X.L(a, b); }
function E(s){ return X.E(s); }
function q(el, s, fn){ el.querySelectorAll(s).forEach(function(b){ b.onclick = function(e){ fn(b, e); }; }); }
function dd(s){ return new Date(String(s).slice(0, 10) + "T00:00:00"); }
function days(a, b){ return Math.round((dd(b) - dd(a)) / 864e5); }
function share(text){ var H = X.H; if(H.N && H.N.shareText) H.N.shareText(text); else { try{ navigator.clipboard.writeText(text); }catch(e){} H.toast(L("Disalin", "Copied")); } }
function csvCell(v){ v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function saveText(name, text, mime){ var H = X.H; try{ if(window.Native && H.N && H.N.saveFile){ H.N.saveFile(name, text); return; } }catch(e){}
  try{ var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], {type: mime || "text/csv"})); a.download = name; document.body.appendChild(a); a.click(); a.remove(); H.toast("💾 " + name); }catch(e){ share(text); } }

// ---------- terms (#18, §6.1) ----------
function termsOf(d, c){ var t = (d.terms || {})[c.id]; if(t && t.length) return t; var y = new Date().getFullYear();
  return [{n: L("Penggal 1", "Term 1"), a: y + "-01-01", b: y + "-06-30"}, {n: L("Penggal 2", "Term 2"), a: y + "-07-01", b: y + "-12-31"}]; }
function termNow(d, c, day){ day = day || X.ymd(); var T0 = termsOf(d, c); return T0.filter(function(t){ return t.a <= day && t.b >= day; })[0] || T0[T0.length - 1]; }
function termsSheet(c){ var d = X.db(), T0 = JSON.parse(JSON.stringify(termsOf(d, c))), y = new Date().getFullYear();
  var plan = function(k){ if(k === "q") T0 = [1, 2, 3, 4].map(function(i){ var a = new Date(y, (i - 1) * 3, 1), b = new Date(y, i * 3, 0); return {n: L("Suku ", "Quarter ") + i, a: X.ymd(a), b: X.ymd(b)}; });
    else if(k === "h") T0 = [{n: L("Penggal 1", "Term 1"), a: y + "-01-01", b: y + "-06-30"}, {n: L("Penggal 2", "Term 2"), a: y + "-07-01", b: y + "-12-31"}];
    else if(k === "m") T0 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function(i){ return {n: new Date(y, i, 1).toLocaleDateString(L("ms-MY", "en-GB"), {month: "long"}), a: X.ymd(new Date(y, i, 1)), b: X.ymd(new Date(y, i + 1, 0))}; }); paint(); };
  var ov = X.H.showSheet("📅 " + L("Penggal & pentaksiran", "Terms & assessment"), '<div id="gmT"></div>'), B = ov.querySelector("#gmT");
  var paint = function(){ B.innerHTML = '<div class="chips"><button class="chip" data-pl="q">' + L("Suku tahun (4)", "Quarterly (4)") + '</button><button class="chip" data-pl="h">' + L("Separuh tahun (2)", "Half-yearly (2)") + '</button><button class="chip" data-pl="m">' + L("Bulanan (tuisyen)", "Monthly (tuition)") + '</button></div>' +
      T0.map(function(t, i){ return '<div class="gmTerm"><input class="rin" data-tn="' + i + '" value="' + E(t.n) + '" maxlength="30"><input class="rin" type="date" data-ta="' + i + '" value="' + E(t.a) + '"><input class="rin" type="date" data-tb="' + i + '" value="' + E(t.b) + '"><button class="chip" data-tx="' + i + '">✕</button></div>'; }).join("") +
      '<button class="chip" id="gmTAdd">＋ ' + L("Tambah penggal", "Add a term") + '</button><div class="mut tiny" style="margin:6px 0">' + L("Semak tarikh dengan takwim sekolah anda. Kad laporan dan analitik menggunakan penggal ini.", "Check the dates against your school's takwim. Report cards and analytics use these terms.") + '</div><button class="btn gold full" id="gmTOk">' + L("Simpan", "Save") + '</button>';
    q(B, "[data-pl]", function(b){ plan(b.getAttribute("data-pl")); });
    B.querySelectorAll("input").forEach(function(x){ x.onchange = function(){ var k = x.getAttribute("data-tn") != null ? ["n", "data-tn"] : x.getAttribute("data-ta") != null ? ["a", "data-ta"] : ["b", "data-tb"]; T0[+x.getAttribute(k[1])][k[0]] = x.value; }; });
    q(B, "[data-tx]", function(b){ T0.splice(+b.getAttribute("data-tx"), 1); paint(); });
    B.querySelector("#gmTAdd").onclick = function(){ var last = T0[T0.length - 1]; T0.push({n: L("Penggal ", "Term ") + (T0.length + 1), a: last ? last.b : X.ymd(), b: last ? last.b : X.ymd()}); paint(); };
    B.querySelector("#gmTOk").onclick = function(){ var d2 = X.db(); d2.terms = d2.terms || {}; d2.terms[c.id] = T0.filter(function(t){ return t.n && t.a && t.b; }); X.sv(d2); X.H.closeOverlay(); X.H.toast("✅ " + L("Penggal disimpan", "Terms saved")); }; };
  paint(); }

// ---------- scores: the latest record per pupil and template, and the average "good" of it ----------
function recScore(r){ var t = X.tpl(r.tpl); if(!t || t.nc || t.vis === "m") return null; var s = 0, n = 0; t.sec.forEach(function(sc){ sc.it.forEach(function(it){ var v = r.vals ? r.vals[it.id] : null; if(it.k === "tick" && v == null) v = false; var g = X.good(it, v); if(g != null){ s += g; n++; } }); }); return n ? s / n : null; }
function latest(d, c, pid, tid, a, b){ var R = d.recs.filter(function(r){ return r.cid === c.id && r.pid === pid && r.tpl === tid && (!a || (r.day >= a && r.day <= b)); }); R.sort(function(x, y){ return x.at - y.at; }); return R[R.length - 1] || null; }
function attStats(d, c, pid, a, b){ var A = d.att[c.id] || {}, n = 0, p = 0, late = 0, ab = 0; Object.keys(A).forEach(function(day){ if(a && (day < a || day > b)) return; var s = (A[day][pid] || {}).s; if(!s) return; n++; if(s === "p" || s === "l") p++; if(s === "l") late++; if(s === "a") ab++; }); return {n: n, p: p, late: late, ab: ab, pct: n ? Math.round(p * 100 / n) : null}; }
function col(g){ return g == null ? "transparent" : g >= 0.66 ? "rgba(46,160,90,.35)" : g >= 0.5 ? "rgba(230,180,40,.4)" : "rgba(220,70,60,.35)"; }

// ---------- term analytics heat-map + intervention list + CSV (#100, #30) ----------
function analytics(c){ var d = X.db(), tm = termNow(d, c), T0 = X.tplsFor(c).filter(function(t){ return t.sc !== "c" && t.sc !== "me"; }), rows = [];
  c.pupils.forEach(function(p){ var cells = T0.map(function(t){ var r = latest(d, c, p.id, t.id, tm.a, tm.b); return r ? recScore(r) : null; }), got = cells.filter(function(x){ return x != null; }), avg = got.length ? got.reduce(function(a, b){ return a + b; }, 0) / got.length : null; rows.push({p: p, cells: cells, avg: avg, att: attStats(d, c, p.id, tm.a, tm.b)}); });
  var used = T0.map(function(t, i){ return rows.some(function(r){ return r.cells[i] != null; }); }), TU = T0.filter(function(t, i){ return used[i]; });
  var low = rows.filter(function(r){ return r.avg != null && r.avg < 0.5; }).sort(function(a, b){ return a.avg - b.avg; });
  var ov = X.H.showSheet("📊 " + L("Analitik penggal", "Term analytics") + " · " + E(tm.n), '<div class="mut tiny">' + E(tm.a) + ' – ' + E(tm.b) + ' · ' + L("rekod terkini setiap murid; 🟢 kuat, 🟡 sederhana, 🔴 perlu bantuan", "each pupil's latest record; 🟢 strong, 🟡 middling, 🔴 needs help") + '</div>' +
    (TU.length ? '<div class="gmHeat"><table><tr><th></th>' + TU.map(function(t){ return '<th title="' + E(X.tx(t.n)) + '">' + t.ic + '</th>'; }).join("") + '<th>✅%</th></tr>' + rows.map(function(r){ return '<tr><td>' + E(r.p.n) + '</td>' + T0.map(function(t, i){ if(!used[i]) return ""; var g = r.cells[i]; return '<td style="background:' + col(g) + '">' + (g == null ? "·" : Math.round(g * 100)) + '</td>'; }).join("") + '<td>' + (r.att.pct == null ? "·" : r.att.pct) + '</td></tr>'; }).join("") + '</table></div>' : '<div class="card mut small">' + L("Belum ada rekod dalam penggal ini.", "No records in this term yet.") + '</div>') +
    '<div class="snl">🆘 ' + L("Senarai intervensi", "Intervention list") + ' · ' + low.length + '</div>' + (low.length ? low.map(function(r){ return '<div class="guRec"><b>' + E(r.p.n) + '</b> · ' + Math.round(r.avg * 100) + '%</div>'; }).join("") : '<div class="mut small">' + L("Tiada murid di bawah 50%.", "No pupil below 50%.") + '</div>') +
    '<div class="btns" style="margin-top:10px"><button class="btn alt" id="gmCsv">⬇️ CSV</button><button class="btn alt" id="gmTerm">📅 ' + L("Penggal", "Terms") + '</button></div>');
  ov.querySelector("#gmCsv").onclick = function(){ var head = [L("Murid", "Pupil")].concat(TU.map(function(t){ return X.tx(t.n); })).concat([L("Kehadiran %", "Attendance %")]);
    var lines = [head.map(csvCell).join(",")].concat(rows.map(function(r){ return [r.p.n].concat(T0.map(function(t, i){ return used[i] ? (r.cells[i] == null ? "" : Math.round(r.cells[i] * 100)) : null; }).filter(function(x){ return x !== null; })).concat([r.att.pct == null ? "" : r.att.pct]).map(csvCell).join(","); }));
    saveText(c.name.replace(/\W+/g, "_") + "_" + tm.n.replace(/\W+/g, "_") + ".csv", lines.join("\n")); };
  ov.querySelector("#gmTerm").onclick = function(){ termsSheet(c); }; }
// #30: the PBD grid of one subject: pupils × learning standards, latest TP
function pbdGrid(c){ var d = X.db(), R = d.recs.filter(function(r){ return r.cid === c.id && r.tpl === "pbd" && r.vals; }), std = {}, M = {};
  R.sort(function(a, b){ return a.at - b.at; }).forEach(function(r){ var k = (r.vals.sub || "") + " " + (r.vals.std || ""); k = k.trim() || "?"; std[k] = 1; M[r.pid + "|" + k] = r.vals.tp; });
  var S0 = Object.keys(std).sort();
  var ov = X.H.showSheet("📊 " + L("Grid PBD kelas", "Class PBD grid"), (S0.length ? '<div class="gmHeat"><table><tr><th></th>' + S0.map(function(s){ return '<th>' + E(s) + '</th>'; }).join("") + '</tr>' + c.pupils.map(function(p){ return '<tr><td>' + E(p.n) + '</td>' + S0.map(function(s){ var v = M[p.id + "|" + s]; return '<td style="background:' + col(v == null ? null : (v + 1) / 6) + '">' + (v == null ? "·" : "TP" + (v + 1)) + '</td>'; }).join("") + '</tr>'; }).join("") + '</table></div>' : '<div class="mut small">' + L("Belum ada rekod PBD. Buka Nilai › PBD.", "No PBD records yet. Open Assess › PBD.") + '</div>') +
    '<div class="mut tiny" style="margin:6px 0">' + L("CSV untuk dimasukkan ke sistem rasmi (cth. SAPS / IDME) secara manual. App ini tidak menyambung ke sistem KPM.", "CSV to key into the official systems (e.g. SAPS / IDME) by hand. This app does not connect to KPM systems.") + '</div><button class="btn alt full" id="gmPC">⬇️ CSV</button>');
  ov.querySelector("#gmPC").onclick = function(){ saveText("PBD_" + c.name.replace(/\W+/g, "_") + ".csv", [[L("Murid", "Pupil")].concat(S0).map(csvCell).join(",")].concat(c.pupils.map(function(p){ return [p.n].concat(S0.map(function(s){ var v = M[p.id + "|" + s]; return v == null ? "" : "TP" + (v + 1); })).map(csvCell).join(","); })).join("\n")); }; }

// ---------- drop-out risk (#50): attendance, lateness, low scores, welfare and discipline records ----------
function riskOf(d, c, p){ var since = X.ymd(new Date(Date.now() - 30 * 864e5)), a = attStats(d, c, p.id, since, X.ymd()), why = [], s = 0;
  if(a.n >= 5 && a.ab / a.n >= 0.2){ s += 2; why.push(L("tidak hadir ", "absent ") + Math.round(a.ab * 100 / a.n) + "%"); }
  if(a.late >= 4){ s += 1; why.push(L("lewat ", "late ") + a.late + "×"); }
  var R = d.recs.filter(function(r){ return r.cid === c.id && r.pid === p.id && r.day >= since; });
  if(R.some(function(r){ return r.tpl === "welfare"; })){ s += 1; why.push(L("keperluan kebajikan", "welfare needs")); }
  var dis = R.filter(function(r){ return r.tpl === "disc"; }).length; if(dis){ s += dis > 1 ? 2 : 1; why.push(L("insiden disiplin ", "discipline incidents ") + dis); }
  var sc = R.map(recScore).filter(function(x){ return x != null; }); if(sc.length >= 3 && sc.reduce(function(x, y){ return x + y; }, 0) / sc.length < 0.4){ s += 1; why.push(L("markah rendah", "low scores")); }
  return {s: s, why: why}; }
function risk(c){ var d = X.db(), L0 = c.pupils.map(function(p){ var r = riskOf(d, c, p); r.p = p; return r; }).filter(function(r){ return r.s >= 2; }).sort(function(a, b){ return b.s - a.s; });
  X.H.showSheet("⚠️ " + L("Risiko keciciran (30 hari)", "Drop-out risk (30 days)"), '<div class="mut tiny">🔒 ' + L("Untuk guru sahaja. Ini tanda awal untuk bertanya khabar, bukan label.", "For the teacher only. This is an early sign to check in, not a label.") + '</div>' +
    (L0.length ? L0.map(function(r){ return '<div class="guRec"><b>' + (r.s >= 4 ? "🔴" : "🟡") + ' ' + E(r.p.n) + '</b><div class="small">' + E(r.why.join(" · ")) + '</div></div>'; }).join("") : '<div class="card mut small">✅ ' + L("Tiada murid berisiko dalam 30 hari ini.", "No pupil at risk in the last 30 days.") + '</div>')); }

// ---------- funder KPIs (#83): counts only, no names ----------
function kpi(c){ var d = X.db(), y = String(new Date().getFullYear()), A = d.att[c.id] || {}, sess = Object.keys(A).filter(function(k){ return k.slice(0, 4) === y; }), pres = 0, tot = 0;
  sess.forEach(function(k){ Object.keys(A[k]).forEach(function(pid){ tot++; var s = A[k][pid].s; if(s === "p" || s === "l") pres++; }); });
  var lit = c.pupils.map(function(p){ var R = d.recs.filter(function(r){ return r.cid === c.id && r.pid === p.id && r.tpl === "lit" && r.vals && r.vals.lv != null; }).sort(function(a, b){ return a.at - b.at; }); return R.length > 1 ? R[R.length - 1].vals.lv - R[0].vals.lv : null; }).filter(function(x){ return x != null; });
  var vol = d.recs.filter(function(r){ return r.cid === c.id && r.tpl === "vol" && r.day.slice(0, 4) === y; }).reduce(function(s, r){ return s + (+(r.vals || {}).h || 0); }, 0);
  var txt = "📊 " + c.name + " · " + y + "\n" + L("Penerima: ", "Beneficiaries: ") + c.pupils.length + "\n" + L("Sesi: ", "Sessions: ") + sess.length + "\n" + L("Kehadiran purata: ", "Average attendance: ") + (tot ? Math.round(pres * 100 / tot) : 0) + "%\n" +
    L("Literasi: ", "Literacy: ") + lit.filter(function(x){ return x > 0; }).length + "/" + lit.length + L(" naik tahap (pra → pasca)", " moved up a level (pre → post)") + "\n" + L("Jam sukarelawan: ", "Volunteer hours: ") + vol;
  var ov = X.H.showSheet("📈 " + L("KPI untuk penaja", "KPIs for funders"), '<div class="mut tiny">' + L("Tanpa nama: angka sahaja, selamat dikongsi.", "Anonymised: numbers only, safe to share.") + '</div><pre class="gmPre">' + E(txt) + '</pre><button class="btn gold full" id="gmK">📤 ' + L("Kongsi", "Share") + '</button>');
  ov.querySelector("#gmK").onclick = function(){ share(txt); }; }

// ---------- weekly update to parents (#74) ----------
function weekly(c){ var d = X.db(), since = X.ymd(new Date(Date.now() - 7 * 864e5)), n = 0, sent = 0;
  c.pupils.forEach(function(p){ var R = d.recs.filter(function(r){ return r.cid === c.id && r.pid === p.id && r.day >= since && r.vis === "p"; }); if(!R.length) return; n++;
    var a = attStats(d, c, p.id, since, X.ymd()), txt = R.map(function(r){ var t = X.tpl(r.tpl); return "• " + (t ? t.ic + " " + X.tx(t.n) : "") + ": " + (r.note || ""); }).join("\n") + (a.n ? "\n✅ " + L("Hadir ", "Present ") + a.p + "/" + a.n : "");
    if(X.sendToParents(c, p, "🗓️ " + L("Kemas kini minggu ini", "This week's update"), txt)) sent++; });
  X.H.toast(n ? "📤 " + sent + "/" + n + L(" kemas kini dihantar", " updates sent") : L("Tiada rekod untuk ibu bapa minggu ini", "No parent-visible records this week")); }

// ---------- psychometric screening (#49, spec §8.4) ----------
function psych(c, p){ var Q = window.GURU_PSY || [], rev = window.GURU_PSY_REV || [], ans = {}, consent = false;
  var ov = X.H.showSheet("🧠 " + L("Semakan kesejahteraan", "Wellbeing check") + " · " + E(p.n), '<div id="gmPs"></div>'), B = ov.querySelector("#gmPs");
  var paint = function(){ var done = Q.every(function(x, i){ return ans[i] != null; }), sc = 0; Q.forEach(function(x, i){ var v = ans[i]; if(v == null) return; sc += rev.indexOf(i) >= 0 ? 3 - v : v; });
    B.innerHTML = '<div class="card guNote small">⚠️ ' + L("Saringan, bukan diagnosis. Soalan ini ditulis untuk app ini; ia bukan ujian rasmi yang diterbitkan. Keputusan 🔒 untuk guru dan kaunselor sahaja.", "Screening, not a diagnosis. These questions were written for this app; they are not a published test. Results are 🔒 for the teacher and counsellor only.") + '</div>' +
      '<button class="guTk' + (consent ? " on" : "") + '" id="gmPC">' + (consent ? "☑" : "☐") + ' ' + L("Ibu bapa sudah memberi kebenaran (dan murid bersetuju)", "A parent has given consent (and the pupil agrees)") + '</button>' +
      (consent ? Q.map(function(x, i){ return '<div class="guCh"><span>' + E(X.tx(x)) + '</span><div class="chips">' + ["😀", "🙂", "😐", "😟"].map(function(f, k){ return '<button class="chip' + (ans[i] === k ? " on" : "") + '" data-pa="' + i + '|' + k + '">' + f + '</button>'; }).join("") + '</div></div>'; }).join("") : '') +
      (consent && done ? '<div class="card' + (sc >= 8 ? " guNote" : "") + '"><b>' + L("Skor kebimbangan: ", "Concern score: ") + sc + ' / ' + Q.length * 3 + '</b>' + (sc >= 8 ? '<div class="small">' + L("Skor tinggi: rujuk kaunselor sekolah. Talian bantuan: Talian Kasih 15999 (KPWKM), Befrienders KL 03-7627 2929. Sila sahkan nombor sebelum memberi.", "High score: refer to the school counsellor. Helplines: Talian Kasih 15999 (KPWKM), Befrienders KL 03-7627 2929. Please check the numbers before giving them out.") + '</div>' : '<div class="small">' + L("Tiada tanda membimbangkan.", "No worrying signs.") + '</div>') + '</div><button class="btn gold full" id="gmPOk">🔒 ' + L("Simpan (saya sahaja)", "Save (only me)") + '</button>' : '');
    var cb = B.querySelector("#gmPC"); cb.onclick = function(){ consent = !consent; paint(); };
    q(B, "[data-pa]", function(b){ var a = b.getAttribute("data-pa").split("|"); ans[+a[0]] = +a[1]; paint(); });
    var ok = B.querySelector("#gmPOk"); if(ok) ok.onclick = function(){ var d = X.db(); d.recs.push({id: X.uid("r"), cid: c.id, pid: p.id, tpl: "psy", day: X.ymd(), vals: {ans: ans, score: sc}, note: L("Saringan kesejahteraan: skor ", "Wellbeing screening: score ") + sc + "/" + Q.length * 3, vis: "m", at: Date.now()}); X.sv(d); X.H.closeOverlay(); X.H.toast("🔒 " + L("Disimpan", "Saved")); }; };
  paint(); }

// ---------- SPBT textbook loans (#58) ----------
function spbt(c){ var d = X.db(); d.spbt = d.spbt || {}; var list = d.spbt[c.id] = d.spbt[c.id] || [];
  var ov = X.H.showSheet("📚 " + L("Pinjaman buku teks SPBT", "SPBT textbook loans"), '<div id="gmSb"></div>'), B = ov.querySelector("#gmSb");
  var paint = function(){ var out = list.filter(function(x){ return !x.back; });
    B.innerHTML = '<div class="f2"><select class="rin" id="gmSP">' + c.pupils.map(function(p){ return '<option value="' + p.id + '">' + E(p.n) + '</option>'; }).join("") + '</select><input class="rin" id="gmSB" maxlength="60" placeholder="' + E(L("Tajuk buku", "Book title")) + '"></div><div class="f2"><input class="rin" id="gmSC" maxlength="30" placeholder="' + E(L("No. siri / kod bar", "Serial / barcode")) + '"><button class="chip" id="gmSS">📷 ' + L("Imbas", "Scan") + '</button></div><button class="btn gold full" id="gmSA">＋ ' + L("Pinjamkan", "Lend") + '</button>' +
      '<div class="snl">' + L("Belum dipulangkan", "Not returned") + ' · ' + out.length + '</div>' + out.map(function(x){ var p = c.pupils.filter(function(y){ return y.id === x.pid; })[0]; return '<div class="guRec"><b>' + E(p ? p.n : "?") + '</b> · ' + E(x.b) + ' <small>' + E(x.code || "") + ' · ' + E(x.out) + '</small><button class="chip" data-sr="' + x.id + '">↩ ' + L("Pulang", "Returned") + '</button></div>'; }).join("") +
      '<div class="mut tiny">' + L("Dipulangkan: ", "Returned: ") + list.filter(function(x){ return x.back; }).length + '</div>';
    B.querySelector("#gmSA").onclick = function(){ var b = B.querySelector("#gmSB").value.trim(); if(!b){ X.H.toast(L("Isi tajuk buku", "Fill in the book title")); return; } list.push({id: X.uid("b"), pid: B.querySelector("#gmSP").value, b: b.slice(0, 60), code: B.querySelector("#gmSC").value.trim().slice(0, 30), out: X.ymd()}); var d2 = X.db(); d2.spbt = d2.spbt || {}; d2.spbt[c.id] = list; X.sv(d2); paint(); };
    B.querySelector("#gmSS").onclick = function(){ var go = function(){ window.HalalBarcode.scan(function(code){ if(code){ var i = B.querySelector("#gmSC"); if(i) i.value = String(code).slice(0, 30); } }); }; if(window.HalalBarcode) go(); else if(X.H.loadJs) X.H.loadJs(["halal/barcode.js"], go, function(){ X.H.toast(L("Pengimbas tidak dapat dimuatkan", "The scanner could not load")); }); };
    q(B, "[data-sr]", function(b){ var x = list.filter(function(y){ return y.id === b.getAttribute("data-sr"); })[0]; if(x) x.back = X.ymd(); var d2 = X.db(); d2.spbt = d2.spbt || {}; d2.spbt[c.id] = list; X.sv(d2); paint(); }); };
  paint(); }

// ---------- counters: fees, package, make-up, points, CPD hours ----------
function counters(d, c, pid){ var R = d.recs.filter(function(r){ return r.cid === c.id && r.pid === pid; }), o = {pts: 0, pkg: 0, mk: 0, fee: ""};
  R.sort(function(a, b){ return a.at - b.at; }).forEach(function(r){ var v = r.vals || {}; if(r.tpl === "merit" || r.tpl === "house") o.pts += +v.pt || 0; if(r.tpl === "sess"){ o.pkg += +v.buy || 0; if(v.used) o.pkg -= 1; } if(r.tpl === "makeup") o.mk += +v.owe || 0; if(r.tpl === "fee" && v.st != null){ var t = X.tpl("fee"), opt = t.sec[0].it[2].o[v.st]; o.fee = (v.m ? v.m + ": " : "") + X.tx(opt); } }); return o; }
function cpdHours(d, y){ y = y || String(new Date().getFullYear()); return d.recs.filter(function(r){ return r.tpl === "cpd" && r.day.slice(0, 4) === y; }).reduce(function(s, r){ return s + (+(r.vals || {}).h || 0); }, 0); }

// ---------- photos of a pupil (Simpanan, §10) ----------
function photosOf(d, pid){ var out = []; d.recs.forEach(function(r){ if(r.pid !== pid || !r.vals) return; var t = X.tpl(r.tpl); if(!t) return; t.sec.forEach(function(s){ s.it.forEach(function(it){ var v = r.vals[it.id]; if(it.k === "photo" && v) out.push({id: v, day: r.day, folder: r.folder || folderOf(t), t: t, rec: r}); }); }); }); return out.sort(function(a, b){ return a.day < b.day ? 1 : -1; }); }
var FOLDERS = [["art", "🎨", "Seni", "Art"], ["write", "✍️", "Tulisan", "Writing"], ["rep", "📄", "Laporan", "Reports"], ["cert", "🏅", "Sijil", "Certificates"], ["event", "🎉", "Acara", "Events"], ["med", "🩺", "Perubatan", "Medical"], ["day", "📸", "Harian", "Daily"]];
function folderOf(t){ return {grip: "write", incident: "med", cpd: "cert", port: "art", pod: "day"}[t.id] || "day"; }
function thumbOf(id){ if(/^data:image\//.test(id)) return id; try{ return window.Att ? (Att.thumb(id) || "") : ""; }catch(e){ return ""; } }
function viewPic(id){ if(/^data:image\//.test(id)){ X.H.showSheet("🖼", '<img src="' + id + '" style="width:100%;border-radius:10px">'); return; } try{ if(window.Att) Att.view(id); }catch(e){} }
function simpanan(el, c, p){ var d = X.db(), P0 = photosOf(d, p.id), y = String(new Date().getFullYear()), cur = "";
  var paint = function(){ var list = P0.filter(function(x){ return !cur || x.folder === cur; });
    el.innerHTML = '<div class="chips"><button class="chip' + (!cur ? " on" : "") + '" data-fo="">' + L("Semua", "All") + ' · ' + P0.length + '</button>' + FOLDERS.map(function(f){ var n = P0.filter(function(x){ return x.folder === f[0]; }).length; return n ? '<button class="chip' + (cur === f[0] ? " on" : "") + '" data-fo="' + f[0] + '">' + f[1] + ' ' + E(L(f[2], f[3])) + ' · ' + n + '</button>' : ""; }).join("") + '</div>' +
      (list.length ? '<div class="gmGal">' + list.map(function(x, i){ var t = thumbOf(x.id); return '<button data-pv="' + i + '">' + (t ? '<img src="' + t + '" alt="">' : '<span>🖼</span>') + '<small>' + E(x.day.slice(5)) + '</small></button>'; }).join("") + '</div>' : '<div class="mut small">' + L("Belum ada gambar. Gambar dalam rekod (📷) disimpan di sini.", "No photos yet. Photos in records (📷) are kept here.") + '</div>') +
      '<button class="btn alt full" id="gmKB" style="margin-top:8px">📕 ' + L("Buku kenangan ", "Keepsake book ") + y + ' (PDF)</button>';
    q(el, "[data-fo]", function(b){ cur = b.getAttribute("data-fo"); paint(); });
    q(el, "[data-pv]", function(b){ viewPic(list[+b.getAttribute("data-pv")].id); });
    el.querySelector("#gmKB").onclick = function(){ keepsake(c, p); }; };
  paint(); }

// ---------- PDF pages on canvas (A4, 210 × 297 mm at 5 px/mm) ----------
var PW = 1050, PH = 1485;
function page(){ var cv = document.createElement("canvas"); cv.width = PW; cv.height = PH; var g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, PW, PH); g.fillStyle = "#13202b"; g.textBaseline = "top"; return {cv: cv, g: g, y: 70}; }
function wrap(g, text, x, y, w, lh){ String(text || "").split("\n").forEach(function(par){ var line = ""; par.split(" ").forEach(function(wd){ var t = line ? line + " " + wd : wd; if(g.measureText(t).width > w && line){ g.fillText(line, x, y); y += lh; line = wd; } else line = t; }); g.fillText(line, x, y); y += lh; }); return y; }
function header(P, title, sub){ var g = P.g; g.fillStyle = "#0f5a4a"; g.fillRect(0, 0, PW, 12); g.fillStyle = "#13202b"; g.font = "bold 40px sans-serif"; g.fillText(title, 70, P.y); P.y += 54; g.font = "24px sans-serif"; g.fillStyle = "#4a5a66"; g.fillText(sub, 70, P.y); P.y += 46; g.fillStyle = "#c9a227"; g.fillRect(70, P.y, PW - 140, 3); P.y += 24; g.fillStyle = "#13202b"; }
function pdfOut(pages, name, text){ var H = X.H; try{ var b64 = H.canvasPdf(pages.map(function(P){ return P.cv; }), 210, 297); if(H.sharePdf) H.sharePdf(name, b64, text); return b64; }catch(e){ H.toast(L("PDF gagal: ", "PDF failed: ") + e.message); return ""; } }
// Ulasan Guru Kelas (#55) for a term: strengths + next steps from the term's latest records, in the chosen tone and language
function ulasan(d, c, p, tm, tone, lg){ var vals = {}, items = [], T0 = X.tplsFor(c).filter(function(t){ return t.sc !== "c" && t.sc !== "me" && t.vis !== "m"; });
  T0.forEach(function(t){ var r = latest(d, c, p.id, t.id, tm.a, tm.b); if(!r || !r.vals || t.nc) return; t.sec.forEach(function(s){ s.it.forEach(function(it){ if(["tick", "choice", "scale"].indexOf(it.k) < 0) return; var k = t.id + "_" + it.id; vals[k] = r.vals[it.id]; if(it.k === "tick" && vals[k] == null) vals[k] = false; items.push({id: k, l: it.l, k: it.k, o: it.o}); }); }); });
  if(!items.length) return lg === "en" ? p.n + " has settled in well this term. Keep up the effort." : p.n + " telah menyesuaikan diri dengan baik penggal ini. Teruskan usaha.";
  return X.comment({sec: [{it: items}]}, vals, p.n, tone, lg); }
function reportCard(c, p){ var d = X.db(), T0 = termsOf(d, c), tm = termNow(d, c), tone = d.tone || "formal", lg = d.lang || (X.en() ? "en" : "ms");
  var ov = X.H.showSheet("📄 " + L("Kad laporan", "Report card") + " · " + E(p.n), '<div id="gmRc"></div>'), B = ov.querySelector("#gmRc");
  var paint = function(){ var txt = ulasan(d, c, p, tm, tone, lg);
    B.innerHTML = '<select class="rin" id="gmRT" style="width:100%">' + T0.map(function(t, i){ return '<option value="' + i + '"' + (t.n === tm.n ? " selected" : "") + '>' + E(t.n) + ' (' + E(t.a) + ' – ' + E(t.b) + ')</option>'; }).join("") + '</select>' +
      '<div class="chips" style="margin:6px 0"><button class="chip' + (tone === "formal" ? " on" : "") + '" data-rt="formal">' + L("Rasmi", "Formal") + '</button><button class="chip' + (tone === "warm" ? " on" : "") + '" data-rt="warm">' + L("Mesra", "Warm") + '</button><button class="chip' + (lg === "ms" ? " on" : "") + '" data-rl="ms">BM</button><button class="chip' + (lg === "en" ? " on" : "") + '" data-rl="en">EN</button></div>' +
      '<div class="snl">' + L("Ulasan guru kelas", "Class teacher's comment") + '</div><textarea class="rin" id="gmRU" rows="4" style="width:100%">' + E(txt) + '</textarea>' +
      '<div class="btns" style="margin-top:8px"><button class="btn alt" id="gmRP">📄 PDF</button><button class="btn gold" id="gmRS">👪 ' + L("Hantar kepada ibu bapa", "Send to parents") + '</button></div><div class="mut tiny">' + L("Ibu bapa menerima ringkasan untuk anak mereka sahaja dan menandakan ✔ diterima. Rekod 🔒 tidak dimasukkan.", "Parents get only their own child's summary and tick ✔ received. 🔒 records are left out.") + '</div>';
    B.querySelector("#gmRT").onchange = function(){ tm = T0[+this.value]; paint(); };
    q(B, "[data-rt]", function(b){ tone = b.getAttribute("data-rt"); paint(); }); q(B, "[data-rl]", function(b){ lg = b.getAttribute("data-rl"); paint(); });
    B.querySelector("#gmRP").onclick = function(){ pdfOut([rcPage(d, c, p, tm, B.querySelector("#gmRU").value, lg)], "Laporan_" + p.n.replace(/\W+/g, "_") + ".pdf", p.n + " · " + tm.n); };
    B.querySelector("#gmRS").onclick = function(){ var t = rcText(d, c, p, tm, B.querySelector("#gmRU").value, lg); var rid = X.uid("rc"); if(X.sendToParents(c, p, "📄 " + (lg === "en" ? "Report card · " : "Kad laporan · ") + tm.n, t, rid)){ var d2 = X.db(); d2.recs.push({id: rid, cid: c.id, pid: p.id, tpl: "rc", day: X.ymd(), vals: {term: tm.n}, note: t, vis: "p", at: Date.now()}); X.sv(d2); X.H.toast("📤 " + L("Dihantar", "Sent")); } else X.H.toast(L("Pautkan ibu bapa murid ini dahulu (profil › Ibu bapa)", "Link this pupil's parents first (profile › Parents)")); }; };
  paint(); }
function rcLines(d, c, p, tm, lg){ var out = [], T0 = X.tplsFor(c).filter(function(t){ return t.sc !== "c" && t.sc !== "me" && t.vis !== "m"; });
  T0.forEach(function(t){ var r = latest(d, c, p.id, t.id, tm.a, tm.b); if(!r) return; var g = recScore(r); out.push({n: (lg === "en" ? t.n.en : t.n.ms), ic: t.ic, g: g, s: X.summary(t, r.vals || {}, lg)}); }); return out; }
function rcText(d, c, p, tm, u, lg){ var a = attStats(d, c, p.id, tm.a, tm.b); return rcLines(d, c, p, tm, lg).map(function(x){ return "• " + x.ic + " " + x.n + (x.g != null ? ": " + (x.g >= 0.66 ? "🟢" : x.g >= 0.5 ? "🟡" : "🔴") : "") + (x.s ? " " + x.s : ""); }).join("\n") + (a.n ? "\n✅ " + (lg === "en" ? "Attendance " : "Kehadiran ") + a.pct + "%" : "") + "\n\n" + u; }
function rcPage(d, c, p, tm, u, lg){ var P = page(), g = P.g, a = attStats(d, c, p.id, tm.a, tm.b), en = lg === "en";
  header(P, (en ? "Report card · " : "Kad laporan · ") + tm.n, c.name + " · " + p.n + " · " + tm.a + " – " + tm.b);
  g.font = "26px sans-serif"; rcLines(d, c, p, tm, lg).slice(0, 18).forEach(function(x){ if(P.y > PH - 420) return; g.fillStyle = x.g == null ? "#ccc" : x.g >= 0.66 ? "#2e9e5a" : x.g >= 0.5 ? "#e0b020" : "#d9534f"; g.beginPath(); g.arc(84, P.y + 14, 10, 0, 7); g.fill(); g.fillStyle = "#13202b"; g.font = "bold 26px sans-serif"; g.fillText(x.n, 108, P.y); P.y += 34; if(x.s){ g.font = "22px sans-serif"; g.fillStyle = "#4a5a66"; P.y = wrap(g, x.s, 108, P.y, PW - 190, 28); } P.y += 8; });
  if(a.n){ g.font = "bold 26px sans-serif"; g.fillStyle = "#13202b"; g.fillText((en ? "Attendance: " : "Kehadiran: ") + a.p + "/" + a.n + " (" + a.pct + "%)", 70, P.y + 6); P.y += 50; }
  g.fillStyle = "#f4efe0"; var top = Math.max(P.y, PH - 400); g.fillRect(60, top, PW - 120, 250); g.fillStyle = "#13202b"; g.font = "bold 26px sans-serif"; g.fillText(en ? "Class teacher's comment" : "Ulasan guru kelas", 80, top + 18); g.font = "24px sans-serif"; wrap(g, u, 80, top + 58, PW - 170, 32);
  g.font = "22px sans-serif"; g.fillStyle = "#4a5a66"; g.fillText((en ? "Teacher: " : "Guru: ") + (c.teacher || ""), 70, PH - 110); g.fillText((en ? "Parent's signature: " : "Tandatangan ibu bapa: ") + "______________________", 560, PH - 110); g.fillText("My Ihsan · " + X.ymd(), 70, PH - 60); return P; }

// ---------- keepsake book (§10, phase 7): the year's photos, the latest report and the teacher's note ----------
function loadImg(src){ return new Promise(function(res){ if(!src){ res(null); return; } var im = new Image(); im.onload = function(){ res(im); }; im.onerror = function(){ res(null); }; im.src = src; }); }
function fullOf(id){ if(/^data:image\//.test(id)) return Promise.resolve(id); try{ if(window.Att && Att.get) return Promise.resolve(Att.get(id)).then(function(x){ return x || Att.thumb(id) || ""; }, function(){ return Att.thumb(id) || ""; }); }catch(e){} return Promise.resolve(""); }
function keepsake(c, p){ var d = X.db(), y = String(new Date().getFullYear()), P0 = photosOf(d, p.id).filter(function(x){ return x.day.slice(0, 4) === y; }).slice(0, 24), lg = d.lang || (X.en() ? "en" : "ms"), en = lg === "en";
  X.H.toast("📕 " + L("Menyediakan buku…", "Making the book…"));
  Promise.all(P0.map(function(x){ return fullOf(x.id).then(loadImg); })).then(function(imgs){ var pages = [], P = page(), g = P.g;
    g.fillStyle = "#0f5a4a"; g.fillRect(0, 0, PW, PH); g.fillStyle = "#f4efe0"; g.font = "bold 64px sans-serif"; g.textAlign = "center"; g.fillText(p.n, PW / 2, 520); g.font = "36px sans-serif"; g.fillText((en ? "My year " : "Tahunku ") + y, PW / 2, 610); g.fillText(c.name, PW / 2, 670); g.font = "26px sans-serif"; g.fillText(c.teacher || "", PW / 2, 760); g.textAlign = "left"; pages.push(P);
    var ok = imgs.map(function(im, i){ return im ? {im: im, x: P0[i]} : null; }).filter(Boolean);
    for(var i = 0; i < ok.length; i += 4){ var Q = page(); header(Q, en ? "Moments" : "Kenangan", c.name + " · " + y); ok.slice(i, i + 4).forEach(function(o, k){ var bx = 70 + (k % 2) * 470, by = Q.y + Math.floor(k / 2) * 620, bw = 440, bh = 560, s = Math.min(bw / o.im.width, (bh - 40) / o.im.height), w = o.im.width * s, h = o.im.height * s;
      Q.g.drawImage(o.im, bx + (bw - w) / 2, by, w, h); Q.g.font = "22px sans-serif"; Q.g.fillStyle = "#4a5a66"; Q.g.fillText(o.x.day + " · " + (en ? o.x.t.n.en : o.x.t.n.ms), bx, by + h + 10); }); pages.push(Q); }
    var tm = termNow(d, c); pages.push(rcPage(d, c, p, tm, ulasan(d, c, p, tm, "warm", lg), lg));
    pdfOut(pages, "Kenangan_" + p.n.replace(/\W+/g, "_") + "_" + y + ".pdf", p.n + " · " + y); }); }

// ---------- template builder + AI scan (§6.3, §6.4) ----------
var KINDS = {tick: "tick", tp3: ["scale", ["TP1", "TP2", "TP3"]], tp6: ["scale", ["TP1", "TP2", "TP3", "TP4", "TP5", "TP6"]], "5": ["scale", ["1", "2", "3", "4", "5"]], rag: ["choice", ["🔴", "🟡", "🟢"]], bss: ["choice", ["Belum", "Sedang", "Sudah"]], num: "num", text: "text", photo: "photo", date: "date", time: "time"};
function parseSpec(src){ var sec = [], cur = null, n = 0; String(src || "").split("\n").forEach(function(line){ line = line.trim(); if(!line) return;
    if(/^#/.test(line)){ cur = {n: X.T(line.replace(/^#+\s*/, ""), line.replace(/^#+\s*/, "")), it: []}; sec.push(cur); return; }
    var m = line.replace(/^[-*•]\s*/, "").match(/^(.*?)\s*\[([^\]]+)\]\s*$/), lab = (m ? m[1] : line.replace(/^[-*•]\s*/, "")).slice(0, 80), kk = m ? m[2].trim().toLowerCase() : "tick", k = KINDS[kk];
    if(!k && /\|/.test(kk)) k = ["choice", m[2].split("|").map(function(s){ return s.trim(); }).filter(Boolean)]; if(!k) k = "tick";
    if(!cur){ cur = {n: X.T("Senarai semak", "Checklist"), it: []}; sec.push(cur); }
    cur.it.push({id: "i" + (n++), l: X.T(lab, lab), k: typeof k === "string" ? k : k[0], o: typeof k === "string" ? null : k[1].map(function(s){ return X.T(s, s); })}); });
  return sec.filter(function(s){ return s.it.length; }); }
function specOf(t){ return t.sec.map(function(s){ return "# " + X.tx(s.n) + "\n" + s.it.map(function(it){ var k = it.k === "tick" ? "" : it.o ? " [" + it.o.map(function(o){ return X.tx(o); }).join("|") + "]" : " [" + it.k + "]"; return "- " + X.tx(it.l) + k; }).join("\n"); }).join("\n"); }
function builder(c, from){ var d = X.db(), base = from || null;
  var ov = X.H.showSheet("🧩 " + (base ? L("Ubah senarai semak", "Edit checklist") : L("Senarai semak baharu", "New checklist")),
    '<div class="f2"><input class="rin" id="gbI" maxlength="2" style="max-width:60px" value="' + E(base ? base.ic : "📋") + '"><input class="rin" id="gbN" maxlength="50" placeholder="' + E(L("Nama", "Name")) + '" value="' + E(base ? X.tx(base.n) : "") + '"></div>' +
    '<div class="snl">' + L("Bahagian dan item", "Sections and items") + '</div><textarea class="rin" id="gbS" rows="9" style="width:100%;font-family:monospace">' + E(base ? specOf(base) : "# " + L("Bahagian 1", "Section 1") + "\n- " + L("Item ditanda", "A tick item") + "\n- " + L("Tahap penguasaan", "Mastery level") + " [tp6]\n- " + L("Catatan", "Notes") + " [text]") + '</textarea>' +
    '<div class="mut tiny">' + L("# tajuk bahagian · - item · jenis dalam [ ]: tick, tp3, tp6, 5, rag, bss, num, text, photo, date, time, atau pilihan a|b|c", "# section title · - item · kind in [ ]: tick, tp3, tp6, 5, rag, bss, num, text, photo, date, time, or choices a|b|c") + '</div>' +
    '<div class="snl">' + L("Siapa boleh lihat (lalai)", "Who can see it (default)") + '</div><div class="chips" id="gbV">' + X.VIS.map(function(v, i){ return '<button class="chip' + ((base ? base.vis || "p" : "p") === v[0] ? " on" : "") + '" data-v="' + v[0] + '">' + v[1] + ' ' + E(X.tx(v[2])) + '</button>'; }).join("") + '</div>' +
    '<div class="btns" style="margin-top:10px"><button class="btn alt" id="gbScan">📷 ' + L("Imbas borang (AI)", "Scan a form (AI)") + '</button><button class="btn gold" id="gbOk">' + L("Simpan senarai semak", "Save checklist") + '</button></div><div id="gbPrev"></div>');
  var vis = base ? base.vis || "p" : "p"; q(ov, "#gbV [data-v]", function(b){ vis = b.getAttribute("data-v"); ov.querySelectorAll("#gbV [data-v]").forEach(function(x){ x.classList.toggle("on", x === b); }); });
  var prev = function(){ var sec = parseSpec(ov.querySelector("#gbS").value); ov.querySelector("#gbPrev").innerHTML = '<div class="snl">' + L("Pratonton", "Preview") + ' · ' + sec.reduce(function(s, x){ return s + x.it.length; }, 0) + L(" item", " items") + '</div>' + sec.map(function(s){ return '<div class="small"><b>' + E(X.tx(s.n)) + '</b>: ' + s.it.map(function(it){ return E(X.tx(it.l)) + (it.k !== "tick" ? " <i>(" + (it.o ? it.o.length + L(" pilihan", " choices") : it.k) + ")</i>" : ""); }).join(", ") + '</div>'; }).join(""); };
  ov.querySelector("#gbS").oninput = prev; prev();
  ov.querySelector("#gbScan").onclick = function(){ scanForm(function(spec, name){ ov.querySelector("#gbS").value = spec; if(name && !ov.querySelector("#gbN").value) ov.querySelector("#gbN").value = name.slice(0, 50); prev(); }); };
  ov.querySelector("#gbOk").onclick = function(){ var n = ov.querySelector("#gbN").value.trim(), sec = parseSpec(ov.querySelector("#gbS").value); if(!n || !sec.length){ X.H.toast(L("Isi nama dan sekurang-kurangnya satu item", "Fill in a name and at least one item")); return; }
    var d2 = X.db(); d2.custom = d2.custom || [];
    var t = {id: "x" + Date.now().toString(36), f: 0, ic: ov.querySelector("#gbI").value.trim() || "📋", n: X.T(n, n), vis: vis, sec: sec, cls: [c.id], v: 1};
    if(base && /^x/.test(base.id)){ var used = d2.recs.some(function(r){ return r.tpl === base.id; }), old = d2.custom.filter(function(x){ return x.id === base.id; })[0];
      if(used && old){ old.old = 1; t.v = (old.v || 1) + 1; t.prev = old.id; }   // spec §6.3: records keep the version they were made with
      else { d2.custom = d2.custom.filter(function(x){ return x.id !== base.id; }); t.id = base.id; } }
    d2.custom.push(t); X.sv(d2); X.H.closeOverlay(); X.H.toast("✅ " + L("Senarai semak disimpan", "Checklist saved")); X.draw(); }; }
// 📷 → AI proposes a template (spec §6.4). Warn first: no names or IC numbers to the AI.
function scanForm(done){ var H = X.H;
  if(!confirm(L("Sebelum dihantar ke AI: tutup atau potong nama murid dan nombor IC dalam gambar. App ini tidak mengaburkan nama secara automatik. Teruskan?", "Before it goes to the AI: cover or crop out pupils' names and IC numbers in the photo. This app does not blur names automatically. Continue?"))) return;
  var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.onchange = function(){ var f = inp.files && inp.files[0]; if(!f) return; var rd = new FileReader(); rd.onload = function(){ shrink(rd.result, 1400, function(img){ if(window.Att && img) Att.keep(img, {src: "teacher", ai: true});
    if(!H.ai){ H.toast(L("AI tidak tersedia", "AI is not available")); return; } H.toast("🤖 " + L("AI sedang membaca borang…", "The AI is reading the form…"));
    var prompt = "This is a photo of a school assessment or checklist form. Propose a reusable checklist template. Reply ONLY with plain lines in this format:\nNAME: <form title>\n# <section title>\n- <item label> [kind]\nkind is one of: tick, tp3, tp6, 5, rag, bss, num, text, date, time, or a list of choices like a|b|c. Ignore any pupil names, IC numbers or filled-in answers. Keep the form's language.";
    H.ai([{role: "user", content: [{type: "text", text: prompt}, {type: "image_url", image_url: {url: img}}]}]).then(function(t){ t = String(t || "").replace(/```[a-z]*/g, ""); var nm = (t.match(/NAME:\s*(.+)/) || [])[1] || "", spec = t.split("\n").filter(function(l){ return /^\s*(#|[-*•])/.test(l); }).join("\n");
      if(!spec){ H.toast(L("AI tidak menemui item. Cuba gambar yang lebih jelas.", "The AI found no items. Try a clearer photo.")); return; } done(spec, nm.trim()); H.toast("✅ " + L("Semak setiap baris sebelum simpan", "Check every line before saving")); }, function(e){ H.toast(L("AI gagal: ", "AI failed: ") + ((e && e.message) || "")); }); }); }; rd.readAsDataURL(f); }; inp.click(); }
function shrink(src, max, cb){ var im = new Image(); im.onload = function(){ var s = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); cb(cv.toDataURL("image/jpeg", 0.8)); }; im.onerror = function(){ cb(src); }; im.src = src; }

// ---------- calendar: timetable (jadual), takwim, birthdays (§9) ----------
var DAYS = [[1, "Isnin", "Mon"], [2, "Selasa", "Tue"], [3, "Rabu", "Wed"], [4, "Khamis", "Thu"], [5, "Jumaat", "Fri"], [6, "Sabtu", "Sat"], [0, "Ahad", "Sun"]];
function ttOf(d, c){ return ((d.tt || {})[c.id]) || {}; }
function ttToday(d, c, date){ date = date || new Date(); var t = ttOf(d, c)[date.getDay()] || ""; return t.split("\n").map(function(l){ l = l.trim(); var m = l.match(/^(\d{1,2})[:.](\d{2})\s+(.*)$/); return l ? {t: m ? ("0" + m[1]).slice(-2) + ":" + m[2] : "", s: m ? m[3] : l} : null; }).filter(Boolean); }
function ttSheet(c){ var d = X.db(), tt = JSON.parse(JSON.stringify(ttOf(d, c)));
  var ov = X.H.showSheet("🗓️ " + L("Jadual waktu", "Timetable") + " · " + E(c.name), '<div class="mut tiny">' + L("Satu masa dan subjek setiap baris, cth. 07:30 BM. Zohor dan Asar ditunjukkan dalam Hari ini.", "One time and subject per line, e.g. 07:30 BM. Zohor and Asar show in Today.") + '</div>' +
    DAYS.slice(0, 6).map(function(x){ return '<label class="fl">' + E(L(x[1], x[2])) + '<textarea class="rin" rows="3" data-dy="' + x[0] + '">' + E(tt[x[0]] || "") + '</textarea></label>'; }).join("") +
    '<div class="btns"><button class="btn alt" id="gmTtS">📷 ' + L("Imbas jadual (AI)", "Scan a timetable (AI)") + '</button><button class="btn alt" id="gmTtP">👪 ' + L("Kongsi dengan ibu bapa", "Share with parents") + '</button><button class="btn gold" id="gmTtOk">' + L("Simpan", "Save") + '</button></div>');
  var read = function(){ ov.querySelectorAll("[data-dy]").forEach(function(x){ tt[x.getAttribute("data-dy")] = x.value.trim(); }); };
  ov.querySelector("#gmTtOk").onclick = function(){ read(); var d2 = X.db(); d2.tt = d2.tt || {}; d2.tt[c.id] = tt; X.sv(d2); X.H.closeOverlay(); X.H.toast("✅ " + L("Jadual disimpan", "Timetable saved")); X.draw(); };
  ov.querySelector("#gmTtP").onclick = function(){ read(); var g = X.grpOf(c.gid); if(!g){ X.H.toast(L("Cipta kumpulan kelas dahulu (Hantar)", "Create the class group first (Send)")); return; } var txt = DAYS.slice(0, 6).filter(function(x){ return tt[x[0]]; }).map(function(x){ return L(x[1], x[2]) + "\n" + tt[x[0]]; }).join("\n\n");
    X.GV()._t.publish(g, {t: "post", k: "ann", f: {title: "🗓️ " + L("Jadual waktu ", "Timetable ") + c.name, text: txt}}); X.H.toast("📣 " + L("Dikongsi dalam papan kelas", "Shared on the class board")); };
  ov.querySelector("#gmTtS").onclick = function(){ var H = X.H, inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.onchange = function(){ var f = inp.files && inp.files[0]; if(!f || !H.ai) return; var rd = new FileReader(); rd.onload = function(){ shrink(rd.result, 1400, function(img){ if(window.Att && img) Att.keep(img, {src: "teacher", ai: true}); H.toast("🤖 " + L("AI sedang membaca jadual…", "The AI is reading the timetable…"));
      H.ai([{role: "user", content: [{type: "text", text: "Read this class timetable. Reply ONLY with JSON: {\"1\":\"07:30 Subject\\n08:00 Subject\", \"2\":...} where keys are weekdays 1=Monday..6=Saturday."}, {type: "image_url", image_url: {url: img}}]}]).then(function(t){ var m = String(t || "").match(/\{[\s\S]*\}/); try{ var o = JSON.parse(m[0]); ov.querySelectorAll("[data-dy]").forEach(function(x){ var v = o[x.getAttribute("data-dy")]; if(v) x.value = String(v).slice(0, 600); }); H.toast("✅ " + L("Semak dan simpan", "Check and save")); }catch(e){ H.toast(L("AI tidak dapat membaca jadual", "The AI could not read the timetable")); } }, function(){ H.toast(L("AI gagal", "AI failed")); }); }); }; rd.readAsDataURL(f); }; inp.click(); }; }
function takwimSheet(c){ var d = X.db(), K = (d.takwim || []).slice();
  var ov = X.H.showSheet("📆 " + L("Takwim sekolah", "School takwim"), '<div id="gmTk"></div>'), B = ov.querySelector("#gmTk");
  var KT = [["hol", "🏖", "Cuti", "Holiday"], ["exam", "📝", "Peperiksaan", "Exam"], ["event", "🎉", "Acara", "Event"], ["term", "🏫", "Penggal", "Term"]];
  var paint = function(){ K.sort(function(a, b){ return a.d < b.d ? -1 : 1; });
    B.innerHTML = '<div class="mut tiny">' + L("Masukkan takwim sekolah anda sendiri (tarikh KPM dan cuti negeri berbeza setiap tahun; semak pekeliling terkini).", "Enter your own school's takwim (KPM dates and state holidays change every year; check the latest circular).") + '</div>' +
      '<div class="f2"><input class="rin" id="gkN" maxlength="50" placeholder="' + E(L("cth. Cuti Penggal 1", "e.g. Term 1 break")) + '"><select class="rin" id="gkK">' + KT.map(function(k){ return '<option value="' + k[0] + '">' + k[1] + ' ' + E(L(k[2], k[3])) + '</option>'; }).join("") + '</select></div><div class="f2"><input class="rin" type="date" id="gkD"><input class="rin" type="date" id="gkE"></div><button class="btn gold full" id="gkA">＋ ' + L("Tambah", "Add") + '</button>' +
      K.map(function(x, i){ var k = KT.filter(function(y){ return y[0] === x.k; })[0] || KT[2], n = days(X.ymd(), x.d); return '<div class="guRec"><b>' + k[1] + ' ' + E(x.n) + '</b> <small>' + E(x.d) + (x.e && x.e !== x.d ? " – " + E(x.e) : "") + (n > 0 ? " · ⏳ " + n + L(" hari", " days") : "") + '</small><button class="chip" data-kx="' + i + '">✕</button></div>'; }).join("") +
      '<div class="btns" style="margin-top:8px"><button class="btn alt" id="gkP">👪 ' + L("Kongsi dengan ibu bapa", "Share with parents") + '</button></div>';
    B.querySelector("#gkA").onclick = function(){ var n = B.querySelector("#gkN").value.trim(), dt = B.querySelector("#gkD").value; if(!n || !dt){ X.H.toast(L("Isi nama dan tarikh", "Fill in the name and date")); return; } K.push({id: X.uid("k"), n: n, k: B.querySelector("#gkK").value, d: dt, e: B.querySelector("#gkE").value || dt}); save(); paint(); };
    q(B, "[data-kx]", function(b){ K.splice(+b.getAttribute("data-kx"), 1); save(); paint(); });
    B.querySelector("#gkP").onclick = function(){ var g = X.grpOf(c.gid); if(!g){ X.H.toast(L("Cipta kumpulan kelas dahulu (Hantar)", "Create the class group first (Send)")); return; } var up = K.filter(function(x){ return x.e >= X.ymd(); });
      up.forEach(function(x){ X.GV()._t.publish(g, {t: "post", k: x.k === "hol" ? "ann" : "event", f: {title: (KT.filter(function(y){ return y[0] === x.k; })[0] || KT[2])[1] + " " + x.n, when: x.d + "T08:00", text: x.e !== x.d ? x.d + " – " + x.e : ""}}); }); X.H.toast("📣 " + up.length + L(" tarikh dikongsi", " dates shared")); }; };
  var save = function(){ var d2 = X.db(); d2.takwim = K; X.sv(d2); }; paint(); }
function ageOn(dob, date){ var b = dd(dob), a = date.getFullYear() - b.getFullYear(); if(date.getMonth() < b.getMonth() || (date.getMonth() === b.getMonth() && date.getDate() < b.getDate())) a--; return a; }
function birthdays(c, date, within){ date = date || new Date(); within = within || 0; return c.pupils.filter(function(p){ if(!p.dob || p.hideBday) return false; var b = dd(p.dob), t = new Date(date.getFullYear(), b.getMonth(), b.getDate()), n = Math.round((t - new Date(date.getFullYear(), date.getMonth(), date.getDate())) / 864e5); return n >= 0 && n <= within; }).map(function(p){ return {p: p, age: ageOn(p.dob, date) + (dd(p.dob).getMonth() === date.getMonth() && dd(p.dob).getDate() === date.getDate() ? 0 : 1)}; }); }

// ---------- handover, rollover ----------
function handover(c){ var d = X.db(), lines = ttToday(d, c), al = c.pupils.filter(function(p){ return p.flags && (p.flags.med || p.flags.noPhoto); }), en = X.en();
  var txt = "📋 " + L("Nota guru ganti · ", "Relief teacher handover · ") + c.name + " · " + X.ymd() + "\n" + L("Guru: ", "Teacher: ") + (c.teacher || "") + "\n" + L("Murid: ", "Pupils: ") + c.pupils.length + "\n\n" +
    "🗓️ " + L("Jadual hari ini", "Today's timetable") + "\n" + (lines.length ? lines.map(function(l){ return l.t + " " + l.s; }).join("\n") : "-") + "\n\n" +
    "⚠️ " + L("Alahan / perubatan / tiada gambar", "Allergies / medical / no photos") + "\n" + (al.length ? al.map(function(p){ return "• " + p.n + (p.flags.med ? ": " + p.flags.med : "") + (p.flags.noPhoto ? " 📵" : ""); }).join("\n") : "-") + "\n\n" +
    "🔁 " + L("Rutin", "Routines") + "\n" + (d.routine && d.routine[c.id] || "-");
  var ov = X.H.showSheet("📋 " + L("Serahan guru ganti", "Substitute handover"), '<label class="fl">' + L("Rutin kelas (disimpan)", "Class routines (kept)") + '<textarea class="rin" id="ghR" rows="3">' + E(d.routine && d.routine[c.id] || "") + '</textarea></label><pre class="gmPre" id="ghT">' + E(txt) + '</pre><button class="btn gold full" id="ghS">📤 ' + L("Kongsi", "Share") + '</button>');
  ov.querySelector("#ghR").onchange = function(){ var d2 = X.db(); d2.routine = d2.routine || {}; d2.routine[c.id] = this.value.slice(0, 600); X.sv(d2); txt = txt.replace(/🔁[\s\S]*$/, "🔁 " + L("Rutin", "Routines") + "\n" + (this.value || "-")); ov.querySelector("#ghT").textContent = txt; };
  ov.querySelector("#ghS").onclick = function(){ share(txt); }; }
function rollover(c){ var n = prompt(L("Nama kelas tahun depan (cth. 5 Bestari)", "Next year's class name (e.g. 5 Bestari)"), c.name.replace(/\d+/, function(x){ return +x + 1; })); if(!n) return;
  var t = prompt(L("Guru kelas baharu", "The new class teacher"), c.teacher || ""); var d = X.db(), old = d.classes.filter(function(x){ return x.id === c.id; })[0];
  var nc = {id: X.uid("c"), org: old.org, name: n.trim().slice(0, 40), teacher: (t || old.teacher || "").slice(0, 40), mods: JSON.parse(JSON.stringify(old.mods || {})), pupils: old.pupils.map(function(p){ var q2 = JSON.parse(JSON.stringify(p)); q2.par = (p.par || []).slice(); return q2; }), from: old.id};
  old.arch = X.ymd(); old.name = old.name + " (" + new Date().getFullYear() + ")"; d.classes.push(nc); d.cur = nc.id; X.sv(d); X.H.toast("✅ " + L("Kelas baharu sedia. Sejarah kelas lama disimpan.", "The new class is ready. The old class's history is kept.")); X.draw(); }

// ---------- letters drafted from a record (#12, #39) and child-protection steps (#84) ----------
function letter(t, p, day){ var lg = X.en() ? "en" : "ms", txt = (lg === "en" ? t.letter.en : t.letter.ms).replace(/\{name\}/g, p ? p.n : "").replace(/\{date\}/g, day || X.ymd());
  var ov = X.H.showSheet("✉️ " + L("Draf surat", "Draft letter"), '<div class="mut tiny">' + L("Semak dan ubah sebelum dihantar. Ini draf sahaja.", "Check and edit before sending. This is only a draft.") + '</div><textarea class="rin" id="glT" rows="7" style="width:100%">' + E(txt) + '</textarea><button class="btn gold full" id="glS">📤 ' + L("Kongsi", "Share") + '</button>');
  ov.querySelector("#glS").onclick = function(){ share(ov.querySelector("#glT").value); }; }
function cpSteps(){ return '<div class="card guNote small"><b>🛡️ ' + L("Langkah perlindungan kanak-kanak", "Child-protection steps") + '</b><ol style="margin:6px 0 0 18px;padding:0"><li>' + L("Tulis fakta sahaja; jangan soal siasat kanak-kanak.", "Write facts only; do not question the child.") + '</li><li>' + L("Beritahu pegawai yang dinamakan / guru besar hari ini.", "Tell the named officer / head teacher today.") + '</li><li>' + L("Bahaya segera: hubungi 999. Laporan: Talian Kasih 15999 atau pejabat JKM daerah.", "Immediate danger: call 999. Reports: Talian Kasih 15999 or the district JKM office.") + '</li><li>' + L("Jangan kongsi dalam kumpulan. Rekod ini 🔒.", "Do not share it in a group. This record is 🔒.") + '</li></ol><div class="mut tiny">' + L("Sahkan nombor sebelum digunakan.", "Check the numbers before use.") + '</div></div>'; }

// ---------- pick-up queue (§13): parents tap "I'm at the gate" ----------
function pickups(c, day){ var st = X.stOf(c.gid); if(!st) return []; day = day || X.ymd(); return (st.reports || []).filter(function(r){ return r.r && r.r.kind === "pickup" && r.r.day === day; }); }

var api = {init: init, termsSheet: termsSheet, termNow: termNow, termsOf: termsOf, analytics: analytics, pbdGrid: pbdGrid, risk: risk, riskOf: riskOf, kpi: kpi, weekly: weekly, psych: psych, spbt: spbt, counters: counters, cpdHours: cpdHours,
  photosOf: photosOf, simpanan: simpanan, reportCard: reportCard, ulasan: ulasan, rcText: rcText, keepsake: keepsake, builder: builder, parseSpec: parseSpec, specOf: specOf, ttSheet: ttSheet, ttToday: ttToday, takwimSheet: takwimSheet, birthdays: birthdays,
  handover: handover, rollover: rollover, letter: letter, cpSteps: cpSteps, pickups: pickups, attStats: attStats, recScore: recScore, thumbOf: thumbOf, viewPic: viewPic, shrink: shrink, saveText: saveText, share: share};
return api;
})();
