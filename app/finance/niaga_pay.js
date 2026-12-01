/* My Ihsan 0.8.22 (owner): "For staff in business, make slip gaji in pdf too as document, also sales item / unit books can out
   different commissions, can manage fully staff salary system, monthly / yearly". Suite › Business › 🧑‍💼 Staff › 💰 Pay.
   - 💰 Monthly pay run: base (from the clock / roster for hourly and daily pay, prorated for weekly, the month's pay for monthly),
     overtime, commission, fixed allowances, bonus, unpaid leave, KWSP / PERKESO / SIP (EIS) estimates, PCB, advances, other
     deductions. 🔒 Lock makes a payslip record that never changes afterwards; 📄 the payslip is a PDF document (NiagaTpl.renderSlip,
     the business's own letterhead and design); ✅ Paid records the wages (and the employer's contributions) in Expenses.
   - 🏷 Commission: a rule per sales item (% of the sale or RM per unit) and per booking unit (% of the booking, RM per night/day,
     RM per booking), for all staff or one person; otherwise the person's own commission %. POS sales carry st (the person at the
     till), bookings carry sf (Staff in the booking form).
   - 📊 Yearly: every locked payslip of the year per person (gross, KWSP, PERKESO, SIP, PCB, net) like the EA form, a yearly
     statement PDF and a CSV.
   Data (ihsan_biz, per business profile pid): staffL[i].pay2 {ic, kwspNo, socsoNo, bank, acct, allw:[{n,a,kw}], dedF:[{n,a}],
   kwsp, ee, socso, eis, foreign, age60, pcb}; commR [{id,pid,k:"item"|"unit",ref,sid,t,v}]; payAdj [{pid,sid,mon,bonus,ul,pcb,oth,note}];
   payslips [{id,pid,sid,mon,no,…snapshot}]. Money in sen. Statutory amounts are estimates from the published rates; the official
   tables (KWSP Third Schedule, PERKESO, SIP) and LHDN's PCB calculator decide. NiagaPay.view(el, X) · NiagaPay._t (pure maths). */
