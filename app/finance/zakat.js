/* My Ihsan 0.9.18 (owner: "make a zakat tracker to fill in any income and auto calculate 2.5% by year, and paid ticker, can combine and total
   for individual, pay by anytime. Also make it a complete zakat system calculation with company too and all other assets. Simple & intuitive.
   Integrate AI if need to upload anything").
   Finance › Zakat, five tabs:
     Summary  due vs paid this year (a ticker), per type and per person, "Pay" any time (records into the existing zakat log)
     Income   every income (typed, imported from Expense income, or read by the AI from a payslip / EA form); 2.5 % of the year
              (gross, or net after the person's own deductions), plus the monthly amount
     Wealth   savings, gold kept / worn above the uruf, silver, shares & funds, EPF withdrawn, money owed to you, own business,
              crops (5 % / 10 %, nisab in kg), livestock (goat / sheep, cattle / buffalo tables), fitrah
     Company  working-capital method: (current assets − current liabilities) × Muslim share × rate; the AI reads the balance sheet
     Payments the existing zakat log (finance.js vZakat) with receipts
   Nisab = 85 g gold × the gold price per gram (typed, or Bank Negara's Kijang Emas price on the phone). Rate 2.5 % (Hijri year)
   or 2.577 % (Gregorian year). Figures that differ by state (uruf, fitrah rate, income deductions) are typed by the person.
   A guide only: the state zakat centre's figures are the official ones.
   Storage: ihsan_zakat2 {cfg, ppl, inc, yr:{YYYY:{pid:{...}}}, co}; payments stay in ihsan_fin.zakat (+ p person, co company). */
