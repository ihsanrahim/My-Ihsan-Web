/* My Ihsan 0.8.21 (owner, from the public-apis list: "build only with no keys, test if not working in web app, dont put"):
   free web services that need no key. Each one is loaded only when asked for, keeps its last answer on the phone, and the
   app works without it.
   - Bayan (bayan.alwa7i.com): the Arabic text, chain, chapter and grade of a hadith by book and number (6 books).
   - Free Dictionary (dictionaryapi.dev): the meaning of an English word chosen in Books.
   - Open Library: find a book by title, author or ISBN; a reading list kept on the phone.
   - Nominatim (OpenStreetMap): the place name and address of a saved masjid or an event.
   - SalahTable: the local method's prayer times for a trip city (a second opinion beside the app's own).
   - NASA Image Library: space pictures in Falak.
   Phone only (the server does not allow browser calls, so the web app does not show them):
   - Bank Negara Malaysia: Kijang Emas gold price (zakat nisab) and the day's ringgit rates.
   - Open Topo Data: height above sea level for Falak's sunset and new moon.
   - Wiktionary: Malay and Arabic word meanings (its answer to a browser could not be confirmed).
   window.OpenApis. Uses window.IBH (fetch, showSheet, esc, L2x, toast, N, load, save). */
(function(){
"use strict";
function H(){ return window.IBH; }
function L(a, b){ return H().L2x(a, b); }
function E(s){ return H().esc(s == null ? "" : String(s)); }
function WEB(){ return !!window.IHSAN_WEB && !window.Native; }
var PHONE_ONLY = {bnm: 1, topo: 1, wikt: 1};   // wikt: not proven to answer the web app (the live test was rate-limited), so phone only
function can(k){ return !(WEB() && PHONE_ONLY[k]); }
var UAQ = "";
function getJ(url, cb){ H().fetch(url, function(st, body){ var j = null; if((st >= 200 && st < 300) || (st === 0 && /^\s*[\[{]/.test(body || ""))){ try{ j = JSON.parse(body); }catch(e){ j = null; } } cb(j, st); }); }
// small cache in localStorage: one key per answer, with its time
var CK = "ihsan_oa_";
function cget(k, ms){ try{ var o = JSON.parse(localStorage.getItem(CK + k) || "null"); if(o && (!ms || Date.now() - o.t < ms)) return o.v; }catch(e){} return null; }
function cset(k, v){ try{ localStorage.setItem(CK + k, JSON.stringify({t: Date.now(), v: v})); }catch(e){ try{ Object.keys(localStorage).filter(function(x){ return x.indexOf(CK) === 0; }).forEach(function(x){ localStorage.removeItem(x); }); }catch(e2){} } }
function txt(html){ try{ return (new DOMParser().parseFromString(String(html || ""), "text/html").body.textContent || "").replace(/\s+/g, " ").trim(); }catch(e){ return String(html || "").replace(/<[^>]*>/g, ""); } }
function link(u, label){ return '<a class="hlink" target="_blank" rel="noopener" href="' + E(u) + '">' + E(label) + ' ↗</a>'; }
function sheet(title, html){ return H().showSheet(title, '<div class="oaS">' + html + '</div>'); }
function busy(){ return '<div class="mut small oaBusy">⏳ ' + L("Memuatkan…", "Loading…") + '</div>'; }
function fail(msg){ return '<div class="mut small">⚠️ ' + E(msg || L("Tidak dapat dicapai sekarang. Cuba lagi bila ada internet.", "Could not be reached now. Try again when online.")) + '</div>'; }
function body(ov){ return ov && ov.querySelector ? (ov.querySelector(".oaS") || ov) : null; }

// ---------- 1. Bayan: hadith by book and number ----------
var BAYAN = {bukhari: "sahih-al-bukhari", muslim: "sahih-muslim", abudawud: "sunan-abi-dawud", tirmidhi: "jami-al-tirmidhi", nasai: "sunan-al-nasai", ibnmajah: "sunan-ibn-majah"};
function bayanBook(sunnahSlug){ return BAYAN[sunnahSlug] || null; }
function hadith(book, n){
  var ov = sheet("📚 " + L("Teks Arab & sanad", "Arabic text & chain"), busy()), b = body(ov), k = "bh_" + book + "_" + n;
  var show = function(j){ if(!b || !document.body.contains(b)) return;
    if(!j || !j.text){ b.innerHTML = fail(j ? L("Hadis ini tiada dalam Bayan.", "This hadith is not in Bayan.") : null); return; }
    var g = j.grade && j.grade.label ? '<div class="oaGr"><b>' + L("Darjat: ", "Grade: ") + '</b><span class="ar" dir="rtl">' + E(j.grade.label) + '</span>' + (j.grade.basis ? ' <span class="ar mut" dir="rtl">' + E(j.grade.basis) + '</span>' : '') + '</div>' : '<div class="mut small">' + L("Darjat terperinci ada di halaman Bayan.", "The detailed grade is on the Bayan page.") + '</div>';
    var nar = (j.narrators || []).slice(0, 12).map(function(x){ return '<span class="chip ar" dir="rtl">' + E(x.name) + '</span>'; }).join(" ");
    b.innerHTML = '<div class="oaCit ar" dir="rtl">' + E(j.citation || j.bookTitle || "") + '</div>' +
      (j.chapter ? '<div class="mut small ar" dir="rtl">' + E(j.chapter) + '</div>' : '') + g +
      '<div class="oaAr ar" dir="rtl">' + E(j.text) + '</div>' +
      (j.chain ? '<details class="oaD"><summary>' + L("Sanad (rantaian perawi)", "Chain of narrators") + '</summary><div class="ar small" dir="rtl">' + E(j.chain) + '</div>' + (nar ? '<div class="oaNar">' + nar + '</div>' : '') + '</details>' : '') +
      '<div class="mut tiny oaSrc">' + L("Sumber: ", "Source: ") + link(j.link || "https://bayan.alwa7i.com", "البيان · Bayan") + ' · ' + E(j.license || "OpenITI CC BY-NC-SA 4.0") + '<br>' + L("Untuk rujukan; semak dengan guru.", "For reference; check with a teacher.") + '</div>'; };
  var c = cget(k, 0); if(c){ show(c); return; }
  getJ("https://bayan.alwa7i.com/api/hadith/" + encodeURIComponent(book) + "?number=" + encodeURIComponent(n), function(j){ if(j && j.text) cset(k, j); show(j); });
}

// ---------- 2. word meaning: Free Dictionary (English) and Wiktionary (Malay, Arabic, others) ----------
function wordOf(s){ s = String(s || "").trim().replace(/^[^\w؀-ۿÀ-ɏ]+|[^\w؀-ۿÀ-ɏ]+$/g, ""); return s.split(/\s+/).length <= 3 ? s.slice(0, 60) : ""; }
function defOk(s){ return !!wordOf(s); }
function dictEn(w, cb){ getJ("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(w.toLowerCase()), function(j){
  if(!j || !j.length || !j[0].meanings) return cb(null);
  var e = j[0], au = (e.phonetics || []).filter(function(p){ return p.audio; })[0];
  cb({w: e.word, ph: e.phonetic || ((e.phonetics || []).filter(function(p){ return p.text; })[0] || {}).text || "", au: au ? au.audio : "", src: "Free Dictionary API (Wiktionary, CC BY-SA)", u: "https://en.wiktionary.org/wiki/" + encodeURIComponent(e.word),
    m: e.meanings.slice(0, 4).map(function(m){ return {p: m.partOfSpeech, d: (m.definitions || []).slice(0, 3).map(function(d){ return {t: d.definition, x: d.example || ""}; })}; })}); }); }
function wikt(w, langs, cb){ if(!can("wikt")) return cb(null); getJ("https://en.wiktionary.org/api/rest_v1/page/definition/" + encodeURIComponent(w), function(j){
  if(!j) return cb(null); var keys = Object.keys(j), pick = langs.filter(function(l){ return j[l]; }); if(!pick.length) pick = keys.slice(0, 1); if(!pick.length) return cb(null);
  var ms = []; pick.slice(0, 2).forEach(function(l){ (j[l] || []).slice(0, 3).forEach(function(s){ ms.push({p: (s.language ? s.language + " · " : "") + (s.partOfSpeech || ""), d: (s.definitions || []).slice(0, 3).map(function(d){ return {t: txt(d.definition), x: d.examples && d.examples[0] ? txt(d.examples[0]) : ""}; }).filter(function(d){ return d.t; })}); }); });
  ms = ms.filter(function(m){ return m.d.length; }); cb(ms.length ? {w: w, ph: "", au: "", src: "Wiktionary (CC BY-SA)", u: "https://en.wiktionary.org/wiki/" + encodeURIComponent(w), m: ms} : null); }); }
function define(s){
  var w = wordOf(s); if(!w){ H().toast(L("Pilih satu perkataan dahulu", "Select one word first")); return; }
  var ov = sheet("📖 " + E(w), busy()), b = body(ov), ar = /[؀-ۿ]/.test(w), enUi = H().en ? H().en() : false;
  var show = function(r){ if(!b || !document.body.contains(b)) return;
    if(!r){ b.innerHTML = fail(L("Tiada makna dijumpai untuk perkataan ini.", "No meaning found for this word.")); return; }
    b.innerHTML = '<div class="oaW"><b class="' + (ar ? 'ar' : '') + '">' + E(r.w) + '</b> <span class="mut">' + E(r.ph) + '</span>' + (r.au ? ' <button class="chip" id="oaAu">🔊</button>' : '') + '</div>' +
      r.m.map(function(m){ return '<div class="oaM"><div class="mut small">' + E(m.p) + '</div><ol>' + m.d.map(function(d){ return '<li>' + E(d.t) + (d.x ? '<div class="mut small">“' + E(d.x) + '”</div>' : '') + '</li>'; }).join("") + '</ol></div>'; }).join("") +
      '<div class="mut tiny oaSrc">' + L("Sumber: ", "Source: ") + link(r.u, r.src) + '</div>';
    var a = b.querySelector("#oaAu"); if(a) a.onclick = function(){ try{ new Audio(r.au).play(); }catch(e){} }; };
  var k = "df_" + w.toLowerCase(), c = cget(k, 30 * 864e5); if(c){ show(c); return; }
  var done = function(r){ if(r) cset(k, r); show(r); };
  if(ar) wikt(w, ["ar"], done);
  else if(enUi) dictEn(w, function(r){ if(r) done(r); else wikt(w, ["ms", "id", "en"], done); });
  else wikt(w, ["ms", "id"], function(r){ if(r && r.m.some(function(m){ return /Malay|Indonesian/.test(m.p); })) done(r); else dictEn(w, function(r2){ done(r2 || r); }); });
}

// ---------- 3. Open Library: find a book; reading list ----------
var RL = "ihsan_readlist";
function rlist(){ try{ return JSON.parse(localStorage.getItem(RL) || "[]") || []; }catch(e){ return []; } }
function rsave(l){ try{ localStorage.setItem(RL, JSON.stringify(l.slice(0, 300))); }catch(e){} }
function cover(id, sz){ return id ? "https://covers.openlibrary.org/b/id/" + (+id) + "-" + (sz || "M") + ".jpg" : ""; }
function bookRow(x, inList){ return '<div class="oaBk">' + (x.c ? '<img loading="lazy" src="' + E(cover(x.c, "S")) + '" alt="">' : '<span class="oaNoC">📕</span>') +
  '<div class="oaBkT"><b>' + E(x.t) + '</b><div class="mut small">' + E((x.a || []).slice(0, 2).join(", ")) + (x.y ? " · " + E(x.y) : "") + (x.p ? " · " + E(x.p) + L(" hlm", " pp") : "") + '</div>' +
  '<div class="oaBkB">' + (inList ? '<button class="chip' + (x.done ? ' on' : '') + '" data-rld="' + E(x.k) + '">' + (x.done ? '✓ ' + L("Sudah baca", "Read") : '○ ' + L("Belum baca", "To read")) + '</button><button class="chip" data-rlx="' + E(x.k) + '">✕</button>'
    : '<button class="chip" data-rla="' + E(x.k) + '">＋ ' + L("Senarai bacaan", "Reading list") + '</button>') +
  '<a class="hlink chip" target="_blank" rel="noopener" href="https://openlibrary.org' + E(x.k) + '">Open Library ↗</a></div></div></div>'; }
function books(){
  var ov = sheet("📚 " + L("Cari buku · senarai bacaan", "Find a book · reading list"),
    '<div class="row" style="gap:6px"><input id="oaQ" class="rin" type="search" placeholder="' + E(L("Tajuk, penulis atau ISBN", "Title, author or ISBN")) + '" style="flex:1"><button class="btn gold" id="oaGo">🔎</button>' +
    (window.HalalBarcode && window.Native ? '<button class="btn alt" id="oaIsbn" title="ISBN">▦</button>' : '') + '</div><div id="oaRes"></div><div id="oaRl"></div>' +
    '<div class="mut tiny oaSrc">' + L("Maklumat buku daripada ", "Book details from ") + link("https://openlibrary.org", "Open Library") + L(". Senarai bacaan disimpan dalam telefon ini.", ". The reading list stays on this phone.") + '</div>');
  var b = body(ov), res = b.querySelector("#oaRes"), rl = b.querySelector("#oaRl"), last = [];
  var drawRl = function(){ var l = rlist(); rl.innerHTML = l.length ? '<div class="snl" style="margin-top:10px">📖 ' + L("Senarai bacaan saya", "My reading list") + ' · ' + l.length + '</div>' + l.map(function(x){ return bookRow(x, true); }).join("") : '';
    rl.querySelectorAll("[data-rld]").forEach(function(x){ x.onclick = function(){ var l2 = rlist(); l2.forEach(function(y){ if(y.k === x.getAttribute("data-rld")) y.done = !y.done; }); rsave(l2); drawRl(); }; });
    rl.querySelectorAll("[data-rlx]").forEach(function(x){ x.onclick = function(){ rsave(rlist().filter(function(y){ return y.k !== x.getAttribute("data-rlx"); })); drawRl(); }; }); };
  var go = function(){ var q = b.querySelector("#oaQ").value.trim(); if(!q) return; res.innerHTML = busy(); var isbn = q.replace(/[\s-]/g, "");
    var u = "https://openlibrary.org/search.json?" + (/^(97[89])?\d{9}[\dXx]$/.test(isbn) ? "isbn=" + isbn : "q=" + encodeURIComponent(q)) + "&limit=12&fields=key,title,author_name,first_publish_year,cover_i,number_of_pages_median";
    getJ(u, function(j){ if(!document.body.contains(res)) return; if(!j){ res.innerHTML = fail(); return; }
      last = (j.docs || []).filter(function(d){ return d.key && d.title; }).map(function(d){ return {k: d.key, t: d.title, a: d.author_name || [], y: d.first_publish_year || "", c: d.cover_i || 0, p: d.number_of_pages_median || 0}; });
      res.innerHTML = last.length ? last.map(function(x){ return bookRow(x, false); }).join("") : '<div class="mut small">' + L("Tiada buku dijumpai.", "No books found.") + '</div>';
      res.querySelectorAll("[data-rla]").forEach(function(x){ x.onclick = function(){ var k = x.getAttribute("data-rla"), it = last.filter(function(y){ return y.k === k; })[0], l = rlist(); if(it && !l.some(function(y){ return y.k === k; })){ l.unshift(it); rsave(l); } H().toast(L("Ditambah ke senarai bacaan", "Added to the reading list")); drawRl(); }; }); }); };
  b.querySelector("#oaGo").onclick = go; b.querySelector("#oaQ").onkeydown = function(e){ if(e.key === "Enter") go(); };
  var sc = b.querySelector("#oaIsbn"); if(sc) sc.onclick = function(){ window.HalalBarcode.scan(function(code){ b.querySelector("#oaQ").value = code; go(); }); };
  drawRl(); }

// ---------- 4. Nominatim: place name and address ----------
function where(lat, lon, cb){ lat = (+lat).toFixed(5); lon = (+lon).toFixed(5); var k = "nm_" + lat + "_" + lon, c = cget(k, 0); if(c) return cb(c);
  getJ("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=" + lat + "&lon=" + lon + "&accept-language=" + (H().en && H().en() ? "en" : "ms"), function(j){
    if(!j || !j.display_name) return cb(null); var a = j.address || {}, r = {name: j.name || "", addr: j.display_name, short: [j.name, a.road, a.quarter || a.suburb || a.neighbourhood, a.city || a.town || a.village].filter(Boolean).slice(0, 3).join(", "), worship: j.category === "amenity" && j.type === "place_of_worship"};
    cset(k, r); cb(r); }); }

// ---------- 5. SalahTable: prayer times by the country's own method ----------
var CTRY = {"türkiye": "turkey", "turkiye": "turkey", "uk": "united-kingdom", "usa": "united-states", "us": "united-states", "ksa": "saudi-arabia", "uae": "united-arab-emirates", "korea": "south-korea"};
var CITY = {"mecca": "makkah", "makkah al-mukarramah": "makkah", "medina": "madinah", "madinah al-munawwarah": "madinah"};
function slug(s){ return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function salah(city, country, cb){ var c0 = String(city || "").toLowerCase().trim(), k0 = String(country || "").toLowerCase().trim(), cs = slug(CITY[c0] || c0), ks = slug(CTRY[k0] || k0);
  if(!cs || !ks) return cb(null); var k = "st_" + ks + "_" + cs + "_" + new Date().toDateString(), c = cget(k, 0); if(c) return cb(c);
  getJ("https://salahtable.com/api/times/" + ks + "/" + cs, function(j){ if(!j || !j.week || !j.week.length) return cb(null);
    var r = {m: j.methodName || "", w: j.week, u: "https://salahtable.com/" + ks + "/" + cs}; cset(k, r); cb(r); }); }
function salahHtml(r, dayIso){ var d = (r.w.filter(function(x){ return x.date === dayIso; })[0]) || r.w[0];
  return '<div class="oaSt"><small>🔁 ' + L("Kaedah tempatan", "Local method") + ' (' + E(r.m) + ')</small><span>' + [["fajr", "Subuh", "Fajr"], ["dhuhr", "Zohor", "Dhuhr"], ["asr", "Asar", "Asr"], ["maghrib", "Maghrib", "Maghrib"], ["isha", "Isyak", "Isha"]].map(function(x){ return E(L(x[1], x[2])) + ' <b>' + E(d[x[0]]) + '</b>'; }).join(" · ") + '</span><small>' + link(r.u, "SalahTable") + '</small></div>'; }
// a trip page: fill every [data-salah="city|country|yyyy-mm-dd"]
function fillSalah(root){ if(!root) return; [].slice.call(root.querySelectorAll("[data-salah]")).forEach(function(el){ if(el._oa) return; el._oa = 1; var p = el.getAttribute("data-salah").split("|");
  salah(p[0], p[1], function(r){ if(r && document.body.contains(el)) el.innerHTML = salahHtml(r, p[2]); }); }); }

// ---------- 6. Bank Negara Malaysia (phone only) ----------
function gold(cb){ if(!can("bnm")) return cb(null); var c = cget("bnm_gold", 6 * 3600e3); if(c) return cb(c);
  getJ("https://api.bnm.gov.my/public/kijang-emas", function(j){ var d = j && j.data && j.data.one_oz; if(!d) return cb(cget("bnm_gold", 0));
    var r = {buy: +d.buying, sell: +d.selling, date: j.data.effective_date, g: Math.round(d.selling / 31.1035 * 100) / 100}; cset("bnm_gold", r); cb(r); }); }
function bnmFx(cb){ if(!can("bnm")) return cb(null); var c = cget("bnm_fx", 6 * 3600e3); if(c) return cb(c);
  getJ("https://api.bnm.gov.my/public/exchange-rate", function(j){ var l = j && j.data; if(!l || !l.length) return cb(cget("bnm_fx", 0));
    var r = l.map(function(x){ return {c: x.currency_code, u: x.unit, b: x.rate.buying_rate, s: x.rate.selling_rate, m: x.rate.middle_rate, d: x.rate.date}; }); cset("bnm_fx", r); cb(r); }); }
function fxSheet(){ var ov = sheet("🏦 " + L("Kadar Bank Negara", "Bank Negara rates"), busy()), b = body(ov);
  bnmFx(function(r){ if(!document.body.contains(b)) return; if(!r){ b.innerHTML = fail(); return; }
    b.innerHTML = '<div class="mut small">' + L("Ringgit bagi 1 unit mata wang (atau 100 unit, seperti yang ditulis). Kadar pasaran antara bank, 12 tengah hari; kedai tukaran wang berbeza.", "Ringgit for 1 unit of the currency (or 100 units, as shown). Interbank rates at noon; money changers differ.") + ' · ' + E(r[0] && r[0].d) + '</div>' +
      '<table class="oaT"><tr><th></th><th>' + L("Beli", "Buying") + '</th><th>' + L("Jual", "Selling") + '</th><th>' + L("Tengah", "Middle") + '</th></tr>' +
      r.map(function(x){ var f4 = function(v){ return v == null || isNaN(+v) ? "–" : (+v).toFixed(4); }; return '<tr><td><b>' + E(x.u > 1 ? x.u + " " + x.c : x.c) + '</b></td><td>' + E(f4(x.b)) + '</td><td>' + E(f4(x.s)) + '</td><td>' + E(f4(x.m)) + '</td></tr>'; }).join("") + '</table>' +
      '<div class="mut tiny oaSrc">' + L("Sumber: ", "Source: ") + link("https://apikijangportal.bnm.gov.my/", "Bank Negara Malaysia Open API") + '</div>'; }); }

// ---------- 7. Open Topo Data: height above sea level (phone only) ----------
function elev(lat, lon, cb){ if(!can("topo")) return cb(null); var k = "el_" + (+lat).toFixed(3) + "_" + (+lon).toFixed(3), c = cget(k, 0); if(c != null) return cb(c);
  getJ("https://api.opentopodata.org/v1/srtm90m?locations=" + (+lat).toFixed(4) + "," + (+lon).toFixed(4), function(j){ var r = j && j.results && j.results[0]; if(!r || r.elevation == null) return cb(null); var m = Math.round(r.elevation); cset(k, m); cb(m); }); }

// ---------- 8. NASA Image Library ----------
function nasa(q, cb){ var k = "na_" + slug(q), c = cget(k, 7 * 864e5); if(c) return cb(c);
  getJ("https://images-api.nasa.gov/search?media_type=image&page_size=24&q=" + encodeURIComponent(q), function(j){ var it = j && j.collection && j.collection.items; if(!it) return cb(null);
    var r = it.map(function(x){ var d = (x.data || [])[0] || {}, ln = x.links || [], th = ln.filter(function(l){ return l.rel === "preview"; })[0], md = ln.filter(function(l){ return /~medium\./.test(l.href); })[0] || ln.filter(function(l){ return /~small\./.test(l.href); })[0] || th;
      return th ? {id: d.nasa_id, t: d.title || "", d: txt(d.description || "").slice(0, 900), y: String(d.date_created || "").slice(0, 4), th: th.href, im: md ? md.href : th.href, cr: d.secondary_creator || d.center || "NASA"} : null; }).filter(Boolean).filter(function(x){ return /^https:\/\/images-assets\.nasa\.gov\//.test(x.th); });
    cset(k, r); cb(r); }); }

window.OpenApis = {can: can, hadith: hadith, bayanBook: bayanBook, define: define, defOk: defOk, books: books, where: where, salah: salah, fillSalah: fillSalah, gold: gold, bnmFx: bnmFx, fxSheet: fxSheet, elev: elev, nasa: nasa, _getJ: getJ};
})();