(function(){ "use strict";
var X = null, H = null, ST = {sub: "run", mon: null, yr: null};
function L(a, b){ return H ? H.L2x(a, b) : b; }
function E(s){ return H.esc(s == null ? "" : String(s)); }
function D(){ return X.D(); }
function P(){ return X.prof(); }
function m(c){ return X.money(c); }
function pad(n){ return (n < 10 ? "0" : "") + n; }
function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function uid(){ return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
function arr(k){ var d = D(); if(!Array.isArray(d[k])) d[k] = []; return d[k]; }
function mine(k){ var p = P(); return arr(k).filter(function(x){ return x.pid === p.id && !x.del; }); }
function people(all){ return mine("staffL").filter(function(s){ return all || !s.left; }); }
function byId(id){ return arr("staffL").filter(function(s){ return s.id === id; })[0]; }
function save(){ X.sv(); }
function sen(v){ return Math.round((parseFloat(String(v == null ? "" : v).replace(/,/g, "")) || 0) * 100); }
function rmIn(c){ return c ? (c / 100).toFixed(2) : ""; }
function monOf(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1); }
function monRange(mon){ var y = +mon.slice(0, 4), mo = +mon.slice(5, 7); return [mon + "-01", mon + "-" + pad(new Date(y, mo, 0).getDate())]; }
function monName(mon){ var y = +mon.slice(0, 4), mo = +mon.slice(5, 7); return new Date(y, mo - 1, 1).toLocaleDateString(L("ms-MY", "en-GB"), {month: "long", year: "numeric"}); }
function monAdd(mon, n){ var y = +mon.slice(0, 4), mo = +mon.slice(5, 7) - 1 + n; return monOf(new Date(y, mo, 1)); }
function cfg(s){ var c = s.pay2 || {}; return {ic: c.ic || "", kwspNo: c.kwspNo || "", socsoNo: c.socsoNo || "", bank: c.bank || "", acct: c.acct || "", allw: c.allw || [], dedF: c.dedF || [],
  kwsp: c.kwsp !== false, ee: c.ee == null ? 11 : +c.ee, socso: c.socso !== false, eis: c.eis !== false, foreign: !!c.foreign, age60: !!c.age60, pcb: +c.pcb || 0}; }

// ---------- statutory estimates (pure; wages in sen) ----------
// KWSP: the Third Schedule works on wage bands of RM20 (up to RM20,000) and rounds each share up to the whole ringgit.
function kwsp(w, c){ if(!c.kwsp || w <= 0) return {ee: 0, er: 0}; var rm = w / 100, base = rm <= 20000 ? Math.ceil(rm / 20) * 20 : rm;
  var eeR = c.foreign ? 2 : c.age60 ? 0 : c.ee, erR = c.foreign ? 2 : c.age60 ? 4 : (rm <= 5000 ? 13 : 12);
  return {ee: Math.ceil(base * eeR / 100) * 100, er: Math.ceil(base * erR / 100) * 100}; }
// PERKESO and SIP: the tables take the middle of each RM100 band (wage ceiling RM6,000); shares rounded down to 5 sen.
function band(w){ var rm = Math.min(w / 100, 6000); if(rm <= 0) return 0; return rm <= 30 ? 15 : rm <= 50 ? 40 : rm <= 70 ? 60 : rm <= 100 ? 85 : Math.min(5950, Math.floor((rm - 0.01) / 100) * 100 + 50); }
function f5(rm){ return Math.floor(rm * 20 + 1e-6) * 5; }
function socso(w, c){ if(!c.socso || w <= 0) return {ee: 0, er: 0}; var b = band(w);
  if(c.foreign || c.age60) return {ee: 0, er: f5(b * 0.0125)}; return {ee: f5(b * 0.005), er: f5(b * 0.0175)}; }
function eis(w, c){ if(!c.eis || c.foreign || c.age60 || w <= 0) return {ee: 0, er: 0}; var b = band(w); return {ee: f5(b * 0.002), er: f5(b * 0.002)}; }

// ---------- commission (pure) ----------
function ruleFor(R, k, ref, sid){ var a = R.filter(function(r){ return r.k === k && r.ref === ref; }); return a.filter(function(r){ return r.sid === sid; })[0] || a.filter(function(r){ return !r.sid; })[0] || null; }
// sales by this person: rule per item (p = % of the line after the sale's discount, u = sen per unit, n = none), else the person's %
function commSales(sales, R, s, itemName){ var out = {amt: 0, rows: {}};
  sales.forEach(function(x){ if(x.st !== s.id || x.void || x.del) return; var sub = (x.lines || []).reduce(function(a, l){ return a + l.p * l.q; }, 0), f = sub ? (x.tot / sub) : 1;
    (x.lines || []).forEach(function(l){ var r = l.i ? ruleFor(R, "item", l.i, s.id) : null, base = Math.round(l.p * l.q * f), a = 0, how;
      if(r && r.t === "n"){ a = 0; how = "–"; } else if(r && r.t === "u"){ a = Math.round(r.v * l.q); how = "u"; } else { var pc = r && r.t === "p" ? +r.v : (+s.comm || 0); a = Math.round(base * pc / 100); how = pc + "%"; }
      if(!a) return; var k = (l.i || "~" + l.n) + "|" + how, o = out.rows[k] = out.rows[k] || {n: (l.i && itemName ? itemName(l.i) : "") || l.n, q: 0, base: 0, how: how, v: r && r.t === "u" ? r.v : 0, amt: 0, k: "item", ref: l.i || "", own: !!(r && r.sid)};
      o.q += l.q; o.base += base; o.amt += a; out.amt += a; }); });
  out.rows = Object.keys(out.rows).map(function(k){ return out.rows[k]; }); return out; }
// bookings handled by this person (sf), counted in the month they start: p = % of the booking, d = sen per night/day, b = sen per booking
function nightsOf(b, u){ if(!u) return 1; if(u.mode === "slot") return 1; var a = new Date(b.from + "T00:00"), z = new Date((b.to || b.from) + "T00:00"), n = Math.round((z - a) / 864e5); return u.mode === "night" ? Math.max(1, n) : Math.max(1, n + 1); }
function commBook(bks, units, R, s){ var out = {amt: 0, rows: []};
  bks.forEach(function(b){ if(b.sf !== s.id || b.del || b.st === "cancel" || b.st === "expired" || b.st === "block") return; var a = 0, how = "", u = units[(b.us || [])[0]], r = (b.us || []).map(function(id){ return ruleFor(R, "unit", id, s.id); }).filter(Boolean)[0];
    var tot = +b.total || 0, n = nightsOf(b, u);
    if(r && r.t === "n") return; if(r && r.t === "d"){ a = Math.round(r.v * n * Math.max(1, (b.us || []).length)); how = n + " × " + (u && u.mode === "night" ? L("malam", "night") : L("hari", "day")); } else if(r && r.t === "b"){ a = Math.round(r.v); how = L("setiap tempahan", "per booking"); }
    else { var pc = r && r.t === "p" ? +r.v : (+s.comm || 0); a = Math.round(tot * pc / 100); how = pc + "%"; }
    if(a){ out.amt += a; out.rows.push({n: (u ? u.name : "?") + " · " + (b.name || b.code || "") + " · " + b.from, q: n, base: tot, how: how, amt: a, k: "unit", ref: u ? u.id : "", un: u ? u.name : "", own: !!(r && r.sid)}); } });
  return out; }

// ---------- one person's month ----------
function adjOf(sid, mon){ return mine("payAdj").filter(function(a){ return a.sid === sid && a.mon === mon; })[0] || null; }
function slipOf(sid, mon){ return mine("payslips").filter(function(x){ return x.sid === sid && x.mon === mon; })[0] || null; }
function units(){ var o = {}; (D().bkcfg || []).forEach(function(c){ if(c.pid === P().id) (c.units || []).forEach(function(u){ o[u.id] = u; }); }); return o; }
function itemName(id){ var it = (D().items || []).filter(function(x){ return x.id === id; })[0]; return it ? it.name : ""; }
// calc(s, mon, inputs) is pure apart from the inputs passed in; run() gathers them
function calc(s, mon, I){ var c = cfg(s), a = I.adj || {}, r = monRange(mon), pb = I.base, dim = +r[1].slice(8, 10);
  var earn = [], ded = [], er = [];
  var base = pb.base, ul = Math.max(0, +a.ul || 0), ulAmt = s.pay === "m" && ul ? Math.round((+s.rate || 0) / dim * ul) : 0;
  if(base) earn.push([L("Gaji asas", "Basic pay") + (s.pay === "h" ? " (" + (Math.round((pb.hours - pb.otH) * 100) / 100) + " j)" : s.pay === "d" ? " (" + pb.days + " " + L("hari", "days") + ")" : ""), base]);
  if(pb.ot) earn.push([L("Lebih masa ", "Overtime ") + (Math.round(pb.otH * 100) / 100) + " j", pb.ot]);
  var allw = 0, allwKw = 0; c.allw.forEach(function(x){ var v = Math.round(+x.a || 0); if(!v) return; earn.push([x.n || L("Elaun", "Allowance"), v]); allw += v; if(x.kw !== false) allwKw += v; });
  if(I.comm.amt) earn.push([L("Komisen jualan", "Sales commission"), I.comm.amt]);
  if(I.cb.amt) earn.push([L("Komisen tempahan", "Booking commission"), I.cb.amt]);
  var bonus = Math.max(0, Math.round(+a.bonus || 0)); if(bonus) earn.push([L("Bonus / insentif", "Bonus / incentive"), bonus]);
  var plus = 0; (a.oth || []).forEach(function(x){ var v = Math.round(+x.a || 0); if(v > 0){ earn.push([x.n || L("Lain-lain", "Other"), v]); plus += v; } });
  if(ulAmt) earn.push([L("Cuti tanpa gaji ", "Unpaid leave ") + ul + " " + L("hari", "days"), -ulAmt]);
  var gross = earn.reduce(function(t, x){ return t + x[1]; }, 0);
  var comm = I.comm.amt + I.cb.amt, kwW = Math.max(0, base - ulAmt + comm + allwKw + bonus + plus), ssW = Math.max(0, base - ulAmt + pb.ot + comm + allwKw + plus);
  var K = kwsp(kwW, c), S = socso(ssW, c), EI = eis(ssW, c), pcb = a.pcb != null && a.pcb !== "" ? Math.round(+a.pcb) : c.pcb;
  if(K.ee) ded.push([L("KWSP pekerja", "EPF employee"), K.ee]); if(S.ee) ded.push([L("PERKESO pekerja", "SOCSO employee"), S.ee]); if(EI.ee) ded.push([L("SIP pekerja", "EIS employee"), EI.ee]);
  if(pcb) ded.push([L("PCB (cukai bulanan)", "PCB (monthly tax)"), pcb]);
  if(I.adv) ded.push([L("Pendahuluan gaji", "Salary advance"), I.adv]);
  c.dedF.forEach(function(x){ var v = Math.round(+x.a || 0); if(v) ded.push([x.n || L("Potongan", "Deduction"), v]); });
  (a.oth || []).forEach(function(x){ var v = Math.round(+x.a || 0); if(v < 0) ded.push([x.n || L("Lain-lain", "Other"), -v]); });
  if(K.er) er.push([L("KWSP majikan", "EPF employer"), K.er]); if(S.er) er.push([L("PERKESO majikan", "SOCSO employer"), S.er]); if(EI.er) er.push([L("SIP majikan", "EIS employer"), EI.er]);
  var dtot = ded.reduce(function(t, x){ return t + x[1]; }, 0);
  return {earn: earn, ded: ded, er: er, gross: gross, dtot: dtot, net: gross - dtot, erTot: K.er + S.er + EI.er, kw: K, so: S, ei: EI, pcb: pcb, hours: pb.hours, days: pb.days, kwW: kwW, ssW: ssW, comm: I.comm, cb: I.cb}; }
function run(s, mon){ var r = monRange(mon), T = window.NiagaStaff && NiagaStaff._t; if(!T) return null;
  var dh = T.dayHours(s.id, r[0], r[1], mine("clock"), mine("roster")), pb = T.payOf(s, r[0], r[1], dh, 0, 0);
  if(s.pay === "m") pb.base = Math.round(+s.rate || 0);   // a monthly wage is the whole month's pay
  var sales = (D().sales || []).filter(function(x){ return x.pid === P().id && x.day >= r[0] && x.day <= r[1]; }), R = mine("commR");
  var bks = (D().bookings || []).filter(function(b){ return b.pid === P().id && b.from >= r[0] && b.from <= r[1]; });
  var adv = mine("adv").filter(function(a){ return a.sid === s.id && a.d >= r[0] && a.d <= r[1]; }).reduce(function(t, a){ return t + a.amt; }, 0);
  return calc(s, mon, {base: pb, adj: adjOf(s.id, mon), comm: commSales(sales, R, s, itemName), cb: commBook(bks, units(), R, s), adv: adv}); }

// ---------- pages ----------
function view(el, x){ X = x; H = x.H; if(!ST.mon) ST.mon = monOf(new Date()); if(!ST.yr) ST.yr = new Date().getFullYear();
  var T = [["run", "💰", "Gaji bulanan", "Monthly pay"], ["comm", "🏷", "Komisen", "Commission"], ["year", "📊", "Tahunan", "Yearly"]];
  el.innerHTML = '<div class="chips stPer">' + T.map(function(t){ return '<button class="chip' + (ST.sub === t[0] ? " on" : "") + '" data-pys="' + t[0] + '">' + t[1] + ' ' + L(t[2], t[3]) + '</button>'; }).join("") + '</div><div id="pyB"></div>';
  el.querySelectorAll("[data-pys]").forEach(function(b){ b.onclick = function(){ ST.sub = b.getAttribute("data-pys"); view(el, x); }; });
  var b = el.querySelector("#pyB"), re = function(){ view(el, x); };
  ({run: pRun, comm: pComm, year: pYear}[ST.sub] || pRun)(b, re); }
function monNav(){ return '<div class="card stWk"><button class="chip" id="pyP">‹</button><b>' + E(monName(ST.mon)) + '</b><button class="chip" id="pyN">›</button></div>'; }
function bindNav(el, re){ el.querySelector("#pyP").onclick = function(){ ST.mon = monAdd(ST.mon, -1); re(); }; el.querySelector("#pyN").onclick = function(){ ST.mon = monAdd(ST.mon, 1); re(); }; }
function lines(rows, neg){ return rows.map(function(r){ return '<div class="stKV"><span>' + E(r[0]) + '</span><span>' + (neg ? "−" : "") + m(r[1]) + '</span></div>'; }).join(""); }
function pRun(el, re){ var mon = ST.mon, rows = people(true).map(function(s){ var sl = slipOf(s.id, mon), c = sl ? null : run(s, mon); return {s: s, sl: sl, c: c}; })
    .filter(function(r){ return r.sl || (!r.s.left || (r.c && r.c.gross)); });
  var net = 0, cost = 0; rows.forEach(function(r){ var o = r.sl || r.c; if(o){ net += o.net; cost += o.gross + (o.erTot || 0); } });
  el.innerHTML = monNav() + '<div class="card stSum"><span>' + L("Gaji bersih", "Net pay") + '</span><b>' + m(net) + '</b><small>' + L("Kos majikan (kasar + caruman): ", "Employer cost (gross + contributions): ") + m(cost) + '</small></div>' +
    rows.map(function(r){ var o = r.sl || r.c; if(!o) return ''; var locked = !!r.sl;
      return '<div class="card stPay pyCard' + (locked ? " locked" : "") + '"><div class="stDh"><b>' + E(r.s.n) + (locked ? ' 🔒' : '') + (r.sl && r.sl.paid ? ' ✅' : '') + '</b><b class="stNet">' + m(o.net) + '</b></div>' +
        '<details><summary class="mut small">' + L("Kasar ", "Gross ") + m(o.gross) + ' · ' + L("potongan ", "deductions ") + m(o.dtot) + (locked ? ' · ' + E(r.sl.no) : '') + '</summary>' +
        '<div class="snl">' + L("Pendapatan", "Earnings") + '</div>' + lines(o.earn) + '<div class="snl">' + L("Potongan", "Deductions") + '</div>' + (o.ded.length ? lines(o.ded, true) : '<div class="mut tiny">–</div>') +
        (o.er.length ? '<div class="snl">' + L("Caruman majikan", "Employer contributions") + '</div>' + lines(o.er) : '') + '</details>' +
        '<div class="stBtns">' + (locked ? '<button class="chip" data-pyd="' + r.sl.id + '">📄 ' + L("Slip PDF", "Payslip PDF") + '</button>' + (r.sl.paid ? '' : '<button class="chip" data-pypd="' + r.sl.id + '">✅ ' + L("Tandakan dibayar", "Mark paid") + '</button>') + '<button class="chip" data-pyu="' + r.sl.id + '">🔓</button>'
          : '<button class="chip" data-pya="' + r.s.id + '">✏️ ' + L("Laraskan", "Adjust") + '</button><button class="chip" data-pyc="' + r.s.id + '">💼 ' + L("Butiran gaji", "Pay details") + '</button><button class="chip gold" data-pyl="' + r.s.id + '">🔒 ' + L("Kunci & buat slip", "Lock & make payslip") + '</button>') + '</div></div>'; }).join("") +
    (rows.some(function(r){ return !r.sl; }) ? '<button class="btn gold full" id="pyAll">🔒 ' + L("Kunci semua & buat slip", "Lock all & make payslips") + '</button>' : '') +
    '<div class="mut tiny" style="margin-top:8px">' + L("KWSP, PERKESO dan SIP ialah anggaran daripada kadar yang diterbitkan (KWSP: jalur RM20 dibundarkan ke atas; PERKESO/SIP: pertengahan jalur RM100, siling RM6,000). Jadual rasmi dan kalkulator PCB LHDN yang menentukan; masukkan PCB sebenar di Laraskan.", "EPF, SOCSO and EIS are estimates from the published rates (EPF: RM20 bands rounded up; SOCSO/EIS: the middle of each RM100 band, RM6,000 ceiling). The official tables and LHDN's PCB calculator decide; enter the real PCB in Adjust.") + '</div>';
  bindNav(el, re);
  el.querySelectorAll("[data-pya]").forEach(function(b){ b.onclick = function(){ adjSheet(byId(b.getAttribute("data-pya")), re); }; });
  el.querySelectorAll("[data-pyc]").forEach(function(b){ b.onclick = function(){ staffSheet(byId(b.getAttribute("data-pyc")), re); }; });
  el.querySelectorAll("[data-pyl]").forEach(function(b){ b.onclick = function(){ lock(byId(b.getAttribute("data-pyl")), mon); re(); }; });
  var all = el.querySelector("#pyAll"); if(all) all.onclick = function(){ if(!confirm(L("Kunci gaji semua staf untuk ", "Lock everyone's pay for ") + monName(mon) + "?")) return; rows.forEach(function(r){ if(!r.sl) lock(r.s, mon); }); re(); };
  el.querySelectorAll("[data-pyd]").forEach(function(b){ b.onclick = function(){ slipPdf(mine("payslips").filter(function(x){ return x.id === b.getAttribute("data-pyd"); })[0]); }; });
  el.querySelectorAll("[data-pypd]").forEach(function(b){ b.onclick = function(){ paid(mine("payslips").filter(function(x){ return x.id === b.getAttribute("data-pypd"); })[0], re); }; });
  el.querySelectorAll("[data-pyu]").forEach(function(b){ b.onclick = function(){ var sl = mine("payslips").filter(function(x){ return x.id === b.getAttribute("data-pyu"); })[0]; if(!sl) return;
    if(!confirm(L("Buka semula slip ", "Reopen payslip ") + sl.no + "? " + L("Slip ini dipadam supaya gaji boleh dikira semula. Belanja yang sudah direkod tidak diubah.", "It is deleted so the pay can be worked out again. Expenses already recorded are not changed."))) return;
    D().payslips = arr("payslips").filter(function(x){ return x.id !== sl.id; }); save(); re(); }; }); }
function seqNo(mon){ var n = mine("payslips").filter(function(x){ return x.mon === mon; }).length + 1, no; do { no = "SG-" + mon.replace("-", "") + "-" + ("00" + n).slice(-3); n++; } while(mine("payslips").some(function(x){ return x.no === no; })); return no; }
function lock(s, mon){ if(!s || slipOf(s.id, mon)) return; var c = run(s, mon); if(!c) return; var g = cfg(s), r = monRange(mon), a = adjOf(s.id, mon) || {};
  var sl = {id: uid(), pid: P().id, sid: s.id, mon: mon, no: seqNo(mon), from: r[0], to: r[1], payDate: r[1], name: s.n, role: s.role || "", ic: g.ic, kwspNo: g.kwspNo, socsoNo: g.socsoNo, bank: g.bank, acct: g.acct,
    earn: c.earn, ded: c.ded, er: c.er, gross: c.gross, dtot: c.dtot, net: c.net, erTot: c.erTot, kw: c.kw, so: c.so, ei: c.ei, pcb: c.pcb, hours: c.hours, days: c.days, note: a.note || "", at: new Date().toISOString(), paid: null};
  if(window.NiagaDoc && NiagaDoc.stamp) try{ NiagaDoc.stamp(D(), sl); }catch(e){}
  arr("payslips").push(sl); save(); }
function paid(sl, re){ if(!sl) return; var ov = H.showSheet("✅ " + E(sl.no), '<div class="small">' + E(sl.name) + ' · ' + m(sl.net) + '</div>' +
    '<label class="stF"><span>' + L("Tarikh bayar", "Pay date") + '</span><input class="rin" id="ppD" type="date" value="' + E(ymd(new Date())) + '"></label>' +
    '<div class="chips" id="ppM">' + [["bank", "🏦 Bank"], ["cash", L("💵 Tunai", "💵 Cash")], ["duitnow", "📲 DuitNow"]].map(function(x, i){ return '<button class="chip' + (i ? "" : " on") + '" data-m="' + x[0] + '">' + x[1] + '</button>'; }).join("") + '</div>' +
    '<label class="set"><span>' + L("Rekod dalam Belanja (gaji kasar + caruman majikan)", "Record in Expenses (gross pay + employer contributions)") + '</span><input type="checkbox" id="ppE" checked></label>' +
    '<button class="btn gold full" id="ppOk">' + L("Simpan", "Save") + '</button>'), meth = "bank";
  ov.querySelectorAll("#ppM [data-m]").forEach(function(b){ b.onclick = function(){ meth = b.getAttribute("data-m"); ov.querySelectorAll("#ppM [data-m]").forEach(function(x){ x.classList.toggle("on", x === b); }); }; });
  ov.querySelector("#ppOk").onclick = function(){ var d = ov.querySelector("#ppD").value || ymd(new Date()); sl.paid = {d: d, m: meth}; sl.payDate = d;
    if(ov.querySelector("#ppE").checked && window.NiagaDoc){ var N = NiagaDoc, Dd = D(), p = P(), mk = (Dd.dev || {}).id || "";
      var add = function(cat, amt, note){ if(!amt) return; var ex = {id: N.rid(), pid: p.id, mk: mk, date: d, cat: cat, vendor: sl.name, amt: N.rm(amt), method: meth === "cash" ? "cash" : "bank", ref: sl.no, note: note, slipId: sl.id, created: N.iso()}; N.stamp(Dd, ex); Dd.expenses = Dd.expenses || []; Dd.expenses.push(ex); };
      add("gaji", sl.gross, L("Gaji ", "Pay ") + monName(sl.mon) + " · " + sl.name); add("kwsp", sl.erTot, L("Caruman majikan ", "Employer contributions ") + monName(sl.mon) + " · " + sl.name); }
    save(); H.closeOverlay(); H.toast(L("Ditanda dibayar", "Marked paid")); re(); }; }
function slipPdf(sl){ if(!sl || !X.TP || !X.TP.renderSlip) return; var p = P(), pages = null;
  var ov = H.showSheet("📄 " + E(sl.no || ""), '<div id="pyPv" class="ngPv sm"><div class="ngLoad">⏳</div></div><div class="ngShare"><button class="btn gold g3d" id="pyPdf">📄 PDF</button><button class="btn alt g3d" id="pyImg">🖼 ' + L("Gambar", "Picture") + '</button><button class="btn alt g3d" id="pyWa">💬 WhatsApp</button></div>');
  X.TP.renderSlip(D(), p, sl, X.imgGet).then(function(pg){ pages = pg; var box = ov.querySelector("#pyPv"); if(!box) return; box.innerHTML = ""; pg.forEach(function(cv){ var im = document.createElement("img"); im.src = cv.toDataURL("image/jpeg", .85); im.className = "ngPg"; box.appendChild(im); }); });
  var fname = (sl.no || "slip") + "-" + String(sl.name || "").replace(/[^A-Za-z0-9]+/g, "-") + ".pdf";
  ov.querySelector("#pyPdf").onclick = function(){ if(pages && H.sharePdf) H.sharePdf(fname, X.TP.pdf(pages), L("Slip gaji ", "Payslip ") + (sl.year || monName(sl.mon))); };
  ov.querySelector("#pyImg").onclick = function(){ if(!pages) return; var du = X.TP.picture(pages); if(window.Native && H.N.shareImage) H.N.shareImage(du, ""); else { var a = document.createElement("a"); a.href = du; a.download = fname.replace(/\.pdf$/, ".jpg"); a.click(); } };
  ov.querySelector("#pyWa").onclick = function(){ var t = "💰 " + (sl.year ? L("Penyata gaji tahunan ", "Yearly pay statement ") + sl.year : L("Slip gaji ", "Payslip ") + monName(sl.mon)) + " · " + (p.name || "") + "\n" + sl.name + "\n\n" +
      sl.earn.map(function(r){ return r[0] + ": " + m(r[1]); }).join("\n") + "\n" + L("Kasar: ", "Gross: ") + m(sl.gross) + (sl.ded.length ? "\n\n" + sl.ded.map(function(r){ return r[0] + ": −" + m(r[1]); }).join("\n") : "") + "\n\n" + L("Bersih: ", "Net: ") + m(sl.net);
    if(H.N && H.N.shareText) H.N.shareText(t); else { try{ navigator.clipboard.writeText(t); }catch(e){} H.toast(L("Disalin", "Copied")); } }; }
// adjustments for one month (bonus, unpaid leave, PCB, other + / −, note)
function adjSheet(s, re){ if(!s) return; var mon = ST.mon, a = adjOf(s.id, mon), c = cfg(s), oth = (a && a.oth || []).map(function(x){ return x.n + " = " + (x.a / 100).toFixed(2); }).join("\n");
  var f = function(id, lb, v, ex){ return '<label class="stF"><span>' + lb + '</span><input class="rin" id="' + id + '" value="' + E(v) + '"' + (ex || ' inputmode="decimal"') + '></label>'; };
  var ov = H.showSheet("✏️ " + E(s.n) + " · " + E(monName(mon)), '<div class="stG3">' + f("paB", L("Bonus (RM)", "Bonus (RM)"), a ? rmIn(a.bonus) : "") + f("paU", L("Cuti tanpa gaji (hari)", "Unpaid leave (days)"), a && a.ul ? a.ul : "") + f("paT", L("PCB bulan ini (RM)", "PCB this month (RM)"), a && a.pcb != null && a.pcb !== "" ? rmIn(a.pcb) : (c.pcb ? rmIn(c.pcb) : "")) + '</div>' +
    commLines(s, mon) +
    '<label class="stF"><span>' + L("Lain-lain (satu baris: nama = RM; negatif untuk potongan)", "Other (one line each: name = RM; negative for a deduction)") + '</span><textarea class="rin" id="paO" rows="3" placeholder="' + E(L("Elaun lebih masa raya = 100\nKerosakan barang = -20", "Festive allowance = 100\nBreakage = -20")) + '">' + E(oth) + '</textarea></label>' +
    f("paN", L("Nota pada slip", "Note on the payslip"), a && a.note || "", ' maxlength="120"') +
    '<div class="mut tiny">' + L("Cuti tanpa gaji ditolak untuk gaji bulanan: gaji ÷ hari dalam bulan × hari. Kira PCB dengan kalkulator LHDN (mytax.hasil.gov.my).", "Unpaid leave applies to monthly pay: pay ÷ days in the month × days. Work out PCB with LHDN's calculator (mytax.hasil.gov.my).") + '</div>' +
    '<button class="btn gold full" id="paOk" style="margin-top:10px">' + L("Simpan", "Save") + '</button>');
  ov.querySelectorAll("[data-pcr]").forEach(function(b){ b.onclick = function(){ var p2 = b.getAttribute("data-pcr").split("|"), U = units(); ruleSheet(p2[0], p2[1], p2[0] === "item" ? itemName(p2[1]) : (U[p2[1]] || {}).name, re, s.id); }; });
  ov.querySelector("#paOk").onclick = function(){ var x = a; if(!x){ x = {id: uid(), pid: P().id, sid: s.id, mon: mon}; arr("payAdj").push(x); }
    x.bonus = sen(ov.querySelector("#paB").value); x.ul = Math.max(0, parseFloat(ov.querySelector("#paU").value) || 0); var t = ov.querySelector("#paT").value.trim(); x.pcb = t === "" ? null : sen(t);
    x.oth = ov.querySelector("#paO").value.split("\n").map(function(l){ var mm = l.match(/^(.*?)=\s*(-?[\d.,]+)\s*$/); return mm ? {n: mm[1].trim().slice(0, 40), a: sen(mm[2])} : null; }).filter(function(o){ return o && o.a; });
    x.note = ov.querySelector("#paN").value.trim(); save(); H.closeOverlay(); re(); }; }
// 0.8.23 (owner: "Gaji can also adjust if any items sales have specific commissions for any staff"): this month's commission lines for
// one person in Adjust; ✏️ sets a rule for this person only on that item or unit (it beats the rule for all staff)
function commLines(s, mon){ var c = run(s, mon); if(!c) return ""; var rows = c.comm.rows.concat(c.cb.rows); if(!rows.length) return '<div class="mut tiny" style="margin:6px 0">' + L("Tiada jualan atau tempahan dengan komisen bulan ini.", "No sales or bookings with commission this month.") + '</div>';
  return '<div class="snl">🏷 ' + L("Komisen bulan ini", "Commission this month") + '</div>' + rows.map(function(r){ return '<div class="stKV pyCm"><span>' + E(r.n) + (r.k === "item" ? ' × ' + r.q : '') + ' <small class="mut">' + E(r.how) + (r.own ? ' · ' + L("khas untuk ", "only for ") + E(s.n) : '') + '</small></span><b>' + m(r.amt) + '</b>' + (r.ref ? '<button class="chip" data-pcr="' + r.k + '|' + E(r.ref) + '">✏️</button>' : '') + '</div>'; }).join("") +
    '<div class="mut tiny">' + L("✏️ = kadar komisen khas untuk ", "✏️ = a special commission rate for ") + E(s.n) + L(" bagi barang / unit ini sahaja.", " on this item / unit only.") + '</div>'; }
// fixed pay details of one person (IC, numbers, bank, allowances, fixed deductions, statutory switches, default PCB)
function staffSheet(s, re){ if(!s) return; var c = cfg(s), li = function(l){ return l.map(function(x){ return x.n + " = " + (x.a / 100).toFixed(2) + (x.kw === false ? " *" : ""); }).join("\n"); };
  var f = function(id, lb, v, ex){ return '<label class="stF"><span>' + lb + '</span><input class="rin" id="' + id + '" value="' + E(v) + '"' + (ex || "") + '></label>'; };
  var ck = function(id, lb, on){ return '<label class="set"><span>' + lb + '</span><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + '></label>'; };
  var ov = H.showSheet("💼 " + E(s.n), '<div class="stG2">' + f("psIc", L("No. KP", "IC No."), c.ic, ' maxlength="20"') + f("psK", L("No. KWSP", "EPF No."), c.kwspNo, ' maxlength="20"') + '</div><div class="stG2">' + f("psS", L("No. PERKESO", "SOCSO No."), c.socsoNo, ' maxlength="20"') + f("psB", L("Bank", "Bank"), c.bank, ' maxlength="30"') + '</div>' + f("psA", L("No. akaun", "Account no."), c.acct, ' maxlength="30"') +
    '<label class="stF"><span>' + L("Elaun tetap bulanan (nama = RM; tambah * jika tiada KWSP)", "Fixed monthly allowances (name = RM; add * if no EPF)") + '</span><textarea class="rin" id="psAl" rows="3" placeholder="' + E(L("Elaun makan = 150\nPengangkutan = 100 *", "Meal = 150\nTransport = 100 *")) + '">' + E(li(c.allw)) + '</textarea></label>' +
    '<label class="stF"><span>' + L("Potongan tetap bulanan (nama = RM)", "Fixed monthly deductions (name = RM)") + '</span><textarea class="rin" id="psDe" rows="2" placeholder="' + E(L("Pinjaman koperasi = 50", "Cooperative loan = 50")) + '">' + E(li(c.dedF)) + '</textarea></label>' +
    ck("psKw", L("Caruman KWSP", "EPF contributions"), c.kwsp) + f("psEe", L("Kadar KWSP pekerja %", "Employee EPF rate %"), c.ee, ' inputmode="decimal"') + ck("psSo", L("Caruman PERKESO", "SOCSO contributions"), c.socso) + ck("psEi", L("Caruman SIP (EIS)", "EIS contributions"), c.eis) +
    ck("psFo", L("Pekerja asing", "Foreign worker"), c.foreign) + ck("psA6", L("Umur 60 tahun ke atas", "Aged 60 or over"), c.age60) + f("psPc", L("PCB bulanan biasa (RM)", "Usual monthly PCB (RM)"), rmIn(c.pcb), ' inputmode="decimal"') +
    '<div class="mut tiny">' + L("Maklumat ini hanya dalam telefon ini dan Drive anda. No. KP dicetak pada slip; biarkan kosong jika tidak mahu.", "This stays on this phone and in your own Drive. The IC number is printed on the payslip; leave it empty if you prefer.") + '</div>' +
    '<button class="btn gold full" id="psOk" style="margin-top:10px">' + L("Simpan", "Save") + '</button>');
  var parse = function(t){ return t.split("\n").map(function(l){ var mm = l.match(/^(.*?)=\s*([\d.,]+)\s*(\*)?\s*$/); return mm ? {n: mm[1].trim().slice(0, 40), a: sen(mm[2]), kw: !mm[3]} : null; }).filter(function(o){ return o && o.a; }); };
  var v = function(id){ return ov.querySelector(id).value.trim(); }, on = function(id){ return ov.querySelector(id).checked; };
  ov.querySelector("#psOk").onclick = function(){ s.pay2 = {ic: v("#psIc"), kwspNo: v("#psK"), socsoNo: v("#psS"), bank: v("#psB"), acct: v("#psA"), allw: parse(ov.querySelector("#psAl").value), dedF: parse(ov.querySelector("#psDe").value).map(function(x){ return {n: x.n, a: x.a}; }),
      kwsp: on("#psKw"), ee: Math.max(0, Math.min(30, parseFloat(v("#psEe")) || 0)), socso: on("#psSo"), eis: on("#psEi"), foreign: on("#psFo"), age60: on("#psA6"), pcb: sen(v("#psPc"))}; save(); H.closeOverlay(); if(re) re(); }; }
// commission rules
var KT = {item: [["", "Ikut % staf", "Staff's own %"], ["p", "% jualan", "% of the sale"], ["u", "RM seunit", "RM per unit"], ["n", "Tiada komisen", "No commission"]],
  unit: [["", "Ikut % staf", "Staff's own %"], ["p", "% tempahan", "% of the booking"], ["d", "RM semalam/sehari", "RM per night/day"], ["b", "RM setiap tempahan", "RM per booking"], ["n", "Tiada komisen", "No commission"]]};
function ruleTxt(r){ if(!r) return L("% staf", "staff %"); return r.t === "p" ? r.v + "%" : r.t === "u" ? m(r.v) + L(" seunit", " /unit") : r.t === "d" ? m(r.v) + L(" semalam", " /night") : r.t === "b" ? m(r.v) + L(" /tempahan", " /booking") : L("tiada", "none"); }
function pComm(el, re){ var R = mine("commR"), its = (D().items || []).filter(function(i){ return i.pid === P().id && !i.del; }), U = units(), ppl = people(), mon = ST.mon;
  var row = function(k, ref, name){ var rs = R.filter(function(r){ return r.k === k && r.ref === ref; }), all = rs.filter(function(r){ return !r.sid; })[0];
    return '<button class="stKV pyRule" data-pyr="' + k + '|' + E(ref) + '"><span>' + E(name) + '</span><span class="mut small">' + E(ruleTxt(all)) + (rs.length > (all ? 1 : 0) ? ' · ' + (rs.length - (all ? 1 : 0)) + L(" khas", " custom") : '') + ' ›</span></button>'; };
  var prev = ppl.map(function(s){ var c = run(s, mon); return c ? '<div class="stKV"><span>' + E(s.n) + '</span><b>' + m(c.comm.amt + c.cb.amt) + '</b></div>' : ''; }).join("");
  el.innerHTML = monNav() + '<div class="card"><b>' + L("Komisen bulan ini", "Commission this month") + '</b>' + (prev || '<div class="mut small">' + L("Tiada staf.", "No staff.") + '</div>') + '</div>' +
    '<div class="card"><b>🛒 ' + L("Barang jualan", "Sales items") + '</b>' + (its.length ? its.map(function(i){ return row("item", i.id, i.name); }).join("") : '<div class="mut small">' + L("Belum ada barang. Tambah di Barang.", "No items yet. Add them in Items.") + '</div>') + '</div>' +
    '<div class="card"><b>📅 ' + L("Unit tempahan", "Booking units") + '</b>' + (Object.keys(U).length ? Object.keys(U).map(function(id){ return row("unit", id, U[id].name); }).join("") : '<div class="mut small">' + L("Tiada unit tempahan.", "No booking units.") + '</div>') + '</div>' +
    '<div class="mut tiny">' + L("Jualan dikira untuk staf yang dipilih di kaunter (👔); tempahan untuk staf dalam borang tempahan. Peraturan untuk seorang staf mengatasi peraturan semua staf.", "Sales count for the person picked at the till (👔); bookings for the person in the booking form. A rule for one person beats the rule for everyone.") + '</div>';
  bindNav(el, re);
  el.querySelectorAll("[data-pyr]").forEach(function(b){ b.onclick = function(){ var p2 = b.getAttribute("data-pyr").split("|"); ruleSheet(p2[0], p2[1], p2[0] === "item" ? itemName(p2[1]) : (U[p2[1]] || {}).name, re); }; }); }
function ruleSheet(k, ref, name, re, only){ var ppl = people(), who = only || "", T = KT[k];
  var ov = H.showSheet("🏷 " + E(name || ""), '<div class="chips" id="rsW"><button class="chip' + (who ? "" : " on") + '" data-w="">' + L("Semua staf", "All staff") + '</button>' + ppl.map(function(s){ return '<button class="chip' + (who === s.id ? " on" : "") + '" data-w="' + s.id + '">' + E(s.n) + '</button>'; }).join("") + '</div><div id="rsB"></div>');
  var draw = function(){ var r = mine("commR").filter(function(x){ return x.k === k && x.ref === ref && (x.sid || "") === who; })[0], t = r ? r.t : "";
    ov.querySelector("#rsB").innerHTML = '<div class="chips">' + T.map(function(x){ return '<button class="chip' + (t === x[0] ? " on" : "") + '" data-t="' + x[0] + '">' + L(x[1], x[2]) + '</button>'; }).join("") + '</div>' +
      '<label class="stF" id="rsVf"' + (t && t !== "n" ? '' : ' style="display:none"') + '><span id="rsVl">' + (t === "p" ? "%" : "RM") + '</span><input class="rin" id="rsV" inputmode="decimal" value="' + E(r ? (t === "p" ? r.v : rmIn(r.v)) : "") + '"></label>' +
      '<button class="btn gold full" id="rsOk" style="margin-top:10px">' + L("Simpan", "Save") + '</button>';
    var sel = t; ov.querySelectorAll("#rsB [data-t]").forEach(function(b){ b.onclick = function(){ sel = b.getAttribute("data-t"); ov.querySelectorAll("#rsB [data-t]").forEach(function(x){ x.classList.toggle("on", x === b); }); ov.querySelector("#rsVf").style.display = sel && sel !== "n" ? "" : "none"; ov.querySelector("#rsVl").textContent = sel === "p" ? "%" : "RM"; }; });
    ov.querySelector("#rsOk").onclick = function(){ var Dd = D(); Dd.commR = arr("commR").filter(function(x){ return !(x.pid === P().id && x.k === k && x.ref === ref && (x.sid || "") === who); });
      if(sel){ var raw = ov.querySelector("#rsV").value, v = sel === "p" ? Math.max(0, Math.min(100, parseFloat(raw) || 0)) : sen(raw); if(sel === "n" || v) Dd.commR.push({id: uid(), pid: P().id, k: k, ref: ref, sid: who, t: sel, v: sel === "n" ? 0 : v}); }
      save(); H.toast(L("Disimpan", "Saved")); draw(); if(re) re(); }; };
  ov.querySelectorAll("#rsW [data-w]").forEach(function(b){ b.onclick = function(){ who = b.getAttribute("data-w"); ov.querySelectorAll("#rsW [data-w]").forEach(function(x){ x.classList.toggle("on", x === b); }); draw(); }; });
  draw(); }
// yearly
function yearOf(sid, yr){ var L0 = mine("payslips").filter(function(x){ return x.sid === sid && x.mon.slice(0, 4) === String(yr); }).sort(function(a, b){ return a.mon < b.mon ? -1 : 1; });
  var t = {n: L0.length, gross: 0, net: 0, kwEe: 0, kwEr: 0, soEe: 0, soEr: 0, eiEe: 0, eiEr: 0, pcb: 0, comm: 0, months: L0}; L0.forEach(function(x){ t.gross += x.gross; t.net += x.net; t.kwEe += (x.kw || {}).ee || 0; t.kwEr += (x.kw || {}).er || 0; t.soEe += (x.so || {}).ee || 0; t.soEr += (x.so || {}).er || 0; t.eiEe += (x.ei || {}).ee || 0; t.eiEr += (x.ei || {}).er || 0; t.pcb += x.pcb || 0;
    (x.earn || []).forEach(function(r){ if(/omisen|ommission/.test(r[0])) t.comm += r[1]; }); }); return t; }
function pYear(el, re){ var yr = ST.yr, rows = people(true).map(function(s){ return {s: s, t: yearOf(s.id, yr)}; }).filter(function(r){ return r.t.n; }), sum = rows.reduce(function(a, r){ return a + r.t.gross; }, 0);
  el.innerHTML = '<div class="card stWk"><button class="chip" id="pyYP">‹</button><b>' + yr + '</b><button class="chip" id="pyYN">›</button></div>' +
    '<div class="card stSum"><span>' + L("Jumlah gaji kasar setahun", "Gross pay for the year") + '</span><b>' + m(sum) + '</b><small>' + rows.length + L(" staf · slip yang dikunci sahaja", " staff · locked payslips only") + '</small></div>' +
    rows.map(function(r){ var t = r.t; return '<div class="card stPay"><div class="stDh"><b>' + E(r.s.n) + '</b><b class="stNet">' + m(t.gross) + '</b></div>' +
      [[L("Bulan dibayar", "Months paid"), String(t.n)], [L("Komisen", "Commission"), m(t.comm)], [L("KWSP pekerja / majikan", "EPF employee / employer"), m(t.kwEe) + " / " + m(t.kwEr)], [L("PERKESO pekerja / majikan", "SOCSO employee / employer"), m(t.soEe) + " / " + m(t.soEr)], [L("SIP pekerja / majikan", "EIS employee / employer"), m(t.eiEe) + " / " + m(t.eiEr)], [L("PCB", "PCB"), m(t.pcb)], [L("Bersih", "Net"), m(t.net)]].map(function(x){ return '<div class="stKV"><span>' + x[0] + '</span><span>' + x[1] + '</span></div>'; }).join("") +
      '<div class="stBtns"><button class="chip" data-pyy="' + r.s.id + '">📄 ' + L("Penyata tahunan PDF", "Yearly statement PDF") + '</button></div></div>'; }).join("") +
    (rows.length ? '<button class="btn alt full" id="pyCsv">⬇ CSV ' + yr + '</button>' : '<div class="card mut small">' + L("Tiada slip gaji dikunci untuk tahun ini.", "No locked payslips for this year.") + '</div>') +
    '<div class="mut tiny" style="margin-top:8px">' + L("Untuk Borang EA (sebelum akhir Februari) dan Borang E majikan. Semak dengan rekod KWSP, PERKESO dan e-PCB anda.", "For the EA form (due by the end of February) and the employer's Form E. Check against your EPF, SOCSO and e-PCB records.") + '</div>';
  el.querySelector("#pyYP").onclick = function(){ ST.yr--; re(); }; el.querySelector("#pyYN").onclick = function(){ ST.yr++; re(); };
  el.querySelectorAll("[data-pyy]").forEach(function(b){ b.onclick = function(){ var s = byId(b.getAttribute("data-pyy")), t = yearOf(s.id, yr), g = cfg(s);
    var earn = t.months.map(function(x){ return [monName(x.mon) + " · " + x.no, x.gross]; }), ded = [];
    if(t.kwEe) ded.push([L("KWSP pekerja", "EPF employee"), t.kwEe]); if(t.soEe) ded.push([L("PERKESO pekerja", "SOCSO employee"), t.soEe]); if(t.eiEe) ded.push([L("SIP pekerja", "EIS employee"), t.eiEe]); if(t.pcb) ded.push([L("PCB", "PCB"), t.pcb]);
    var other = t.months.reduce(function(a, x){ return a + x.dtot; }, 0) - t.kwEe - t.soEe - t.eiEe - t.pcb; if(other > 0) ded.push([L("Potongan lain", "Other deductions"), other]);
    var er = []; if(t.kwEr) er.push([L("KWSP majikan", "EPF employer"), t.kwEr]); if(t.soEr) er.push([L("PERKESO majikan", "SOCSO employer"), t.soEr]); if(t.eiEr) er.push([L("SIP majikan", "EIS employer"), t.eiEr]);
    slipPdf({year: yr, no: "PG-" + yr + "-" + s.n.replace(/[^A-Za-z0-9]+/g, "").slice(0, 8).toUpperCase(), from: yr + "-01-01", to: yr + "-12-31", payDate: yr + "-12-31", name: s.n, role: s.role || "", ic: g.ic, kwspNo: g.kwspNo, socsoNo: g.socsoNo, bank: g.bank, acct: g.acct, earn: earn, ded: ded, er: er, gross: t.gross, dtot: ded.reduce(function(a, x){ return a + x[1]; }, 0), net: t.net}); }; });
  var cv = el.querySelector("#pyCsv"); if(cv) cv.onclick = function(){ var q = function(v){ v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }, r2 = function(c){ return (c / 100).toFixed(2); };
    var rowsC = [["Staff", "IC", "EPF No", "Month", "Slip", "Gross", "EPF employee", "EPF employer", "SOCSO employee", "SOCSO employer", "EIS employee", "EIS employer", "PCB", "Net", "Paid"]];
    rows.forEach(function(r){ var g = cfg(r.s); r.t.months.forEach(function(x){ rowsC.push([x.name, g.ic, g.kwspNo, x.mon, x.no, r2(x.gross), r2((x.kw || {}).ee || 0), r2((x.kw || {}).er || 0), r2((x.so || {}).ee || 0), r2((x.so || {}).er || 0), r2((x.ei || {}).ee || 0), r2((x.ei || {}).er || 0), r2(x.pcb || 0), r2(x.net), x.paid ? x.paid.d : ""]); }); });
    var csv = rowsC.map(function(r){ return r.map(q).join(","); }).join("\n"), fn = "gaji-" + yr + ".csv";
    if(X.saveText) X.saveText(fn, csv, "text/csv"); else { var a = document.createElement("a"); a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv); a.download = fn; a.click(); } }; }
window.NiagaPay = {view: view, staffSheet: staffSheet, people: function(x){ X = x; H = x.H; return people(); }, _t: {kwsp: kwsp, socso: socso, eis: eis, band: band, commSales: commSales, commBook: commBook, calc: calc, ruleFor: ruleFor, nightsOf: nightsOf, cfg: cfg}};
})();