(function(){ "use strict";
var A = null, H = null, Z = null, ST = {tab:"sum", y:null, p:"all"}, busy = "";
var KEY = "ihsan_zakat2";
function L(a, b){ return H.en() ? b : a; }
function E(s){ return H.esc(s == null ? "" : String(s)); }
function n2(v){ v = +v; return isFinite(v) ? v : 0; }
function r2(v){ return Math.round(n2(v) * 100) / 100; }
function gen(){ return !!(H.cur && H.cur() !== "RM"); }
function ld(){ Z = H.load(KEY, null) || {}; Z.cfg = Z.cfg || {}; Z.ppl = Array.isArray(Z.ppl) && Z.ppl.length ? Z.ppl : [{id:"me", n:""}]; Z.inc = Array.isArray(Z.inc) ? Z.inc : []; Z.yr = Z.yr || {}; Z.co = Array.isArray(Z.co) ? Z.co : []; }
function sv(){ H.save(KEY, Z); }
function pName(id){ var p = Z.ppl.filter(function(x){ return x.id === id; })[0]; return p ? (p.n || (p.id === "me" ? L("Saya", "Me") : "?")) : L("Saya", "Me"); }
function rate(){ return Z.cfg.haul === "m" ? 0.02577 : 0.025; }
function rateTxt(){ return Z.cfg.haul === "m" ? "2.577%" : "2.5%"; }
function nisab(){ return n2(Z.cfg.gp) * 85; }
function yd(y, p){ var Y = Z.yr[y] = Z.yr[y] || {}; return Y[p] = Y[p] || {}; }
function pids(){ return ST.p === "all" ? Z.ppl.map(function(x){ return x.id; }) : [ST.p]; }

// ---------- the sums ----------
// income: gross of the year, deductions (net method), due
function incOf(y, p){ var g = 0, m = {}; Z.inc.forEach(function(i){ if((i.p || "me") !== p || String(i.d || "").slice(0, 4) !== String(y)) return; g += n2(i.amt); var k = String(i.d).slice(5, 7); m[k] = (m[k] || 0) + n2(i.amt); });
  var d = yd(y, p), ded = Z.cfg.meth === "net" ? n2(d.dSelf) + n2(d.dSp) + n2(d.dKid) + n2(d.dPar) + n2(d.dEpf) + n2(d.dOth) : 0, base = Math.max(0, g - ded), nis = nisab();
  var due = !nis || base >= nis ? base * 0.025 : 0; return {g:g, ded:ded, base:base, due:r2(due), m:m, below:!!(nis && base < nis)}; }   /* 0.9.21: without a gold price the 2.5% still shows (nisab not checked) */
// cattle / buffalo: the most heads covered by 30s (tabi') and 40s (musinnah)
function cattle(n){ n = Math.floor(n2(n)); if(n < 30) return {t:0, m:0}; var best = {t:0, m:0, c:0}; for(var m = 0; m * 40 <= n; m++){ var t = Math.floor((n - m * 40) / 30), c = t * 30 + m * 40; if(c > best.c || (c === best.c && m > best.m)) best = {t:t, m:m, c:c}; } return best; }
function goats(n){ n = Math.floor(n2(n)); return n < 40 ? 0 : n <= 120 ? 1 : n <= 200 ? 2 : n < 400 ? 3 : Math.floor(n / 100); }
// wealth of one person in one year: each line, and the total held against the nisab
function wealthOf(y, p){ var d = yd(y, p), gp = n2(Z.cfg.gp), sp = n2(Z.cfg.sp), R = rate(), lines = [];
  var wornOver = d.uruf ? Math.max(0, n2(d.gw) - n2(d.uruf)) : 0;
  var parts = [["sv", "🏦", L("Simpanan", "Savings"), n2(d.sv)], ["gold", "🪙", L("Emas", "Gold"), (n2(d.gk) + wornOver) * gp], ["silv", "⚪", L("Perak", "Silver"), n2(d.sk) * sp],
    ["inv", "📈", L("Saham & pelaburan", "Shares & funds"), n2(d.sh)], ["rec", "🤝", L("Hutang boleh dituntut", "Money owed to you"), n2(d.rc)], ["biz", "🏪", L("Perniagaan sendiri", "Own business"), Math.max(0, n2(d.bCa) - n2(d.bCl))]];
  var dbt = n2(d.dbt), pool = Math.max(0, parts.reduce(function(a, x){ return a + x[3]; }, 0) - dbt), nis = nisab(), on = nis && pool >= nis;
  parts.forEach(function(x){ if(x[3] > 0) lines.push({k:x[0], ic:x[1], n:x[2], base:x[3], due:on ? r2(x[3] * R) : 0}); });
  if(dbt > 0 && lines.length) lines.push({k:"dbt", ic:"➖", n:L("Hutang perlu dibayar sekarang", "Debts due now"), base:-dbt, due:on ? -r2(dbt * R) : 0});
  if(!gen() && n2(d.kw) > 0) lines.push({k:"kwsp", ic:"🧓", n:L("KWSP dikeluarkan", "EPF withdrawn"), base:n2(d.kw), due:nis && n2(d.kw) >= nis ? r2(n2(d.kw) * 0.025) : 0});
  if(n2(d.crV) > 0 || n2(d.crKg) > 0){ var cnis = n2(d.crNis) || 1300.49, met = n2(d.crKg) ? n2(d.crKg) >= cnis : true; lines.push({k:"crop", ic:"🌾", n:L("Pertanian", "Crops"), base:n2(d.crV), due:met ? r2(n2(d.crV) * (d.crI === "rain" ? 0.10 : 0.05)) : 0, note:(d.crI === "rain" ? "10%" : "5%") + (n2(d.crKg) ? " · " + n2(d.crKg) + " / " + cnis + " kg" : "")}); }
  var gt = goats(d.lvG), ct = cattle(d.lvC); if(gt || ct.t || ct.m) lines.push({k:"live", ic:"🐐", n:L("Ternakan", "Livestock"), base:0, due:r2(gt * n2(d.lvGv) + ct.t * n2(d.lvTv) + ct.m * n2(d.lvMv)),
    note:[gt ? gt + " " + L("kambing", "goat(s)") : "", ct.t ? ct.t + " tabi'" : "", ct.m ? ct.m + " musinnah" : ""].filter(Boolean).join(" · ")});
  if(n2(d.fN) > 0) lines.push({k:"fitrah", ic:"🍚", n:L("Zakat fitrah", "Zakat fitrah"), base:0, due:r2(n2(d.fN) * n2(d.fR)), note:n2(d.fN) + " × " + (H.cur ? H.cur() : "RM") + " " + n2(d.fR)});
  return {lines:lines, pool:pool, on:on}; }
function coDue(c){ var nis = nisab(), wc = Math.max(0, n2(c.cash) + n2(c.inv) + n2(c.rec) + n2(c.oca) - n2(c.cl)), share = Math.min(100, Math.max(0, c.own == null || c.own === "" ? 100 : n2(c.own))) / 100, base = wc * share;
  return {wc:wc, base:base, due:nis && base >= nis ? r2(base * rate()) : 0}; }
function paid(y, f){ var D = A.D; return (D.zakat || []).filter(function(z){ return String(z.d || "").slice(0, 4) === String(y) && f(z); }).reduce(function(a, z){ return a + n2(z.amt); }, 0); }
// per person: due by type and paid
function personSum(y, p){ var inc = incOf(y, p), w = wealthOf(y, p), rows = [];
  if(inc.due || inc.g) rows.push({k:"pendapatan", ic:"💼", n:L("Pendapatan", "Income"), due:inc.due});
  w.lines.forEach(function(x){ rows.push({k:x.k, ic:x.ic, n:x.n, due:x.due}); });
  var due = rows.reduce(function(a, x){ return a + x.due; }, 0), pd = paid(y, function(z){ return (z.p || "me") === p && !z.co; });
  return {rows:rows, due:r2(due), paid:r2(pd)}; }

// ---------- AI (reuses the app's online AI: Settings › Online AI, Gemini by default) ----------
function aiKey(){ try{ var c = JSON.parse(localStorage.getItem("ihsan_halal_ai") || "{}") || {}; return !!(c.keys && Object.keys(c.keys).some(function(k){ return c.keys[k]; })); }catch(e){ return false; } }
function needAI(cb){ var go = function(){ if(window.HalalAI){ cb(); return; } var s = document.createElement("script"); s.src = "halal/halal_ai.js"; s.onload = cb; s.onerror = function(){ H.toast(L("AI tidak dapat dimuatkan", "Could not load the AI")); }; document.head.appendChild(s); };
  if(aiKey()) go(); else { H.toast(L("Hidupkan AI dahulu: Tetapan › AI dalam talian", "Turn on the AI first: Settings › Online AI")); } }
function pickFile(cb){ var N = H.N;
  if(window.Native && N && N.pickBin){ var h = function(r){ H.off("binfile", h); if(!r || r.cancel) return; if(r.error || !r.b64){ H.toast(L("Fail tidak dapat dibuka", "The file could not be opened")); return; } cb("data:" + r.mime + ";base64," + r.b64); }; H.on("binfile", h); N.pickBin(); return; }
  var inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/pdf,image/*"; inp.onchange = function(){ var f = inp.files && inp.files[0]; if(!f) return; var rd = new FileReader(); rd.onload = function(){ cb(rd.result); }; rd.readAsDataURL(f); }; inp.click(); }
function pdfPages(b64){ var LIB = "books/lib/"; var ld_ = function(src){ return new Promise(function(res, rej){ if(window.pdfjsLib){ res(); return; } var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); };
  return ld_(LIB + "pdf.min.js").then(function(){ var P = window.pdfjsLib; P.GlobalWorkerOptions.workerSrc = LIB + "pdf.worker.min.js"; var raw = atob(b64), u8 = new Uint8Array(raw.length); for(var i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i); return P.getDocument({data:u8}).promise; })
    .then(function(doc){ var n = Math.min(doc.numPages, 4), out = [], chain = Promise.resolve();
      for(var k = 1; k <= n; k++) (function(k){ chain = chain.then(function(){ return doc.getPage(k); }).then(function(pg){ var vp = pg.getViewport({scale:1.6}), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height; return pg.render({canvasContext:c.getContext("2d"), viewport:vp}).promise.then(function(){ out.push(c.toDataURL("image/jpeg", 0.8)); }); }); })(k);
      return chain.then(function(){ return out; }); }); }
function shrink(url){ return new Promise(function(res){ var im = new Image(); im.onload = function(){ var k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.82)); }; im.onerror = function(){ res(url); }; im.src = url; }); }
function parseJson(t){ var m = String(t || "").replace(/```json|```/g, "").match(/[\[{][\s\S]*[\]}]/); if(!m) return null; try{ return JSON.parse(m[0]); }catch(e){ return null; } }
// read a document: ask = what to return (JSON), done(j)
function aiRead(what, ask, done){ needAI(function(){ pickFile(function(u){ busy = L("AI sedang membaca ", "The AI is reading the ") + what + "…"; draw();
  var pages = /^data:application\/pdf/.test(u) ? pdfPages(u.split(",")[1]) : Promise.resolve([u]);
  pages.then(function(ps){ return Promise.all(ps.map(shrink)); }).then(function(us){
    if(window.Att) try{ us.forEach(function(x){ Att.put(x, {src:"zakat", ai:true}); }); }catch(e){}
    return window.HalalAI.complete([{role:"user", content:[{type:"text", text:ask + " Numbers as plain numbers (no currency, no commas). Reply ONLY with JSON."}].concat(us.map(function(x){ return {type:"image_url", image_url:{url:x}}; }))}], 900, L, "", "zakat"); })
  .then(function(r){ busy = ""; var j = parseJson(r.text); if(!j) throw new Error(L("Tiada angka dijumpai. Cuba gambar yang lebih jelas.", "No figures found. Try a clearer picture.")); done(j); draw(); })
  .catch(function(e){ busy = ""; draw(); H.toast("⚠️ " + (e && e.message || e)); }); }); }); }

// ---------- view ----------
var root = null;
function draw(){ if(!root || !document.body.contains(root)) return; var v = document.getElementById("view"), y = v ? v.scrollTop : 0; view(root); if(v) v.scrollTop = y; }
function money(n){ return A.rm(n); }
function bar(paidN, dueN){ var pc = dueN > 0 ? Math.min(100, Math.round(paidN * 100 / dueN)) : (paidN > 0 ? 100 : 0); return '<div class="zkBar"><i style="width:' + pc + '%"></i></div>'; }
function tabs(){ var T = [["sum", "📊", L("Ringkasan", "Summary")], ["inc", "💼", L("Pendapatan", "Income")], ["har", "🏦", L("Harta", "Wealth")], ["co", "🏢", L("Syarikat", "Company")], ["pay", "🧾", L("Bayaran", "Payments")]];
  return '<div class="chips zkTabs">' + T.map(function(t){ return '<button class="chip g3d' + (ST.tab === t[0] ? ' on' : '') + '" data-zk="' + t[0] + '">' + t[1] + ' ' + E(t[2]) + '</button>'; }).join("") + '</div>'; }
function topRow(){ var y = ST.y;
  var pp = '<div class="chips zkPpl">' + (Z.ppl.length > 1 ? '<button class="chip' + (ST.p === "all" ? ' on' : '') + '" data-zp="all">👪 ' + L("Semua", "Everyone") + '</button>' : '') +
    Z.ppl.map(function(p){ return '<button class="chip' + (ST.p === p.id || (Z.ppl.length === 1) ? ' on' : '') + '" data-zp="' + E(p.id) + '">' + E(pName(p.id)) + '</button>'; }).join("") + '<button class="chip" id="zkPAdd">＋ ' + L("Orang", "Person") + '</button></div>';
  if(ST.tab === "pay") return '';
  return '<div class="zkYr"><button class="chip" data-zy="-1" aria-label="' + L("Tahun sebelum", "Previous year") + '">‹</button><b>' + y + '</b><button class="chip" data-zy="1" aria-label="' + L("Tahun seterusnya", "Next year") + '">›</button></div>' + (ST.tab === "co" || ST.tab === "pay" ? '' : pp); }
function nisCard(){ var nis = nisab();
  return '<details class="card zkNis"' + (nis ? '' : ' open') + '><summary><b>⚖️ ' + L("Nisab ", "Nisab ") + (nis ? money(nis) : '—') + '</b> <span class="mut small">' + L("· kadar ", "· rate ") + rateTxt() + '</span></summary>' +
    '<div class="f2">' + A.fld("zkGp", L("Harga emas 1 g", "Gold price per gram"), Z.cfg.gp || "", "number", ' inputmode="decimal" step="0.01"') + A.fld("zkSp", L("Harga perak 1 g (jika ada)", "Silver price per gram (if any)"), Z.cfg.sp || "", "number", ' inputmode="decimal" step="0.01"') + '</div>' +
    (!gen() && window.Native && window.oaRun ? '<button class="btn alt full g3d" id="zkBnm">🏦 ' + L("Ambil harga emas hari ini (Bank Negara)", "Get today's gold price (Bank Negara)") + '</button>' : '') +
    '<div class="snl">' + L("Tahun haul", "Haul year") + '</div><div class="chips fseg"><button class="chip' + (Z.cfg.haul !== "m" ? ' on' : '') + '" data-zh="h">' + L("Hijrah · 2.5%", "Hijri · 2.5%") + '</button><button class="chip' + (Z.cfg.haul === "m" ? ' on' : '') + '" data-zh="m">' + L("Masihi · 2.577%", "Gregorian · 2.577%") + '</button></div>' +
    '<div class="mut tiny">' + L("Nisab = 85 g emas × harga emas. Pusat zakat negeri menetapkan nisab dan kadar rasmi; semak di laman mereka.", "Nisab = 85 g of gold × the gold price. Your state zakat centre sets the official nisab and rates; check its site.") + '</div></details>'; }
function vSum(){ var y = ST.y, ids = pids(), tot = {due:0, paid:0}, per = [], byK = {};
  ids.forEach(function(p){ var s = personSum(y, p); tot.due += s.due; tot.paid += s.paid; per.push({p:p, s:s}); s.rows.forEach(function(r){ byK[r.k] = byK[r.k] || {ic:r.ic, n:r.n, due:0, paid:0}; byK[r.k].due += r.due; }); });
  var coT = {due:0, paid:0}; if(ST.p === "all" || Z.ppl.length === 1) Z.co.forEach(function(c){ if(+c.y !== +y) return; coT.due += coDue(c).due; coT.paid += paid(y, function(z){ return z.co === c.id; }); });
  (A.D.zakat || []).forEach(function(z){ if(String(z.d || "").slice(0, 4) !== String(y) || z.co || ids.indexOf(z.p || "me") < 0) return; var k = z.t === "simpanan" ? "sv" : z.t === "emas" ? "gold" : z.t === "saham" ? "inv" : z.t === "niaga" ? "biz" : z.t === "tani" ? "crop" : z.t; if(byK[k]) byK[k].paid += n2(z.amt); });
  var bal = Math.max(0, r2(tot.due - tot.paid));
  var h = '<div class="card zkTick"><div class="zkTT">' + L("Zakat ", "Zakat ") + y + (ST.p !== "all" && Z.ppl.length > 1 ? ' · ' + E(pName(ST.p)) : '') + '</div>' +
    '<div class="zkNums"><div><small>' + L("Wajib", "Due") + '</small><b>' + money(tot.due) + '</b></div><div><small>' + L("Dibayar", "Paid") + '</small><b class="fpos">' + money(tot.paid) + '</b></div><div><small>' + L("Baki", "Left") + '</small><b>' + money(bal) + '</b></div></div>' + bar(tot.paid, tot.due) +
    (tot.due || tot.paid ? '' : '<div class="mut small" style="margin-top:8px">' + L("Isi pendapatan atau harta di tab sebelah; zakat dikira sendiri.", "Fill in income or wealth in the next tabs; the zakat works itself out.") + '</div>') +
    '<button class="btn gold full g3d" id="zkPay">＋ ' + L("Bayar / rekod bayaran", "Pay / record a payment") + (bal ? ' · ' + money(bal) : '') + '</button></div>';
  var ks = Object.keys(byK); if(ks.length) h += '<div class="card"><h3>' + L("Mengikut jenis", "By type") + '</h3>' + ks.map(function(k){ var r = byK[k]; return '<div class="zkRow"><span>' + r.ic + ' ' + E(r.n) + '</span><span class="zkR"><b>' + money(r.due) + '</b><small>' + L("dibayar ", "paid ") + money(r.paid) + '</small></span></div>' + bar(r.paid, r.due); }).join("") + '</div>';
  if(ST.p === "all" && Z.ppl.length > 1) h += '<div class="card"><h3>' + L("Mengikut orang", "By person") + '</h3>' + per.map(function(x){ return '<button class="zkRow fbtn" data-zp="' + E(x.p) + '"><span>👤 ' + E(pName(x.p)) + '</span><span class="zkR"><b>' + money(x.s.due) + '</b><small>' + L("dibayar ", "paid ") + money(x.s.paid) + '</small></span></button>' + bar(x.s.paid, x.s.due); }).join("") + '<div class="ftot"><span>' + L("Jumlah isi rumah", "Household total") + '</span><b>' + money(tot.due) + '</b></div></div>';
  if(coT.due || coT.paid) h += '<div class="card"><h3>🏢 ' + L("Syarikat", "Companies") + '</h3><div class="zkRow"><span>' + L("Wajib", "Due") + '</span><span class="zkR"><b>' + money(coT.due) + '</b><small>' + L("dibayar ", "paid ") + money(coT.paid) + '</small></span></div>' + bar(coT.paid, coT.due) + '</div>';
  return h + nisCard(); }
// 0.9.21 (owner: "fixed monthly income, extra income any month, paid some in Ramadan; now hard to fill every month. Make the whole calendar's months
// ready, bulk fill salary, add extras, see 2.5% clearly, tick paid, upload a receipt"): the Income tab is a 12-month sheet. Salary rows are inc entries
// with k:"sal" (one a month), extras are any other entry. A month is paid when a zakat payment (finance.js log) lists it in mo:["YYYY-MM"].
function MN(){ return H.en() ? ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"] : ["Jan","Feb","Mac","Apr","Mei","Jun","Jul","Ogo","Sep","Okt","Nov","Dis"]; }
function ymOf(y, m){ return y + "-" + (m < 10 ? "0" : "") + m; }
function monthOf(y, p, m){ var ym = ymOf(y, m), sal = null, ex = []; Z.inc.forEach(function(i){ if((i.p || "me") !== p || String(i.d || "").slice(0, 7) !== ym) return; if(i.k === "sal" && !sal) sal = i; else ex.push(i); });
  var t = (sal ? n2(sal.amt) : 0) + ex.reduce(function(a, i){ return a + n2(i.amt); }, 0), d = yd(y, p), ded = Z.cfg.meth === "net" ? (n2(d.dSelf) + n2(d.dSp) + n2(d.dKid) + n2(d.dPar) + n2(d.dEpf) + n2(d.dOth)) / 12 : 0;
  return {ym:ym, sal:sal, ex:ex, t:t, z:t ? r2(Math.max(0, t - ded) * 0.025) : 0}; }
function payOf(p, ym){ return (A.D.zakat || []).filter(function(z){ return (z.p || "me") === p && !z.co && Array.isArray(z.mo) && z.mo.indexOf(ym) >= 0; })[0] || null; }
function vInc(){ var y = ST.y, p = ST.p === "all" ? "me" : ST.p, s = incOf(y, p), M = MN(), now = new Date(), curM = now.getFullYear() === y ? now.getMonth() + 1 : (y < now.getFullYear() ? 12 : 0);
  var ms = [], tot = 0, tz = 0, todo = 0, upto = 0, pdM = 0; for(var m = 1; m <= 12; m++){ var o = monthOf(y, p, m); o.m = m; o.pay = payOf(p, o.ym); ms.push(o); tot += o.t; tz += o.z; if(o.pay) pdM += o.z; else if(o.z && m <= curM){ todo += o.z; } if(m <= curM) upto += o.z; }
  var pdAll = paid(y, function(z){ return (z.p || "me") === p && !z.co && (z.t === "pendapatan" || (Array.isArray(z.mo) && z.mo.length)); }), left = Math.max(0, r2(tz - pdAll));
  var salNow = (ms.filter(function(o){ return o.sal; }).slice(-1)[0] || {}).sal;
  var h = (ST.p === "all" && Z.ppl.length > 1 ? '<div class="mut small" style="margin:0 4px 8px">' + L("Pendapatan untuk: ", "Income for: ") + '<b>' + E(pName(p)) + '</b></div>' : '') +
    '<div class="card zkTick"><div class="zkNums"><div><small>' + L("Pendapatan ", "Income ") + y + '</small><b>' + money(tot) + '</b></div><div><small>' + L("Zakat 2.5%", "Zakat 2.5%") + '</small><b class="fpos">' + money(s.below ? 0 : tz) + '</b></div><div><small>' + L("Dibayar", "Paid") + '</small><b>' + money(pdAll) + '</b></div></div>' + bar(pdAll, tz) +
    '<div class="zkRow small"><span>' + L("Terkumpul hingga bulan ini", "Due so far this year") + '</span><b>' + money(upto) + '</b></div><div class="zkRow small"><span>' + L("Baki tahun ini", "Left this year") + '</span><b>' + money(left) + '</b></div>' +
    (s.below ? '<div class="mut small">' + L("Pendapatan setahun di bawah nisab (", "The year's income is below the nisab (") + money(nisab()) + L("): zakat pendapatan mungkin tidak wajib.", "): income zakat may not be due.") + '</div>' : '') +
    (!nisab() ? '<div class="mut tiny">' + L("Nisab belum disemak: masukkan harga emas di Ringkasan.", "Nisab not checked: enter the gold price in Summary.") + '</div>' : '') +
    (todo && !s.below ? '<button class="btn gold full g3d" id="zkPayMo">✓ ' + L("Bayar bulan yang belum dibayar · ", "Pay the unpaid months · ") + money(todo) + '</button>' : '') + '</div>';
  // bulk salary
  h += '<div class="card zkBulk"><h3>💼 ' + L("Gaji tetap sebulan", "Fixed monthly salary") + '</h3><div class="zkBR">' + A.fld("zkSal", L("Gaji kasar", "Gross salary"), salNow ? salNow.amt : "", "number", ' inputmode="decimal" step="0.01"') +
    '<label class="fl">' + L("Dari", "From") + '<select id="zkSF">' + M.map(function(x, i){ return '<option value="' + (i + 1) + '"' + (i === 0 ? ' selected' : '') + '>' + x + '</option>'; }).join("") + '</select></label>' +
    '<label class="fl">' + L("Hingga", "To") + '<select id="zkST">' + M.map(function(x, i){ return '<option value="' + (i + 1) + '"' + (i === 11 ? ' selected' : '') + '>' + x + '</option>'; }).join("") + '</select></label></div>' +
    '<button class="btn alt full g3d" id="zkSFill">⇊ ' + L("Isi semua bulan", "Fill these months") + '</button></div>';
  // the 12 months
  h += '<div class="card zkMs"><div class="zkMh"><span>' + L("Bulan", "Month") + '</span><span>' + L("Pendapatan", "Income") + '</span><span>2.5%</span><span>' + L("Bayar", "Paid") + '</span></div>' + ms.map(function(o){
    var ph = o.pay && (o.pay.ph || []).length;
    return '<div class="zkM' + (o.m === curM && now.getFullYear() === y ? ' now' : '') + (o.t ? '' : ' empty') + '"><button class="zkMo" data-zmo="' + o.m + '"><b>' + M[o.m - 1] + '</b><span class="zkMi">' + (o.t ? money(o.t) : '<i>' + L("＋ isi", "＋ fill") + '</i>') + (o.ex.length ? '<small>' + (o.sal ? money(o.sal.amt) + ' + ' : '') + o.ex.length + ' ' + L("tambahan", "extra") + '</small>' : '') + '</span><span class="zkMz">' + (o.z ? money(o.z) : '–') + '</span></button>' +
      (o.z || o.pay ? '<button class="zkPd' + (o.pay ? ' on' : '') + '" data-zpd="' + o.m + '" aria-label="' + (o.pay ? L("Sudah dibayar", "Paid") : L("Tanda dibayar", "Mark paid")) + '">' + (o.pay ? '✓' + (ph ? '<small>🧾</small>' : '') : '') + '</button>' : '<span class="zkPd none"></span>') + '</div>'; }).join("") +
    '<div class="zkM tot"><span><b>' + L("Jumlah", "Total") + '</b></span><b>' + money(tot) + '</b><b class="fpos">' + money(tz) + '</b><span></span></div></div>';
  h += '<div class="btns zkAdd"><button class="btn alt g3d" id="zkIAi" style="flex:1">📷 ' + L("Slip gaji / EA (AI)", "Payslip / EA (AI)") + '</button><button class="btn alt g3d" id="zkIExp" style="flex:1">⇣ ' + L("Dari Perbelanjaan", "From Expenses") + '</button></div>';
  h += '<details class="card"' + (Z.cfg.meth === "net" ? ' open' : '') + '><summary><b>🧮 ' + L("Cara kira", "How it is worked out") + '</b></summary><div class="chips fseg"><button class="chip' + (Z.cfg.meth !== "net" ? ' on' : '') + '" data-zm="gross">' + L("Kasar (tanpa tolakan)", "Gross (no deductions)") + '</button><button class="chip' + (Z.cfg.meth === "net" ? ' on' : '') + '" data-zm="net">' + L("Bersih (selepas tolakan)", "Net (after deductions)") + '</button></div>' +
    (Z.cfg.meth === "net" ? (function(d){ return '<div class="mut tiny">' + L("Masukkan jumlah setahun mengikut had kifayah pusat zakat negeri anda (dibahagi 12 untuk setiap bulan).", "Enter yearly amounts from your state zakat centre's allowances (had kifayah); each month takes a twelfth.") + '</div><div class="f2">' + A.fld("zkDSelf", L("Diri sendiri", "Yourself"), d.dSelf || "", "number", ' inputmode="decimal"') + A.fld("zkDSp", L("Isteri / suami", "Spouse"), d.dSp || "", "number", ' inputmode="decimal"') + '</div><div class="f2">' + A.fld("zkDKid", L("Anak-anak", "Children"), d.dKid || "", "number", ' inputmode="decimal"') + A.fld("zkDPar", L("Ibu bapa", "Parents"), d.dPar || "", "number", ' inputmode="decimal"') + '</div><div class="f2">' + A.fld("zkDEpf", L("Caruman KWSP", "EPF contribution"), d.dEpf || "", "number", ' inputmode="decimal"') + A.fld("zkDOth", L("Lain-lain", "Other"), d.dOth || "", "number", ' inputmode="decimal"') + '</div><div class="zkRow"><span>' + L("Selepas tolakan", "After deductions") + '</span><b>' + money(s.base) + '</b></div>'; })(yd(y, p)) : '') + '</details>';
  return h; }
// one month: the salary, the extras (add / change / remove), its 2.5% and whether it is paid
function monthSheet(m){ var y = ST.y, p = ST.p === "all" ? "me" : ST.p, o = monthOf(y, p, m), pay = payOf(p, o.ym), M = MN(), ex = o.ex.map(function(i){ return {id:i.id, amt:i.amt, note:i.note || ""}; });
  var body = function(){ var t = n2((document.getElementById("zkMS") || {}).value != null ? document.getElementById("zkMS").value : (o.sal ? o.sal.amt : 0)) + ex.reduce(function(a, i){ return a + n2(i.amt); }, 0);
    return A.fld("zkMS", L("Gaji", "Salary"), o.sal ? o.sal.amt : "", "number", ' inputmode="decimal" step="0.01"') +
      '<div class="snl">' + L("Pendapatan tambahan (bonus, elaun, sewa, kerja sambilan…)", "Extra income (bonus, allowance, rent, side work…)") + '</div><div id="zkMX">' + ex.map(function(i, k){ return '<div class="zkXr"><input class="rin" data-xn="' + k + '" value="' + E(i.note) + '" placeholder="' + E(L("Nota", "Note")) + '"><input class="rin" data-xa="' + k + '" type="number" inputmode="decimal" step="0.01" value="' + E(i.amt) + '"><button class="chip" data-xx="' + k + '" aria-label="' + E(L("Buang", "Remove")) + '">✕</button></div>'; }).join("") + '</div>' +
      '<button class="btn alt full g3d" id="zkMXa">＋ ' + L("Tambahan", "Extra") + '</button>' +
      '<div class="zkRow"><span>' + L("Jumlah bulan ini", "This month's total") + '</span><b id="zkMT">' + money(t) + '</b></div><div class="zkRow"><span>' + L("Zakat 2.5%", "Zakat 2.5%") + '</span><b class="fpos" id="zkMZ">' + money(t * 0.025) + '</b></div>' +
      (pay ? '<button class="btn alt full g3d" id="zkMP">✓ ' + L("Dibayar ", "Paid ") + money(pay.amt) + ' · ' + A.dstr(pay.d) + ((pay.ph || []).length ? ' · 🧾 ' + pay.ph.length : ' · ' + L("tambah resit", "add a receipt")) + '</button>' : '') +
      '<div class="btns"><button class="btn gold g3d" id="zkMOk" style="flex:1">' + L("Simpan", "Save") + '</button>' + (pay ? '' : '<button class="btn alt g3d" id="zkMOkP" style="flex:1">' + L("Simpan & bayar", "Save & pay") + '</button>') + '</div>'; };
  var ov = H.showSheet("📅 " + M[m - 1] + " " + y, body()), sh = ov.querySelector(".shb") || ov;
  var grab = function(){ [].forEach.call(sh.querySelectorAll("[data-xn]"), function(e){ ex[+e.getAttribute("data-xn")].note = e.value.slice(0, 60); }); [].forEach.call(sh.querySelectorAll("[data-xa]"), function(e){ ex[+e.getAttribute("data-xa")].amt = e.value; }); };
  var sum = function(){ grab(); var t = n2(sh.querySelector("#zkMS").value) + ex.reduce(function(a, i){ return a + n2(i.amt); }, 0); sh.querySelector("#zkMT").textContent = money(t); sh.querySelector("#zkMZ").textContent = money(t * 0.025); return t; };
  var save = function(){ grab(); var sal = A.num(sh.querySelector("#zkMS").value), d = o.ym + "-25";
    Z.inc = Z.inc.filter(function(i){ return !((i.p || "me") === p && String(i.d || "").slice(0, 7) === o.ym); });
    if(sal) Z.inc.push({id:o.sal ? o.sal.id : A.uid(), p:p, d:o.sal ? o.sal.d : d, amt:sal, note:L("Gaji", "Salary"), k:"sal"});
    ex.forEach(function(i){ var a = A.num(i.amt); if(!a) return; var old = o.ex.filter(function(x){ return x.id === i.id; })[0] || {}; var r = {}; for(var k in old) r[k] = old[k]; r.id = i.id || A.uid(); r.p = p; r.d = old.d || d; r.amt = a; r.note = String(i.note || "").trim(); delete r.k; Z.inc.push(r); });
    sv(); };
  var bindS = function(){ sh.querySelector("#zkMS").oninput = sum; [].forEach.call(sh.querySelectorAll("[data-xa],[data-xn]"), function(e){ e.oninput = sum; });
    [].forEach.call(sh.querySelectorAll("[data-xx]"), function(b){ b.onclick = function(){ grab(); var sv0 = sh.querySelector("#zkMS").value; ex.splice(+b.getAttribute("data-xx"), 1); sh.innerHTML = body(); sh.querySelector("#zkMS").value = sv0; bindS(); sum(); }; });
    sh.querySelector("#zkMXa").onclick = function(){ grab(); var sv0 = sh.querySelector("#zkMS").value; ex.push({id:"", amt:"", note:""}); sh.innerHTML = body(); sh.querySelector("#zkMS").value = sv0; bindS(); var l = sh.querySelectorAll("[data-xa]"); if(l.length) l[l.length - 1].focus(); };
    sh.querySelector("#zkMOk").onclick = function(){ save(); H.closeOverlay(); draw(); };
    var sp = sh.querySelector("#zkMOkP"); if(sp) sp.onclick = function(){ save(); H.closeOverlay(); draw(); setTimeout(function(){ payMonths([m]); }, 60); };
    var mp = sh.querySelector("#zkMP"); if(mp) mp.onclick = function(){ save(); H.closeOverlay(); draw(); setTimeout(function(){ if(A.zOpen) A.zOpen(pay.id); else A.zEdit(pay.id); }, 60); }; };
  bindS(); }
// pay months: one payment in the zakat log covering them (amount = their 2.5%, changeable), receipts added in the same form
function payMonths(list){ var y = ST.y, p = ST.p === "all" ? "me" : ST.p, M = MN(), mo = [], amt = 0;
  list.forEach(function(m){ var o = monthOf(y, p, m); if(!o.z || payOf(p, o.ym)) return; mo.push(o.ym); amt += o.z; });
  if(!mo.length){ H.toast(L("Tiada bulan untuk dibayar", "No month to pay")); return; }
  var nm = mo.map(function(x){ return M[+x.slice(5) - 1]; }), note = (nm.length > 2 ? nm[0] + "–" + nm[nm.length - 1] : nm.join(", ")) + " " + y;
  A.zEdit(null, {t:"pendapatan", amt:r2(amt).toFixed(2), p:p, mo:mo, note:note, d:A.ymd(new Date())}); }
// fixed salary in many months at once; a month's old entry of the same amount with no type becomes its salary (no double count)
function fillSal(sal, a, b){ var y = ST.y, p = ST.p === "all" ? "me" : ST.p, n = 0; if(a > b){ var t = a; a = b; b = t; }
  for(var m = a; m <= b; m++){ var ym = ymOf(y, m), have = Z.inc.filter(function(i){ return (i.p || "me") === p && String(i.d || "").slice(0, 7) === ym; }), s0 = have.filter(function(i){ return i.k === "sal"; })[0];
    if(!s0){ s0 = have.filter(function(i){ return !i.k && !i.ai && r2(i.amt) === r2(sal); })[0]; if(s0) s0.k = "sal"; }
    if(s0){ s0.amt = sal; s0.note = L("Gaji", "Salary"); } else Z.inc.push({id:A.uid(), p:p, d:ym + "-25", amt:sal, note:L("Gaji", "Salary"), k:"sal"}); n++; }
  sv(); return n; }
function F(id, lab, k, d, ph){ return A.fld(id, lab, d[k] == null ? "" : d[k], "number", ' inputmode="decimal" data-zf="' + k + '"' + (ph ? ' placeholder="' + E(ph) + '"' : '')); }
function vHar(){ var y = ST.y, p = ST.p === "all" ? "me" : ST.p, d = yd(y, p), w = wealthOf(y, p), tot = w.lines.reduce(function(a, x){ return a + x.due; }, 0);
  var sec = function(id, ic, t, body, open){ return '<details class="card zkSec" data-sec="' + id + '"' + (open ? ' open' : '') + '><summary><b>' + ic + ' ' + E(t) + '</b>' + (function(){ var l = w.lines.filter(function(x){ return x.k === id || (id === "gold" && x.k === "silv") || (id === "live" && x.k === "live"); }), s = l.reduce(function(a, x){ return a + x.due; }, 0); return s ? '<span class="zkDue">' + money(s) + '</span>' : ''; })() + '</summary>' + body + '</details>'; };
  var h = (ST.p === "all" && Z.ppl.length > 1 ? '<div class="mut small" style="margin:0 4px 8px">' + L("Harta untuk: ", "Wealth for: ") + '<b>' + E(pName(p)) + '</b></div>' : '') +
    '<div class="card zkTick"><div class="zkNums"><div><small>' + L("Harta dikira", "Wealth counted") + '</small><b>' + money(w.pool) + '</b></div><div><small>' + L("Zakat", "Zakat") + '</small><b class="fpos">' + money(tot) + '</b></div></div>' +
    '<div class="mut small">' + (!nisab() ? L("Masukkan harga emas di Ringkasan untuk nisab.", "Enter the gold price in Summary for the nisab.") : w.on ? L("Cukup nisab: ", "Meets the nisab: ") + rateTxt() + L(" bagi setiap harta.", " on each kind.") : L("Belum cukup nisab (", "Below the nisab (") + money(nisab()) + ').') + '</div></div>' +
    '<button class="btn alt full g3d" id="zkHAi">📷 ' + L("Baca penyata (bank, KWSP, saham) dengan AI", "Read a statement (bank, EPF, shares) with AI") + '</button>';
  h += sec("sv", "🏦", L("Simpanan & tunai", "Savings & cash"), '<div class="mut tiny">' + L("Baki terendah sepanjang tahun haul (cara kebanyakan pusat zakat), semua akaun dicampur.", "The lowest balance over the haul year (most zakat centres' way), all accounts together.") + '</div>' + F("zkSv", L("Baki", "Balance"), "sv", d), !!d.sv);
  h += sec("gold", "🪙", L("Emas & perak", "Gold & silver"), '<div class="f2">' + F("zkGk", L("Emas simpanan (g)", "Gold kept (g)"), "gk", d) + F("zkGw", L("Emas dipakai (g)", "Gold worn (g)"), "gw", d) + '</div><div class="f2">' + F("zkUr", L("Uruf negeri (g)", "State uruf (g)"), "uruf", d, L("ikut negeri", "per state")) + F("zkSk", L("Perak (g)", "Silver (g)"), "sk", d) + '</div><div class="mut tiny">' + L("Emas dipakai hanya dizakat melebihi uruf yang ditetapkan negeri anda.", "Worn gold is only zakatable above the uruf your state sets.") + '</div>', !!(d.gk || d.gw || d.sk));
  h += sec("inv", "📈", L("Saham, unit amanah & pelaburan", "Shares, unit trusts & investments"), F("zkSh", L("Nilai pasaran pada hujung haul", "Market value at the end of the haul"), "sh", d) + '<div class="mut tiny">' + L("Termasuk ASB, unit amanah, saham patuh syariah, akaun emas.", "Includes ASB, unit trusts, shariah stocks, gold accounts.") + '</div>', !!d.sh);
  if(!gen()) h += sec("kwsp", "🧓", L("KWSP dikeluarkan", "EPF withdrawn"), F("zkKw", L("Jumlah dikeluarkan tahun ini", "Amount withdrawn this year"), "kw", d), !!d.kw);
  h += sec("rec", "🤝", L("Hutang orang kepada anda", "Money owed to you"), F("zkRc", L("Yang dijangka dibayar", "Expected to be repaid"), "rc", d), !!d.rc);
  h += sec("biz", "🏪", L("Perniagaan sendiri (enterprise)", "Own business (sole trader)"), '<div class="f2">' + F("zkBCa", L("Aset semasa", "Current assets"), "bCa", d) + F("zkBCl", L("Liabiliti semasa", "Current liabilities"), "bCl", d) + '</div><div class="mut tiny">' + L("Tunai, stok, penghutang tolak hutang jangka pendek. Untuk Sdn Bhd guna tab Syarikat.", "Cash, stock, receivables less short-term debts. For a company use the Company tab.") + '</div>', !!(d.bCa || d.bCl));
  h += sec("dbt", "➖", L("Hutang perlu dibayar sekarang", "Debts due now"), F("zkDbt", L("Ditolak daripada harta di atas", "Taken off the wealth above"), "dbt", d), !!d.dbt);
  h += sec("crop", "🌾", L("Pertanian", "Crops"), '<div class="f2">' + F("zkCrKg", L("Hasil (kg)", "Harvest (kg)"), "crKg", d) + F("zkCrV", L("Nilai jualan", "Sale value"), "crV", d) + '</div><div class="chips fseg"><button class="chip' + (d.crI !== "rain" ? ' on' : '') + '" data-zci="irr">' + L("Disiram / berbayar · 5%", "Irrigated / paid water · 5%") + '</button><button class="chip' + (d.crI === "rain" ? ' on' : '') + '" data-zci="rain">' + L("Air hujan · 10%", "Rain-fed · 10%") + '</button></div>' + F("zkCrN", L("Nisab (kg)", "Nisab (kg)"), "crNis", d, "1300.49"), !!(d.crKg || d.crV));
  h += sec("live", "🐐", L("Ternakan", "Livestock"), '<div class="f2">' + F("zkLvG", L("Kambing / bebiri (ekor)", "Goats / sheep (head)"), "lvG", d) + F("zkLvGv", L("Nilai seekor kambing", "Value of one goat"), "lvGv", d) + '</div><div class="f2">' + F("zkLvC", L("Lembu / kerbau (ekor)", "Cattle / buffalo (head)"), "lvC", d) + F("zkLvTv", L("Nilai tabi' (1 thn)", "Value of a tabi' (1 yr)"), "lvTv", d) + '</div>' + F("zkLvMv", L("Nilai musinnah (2 thn)", "Value of a musinnah (2 yrs)"), "lvMv", d) +
    '<div class="mut tiny">' + L("Kambing: 40–120 = 1, 121–200 = 2, 201–399 = 3, kemudian 1 setiap 100. Lembu: setiap 30 = 1 tabi', setiap 40 = 1 musinnah. Ternakan yang dipelihara sendiri setahun, makan di padang.", "Goats: 40–120 = 1, 121–200 = 2, 201–399 = 3, then 1 per 100. Cattle: each 30 = 1 tabi', each 40 = 1 musinnah. Animals kept a year, grazing freely.") + '</div>', !!(d.lvG || d.lvC));
  h += sec("fitrah", "🍚", L("Zakat fitrah", "Zakat fitrah"), '<div class="f2">' + F("zkFN", L("Bilangan orang", "Number of people"), "fN", d) + F("zkFR", L("Kadar seorang", "Rate per person"), "fR", d, L("ikut negeri", "per state")) + '</div>', !!d.fN);
  return h; }
function vCo(){ var y = ST.y, list = Z.co.filter(function(c){ return +c.y === +y; });
  var h = '<div class="card mut small">' + L("Kaedah modal kerja: (aset semasa − liabiliti semasa) × bahagian pemegang saham Muslim × ", "Working-capital method: (current assets − current liabilities) × Muslim shareholding × ") + rateTxt() + L(", jika cukup nisab.", ", if it meets the nisab.") + '</div>' +
    '<div class="btns zkAdd"><button class="btn gold g3d" id="zkCAdd" style="flex:1">＋ ' + L("Syarikat", "Company") + '</button><button class="btn alt g3d" id="zkCAi" style="flex:1">📷 ' + L("Kunci kira-kira (AI)", "Balance sheet (AI)") + '</button></div>';
  h += list.length ? list.map(function(c){ var r = coDue(c), pd = paid(y, function(z){ return z.co === c.id; }); return '<div class="card"><button class="zkRow fbtn" data-zc="' + E(c.id) + '"><span>🏢 <b>' + E(c.n || L("Syarikat", "Company")) + '</b></span><span class="zkR"><b>' + money(r.due) + '</b><small>' + L("dibayar ", "paid ") + money(pd) + '</small></span></button>' + bar(pd, r.due) +
    '<div class="zkRow"><span class="mut small">' + L("Modal kerja", "Working capital") + '</span><span class="small">' + money(r.wc) + (n2(c.own) && n2(c.own) < 100 ? ' × ' + n2(c.own) + '%' : '') + '</span></div>' + (r.due > pd ? '<button class="btn alt full g3d" data-zcp="' + E(c.id) + '">＋ ' + L("Bayar ", "Pay ") + money(r.due - pd) + '</button>' : '') + '</div>'; }).join("") : '<div class="card mut small">' + L("Tiada syarikat untuk ", "No company for ") + y + '.</div>';
  return h; }
function view(el){ root = el; ld(); if(ST.y === null) ST.y = new Date().getFullYear(); if(ST.p !== "all" && !Z.ppl.some(function(p){ return p.id === ST.p; })) ST.p = "all"; if(Z.ppl.length === 1) ST.p = Z.ppl[0].id;
  var h = tabs() + topRow() + (busy ? '<div class="card zkBusy">⏳ ' + E(busy) + '</div>' : '');
  if(ST.tab === "pay"){ el.innerHTML = h + '<div id="zkLog"></div>'; bindTop(el); A.zLog(el.querySelector("#zkLog")); return; }
  h += ST.tab === "inc" ? vInc() : ST.tab === "har" ? vHar() : ST.tab === "co" ? vCo() : vSum();
  h += '<div class="card mut tiny">' + L("Panduan kiraan sahaja. Untuk keputusan rasmi, rujuk pusat zakat negeri anda.", "A guide to the sums only. For an official ruling, ask your state zakat centre.") + '</div>' + A.ayat(["9:103", "2:43"]);
  el.innerHTML = h; bindTop(el); bind(el); }
function bindTop(el){ var q = function(s){ return el.querySelector(s); };
  el.querySelectorAll("[data-zk]").forEach(function(b){ b.onclick = function(){ ST.tab = b.getAttribute("data-zk"); draw(); }; });
  el.querySelectorAll("[data-zy]").forEach(function(b){ b.onclick = function(){ ST.y += +b.getAttribute("data-zy"); draw(); }; });
  el.querySelectorAll("[data-zp]").forEach(function(b){ b.onclick = function(){ ST.p = b.getAttribute("data-zp"); draw(); }; });
  if(q("#zkPAdd")) q("#zkPAdd").onclick = person; }
function person(){ var ov = H.showSheet("👤 " + L("Orang dalam zakat ini", "People in this zakat"), '<div class="mut small">' + L("Contoh: isteri, suami, anak yang bekerja, ibu bapa yang anda uruskan.", "For example: wife, husband, a working child, parents you look after.") + '</div><div id="zkPL">' + Z.ppl.map(function(p){ return '<div class="zkRow"><input class="rin" data-pn="' + E(p.id) + '" value="' + E(p.n) + '" placeholder="' + E(p.id === "me" ? L("Saya", "Me") : L("Nama", "Name")) + '">' + (p.id === "me" ? '' : '<button class="chip" data-px="' + E(p.id) + '">✕</button>') + '</div>'; }).join("") + '</div>' +
    '<button class="btn alt full g3d" id="zkPN">＋ ' + L("Tambah orang", "Add a person") + '</button><button class="btn gold full g3d" id="zkPS">' + L("Simpan", "Save") + '</button>');
  var grab = function(){ ov.querySelectorAll("[data-pn]").forEach(function(i){ var p = Z.ppl.filter(function(x){ return x.id === i.getAttribute("data-pn"); })[0]; if(p) p.n = i.value.trim().slice(0, 40); }); };
  ov.querySelector("#zkPN").onclick = function(){ grab(); Z.ppl.push({id:A.uid(), n:""}); sv(); H.closeOverlay(); person(); };
  ov.querySelectorAll("[data-px]").forEach(function(b){ b.onclick = function(){ if(!confirm(L("Buang orang ini? Pendapatan dan hartanya juga dibuang.", "Remove this person? Their income and wealth go too."))) return; var id = b.getAttribute("data-px"); grab(); Z.ppl = Z.ppl.filter(function(x){ return x.id !== id; }); Z.inc = Z.inc.filter(function(i){ return i.p !== id; }); Object.keys(Z.yr).forEach(function(y){ delete Z.yr[y][id]; }); sv(); H.closeOverlay(); person(); }; });
  ov.querySelector("#zkPS").onclick = function(){ grab(); sv(); H.closeOverlay(); draw(); }; }
function incEdit(id, pre){ var p = ST.p === "all" ? "me" : ST.p, i = id ? JSON.parse(JSON.stringify(Z.inc.filter(function(x){ return x.id === id; })[0] || {})) : {p:p, d:A.ymd(new Date()), amt:"", note:""}; if(pre) for(var k in pre) i[k] = pre[k];
  var ov = H.showSheet((id ? "✎ " : "＋ ") + L("Pendapatan", "Income"), A.fld("zkIA", L("Jumlah (kasar)", "Amount (gross)"), i.amt, "number", ' inputmode="decimal" step="0.01"') + A.fld("zkIN", L("Sumber (cth. Gaji Mac, bonus, sewa)", "Source (e.g. March salary, bonus, rent)"), i.note) + A.fld("zkID", L("Tarikh", "Date"), i.d, "date") +
    (Z.ppl.length > 1 ? '<div class="chips fseg">' + Z.ppl.map(function(x){ return '<button class="chip' + ((i.p || "me") === x.id ? ' on' : '') + '" data-ip="' + E(x.id) + '">' + E(pName(x.id)) + '</button>'; }).join("") + '</div>' : '') +
    '<div class="btns"><button class="btn gold g3d" id="zkIS" style="flex:1">' + L("Simpan", "Save") + '</button>' + (id ? '<button class="btn alt g3d" id="zkIX">🗑️</button>' : '') + '</div>');
  ov.querySelectorAll("[data-ip]").forEach(function(b){ b.onclick = function(){ i.p = b.getAttribute("data-ip"); ov.querySelectorAll("[data-ip]").forEach(function(x){ x.classList.toggle("on", x === b); }); }; });
  ov.querySelector("#zkIS").onclick = function(){ var a = A.num(ov.querySelector("#zkIA").value); if(!a){ H.toast(L("Masukkan jumlah", "Enter an amount")); return; } i.amt = a; i.note = ov.querySelector("#zkIN").value.trim().slice(0, 60); i.d = ov.querySelector("#zkID").value || A.ymd(new Date());
    if(id){ Z.inc = Z.inc.map(function(x){ return x.id === id ? i : x; }); } else { i.id = A.uid(); Z.inc.push(i); } sv(); H.closeOverlay(); ST.y = +i.d.slice(0, 4); draw(); };
  var x = ov.querySelector("#zkIX"); if(x) x.onclick = function(){ Z.inc = Z.inc.filter(function(r){ return r.id !== id; }); sv(); H.closeOverlay(); draw(); }; }
function coEdit(id, pre){ var c = id ? JSON.parse(JSON.stringify(Z.co.filter(function(x){ return x.id === id; })[0] || {})) : {y:ST.y, own:100}; if(pre) for(var k in pre) if(pre[k] !== "" && pre[k] != null) c[k] = pre[k];
  var f = function(i, l, k){ return A.fld(i, l, c[k] == null ? "" : c[k], "number", ' inputmode="decimal"'); };
  var ov = H.showSheet("🏢 " + (id ? "✎ " : "＋ ") + L("Syarikat", "Company"), A.fld("zkCN", L("Nama syarikat", "Company name"), c.n || "") + '<div class="f2">' + f("zkCY", L("Tahun kewangan", "Financial year"), "y") + f("zkCO", L("Pemilikan Muslim %", "Muslim ownership %"), "own") + '</div>' +
    '<div class="snl">' + L("Aset semasa", "Current assets") + '</div><div class="f2">' + f("zkCC", L("Tunai & bank", "Cash & bank"), "cash") + f("zkCI", L("Stok / inventori", "Stock / inventory"), "inv") + '</div><div class="f2">' + f("zkCR", L("Penghutang", "Receivables"), "rec") + f("zkCA", L("Aset semasa lain", "Other current assets"), "oca") + '</div>' +
    '<div class="snl">' + L("Liabiliti semasa", "Current liabilities") + '</div>' + f("zkCL", L("Pemiutang, hutang jangka pendek, cukai", "Payables, short-term loans, tax due"), "cl") +
    '<div class="btns"><button class="btn gold g3d" id="zkCS" style="flex:1">' + L("Simpan", "Save") + '</button>' + (id ? '<button class="btn alt g3d" id="zkCX">🗑️</button>' : '') + '</div>');
  ov.querySelector("#zkCS").onclick = function(){ var g = function(s){ return ov.querySelector(s).value; }; c.n = g("#zkCN").trim().slice(0, 60); c.y = +g("#zkCY") || ST.y; c.own = g("#zkCO") === "" ? 100 : A.num(g("#zkCO")); ["cash:#zkCC", "inv:#zkCI", "rec:#zkCR", "oca:#zkCA", "cl:#zkCL"].forEach(function(x){ var p = x.split(":"); c[p[0]] = A.num(g(p[1])); });
    if(id){ Z.co = Z.co.map(function(x){ return x.id === id ? c : x; }); } else { c.id = A.uid(); Z.co.push(c); } sv(); H.closeOverlay(); ST.y = c.y; draw(); };
  var x = ov.querySelector("#zkCX"); if(x) x.onclick = function(){ if(!confirm(L("Padam syarikat ini?", "Delete this company?"))) return; Z.co = Z.co.filter(function(r){ return r.id !== id; }); sv(); H.closeOverlay(); draw(); }; }
function payNow(){ var y = ST.y, ids = pids(), p = ST.p === "all" ? "me" : ST.p, s = personSum(y, p), bal = Math.max(0, r2(s.due - s.paid)), top = s.rows.slice().sort(function(a, b){ return b.due - a.due; })[0];
  var map = {pendapatan:"pendapatan", sv:"simpanan", gold:"emas", silv:"emas", inv:"saham", kwsp:"kwsp", crop:"tani", live:"tani", fitrah:"fitrah", biz:"niaga", rec:"simpanan"};
  A.zEdit(null, {t:top ? (map[top.k] || "lain") : "pendapatan", amt:bal ? bal.toFixed(2) : "", p:p, d:A.ymd(new Date(Math.min(Date.now(), new Date(y, 11, 31).getTime())))}); void ids; }
function bind(el){ var q = function(s){ return el.querySelector(s); };
  // nisab and rate
  var gp = q("#zkGp"); if(gp) gp.onchange = function(){ Z.cfg.gp = A.num(gp.value) || ""; sv(); draw(); };
  var spp = q("#zkSp"); if(spp) spp.onchange = function(){ Z.cfg.sp = A.num(spp.value) || ""; sv(); draw(); };
  el.querySelectorAll("[data-zh]").forEach(function(b){ b.onclick = function(){ Z.cfg.haul = b.getAttribute("data-zh"); sv(); draw(); }; });
  var bn = q("#zkBnm"); if(bn) bn.onclick = function(){ bn.disabled = true; window.oaRun(function(O){ O.gold(function(r){ bn.disabled = false; if(!r || !r.g){ H.toast(L("Tidak dapat dicapai sekarang.", "Could not be reached now.")); return; } Z.cfg.gp = r2(r.g); sv(); H.toast("✓ " + L("Harga emas ", "Gold price ") + money(r.g) + "/g"); draw(); }); }); };
  if(q("#zkPay")) q("#zkPay").onclick = payNow;
  // income
  if(q("#zkIAdd")) q("#zkIAdd").onclick = function(){ incEdit(null); };
  el.querySelectorAll("[data-zi]").forEach(function(b){ b.onclick = function(){ incEdit(b.getAttribute("data-zi")); }; });
  el.querySelectorAll("[data-zmo]").forEach(function(b){ b.onclick = function(){ monthSheet(+b.getAttribute("data-zmo")); }; });
  el.querySelectorAll("[data-zpd]").forEach(function(b){ b.onclick = function(){ var m = +b.getAttribute("data-zpd"), p = ST.p === "all" ? "me" : ST.p, pay = payOf(p, ymOf(ST.y, m)); if(pay){ if(A.zOpen) A.zOpen(pay.id); else A.zEdit(pay.id); } else payMonths([m]); }; });
  if(q("#zkPayMo")) q("#zkPayMo").onclick = function(){ var now = new Date(), cm = now.getFullYear() === ST.y ? now.getMonth() + 1 : 12, l = []; for(var m = 1; m <= cm; m++) l.push(m); payMonths(l); };
  if(q("#zkSFill")) q("#zkSFill").onclick = function(){ var sal = A.num(q("#zkSal").value); if(!sal){ H.toast(L("Masukkan gaji", "Enter the salary")); return; } var n = fillSal(sal, +q("#zkSF").value, +q("#zkST").value); H.toast("✓ " + n + L(" bulan diisi", " months filled")); draw(); };
  el.querySelectorAll("[data-zm]").forEach(function(b){ b.onclick = function(){ Z.cfg.meth = b.getAttribute("data-zm"); sv(); draw(); }; });
  [["#zkDSelf", "dSelf"], ["#zkDSp", "dSp"], ["#zkDKid", "dKid"], ["#zkDPar", "dPar"], ["#zkDEpf", "dEpf"], ["#zkDOth", "dOth"]].forEach(function(x){ var i = q(x[0]); if(i) i.onchange = function(){ yd(ST.y, ST.p === "all" ? "me" : ST.p)[x[1]] = A.num(i.value) || ""; sv(); draw(); }; });
  if(q("#zkIExp")) q("#zkIExp").onclick = function(){ var ex = H.load("ihsan_expense", null) || {}, p = ST.p === "all" ? "me" : ST.p, have = {}, n = 0; Z.inc.forEach(function(i){ if(i.ref) have[i.ref] = 1; });
    (ex.tx || []).forEach(function(t){ if(t.t !== "in" || String(t.date || "").slice(0, 4) !== String(ST.y) || have["exp:" + t.id] || ["refund"].indexOf(t.cat) >= 0) return; Z.inc.push({id:A.uid(), p:p, d:t.date, amt:r2((+t.amt || 0) / 100), note:String(t.note || t.cat || ""), src:"exp", ref:"exp:" + t.id}); n++; });
    sv(); H.toast(n ? "✓ " + n + L(" pendapatan dibawa masuk", " incomes brought in") : L("Tiada pendapatan baharu dalam Perbelanjaan untuk ", "No new income in Expenses for ") + ST.y); draw(); };
  if(q("#zkIAi")) q("#zkIAi").onclick = function(){ H.toast(L("Tutup nombor IC sebelum mengambil gambar.", "Cover the IC number before taking the picture."));
    aiRead(L("slip gaji", "payslip"), "This is a payslip or a yearly EA / income statement. Return {\"kind\":\"payslip\" or \"yearly\", \"month\":\"YYYY-MM\" or \"\", \"year\":2026, \"gross\":number (total gross income before deductions), \"epf\":number (employee EPF/KWSP contribution, 0 if none), \"employer\":\"name\"}.", function(j){
      var g = n2(j.gross); if(!g){ H.toast(L("Jumlah kasar tidak dijumpai.", "No gross amount found.")); return; } var mo = /^\d{4}-\d{2}$/.test(j.month || "") ? j.month : null, y = +j.year || ST.y;
      if(mo && j.kind !== "yearly"){ ST.y = +mo.slice(0, 4); var mm = +mo.slice(5), o = monthOf(ST.y, ST.p === "all" ? "me" : ST.p, mm); if(!o.sal){ Z.inc.push({id:A.uid(), p:ST.p === "all" ? "me" : ST.p, d:mo + "-25", amt:r2(g), note:L("Gaji", "Salary") + (j.employer ? " · " + String(j.employer).slice(0, 30) : ""), k:"sal", ai:1}); sv(); } draw(); setTimeout(function(){ monthSheet(mm); }, 60); }
      else incEdit(null, {amt:r2(g), note:(j.kind === "yearly" ? "EA " + y : L("Gaji ", "Salary ") + (mo || "")) + (j.employer ? " · " + String(j.employer).slice(0, 30) : ""), d:mo ? mo + "-28" : y + "-12-31", ai:1});
      if(n2(j.epf) && Z.cfg.meth === "net"){ var d = yd(y, ST.p === "all" ? "me" : ST.p); d.dEpf = r2(n2(d.dEpf) + n2(j.epf) * (j.kind === "yearly" ? 1 : 1)); sv(); } }); };
  // wealth
  el.querySelectorAll("[data-zf]").forEach(function(i){ i.onchange = function(){ var d = yd(ST.y, ST.p === "all" ? "me" : ST.p), v = i.value; d[i.getAttribute("data-zf")] = v === "" ? "" : A.num(v); sv(); draw(); }; });
  el.querySelectorAll("[data-zci]").forEach(function(b){ b.onclick = function(){ yd(ST.y, ST.p === "all" ? "me" : ST.p).crI = b.getAttribute("data-zci"); sv(); draw(); }; });
  if(q("#zkHAi")) q("#zkHAi").onclick = function(){ aiRead(L("penyata", "statement"), "This is a bank, EPF/KWSP, unit trust/ASB or share statement. Return {\"kind\":\"bank\"|\"epf\"|\"investment\", \"lowest_balance\":number (lowest balance in the period, bank only), \"closing_balance\":number, \"withdrawn\":number (EPF amount withdrawn, else 0), \"market_value\":number (investments only)}.", function(j){
      var d = yd(ST.y, ST.p === "all" ? "me" : ST.p), msg = [];
      if(j.kind === "epf" && n2(j.withdrawn)){ d.kw = r2(n2(d.kw) + n2(j.withdrawn)); msg.push(L("KWSP ", "EPF ") + money(j.withdrawn)); }
      else if(j.kind === "investment" && n2(j.market_value || j.closing_balance)){ d.sh = r2(n2(d.sh) + n2(j.market_value || j.closing_balance)); msg.push(L("Pelaburan ", "Investments ") + money(j.market_value || j.closing_balance)); }
      else if(n2(j.lowest_balance || j.closing_balance)){ d.sv = r2(n2(d.sv) + n2(j.lowest_balance || j.closing_balance)); msg.push(L("Simpanan ", "Savings ") + money(j.lowest_balance || j.closing_balance)); }
      sv(); H.toast(msg.length ? "✓ " + L("Ditambah: ", "Added: ") + msg.join(", ") + L(". Semak angkanya.", ". Check the figure.") : L("Tiada angka yang sesuai.", "No usable figure.")); }); };
  // companies
  if(q("#zkCAdd")) q("#zkCAdd").onclick = function(){ coEdit(null); };
  el.querySelectorAll("[data-zc]").forEach(function(b){ b.onclick = function(){ coEdit(b.getAttribute("data-zc")); }; });
  el.querySelectorAll("[data-zcp]").forEach(function(b){ b.onclick = function(){ var c = Z.co.filter(function(x){ return x.id === b.getAttribute("data-zcp"); })[0]; if(!c) return; var r = coDue(c), pd = paid(ST.y, function(z){ return z.co === c.id; });
    A.zEdit(null, {t:"niaga", amt:Math.max(0, r2(r.due - pd)).toFixed(2), co:c.id, note:c.n || "", d:A.ymd(new Date())}); }; });
  if(q("#zkCAi")) q("#zkCAi").onclick = function(){ aiRead(L("kunci kira-kira", "balance sheet"), "This is a company balance sheet (statement of financial position). Return {\"company\":\"name\", \"year\":2026, \"cash\":number (cash and bank balances), \"inventory\":number, \"receivables\":number (trade and other receivables), \"other_current_assets\":number, \"current_liabilities\":number (total current liabilities)}.", function(j){
      coEdit(null, {n:String(j.company || "").slice(0, 60), y:+j.year || ST.y, cash:r2(j.cash), inv:r2(j.inventory), rec:r2(j.receivables), oca:r2(j.other_current_assets), cl:r2(j.current_liabilities)}); }); }; }
window.FinMore = window.FinMore || {}; window.FinMore.zakat = function(el, api){ A = api; H = api.H; view(el); };
window.ZakatSys = {view:function(el, api){ A = api; H = api.H; view(el); }, _t:{cattle:cattle, goats:goats, coDue:function(c, gp, haul){ ld0(gp, haul); return coDue(c); }, incOf:function(y, p){ return incOf(y, p); }, wealthOf:function(y, p){ return wealthOf(y, p); }}};
function ld0(gp, haul){ Z = Z || {cfg:{}, ppl:[{id:"me"}], inc:[], yr:{}, co:[]}; Z.cfg.gp = gp; Z.cfg.haul = haul; }
})();
