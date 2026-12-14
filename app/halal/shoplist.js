/* My Ihsan 0.9.02 (owner: "make the shopping list ... read any text, or camera/upload with ai, and it fills the list, share as whatsapp,
   or to group ... a proper shopping list companion ... if wife also shared, if tick one, immediately will show both if both in same shop
   but different aisle"). The extras around the Halal › Shop list (halal/recipe.js keeps the list page itself):
   - read a list: typed or pasted text (a WhatsApp message, our own shared list) is split on the phone; a photo (handwritten too) or messy
     text goes to the AI (feature "shop"). A preview lets the person untick anything before it is added; repeats and items already on the
     list are merged ("Roti Burge" = "Roti Burger").
   - share: WhatsApp, any app, or a Groups "Grocery list" post (members tick there too).
   - live with the family: the Family link channel "shop" (same encrypted relays as the child planner and pets). Ticks, new items and
     "I'm in this aisle" reach the other phone in a few seconds while the app is open; each tick shows who ticked it.
   - usuals (things bought before), shop name, aisle, price and note per item, budget total.
   Storage: ihsan_rcp_shop (the items), ihsan_rcp_shopm {c: aisle claims, _sync}, ihsan_rcp_shophist {key: {n, c, t}}. */
(function(){ "use strict";
if(window.ShopList){ if(window.FamLink) FamLink.channel("shop", window.ShopList.def); return; }
var SKEY = "ihsan_rcp_shop", MKEY = "ihsan_rcp_shopm", HKEY = "ihsan_rcp_shophist", H = null, X = {};
function hp(){ return H || (window.FamLink && FamLink._h && FamLink._h()) || null; }
function L(a, b){ var h = hp(); return h && h.L2x ? h.L2x(a, b) : b; }
function E(s){ s = s == null ? "" : String(s); return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
function load(k, d){ try{ var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }
function save(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } }
function me(){ var f = load("ihsan_famlink", null); return (f && f.me && f.me.name) || ""; }
function uid(){ return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

// ---------------- reading a list ----------------
function norm(s){ return String(s || "").toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9À-ɏ ]+/g, " ").replace(/\s+/g, " ").trim(); }
function lev(a, b){ if(Math.abs(a.length - b.length) > 2) return 9; var p = [], i, j; for(j = 0; j <= b.length; j++) p[j] = j;
  for(i = 1; i <= a.length; i++){ var c = [i]; for(j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
function same(a, b){ a = norm(a); b = norm(b); if(!a || !b) return false; if(a === b) return true; var s = a.length < b.length ? a : b, l = a.length < b.length ? b : a;
  if(s.length >= 5 && l.indexOf(s) === 0 && l.length - s.length <= 2) return true; return s.length >= 6 && lev(a, b) <= 1; }
var SEC = /^(barang\s*(yang\s*)?(dah\s*|sudah\s*)?habis|dah habis|habis|out of stock|ran out|run out|keperluan( rumah)?|dapur|bilik air|toiletries|pasar|kedai|grocer(y|ies)|to buy|perlu beli|beli|senarai( barang| beli)?|shopping( list)?|list)\s*:?$/i;
var EMO = /^(?:[\uD83C-\uD83E][\uDC00-\uDFFF]|[☀-➿])/;
function strip(s){ var o; do { o = s; s = s.replace(/^\s*(?:[-–—•*·▪►>~]|[☐☑✅✔✓□▢■◻◼]️?|\[[ xX✓]?\]|\(\s?\)|\d{1,2}\s*[.)]|[a-z]\))\s*/, ""); } while(s !== o); return s.trim(); }
/* text → [{n, qt, sec}]: one item per line (or per comma), headings become the section, our own share format reads back */
function parseText(t){ var out = [], sec = "";
  String(t || "").replace(/\r/g, "").split("\n").forEach(function(line){ var raw = line.trim(); if(!raw) return;
    if(EMO.test(raw) && !/^[☐☑✅✔✓]/.test(raw)){ return; }
    var s = strip(raw).replace(/\s*\(halal ✓\)\s*$/i, ""); if(!s) return;
    if(/:\s*$/.test(s) || SEC.test(s)){ sec = s.replace(/:\s*$/, "").trim(); return; }
    if(/^(total|jumlah|rm\s*\d)/i.test(s) || /my ihsan/i.test(s)) return;
    s.split(/\s*[,;]\s*|\s+\+\s+/).forEach(function(p){ p = strip(p); if(!p || p.length > 80) return; var qt = "", m;
      if((m = p.match(/^(.*?)\s+[—–-]\s+(.+)$/))){ p = m[1]; qt = m[2]; }
      else if((m = p.match(/^(.*?)\s*[x×]\s*(\d+)$/i))){ p = m[1]; qt = m[2]; }
      else if((m = p.match(/^(.*?)\s+(\d+(?:[.,]\d+)?\s*(?:kg|g|gm|l|ml|liter|litre|pek|paket|packs?|biji|papan|tin|botol|bottles?|kotak|box(?:es)?|ikat|pcs|keping|bungkus|tray|dozen|dozens|ulas|batang|helai|pasang)?)$/i)) && m[1]){ p = m[1]; qt = m[2]; }
      else if((m = p.match(/^(\d+(?:[.,]\d+)?\s*(?:kg|g|gm|l|ml|pek|paket|packs?|biji|papan|tin|botol|kotak|ikat|pcs|keping|bungkus|tray|dozen|x)?)\s+(.+)$/i))){ qt = m[1].replace(/\s*x$/i, ""); p = m[2]; }
      p = p.replace(/\s+/g, " ").trim(); if(!p || !/[A-Za-zÀ-ɏ؀-ۿ一-鿿]/.test(p)) return;
      out.push({n: p.charAt(0).toUpperCase() + p.slice(1), qt: qt.trim(), sec: sec}); }); });
  return dedupe(out); }
function dedupe(l){ var out = []; l.forEach(function(x){ if(!x || !x.n) return; var hit = null; for(var i = 0; i < out.length; i++) if(same(out[i].n, x.n)){ hit = out[i]; break; }
    if(hit){ if(x.n.length > hit.n.length) hit.n = x.n; if(!hit.qt && x.qt) hit.qt = x.qt; hit.x = (hit.x || 1) + 1; } else out.push({n: x.n, qt: x.qt || "", sec: x.sec || "", ms: x.ms || "", en: x.en || "", fix: x.fix}); }); return out; }
function prompt(){ return "Read this shopping list. It may be handwritten, a photo of paper or a whiteboard, a WhatsApp message or a note, in Malay, English or both. " +
  'Return ONLY JSON: {"items":[{"n":"item name","qt":"quantity and unit as written, or empty","sec":"the heading it is under, or empty","ms":"the item in Malay","en":"the item in English"}]}. ' +
  "Rules: one entry per item, in the order written; fix obvious spelling mistakes but keep the writer's language and brand names (for example 'obat gigi' becomes 'Ubat gigi', 'Roti Burge' becomes 'Roti burger', 'Megi' becomes 'Maggi'); " +
  "a heading such as 'Barang Habis' is a section, not an item; skip crossed-out items, prices, totals, dates and greetings; list an item only once even when it is written twice. " +
  'If there is no shopping list, return {"items":[]}.'; }
function fromAI(t){ var j = null; try{ j = X.parseJson ? X.parseJson(t) : JSON.parse(String(t).replace(/^[^{]*/, "").replace(/[^}]*$/, "")); }catch(e){ j = null; }
  var it = j && (j.items || (Array.isArray(j) ? j : null)); if(!it || !it.forEach) return null;
  return dedupe(it.map(function(x){ return typeof x === "string" ? {n: x} : {n: String(x.n || x.name || x.item || "").trim(), qt: String(x.qt || x.qty || x.q || "").trim(), sec: String(x.sec || x.section || "").trim(), ms: x.ms ? cap(String(x.ms).slice(0, 60)) : "", en: x.en ? cap(String(x.en).slice(0, 60)) : "", fix: false}; })); }


// ---------------- 0.9.02 (owner: "auto translate to malay/English for selection, or if typo") ----------------
// common shop items in both languages, with typos and everyday spellings; a name that matches is corrected and gets both names.
// Words not in the list are translated word by word when every word is known (Malay puts the describing word last: "cili merah" = "red chilli").
var DICT = "telur|eggs|egg,~telor\nroti|bread|roti putih\nroti biasa|plain bread|\nroti burger|burger buns|~roti burge,burger bun\nroti gardenia|gardenia bread|\nsusu|milk|\nsusu kotak|carton milk|box milk\nsusu pekat|condensed milk|susu pekat manis\nsusu cair|evaporated milk|\nsusu tepung|milk powder|powdered milk\nmentega|butter|~buter\nmarjerin|margarine|planta\nkeju|cheese|~chese,~cheez\nkeju keping|cheese slices|cheese keping,keju hirisan,sliced cheese\ndadih|yoghurt|yogurt,~yogut\nkrim|cream|\ngula|sugar|\ngula pasir|granulated sugar|white sugar\ngula perang|brown sugar|\ngaram|salt|\ntepung gandum|wheat flour|flour,tepung\ntepung beras|rice flour|\ntepung jagung|cornflour|corn starch,cornstarch\nberas|rice|\nminyak masak|cooking oil|minyak,oil\nminyak zaitun|olive oil|\nkicap|soy sauce|kicap manis\nsos|sauce|~saos\nsos cili|chilli sauce|~saos cili\nsos tomato|ketchup|tomato sauce,~saos tomato\nsos tiram|oyster sauce|\ncuka|vinegar|\nrempah|spices|\nrempah 4 sekawan|four spices mix|rempah empat sekawan\nserbuk kari|curry powder|kari\nserbuk cili|chilli powder|cili boh\nkunyit|turmeric|\nketumbar|coriander|\njintan|cumin|\nkayu manis|cinnamon|\nbunga lawang|star anise|\ncengkih|cloves|~cengkeh\nlada hitam|black pepper|\nlada putih|white pepper|\nkaldu ayam|chicken stock|chicken cube,kiub ayam,knorr ayam\nkaldu|stock|\nsantan|coconut milk|\nteh|tea|tea bags\nkopi|coffee|~kofi\nmilo|milo|\nmadu|honey|\njem|jam|\nkaya|kaya|\nmi segera|instant noodles|mee segera\nmaggi|maggi noodles|~megi,~maggie,maggi mee\nmi|noodles|mee\nbihun|rice vermicelli|beehoon,mihun\nkuey teow|flat rice noodles|kueh teow,koay teow\nmakaroni|macaroni|~makroni\nspageti|spaghetti|~spagetti\npasta|pasta|\noat|oats|oats,oatmeal\nbijirin|cereal|cereal,koko krunch\nbiskut|biscuits|biscuit,biskit\nkacang|nuts|\nkacang tanah|peanuts|\nkacang hijau|mung beans|\nkacang panjang|long beans|\nkacang buncis|french beans|buncis\nayam|chicken|\ndaging|beef|daging lembu,meat\ndaging kisar|minced beef|daging cincang,minced meat,mince\ndaging burger|burger patties|~daging burge,burger patty,patty burger\nkambing|mutton|lamb\nikan|fish|\nikan bilis|anchovies|bilis\nudang|prawns|shrimp,shrimps\nsotong|squid|\nketam|crab|\nsosej|sausages|sausage,sosej ayam\nnugget|nuggets|~nuget,chicken nuggets\nbawang|onions|onion,bawang besar\nbawang merah|shallots|shallot,red onion\nbawang putih|garlic|\nbawang besar|big onions|bawang holland\ndaun bawang|spring onions|scallion,green onion,spring onion\nhalia|ginger|\nlengkuas|galangal|\nserai|lemongrass|serai wangi\ndaun kari|curry leaves|\ndaun pandan|pandan leaves|pandan\ndaun ketumbar|coriander leaves|cilantro\ncili|chillies|chili,chilli,cabai\ncili merah|red chillies|\ncili merah besar|big red chillies|\ncili hijau|green chillies|\ncili padi|bird's eye chillies|cili api\ncili kering|dried chillies|\ntomato|tomatoes|tomatos,~tomatto\nkentang|potatoes|potato,potatos,ubi kentang\nubi keledek|sweet potatoes|keledek,sweet potato\nlobak merah|carrots|carrot,worter,wortel,lobak\nlobak putih|radish|\nkubis|cabbage|kobis,~cabage\nkobis bunga|cauliflower|bunga kobis\nbrokoli|broccoli|~brocoli,~brokolli,~brocolli\ntimun|cucumber|timun batang\nterung|eggplant|brinjal,aubergine\nbayam|spinach|\nsawi|mustard greens|choy sum\nkangkung|water spinach|\nsalad|lettuce|salad leaves\njagung|corn|sweet corn\ncendawan|mushrooms|mushroom,cendawan butang\nkacang pis|green peas|peas\nbendi|okra|ladies fingers\nlabu|pumpkin|\nlimau|lime|limau nipis\nlimau kasturi|calamansi|\nlemon|lemon|\npisang|bananas|banana\nepal|apples|apple\noren|oranges|orange,limau manis\ntembikai|watermelon|\nbetik|papaya|\nmangga|mango|\nnanas|pineapple|~nenas\nanggur|grapes|grape\nkurma|dates|tamar\nair mineral|mineral water|water,air botol\njus|juice|jus oren\nair tin|canned drinks|soft drinks,soda\nais krim|ice cream|aiskrim\ntuna tin|canned tuna|tuna\nsardin|sardines|sardine\nsabun|soap|sabun mandi\nsabun pinggan|dish soap|dishwashing liquid,sabun basuh pinggan,sunlight\nsabun basuh baju|laundry detergent|detergent,serbuk pencuci\npelembut fabrik|fabric softener|softener\nsyampu|shampoo|~shampo\nubat gigi|toothpaste|~obat gigi,colgate\nberus gigi|toothbrush|sikat gigi,toothbrush\ntisu|tissue|tisu muka\ntisu tandas|toilet paper|toilet roll\nlampin|diapers|pampers,nappies\nplastik sampah|bin bags|beg sampah,garbage bags\nspan|sponge|\npencuci lantai|floor cleaner|\nubat nyamuk|mosquito repellent|\nbateri|batteries|battery\ngas|gas cylinder|tong gas\nair|water|".split("\n").map(function(l){ var a = l.split("|"); return [a[0], a[1], a[2] ? a[2].split(",") : []]; });
var WMAP = {}; "besar:big,kecil:small,merah:red,putih:white,hijau:green,hitam:black,kuning:yellow,segar:fresh,beku:frozen,kering:dried,keping:slices,kotak:carton,botol:bottle,tin:canned,paket:pack,biasa:plain,manis:sweet,pedas:spicy,cair:liquid,serbuk:powder,ayam:chicken,daging:beef,ikan:fish,susu:milk,roti:bread,sos:sauce,gula:sugar,minyak:oil,tepung:flour,sabun:soap,air:water,jus:juice,kacang:beans,bawang:onion,cili:chilli,daun:leaves,buah:fruit,sayur:vegetables,telur:egg,keju:cheese,mentega:butter,beras:rice,mi:noodles,kentang:potato,lobak:carrot,kubis:cabbage,timun:cucumber,tomato:tomato,udang:prawn,sotong:squid,epal:apple,pisang:banana,oren:orange,limau:lime,madu:honey,teh:tea,kopi:coffee,garam:salt,rempah:spices,kari:curry,goreng:fried,bakar:grilled,salai:smoked,organik:organic,rendah:low,lemak:fat,penuh:full,besar-besar:large".split(",").forEach(function(p){ var a = p.split(":"); WMAP[a[0]] = a[1]; });
var WREV = {}; Object.keys(WMAP).forEach(function(k){ if(!WREV[WMAP[k]]) WREV[WMAP[k]] = k; });
function cap(s){ s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
var DIDX = null;
function didx(){ if(DIDX) return DIDX; DIDX = []; DICT.forEach(function(e, i){ DIDX.push([norm(e[0]), i, "ms"], [norm(e[1]), i, "en"]); e[2].forEach(function(v){ var ty = v.charAt(0) === "~"; DIDX.push([norm(ty ? v.slice(1) : v), i, ty ? "t" : "v"]); }); }); return DIDX; }
function dfind(k){ var D = didx(), j, best = null, bd = 9; for(j = 0; j < D.length; j++) if(D[j][0] === k) return {e: DICT[D[j][1]], via: D[j][2], d: 0, f: D[j][0]};
  if(k.length < 4) return null; for(j = 0; j < D.length; j++){ var f = D[j][0]; if(Math.abs(f.length - k.length) > 2 || f.length < 4) continue; var d = lev(k, f), lim = k.length >= 8 ? 2 : 1; if(d <= lim && d < bd){ bd = d; best = {e: DICT[D[j][1]], via: D[j][2], d: d, f: f}; } }
  return best; }
function wfix(w){ if(WMAP[w] || WREV[w]) return w; if(w.length < 5) return w; var ks = Object.keys(WMAP).concat(Object.keys(WREV)); for(var i = 0; i < ks.length; i++) if(ks[i].length >= 4 && lev(w, ks[i]) <= 1) return ks[i]; return w; }
/* name → {n (typo fixed, same language as written), ms, en, fix (the old name when it was changed)} */
function tr(name){ var raw = String(name || "").trim(), k = norm(raw), o = {n: raw, ms: "", en: "", fix: ""}; if(!k) return o;
  var m = dfind(k);
  /* rename only a misspelling: a known typo becomes the proper name; a near miss becomes the word it nearly is (not a plural, not the other language) */
  if(m){ o.ms = cap(m.e[0]); o.en = cap(m.e[1]); var nn = m.via === "t" ? m.e[0] : m.d && m.f.indexOf(k) !== 0 && k.indexOf(m.f) !== 0 ? m.f : "";
    if(nn && norm(nn) !== k){ o.fix = raw; o.n = cap(nn); } return o; }
  var ws = k.split(" "), fixed = ws.map(wfix), lang = fixed.filter(function(w){ return WMAP[w]; }).length >= fixed.filter(function(w){ return WREV[w]; }).length ? "ms" : "en";
  if(fixed.join(" ") !== k){ var m2 = dfind(fixed.join(" ")); if(m2 && !m2.d){ o.fix = raw; o.ms = cap(m2.e[0]); o.en = cap(m2.e[1]); o.n = cap(m2.via === "t" ? m2.e[0] : m2.f); return o; } o.fix = raw; o.n = cap(fixed.join(" ")); }
  /* a known head ("cili merah" + "besar") or every word known */
  for(var cut = fixed.length - 1; cut >= 1; cut--){ var head = dfind(fixed.slice(0, cut).join(" ")), rest = fixed.slice(cut); if(head && !head.d && rest.every(function(w){ return WMAP[w] || WREV[w]; })){
      o.ms = cap(head.e[0] + " " + rest.map(function(w){ return WMAP[w] ? w : WREV[w]; }).join(" ")); o.en = cap(rest.map(function(w){ return WMAP[w] || w; }).reverse().join(" ") + " " + head.e[1]); return o; } }
  if(fixed.every(function(w){ return WMAP[w] || WREV[w] || /^\d/.test(w); })){
    if(lang === "ms"){ o.ms = cap(fixed.join(" ")); o.en = cap(fixed.map(function(w){ return WMAP[w] || w; }).reverse().join(" ")); }
    else { o.en = cap(fixed.join(" ")); o.ms = cap(fixed.map(function(w){ return WREV[w] || w; }).reverse().join(" ")); } }
  return o; }
/* the item's name in the chosen list language: "orig" | "ms" | "en" */
function langGet(){ var v = load("ihsan_rcp_shoplang", ""); if(v === "orig" || v === "ms" || v === "en") return v; var h = hp(); return h && h.S && h.S.lang === "en" ? "en" : "ms"; }
function langSet(v){ save("ihsan_rcp_shoplang", v); }
function shown(x, lg){ lg = lg || langGet(); if(lg === "ms" && x.ms) return x.ms; if(lg === "en" && x.en) return x.en; return x.n; }
function other(x, lg){ lg = lg || langGet(); var a = shown(x, lg), b = lg === "en" ? (x.ms || "") : lg === "ms" ? (x.en || "") : (x.en && norm(x.en) !== norm(x.n) ? x.en : x.ms || ""); if(norm(b) === norm(a)) b = norm(x.n) !== norm(a) ? x.n : ""; return b; }
/* fills ms/en on items that have none (recipes, old lists); never renames them */
function enrichAll(l){ var ch = false; l.forEach(function(x){ if(x.trd) return; var o = tr(x.n); x.trd = 1; if(o.ms || o.en){ x.ms = x.ms || o.ms; x.en = x.en || o.en; } ch = true; }); return ch; }
function missing(l){ return (l || items()).filter(function(x){ return !x.ms || !x.en; }); }
/* the AI translates what the list does not know (one call, text only) */
function aiTranslate(btn){ var h0 = hp(), l = items(), miss = missing(l); if(!miss.length) return; if(!ai()){ h0.toast(L("Hidupkan AI dahulu (Tetapan › AI).", "Turn the AI on first (Settings › AI).")); return; }
  var old = btn && btn.textContent; busy(btn, true, "⏳ " + L("Menterjemah…", "Translating…"));
  HalalAI.complete([{role: "user", content: 'Translate these shopping list items for a Malaysian family. Fix obvious spelling mistakes. Return ONLY JSON {"items":[{"i":0,"ms":"Malay name","en":"English name"}]} in the same order.\n' + miss.map(function(x, i){ return i + ". " + x.n; }).join("\n")}], 1200, L, "", "shop").then(function(r){
      busy(btn, false, old); var j = null; try{ j = X.parseJson ? X.parseJson(r && r.text) : JSON.parse(String(r && r.text).replace(/^[^{]*/, "").replace(/[^}]*$/, "")); }catch(e){} var n = 0;
      ((j && j.items) || []).forEach(function(o, k){ var x = miss[o.i != null ? +o.i : k]; if(!x || !o) return; if(o.ms) x.ms = cap(String(o.ms).slice(0, 60)); if(o.en) x.en = cap(String(o.en).slice(0, 60)); n++; });
      if(n){ var byId = {}; miss.forEach(function(x){ byId[x.id] = x; }); put(l.map(function(x){ return byId[x.id] || x; })); } h0.toast(n ? "✓ " + n + L(" diterjemah", " translated") : L("AI tidak dapat menterjemah", "The AI could not translate")); DEF.reload(); },
    function(e){ busy(btn, false, old); h0.toast("⚠️ " + ((e && e.message) || e)); }); }

// ---------------- the list ----------------
function items(){ return load(SKEY, []) || []; }
function meta(){ var m = load(MKEY, null) || {}; m.c = m.c || {}; return m; }
function changed(){ try{ if(window.FamLink && FamLink.chLinked && FamLink.chLinked("shop")){ FamLink.channel("shop", DEF); FamLink.chChanged("shop"); } }catch(e){} }
function put(l){ save(SKEY, l); changed(); }
function hist(n){ var h = load(HKEY, {}) || {}, k = norm(n); if(!k) return; var o = h[k] || {n: n, c: 0}; o.n = n; o.c++; o.t = Date.now(); h[k] = o;
  var ks = Object.keys(h); if(ks.length > 300){ ks.sort(function(a, b){ return (h[a].t || 0) - (h[b].t || 0); }); ks.slice(0, ks.length - 300).forEach(function(x){ delete h[x]; }); } save(HKEY, h); }
function onList(l, n){ for(var i = 0; i < l.length; i++) if(!l[i].d && same(l[i].n, n)) return l[i]; return null; }
function mk(x){ var t0 = tr(x.n), n = x.fix === false ? x.n : t0.n, p = X.parseIng ? X.parseIng(n) : {name: n};
  return {id: uid(), k: norm(n) + "|", n: n, ms: x.ms || t0.ms, en: x.en || t0.en, trd: 1, q: null, qt: x.qt || "", a: X.aisleOf ? X.aisleOf(n) : "sayur", d: false, r: [], h: X.halalTip ? !!X.halalTip(p) : false, by: me(), t: Date.now(), sec: x.sec || "", s: x.s || ""}; }
function addMany(list){ var l = items(), n = 0; list.forEach(function(x){ if(!x || !x.n) return; var it = mk(x), ex = onList(l, it.n); if(ex){ if(x.qt && !ex.qt && ex.q == null) ex.qt = x.qt; return; } l.push(it); hist(it.n); n++; }); put(l); return n; }
function usuals(max){ var h = load(HKEY, {}) || {}, l = items(); return Object.keys(h).map(function(k){ return h[k]; }).filter(function(o){ return o.c >= 1 && !onList(l, o.n); })
  .sort(function(a, b){ return (b.c - a.c) || ((b.t || 0) - (a.t || 0)); }).slice(0, max || 14); }
function stores(){ var s = {}; items().forEach(function(x){ if(x.s) s[x.s] = 1; }); return Object.keys(s).sort(); }
function money(v){ var n = parseFloat(String(v == null ? "" : v).replace(/[^\d.]/g, "")); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; }
function total(l){ var a = 0, b = 0; (l || items()).forEach(function(x){ var p = money(x.p); if(p == null) return; a += p; if(x.d) b += p; }); return {all: Math.round(a * 100) / 100, done: Math.round(b * 100) / 100}; }
function claim(aisle){ var m = meta(), c = m.c[aisle], nm = me() || L("Saya", "Me"); if(c && c.w === nm && Date.now() - c.t < 3 * 3600e3) delete m.c[aisle]; else m.c[aisle] = {w: nm, t: Date.now()}; save(MKEY, m); changed(); }
function claimOf(aisle){ var c = meta().c[aisle]; return c && Date.now() - c.t < 3 * 3600e3 ? c : null; }
function tick(id, on){ var l = items(); l.forEach(function(x){ if(x.id === id){ x.d = !!on; if(on){ x.db = me(); x.dt = Date.now(); } else { delete x.db; delete x.dt; } } }); put(l); }

// ---------------- Family link channel "shop" ----------------
function clean(o){ var c = {}; Object.keys(o).forEach(function(k){ if(k !== "_new") c[k] = o[k]; }); return c; }
/* Many lists (0.9.04). The open list's items stay in SKEY, so every old caller still works; the other lists keep theirs in LKEY.
   Names are the yymmdd-hhmm when made. Which list is open is per phone (cur); the lists themselves sync on the "shop" channel. */
var LKEY = "ihsan_rcp_shoplists";
function p2(n){ return (n < 10 ? "0" : "") + n; }
function stamp(t){ var d = new Date(t || Date.now()); return String(d.getFullYear()).slice(2) + p2(d.getMonth() + 1) + p2(d.getDate()) + "-" + p2(d.getHours()) + p2(d.getMinutes()); }
function byT(a, b){ return ((a.t || 0) - (b.t || 0)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); }
function lists(){ var o = load(LKEY, null);
  if(!o || !o.lists || !o.lists.length){ var l = items(), t0 = l.reduce(function(m, x){ return x.t && x.t < m ? x.t : m; }, Date.now()); o = {cur: "L0", s: (o && o.s) || "new", lists: [{id: "L0", name: stamp(t0), t: t0, u: Date.now()}]}; save(LKEY, o); }
  if(!o.lists.filter(function(x){ return x.id === o.cur; }).length){ o.cur = o.lists.slice().sort(byT).pop().id; save(LKEY, o); }
  return o; }
function lfind(o, id){ return o.lists.filter(function(x){ return x.id === id; })[0]; }
function lcur(){ var o = lists(); return lfind(o, o.cur); }
function lall(){ var o = lists(), l = items(); return o.lists.map(function(x){ var y = JSON.parse(JSON.stringify(x)); y.items = x.id === o.cur ? l : (x.items || []); return y; }); }
function lcount(x){ var l = x.items || [], d = l.filter(function(i){ return i.d; }).length; return {n: l.length, d: d}; }
function lsave(o, cl){ if(cl) save(SKEY, cl); save(LKEY, o); changed(); }
function uname(o, n){ var b = n, k = 2; while(o.lists.filter(function(x){ return x.name === n; }).length) n = b + " (" + (k++) + ")"; return n; }
function lpark(o){ var c = lfind(o, o.cur); if(c) c.items = items(); }
function lopen(o, id){ var x = lfind(o, id); if(!x) return; var l = x.items || []; delete x.items; o.cur = id; save(SKEY, l); save(LKEY, o); }
function lswitch(id){ var o = lists(); if(id === o.cur) return; lpark(o); lopen(o, id); }
function lnew(from){ var o = lists(), now = Date.now(), id = "L" + now.toString(36), src = from ? lall().filter(function(x){ return x.id === from; })[0] : null;
  lpark(o); o.lists.push({id: id, name: uname(o, stamp(now)), t: now, u: now, items: src ? src.items.map(function(i){ var j = JSON.parse(JSON.stringify(i)); j.d = false; delete j.db; delete j.dt; return j; }) : []});
  lopen(o, id); changed(); return id; }
function lrename(id, n){ n = String(n || "").replace(/\s+/g, " ").trim().slice(0, 40); if(!n) return false; var o = lists(), x = lfind(o, id); if(!x) return false; x.name = n; x.u = Date.now(); lsave(o); return true; }
function ldel(id){ var o = lists(); if(o.lists.length < 2){ o.lists[0].name = stamp(); o.lists[0].t = o.lists[0].u = Date.now(); lsave(o, []); return; }
  var was = o.cur === id; o.lists = o.lists.filter(function(x){ return x.id !== id; });
  if(was){ var nx = o.lists.slice().sort(function(a, b){ return (b.u || b.t || 0) - (a.u || a.t || 0); })[0]; lopen(o, nx.id); } else save(LKEY, o); changed(); }
function lsort(s){ var o = lists(); if(s){ o.s = s; save(LKEY, o); } s = o.s || "new"; var a = lall();
  a.sort(s === "old" ? byT : s === "az" ? function(x, y){ return String(x.name).toLowerCase() < String(y.name).toLowerCase() ? -1 : 1; } : s === "most" ? function(x, y){ return (y.items.length - x.items.length) || byT(y, x); } : function(x, y){ return byT(y, x); });
  return a; }
function listSheet(){ var h0 = hp(), o = lists(), s = o.s || "new", a = lsort();
  var SO = [["new", L("Terbaru", "Newest")], ["old", L("Terlama", "Oldest")], ["az", "A–Z"], ["most", L("Paling banyak", "Most items")]];
  var ov = h0.showSheet("📋 " + L("Senarai beli saya", "My shopping lists"), '<i data-noscan hidden></i><button class="btn gold full g3d" id="shLn">＋ ' + L("Senarai baru", "New list") + ' (' + stamp() + ')</button>' +
    '<div class="rpd" style="margin:10px 0 4px">' + SO.map(function(x){ return '<button class="chip' + (x[0] === s ? ' on' : '') + '" data-lso="' + x[0] + '">' + E(x[1]) + '</button>'; }).join("") + '</div>' +
    a.map(function(x){ var c = lcount(x), on = x.id === o.cur, left = x.items.filter(function(i){ return !i.d; }).slice(0, 4).map(function(i){ return shown(i); }).join(", ");
      return '<div class="card shLs' + (on ? ' on' : '') + '" data-lid="' + E(x.id) + '"><div class="shLh"><button class="shLo" data-lop="' + E(x.id) + '"><b>' + (on ? '📂 ' : '📋 ') + E(x.name) + '</b><span class="mut tiny">' + c.d + '/' + c.n + ' ' + L("dibeli", "bought") + (left ? ' · ' + E(left) + (x.items.length > 4 ? '…' : '') : '') + '</span></button></div>' +
        '<div class="rpd"><button class="chip" data-lrn="' + E(x.id) + '">✎ ' + L("Nama", "Rename") + '</button><button class="chip" data-ldp="' + E(x.id) + '">⧉ ' + L("Salin", "Duplicate") + '</button><button class="chip" data-ldl="' + E(x.id) + '">🗑️ ' + L("Padam", "Delete") + '</button></div></div>'; }).join(""));
  function q(sel, f){ [].slice.call(ov.querySelectorAll(sel)).forEach(function(b){ b.onclick = function(){ f(b.getAttribute(sel.slice(1, -1))); }; }); }
  function done(msg){ h0.closeOverlay(); if(msg) h0.toast(msg); DEF.reload(); }
  ov.querySelector("#shLn").onclick = function(){ lnew(); done("✓ " + lcur().name); };
  q("[data-lso]", function(v){ lsort(v); h0.closeOverlay(); listSheet(); });
  q("[data-lop]", function(v){ lswitch(v); done(""); });
  q("[data-lrn]", function(v){ var x = lfind(lists(), v), n = window.prompt(L("Nama senarai", "List name"), x ? x.name : ""); if(n != null && lrename(v, n)){ h0.closeOverlay(); listSheet(); DEF.reload(); } });
  q("[data-ldp]", function(v){ lnew(v); done("⧉ " + L("Disalin, semua belum ditanda", "Copied, all unticked")); });
  q("[data-ldl]", function(v){ var x = lfind(lists(), v); if(x && confirm(L("Padam senarai ", "Delete the list ") + x.name + "?")){ ldel(v); h0.closeOverlay(); listSheet(); DEF.reload(); } });
  return ov; }
function rk(lid, iid){ return lid === "L0" ? "i:" + iid : "i:" + lid + ":" + iid; }   /* L0 keeps the 0.9.03 ids, so an older phone still syncs the first list */
var DEF = {label: "🛒 Shopping list", open: "side:alat/halal/shop",
  get: function(){ var m = meta(); return {lists: lall(), c: m.c, _sync: m._sync}; },
  put: function(d){ var o = lists(), m = meta();
    if(d.lists){ o.lists = d.lists.map(function(x){ var y = JSON.parse(JSON.stringify(x)); y.items = y.items || []; return y; }); if(!o.lists.length) o.lists = [{id: "L0", name: stamp(), t: Date.now(), u: Date.now(), items: []}];
      if(!lfind(o, o.cur)) o.cur = o.lists.slice().sort(byT).pop().id; var c = lfind(o, o.cur), cl = c.items; delete c.items; save(SKEY, cl); save(LKEY, o); }
    else if(d.items) save(SKEY, d.items);
    m.c = d.c || {}; m._sync = d._sync; save(MKEY, m); },
  rec: function(d){ var r = {}, ls = d.lists || [{id: "L0", items: d.items || []}];
    ls.forEach(function(L0){ if(L0.name) r["L:" + L0.id] = {name: L0.name, t: L0.t || 0, u: L0.u || 0}; (L0.items || []).forEach(function(x){ if(x && x.id) r[rk(L0.id, x.id)] = clean(x); }); });
    Object.keys(d.c || {}).forEach(function(k){ r["c:" + k] = d.c[k]; }); return r; },
  from: function(r, d){ var m = {}; d.c = {}; delete d.items;
    function get(id){ return m[id] = m[id] || {id: id, items: []}; }
    Object.keys(r).forEach(function(id){ var v = JSON.parse(JSON.stringify(r[id])), x, k;
      if(id.indexOf("L:") === 0){ x = get(id.slice(2)); x.name = v.name; x.t = v.t; x.u = v.u; }
      else if(id.indexOf("i:") === 0){ k = id.slice(2).indexOf(":"); get(k < 0 ? "L0" : id.slice(2, 2 + k)).items.push(v); }
      else if(id.indexOf("c:") === 0) d.c[id.slice(2)] = v; });
    d.lists = Object.keys(m).map(function(k){ var x = m[k]; x.items.sort(byT); if(!x.name){ x.t = x.t || (x.items[0] && x.items[0].t) || Date.now(); x.name = stamp(x.t); } return x; }).sort(byT); return d; },
  desc: function(id, v, added, removed){ if(id.indexOf("i:") !== 0 || !v || removed || !added) return ""; return "🛒 " + L("Ditambah: ", "Added: ") + v.n; },
  reload: function(){ if(window.HalalRecipe && HalalRecipe.reloadShop) HalalRecipe.reloadShop(); }};
if(window.FamLink) FamLink.channel("shop", DEF);
function live(){ return !!(window.FamLink && FamLink.chLinked && FamLink.chLinked("shop")); }
function liveWith(){ var f = load("ihsan_famlink", null); return ((f && f.links) || []).filter(function(l){ return l.ch && l.ch.shop; }).map(function(l){ return l.peer || ""; }).filter(Boolean); }
function famOpen(){ if(window.ibFamLink) ibFamLink("shop"); }
function nudge(text){ if(window.FamLink && FamLink.chNudge) FamLink.chNudge("shop", text); }

// ---------------- sheets ----------------
function busy(b, on, txt){ if(!b) return; b.disabled = !!on; if(txt) b.textContent = txt; }
function preview(found, how){ var h0 = hp(), l = items();
  (found || []).forEach(function(x){ var o = tr(x.n); if(o.fix && x.fix !== false){ x.was = x.n; x.n = o.n; } x.ms = x.ms || o.ms; x.en = x.en || o.en; x.fix = false; });
  if(!found || !found.length){ h0.toast(L("Tiada barang dijumpai. Cuba gambar yang lebih jelas atau taip satu barang setiap baris.", "No items found. Try a clearer photo, or type one item per line.")); return; }
  var secs = {}, html = '<i data-noscan hidden></i><div class="mut small" style="margin-bottom:8px">' + E(how) + ' · ' + found.length + L(" barang. Nyahtanda yang tidak perlu, betulkan nama jika perlu.", " items. Untick what you don't need and fix any name.") + '</div>';
  found.forEach(function(x, i){ var ex = onList(l, x.n); if(x.sec && !secs[x.sec]){ secs[x.sec] = 1; html += '<div class="snl" style="margin:10px 2px 4px">' + E(x.sec) + '</div>'; }
    html += '<div class="shPv"><input type="checkbox" data-pv="' + i + '"' + (ex ? '' : ' checked') + '><input class="rin" data-pvn="' + i + '" value="' + E(x.n) + '"><input class="rin shPvQ" data-pvq="' + i + '" value="' + E(x.qt || "") + '" placeholder="' + L("kuantiti", "qty") + '">' +
      (ex ? '<span class="mut tiny">' + L("sudah ada", "already on") + '</span>' : x.x > 1 ? '<span class="mut tiny">×' + x.x + ' ' + L("digabung", "merged") + '</span>' : '') + '</div>' +
      (x.was || x.ms || x.en ? '<div class="shPvT mut tiny">' + (x.was ? '✎ ' + E(x.was) + ' → ' + E(x.n) + ' · ' : '') + (x.ms && x.en ? '🌐 ' + E(x.ms) + ' / ' + E(x.en) : '') + '</div>' : ''); });
  html += '<button class="btn gold full g3d" id="shPvGo" style="margin-top:10px">＋ ' + L("Masukkan ke senarai", "Add to the list") + '</button>';
  var ov = h0.showSheet("🛒 " + L("Semak sebelum masuk", "Check before adding"), html);
  ov.querySelector("#shPvGo").onclick = function(){ var pick = [];
    found.forEach(function(x, i){ var c = ov.querySelector('[data-pv="' + i + '"]'); if(!c || !c.checked) return; var n = (ov.querySelector('[data-pvn="' + i + '"]').value || "").trim(); if(!n) return; pick.push(n === x.n ? {n: n, qt: (ov.querySelector('[data-pvq="' + i + '"]').value || "").trim(), sec: x.sec, ms: x.ms, en: x.en, fix: false} : {n: n, qt: (ov.querySelector('[data-pvq="' + i + '"]').value || "").trim(), sec: x.sec, fix: false}); });
    var n = addMany(pick); h0.closeOverlay(); h0.toast("✓ " + n + L(" barang dimasukkan", n === 1 ? " item added" : " items added")); DEF.reload(); }; }
function ai(){ return window.HalalAI && (!HalalAI.ready || HalalAI.ready()); }
function readText(t, btn){ var h0 = hp(), local = parseText(t);
  if(!ai() || !t.trim()){ preview(local, L("Dibaca di telefon", "Read on the phone")); return; }
  var simple = t.split("\n").filter(function(x){ return x.trim(); }).every(function(x){ return x.length < 50; });
  if(simple && local.length){ preview(local, L("Dibaca di telefon", "Read on the phone")); return; }
  var old = btn && btn.textContent; busy(btn, true, "⏳ " + L("AI sedang membaca…", "The AI is reading…"));
  HalalAI.complete([{role: "user", content: prompt() + "\n\nTEXT:\n" + String(t).slice(0, 6000)}], 1500, L, "", "shop").then(function(r){ busy(btn, false, old); var f = fromAI(r && r.text); preview(f && f.length ? f : local, f && f.length ? "✨ AI" : L("Dibaca di telefon", "Read on the phone")); },
    function(){ busy(btn, false, old); preview(local, L("AI tiada, dibaca di telefon", "AI not available, read on the phone")); }); }
function readPhoto(btn){ var h0 = hp(), pick = window.ibPickImage; if(!pick){ h0.toast(L("Kamera tidak tersedia", "The camera is not available")); return; }
  if(!ai()){ h0.toast(L("Hidupkan AI dahulu (Tetapan › AI) untuk membaca gambar.", "Turn the AI on first (Settings › AI) to read photos.")); return; }
  pick("ask", 1600, function(u){ if(!u) return; if(window.Att) try{ Att.keep(u, {src: "shop", ai: true}); }catch(e){}
    var old = btn && btn.textContent; busy(btn, true, "⏳ " + L("AI sedang membaca…", "The AI is reading…"));
    HalalAI.complete([{role: "user", content: [{type: "text", text: prompt()}, {type: "image_url", image_url: {url: u}}]}], 1500, L, "", "shop").then(function(r){ busy(btn, false, old); preview(fromAI(r && r.text), "📷 AI"); },
      function(e){ busy(btn, false, old); h0.toast("⚠️ " + ((e && e.message) || e || L("AI gagal", "The AI failed"))); }); }); }
function textSheet(){ var h0 = hp(), ov = h0.showSheet("📝 " + L("Tampal atau taip senarai", "Paste or type a list"),
    '<div class="mut small" style="margin-bottom:6px">' + L("Satu barang setiap baris, atau tampal mesej WhatsApp. Ayat biasa pun boleh (\"belikan telur 2 papan dan roti\"); AI akan susun.", "One item per line, or paste a WhatsApp message. A plain sentence works too (\"get 2 trays of eggs and bread\"); the AI sorts it out.") + '</div>' +
    '<textarea id="shTx" class="rin" rows="8" placeholder="' + L("Telur 2 papan\nRoti\nSusu kotak", "Eggs 2 trays\nBread\nMilk") + '"></textarea><div class="btns"><button class="btn alt g3d" id="shPaste">📋 ' + L("Tampal", "Paste") + '</button><button class="btn gold g3d" id="shTxGo">✨ ' + L("Baca senarai", "Read the list") + '</button></div>');
  var ta = ov.querySelector("#shTx");
  ov.querySelector("#shPaste").onclick = function(){ var N = h0.N || {}; try{ if(N.readClipboard){ var v = N.readClipboard(); if(v) ta.value = v; return; } navigator.clipboard.readText().then(function(v){ if(v) ta.value = v; }, function(){}); }catch(e){} };
  ov.querySelector("#shTxGo").onclick = function(){ var t = ta.value; if(!t.trim()){ ta.focus(); return; } h0.closeOverlay(); setTimeout(function(){ readText(t, null); }, 60); };
  setTimeout(function(){ ta.focus(); }, 80); }
function editSheet(id){ var h0 = hp(), l = items(), x = l.filter(function(y){ return y.id === id; })[0]; if(!x) return;
  var A = X.AISLE || [], st = stores(), qt = x.qt || (x.q != null && X.qtyText ? X.qtyText(x) : "");
  var ov = h0.showSheet("✎ " + E(x.n), '<i data-noscan hidden></i><label class="small">' + L("Nama", "Name") + '</label><input id="shEn" class="rin" value="' + E(x.n) + '">' +
    '<div class="row" style="gap:8px"><div style="flex:1"><label class="small">' + L("Kuantiti", "Quantity") + '</label><input id="shEq" class="rin" value="' + E(qt) + '" placeholder="' + L("cth. 2 papan", "e.g. 2 trays") + '"></div>' +
    '<div style="flex:1"><label class="small">' + L("Harga (RM)", "Price (RM)") + '</label><input id="shEp" class="rin" inputmode="decimal" value="' + E(x.p || "") + '" placeholder="0.00"></div></div>' +
    '<label class="small">' + L("Kedai", "Shop") + '</label><input id="shEs" class="rin" list="shStores" value="' + E(x.s || "") + '" placeholder="' + L("cth. Mydin, pasar malam", "e.g. Mydin, night market") + '"><datalist id="shStores">' + st.map(function(s){ return '<option value="' + E(s) + '">'; }).join("") + '</datalist>' +
    '<label class="small">' + L("Lorong", "Aisle") + '</label><select id="shEa" class="rin">' + A.filter(function(a){ return a[0] !== "sayur0"; }).map(function(a){ return '<option value="' + a[0] + '"' + ((x.a === "sayur0" ? "sayur" : x.a) === a[0] ? ' selected' : '') + '>' + a[2] + ' ' + E(L(a[3], a[4])) + '</option>'; }).join("") + '</select>' +
    '<label class="small">' + L("Nota", "Note") + '</label><input id="shEx" class="rin" value="' + E(x.note || "") + '" placeholder="' + L("cth. jenama Adabi, yang kecil", "e.g. Adabi brand, the small one") + '">' +
    '<div class="btns" style="margin-top:10px"><button class="btn gold g3d" id="shEok">✓ ' + L("Simpan", "Save") + '</button><button class="btn alt g3d" id="shEdel">🗑️ ' + L("Buang", "Remove") + '</button></div>');
  ov.querySelector("#shEok").onclick = function(){ var l2 = items(); l2.forEach(function(y){ if(y.id !== id) return; var n = ov.querySelector("#shEn").value.trim() || y.n, q = ov.querySelector("#shEq").value.trim();
      if(n !== y.n){ var t1 = tr(n); y.n = n; y.k = norm(n) + "|"; y.ms = t1.ms; y.en = t1.en; y.trd = 1; } if(q !== qt){ y.qt = q; y.q = null; } y.p = money(ov.querySelector("#shEp").value) || ""; y.s = ov.querySelector("#shEs").value.trim(); y.a = ov.querySelector("#shEa").value; y.note = ov.querySelector("#shEx").value.trim(); y.t2 = Date.now(); });
    put(l2); h0.closeOverlay(); DEF.reload(); };
  ov.querySelector("#shEdel").onclick = function(){ put(items().filter(function(y){ return y.id !== id; })); h0.closeOverlay(); DEF.reload(); }; }
function text(l, fmt){ return fmt ? fmt() : (l || items()).filter(function(x){ return !x.d; }).map(function(x){ return "☐ " + x.n; }).join("\n"); }
function shareSheet(fmt){ var h0 = hp(), N = h0.N || {}, t = text(null, fmt), lw = liveWith();
  var ov = h0.showSheet("📤 " + L("Kongsi senarai", "Share the list"),
    '<button class="btn full g3d shWa" id="shWa">🟢 WhatsApp</button><button class="btn alt full g3d" id="shAny" style="margin-top:8px">📤 ' + L("Aplikasi lain (Telegram, SMS, e-mel)", "Another app (Telegram, SMS, email)") + '</button>' +
    '<button class="btn alt full g3d" id="shGrp" style="margin-top:8px">👥 ' + L("Ke kumpulan My Ihsan (semua boleh tanda)", "To a My Ihsan group (everyone can tick)") + '</button>' +
    '<button class="btn alt full g3d" id="shFam" style="margin-top:8px">👨‍👩‍👧 ' + (lw.length ? L("Dikongsi langsung dengan ", "Shared live with ") + E(lw.join(", ")) : L("Kongsi langsung dengan pasangan (tanda muncul di kedua-dua telefon)", "Share live with your spouse (ticks show on both phones)")) + '</button>' +
    '<button class="btn alt full g3d" id="shCopy" style="margin-top:8px">⧉ ' + L("Salin", "Copy") + '</button>');
  ov.querySelector("#shWa").onclick = function(){ if(N.shareTo) N.shareTo("com.whatsapp", t); else if(N.openUrl) N.openUrl("https://wa.me/?text=" + encodeURIComponent(t)); else window.open("https://wa.me/?text=" + encodeURIComponent(t)); };
  ov.querySelector("#shAny").onclick = function(){ if(N.shareText) N.shareText(t); else if(navigator.share) navigator.share({text: t}).catch(function(){}); else { try{ navigator.clipboard.writeText(t); }catch(e){} h0.toast(L("Disalin", "Copied")); } };
  ov.querySelector("#shCopy").onclick = function(){ try{ if(N.copyText) N.copyText(t); else navigator.clipboard.writeText(t); }catch(e){} h0.toast(L("Disalin", "Copied")); };
  ov.querySelector("#shFam").onclick = function(){ h0.closeOverlay(); famOpen(); };
  ov.querySelector("#shGrp").onclick = function(){ h0.closeOverlay(); groupSheet(); }; }
function groupSheet(){ var h0 = hp(); if(!window.ibGroupPost){ h0.toast(L("Kumpulan tidak tersedia", "Groups are not available")); return; }
  ibGroupPost(function(G, gh){ var gl = G.list(gh), left = items().filter(function(x){ return !x.d; });
    if(!left.length){ h0.toast(L("Tiada barang untuk dihantar", "Nothing to send")); return; }
    if(!gl.length){ h0.toast(L("Belum ada kumpulan. Buat satu di Alat › Kumpulan.", "No groups yet. Make one in Tools › Groups.")); return; }
    var ov = h0.showSheet("👥 " + L("Hantar ke kumpulan", "Send to a group"), '<div class="mut small" style="margin-bottom:8px">' + left.length + L(" barang dihantar sebagai Senarai barang; ahli boleh tanda apa yang sudah dibeli.", " items go as a Grocery list post; members tick what they've bought.") + '</div>' +
      gl.map(function(g){ return '<button class="btn alt full g3d" style="margin-top:6px" data-gp="' + E(g.id) + '">' + E(g.icon || "👥") + ' ' + E(g.name) + '</button>'; }).join(""));
    [].slice.call(ov.querySelectorAll("[data-gp]")).forEach(function(b){ b.onclick = function(){ var ok = G.post(gh, b.getAttribute("data-gp"), "grocery", {title: "🛒 " + L("Senarai beli", "Shopping list"), items: left.map(function(x){ return shown(x) + (x.qt ? " — " + x.qt : ""); }).slice(0, 80)});
      h0.closeOverlay(); h0.toast(ok ? "✓ " + L("Dihantar ke kumpulan", "Sent to the group") : L("Tidak dapat dihantar", "Could not send")); }; }); }); }

window.ShopList = {def: DEF, init: function(h, x){ H = h || H; X = x || X; }, parseText: parseText, fromAI: fromAI, dedupe: dedupe, same: same, norm: norm, prompt: prompt,
  addMany: addMany, tr: tr, shown: shown, other: other, langGet: langGet, langSet: langSet, enrichAll: enrichAll, missing: missing, aiTranslate: aiTranslate, usuals: usuals, hist: hist, stores: stores, total: total, money: money, claim: claim, claimOf: claimOf, tick: tick, changed: changed, live: live, liveWith: liveWith,
  famOpen: famOpen, nudge: nudge, stamp: stamp, lists: lists, lcur: lcur, lall: lall, lswitch: lswitch, lnew: lnew, lrename: lrename, ldel: ldel, lsort: lsort, listSheet: listSheet, readText: readText, readPhoto: readPhoto, textSheet: textSheet, editSheet: editSheet, shareSheet: shareSheet, groupSheet: groupSheet, preview: preview, me: me};
})();
