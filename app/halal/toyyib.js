/* My Ihsan 0.9.06 (owner plan "Halal & Toyyib", Part A): Imbas Toyyib / Toyyib Scan, inside Suite › Halal.
   One scan, two verdicts: the halal check (halal.js analyse) and a Toyyib score out of 100 (nutrition 60%, additives 30%, processing / NOVA 10%).
   Food: Open Food Facts; cosmetics: Open Beauty Facts; no key. Health notes in toyyib_db.js name their source. Family preferences only,
   never medical conditions. Storage: ihsan_toyyib {sec, cos, prefs, hist}. A guide only, not a fatwa and not medical advice. */
(function(){
"use strict";
var KEY = "ihsan_toyyib", H = null, RE = null, CUR = null, ALT = null, BUSY = "", GAME = null;
var DB = function(){ return window.TOYYIB_DB; };
function L(a, b){ return H && H.L2x ? H.L2x(a, b) : (window.L2x ? window.L2x(a, b) : b); }
function T(s){ s = String(s == null ? "" : s); var i = s.indexOf("|"); return i < 0 ? s : L(s.slice(0, i), s.slice(i + 1)); }
function E(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function ld(){ var o; try{ o = JSON.parse(localStorage.getItem(KEY) || "null"); }catch(e){} o = o || {}; o.sec = o.sec || "scan"; o.prefs = o.prefs || []; o.hist = o.hist || []; return o; }
function sv(o){ try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} }
function rid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
function num(v){ v = parseFloat(v); return isFinite(v) ? v : null; }

// ---------- additives ----------
var NAMES = [[/\b(?:msg|monosodium glutamate|mononatrium glutamat)\b/i, "E621"], [/\baspartame?\b/i, "E951"], [/\bsucralose\b/i, "E955"], [/\bacesulfame\b/i, "E950"], [/\bsaccharin\b/i, "E954"], [/\bcyclamate\b/i, "E952"],
  [/\bsodium benzoate|natrium benzoat\b/i, "E211"], [/\bsodium nitrite|natrium nitrit\b/i, "E250"], [/\bcarrageenan|karagenan\b/i, "E407"], [/\btitanium dioxide\b/i, "E171"], [/\btartrazine\b/i, "E102"], [/\bsunset yellow\b/i, "E110"],
  [/\ballura red\b/i, "E129"], [/\bponceau\b/i, "E124"], [/\bcarmine|cochineal\b/i, "E120"], [/\bbha\b|butylated hydroxyanisole/i, "E320"], [/\bbht\b|butylated hydroxytoluene/i, "E321"], [/\bcaramel colou?r\b/i, "E150c"],
  [/\bphosphoric acid\b/i, "E338"], [/\bpolysorbate 80\b/i, "E433"], [/\bcarboxymethyl ?cellulose|\bcmc\b/i, "E466"], [/\bsodium (?:tri)?polyphosphate\b/i, "E451"], [/\bdisodium (?:inosinate|guanylate)|disodium 5'-ribonucleotides?\b/i, "E635"]];
function adds(text, tags){ var o = {}, s = String(text || ""), m, re = /\b(?:e|ins)[ -]?(\d{3,4})\s?([a-d])?(?:\(?(i{1,3}|iv)\)?)?/gi;
  while((m = re.exec(s))) o["E" + m[1] + (m[2] ? m[2].toLowerCase() : "")] = 1;
  NAMES.forEach(function(n){ if(n[0].test(s)) o[n[1]] = 1; });
  (tags || []).forEach(function(t){ var k = /^en:e(\d{3,4})([a-d])?/i.exec(t); if(k) o["E" + k[1] + (k[2] || "").toLowerCase()] = 1; });
  return Object.keys(o).sort(function(a, b){ return parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10); }); }
function note(c){ var N = DB().NOTE; return N[c] || N[c.replace(/[a-d]$/, "")] || null; }
function novaOf(p){ if(p.nova) return {g: +p.nova, est: false}; var t = String(p.ingr || ""); if(!t.trim()) return null;
  var n = t.split(/[,;]/).length, a = adds(t, p.addTags).length; return {g: DB().UPF.test(t) || a >= 3 ? 4 : n <= 2 ? 1 : n <= 5 && !a ? 3 : 3, est: true}; }

// ---------- score: nutrition 60%, additives 30%, processing 10% ----------
function band(s){ return s >= 75 ? ["good", "🟢", L("Baik", "Good")] : s >= 50 ? ["ok", "🟡", L("Sederhana", "OK")] : s >= 25 ? ["limit", "🟠", L("Hadkan", "Limit")] : ["avoid", "🔴", L("Elakkan", "Avoid")]; }
function nutScore(p, why, pf){ var n = p.n100; if(p.nutri && /^[a-e]$/.test(p.nutri)){ var g = {a: 100, b: 80, c: 60, d: 35, e: 15}[p.nutri]; if(g < 100) why.push(["Nutri-Score " + p.nutri.toUpperCase(), g - 100, "nut"]); return g; }
  if(!n) return null; var s = 100, d = !!p.drink, cut = function(v, lim, pts, ms, en){ if(v != null && v > lim){ s -= pts; why.push([L(ms, en), -pts, "nut"]); return true; } return false; };
  var sg = pf && pf.sugar ? 0.7 : 1;
  if(d){ cut(n.su, 5 * sg, 40, "Gula tinggi untuk minuman (>" + (5 * sg) + " g/100 ml)", "High sugar for a drink (>" + (5 * sg) + " g/100 ml)") || cut(n.su, 2.5 * sg, 15, "Gula sederhana (>" + (2.5 * sg) + " g/100 ml)", "Some sugar (>" + (2.5 * sg) + " g/100 ml)"); }
  else { cut(n.su, 22.5 * sg, 40, "Gula tinggi (>" + Math.round(22.5 * sg) + " g/100 g)", "High sugar (>" + Math.round(22.5 * sg) + " g/100 g)") || cut(n.su, 10 * sg, 15, "Gula sederhana (>" + Math.round(10 * sg) + " g/100 g)", "Some sugar (>" + Math.round(10 * sg) + " g/100 g)") || cut(n.su, 5 * sg, 6, "Sedikit gula", "A little sugar"); }
  cut(n.sf, 5, 22, "Lemak tepu tinggi (>5 g/100 g)", "High saturated fat (>5 g/100 g)") || cut(n.sf, 1.5, 9, "Lemak tepu sederhana", "Some saturated fat");
  cut(n.na, 600, 22, "Garam tinggi (natrium >600 mg/100 g)", "High salt (sodium >600 mg/100 g)") || cut(n.na, 300, 11, "Garam sederhana", "Some salt") || cut(n.na, 120, 4, "Sedikit garam", "A little salt");
  if(!d) cut(n.kcal, 400, 10, "Tenaga tinggi (>400 kcal/100 g)", "High energy (>400 kcal/100 g)");
  if(n.fb != null && n.fb >= 3){ s += 6; why.push([L("Serat baik (≥3 g)", "Good fibre (≥3 g)"), 6, "nut"]); }
  if(n.p != null && n.p >= 8 && !d){ s += 4; why.push([L("Protein baik (≥8 g)", "Good protein (≥8 g)"), 4, "nut"]); }
  return Math.max(0, Math.min(100, s)); }
function addScore(list, why, pf){ var s = 100;
  list.forEach(function(c){ var x = note(c), lv = x ? x.lv : 0, pts = lv === 2 ? 30 : lv === 1 ? 9 : 2; if(pf && x && ((pf.dyes && x.tag === "dye") || (pf.msg && x.tag === "msg"))) pts += 8; s -= pts; why.push([c + (x ? " · " + L(x.ms, x.en).split(". ")[0] : ""), -pts, "add"]); });
  return Math.max(0, s); }
function cosScore(p, why){ var s = 100, t = String(p.ingr || ""); DB().COSM.forEach(function(c){ if(c[0].test(t)){ var pts = c[2] === 2 ? 25 : c[2] === 1 ? 8 : 0; if(pts){ s -= pts; why.push([L(c[3], c[4]).split(":")[0], -pts, c[1] === "h" ? "halal" : "add"]); } } }); return Math.max(0, s); }
function pref(){ var P = ld().prefs, o = {dyes: false, msg: false, sugar: false, al: {}}; P.forEach(function(p){ if(p.dyes) o.dyes = true; if(p.msg) o.msg = true; if(p.sugar) o.sugar = true; (p.al || []).forEach(function(a){ (o.al[a] = o.al[a] || []).push(p.n); }); }); return o; }
function score(p){ var why = [], pf = pref(), parts = {}, w = 0, tot = 0, list = adds(p.ingr, p.addTags);
  if(p.kind === "cos"){ var c = cosScore(p, why); return finish({s: c, parts: {cos: c}, why: why, adds: [], flags: flags(p, pf, list), est: false, kind: "cos"}); }
  var n = nutScore(p, why, pf), a = String(p.ingr || "").trim() || (p.addTags || []).length ? addScore(list, why, pf) : null, nv = novaOf(p), ns = nv ? {1: 100, 2: 80, 3: 55, 4: 20}[nv.g] : null;
  if(nv && nv.g > 2) why.push([L("Pemprosesan NOVA ", "Processing NOVA ") + nv.g + (nv.est ? L(" (anggaran)", " (estimate)") : ""), ns - 100, "nova"]);
  if(n != null){ parts.nut = n; w += 60; tot += n * 60; } if(a != null){ parts.add = a; w += 30; tot += a * 30; } if(ns != null){ parts.nova = ns; w += 10; tot += ns * 10; }
  if(!w) return null;
  return finish({s: Math.round(tot / w), parts: parts, why: why, adds: list, flags: flags(p, pf, list), est: n == null || (nv && nv.est), nova: nv, kind: "food"}); }
function finish(r){ r.b = band(r.s); r.why.sort(function(x, y){ return x[1] - y[1]; }); return r; }
function flags(p, pf, list){ var f = [], t = String(p.ingr || "") + " " + (p.allerg || []).join(" ");
  DB().ALLERG.forEach(function(a){ if(pf.al[a[0]] && a[3].test(t)) f.push("⚠️ " + L(a[1], a[2]) + " · " + pf.al[a[0]].join(", ")); });
  if(pf.dyes && list.some(function(c){ var x = note(c); return x && x.tag === "dye"; })) f.push("🎨 " + L("Ada pewarna (pilihan: elak pewarna untuk anak)", "Has colours (preference: avoid dyes for the kids)"));
  if(pf.msg && list.some(function(c){ var x = note(c); return x && x.tag === "msg"; })) f.push("🧂 " + L("Ada MSG / penambah rasa (pilihan: kurang MSG)", "Has MSG / enhancers (preference: less MSG)"));
  return f; }
function halalOf(p){ if(!window.HalalCheck || !String(p.ingr || "").trim()) return null; try{ return window.HalalCheck.analyse(p.ingr); }catch(e){ return null; } }

// ---------- lookups ----------
var OFF = "https://world.openfoodfacts.org", OBF = "https://world.openbeautyfacts.org";
var FIELDS = "code,product_name,product_name_ms,product_name_en,brands,ingredients_text,ingredients_text_ms,ingredients_text_en,labels_tags,image_front_small_url,nutriments,nutriscore_grade,nova_group,additives_tags,allergens_tags,categories_tags,countries_tags";
function fromOff(p, code, kind){ var nn = p.nutriments || {}, g = function(k){ return num(nn[k + "_100g"]); }, kcal = g("energy-kcal"); if(kcal == null && g("energy-kj") != null) kcal = g("energy-kj") / 4.184;
  var na = g("sodium"); na = na != null ? na * 1000 : (g("salt") != null ? g("salt") / 2.5 * 1000 : null);
  var cats = p.categories_tags || [], drink = cats.some(function(c){ return /beverages|drinks|minuman/.test(c); });
  return {kind: kind || "food", code: code || p.code, name: String(p.product_name_ms || p.product_name_en || p.product_name || "").trim(), brand: String(p.brands || "").split(",")[0].trim(),
    ingr: String(p.ingredients_text_en || p.ingredients_text_ms || p.ingredients_text || "").replace(/_/g, "").trim(), img: /^https:\/\//.test(p.image_front_small_url || "") ? p.image_front_small_url : "",
    n100: kcal != null || g("sugars") != null ? {kcal: kcal != null ? Math.round(kcal) : null, su: g("sugars"), sf: g("saturated-fat"), na: na != null ? Math.round(na) : null, fb: g("fiber"), p: g("proteins")} : null,
    nutri: String(p.nutriscore_grade || "").toLowerCase(), nova: num(p.nova_group), addTags: p.additives_tags || [], allerg: (p.allergens_tags || []).map(function(a){ return a.replace(/^[a-z]{2}:/, ""); }),
    cats: cats, my: (p.countries_tags || []).indexOf("en:malaysia") >= 0, halal: /(^|\s)(en:halal|ms:halal)/.test((p.labels_tags || []).join(" ")), drink: drink, src: kind === "cos" ? "Open Beauty Facts" : "Open Food Facts"}; }
function lookup(code, kind, cb){ var base = kind === "cos" ? OBF : OFF;
  H.fetch(base + "/api/v2/product/" + encodeURIComponent(code) + ".json?fields=" + FIELDS, function(st, body){ var j = null; try{ j = JSON.parse(body); }catch(e){}
    if(!j){ cb({err: "net", code: code}); return; } if(j.status !== 1 || !j.product){ cb({nf: true, code: code}); return; } cb(fromOff(j.product, code, kind)); }); }
function setCur(p){ CUR = {p: p, r: p.kind === "cos" ? score(p) : score(p), h: halalOf(p)}; ALT = null;
  if(CUR.r){ var o = ld(); o.hist.unshift({t: Date.now(), n: p.name || L("Tanpa nama", "Unnamed"), code: p.code || "", s: CUR.r.s, b: CUR.r.b[0], kid: !!p.kid, kind: p.kind || "food", v: CUR.h ? CUR.h.verdict : ""}); o.hist = o.hist.slice(0, 200); sv(o); } }
function scanBar(kind){ if(!window.HalalBarcode){ H.toast(L("Pengimbas tidak tersedia", "The scanner is not available")); return; }
  window.HalalBarcode.scan(H, function(code){ BUSY = L("Mencari ", "Looking up ") + code + "…"; redraw();
    lookup(code, kind, function(p){ BUSY = ""; if(p.err){ H.toast(L("Tiada internet. Ambil gambar ramuan atau taip.", "No internet. Photo or type the ingredients.")); redraw(); return; }
      if(p.nf){ H.toast(L("Produk belum ada dalam pangkalan data. Ambil gambar ramuan.", "Not in the database yet. Photo the ingredients.")); redraw(); return; } setCur(p); redraw(); }); }); }
function shrink(d, cb){ var im = new Image(); im.onload = function(){ var s = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL("image/jpeg", 0.8)); }; im.onerror = function(){ cb(""); }; im.src = d; }
function photo(kind){ var f = document.createElement("input"); f.type = "file"; f.accept = "image/*"; f.setAttribute("capture", "environment");
  f.onchange = function(){ var x = f.files && f.files[0]; if(!x) return; var rd = new FileReader(); rd.onload = function(){ shrink(rd.result, function(d){ if(d) readPhoto(d, kind); }); }; rd.readAsDataURL(x); }; f.click(); }
function readPhoto(d, kind){ var AI = window.HalalAI; if(!AI || !AI.complete){ H.toast(L("AI tidak tersedia. Taip ramuan.", "AI is not available. Type the ingredients.")); return; }
  BUSY = L("AI membaca label…", "The AI is reading the label…"); redraw();
  var pr = "Read this " + (kind === "cos" ? "cosmetic / personal-care" : "food or drink") + " label photo. Reply with JSON only: {\"name\":\"product name or empty\",\"ingredients\":\"the full ingredient list exactly as printed, in its own language\",\"per100\":{\"kcal\":n,\"sugar\":g,\"satfat\":g,\"sodium_mg\":n,\"fibre\":g,\"protein\":g} or null if no nutrition table is visible,\"drink\":true|false}. Use null for any value you cannot read. Do not guess.";
  AI.complete([{role: "user", content: [{type: "text", text: pr}, {type: "image_url", image_url: {url: d}}]}], 1500, L, "", "toyyib").then(function(r){ BUSY = "";
    var t = String((r && r.text) || ""), m = /\{[\s\S]*\}/.exec(t), j = null; try{ j = JSON.parse(m ? m[0] : t); }catch(e){}
    if(!j || !j.ingredients){ H.toast(L("Ramuan tidak dapat dibaca. Cuba gambar lebih dekat.", "The ingredients could not be read. Try a closer photo.")); redraw(); return; }
    var n = j.per100 || null; setCur({kind: kind || "food", name: String(j.name || "").slice(0, 80), ingr: String(j.ingredients).slice(0, 3000), drink: !!j.drink, src: L("Gambar (AI)", "Photo (AI)"),
      n100: n ? {kcal: num(n.kcal), su: num(n.sugar), sf: num(n.satfat), na: num(n.sodium_mg), fb: num(n.fibre), p: num(n.protein)} : null}); redraw(); })["catch"](function(e){ BUSY = ""; H.toast(String(AI.errMsg ? AI.errMsg(e) : e).slice(0, 120)); redraw(); }); }
function typeSheet(kind){ var ov = H.showSheet("⌨️ " + L("Taip ramuan", "Type the ingredients"), '<input class="rin" id="tqN" placeholder="' + L("Nama produk (pilihan)", "Product name (optional)") + '"><textarea class="htxt" id="tqI" rows="5" placeholder="' + L("Contoh: gula, tepung gandum, minyak sawit, E621, perisa…", "e.g. sugar, wheat flour, palm oil, E621, flavouring…") + '"></textarea><label class="maTg"><input type="checkbox" id="tqK"> ' + L("Snek anak-anak", "A kids' snack") + '</label><button class="btn gold full" id="tqGo">🌿 ' + L("Semak", "Check") + '</button>');
  ov.querySelector("#tqGo").onclick = function(){ var t = ov.querySelector("#tqI").value.trim(); if(!t) return; setCur({kind: kind || "food", name: ov.querySelector("#tqN").value.trim(), ingr: t, kid: ov.querySelector("#tqK").checked, src: L("Ditaip", "Typed")}); H.closeOverlay(); redraw(); }; }
function fastSheet(){ var ov = H.showSheet("🍔 " + L("Makanan segera (resipi biasa)", "Fast food (typical recipe)"), '<div class="mut tiny" style="margin-bottom:8px">' + L("Bukan jenama tertentu: ramuan dan nilai pemakanan biasa, anggaran. Semak senarai ramuan rasmi rangkaian itu.", "Not a specific brand: typical ingredients and nutrition, estimates. Check the chain's own ingredient list.") + '</div>' +
    DB().FAST.map(function(f){ return '<button class="btn alt full g3d" style="margin-top:6px;text-align:left" data-tqf="' + f[0] + '">' + f[1] + ' ' + E(L(f[2], f[3])) + ' · ' + f[5].kcal + ' kcal</button>'; }).join(""));
  [].slice.call(ov.querySelectorAll("[data-tqf]")).forEach(function(b){ b.onclick = function(){ var f = fast(b.getAttribute("data-tqf")); setCur(fastProd(f)); H.closeOverlay(); redraw(); }; }); }
function fast(id){ return DB().FAST.filter(function(f){ return f[0] === id; })[0]; }
function fastProd(f){ var n = f[5], k = 100 / n.g; return {kind: "food", name: L(f[2], f[3]), ingr: f[4], nova: f[6], drink: !!n.drink, fast: f[0], src: L("Resipi biasa (anggaran)", "Typical recipe (estimate)"),
  n100: {kcal: Math.round(n.kcal * k), su: Math.round(n.su * k * 10) / 10, sf: Math.round(n.sf * k * 10) / 10, na: Math.round(n.na * k)}}; }

// ---------- better halal alternatives (same category, higher score; halal and Malaysian first) ----------
function alts(){ var p = CUR && CUR.p; if(!p || !p.cats || !p.cats.length){ ALT = {none: true}; redraw(); return; }
  var cat = p.cats[p.cats.length - 1], base = p.kind === "cos" ? OBF : OFF, got = [], step = 0;
  var go = function(country){ ALT = {busy: true}; redraw();
    H.fetch(base + "/api/v2/search?categories_tags=" + encodeURIComponent(cat) + (country ? "&countries_tags=en:malaysia" : "") + "&page_size=60&sort_by=popularity_key&fields=" + FIELDS, function(st, body){ var j = null; try{ j = JSON.parse(body); }catch(e){}
      (j && j.products || []).forEach(function(x){ if(x.code === p.code || got.some(function(g){ return g.p.code === x.code; })) return; var q = fromOff(x, x.code, p.kind), r = score(q); if(r && q.name) got.push({p: q, r: r, h: halalOf(q)}); });
      if(country && got.length < 6 && step++ < 1){ go(false); return; }
      var cur = CUR.r ? CUR.r.s : 0, bad = function(o){ return o.h && o.h.verdict === "X"; };
      ALT = {list: got.filter(function(o){ return o.r.s > cur && !bad(o); }).sort(function(a, b){ return (b.p.halal - a.p.halal) || (b.p.my - a.p.my) || (b.r.s - a.r.s); }).slice(0, 12), err: !j}; redraw(); }); };
  go(true); }

// ---------- views ----------
function ring(s, b){ var c = {good: "#2fb36b", ok: "#e2b93b", limit: "#f08c2e", avoid: "#e5484d"}[b[0]], r = 26, C = 2 * Math.PI * r;
  return '<svg class="tqRing" viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="rgba(128,128,128,.25)" stroke-width="7"/><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (C * s / 100).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" font-size="17" font-weight="700" fill="currentColor">' + s + '</text></svg>'; }
function halalTag(h){ if(!h) return '<span class="hp Q">? ' + L("Halal: tiada ramuan", "Halal: no ingredients") + '</span>'; var v = h.verdict;
  return '<span class="hp ' + v.replace("?", "Q") + '">' + {X: "✖ Haram", S: "⚠ " + L("Syubhah", "Doubtful"), H: "✔ Halal", "?": "? " + L("Tiada keputusan", "No result")}[v] + '</span>'; }
function resultHtml(){ if(!CUR) return ''; var p = CUR.p, r = CUR.r, h = CUR.h;
  var out = '<div class="card tqRes"><div class="tqRh">' + (p.img ? '<img src="' + E(p.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span class="tqRi">' + (p.kind === "cos" ? "💄" : "📦") + '</span>') + '<div><b>' + E(p.name || L("Produk", "Product")) + '</b>' + (p.brand ? '<div class="small">' + E(p.brand) + '</div>' : '') + '<div class="mut tiny">' + E(p.src || "") + (p.code ? ' · ' + E(p.code) : '') + '</div></div></div>' +
    '<div class="tqTwo"><div class="tqV"><div class="mut tiny">🏷️ ' + L("Halal", "Halal") + '</div>' + halalTag(h) + (p.halal ? '<div class="mut tiny">🟢 ' + L("Logo halal dilaporkan", "Halal logo reported") + '</div>' : '') +
    (CUR.hc ? '<button class="chip tqIng" data-tq="ingr">' + L("Ramuan ▾", "Ingredients ▾") + '</button>' : '') + '</div>' +
    '<div class="tqV"><div class="mut tiny">🌿 Toyyib</div>' + (r ? '<div class="tqS">' + ring(r.s, r.b) + '<div><b>' + r.b[1] + ' ' + r.b[2] + '</b><div class="mut tiny">' + r.s + '/100' + (r.est ? ' · ' + L("anggaran", "estimate") : '') + '</div></div></div>' : '<div class="mut small">' + L("Tiada data cukup", "Not enough data") + '</div>') + '</div></div>';
  if(r && r.flags.length) out += '<div class="tqFlags">' + r.flags.map(function(f){ return '<div>' + E(f) + '</div>'; }).join("") + '</div>';
  if(r) out += '<details class="tqWhy"><summary>❓ ' + L("Kenapa?", "Why?") + ' (' + (r.kind === "cos" ? L("ramuan 100%", "ingredients 100%") : L("pemakanan 60% · bahan tambah 30% · pemprosesan 10%", "nutrition 60% · additives 30% · processing 10%")) + ')</summary>' +
    '<div class="tqParts">' + Object.keys(r.parts).map(function(k){ return '<span>' + {nut: "🍽️ " + L("Pemakanan", "Nutrition"), add: "🧪 " + L("Bahan tambah", "Additives"), nova: "🏭 " + L("Pemprosesan", "Processing"), cos: "💄 " + L("Ramuan", "Ingredients")}[k] + ' <b>' + r.parts[k] + '</b></span>'; }).join("") + '</div>' +
    (r.why.length ? r.why.map(function(w){ return '<div class="tqW"><span>' + E(w[0]) + '</span><b class="' + (w[1] < 0 ? 'neg' : 'pos') + '">' + (w[1] > 0 ? '+' : '') + w[1] + '</b></div>'; }).join("") : '<div class="mut small">' + L("Tiada mata ditolak.", "No points lost.") + '</div>') + '</details>';
  if(r && r.adds.length) out += '<details class="tqAdds" open><summary>🧪 ' + L("Bahan tambah", "Additives") + ' (' + r.adds.length + ')</summary>' + r.adds.map(addRow).join("") + '<div class="mut tiny">' + L("Sumber: EFSA, JECFA, Peraturan EU 1333/2008, IARC, Peraturan Makanan Malaysia 1985. Kebanyakan diluluskan dalam had.", "Sources: EFSA, JECFA, EU Regulation 1333/2008, IARC, Malaysia Food Regulations 1985. Most are approved within limits.") + '</div></details>';
  if(p.kind === "cos" && p.ingr){ var cf = DB().COSM.filter(function(c){ return c[0].test(p.ingr); }); if(cf.length) out += '<details class="tqAdds" open><summary>💄 ' + L("Bendera ramuan", "Ingredient flags") + ' (' + cf.length + ')</summary>' + cf.map(function(c){ return '<div class="tqA"><span class="tqLv l' + c[2] + '">' + (c[1] === "h" ? "🏷️" : "🧴") + '</span><div class="small">' + E(L(c[3], c[4])) + '</div></div>'; }).join("") + '</details>'; }
  if(p.ingr && !CUR.hc) out += '<details class="small"><summary>' + L("Ramuan", "Ingredients") + '</summary><div class="mut" style="margin-top:4px">' + E(p.ingr) + '</div></details>';
  out += '<div class="btns" style="margin-top:8px">' + (p.cats && p.cats.length ? '<button class="btn gold" data-tq="alts">✨ ' + L("Pilihan lebih baik", "Better options") + '</button>' : '') + '<button class="btn alt" data-tq="shop">🛒 ' + L("Ke senarai beli", "To shopping list") + '</button><button class="btn alt" data-tq="share">📤 ' + L("Kongsi", "Share") + '</button>' + (p.fast ? '<button class="btn alt" data-tq="vsnow">⚖️ ' + L("Dulu vs kini", "Then vs now") + '</button>' : '') + '</div>' +
    '<div class="mut tiny" style="margin-top:8px">⚖️ ' + L("Panduan sahaja, bukan fatwa dan bukan nasihat perubatan.", "A guide only, not a fatwa and not medical advice.") + '</div></div>';
  if(ALT) out += altHtml();
  return out; }
function addRow(c){ var x = note(c), lv = x ? x.lv : 0, hx = window.HALAL_DB && (window.HALAL_DB.E[c] || window.HALAL_DB.E[c.replace(/[a-d]$/, "")]);
  return '<div class="tqA"><span class="tqLv l' + lv + '">' + E(c) + '</span><div><div class="small">' + (hx ? '<b>' + E(L(hx[1] || "", hx[2] || "")) + '</b> · ' : '') + (x ? E(L(x.ms, x.en)) : L("Tiada nota kesihatan khusus; diluluskan dalam had.", "No specific health note; approved within limits.")) + '</div>' +
    (hx && hx[0] && hx[0] !== "H" && hwhy(hx) ? '<div class="mut tiny">🏷️ ' + E(hwhy(hx)) + '</div>' : '') + (x ? '<div class="mut tiny">📚 ' + E(x.src.split(" ").map(function(s){ return DB().SRC[s] || s; }).join(", ")) + '</div>' : '') + '</div></div>'; }
function hwhy(hx){ var w = typeof hx[3] === "string" ? (window.HALAL_DB.W || {})[hx[3]] : hx[3]; return w && w.length > 1 ? L(w[0], w[1]) : ""; }
function altHtml(){ if(ALT.busy) return '<div class="card"><div class="hbusy"><div class="hspin"></div><div>' + L("Mencari pilihan lebih baik…", "Finding better options…") + '</div></div></div>';
  if(ALT.none) return '<div class="card mut small">' + L("Tiada kategori untuk produk ini, jadi pilihan tidak dapat dicari.", "This product has no category, so no options can be searched.") + '</div>';
  if(ALT.err) return '<div class="card mut small">' + L("Tiada internet.", "No internet.") + '</div>';
  if(!ALT.list.length) return '<div class="card mut small">✓ ' + L("Tiada pilihan dengan skor lebih tinggi dalam kategori ini.", "No higher-scoring option in this category.") + '</div>';
  return '<div class="card"><h3>✨ ' + ALT.list.length + L(" pilihan lebih baik", " better options") + '</h3>' + ALT.list.map(function(o, i){ return '<div class="tqAlt">' + (o.p.img ? '<img src="' + E(o.p.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '<span>📦</span>') + '<div><b>' + E(o.p.name) + '</b><div class="mut tiny">' + E(o.p.brand) + (o.p.halal ? ' · 🟢 ' + L("logo halal", "halal logo") : '') + (o.p.my ? ' · 🇲🇾' : '') + '</div><div class="small">' + o.r.b[1] + ' ' + o.r.s + '/100 · ' + halalTag(o.h) + '</div></div><button class="chip" data-tqalt="' + i + '">🛒＋</button></div>'; }).join("") + '<div class="mut tiny">' + L("Daripada Open Food Facts (sukarelawan). Pastikan logo halal pada bungkusan.", "From Open Food Facts (volunteers). Check the halal logo on the pack.") + '</div></div>'; }
function famHtml(o){ var A = DB().ALLERG;
  return '<div class="card"><h3>👨‍👩‍👧 ' + L("Pilihan keluarga", "Family preferences") + '</h3><div class="mut tiny">' + L("Pilihan sahaja (pewarna, MSG, gula, alahan). Tiada keadaan perubatan disimpan.", "Preferences only (dyes, MSG, sugar, allergies). No medical conditions are stored.") + '</div>' +
    o.prefs.map(function(p){ return '<div class="tqP"><div class="tqPh"><b>' + E(p.n) + '</b><button class="chip" data-tqpd="' + p.id + '">🗑️</button></div><div class="tqTg">' +
      [["dyes", "🎨 " + L("Elak pewarna", "Avoid dyes")], ["msg", "🧂 " + L("Kurang MSG", "Less MSG")], ["sugar", "🍬 " + L("Kurang gula", "Low sugar")]].map(function(t){ return '<label class="chip' + (p[t[0]] ? ' on' : '') + '"><input type="checkbox" hidden data-tqp="' + p.id + '" data-k="' + t[0] + '"' + (p[t[0]] ? ' checked' : '') + '>' + t[1] + '</label>'; }).join("") +
      A.map(function(a){ var on = (p.al || []).indexOf(a[0]) >= 0; return '<label class="chip' + (on ? ' on' : '') + '"><input type="checkbox" hidden data-tqpa="' + p.id + '" data-k="' + a[0] + '"' + (on ? ' checked' : '') + '>⚠️ ' + E(L(a[1], a[2])) + '</label>'; }).join("") + '</div></div>'; }).join("") +
    '<div class="radd" style="margin-top:8px"><input class="rin" id="tqPn" placeholder="' + L("Nama (cth. Aisyah, 6 tahun)", "Name (e.g. Aisyah, 6)") + '"><button class="btn gold" data-tq="padd">＋</button></div></div>'; }
function weekKey(t){ var d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
function stats(){ var h = ld().hist.filter(function(x){ return x.kind !== "cos"; }), wk = weekKey(Date.now()), w = h.filter(function(x){ return x.t >= wk; }), k = h.filter(function(x){ return x.kid; }).slice(0, 20),
    avg = function(l){ return l.length ? Math.round(l.reduce(function(s, x){ return s + x.s; }, 0) / l.length) : null; };
  return {week: avg(w), wn: w.length, kids: avg(k), kn: k.length, all: h}; }
function basket(){ var SL = window.ShopList; if(!SL) return null; var list = []; try{ list = JSON.parse(localStorage.getItem("ihsan_rcp_shop") || "[]"); }catch(e){} var h = ld().hist, got = [];
  list.forEach(function(it){ var n = String(it.n || "").toLowerCase(), m = h.filter(function(x){ var k = String(x.n || "").toLowerCase(); return k && (k.indexOf(n) >= 0 || n.indexOf(k) >= 0); })[0]; if(m) got.push({n: it.n, s: m.s}); });
  return {n: list.length, got: got, avg: got.length ? Math.round(got.reduce(function(s, x){ return s + x.s; }, 0) / got.length) : null}; }
function repHtml(){ var s = stats(), b = basket(), wk = weekKey(Date.now()), weeks = [];
  for(var i = 5; i >= 0; i--){ var a = wk - i * 7 * 864e5, z = a + 7 * 864e5, l = s.all.filter(function(x){ return x.t >= a && x.t < z; }); weeks.push({t: a, v: l.length ? Math.round(l.reduce(function(q, x){ return q + x.s; }, 0) / l.length) : null}); }
  var sc = function(v){ return v == null ? '—' : band(v)[1] + ' ' + v; };
  return '<div class="card tqRep"><div><span class="mut tiny">🌿 ' + L("Toyyib minggu ini", "Toyyib this week") + '</span><b>' + sc(s.week) + '</b><span class="mut tiny">' + s.wn + L(" imbasan", " scans") + '</span></div><div><span class="mut tiny">🧒 ' + L("Skor snek anak", "Kids' snacks score") + '</span><b>' + sc(s.kids) + '</b><span class="mut tiny">' + s.kn + L(" snek", " snacks") + '</span></div><div><span class="mut tiny">🛒 ' + L("Skor bakul", "Basket score") + '</span><b>' + sc(b && b.avg) + '</b><span class="mut tiny">' + (b ? b.got.length + '/' + b.n + L(" barang dinilai", " items scored") : '') + '</span></div></div>' +
    '<div class="card"><h3>📈 ' + L("Trend 6 minggu", "6-week trend") + '</h3><div class="tqBars">' + weeks.map(function(w){ var d = new Date(w.t); return '<div><i style="height:' + (w.v || 0) + '%;background:' + (w.v == null ? 'transparent' : {good: "#2fb36b", ok: "#e2b93b", limit: "#f08c2e", avoid: "#e5484d"}[band(w.v)[0]]) + '"></i><small>' + (w.v == null ? '·' : w.v) + '</small><small>' + d.getDate() + '/' + (d.getMonth() + 1) + '</small></div>'; }).join("") + '</div></div>' +
    '<div class="card"><h3>🧾 ' + L("Imbasan lepas", "Past scans") + '</h3>' + (s.all.length ? ld().hist.slice(0, 30).map(function(x, i){ return '<div class="tqHi"><span>' + band(x.s)[1] + ' <b>' + x.s + '</b></span><span class="tqHn">' + E(x.n) + (x.kid ? ' 🧒' : '') + (x.kind === "cos" ? ' 💄' : '') + '</span><label class="chip' + (x.kid ? ' on' : '') + '" title="' + L("Snek anak", "Kids' snack") + '"><input type="checkbox" hidden data-tqkid="' + i + '"' + (x.kid ? ' checked' : '') + '>🧒</label></div>'; }).join("") : '<div class="mut small">' + L("Belum ada imbasan.", "No scans yet.") + '</div>') + '</div>'; }
function vsHtml(o){ var f = fast(o.vs || "burger"), home = f[7].split(/\s*,\s*/), fi = f[4].replace(/\([^)]*\)/g, function(m){ return m.replace(/,/g, ";"); }).split(/\s*,\s*/), fp = fastProd(f), fr = score(fp), hp = {kind: "food", ingr: home.join(", "), nova: 1, n100: null}, hr = score(hp);
  var subs = []; f[4].replace(/\(([^)]*)\)/g, function(m, x){ x.split(/\s*,\s*/).forEach(function(s){ subs.push(s); }); return m; });
  var count = fi.length + subs.length, bowls = function(l, cls){ return '<div class="tqBowls">' + l.map(function(x){ return '<span class="' + cls + '"><i>🥣</i><small>' + E(x.replace(/;/g, ",").replace(/\s*\(.*$/, "")) + '</small></span>'; }).join("") + '</div>'; };
  return '<div class="card"><h3>⚖️ ' + L("Dulu vs kini", "Then vs now") + '</h3><div class="mut tiny">' + L("Makanan segera biasa berbanding versi masak di rumah. Kongsi sebagai gambar.", "A typical fast-food item next to the home-cooked version. Share it as a picture.") + '</div>' +
    '<select class="rin" id="tqVs" style="margin-top:8px">' + DB().FAST.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === f[0] ? ' selected' : '') + '>' + x[1] + ' ' + E(L(x[2], x[3])) + '</option>'; }).join("") + '</select></div>' +
    '<div class="tqVs"><div class="card"><b>🏭 ' + L("Kini (kedai)", "Now (shop)") + '</b><div class="tqVn">' + count + L(" bahan", " ingredients") + '</div>' + (fr ? '<div class="small">' + fr.b[1] + ' ' + fr.s + '/100</div>' : '') + bowls(fi.concat(subs).slice(0, 24), "f") + '</div>' +
    '<div class="card"><b>🏡 ' + L("Dulu (rumah)", "Then (home)") + '</b><div class="tqVn">' + home.length + L(" bahan", " ingredients") + '</div>' + (hr ? '<div class="small">' + hr.b[1] + ' ' + hr.s + '/100 ' + L("(bahan sahaja)", "(ingredients only)") + '</div>' : '') + bowls(home, "h") + '</div></div>' +
    '<div class="btns"><button class="btn gold" data-tq="vsshare">📤 ' + L("Kongsi gambar", "Share picture") + '</button><button class="btn alt" data-tq="vsrcp">🍲 ' + L("Buat resepi rumah", "Make the home recipe") + '</button></div>'; }
function learnHtml(){ var A = DB().AYAT;
  return '<div class="card"><h3>📚 Halalan Toyyiban</h3><div class="small" style="line-height:1.5">' + L("Allah menyuruh kita makan yang halal (dibenarkan) dan toyyib (baik, bersih, berkhasiat dan tidak memudaratkan). Halal ialah syarat; toyyib ialah kualiti. Makanan yang halal tetapi berlebihan gula, garam atau diproses tinggi masih boleh dikurangkan demi kesihatan, yang juga amanah.", "Allah tells us to eat what is halal (permitted) and toyyib (good, clean, nourishing and not harmful). Halal is the condition; toyyib is the quality. Food that is halal but heavy in sugar, salt or processing can still be cut back for health, which is also a trust (amanah).") + '</div></div>' +
    A.map(function(a){ return '<div class="card tqAyah"><div class="ar" dir="rtl">' + a.ar + '</div><div class="small" style="margin-top:6px">' + E(L(a.ms, a.en)) + '</div><div class="mut tiny">' + (a.s === 2 ? "Al-Baqarah" : "Al-Ma'idah") + ' ' + a.s + ':' + a.a + ' · <span class="maChk">' + L("terjemahan BM menunggu semakan ustaz", "Malay meaning pending ustaz review") + '</span></div><button class="chip" data-tqq="' + a.s + ':' + a.a + '" style="margin-top:6px">📖 ' + L("Buka dalam Quran", "Open in the Quran") + '</button></div>'; }).join("") +
    '<div class="card"><h3>🎮 ' + L("Setiap hari atau kadang-kadang?", "Everyday or sometimes?") + '</h3><div class="mut tiny">' + L("Permainan anak: susun snek. Juga di Planet Kanak-kanak › Arked.", "A kids' game: sort the snacks. Also in Kids Planet › Arcade.") + '</div>' + gameHtml() + '</div>'; }
function gameHtml(){ var S = DB().SNACKS; if(!GAME){ var o = S.map(function(x, i){ return i; }).sort(function(){ return Math.random() - 0.5; }).slice(0, 8); GAME = {o: o, i: 0, ok: 0}; }
  if(GAME.i >= GAME.o.length) return '<div class="tqGame"><div class="tqGs">🏆 ' + GAME.ok + '/' + GAME.o.length + '</div><button class="btn gold" data-tq="gagain">↻ ' + L("Main lagi", "Play again") + '</button></div>';
  var s = S[GAME.o[GAME.i]]; return '<div class="tqGame"><div class="mut tiny">' + (GAME.i + 1) + '/' + GAME.o.length + ' · ⭐ ' + GAME.ok + '</div><div class="tqGs">' + E(T(s[0])) + '</div>' + (GAME.fb ? '<div class="small">' + E(GAME.fb) + '</div>' : '') + '<div class="btns"><button class="btn gold" data-tqg="0">🍎 ' + L("Setiap hari", "Everyday") + '</button><button class="btn alt" data-tqg="1">🍭 ' + L("Kadang-kadang", "Sometimes") + '</button></div></div>'; }
function redraw(){ if(RE) RE(); }

// ---------- share card (calm, for WhatsApp / TikTok) ----------
function card(lines, score, b){ var W = 1080, Hh = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = Hh; var c = cv.getContext("2d");
  var g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, "#0f2a22"); g.addColorStop(1, "#173b4a"); c.fillStyle = g; c.fillRect(0, 0, W, Hh); c.textAlign = "center";
  c.fillStyle = "#c9a646"; c.font = "600 44px sans-serif"; c.fillText("🌿 Halal & Toyyib", W / 2, 130);
  if(score != null){ var col = {good: "#2fb36b", ok: "#e2b93b", limit: "#f08c2e", avoid: "#e5484d"}[b[0]]; c.lineWidth = 34; c.strokeStyle = "rgba(255,255,255,.15)"; c.beginPath(); c.arc(W / 2, 420, 170, 0, Math.PI * 2); c.stroke(); c.strokeStyle = col; c.beginPath(); c.arc(W / 2, 420, 170, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * score / 100); c.stroke();
    c.fillStyle = "#fff"; c.font = "700 120px sans-serif"; c.fillText(String(score), W / 2, 460); c.font = "40px sans-serif"; c.fillText(b[2] + " · /100", W / 2, 670); }
  var y = score != null ? 780 : 300; lines.forEach(function(l, i){ c.fillStyle = i === 0 ? "#fff" : "#cfe3da"; c.font = (i === 0 ? "600 52px" : "38px") + " sans-serif"; wrap(c, l, W - 160).slice(0, 3).forEach(function(t){ c.fillText(t, W / 2, y); y += i === 0 ? 64 : 52; }); y += 18; });
  c.fillStyle = "#a9b8ae"; c.font = "italic 30px sans-serif"; c.fillText(L("Panduan sahaja · bukan fatwa · bukan nasihat perubatan", "A guide only · not a fatwa · not medical advice"), W / 2, Hh - 140); c.fillStyle = "#c9a646"; c.font = "600 34px sans-serif"; c.fillText("My Ihsan", W / 2, Hh - 80);
  return cv.toDataURL("image/png"); }
function wrap(c, t, w){ var out = [], line = ""; String(t).split(" ").forEach(function(x){ var tt = line ? line + " " + x : x; if(c.measureText(tt).width > w && line){ out.push(line); line = x; } else line = tt; }); if(line) out.push(line); return out; }
function shareImg(url, txt){ var N = H.N || {}; if(window.Native && N.shareImage) N.shareImage(url, txt); else { var a = document.createElement("a"); a.href = url; a.download = "my-ihsan-toyyib.png"; document.body.appendChild(a); a.click(); a.remove(); } }

// ---------- recipe swaps (shown in a recipe, next to the halal swaps) ----------
function recipeSwaps(r){ var seen = {}, rows = []; (r.ing || []).forEach(function(g){ var n = String(g.name || g.t || ""); DB().SWAPS.forEach(function(s, i){ if(!seen[i] && s[0].test(n)){ seen[i] = 1; rows.push([n, s]); } }); });
  var st = (r.steps || []).map(function(x){ return typeof x === "string" ? x : (x && x.t) || ""; }).join(" "); DB().SWAPS.forEach(function(s, i){ if(!seen[i] && s[0].test(st)){ seen[i] = 1; rows.push([L("Cara masak", "Method"), s]); } });
  if(!rows.length) return ""; return '<div class="card tqSw"><h3>🌿 ' + L("Tukaran toyyib", "Toyyib swaps") + '</h3>' + rows.map(function(x){ return '<div class="tqW"><span>' + E(x[0]) + '</span><span>→ ' + E(L(x[1][1], x[1][2])) + '</span></div>'; }).join("") + '<div class="mut tiny">' + L("Cadangan proses → asli, di samping tukaran halal. Panduan sahaja.", "Processed → whole suggestions, next to the halal swaps. A guide only.") + '</div></div>'; }

// ---------- actions ----------
function bind(el, h, rerender){ H = h || H; RE = rerender; var o = ld(), q = function(s){ return [].slice.call(el.querySelectorAll(s)); };
  q("[data-tqp]").forEach(function(i){ i.onchange = function(){ var p = o.prefs.filter(function(x){ return x.id === i.getAttribute("data-tqp"); })[0]; if(p){ p[i.getAttribute("data-k")] = i.checked; sv(o); if(CUR) setCurQuiet(); redraw(); } }; });
  q("[data-tqpa]").forEach(function(i){ i.onchange = function(){ var p = o.prefs.filter(function(x){ return x.id === i.getAttribute("data-tqpa"); })[0], k = i.getAttribute("data-k"); if(!p) return; p.al = (p.al || []).filter(function(x){ return x !== k; }); if(i.checked) p.al.push(k); sv(o); if(CUR) setCurQuiet(); redraw(); }; });
  q("[data-tqpd]").forEach(function(b){ b.onclick = function(){ if(confirm(L("Padam pilihan ini?", "Delete these preferences?"))){ o.prefs = o.prefs.filter(function(x){ return x.id !== b.getAttribute("data-tqpd"); }); sv(o); redraw(); } }; });
  q("[data-tqkid]").forEach(function(i){ i.onchange = function(){ var x = o.hist[+i.getAttribute("data-tqkid")]; if(x){ x.kid = i.checked; sv(o); redraw(); } }; });
  q("[data-tqalt]").forEach(function(b){ b.onclick = function(){ var a = ALT && ALT.list[+b.getAttribute("data-tqalt")]; if(a && window.ShopList){ ShopList.addMany([{n: a.p.name}]); H.toast("🛒 " + L("Ditambah: ", "Added: ") + a.p.name); } }; });
  q("[data-tqg]").forEach(function(b){ b.onclick = function(){ var s = DB().SNACKS[GAME.o[GAME.i]], ok = +b.getAttribute("data-tqg") === s[1]; if(ok) GAME.ok++; GAME.fb = (ok ? "✓ " : "✗ ") + T(s[0]) + ": " + (s[1] ? L("kadang-kadang", "sometimes") : L("setiap hari", "everyday")); GAME.i++; redraw(); }; });
  q("[data-tqq]").forEach(function(b){ b.onclick = function(){ var a = b.getAttribute("data-tqq").split(":"); if(window.openQuranAt) window.openQuranAt(+a[0], +a[1]); else if(window.TYH && TYH.quran) TYH.quran(+a[0], +a[1]); }; });
  var vs = el.querySelector("#tqVs"); if(vs) vs.onchange = function(){ o.vs = vs.value; sv(o); redraw(); };
  q("[data-tq]").forEach(function(b){ b.onclick = function(){ act(b.getAttribute("data-tq"), el, o); }; });
}
function setCurQuiet(){ if(!CUR) return; CUR.r = score(CUR.p); }
function act(k, el, o){ var cos = o.cos ? "cos" : "food";
  if(k === "bar"){ scanBar(cos); return; } if(k === "photo"){ photo(cos); return; } if(k === "type"){ typeSheet(cos); return; } if(k === "fast"){ fastSheet(); return; }
  if(k === "alts"){ alts(); return; }
  if(k === "shop"){ if(CUR && window.ShopList){ ShopList.addMany([{n: CUR.p.name || L("Produk", "Product")}]); H.toast("🛒 " + L("Ditambah ke senarai beli", "Added to the shopping list")); } return; }
  if(k === "share"){ if(!CUR) return; var r = CUR.r, hv = CUR.h ? {X: "Haram", S: L("Syubhah", "Doubtful"), H: "Halal", "?": "?"}[CUR.h.verdict] : "?";
    shareImg(card([CUR.p.name || L("Produk", "Product"), "🏷️ " + L("Halal: ", "Halal: ") + hv, r && r.why.length ? L("Sebab utama: ", "Main reason: ") + r.why[0][0] : ""].filter(Boolean), r ? r.s : null, r ? r.b : null), (CUR.p.name || "") + " · Toyyib " + (r ? r.s + "/100" : "") + " · My Ihsan"); return; }
  if(k === "vsnow"){ o.sec = "vs"; o.vs = CUR && CUR.p.fast; sv(o); if(window.Toyyib.onSec){ window.Toyyib.onSec("vs"); return; } redraw(); return; }
  if(k === "ingr"){ var v = document.querySelector(".hv") || document.querySelector(".hai") || document.querySelector(".hprod"); if(v && v.scrollIntoView) v.scrollIntoView({behavior: "smooth", block: "start"}); return; }
  if(k === "vsshare"){ var f = fast(o.vs || "burger"), n1 = f[4].split(",").length, n2 = f[7].split(",").length;
    shareImg(card([L(f[2], f[3]), "🏭 " + L("Kedai: ", "Shop: ") + n1 + "+ " + L("bahan", "ingredients"), "🏡 " + L("Rumah: ", "Home: ") + n2 + " " + L("bahan", "ingredients") + " · " + f[7]], null, null), L("Dulu vs kini", "Then vs now") + " · My Ihsan"); return; }
  if(k === "vsrcp"){ var f2 = fast(o.vs || "burger"); if(window.ShopList){ ShopList.addMany(f2[7].split(/\s*,\s*/).map(function(x){ return {n: x}; })); H.toast("🛒 " + L("Bahan versi rumah ditambah ke senarai beli", "The home version's ingredients were added to the shopping list")); } return; }
  if(k === "padd"){ var n = (el.querySelector("#tqPn") || {}).value; n = String(n || "").trim(); if(!n) return; o.prefs.push({id: rid(), n: n, al: []}); sv(o); redraw(); return; }
  if(k === "gagain"){ GAME = null; redraw(); return; }
}
// 0.9.07 (owner): Check and Toyyib are one page. The Check page (halal.js) owns the hero and calls these.
function secBody(sec){ var o = ld(); return '<div class="toyyib">' + (sec === "fam" ? famHtml(o) : sec === "rep" ? repHtml() : sec === "vs" ? vsHtml(o) : sec === "learn" ? learnHtml() : "") + '</div>'; }
function resultBlock(h){ H = h || H; return '<div class="toyyib">' + (BUSY ? '<div class="card"><div class="hbusy"><div class="hspin"></div><div>' + E(BUSY) + '</div></div></div>' : resultHtml()) + '</div>'; }
function fromCheck(o){ var p = o.raw ? fromOff(o.raw, o.code, "food") : {kind: "food", name: o.name || "", ingr: o.text || "", src: o.src || ""};
  if(o.text && !p.ingr) p.ingr = o.text; if(o.name && !p.name) p.name = o.name;
  if(!p.n100 && o.per100){ var n = o.per100; p.n100 = {kcal: num(n.kcal), su: num(n.sugar_g != null ? n.sugar_g : n.sugar), sf: num(n.satfat_g != null ? n.satfat_g : n.satfat), na: num(n.sodium_mg), fb: num(n.fibre_g != null ? n.fibre_g : n.fibre), p: num(n.protein_g != null ? n.protein_g : n.protein)}; if(o.drink) p.drink = true; }
  if(!String(p.ingr || "").trim() && !p.n100 && !p.nutri){ CUR = null; ALT = null; return null; }
  setCur(p); if(CUR){ CUR.hc = 1; } return CUR && CUR.r ? CUR.r.s : null; }
function start(what, kind){ CUR = null; ALT = null; if(what === "bar") scanBar(kind); else if(what === "photo") photo(kind); else if(what === "type") typeSheet(kind); else if(what === "fast") fastSheet(); }
function mode(v){ var o = ld(); if(v != null){ o.cos = !!v; sv(o); } return !!o.cos; }
window.Toyyib = {secBody: secBody, resultBlock: resultBlock, fromCheck: fromCheck, start: start, mode: mode, clear: function(){ CUR = null; ALT = null; BUSY = ""; }, has: function(){ return !!(CUR || BUSY); }, bind: bind, recipeSwaps: recipeSwaps, stats: stats, score: score, adds: adds, open: function(){ var o = ld(); o.sec = "scan"; sv(o); }, scan: function(h){ H = h || H; setTimeout(function(){ scanBar(ld().cos ? "cos" : "food"); }, 150); },
  _t: {score: score, adds: adds, fromOff: fromOff, fastProd: fastProd, fast: fast, setCur: setCur, cur: function(){ return CUR; }, alts: alts, basket: basket, card: card, ld: ld}};
})();
