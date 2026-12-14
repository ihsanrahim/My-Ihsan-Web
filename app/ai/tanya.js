/* My Ihsan 0.8.85 (0.8.87: photos → Split bill / Expenses / Vehicle, choices, question ticker, tap a word to retype or say it) · Tanya Ihsan / Ask Ihsan (plan docs/plans/tanya-ihsan.md; owner: "the ai window will float above screen as a card,
   and full of animation, grow, fade, etc").
   A card grows out of the floating star button (bottom right). Chat by text or voice; common questions and commands are answered on the
   phone with no AI (prayer times, Hijri date, Iftar, next reminders, "open …", text size, theme, timers, reminders, silent mode);
   everything else goes to the AI chosen in Settings › AI (feature "ask"), with the app pages that fit the question and, only when the
   user allows it, small summaries of their own data. Every change the AI makes can be undone for 8 s and is logged (ihsan_aiacts).
   Tanya.open(mode, fromBtn) · Tanya.close() · Tanya.isOpen() · Tanya.pure = {lang, parseWhen, intent, parseActs, normAct, themeOf, pageFor, score…} (tests). ES5. */
(function(){ "use strict";
var SUR = null, photo = null, tpl = false, wsel = null, lastFix = "", tkRaf = 0, tkHold = 0;
var H = window.TYH, card = null, scrim = null, open_ = false, mode = "chat", busy = false, hist = null, undoT = 0, voice = {on: false}, panel = "";
var HK = "ihsan_tanya", SK = "ihsan_tanya_set", AK = "ihsan_aiacts", SUPPORT = "myihsan.app@gmail.com";
function L(a, b){ return H.L(a, b); }
function E(s){ return H.esc(s == null ? "" : String(s)); }
function load(k, d){ try{ var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }
function save(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
function cfg(){ var s = load(SK, {}) || {}; s.data = s.data || {}; s.may = s.may || {};
  ["pray", "rem"].forEach(function(k){ if(s.data[k] == null) s.data[k] = true; }); if(s.data.notes == null) s.data.notes = false;
  if(s.may.disp == null) s.may.disp = true; if(s.may.money == null) s.may.money = true; if(s.may.rem == null) s.may.rem = true; s.consent = s.consent || {}; return s; }
function H2(){ if(!hist) hist = (load(HK, []) || []).slice(-50); return hist; }
function keep(){ var l = H2().slice(-50), n = l.length; l.forEach(function(m, i){ if(i < n - 8 && m.th){ delete m.th; } if(m.rc && i < n - 8){ delete m.rc; delete m.bt; } }); save(HK, l); }
function pad(n){ return (n < 10 ? "0" : "") + n; }
function hm(ms){ var d = new Date(ms), h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + ":" + pad(m) + (h < 12 ? " am" : " pm"); }
function dur(ms, ms_){ var m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); m = m % 60; return ms_ ? (h ? h + " j " : "") + m + " min" : (h ? h + " h " : "") + m + " min"; }

/* ---------- language, time words, intents (pure) ---------- */
var MSW = /\b(apa|bila|pukul|jam|waktu|saya|buka|berapa|hari|ini|esok|lusa|ingatkan|minit|tulisan|besarkan|kecilkan|tema|gelap|cerah|senyap|pemasa|di\s?mana|mana|tolong|boleh|macam|bagaimana|ke|nak|tak|tidak|dan|untuk|dengan|solat|petang|pagi|malam|tengah|kejut|berbuka|puasa|hijrah|tarikh|seterusnya|lagi)\b/i;
var ENW = /^(the|what|when|where|which|who|why|how|is|are|was|my|me|to|please|open|show|can|could|do|does|i|you|it|a|an|of|for|and|with|time|today|tomorrow|set|add|make|change|remind|turn|on|off|in|at|this|that|there)$/;
// 0.8.90: a question with no clear Malay or English words ("Pos", "Yasin", "RM12 nasi") is answered in the app's own language
function appLg(){ var h = window.TYH; return h && h.S && h.S().lang === "en" ? "en" : h && h.S ? "ms" : "en"; }
function lang(t){ var w = String(t || "").toLowerCase().match(/[a-z']+/g) || [], ms = 0, en = 0; w.forEach(function(x){ if(MSW.test(x)) ms++; else if(ENW.test(x)) en++; });
  if(ms > en) return "ms"; if(en > ms) return "en"; return appLg(); }
// "pukul 5 petang", "5:30 ptg", "esok 8 pagi", "dalam 10 minit", "at 5pm", "tomorrow at 8:15", "in 20 minutes" → {t: ms, s: matched text} or null
function parseWhen(t, now){ now = now || Date.now(); var s = String(t || "").toLowerCase(), m;
  if((m = s.match(/\b(?:dalam|lagi|in)\s+(\d{1,3})\s*(minit|min|minutes?|mins?|jam|hours?|hrs?|h)\b/))) return {t: now + (+m[1]) * (/^(jam|h)/.test(m[2]) ? 3600000 : 60000), s: m[0], rel: true};
  m = s.match(/\b(?:(?:pukul|jam|pkl|at)\s*)?(\d{1,2})(?:[:.](\d{2}))?\s*(pagi|petang|ptg|malam|mlm|tengah hari|tengahari|am|pm|a\.m\.|p\.m\.)?\b/g);
  var best = null; (m || []).forEach(function(x){ var q = x.match(/(?:(pukul|jam|pkl|at)\s*)?(\d{1,2})(?:[:.](\d{2}))?\s*(pagi|petang|ptg|malam|mlm|tengah hari|tengahari|am|pm|a\.m\.|p\.m\.)?/); if(!q) return;
    if(!q[1] && !q[3] && !q[4]) return; var h = +q[2], mi = +(q[3] || 0), ap = q[4] || ""; if(h > 23 || mi > 59) return;
    if(/petang|ptg|pm|p\.m\./.test(ap) && h < 12) h += 12; else if(/malam|mlm/.test(ap) && h < 12 && h >= 6) h += 12; else if(/tengah/.test(ap) && h < 6) h += 12; else if(/pagi|am|a\.m\./.test(ap) && h === 12) h = 0;
    if(!best) best = {h: h, m: mi, s: x, ap: !!ap}; });
  if(!best) return null;
  var d = new Date(now), day = /\b(esok|tomorrow)\b/.test(s) ? 1 : /\b(lusa)\b/.test(s) ? 2 : 0, wd = wday(s);
  if(!day && wd >= 0){ day = (wd - d.getDay() + 7) % 7; if(day === 0){ var t0 = new Date(now); t0.setHours(best.h, best.m, 0, 0); if(t0.getTime() <= now) day = 7; } } d.setDate(d.getDate() + day); d.setHours(best.h, best.m, 0, 0);
  if(!day && d.getTime() <= now){ if(!best.ap && best.h < 12 && best.h + 12 < 24){ d.setHours(best.h + 12); if(d.getTime() <= now){ d.setHours(best.h); d.setDate(d.getDate() + 1); } } else d.setDate(d.getDate() + 1); }
  return {t: d.getTime(), s: best.s + (day ? "" : ""), day: day}; }
var WD = [["ahad","sunday","sun"],["isnin","monday","mon"],["selasa","tuesday","tue"],["rabu","wednesday","wed"],["khamis","thursday","thu"],["jumaat","jumuah","friday","fri"],["sabtu","saturday","sat"]];
function wday(s){ for(var i = 0; i < 7; i++){ for(var j = 0; j < WD[i].length; j++){ if(new RegExp("\\b" + WD[i][j] + "\\b").test(s)) return i; } } return -1; }
// what a message asks for, when the phone can answer it alone
function intent(t){ var s = " " + String(t || "").toLowerCase().replace(/[?!.,]/g, " ") + " ", m;
  if(/\b(besarkan|besar(kan)? (tulisan|teks|huruf)|bigger|larger|increase)\b.*\b(tulisan|teks|text|font|huruf)?/.test(s) && /(tulisan|teks|text|font|huruf|besarkan)/.test(s)) return {k: "zoom", v: 1};
  if(/\b(kecilkan|smaller|decrease|reduce)\b/.test(s) && /(tulisan|teks|text|font|huruf|kecilkan)/.test(s)) return {k: "zoom", v: -1};
  if(/\b(mod|tema|mode|theme)\s+(gelap|dark|malam|night)\b|\bdark mode\b|\bgelapkan\b/.test(s)) return {k: "dark", v: true};
  if(/\b(mod|tema|mode|theme)\s+(cerah|light|terang|siang)\b|\blight mode\b|\bcerahkan\b/.test(s)) return {k: "dark", v: false};
  if((m = s.match(/\b(?:tema|theme)\s+([a-z&]+(?:\s+[a-z&]+)?)/)) && !/^(apa|what|mana|which|ada|is|are|can|boleh|list|senarai)\b/.test(m[1])) return {k: "theme", v: m[1].trim()};
  if((m = s.match(/\b([a-z]+(?:\s+(?:gelap|cerah|dark|light))?)\s+(?:theme|mode|colou?r)\b/)) && TCOL.some(function(c){ return c[0].test(m[1]); }) && /\b(set|change|tukar|guna|use|make|jadikan|want|nak|mahu|apply|switch|tolong|please|i)\b|^\s*(?:a |an |the )?[a-z]+(?:\s+(?:gelap|cerah|dark|light))?\s+(?:theme|mode|colou?r)\s*$/.test(s)) return {k: "theme", v: m[1]};
  if((m = s.match(/\b(?:make it|jadikan|tukar(?: ke| kepada)?|change (?:it |the app |the colou?r )?to|switch to|warna)\s+([a-z]+(?:\s+(?:gelap|cerah|dark|light))?)\b/)) && TCOL.some(function(c){ return c[0].test(m[1]); })) return {k: "theme", v: m[1]};
  if(/\b(senyap|silent|diam|mute|mod masjid|jangan ganggu|do not disturb|dnd)\b/.test(s)){ var offq = /\b(matikan|off|tutup|stop|hentikan|unmute|bunyi semula)\b/.test(s); return {k: "silent", v: !offq}; }
  if(/\b(takuk|notch|notches)\b/.test(s)) return {k: "notch", v: !/\b(sembunyi|hide|tutup|buang|off|hilangkan)\b/.test(s)};
  if((m = s.match(/\b(?:pemasa|timer|countdown|kira detik)\s*(?:untuk\s*)?(\d{1,3})\s*(minit|min|minutes?|saat|sec|seconds?|jam|hours?)?/)) || (m = s.match(/\b(\d{1,3})\s*(minit|min|minute)s?\s*(?:pemasa|timer)\b/)))
    return {k: "timer", v: (+m[1]) * (/^(saat|sec)/.test(m[2] || "") ? 1 / 60 : /^(jam|hour)/.test(m[2] || "") ? 60 : 1)};
  if(/\b(kejut|bangunkan|wake me|alarm)\b/.test(s)){ var w = parseWhen(s); if(w) return {k: "alarm", t: w.t, w: w}; }
  if(/\b(ingatkan|remind|peringatan untuk|reminder to|reminder for)\b/.test(s)){ var w2 = parseWhen(s); if(w2){ var ti = s.replace(w2.s, " ").replace(/\b(isnin|selasa|rabu|khamis|jumaat|sabtu|ahad|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun)\b/g, " ").replace(/\b(ingatkan|tolong|saya|aku|untuk|supaya|pada|esok|lusa|hari ini|remind|me|to|please|at|on|tomorrow|today|reminder|for|pukul|jam|dalam|in|minit|minutes?)\b/g, " ").replace(/\s+/g, " ").trim(); return {k: "remind", t: w2.t, title: ti ? ti.charAt(0).toUpperCase() + ti.slice(1) : ""}; } }
  if(/\b(list|senarai|senaraikan|show|tunjuk|semua|all|every)\b.*\b(features?|ciri|ciri-ciri|fungsi|functions?)\b|\bwhat can (you|i|it) do\b|\b(apa|apakah) (yang )?(awak|anda|kamu|aplikasi ini|app ini) boleh( buat)?\b|\bboleh buat apa\b/.test(s)) return {k: "feat"};
  if(/\b(tetikus|mouse|papan kekunci|keyboard|kekunci & pad|touchpad)\b/.test(s)) return {k: "open", q: "kawal"};
  if(/\b(buka puasa|berbuka|iftar|bila maghrib|maghrib pukul|maghrib bila)\b/.test(s)) return {k: "iftar"};
  if(/\b(imsak|sahur)\b/.test(s) && /\b(bila|pukul|waktu|when|time)\b/.test(s)) return {k: "pray", only: "imsak"};
  if(/\b(waktu solat|prayer times?|solat seterusnya|next prayer|bila (subuh|zohor|asar|maghrib|isyak)|(subuh|zohor|asar|maghrib|isyak|zuhur|isha|fajr|asr|dhuhr) (pukul|bila|when|time)|pukul berapa (subuh|zohor|asar|maghrib|isyak)|waktu (subuh|zohor|asar|maghrib|isyak))\b/.test(s)) return {k: "pray"};
  if(/\b(hijri|hijrah|tarikh islam|islamic date|tarikh hijrah|bulan islam)\b/.test(s)) return {k: "hijri"};
  if(/\b(tarikh hari ini|hari ini hari apa|what(?:'s| is) (?:the )?date|today'?s date|what day)\b/.test(s)) return {k: "date"};
  if(/\b(pukul berapa sekarang|jam berapa sekarang|what time is it)\b/.test(s)) return {k: "time"};
  if(/\b(peringatan seterusnya|apa (yang )?seterusnya|next reminder|what'?s next|jadual saya|my schedule|agenda)\b/.test(s)) return {k: "next"};
  if(/\bayat (al )?kursi\b|\bayatul kursi\b|\bayat al-kursi\b/.test(s) && !/\b(maksud|meaning|tafsir|apa|what)\b/.test(s)) return {k: "quran", su: 2, a: 255};
  if((m = s.match(/^\s*(?:tolong\s+)?(?:buka|open|baca|read|play|pergi ke|go to)?\s*(?:surah|surat|sura)\s+(.+?)\s*$/))) return {k: "quran", q: m[1]};
  if((m = s.match(/^\s*(?:tolong\s+)?(?:buka|open|pergi ke|go to|tunjuk|show me|bawa ke|take me to)\s+(.+?)\s*$/))) return {k: "open", q: m[1]};
  if((m = s.match(/\b(?:di ?mana|mana|where is|where are|where can i find|how do i (?:open|find))\s+(.+?)\s*$/))) return {k: "where", q: m[1].replace(/\b(saya|boleh|cari|nak|the|my|in the app|dalam app|dalam aplikasi)\b/g, " ").trim()};
  return null; }
// the AI may end its reply with {"actions":[...]}; returns {text, acts}
// 0.8.87: the JSON is found by matching brackets (a receipt inside it has its own arrays). 0.8.88: models also write bare
// {"do":…} objects or a [{"do":…}] list, several of them, anywhere in the text; every one is taken out of the text and used.
function jsonAt(s, i){ var d = 0, q = false, e = false; for(var k = i; k < s.length; k++){ var c = s.charAt(k); if(q){ if(e) e = false; else if(c === "\\") e = true; else if(c === '"') q = false; continue; }
  if(c === '"') q = true; else if(c === "{" || c === "[") d++; else if(c === "}" || c === "]"){ d--; if(d === 0) return s.slice(i, k + 1); } } return null; }
// 0.8.89: models name the same action many ways ({"action":"set_theme","color":"green"}, {"type":"navigate","page":…},
// {"tool":"open","args":{…}}, {"function":{"name":…,"arguments":"{…}"}}); every shape becomes {do, …} with the app's own keys.
var DOAL = {ayah: "ayah", cite: "ayah", verse: "ayah", citeverse: "ayah", recommendverse: "ayah", open: "open", openpage: "open", navigate: "open", goto: "open", go: "open", page: "open", showpage: "open", gotopage: "open", opentool: "open", openfeature: "open",
  theme: "theme", settheme: "theme", changetheme: "theme", applytheme: "theme", color: "theme", colour: "theme", setcolor: "theme", setcolour: "theme",
  dark: "dark", darkmode: "dark", setdarkmode: "dark", nightmode: "dark", lightmode: "light",
  textsize: "textSize", settextsize: "textSize", fontsize: "textSize", setfontsize: "textSize", zoom: "textSize", font: "textSize",
  reminder: "reminder", remind: "reminder", setreminder: "reminder", addreminder: "reminder", createreminder: "reminder",
  timer: "timer", settimer: "timer", starttimer: "timer", countdown: "timer", alarm: "alarm", setalarm: "alarm",
  silent: "silent", mute: "silent", silentmode: "silent", dnd: "silent", notch: "notch", notches: "notch",
  quran: "quran", openquran: "quran", surah: "quran", opensurah: "quran", kawal: "kawal",
  expense: "expense", addexpense: "expense", logexpense: "expense", recordexpense: "expense", income: "income", addincome: "income",
  vehicle: "vehicle", car: "vehicle", fuel: "vehicle", addfuel: "vehicle", split: "split", splitbill: "split", splitreceipt: "split",
  choices: "choices", options: "choices", suggestions: "choices", followups: "choices", followup: "choices", suggest: "suggest"};
function bool(v, d){ if(v === undefined || v === null || v === "") return d; if(typeof v === "string") return !/^(false|off|no|0|disable|disabled|tidak|matikan)$/i.test(v.trim()); return !!v; }
function pick(o){ for(var i = 1; i < arguments.length; i++){ var v = o[arguments[i]]; if(v !== undefined && v !== null && v !== "") return v; } }
function normAct(x, dep){ if(!x || typeof x !== "object" || Array.isArray(x) || (dep = dep || 0) > 2) return null; var o = {}, k;
  for(k in x) if(Object.prototype.hasOwnProperty.call(x, k)) o[k] = x[k];
  if(o.function && typeof o.function === "object"){ var fn = o.function; o = {do: fn.name}; var fa = fn.arguments; if(typeof fa === "string") try{ fa = JSON.parse(fa); }catch(e){ fa = null; } for(k in fa || {}) o[k] = fa[k]; }
  var verb = pick(o, "do", "action", "type", "cmd", "command", "tool", "intent", "op");
  if(verb && typeof verb === "object") return normAct(verb, dep + 1);
  ["args", "arguments", "params", "parameters", "data", "input"].forEach(function(n){ var v = o[n]; if(typeof v === "string") try{ v = JSON.parse(v); }catch(e){ v = null; } if(v && typeof v === "object" && !Array.isArray(v)) for(var k2 in v) if(o[k2] === undefined) o[k2] = v[k2]; });
  if(!verb && typeof o.name === "string" && (o.args || o.arguments || o.parameters)) verb = o.name;
  if(typeof verb !== "string") return null; var d = DOAL[verb.toLowerCase().replace(/[^a-z]/g, "")]; if(!d) return null;
  var a = {do: d};
  if(d === "open"){ a.id = pick(o, "id", "page", "pageId", "page_id", "target", "path", "screen", "to"); a.q = pick(o, "q", "query", "label", "title", "feature", "search"); if(!a.q && typeof o.name === "string" && o.name !== verb) a.q = o.name; if(a.id && typeof a.id !== "string") a.id = String(a.id); }
  else if(d === "theme"){ a.name = String(pick(o, "name", "theme", "color", "colour", "value", "id", "style") || ""); }
  else if(d === "dark" || d === "light"){ a.do = "dark"; a.on = d === "light" ? !bool(pick(o, "on", "enabled", "enable", "value", "state"), true) : bool(pick(o, "on", "enabled", "enable", "value", "state", "dark"), true); if(/^light$/i.test(String(o.mode || o.value || ""))) a.on = false; }
  else if(d === "textSize"){ var st = pick(o, "step", "delta", "change", "value", "size", "direction"); if(typeof st === "string"){ st = /bigger|larger|up|increase|besar|\+/i.test(st) ? (parseInt(st.replace(/[^0-9-]/g, ""), 10) || 1) : /smaller|down|decrease|kecil|-/i.test(st) ? -(Math.abs(parseInt(st.replace(/[^0-9]/g, ""), 10)) || 1) : +st; } st = +st || 1; if(Math.abs(st) >= 50) st = Math.round((st - ((window.TYH && TYH.S().textZoom) || 100)) / 15); a.step = st; }
  else if(d === "reminder" || d === "alarm"){ a.title = pick(o, "title", "text", "message", "label", "note", "name", "what"); if(d === "alarm") a.label = a.title || ""; var tm = pick(o, "t", "time", "datetime", "dateTime", "at", "when", "date_time", "due");
    if(typeof tm === "string" && /^\d{1,2}:\d{2}/.test(tm) && /^\d{4}-\d{2}-\d{2}$/.test(String(o.date || ""))) tm = o.date + " " + tm;
    if(typeof tm === "number") a.t = tm < 1e11 ? tm * 1000 : tm; else if(tm){ var ms = /^\d{4}-\d{2}-\d{2}/.test(String(tm)) ? Date.parse(String(tm).replace(/^(\d{4}-\d{2}-\d{2})\s+/, "$1T")) : NaN; if(!isFinite(ms)){ var w = parseWhen(String(tm)); ms = w ? w.t : NaN; } if(isFinite(ms)) a.t = ms; } }
  else if(d === "timer"){ var mn = +pick(o, "min", "mins", "minutes", "duration") || 0; if(!mn && +o.seconds) mn = +o.seconds / 60; if(!mn && +o.hours) mn = +o.hours * 60; if(!mn && typeof o.duration === "string"){ var w2 = parseWhen("in " + o.duration); if(w2) mn = (w2.t - Date.now()) / 60000; } a.min = mn || 5; }
  else if(d === "silent" || d === "notch"){ a.on = bool(pick(o, "on", "enabled", "enable", "value", "state"), true); }
  else if(d === "ayah"){ a.su = +pick(o, "su", "surah", "chapter") || 0; a.a = +pick(o, "a", "ayah", "ayat", "verse") || 1; }   /* 0.9.02: a verse the answer recommends (a 📖 button, not an action) */
  else if(d === "quran"){ a.su = +pick(o, "su", "surah", "surah_number", "surahNumber", "chapter", "number") || 0; a.a = +pick(o, "a", "ayah", "ayat", "verse", "aya") || 1; a.q = pick(o, "q", "name", "query"); if(!a.su && typeof o.surah === "string") a.q = o.surah; }
  else if(d === "expense" || d === "income"){ a.do = "expense"; a.amount = pick(o, "amount", "amt", "value", "price", "total", "rm"); a.cat = String(pick(o, "cat", "category") || "").toLowerCase(); a.note = pick(o, "note", "description", "desc", "title", "item", "name", "memo"); a.date = pick(o, "date", "day"); a.pay = pick(o, "pay", "payment", "method"); a.type = d === "income" || /^(in|income|masuk)$/i.test(String(o.type || o.kind || "")) ? "in" : "out"; }
  else if(d === "vehicle"){ for(k in o) a[k] = o[k]; a.do = "vehicle"; a.amount = pick(o, "amount", "rm", "total", "price", "cost"); a.litres = pick(o, "litres", "liters", "l", "volume"); a.odometer = pick(o, "odometer", "odo", "km", "mileage"); a.kind = String(pick(o, "kind", "category", "cat") || (verb.toLowerCase().indexOf("fuel") >= 0 ? "fuel" : "")).toLowerCase(); }
  else if(d === "choices"){ var op = pick(o, "options", "choices", "items", "questions", "suggestions", "list"); a.options = Array.isArray(op) ? op.map(function(v){ return typeof v === "object" && v ? (v.text || v.label || v.q || "") : v; }) : []; }
  else { for(k in o) if(a[k] === undefined && k !== "action" && k !== "type") a[k] = o[k]; a.do = d; }
  return a; }
function parseActs(txt){ var s = String(txt || "").replace(/```(?:json)?/g, ""), acts = [], rc = null, doc = "", i = -1;
  var take = function(a){ a = normAct(a); if(a && acts.length < 6) acts.push(a); return !!a; };
  var k = 0; while(k < s.length){ var m = s.slice(k).search(/[\[{]/); if(m < 0) break; i = k + m; var raw = jsonAt(s, i); if(!raw){ k = i + 1; continue; } var j = null; try{ j = JSON.parse(raw); }catch(e){}
    var used = false;
    if(j && !Array.isArray(j) && typeof j === "object"){ var al = j.actions || j.action_list || j.tool_calls || (Array.isArray(j.action) ? j.action : null); if(Array.isArray(al)){ al.forEach(take); used = true; } else if(al && typeof al === "object"){ take(al); used = true; }
      if(j.receipt && typeof j.receipt === "object"){ rc = j.receipt; used = true; }
      if(typeof j.doc === "string" && FORMS[j.doc.toLowerCase()]){ doc = j.doc.toLowerCase(); used = true; } if(!al && normAct(j)){ take(j); used = true; } else if(!used && Object.keys(j).length === 0) used = true; }
    else if(Array.isArray(j) && j.length && j.every(function(x){ return !!normAct(x); })){ j.forEach(take); used = true; }
    if(used){ s = s.slice(0, i) + s.slice(i + raw.length); k = i; } else k = i + 1; }
  return {text: s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(), acts: acts, rc: rc, doc: doc}; }
function pageFor(a){ var P = H.pages(), id = /[<]/.test(String(a.id || "")) ? "" : String(a.id || ""), p = id ? P.filter(function(x){ return x.id === id; })[0] : null;
  if(!p && id) p = P.filter(function(x){ return x.id.toLowerCase() === id.toLowerCase() || norm(x.lb) === norm(id) || norm(x.where) === norm(id.replace(/\s*[›>\/]\s*/g, " › ")); })[0];
  if(!p && id){ var tail = id.split(/[\/›>]/).pop(); p = P.filter(function(x){ return x.id.split("/").pop() === tail; })[0] || find(id.replace(/[\/_\-.›>]+/g, " "))[0]; }
  if(!p && a.q) p = find(a.q)[0]; return p || null; }
// 0.8.89: "green", "gold", "blue"… are not theme names; each colour word goes to the theme that looks like it
var TCOL = [[/\b(green|hijau|forest|hutan|garden)\b/, "taman", "tamannight"], [/\b(lime|neon|teman)\b/, "teman", "temannight"], [/\b(gold|golden|emas|black|hitam|leather|kulit|luxury|mewah)\b/, "blackgold", "blackgold"], [/\b(blue|biru|navy)\b/, "waktunight", "waktunight"],
  [/\b(purple|ungu|violet|lilac)\b/, "cecair", "cecairgelap"], [/\b(pink|merah jambu|cute|comel|toy|mainan|pastel)\b/, "lembut", "lembut"], [/\b(bamboo|buluh|brown|coklat|beige|yellow|kuning|natural|kayu|wood)\b/, "buluh", "buluh"],
  [/\b(glass|kaca|frosted)\b/, "kaca", "kaca"], [/\b(colou?rful|rainbow|pelangi|liquid|cecair|gradient)\b/, "cecair", "cecairgelap"], [/\b(cream|krim|warm|orange|oren|sunset|prayer|solat)\b/, "waktu", "waktunight"], [/\b(red|merah|dim|malap)\b/, "night", "night"]];
function themeOf(q){ var s = String(q || "").toLowerCase(), id = H.themeFind(s) || (s.split(/\s+/).length > 1 ? H.themeFind(s.split(/\s+/)[0]) : ""); if(id) return id; var dk = /\b(dark|gelap|night|malam)\b/.test(s), lt = /\b(light|cerah|terang|white|putih|bright)\b/.test(s), ids = (H.themes ? H.themes() : []).map(function(t){ return t.id; });
  for(var i = 0; i < TCOL.length; i++) if(TCOL[i][0].test(s)){ var c = dk ? TCOL[i][2] : lt ? TCOL[i][1] : (H.themeFor(true) === H.S().appTheme ? TCOL[i][2] : TCOL[i][1]); if(!ids.length || ids.indexOf(c) >= 0) return c; }
  if(dk || lt) return H.themeFor(dk); return ""; }
function themeChoices(lg){ return (H.themes ? H.themes() : []).filter(function(t){ return t.id !== "night"; }).slice(0, 4).map(function(t){ return (lg === "ms" ? "Tema " + t.ms : t.en + " theme").replace(/\s*\(.*\)/, ""); }); }
// page match: words of the question against a page's label and its path
function norm(t){ return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’`]/g, "").replace(/[^a-z0-9&\s]/g, " ").replace(/\s+/g, " ").trim(); }
var SYN = {kalkulator: "calculator", penukar: "converter", matawang: "currency", kiblat: "qibla", solat: "prayer", waktu: "times", nota: "notes", tetapan: "settings", kewangan: "finance", resepi: "recipe", buku: "books", doa: "dua", zikir: "dhikr", puasa: "fasting", kalendar: "calendar", peringatan: "reminders", tema: "theme", elektrik: "electricity", pinjaman: "loan", kamera: "camera", jam: "clock", loceng: "alarm",
  haid: "period", nifas: "period", menstruation: "period", menses: "period", perniagaan: "business", niaga: "business", jual: "sell", jualan: "sell", pos: "sell", kedai: "shop", pelanggan: "customers", stok: "items", belanja: "expenses", perbelanjaan: "expenses", resit: "receipt", bil: "bills", kereta: "vehicle", kenderaan: "vehicle", minyak: "fuel",
  keluarga: "family", salasilah: "family tree", susur: "tree", anak: "kids", bayi: "baby", ibu: "mother", wanita: "women", kesihatan: "health", ubat: "medicine", senaman: "exercise", lari: "run", berjalan: "walk", tidur: "sleep", berat: "weight", makanan: "food", masak: "cook",
  sekolah: "school", belajar: "learn", ilmu: "knowledge", hafazan: "memorise", tajwid: "tajweed", hadis: "hadith", sedekah: "charity", zakat: "zakat", hutang: "debt", simpanan: "savings", pelaburan: "invest", hadiah: "gifts", perjalanan: "travel", umrah: "umrah", haji: "hajj", cuaca: "weather", kompas: "compass", masjid: "mosque", jadual: "schedule", tugasan: "tasks", jamak: "combine", qada: "qada", ganti: "makeup"};
var SYNR = {}; (function(){ for(var k in SYN) if(!SYNR[SYN[k]]) SYNR[SYN[k]] = k; })();   // the same words the other way: "period" → haid, "business" → niaga
var STOP = {the: 1, and: 1, for: 1, open: 1, buka: 1, untuk: 1, dan: 1, page: 1, halaman: 1, saya: 1, my: 1, you: 1, can: 1, apa: 1, what: 1, show: 1, tunjuk: 1};
function score(q, p){ var a = norm(q).split(" ").filter(function(w){ return w.length > 2 && !STOP[w]; }), lb = norm(p.lb), wh = norm(p.where), ids = String(p.id || "").toLowerCase().split("/"), sc = 0;
  if(!a.length) return 0; if(lb === norm(q)) sc += 10;
  a.forEach(function(w){ var w2 = SYN[w], w3 = SYNR[w], st = w.length > 5 ? w.replace(/(ers?|ing|s)$/, "") : w;
    if((" " + lb + " ").indexOf(" " + w) >= 0 || (w2 && lb.indexOf(w2) >= 0)) sc += 3; else if(wh.indexOf(w) >= 0 || (w2 && wh.indexOf(w2) >= 0) || (st !== w && wh.indexOf(st) >= 0)) sc += 1;
    // 0.8.90: page ids are Malay words ("cal/statistik/haid", "alat/niaga/pos"), so a Malay word finds the page in English too
    if(ids[ids.length - 1] === w || (w3 && ids[ids.length - 1] === w3)) sc += 4; else if(ids.indexOf(w) > 0 || (w3 && ids.indexOf(w3) > 0)) sc += 2; }); return sc; }
function find(q, n){ var P = H.pages(), r = P.map(function(p){ return {p: p, s: score(q, p)}; }).filter(function(x){ return x.s > 0; }).sort(function(a, b){ return b.s - a.s || a.p.where.length - b.p.where.length; });
  return r.slice(0, n || 1).map(function(x){ return x.p; }); }

// surah by name ("al ikhlas", "Yasin", "kahfi", "the cow"), number ("112") or "name 255" → {su, a} or null
var SALIAS = {kahfi: "kahf", yaasin: "yasin", yassin: "yasin", waqiah: "waqiah", waqiaah: "waqiah", rahman: "rahman", mulk: "mulk", fatihah: "fatihah", fatiha: "fatihah", baqarah: "baqarah", baqara: "baqarah", nas: "nas", annas: "nas", falaq: "falaq", ikhlas: "ikhlas", kafirun: "kafirun", kauthar: "kawthar", kausar: "kawthar", kautsar: "kawthar", taha: "taha", jumuah: "jumuah", jumaat: "jumuah", sajdah: "sajdah", dukhan: "dukhan", insyirah: "sharh", alamnasyrah: "sharh", nasr: "nasr", lahab: "masad", masad: "masad", asr: "asr", fil: "fil", quraisy: "quraysh", quraish: "quraysh"};
function sn(t){ return norm(t).replace(/^(?:surah|surat|sura)\s+/, "").replace(/\b(al|an|ar|as|ash|at|ad|adh|az|aal|ali)\s+/g, "").replace(/\b(al|an|ar|as|ash|at|ad|az)(?=[a-z]{3})/, "").replace(/\s+/g, ""); }
function lev1(a, b){ if(Math.abs(a.length - b.length) > 1) return false; var i = 0, j = 0, d = 0; while(i < a.length && j < b.length){ if(a.charAt(i) === b.charAt(j)){ i++; j++; continue; } if(++d > 1) return false; if(a.length > b.length) i++; else if(b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; }
function surahFind(q, list){ list = list || SUR || []; var s0 = String(q || "").toLowerCase().trim(), m = s0.match(/^(.*?)\s*(?:(?:ayat|verse|ayah|:)\s*)?(\d{1,3})$/), a = 1;
  if(m && m[1] && !/^\d+$/.test(s0)){ s0 = m[1]; a = +m[2]; } else if(/^\d{1,3}$/.test(s0)){ var n = +s0; return n >= 1 && n <= 114 ? {su: n, a: 1} : null; }
  var k = sn(s0); k = SALIAS[k] || k; if(k.length < 3) return null;
  for(var pass = 0; pass < 3; pass++){ for(var i = 0; i < list.length; i++){ var nm = sn(list[i][1]), en = norm(list[i][2]).replace(/^the\s+/, "").replace(/\s+/g, ""), en0 = norm(s0).replace(/^the\s+/, "").replace(/\s+/g, "");
      if(pass === 0 && (nm === k || en === en0)) return {su: i + 1, a: Math.max(1, Math.min(a, list[i][4] || 286))};
      if(pass === 1 && k.length >= 4 && (nm.indexOf(k) === 0 || k.indexOf(nm) === 0) && nm.length >= 3) return {su: i + 1, a: Math.max(1, Math.min(a, list[i][4] || 286))};
      if(pass === 2 && k.length >= 5 && lev1(nm, k)) return {su: i + 1, a: Math.max(1, Math.min(a, list[i][4] || 286))}; } }
  return null; }
// the app's features in short for the AI: section › page names (all of them when the question is about features)
function catalogue(full){ var P = H.pages(), g = {}, order = []; P.forEach(function(p){ var w = String(p.where || "").split(" › "), top = w[0] || p.lb; if(!g[top]){ g[top] = []; order.push(top); } if(p.lb && p.lb !== top && g[top].indexOf(p.lb) < 0) g[top].push(p.lb); });
  var out = order.map(function(t){ var l = g[t]; return "- " + t + (l.length ? ": " + l.slice(0, full ? 40 : 10).join(", ") + (!full && l.length > 10 ? ", …" : "") : ""); }).join("\n");
  return out.slice(0, full ? 6000 : 2200); }
function money2(c, cur){ return (cur || H.cur()) + " " + (Math.round(c) / 100).toFixed(2); }
function num(v){ var n = parseFloat(String(v == null ? "" : v).replace(/[^0-9.\-]/g, "")); return isFinite(n) ? n : 0; }
function ymd(d){ d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function newId(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
var XCAT = ["food","groc","trans","fuel","bills","home","phone","shop","health","edu","family","give","fun","travel","takaful","pets","other","salary","biz","gift","refund","invest","inother"];
var VKIND = ["fuel","service","tyre","parts","insurance","roadtax","toll","parking","wash","fine","doc","other"];
function rcCat(rc){ var c = String(rc && rc.cat || "").toLowerCase(); if(XCAT.indexOf(c) >= 0) return c; if(/fuel|petrol|minyak/.test(c)) return "fuel"; if(/groc|mart|dapur/.test(c)) return "groc"; if(/bill|util/.test(c)) return "bills"; if(/food|makan|restaurant|cafe/.test(c)) return "food"; return "other"; }
function isFuel(rc){ return !!rc && (rcCat(rc) === "fuel" || num(rc.litres) > 0); }

/* ---------- actions (fixed list; every change can be undone) ---------- */
function logAct(a, ok){ var l = load(AK, []) || []; l.push({t: Date.now(), a: a, ok: ok}); save(AK, l.slice(-100)); }
function act(a, lg){ var c = cfg(), S = H.S(), r = null, T2 = function(ms, en){ return lg === "ms" ? ms : lg === "en" ? en : L(ms, en); };
  var disp = function(){ if(!c.may.disp) throw new Error(T2("Tanya Ihsan tidak dibenarkan mengubah paparan (Tetapan › AI).", "Ask Ihsan may not change the display (Settings › AI).")); };
  var money = function(){ if(c.may.money === false) throw new Error(T2("Tanya Ihsan tidak dibenarkan mencatat wang (Tetapan › AI).", "Ask Ihsan may not record money (Settings › AI).")); };
  var remP = function(){ if(!c.may.rem) throw new Error(T2("Tanya Ihsan tidak dibenarkan menetapkan peringatan (Tetapan › AI).", "Ask Ihsan may not set reminders (Settings › AI).")); };
  switch(a.do){
    case "open": var p = pageFor(a); if(!p) throw new Error(T2("Halaman tidak dijumpai", "Page not found"));
      r = {msg: T2("Membuka ", "Opening ") + p.lb, open: p}; setTimeout(function(){ close(); H.openPage(p.id); }, 650); break;
    case "textSize": disp(); var z0 = S.textZoom || 100, st = Math.max(-2, Math.min(2, +a.step || 1)); H.zoom(Math.max(75, Math.min(150, z0 + st * 15)));
      r = {msg: T2("Saiz teks ", "Text size ") + (S.textZoom || 100) + "%", undo: function(){ H.zoom(z0); }}; break;
    case "dark": case "theme": disp(); var t0 = S.appTheme, id = a.do === "dark" ? H.themeFor(a.on !== false) : themeOf(a.name || ""); if(!id){ var te = new Error(T2("Tiada tema “" + a.name + "”. Pilih satu:", "There is no “" + a.name + "” theme. Pick one:")); te.ch = themeChoices(lg); throw te; }
      H.theme(id); r = {msg: T2("Tema: ", "Theme: ") + H.themeName(id), undo: function(){ H.theme(t0); }}; break;
    case "notch": disp(); var n0 = (S.notch || {}).on; H.notch(a.on !== false); r = {msg: a.on !== false ? T2("Takuk ditunjuk", "Notches shown") : T2("Takuk disembunyi", "Notches hidden"), undo: function(){ H.notch(n0 !== false); }}; break;
    case "silent": remP(); if(!H.quiet) throw new Error(T2("Mod senyap hanya dalam aplikasi Android", "Silent mode works in the Android app only")); H.quiet(a.on !== false);
      r = {msg: a.on !== false ? T2("Telefon disenyapkan", "Phone silenced") : T2("Bunyi dipulihkan", "Sound restored"), undo: function(){ H.quiet(a.on === false); }}; break;
    case "reminder": remP(); var ms = typeof a.t === "number" ? a.t : Date.parse(String(a.time || "").replace(" ", "T")); if(!ms || ms <= Date.now()) throw new Error(T2("Masa peringatan tidak sah", "The reminder time is not valid"));
      var rid = "ty" + Date.now(), ttl = String(a.title || T2("Peringatan", "Reminder")).slice(0, 80); H.xrem(rid, ms, "🔔 " + ttl, T2("Daripada Tanya Ihsan", "From Ask Ihsan"), "home", true);
      r = {msg: T2("Peringatan ", "Reminder ") + "“" + ttl + "” · " + (new Date(ms).toDateString() === new Date().toDateString() ? "" : new Date(ms).toLocaleDateString() + " ") + hm(ms), undo: function(){ H.xrem(rid, 0); }}; break;
    case "timer": remP(); var mn = Math.max(1 / 60, Math.min(600, +a.min || 5)), tid = "tyt" + Date.now(), end = Date.now() + mn * 60000;
      H.xrem(tid, end, "⏳ " + T2("Pemasa tamat", "Timer done"), Math.round(mn * 60) >= 60 ? Math.round(mn) + " min" : Math.round(mn * 60) + " s", "home", true);
      r = {msg: T2("Pemasa ", "Timer ") + (mn >= 1 ? Math.round(mn) + " min" : Math.round(mn * 60) + " s") + T2(" bermula", " started"), timer: end, undo: function(){ H.xrem(tid, 0); }}; break;
    case "alarm": remP(); if(!H.alarm) throw new Error(T2("Jam Loceng Super belum sedia", "Super Alarm is not ready"));
      var aid = H.alarm(a.t, a.label || ""); r = {msg: T2("Loceng ", "Alarm ") + hm(a.t) + (new Date(a.t).getDate() !== new Date().getDate() ? T2(" esok", " tomorrow") : ""), undo: function(){ H.alarmDel(aid); }}; break;
    case "kawal": r = {msg: T2("Membuka Kekunci & Pad", "Opening Keyboard & Pad")}; setTimeout(function(){ close(); H.openUtil("kawal"); }, 650); break;
    case "quran": var sq = a.su ? {su: Math.max(1, Math.min(114, +a.su)), a: Math.max(1, +a.a || +a.ayah || 1)} : surahFind(a.q || a.name || ""); if(!sq) throw new Error(T2("Surah tidak dijumpai", "Surah not found"));
      var snm = SUR && SUR[sq.su - 1] ? SUR[sq.su - 1][1] : T2("Surah ", "Surah ") + sq.su; r = {msg: T2("Membuka ", "Opening ") + snm + (sq.a > 1 ? " : " + sq.a : ""), surah: sq}; setTimeout(function(){ close(); H.quran(sq.su, sq.a); }, 650); break;
    case "expense": money(); var xd = load("ihsan_expense", null) || {}; xd.tx = xd.tx || []; var amt = Math.round(num(a.amount) * 100); if(!(amt > 0)) throw new Error(T2("Jumlah tidak sah", "The amount is not valid"));
      var xc = XCAT.indexOf(a.cat) >= 0 ? a.cat : "other", typ = a.type === "in" || XCAT.indexOf(xc) >= 17 ? "in" : "out", xid = newId();
      xd.tx.push({id: xid, t: typ, amt: amt, cat: xc, note: String(a.note || "").slice(0, 80), pay: ["cash","card","ewallet","bank"].indexOf(a.pay) >= 0 ? a.pay : "card", date: /^\d{4}-\d{2}-\d{2}$/.test(a.date || "") ? a.date : ymd(), src: "ai"}); save("ihsan_expense", xd);
      r = {msg: (typ === "in" ? T2("Wang masuk ", "Money in ") : T2("Belanja ", "Expense ")) + money2(amt, xd.cur) + (a.note ? " · " + String(a.note).slice(0, 40) : ""), open: find("belanja expense tracker")[0] || null,
        undo: function(){ var d2 = load("ihsan_expense", null) || {}; d2.tx = (d2.tx || []).filter(function(x){ return x.id !== xid; }); save("ihsan_expense", d2); }}; break;
    case "vehicle": money(); var vd = load("ihsan_car", null) || {cars: []}, cars = vd.cars || []; if(!cars.length) throw new Error(T2("Tambah kenderaan dahulu dalam Perjalanan › Kenderaan", "Add your vehicle first in Travel › Vehicle"));
      var plate = String(a.plate || "").replace(/\s+/g, "").toUpperCase(), car = cars.filter(function(c0){ return plate && String(c0.plate || "").replace(/\s+/g, "").toUpperCase() === plate; })[0] || cars[0];
      var vk = VKIND.indexOf(a.kind) >= 0 ? a.kind : (num(a.litres) > 0 ? "fuel" : "other"), vid = newId(), dt = /^\d{4}-\d{2}-\d{2}$/.test(a.date || "") ? a.date : ymd(), e = {id: vid, d: dt, rm: Math.round(num(a.amount) * 100) / 100, note: String(a.note || "").slice(0, 80), att: [], ai: 1};
      if(vk === "fuel"){ e.l = num(a.litres); e.odo = num(a.odometer); e.st = String(a.place || "").slice(0, 40); car.fuel = car.fuel || []; car.fuel.push(e); }
      else if(vk === "service"){ e.t = String(a.title || T2("Servis", "Service")).slice(0, 60); e.odo = num(a.odometer); e.ws = String(a.place || "").slice(0, 40); car.svc = car.svc || []; car.svc.push(e); }
      else { e.k = vk; e.t = String(a.title || vk).slice(0, 60); car.rc = car.rc || []; car.rc.push(e); }
      if(e.odo > (+car.odo || 0)) car.odo = e.odo; save("ihsan_car", vd);
      if(a.pic && window.Att && Att.keep) try{ Att.keep(a.pic, {src: "vehicle:rc"}).then(function(id){ if(!id) return; var d3 = load("ihsan_car", null); (d3 && d3.cars || []).forEach(function(c3){ [c3.fuel, c3.svc, c3.rc].forEach(function(l3){ (l3 || []).forEach(function(x3){ if(x3.id === vid){ x3.att = x3.att || []; x3.att.push(id); } }); }); }); save("ihsan_car", d3); }); }catch(x){}
      r = {msg: (car.n || car.plate || T2("Kenderaan", "Vehicle")) + ": " + (vk === "fuel" ? "⛽ " : vk === "service" ? "🔧 " : "🧾 ") + money2(e.rm * 100) + (e.l ? " · " + e.l + " L" : ""), open: find("vehicle kenderaan")[0] || null,
        undo: function(){ var d4 = load("ihsan_car", null); (d4 && d4.cars || []).forEach(function(c4){ ["fuel","svc","rc"].forEach(function(k4){ c4[k4] = (c4[k4] || []).filter(function(x4){ return x4.id !== vid; }); }); }); save("ihsan_car", d4); }}; break;
    case "split": money(); var rc = a.rc || {}, its = (rc.items || []).map(function(x){ return {n: String(x.name || "?").slice(0, 60), q: Math.max(1, Math.round(+x.qty || 1)), p: Math.round(num(x.amount) * 100), all: true, who: []}; }).filter(function(x){ return x.p !== 0; });
      if(!its.length && num(rc.total) > 0) its = [{n: String(rc.shop || T2("Jumlah", "Total")), q: 1, p: Math.round(num(rc.total) * 100), all: true, who: []}];
      if(!its.length) throw new Error(T2("Tiada item pada resit", "No items on the receipt"));
      var np = Math.max(2, Math.min(20, Math.round(+a.people || (a.names || []).length || 2))), ppl = []; for(var pi = 0; pi < np; pi++) ppl.push(String((a.names || [])[pi] || (pi === 0 ? T2("Saya", "Me") : T2("Orang ", "Person ") + (pi + 1))).slice(0, 20));
      var R = {id: newId(), t: Date.now(), u: Date.now(), shop: String(rc.shop || "").slice(0, 60), cur: String(rc.currency || H.cur() || "RM").slice(0, 4), items: its, ch: (rc.charges || []).map(function(x){ return {n: String(x.name || "").slice(0, 40), a: Math.round(num(x.amount) * 100)}; }).filter(function(x){ return x.a !== 0; }),
        total: num(rc.total) > 0 ? Math.round(num(rc.total) * 100) : null, ppl: ppl, mode: "prop", by: "Tanya Ihsan", thumb: a.thumb || ""};
      R.sum = R.total || its.reduce(function(s1, x){ return s1 + x.p; }, 0); save("ihsan_receipt", R); var gl = load("ihsan_receipts", []) || []; gl.unshift(R); save("ihsan_receipts", gl.slice(0, 60));
      r = {msg: T2("Resit dibahagi ", "Receipt split ") + np + T2(" orang · ", " ways · ") + money2(R.sum, R.cur), undo: function(){ save("ihsan_receipts", (load("ihsan_receipts", []) || []).filter(function(x){ return x.id !== R.id; })); }};
      setTimeout(function(){ close(); H.openReceipt(R.id); }, 900); break;
    default: throw new Error(T2("Tindakan tidak dibenarkan", "That action is not allowed"));   // send, delete, share, payments: never from the AI
  }
  logAct(a, true); return r; }

/* ---------- 0.8.95 (owner: "ask must always provide a button to execute, not immediate"): every action waits on a card with ✔ Save / ✕ Cancel ---------- */
var YES = /^(ya|yes|ok|okay|okey|boleh|simpan|save|teruskan|go|do it|ya,? buat( sekarang)?|yes,? do it|buat|confirm|sahkan)[.!]*$/i;
function aname(a, lg){ var T2 = function(ms, en){ return lg === "ms" ? ms : lg === "en" ? en : L(ms, en); }, d = a.do;
  if(d === "textSize") return "🔠 " + T2("Saiz teks ", "Text size ") + ((+a.step || 1) > 0 ? "+" : "") + (+a.step || 1);
  if(d === "dark") return (a.on !== false ? "🌙 " + T2("Tema gelap", "Dark theme") : "☀️ " + T2("Tema cerah", "Light theme"));
  if(d === "theme") return "🎨 " + T2("Tema: ", "Theme: ") + String(a.name || "");
  if(d === "notch") return "◐ " + (a.on !== false ? T2("Tunjuk takuk", "Show the notches") : T2("Sembunyi takuk", "Hide the notches"));
  if(d === "silent") return (a.on !== false ? "🔕 " + T2("Senyapkan telefon", "Silence the phone") : "🔔 " + T2("Pulihkan bunyi", "Sound back on"));
  if(d === "reminder"){ var ms = typeof a.t === "number" ? a.t : Date.parse(String(a.time || "").replace(" ", "T")); return "🔔 " + T2("Peringatan ", "Reminder ") + "“" + String(a.title || T2("Peringatan", "Reminder")).slice(0, 80) + "”" + (ms ? " · " + new Date(ms).toLocaleString(lg === "ms" ? "ms-MY" : "en-GB", {weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit"}) : ""); }
  if(d === "timer"){ var mn = +a.min || 5; return "⏳ " + T2("Pemasa ", "Timer ") + (mn >= 1 ? Math.round(mn) + " min" : Math.round(mn * 60) + " s"); }
  if(d === "alarm") return "⏰ " + T2("Loceng ", "Alarm ") + (a.t ? hm(a.t) : "") + (a.label ? " · " + String(a.label).slice(0, 40) : "");
  if(d === "quran"){ var sq = a.su ? {su: +a.su, a: +a.a || 1} : surahFind(a.q || a.name || ""); return "📖 " + T2("Buka ", "Open ") + (sq && SUR && SUR[sq.su - 1] ? SUR[sq.su - 1][1] + (sq.a > 1 ? " : " + sq.a : "") : T2("surah", "the surah")); }
  if(d === "kawal") return "⌨️ " + T2("Buka Kekunci & Pad", "Open Keyboard & Pad");
  if(d === "open"){ var p = pageFor(a); return "↗ " + T2("Buka ", "Open ") + (p ? p.lb : ""); }
  if(d === "expense"){ var amt = Math.round(num(a.amount) * 100), inn = a.type === "in" || XCAT.indexOf(a.cat) >= 17; return (inn ? "💰 " + T2("Wang masuk ", "Money in ") : "🧾 " + T2("Belanja ", "Expense ")) + money2(amt) + (a.note ? " · " + String(a.note).slice(0, 40) : "") + (a.cat ? " · " + a.cat : "") + (a.date ? " · " + a.date : ""); }
  if(d === "vehicle") return (a.kind === "fuel" || num(a.litres) > 0 ? "⛽ " : a.kind === "service" ? "🔧 " : "🚗 ") + T2("Kenderaan: ", "Vehicle: ") + (a.kind || "") + (num(a.amount) ? " · " + money2(Math.round(num(a.amount) * 100)) : "") + (num(a.litres) ? " · " + num(a.litres) + " L" : "") + (num(a.odometer) ? " · " + num(a.odometer) + " km" : "");
  if(d === "split") return "🧾 " + T2("Bahagi resit ", "Split the receipt ") + Math.max(2, Math.round(+a.people || (a.names || []).length || 2)) + T2(" orang", " ways") + (a.rc && a.rc.shop ? " · " + String(a.rc.shop).slice(0, 40) : "");
  return String(d); }
// keeps one card of actions on the message; nothing is changed until ✔ Save
function pendOn(m, a, lg){ (m.pa = m.pa || []).push(a); (m.pl = m.pl || []).push(aname(a, lg)); }
function lastPend(){ var h = H2(); for(var i = h.length - 1; i >= 0; i--){ if(h[i].r === "u") continue; return h[i].pa && !h[i].ps ? i : -1; } return -1; }
function runPend(i, how){ var m = H2()[i]; if(!m || !m.pa || m.ps) return; var lg = lang(m.t), undos = [], out = [], timer = 0, fail = false;
  if(how === "x"){ m.ps = "x"; keep(); redraw(i); H.toast(L("Dibatalkan", "Cancelled")); return; }
  for(var k = 0; k < m.pa.length; k++){ try{ var r = act(m.pa[k], lg); out.push("✓ " + r.msg); if(r.undo) undos.push(r.undo); if(r.timer) timer = r.timer; }
    catch(x){ out.push((x.ch ? "" : "⚠️ ") + (x.message || x)); if(x.ch) m.ch = x.ch; logAct(m.pa[k], false); fail = true; break; } }   // a run of actions stops at the first failure
  m.ps = fail && !undos.length ? "f" : "s"; m.pr = out; if(timer) m.timer = timer; keep(); redraw(i);
  if(undos.length) showUndo({msg: out.filter(function(x){ return /^✓ /.test(x); }).map(function(x){ return x.slice(2); }).join(" · "), undo: function(){ undos.slice().reverse().forEach(function(f){ try{ f(); }catch(e){} }); }});
  if(mode === "voice" && card) vt("tyVr", out.join("\n")); tick(); }
function redraw(i){ if(!card) return; var el = card.querySelector('.tyM[data-i="' + i + '"]'); if(!el) return; var w = document.createElement("div"); w.innerHTML = msgHtml(H2()[i], i, false); el.parentNode.replaceChild(w.firstChild, el); scroll(); }
function pendHtml(m, i){ if(!m.pa || !m.pa.length) return "";
  var st = m.ps === "s" ? "saved" : m.ps === "x" ? "cancelled" : m.ps === "f" ? "failed" : "";
  return '<div class="tyPend' + (st ? " " + st : "") + '"><div class="tyPh2">' + E(st === "saved" ? L("Disimpan", "Saved") : st === "cancelled" ? L("Dibatalkan", "Cancelled") : st === "failed" ? L("Tidak berjaya", "Didn't work") : L("Sahkan untuk buat:", "Confirm to do:")) + '</div>' +
    '<ul>' + (m.pr && m.pr.length ? m.pr : m.pl || []).map(function(x){ return '<li>' + E(x) + '</li>'; }).join("") + '</ul>' +
    (st ? '' : '<div class="tyPbt"><button class="tyPs" data-typ="' + i + ':s">✔ ' + E(m.pa.length === 1 && /^(open|quran|kawal)$/.test(m.pa[0].do) ? L("Buka", "Open") : L("Simpan", "Save")) + '</button><button class="tyPx" data-typ="' + i + ':x">✕ ' + E(L("Batal", "Cancel")) + '</button></div>') + '</div>'; }

/* ---------- 0.8.97 (owner, batch 3): a photo in Ask → what it is → "Open in <form>" uses that form's own scan ----------
   kind: [icon, BM, EN, page id, buttons tapped in order on that page, the button to tap (BM, EN) when they are not there] */
var FORMS = {
  receipt: ["🧾", "Resit", "Receipt", "fin/belanja", ["#exScan", '[data-sm="gallery"]'], "📷 Imbas resit", "📷 Scan receipt"],
  statement: ["🏦", "Penyata bank", "Bank statement", "fin/belanja", ["#exStmt", "#exPh"], "Penyata › 📷 Ambil gambar", "Statement › 📷 Take photos"],
  bizexp: ["🏪", "Belanja niaga", "Business expense", "alat/niaga/exp", ["#exScan", '[data-ph="gallery"]'], "📷 Imbas resit", "📷 Scan receipt"],
  vehicle: ["🚗", "Dokumen kenderaan", "Vehicle document", "alat/keluarga/kereta", [], "✨ Isi dari gambar geran / cukai jalan", "✨ Fill from the grant / road tax photo"],
  timetable: ["🗓", "Jadual waktu kelas", "Class timetable", "learn/sekolah", [], "anak › Menu › 📷 Imbas jadual waktu", "your child › Menu › 📷 Scan the timetable"],
  takwim: ["📅", "Takwim sekolah", "School takwim", "learn/sekolah", [], "anak › Menu › 📷 Imbas takwim", "your child › Menu › 📷 Scan the takwim"],
  poster: ["📣", "Poster atau notis sekolah", "School poster or notice", "learn/sekolah", [], "anak › Menu › 📷", "your child › Menu › 📷"],
  halal: ["🏷", "Label ramuan", "Ingredient label", "alat/halal/check", ['[data-hact="cam"]'], "📷 Ambil gambar ramuan", "📷 Photo the ingredients"],
  meal: ["🍽", "Hidangan (kalori)", "A meal (calories)", "alat/halal/kal", ['[data-ak="meal"]'], "📷 Gambar hidangan", "📷 Photo of a meal"],
  recipe: ["🍲", "Resepi", "Recipe", "alat/halal/list", [], "＋ › 📷 gambar resepi", "＋ › 📷 recipe photo"],
  book: ["📖", "Muka surat buku", "Book pages", "learn/buku", ['[data-bk="imgs"]'], "🖼 Gambar ke PDF", "🖼 Pictures to PDF"],
  document: ["📄", "Dokumen atau borang", "Document or form", "alat/nota/dokumen", [], "📷 Gambar", "📷 Photo"],
  trip: ["✈️", "Tempahan perjalanan", "Travel booking", "cal/trip", ['[data-k="fshot"]'], "📷 Tangkapan skrin", "📷 Screenshot"],
  meeting: ["👥", "Mesyuarat", "Meeting", "cal/mesyuarat/list", [], "📷", "📷"],
  pet: ["🐾", "Rekod haiwan peliharaan", "Pet record", "alat/keluarga/pets", ["#ptScan"], "📷 Imbas kad vaksin atau resit klinik", "📷 Scan the vaccine card or clinic receipt"],
  /* 0.8.98 (batch 4): the form opens and "✨ Fill from photo" (ai/aiscan.js) reads the same photo. "~" steps match a button by its words. */
  warranty: ["🧾", "Kad waranti", "Warranty card", "fin/waranti", ["~^＋", ".aiScanB"], "＋ › ✨ Isi dari gambar", "＋ › ✨ Fill from photo"],
  taxrelief: ["🏛", "Resit pelepasan cukai", "Tax relief receipt", "fin/cukai", ["~Tuntutan|Claim", ".aiScanB"], "＋ Tuntutan › ✨ Isi dari gambar", "＋ Claim › ✨ Fill from photo"],
  debt: ["📒", "Nota hutang", "Debt note", "fin/hutang", ["~Tambah hutang|Add a debt", ".aiScanB"], "＋ Tambah hutang › ✨", "＋ Add a debt › ✨"],
  bill: ["📆", "Bil atau komitmen bulanan", "Bill or monthly commitment", "fin/komitmen", ["~Tambah komitmen|Add a commitment", ".aiScanB"], "＋ Tambah komitmen › ✨", "＋ Add a commitment › ✨"],
  zakat: ["🪙", "Resit zakat", "Zakat receipt", "fin/zakat", ["~Rekod bayaran zakat|Record a zakat payment", ".aiScanB"], "＋ Rekod bayaran zakat › ✨", "＋ Record a zakat payment › ✨"],
  asset: ["📜", "Dokumen harta", "Asset document", "fin/wasiat", ["~^＋", ".aiScanB"], "＋ Harta › ✨", "＋ Asset › ✨"],
  bizcard: ["📇", "Kad nama", "Business card", "alat/niaga/people", ["~^＋ (Pelanggan|Customer)", ".aiScanB"], "＋ Pelanggan › ✨", "＋ Customer › ✨"],
  priceitem: ["🏷", "Senarai harga atau label barang", "Price list or item label", "alat/niaga/item", ["~^＋ (Barang|Item)", ".aiScanB"], "＋ Barang › ✨", "＋ Item › ✨"],
  meds: ["💊", "Preskripsi atau label ubat", "Prescription or medicine label", "alat/keluarga/ubat", [".aiScanB"], "Ubat saya › ✨ Isi dari gambar", "My meds › ✨ Fill from photo"],
  vitals: ["🩺", "Bacaan tekanan darah atau gula", "Blood pressure or sugar reading", "cal/senaman/health", [".aiScanB"], "Tekanan darah › ✨", "Blood pressure › ✨"],
  care: ["🏥", "Kad hospital atau rawatan", "Hospital or clinic card", "alat/keluarga/care", ["~(Orang|People)$", "~Tambah orang|Add a person", ".aiScanB"], "＋ Tambah orang › ✨", "＋ Add a person › ✨"],
  baby: ["👶", "Buku rekod bayi", "Baby record book", "alat/keluarga/baby", ["~^＋ (Anak|Child)", ".aiScanB"], "＋ Anak › ✨", "＋ Child › ✨"],
  invite: ["💌", "Kad jemputan atau temujanji", "Invitation or appointment card", "cal/bulan/fam", [".aiScanB"], "Acara keluarga › ✨", "Family event › ✨"],
  workout: ["🏃", "Skrin jam atau mesin gim", "Watch or gym machine screen", "cal/senaman/track", ["~Tambah aktiviti|Add an activity", ".aiScanB"], "＋ Tambah aktiviti › ✨", "＋ Add an activity › ✨"],
  id: ["🪪", "IC, pasport atau visa", "IC, passport or visa", "", [], "", ""],
  other: ["🖼", "Gambar", "Photo", "", [], "", ""]};
function formHtml(m, i){ var F = m.doc && FORMS[m.doc]; if(!F || m.r === "u") return "";
  if(m.doc === "id") return '<div class="tyForm"><span>' + F[0] + ' ' + E(L(F[1], F[2])) + '</span><small>' + E(L("Halaman pengenalan. Ia disimpan dalam Gambar (telefon ini dan Drive anda) sahaja. Elakkan menghantar IC, pasport atau visa kepada AI.", "An ID page. It is kept in Photos (this phone and your Drive) only. Avoid sending IC, passport or visa pages to the AI.")) + '</small></div>';
  if(!F[3] || !m.att) return "";
  return '<div class="tyForm"><span>' + F[0] + ' ' + E(L("Ini nampaknya: ", "This looks like: ") + L(F[1], F[2])) + '</span><button class="tyFormB" data-tyf="' + i + '">↗ ' + E(L("Buka dalam borang", "Open in the form")) + '</button></div>'; }
function formEl(sel){ if(sel.charAt(0) !== "~") return document.querySelector(sel); var re = new RegExp(sel.slice(1), "i");
  return [].slice.call(document.querySelectorAll("#view button, #overlay button")).filter(function(b){ return b.offsetParent !== null && re.test(String(b.textContent).trim()); })[0] || null; }
function openForm(i){ var m = H2()[i], F = m && FORMS[m.doc]; if(!F || !F[3] || !m.att || !window.Att) return;
  Att.get(m.att).then(function(d){ if(!d){ H.toast(L("Gambar tiada lagi di telefon ini", "The photo is no longer on this phone")); return; }
    if(window.ibHand) window.ibHand(d); close(); setTimeout(function(){ H.openPage(F[3]); var k = 0, miss = false;
      var step = function(){ if(k >= F[4].length){ if(miss || !F[4].length) H.toast(L("Tekan ", "Tap ") + L(F[5], F[6]) + L(": gambar dari Tanya Ihsan akan digunakan.", ": the photo from Ask Ihsan is used.")); return; }
        var sel = F[4][k++], t0 = Date.now(), wait = function(){ var el = formEl(sel); if(el){ el.click(); setTimeout(step, 650); } else if(Date.now() - t0 < 1600) setTimeout(wait, 150); else { miss = true; k = F[4].length; step(); } }; wait(); };
      setTimeout(step, 900); }, 320); }); }

/* ---------- answers on the phone ---------- */
function local(q){ var it = intent(q); if(!it) return null; var lg = lang(q), T2 = function(ms, en){ return lg === "ms" ? ms : en; }, r;
  try{
    if(it.k === "pray"){ var p = H.prayers(); if(!p) return null; var l = p.list.filter(function(x){ return it.only ? x.k === it.only : x.k !== "imsak" && x.k !== "syuruk"; });
      return {t: (it.only ? "" : T2("Waktu solat hari ini", "Prayer times today") + (p.town ? " (" + p.town + ")" : "") + ":\n") + l.map(function(x){ return "• " + (lg === "ms" ? x.n : x.ne) + "  " + x.hm; }).join("\n") +
        (p.next ? "\n\n" + T2("Seterusnya: ", "Next: ") + (lg === "ms" ? p.next.n : p.next.ne) + T2(" dalam ", " in ") + dur(p.next.t - Date.now(), lg === "ms") : ""), open: find("waktu solat prayer times")[0] || null}; }
    if(it.k === "iftar"){ var pp = H.prayers(); if(!pp) return null; var mg = pp.list.filter(function(x){ return x.k === "maghrib"; })[0]; if(!mg) return null; var left = mg.t - Date.now();
      return {t: left > 0 ? T2("Berbuka (Maghrib) pukul ", "Iftar (Maghrib) is at ") + mg.hm + T2(", lagi ", ", in ") + dur(left, lg === "ms") + "." : T2("Maghrib hari ini sudah masuk pukul ", "Maghrib today was at ") + mg.hm + "."}; }
    if(it.k === "hijri") return {t: T2("Hari ini ", "Today is ") + H.hijri() + "."};
    if(it.k === "date") return {t: new Date().toLocaleDateString(lg === "ms" ? "ms-MY" : "en-GB", {weekday: "long", day: "numeric", month: "long", year: "numeric"}) + " · " + H.hijri()};
    if(it.k === "time") return {t: T2("Sekarang pukul ", "It is ") + hm(Date.now()) + "."};
    if(it.k === "next"){ var nx = H.next(); return {t: nx.length ? T2("Seterusnya:", "Coming up:") + "\n" + nx.map(function(x){ return "• " + (x.ic || "") + " " + x.n + " · " + hm(x.t) + (new Date(x.t).toDateString() !== new Date().toDateString() ? " (" + new Date(x.t).toLocaleDateString() + ")" : ""); }).join("\n") : T2("Tiada peringatan akan datang.", "Nothing coming up.")}; }
    if(it.k === "feat"){ var P = H.pages(), g = {}, order = []; P.forEach(function(p){ var w = String(p.where || "").split(" › "), top = w[0] || p.lb; if(!g[top]){ g[top] = []; order.push(top); } var sub = w[1] || ""; if(sub && sub !== top && g[top].indexOf(sub) < 0) g[top].push(sub); });
      return {t: T2("My Ihsan ada " + P.length + " halaman. Bahagian utama:", "My Ihsan has " + P.length + " pages. The main parts:") + "\n" + order.slice(0, 14).map(function(t){ return "• " + t + (g[t].length ? ": " + g[t].slice(0, 6).join(", ") + (g[t].length > 6 ? "…" : "") : ""); }).join("\n") +
        "\n\n" + T2("Saya juga boleh: tetapkan peringatan & loceng, buka surah, catat belanja, bahagi resit dari gambar, simpan isi minyak kereta, ubah tema dan saiz tulisan, dan jawab soalan umum.", "I can also set reminders and alarms, open any surah, log expenses, split a receipt from a photo, save car fill-ups, change the theme and text size, and answer general questions."),
        ch: [T2("Bahagi resit dari gambar", "Split a receipt from a photo"), T2("Apa ada dalam Suite?", "What is in Suite?"), T2("Ingatkan saya Al-Kahf Jumaat 9 malam", "Remind me Al-Kahf Friday 9pm")]}; }
    if(it.k === "quran"){ var sq = it.su ? {su: it.su, a: it.a || 1} : surahFind(it.q); if(!sq) return SUR ? {t: T2("Surah itu tidak dijumpai. Cuba nama lain, contoh “Surah Yasin” atau “Surah 36”.", "I couldn't find that surah. Try another spelling, e.g. “Surah Yasin” or “Surah 36”.")} : null;
      return {t: T2("Sedia untuk dibuka:", "Ready to open:"), pa: [{do: "quran", su: sq.su, a: sq.a}]}; }
    if(it.k === "open" && it.q !== "kawal"){ var sq2 = surahFind(it.q); if(sq2 && !find(it.q, 1).filter(function(p){ return norm(p.lb) === norm(it.q); }).length){ return {t: T2("Sedia untuk dibuka:", "Ready to open:"), pa: [{do: "quran", su: sq2.su, a: sq2.a}]}; } }
    if(it.k === "where" || (it.k === "open" && it.q !== "kawal")){ var f = find(it.q, 3); if(!f.length) return null;
      if(it.k === "open") return {t: T2("Ini halamannya: ", "Here it is: ") + f[0].where, open: f[0], more: f.slice(1, 2)};
      return {t: T2("Ada di: ", "It is in: ") + f[0].where, open: f[0], more: f.slice(1)}; }
    if(it.k === "open" && it.q === "kawal") return {t: T2("Sedia untuk dibuka:", "Ready to open:"), pa: [{do: "kawal"}]};
    var map = {zoom: {do: "textSize", step: it.v}, dark: {do: "dark", on: it.v}, theme: {do: "theme", name: it.v}, silent: {do: "silent", on: it.v}, notch: {do: "notch", on: it.v}, timer: {do: "timer", min: it.v}, remind: {do: "reminder", t: it.t, title: it.title}, alarm: {do: "alarm", t: it.t}}[it.k];
    if(!map) return null; if(it.k === "remind" && !it.title) return null;
    if(map.do === "theme" && !themeOf(map.name || "")) return {t: T2("Tiada tema “" + map.name + "”. Pilih satu:", "There is no “" + map.name + "” theme. Pick one:"), ch: themeChoices(lg)};   // unknown theme: choices, not a card
    return {t: T2("Tekan Simpan untuk buat:", "Tap Save to do it:"), pa: [map]};
  }catch(e){ return {t: (e.ch ? "" : "⚠️ ") + (e.message || e), err: e.ch ? 0 : 1, ch: e.ch || null}; } }

/* ---------- AI ---------- */
function sys(q, lg, img){ var c = cfg(), now = new Date(), pages = find(q, 8), free = H.aiProv() === "pollinations", d = [];
  if(c.data.pray){ var p = H.prayers(); if(p) d.push("Prayer times today" + (p.town ? " (" + p.town + ")" : "") + ": " + p.list.map(function(x){ return x.ne + " " + x.hm; }).join(", ") + (p.next ? "; next " + p.next.ne + " at " + hm(p.next.t) : "")); }
  if(c.data.rem){ var nx = H.next(); if(nx.length) d.push("Coming up: " + nx.map(function(x){ return x.n + " " + new Date(x.t).toLocaleString(); }).join("; ")); }
  if(c.data.notes && !free){ var nt = H.noteTitles(); if(nt.length) d.push("Note titles: " + nt.slice(0, 30).join("; ")); }   // notes never go to the free service
  var full = /\b(feature|features|ciri|fungsi|function|everything|semua|list|senarai|apa (yang )?(awak|anda|kamu) boleh|what can you|what can i|boleh buat apa|can you do)\b/i.test(q);
  return "You are Tanya Ihsan (Ask Ihsan), the capable assistant inside My Ihsan, a Muslim daily-life super-app from Malaysia. You can answer general questions too (maths, money, health, cooking, travel, religion), not only about the app.\n" +
    "Reply in " + (lg === "ms" ? "Malay (Bahasa Melayu)" : "English") + ", plain text, no markdown headings. Usually 1 to 4 sentences; when the user asks for a list, steps, a plan or all features, use up to 15 short lines starting with •. Do the sums yourself and give the number.\n" +
    "ALWAYS write at least one sentence of text, then (only if useful) ONE JSON line at the very end: {\"actions\":[...]} (add \"receipt\":{...} when a receipt photo is attached).\n" +
    "Actions you may use: {\"do\":\"open\",\"id\":\"<page id from APP PAGES>\"} (shows an Open button), {\"do\":\"quran\",\"su\":N,\"a\":N}, {\"do\":\"textSize\",\"step\":-2..2}, {\"do\":\"dark\",\"on\":true|false}, {\"do\":\"theme\",\"name\":\"<one of THEMES, or a colour word>\"}, {\"do\":\"reminder\",\"title\":\"...\",\"time\":\"YYYY-MM-DD HH:MM\"}, {\"do\":\"timer\",\"min\":N}, {\"do\":\"silent\",\"on\":true|false}, {\"do\":\"notch\",\"on\":true|false}, " +
    "{\"do\":\"expense\",\"amount\":N,\"cat\":\"food|groc|trans|fuel|bills|home|phone|shop|health|edu|family|give|fun|travel|takaful|pets|other|salary|biz|gift|refund\",\"note\":\"...\",\"date\":\"YYYY-MM-DD\",\"type\":\"out|in\"}, " +
    "{\"do\":\"vehicle\",\"kind\":\"fuel|service|tyre|parts|insurance|roadtax|toll|parking|wash|fine|other\",\"amount\":N,\"litres\":N,\"odometer\":N,\"title\":\"...\",\"date\":\"YYYY-MM-DD\",\"place\":\"...\"}, {\"do\":\"split\",\"people\":N,\"names\":[...]} (only with a receipt). " +
    "Do the action at once when the user asks for it or names a setting (e.g. 'a green theme', 'add RM12 lunch', 'remind me at 9pm', 'open surah Yasin'): never ask 'would you like me to…?': the app shows your actions on a card and the user taps Save. Never anything that sends messages, deletes, shares or pays.\n" +
    "For how-to questions about the app: you cannot see its screens, so never invent buttons, menus or steps. Say in one or two lines where it is (the path from APP PAGES) and add the open action for that page.\n" +
    "The JSON line must be exactly {\"actions\":[...]} with every action inside it, using the keys shown (\"do\", not \"action\" or \"type\").\n" +
    "Example. User: a green theme please → You: Done, switching to a green look.\n{\"actions\":[{\"do\":\"theme\",\"name\":\"green\"}]}\n" +
    "Example. User: how do I add someone to the family tree? → You: It is in <path from APP PAGES>; open it and add the person there.\n{\"actions\":[{\"do\":\"open\",\"id\":\"<id from APP PAGES>\"}]}\n" +
    "If the question is unclear or has several meanings, still give your best short answer and add {\"do\":\"choices\",\"options\":[\"...\",\"...\"]} with 2 to 4 short follow-ups the user can tap (written as the user would ask them).\n" +
    (img ? "A PHOTO is attached. Say in one sentence what it is and answer the question about it. Always add \"doc\" to the JSON line with what the photo is, one of: " + Object.keys(FORMS).join("|") + " (e.g. {\"actions\":[],\"doc\":\"halal\"}); halal = a food or product ingredient label, meal = a plate of food, id = an IC, passport or visa page (never read its numbers). " + "If it is a receipt, bill or invoice, add \"receipt\":{\"shop\":\"\",\"date\":\"YYYY-MM-DD\",\"currency\":\"RM\",\"total\":N,\"items\":[{\"name\":\"\",\"qty\":N,\"amount\":N}],\"charges\":[{\"name\":\"\",\"amount\":N}],\"cat\":\"food|groc|fuel|bills|shop|health|trans|other\",\"litres\":N|null,\"odometer\":N|null,\"plate\":\"\"|null,\"due\":\"YYYY-MM-DD\"|null} " +
      "(amount = line total, numbers only, null when not shown, never guess) and add {\"do\":\"suggest\",\"to\":[\"split\",\"expense\",\"vehicle\",\"remind\"]} with the best places to save it first (vehicle only for fuel, service or car costs; remind only with a due date). If the user already said what to do, add that action instead.\n" : "") +
    "Never say an action is done: the app reports the result.\n" +
    "Religious rulings: give the general mainstream (Shafi'i, Malaysia) view in brief and advise asking an ustaz or the state mufti for their own case. Never invent hadith, verses or references.\n" +
    "THEMES: " + (H.themes ? H.themes().map(function(t){ return t.en; }).join("; ") : "") + ".\n" +
    "Now: " + now.toString().slice(0, 21) + ". Hijri: " + H.hijri() + ".\n" +
    "APP FEATURES (section: pages):\n" + catalogue(full) + "\n" +
    "APP PAGES that match the question (id | where):\n" + (pages.length ? pages.map(function(p){ return p.id + " | " + p.where; }).join("\n") : "(none matched)") +
    (deepCtx.length && !img ? "\nAPP CONTENT inside those pages that matches (kind: title (where); the app shows each as a button under your answer):\n" + deepCtx.map(function(x){ return "- " + (x.k || x.src) + ": " + x.t + " (" + x.p + ")"; }).join("\n") : "") +
    (!img ? "\nFor a general or religious topic, also recommend the specific worship in the app by its exact title from APP CONTENT: the prayer or practice itself, a doa, a hadith. If a Quran verse fits and you are sure of its reference, cite it and add {\"do\":\"ayah\",\"su\":<surah number>,\"a\":<verse number>} (at most 2; the app opens it in its Quran). Never invent a doa or hadith that is not listed." : "") +
    "\nPoint to the deepest page or content that fits; never open only a top section (Home, Iman, Learn, Time, Suite) when something deeper fits." +
    (d.length ? "\nUSER DATA (shared by the user's choice):\n" + d.join("\n") : ""); }
var HOWTO = /\b(how (?:do|can|to|should)|how'?s|where (?:is|are|do|can)|cara|macam ?mana|bagaimana|di ?mana|mana (?:nak|boleh)|nak (?:tambah|buat|tukar|set)|can i (?:add|change|set|find|use)|is there)\b/i;
var ASKS = /\b(would you like me to|do you want me to|shall i|should i|want me to|may i|adakah (?:anda|awak) (?:mahu|nak|ingin) saya|nak saya|mahu saya|perlukah saya|boleh saya)\b[^?]*\?\s*$/i;
// 0.8.89: earlier answers go back with the actions they used (as the JSON line) and without the app's ✓ lines,
// so the model keeps writing {"actions":[…]} instead of copying "✓ Theme: …" as if it did the work itself
function turnText(m){ if(m.r === "u") return m.t; var t = String(m.t || "").split("\n").filter(function(l){ return !/^✓ /.test(l); }).join("\n").trim(); return (t || "OK") + (m.ax && m.ax.length ? "\n" + JSON.stringify({actions: m.ax.map(function(a){ var c = {}; for(var k in a) if(k !== "rc" && k !== "pic" && k !== "thumb") c[k] = a[k]; return c; })}) : ""); }
function askAI(q, lg, cb, pic){ var turns = H2().filter(function(m){ return !m.local && !m.err; }).slice(-6).map(function(m){ return {role: m.r === "u" ? "user" : "assistant", content: turnText(m)}; });
  var msgs = [{role: "system", content: sys(q, lg, !!pic)}].concat(turns.slice(0, -1)).concat([{role: "user", content: pic ? [{type: "text", text: q}, {type: "image_url", image_url: {url: pic}}] : q}]);
  H.ai(msgs, {max: pic ? 2200 : 1100}).then(function(r){ if(window.AIStat) AIStat.report(true); cb(null, r); }, function(e){ if(window.AIStat) AIStat.report(false, e); cb(e); }); }
// first use of each service: say where the question goes (Apple 5.1.2(i), Play data safety)
function consent(go_){ var c = cfg(), p = H.aiProv(); if(c.consent[p]){ go_(); return; }
  var nm = H.aiName(p), el = document.createElement("div"); el.className = "tyM tyCons"; el.innerHTML = '<div class="tyCb"><b>🔒 ' + E(L("Sebelum soalan pertama", "Before your first question")) + '</b><p>' +
    E(L("Soalan anda (dan gambar yang anda tambah) dihantar kepada " + nm + " untuk dijawab. Waktu solat dan peringatan anda dihantar hanya jika suis di bawah ⋯ › Data dibuka. Jawapan AI boleh salah.", "Your question (and any photo you add) is sent to " + nm + " to answer it. Your prayer times and reminders are sent only if their switches under ⋯ › Data are on. AI answers can be wrong.")) +
    '</p><div class="tyRow"><button class="tyB on" data-cy="1">' + E(L("Teruskan", "Continue")) + '</button><button class="tyB" data-cy="0">' + E(L("Batal", "Cancel")) + '</button></div></div>';
  body().appendChild(el); scroll();
  el.querySelector('[data-cy="1"]').onclick = function(){ c.consent[p] = Date.now(); save(SK, c); el.classList.add("out"); setTimeout(function(){ el.remove(); go_(); }, 260); };
  el.querySelector('[data-cy="0"]').onclick = function(){ el.classList.add("out"); setTimeout(function(){ el.remove(); }, 260); busy = false; star("idle"); }; }

/* ---------- the card ---------- */
function body(){ return card.querySelector(".tyBody"); }
function scroll(){ if(!card) return; var b = body(); if(b) setTimeout(function(){ b.scrollTo ? b.scrollTo({top: b.scrollHeight, behavior: "smooth"}) : (b.scrollTop = b.scrollHeight); }, 30); }
function star(s, lv){ if(!card) return; card.querySelectorAll(".tyHd .ibs, .tyVo .ibs").forEach(function(x){ IbStar.set(x, s, lv); }); card.setAttribute("data-st", s); }
function head(){ var x = H.aiLabel() + (lastFix ? " → " + lastFix.replace(/^[^·]*·\s*/, "").replace(/^[a-z0-9-]+\//i, "").replace(/:free$/, "") : ""), st = window.AIStat ? AIStat.state() : "idle";
  return '<div class="tyHd"><span class="tyHs">' + IbStar.el(34, st === "off" ? "off" : st === "error" ? "error" : "idle") + '</span><div class="tyTt"><b>' + E(L("Tanya Ihsan", "Ask Ihsan")) + '</b><small><i class="tyDot st-' + st + '"></i>' + E(x) + '</small></div>' +
    '<button class="tyI" data-ty="mode" aria-label="' + E(mode === "voice" ? L("Taip", "Type") : L("Suara", "Voice")) + '">' + (mode === "voice" ? "⌨️" : "🎙") + '</button>' +
    '<button class="tyI" data-ty="menu" aria-label="' + E(L("Lagi", "More")) + '">⋯</button><button class="tyI tyX" data-ty="x" aria-label="' + E(L("Tutup", "Close")) + '">✕</button></div>'; }
/* 0.8.87 (owner: "a live ticker above search bar the types of questions it can ask … lots lots questions so it seems endless"): short questions, one pill each.
   0.9.00: 752, every tab, page and setting. 0.9.01 (owner: "Review all questions to provide exact link to features already in my ihsan"): each is
   [Malay, English, page id]; the answer always carries ↗ Open for that page ("" = no page, e.g. reminders or Ask's own features). */
var QS = [
["Ingatkan Al-Kahf Jumaat 9 malam","Remind me Al-Kahf Friday 9pm","sunat/quran/s"],["Pemasa 25 minit fokus","25-minute focus timer","cal/bulan/focus"],["Kejut 4:45 pagi untuk tahajud","Wake me 4:45am for tahajjud","alat/kit/alarm"],
["Besarkan tulisan sedikit","Make the text a bit bigger","more/paparan"],["Tukar ke mod gelap","Switch to dark mode","more/paparan"],["Buka Surah Yasin","Open Surah Yasin","sunat/tahlil"],
["Buka Al-Mulk ayat 1","Open Al-Mulk verse 1","sunat/quran/s"],["📷 Bahagi resit ini 4 orang","📷 Split this receipt 4 ways","fin/bahagi"],["Tambah RM12.50 makan tengah hari","Add RM12.50 lunch to expenses","fin/belanja"],
["Isi minyak RM80, 25 liter","Fuel RM80, 25 litres for my car","alat/keluarga/kereta"],["Zakat simpanan RM40,000?","Zakat on RM40,000 savings?","fin/zakat"],["Berapa lama lagi Maghrib?","How long until Maghrib?","solat/waktu"],
["Bila Ramadan tahun depan?","When is next Ramadan?","cal/statistik/h"],["Senyapkan telefon","Silence my phone",""],["Imsak pukul berapa?","What time is imsak?","solat/waktu"],
["Di mana kompas kiblat?","Where is the qibla compass?","solat/kiblat/c"],["Doa sebelum tidur","Dua before sleeping","sunat/doa/0/5"],["Doa naik kenderaan","Dua for travelling","sunat/doa/0/2"],
["Dhuha berapa rakaat?","How many rakaat is Dhuha?","solat/ssunat/rutin"],["Niat solat qada?","Intention for a missed prayer?","learn/bahasa/fiqh/0"],["Jamak & qasar: syarat jarak?","Combining prayers: distance rule?","learn/panduan/solat/musafir"],
["Puasa sunat minggu ini?","Sunnah fasts this week?","sunat/amal/puasa"],["Ayat tentang sabar","A verse about patience","sunat/quran"],["Maksud Al-Ikhlas ringkas","Al-Ikhlas meaning, short","sunat/quran"],
["Bajet gaji RM3,000","Budget a RM3,000 salary","fin/belanja"],["RM500 sebulan, 5 tahun jadi?","RM500 a month for 5 years?","alat/kit/sci"],["Pinjaman RM30k, 5 tahun, 4%?","RM30k loan, 5 years, 4%?","alat/kit/loan"],
["Kalori nasi lemak?","Calories in nasi lemak?","alat/halal/kal"],["Resepi masak merah cepat","Quick ayam masak merah recipe","alat/halal/list"],["E471 halal atau tidak?","Is E471 halal?","alat/halal/check"],
["Rancang umrah 10 hari","Plan a 10-day umrah","learn/panduan/haji/diy"],["Senarai bawa ke Mekah","Packing list for Makkah","learn/panduan/haji/diy"],["Ziarah di Madinah","Places to visit in Madinah","learn/panduan/haji/diy"],
["Buka bahagi bil","Open split bill","fin/bahagi"],["Buka jejak larian","Open the run tracker","cal/senaman"],["Rekod servis kereta","Log a car service","alat/keluarga/kereta"],
["Ingatkan bayar bil api 25hb","Remind me to pay electricity on the 25th",""],["Tarikh Hijrah hari ini?","Today's Hijri date?","cal/statistik/h"],["Ajar anak doa makan","Teach my child the eating dua","sunat/doa/0/0"],
["Kuiz sirah anak 8 tahun","Sirah quiz for an 8-year-old","learn/bahasa/sirah"],["Zikir pagi selepas Subuh","Morning dhikr after Subuh","sunat/wirid"],["Tasbih selepas solat berapa kali?","Tasbih count after prayer?","solat/zikir/after"],
["Tema hijau","A green theme","more/paparan"],["Sembunyikan takuk","Hide the notches","more/paparan"],["Apa jadual saya esok?","What's on tomorrow?","cal/bulan/today"],
["Peringatan seterusnya?","My next reminder?",""],["Catat bil air RM45.20","Log RM45.20 water bill","fin/belanja"],["Sedekah RM10 setiap Jumaat","Remind me RM10 sadaqah on Friday","sunat/amal/sedekah"],
["Khatam 30 hari: berapa muka sehari?","Finish the Quran in 30 days: pages a day?","sunat/quran"],["Fidyah 3 hari puasa?","Fidyah for 3 missed fasts?","sunat/amal/puasa"],["Nisab zakat emas","Gold zakat nisab","fin/zakat"],
["Aqiqah anak lelaki berapa ekor?","Aqiqah for a boy: how many?","solat/ssunat/sebab"],["Bila Hari Raya Haji?","When is Eid al-Adha?","solat/ssunat/khas"],["5km kadar 6 min/km berapa lama?","5 km at 6 min/km takes?","cal/senaman/track"],
["BMI 70kg 170cm","BMI for 70 kg, 170 cm","cal/senaman/body"],["Minum air berapa sehari?","How much water a day?","cal/senaman/health"],["Kasut lari kaki leper","Running shoes for flat feet","cal/trip"],
["Pemasa teh 3 minit","3-minute tea timer","alat/kit/sw"],["Kejut 6:30 esok","Wake me 6:30 tomorrow","alat/kit/alarm"],["10% daripada RM120?","10% of RM120?","alat/kit/sci"],
["Bahagi RM86 kepada 4","Split RM86 between 4","fin/bahagi"],["📷 Imbas resit ke belanja","📷 Scan a receipt to expenses","fin/belanja"],["📷 Resit minyak ke kereta","📷 Fuel receipt to my car","alat/keluarga/kereta"],
["📷 Label ini halal?","📷 Is this label halal?","alat/halal/check"],["📷 Apa ini?","📷 What is this?",""],["Buka kalkulator","Open the calculator","alat/kit/sci"],
["Buka Peta Wi-Fi","Open Wi-Fi Map","alat/kit/wifi"],["Buka alat kawalan TV","Open the TV remote","alat/kit/irr"],["Loceng 10 minit sebelum Subuh","Alarm 10 min before Subuh","alat/kit/alarm"],
["Bila waktu Dhuha bermula?","When does Dhuha start?","solat/waktu"],["Solat jenazah: langkah","Funeral prayer steps","learn/bahasa/fiqh/0"],["Mandi wajib: rukun","Ghusl: essential steps","learn/panduan/bersuci/x_mandi"],
["Apa batalkan wuduk?","What breaks wudu?","learn/panduan/bersuci/wudhu"],["Tahlil: susunan bacaan","Tahlil reading order","sunat/tahlil"],["Maksud Ar-Rahman","Meaning of Ar-Rahman","solat/zikir/asma"],
["Peringatan Islam ringkas","A short Islamic reminder","solat/ssunat"],["Belajar huruf Jawi","Learn Jawi letters","learn/bahasa/hijaiyah"],["Kos aircond 8 jam?","Aircond cost for 8 hours?","alat/kit/elec"],
["Aircond tutup waktu Subuh","Aircond off at Subuh","alat/kit/elec"],["Telefon jadi papan kekunci PC","Use my phone as a PC keyboard","alat/kit/kawal"],["Pasang kamera bayi","Set up the baby camera","alat/kit/cam"],
["Isyak pukul berapa?","What time is Isyak?","solat/waktu"],["Sempat sahur lagi?","Still time for sahur?","solat/waktu"],["Bila Nisfu Syaaban?","When is Nisfu Sha'ban?","solat/ssunat/khas"],
["Amalan bulan Rejab","Good deeds in Rajab","solat/ssunat"],["Catat hutang RM200 kepada Ali","Log that I owe Ali RM200","fin/hutang"],["Siapa belum bayar dalam trip?","Who hasn't paid in my trip?","cal/trip"],
["Sunat muakkad vs bukan","Sunnah mu'akkadah vs other","solat/ssunat/rutin"],["Solat sunat sebelum Subuh","Sunnah before Subuh","solat/ssunat/rutin"],["Doa selepas azan","Dua after the adhan","sunat/doa/0/21"],
["Doa untuk ibu bapa","Dua for parents","sunat/doa/1/24"],["Doa ketika hujan","Dua when it rains","sunat/doa/0/18"],["Ayat Kursi","Ayat al-Kursi","sunat/quran/s"],
["Buka Al-Baqarah 286","Open Al-Baqarah 286","sunat/quran"],["Surah pendek untuk solat","Short surahs for prayer","sunat/quran"],["Hafal Al-Fil langkah demi langkah","Memorise Al-Fil step by step","cal/senaman/track"],
["Tajwid: hukum nun mati","Tajweed: noon sakinah rules","learn/bahasa/tajwid"],["Belanja makan bulan ini","My food spending this month","fin/belanja"],["Zakat pendapatan RM5,000 sebulan","Income zakat on RM5,000 a month","fin/zakat"],
["Waktu terbaik qailulah?","Best time for a qailulah nap?","solat/ssunat"],["Pemasa tidur 20 minit","20-minute nap timer","alat/kit/sw"],["Ingatkan makan ubat 8 malam","Remind me medicine at 8pm","alat/keluarga/ubat"],
["Ingatkan ambil anak 1:30 petang","Remind me school pickup 1:30pm",""],["Kejut sahur Isnin 5 pagi","Wake me 5am Monday for sahur","alat/kit/alarm"],["Tema cerah","Light theme","more/paparan"],
["Kecilkan tulisan","Smaller text","more/paparan"],["Apa yang awak boleh buat?","What can you do?",""],["Senaraikan semua ciri","List every feature",""],
["Buka Al-Waqiah","Open Al-Waqi'ah","sunat/quran"],["Bacaan qunut Subuh","The Subuh qunut","learn/panduan/solat/bacaan"],["Panduan tawaf ringkas","Tawaf in short","learn/panduan/haji/tawaf"],
["Niat puasa Ramadan","Intention for Ramadan fasting","sunat/amal/puasa"],["Perancang trip 3 hari Melaka","3-day Melaka trip plan","cal/trip"],["Jadual tadarus 1 juz sehari","1 juz a day plan","sunat/quran"],
["📷 Terjemah papan tanda ini","📷 Translate this sign","alat/kit/ocr"],["📷 Baca jadual sekolah","📷 Read this school timetable","learn/sekolah"],["📷 Kalori hidangan ini","📷 Calories in this meal","alat/halal/kal"],
["📷 Resit servis ke kereta","📷 Service receipt to my car","alat/keluarga/kereta"],["Buka widget laman utama","Open home widgets","home/w"],["Tukar widget di laman utama","Change my home widgets","home/w"],
["Hidupkan mod kanak-kanak","Turn on kids mode","home/kids"],["Keluar mod kanak-kanak bagaimana?","How do I leave kids mode?","home/kids"],["Tambah pintasan di laman utama","Add a shortcut to home","home"],
["Susun semula pintasan","Rearrange my shortcuts","home"],["Buka kiraan rakaat","Open the rakaat counter","solat/rakaat"],["Kira rakaat dengan kamera","Count rakaat with the camera","solat/rakaat"],
["Kiblat dari rumah saya?","Qibla direction from my home?","solat/kiblat"],["Buka kamera kiblat","Open the qibla camera","solat/kiblat/cam"],["Kompas kiblat tak tepat, kenapa?","Why is my qibla compass off?","solat/kiblat/c"],
["Waktu solat esok","Prayer times tomorrow","solat/waktu"],["Waktu solat di Kota Bharu","Prayer times in Kota Bharu","solat/waktu"],["Waktu solat di Mekah sekarang","Prayer times in Makkah now","learn/panduan/haji/live"],
["Bila Subuh esok?","When is Subuh tomorrow?","solat/waktu"],["Berapa minit ke Asar?","Minutes until Asar?","solat/waktu"],["Tarawih 8 rakaat: cara","Tarawih 8 rakaat: how","solat/rakaat"],
["Tarawih 20 rakaat: susunan","Tarawih 20 rakaat order","solat/rakaat"],["Buka tasbih digital","Open the digital tasbih","solat/zikir/tasbih"],["Tasbih 33 kali dengan getaran","Tasbih 33 with vibration","solat/zikir/tasbih"],
["Zikir selepas solat penuh","Full dhikr after prayer","solat/zikir/after"],["Buka Ma'thurat pagi","Open morning Ma'thurat","sunat/mathurat/p"],["Ma'thurat petang","Evening Ma'thurat","sunat/mathurat/e"],
["Wirid pagi dan petang","Morning and evening wirid","sunat/wirid"],["Doa kegemaran saya","My favourite duas","sunat/doa/fav"],["Tambah doa ke kegemaran","Add a dua to favourites","sunat/doa/fav"],
["Doa masuk rumah","Dua for entering the house","sunat/doa/0/1"],["Doa keluar rumah","Dua for leaving the house","sunat/doa/0/1"],["Doa masuk tandas","Dua for entering the toilet","sunat/doa/0/3"],
["Doa selepas makan","Dua after eating","sunat/doa/0/0"],["Doa bangun tidur","Dua on waking up","sunat/doa/0/5"],["Doa ketika marah","Dua when angry","sunat/doa/1/26"],
["Doa ketika sakit","Dua when sick","sunat/doa/1/11"],["Doa untuk anak","Dua for my children","sunat/doa/1/23"],["Doa murah rezeki","Dua for provision","sunat/doa/1/12"],
["Doa sebelum belajar","Dua before studying","sunat/doa/1/13"],["Doa ketika susah hati","Dua in times of worry","sunat/doa/1/26"],["Doa naik kapal terbang","Dua for a flight","sunat/doa/0/2"],
["Solat dalam kapal terbang","Praying on a flight","solat/kiblat"],["Doa ziarah kubur","Dua at a grave visit","sunat/doa/2/32"],["Khutbah Jumaat minggu ini","This week's Friday khutbah","iman/solat"],
["Amalan malam Jumaat","Good deeds on Friday night","solat/ssunat"],["Baca Al-Kahf hari Jumaat","Read Al-Kahf on Friday","sunat/quran/s"],["Al-Mulk sebelum tidur","Al-Mulk before sleep","sunat/quran/s"],
["Dua ayat akhir Al-Baqarah","Last 2 verses of Al-Baqarah","sunat/quran/s"],["Buka Yasin dan Tahlil","Open Yasin and Tahlil","sunat/tahlil"],["Asmaul Husna dengan maksud","Names of Allah with meanings","solat/zikir/asma"],
["Maksud Al-Wadud","Meaning of Al-Wadud","solat/zikir/asma"],["Hafal 99 nama Allah","Memorise the 99 names of Allah","solat/zikir/asma"],["Zikir saya sendiri","Add my own dhikr","solat/zikir/mine"],
["Buka balang sedekah","Open my sadaqah jar","sunat/amal/balang"],["Simpan RM2 ke balang sedekah","Put RM2 in my sadaqah jar","sunat/amal/balang"],["Amalan harian sunnah","Daily sunnah deeds","solat/ssunat"],
["Amalan ketika hujan","Sunnah when it rains","sunat/doa/0/18"],["Amalan sebelum tidur","Sunnah before sleeping","sunat/doa/0/5"],["Puasa Isnin Khamis","Monday and Thursday fasting","sunat/amal/puasa"],
["Puasa hari putih bulan ini","White days fasting this month","sunat/amal/puasa"],["Puasa Arafah tahun ini","Arafah fast this year","sunat/amal/puasa"],["Puasa Asyura bila?","When is the Ashura fast?","sunat/amal/puasa"],
["Puasa 6 Syawal","Six days of Shawwal","sunat/amal/puasa"],["Sedekah subuh","Morning sadaqah","sunat/amal/sedekah"],["Zakat fitrah tahun ini","Zakat fitrah this year","fin/zakat"],
["Cara ambil wuduk","How to make wudu","learn/panduan/bersuci/wudhu"],["Mandi wajib langkah demi langkah","Ghusl step by step","learn/panduan/bersuci/x_mandi"],["Tayammum bila boleh?","When is tayammum allowed?","learn/panduan/bersuci/x_tayammum"],
["Istinjak yang betul","Correct istinja","learn/panduan/bersuci/x_istinja"],["Najis mughallazah: cara samak","Mughallazah najis: how to cleanse","learn/panduan/bersuci/x_istinja"],["Haid dan solat","Periods and prayer","learn/panduan/bersuci/haid"],
["Nifas berapa hari?","How long is nifas?","learn/panduan/bersuci/haid"],["Latihan solat berpandu","Guided prayer practice","learn/panduan/solat/prac"],["Cara solat untuk mualaf","How to pray for new Muslims","learn/panduan/solat/solat"],
["Bacaan dalam solat","Readings in solat","learn/panduan/solat/bacaan"],["Solat ketika sakit","Praying when sick","learn/panduan/solat/sakit"],["Solat duduk: cara","Praying seated: how","learn/panduan/solat/sakit"],
["Solat musafir","Praying when travelling","learn/panduan/solat/musafir"],["Sujud sahwi bila?","When to do sujud sahwi?","solat/ssunat/rutin"],["Solat witir 3 rakaat","Witr in 3 rakaat","solat/ssunat/rutin"],
["Solat istikharah","Istikharah prayer","sunat/doa/1/27"],["Solat hajat","Prayer of need","solat/ssunat/rutin"],["Solat taubat","Prayer of repentance","solat/ssunat/rutin"],
["Solat gerhana","Eclipse prayer","solat/ssunat/rutin"],["Solat sunat tahiyatul masjid","Prayer on entering the mosque","sunat/doa/0/4"],["Haji dan umrah 3D","Hajj and umrah in 3D","learn/panduan/haji/3d"],
["Kira pusingan tawaf","Count my tawaf rounds","learn/panduan/haji/tawaf"],["Kira saie","Count my sa'ie","learn/panduan/haji/tawaf"],["Makkah secara langsung","Makkah live","learn/dengar/live"],
["Waktu di Mekah sekarang","Time in Makkah now","learn/panduan/haji/live"],["Rukun umrah","Pillars of umrah","learn/panduan/haji/diy"],["Larangan ihram","Ihram prohibitions","learn/panduan/haji/diy"],
["Miqat dari Malaysia","Miqat from Malaysia","learn/panduan/haji/diy"],["Dam umrah: bila kena?","When is dam due in umrah?","learn/panduan/haji/diy"],["Peta minda 3D","3D mind map","learn/bahasa/fiqh/map"],
["Fiqh ibadah ringkas","Fiqh of worship, short","learn/bahasa/fiqh/0"],["Fiqh muamalat: riba","Transactions: what is riba","learn/bahasa/fiqh/1"],["Fiqh munakahat: syarat nikah","Marriage: conditions of nikah","learn/bahasa/fiqh/2"],
["Jenayah dalam Islam: hudud","Islamic criminal law: hudud","learn/bahasa/fiqh/3"],["Belajar bahasa Arab","Learn Arabic","learn/bahasa/arab"],["Latihan PKSK","PKSK practice exam","learn/bahasa/pksk"],
["Sirah Nabi ringkas","Sirah of the Prophet in short","learn/bahasa/sirah"],["25 nabi dan rasul","The 25 prophets","learn/bahasa/nabi"],["Kisah sahabat","Stories of the companions","learn/bahasa/sahabat"],
["Belajar baca Al-Quran","Learn to read the Quran","learn/bahasa/iqra"],["Hukum mad","Tajweed: mad rules","learn/bahasa/tajwid"],["Idgham: contoh","Idgham examples","learn/bahasa/tajwid"],
["Qalqalah huruf apa?","Which letters are qalqalah?","learn/bahasa/tajwid"],["Huruf hijaiyah","Arabic letters","learn/bahasa/hijaiyah"],["Maksud perkataan Al-Quran","Meanings of Quran words","learn/bahasa/qwords"],
["Glosari istilah Islam","Glossary of Islamic terms","learn/bahasa/glosari"],["Maksud tawakal","Meaning of tawakkul","learn/bahasa/glosari"],["Maksud ihsan","Meaning of ihsan","learn/bahasa/glosari"],
["Hadis 40 Nawawi nombor 1","Hadith 40 Nawawi number 1","learn/kisah/n40"],["Hadis tentang niat","Hadith about intention","learn/kisah/n40"],["Hadis tentang senyum","Hadith about smiling","learn/kisah/n40"],
["Buka Sekolah","Open School","learn/sekolah"],["Jadual kelas anak hari ini","My child's classes today","learn/sekolah"],["Kerja rumah anak minggu ini","My child's homework this week","learn/sekolah"],
["Ulang kaji Matematik Tahun 4","Revise Year 4 Maths","learn/sekolah"],["Kuiz Sains Tingkatan 1","Form 1 Science quiz","learn/sekolah"],["Silibus Bahasa Melayu Tahun 6","Year 6 Malay syllabus","learn/sekolah"],
["Takwim sekolah penggal ini","School takwim this term","learn/sekolah"],["Cuti sekolah seterusnya","Next school holiday","learn/sekolah"],["Peperiksaan bila?","When are the exams?","learn/sekolah"],
["Buka Buku","Open Books","learn/buku"],["Cari buku cerita kanak-kanak","Find a children's storybook","learn/buku"],["Gabung PDF","Merge PDFs","learn/buku"],
["Gambar ke PDF","Pictures to PDF","learn/buku"],["Buka Teroka","Open Explore","learn/panduan"],["Main catur 3D","Play 3D chess","learn/panduan/chess"],
["Garis masa sejarah Islam","Islamic history timeline","learn/panduan/sejarah"],["Astronomi Islam","Islamic astronomy","learn/panduan/falak"],["Sains dalam sejarah Islam","Science in Islamic history","learn/panduan/sci"],
["Al-Khwarizmi dan algebra","Al-Khwarizmi and algebra","learn/panduan/sci/algebra"],["Ibnu Sina dan perubatan","Ibn Sina and medicine","learn/panduan/sci/medicine"],["Ibnu Haitham dan optik","Ibn al-Haytham and optics","learn/panduan/sci/optics"],
["Peta Al-Idrisi","Al-Idrisi's map","learn/panduan/sci/geo"],["Jentera Al-Jazari","Al-Jazari's machines","learn/panduan/sci/automata"],["Kejuruteraan air Islam","Islamic water engineering","learn/panduan/sci/water"],
["Kod rahsia Al-Kindi","Al-Kindi's secret codes","learn/panduan/sci/crypto"],["Pertanian zaman Andalus","Farming in Al-Andalus","learn/panduan/sci/botany"],["Kimia Jabir ibn Hayyan","Jabir ibn Hayyan's chemistry","learn/panduan/sci/chem"],
["Buka radio Islam","Open Islamic radio","learn/dengar/radio"],["Podcast Islam","Islamic podcasts","learn/dengar/podcast"],["Siaran langsung Madinah","Madinah live","learn/dengar/live"],
["Berita dunia hari ini","World news today","learn/dengar/news"],["Mainkan IKIM","Play IKIM radio","learn/dengar/radio"],["Kuiz bandar dan negara","Cities and countries quiz","learn/kisah/kg-geo"],
["Permainan perkataan","Word games","learn/kisah/kg-word"],["Main Sudoku","Play Sudoku","learn/kisah/kg-num"],["Main Kakuro","Play Kakuro","learn/kisah/kg-num"],
["Belajar sambil bermain","Learn and play","learn/kisah/kg-learn"],["Teka-teki untuk anak","Riddles for kids","learn/kisah/kg-word"],["Buka perancang","Open the planner","cal/bulan"],
["Tugasan hari ini","Today's tasks","cal/bulan/today"],["Tambah tugasan: beli susu","Add a task: buy milk","cal/bulan/today"],["Rancang minggu ini","Plan this week","cal/bulan/plan"],
["Matlamat tahun ini","My goals this year","cal/bulan/goals"],["Tambah matlamat khatam Quran","Add a goal: finish the Quran","cal/bulan/goals"],["Tabiat harian saya","My daily habits","cal/bulan/habits"],
["Tambah tabiat minum air 8 gelas","Add a habit: 8 glasses of water","cal/bulan/habits"],["Mod fokus 50 minit","50-minute focus mode","cal/bulan/focus"],["Pomodoro 4 pusingan","4 pomodoro rounds","cal/bulan/focus"],
["Profil saya dalam perancang","My planner profile","cal/bulan/me"],["Acara keluarga minggu ini","Family events this week","cal/bulan/fam"],["Tambah acara: makan malam keluarga","Add a family dinner event","cal/bulan/fam"],
["Buka Himpun","Open Gather","cal/mesyuarat/ev"],["Rancang majlis kenduri","Plan a kenduri","cal/mesyuarat/ev"],["Senarai tetamu majlis","Guest list for the event","cal/mesyuarat/ev"],
["Minit mesyuarat","Meeting minutes","cal/mesyuarat/list"],["Mula mesyuarat sekarang","Start a meeting now","cal/mesyuarat/list"],["Pembesar suara ke telefon lain","Speaker to other phones","cal/mesyuarat/spk"],
["Walkie-talkie keluarga","Family walkie-talkie","cal/mesyuarat/wt"],["Perancang perjalanan","Trip planner","cal/trip"],["Kongsi kos trip","Share trip costs","cal/trip"],
["Tukar RM ke riyal","Convert RM to riyal","fin/tukaran"],["Tukar RM ke yen","Convert RM to yen","fin/tukaran"],["Buka Gerak","Open Move","cal/senaman"],
["Ukuran badan saya","My body measurements","cal/senaman/body"],["Senaman tanpa alat","Exercises with no equipment","cal/senaman/moves"],["Rutin senaman 15 minit","A 15-minute workout routine","cal/senaman/rutin"],
["Rancang senaman minggu ini","Plan this week's workouts","cal/senaman/plan"],["Rekod senaman hari ini","Log today's workout","cal/senaman/track"],["Rekod tekanan darah","Log my blood pressure","cal/senaman/health"],
["Rekod gula darah","Log my blood sugar","cal/senaman/health"],["Jam tidur semalam","Hours slept last night","cal/senaman/health"],["Senaman huruf untuk anak","Letter exercises for kids","cal/senaman/huruf"],
["Jejak larian","Track a run","cal/senaman"],["Jejak kayuhan basikal","Track a bike ride","cal/senaman"],["Statistik senaman bulan ini","My workout stats this month","cal/senaman/track"],
["Kalendar Masihi","Gregorian calendar","cal/statistik/g"],["Kalendar Hijrah","Hijri calendar","cal/statistik/h"],["Tukar tarikh ke Hijrah","Convert a date to Hijri","cal/statistik/h"],
["Hari lahir saya dalam Hijrah","My birthday in Hijri","cal/statistik/h"],["Jejak haid","Period tracker","cal/statistik/haid"],["Bila haid seterusnya?","When is my next period?","cal/statistik/haid"],
["Qada puasa yang tinggal","Fasts I still need to make up","cal/statistik/haid"],["Salasilah keluarga","Family tree","alat/keluarga/tree"],["Tambah ahli keluarga","Add a family member","alat/keluarga/tree"],
["Hari jadi minggu ini","Birthdays this week","alat/keluarga/bday"],["Ingatkan hari jadi ibu","Remind me of Mum's birthday","alat/keluarga/bday"],["Rekod bayi","Baby records","alat/keluarga/baby"],
["Berat bayi bulan ini","Baby's weight this month","alat/keluarga/baby"],["Jadual vaksin bayi","Baby vaccine schedule","alat/keluarga/baby"],["Penjagaan ibu bapa tua","Caring for elderly parents","alat/keluarga/care"],
["Ubat ayah hari ini","Dad's medicine today","alat/keluarga/care"],["Temujanji klinik seterusnya","Next clinic appointment","alat/keluarga/care"],["Haiwan peliharaan","My pets","alat/keluarga/pets"],
["Vaksin kucing seterusnya","Next cat vaccine","alat/keluarga/pets"],["Ubat saya","My meds","alat/keluarga/ubat"],["Ubat hampir habis","Medicine running low","alat/keluarga/ubat"],
["Kereta saya","My car","alat/keluarga/kereta"],["Bila servis kereta seterusnya?","When is my next car service?","alat/keluarga/kereta"],["Cukai jalan tamat bila?","When does my road tax expire?","alat/keluarga/kereta"],
["Penggunaan minyak kereta","My car's fuel use","alat/keluarga/kereta"],["Siram pokok","Water the plants","alat/keluarga/tanaman"],["Tambah pokok baru","Add a new plant","alat/keluarga/tanaman"],
["Kumpulan saya","My groups","alat/kumpulan"],["Buat kumpulan usrah","Make an usrah group","alat/kumpulan"],["Kumpulan kelas mengaji","Quran class group","alat/kumpulan"],
["Resepi hari ini","Recipes for today","alat/halal/list"],["Resepi tanpa daging","Meatless recipes","alat/halal/list"],["Rancang menu seminggu","Plan a week's menu","alat/halal/plan"],
["Senarai beli-barang","Shopping list","alat/halal/shop"],["Tambah telur ke senarai beli","Add eggs to the shopping list","alat/halal/shop"],["Semak bahan halal","Check ingredients for halal","alat/halal/check"],
["Kod E halal","Halal E-codes","alat/halal/check"],["Kalori hari ini","My calories today","alat/halal/kal"],["Kalori roti canai","Calories in roti canai","alat/halal/kal"],
["Paparan besar untuk masjid","Big display for the mosque","alat/kit/paparan"],["Paparan waktu solat di TV","Prayer times on a TV","alat/kit/paparan"],["Nota baru","A new note","alat/nota/nota"],
["Nota bertulis tangan","A handwritten note","alat/nota/nota"],["Kad ucapan Hari Raya","A Hari Raya greeting card","alat/nota/kad"],["Kad ucapan hari jadi","A birthday card","alat/nota/kad"],
["Reka poster","Design a poster","alat/nota/karya"],["Imbas dokumen","Scan a document","alat/nota/dokumen"],["Tandatangan PDF","Sign a PDF","alat/nota/dokumen"],
["Jejak tulisan untuk anak","Tracing practice for kids","alat/nota/tekap"],["Telefon sebagai papan kekunci","Phone as a keyboard","alat/kit/kawal"],["Telefon sebagai tetikus","Phone as a mouse","alat/kit/kawal"],
["Tukar unit inci ke cm","Convert inches to cm","alat/kit/conv"],["Tukar kaki persegi ke meter","Square feet to square metres","alat/kit/conv"],["Matematik pantas","Quick maths","alat/kit/calc"],
["Aras dan pembaris","Level and ruler","alat/kit/level"],["Kanta pembesar","Magnifier","alat/kit/lens"],["Meter bunyi","Sound meter","alat/kit/db"],
["Jam randik","Stopwatch","alat/kit/sw"],["Pilih nama secara rawak","Pick a random name","alat/kit/pick"],["Bahagi pasukan rawak","Random teams","alat/kit/pick"],
["Kira detik ke Ramadan","Countdown to Ramadan","alat/kit/cd"],["Kira detik ke cuti","Countdown to the holidays","alat/kit/cd"],["Ukur tinggi bangunan","Measure a building's height","alat/kit/meas"],
["Ukur jarak dengan kamera","Measure a distance with the camera","alat/kit/meas"],["Rancang susun atur bilik","Plan a room layout","alat/kit/room"],["Ukur luas tanah","Measure land area","alat/kit/land"],
["Pinjaman sewa beli kereta","Car hire purchase","alat/kit/loan"],["Buat kod QR","Make a QR code","alat/kit/qr"],["Imbas kod QR","Scan a QR code","alat/kit/qr"],
["Ambil teks dari gambar","Grab text from a photo","alat/kit/ocr"],["Kira bil elektrik","Work out my electricity bill","alat/kit/elec"],["Warna dan sudut cahaya","Light, colour and angle","alat/kit/lux"],
["Penggera super","Super Alarm","alat/kit/alarm"],["Alat kawalan universal","Universal remote","alat/kit/irr"],["Kamera rumah","Home camera","alat/kit/cam"],
["Pantau bayi dengan telefon lama","Baby monitor with an old phone","alat/kit/cam"],["Ringkasan perniagaan","Business summary","alat/niaga/papan"],["Jual barang","Sell an item","alat/niaga/pos"],
["Tempahan pelanggan","Customer bookings","alat/niaga/book"],["Buat invois","Make an invoice","alat/niaga/dok"],["Buat sebut harga","Make a quotation","alat/niaga/dok"],
["Belanja perniagaan bulan ini","Business expenses this month","alat/niaga/exp"],["Tambah pelanggan baru","Add a new customer","alat/niaga/people"],["Senarai barang jualan","My items for sale","alat/niaga/item"],
["Profil perniagaan","Business profile","alat/niaga/prof"],["Untung bersih bulan ini","Net profit this month","alat/niaga/papan"],["Invois tertunggak","Overdue invoices","alat/niaga/dok"],
["Hantar resit pada pelanggan","Send a receipt to a customer","alat/niaga/dok"],["Hutang saya","My debts","fin/hutang"],["Siapa berhutang dengan saya?","Who owes me money?","fin/hutang"],
["Komitmen bulanan","My monthly commitments","fin/komitmen"],["Bayaran bulanan bila tamat?","When do my instalments end?","fin/komitmen"],["Bahagi bil makan malam","Split a dinner bill","fin/bahagi"],
["Kira zakat simpanan","Work out zakat on savings","fin/zakat"],["Kira zakat emas","Work out zakat on gold","fin/zakat"],["Kira zakat perniagaan","Work out business zakat","fin/zakat"],
["Rekod bayaran zakat","Record a zakat payment","fin/zakat"],["Wasiat dan hibah","Will and hibah","fin/wasiat"],["Senarai harta saya","List my assets","fin/wasiat"],
["Faraid untuk 2 anak","Faraid for 2 children","fin/wasiat"],["Pelepasan cukai tahun ini","Tax relief this year","fin/cukai"],["Rekod tuntutan cukai","Record a tax claim","fin/cukai"],
["Belanja harian","Daily expenses","fin/belanja"],["Belanja minggu ini berapa?","How much did I spend this week?","fin/belanja"],["Waranti barang","Warranty records","fin/waranti"],
["Waranti peti sejuk tamat bila?","When does my fridge warranty end?","fin/waranti"],["Kadar tukaran terkini","Latest exchange rates","fin/tukaran"],["Buka tetapan","Open settings","more"],
["Tutorial My Ihsan","My Ihsan tutorial","more/tutorial"],["Mula semula tutorial","Restart the tutorial","more/tutorial"],["Tetapan AI dalam talian","Online AI settings","more/ai"],
["Dapatkan kunci Gemini percuma","Get a free Gemini key","more/ai"],["Uji kunci AI saya","Test my AI keys","more/ai"],["AI mana untuk gambar?","Which AI reads photos?","more/ai"],
["Tukar AI untuk Tanya Ihsan","Change the AI for Ask Ihsan","more/ai"],["Tetapan paparan","Display settings","more/paparan"],["Tema emas hitam","Black and gold theme","more/paparan"],
["Tema ikut waktu solat","Theme that follows the prayer","more/paparan"],["Tema kaca","Glass theme","more/paparan"],["Tulisan lebih besar lagi","Even bigger text","more/paparan"],
["Saiz tulisan asal","Default text size","more/paparan"],["Tunjukkan takuk","Show the notches","more/paparan"],["Bahasa Melayu","Switch to Malay","more/bahasa"],
["Tukar ke bahasa Inggeris","Switch to English","more/bahasa"],["Tetapan bahasa dan suara","Language and voice settings","more/bahasa"],["Suara bacaan lebih perlahan","Slower reading voice","more/bahasa"],
["Qari kegemaran","Choose my favourite reciter","more/bahasa"],["Tetapan lokasi dan waktu","Location and time settings","more/lokasi"],["Tukar zon waktu solat","Change my prayer zone","more/lokasi"],
["Kaedah kiraan waktu solat","Prayer time method","more/lokasi"],["Tetapan amaran","Alert settings","more/makluman"],["Azan penuh untuk Subuh","Full adhan for Subuh","more/makluman"],
["Peringatan sebelum waktu","Reminder before prayer time","more/makluman"],["Matikan azan Zohor","Turn off the Zohor adhan","more/makluman"],["Bunyi notifikasi lain","A different notification sound","more/makluman"],
["Tetapan kiraan rakaat","Rakaat counter settings","more/rakaat"],["Mod khas","Special modes","more/khas"],["Mod warga emas","Elder mode","more/khas"],
["Mod Ramadan","Ramadan mode","more/khas"],["Pautan keluarga","Family link","more/keluarga"],["Sambung telefon anak","Link my child's phone","more/keluarga"],
["Sandaran ke Google Drive","Back up to Google Drive","more/sandaran"],["Pulihkan sandaran","Restore a backup","more/sandaran"],["Versi aplikasi","App version","more/sandaran"],
["Hantar cadangan","Send a suggestion","more/sandaran"],["Bar kiri","Left bar",""],["Bar kanan","Right bar",""],
["Semua aplikasi","All apps",""],["Cari dalam aplikasi","Search the app",""],["Kegemaran saya","My favourites",""],
["Tambah ke kegemaran","Add to favourites",""],["Derma kepada My Ihsan","Donate to My Ihsan",""],["Hadiah","Gifts",""],
["Bazar","Bazaar","alat/niaga"],["Jual di bazar","Sell at the bazaar","alat/niaga"],["Butang AI merah, kenapa?","Why is the AI button red?","more/ai"],
["Tukar butang AI ke kiri","Move the AI button","more/ai"],["Sembunyikan butang AI","Hide the AI button","more/ai"],["Mod suara Tanya Ihsan","Ask Ihsan voice mode",""],
["Padam sejarah Tanya Ihsan","Clear Ask Ihsan history",""],["Apa yang awak ingat tentang saya?","What do you remember about me?",""],["Kejut 5 pagi setiap hari","Wake me at 5am every day","alat/kit/alarm"],
["Kejut 30 minit sebelum Subuh","Wake me 30 min before Subuh","alat/kit/alarm"],["Ingatkan solat Dhuha 9 pagi","Remind me Dhuha at 9am","solat/ssunat/rutin"],["Ingatkan baca Al-Mulk 10 malam","Remind me Al-Mulk at 10pm","sunat/quran/s"],
["Ingatkan puasa sunat Isnin","Remind me to fast on Monday","sunat/amal/puasa"],["Ingatkan zikir petang","Remind me evening dhikr","sunat/wirid"],["Ingatkan telefon ibu Ahad","Remind me to call Mum on Sunday",""],
["Ingatkan bayar sewa 1hb","Remind me rent on the 1st","fin/komitmen"],["Ingatkan bayar Astro 15hb","Remind me Astro bill on the 15th",""],["Ingatkan buang sampah Selasa","Remind me bins on Tuesday",""],
["Ingatkan minum air setiap jam","Remind me to drink water hourly","cal/senaman/health"],["Ingatkan tidur 11 malam","Remind me to sleep at 11pm",""],["Ingatkan servis kereta bulan depan","Remind me car service next month","alat/keluarga/kereta"],
["Ingatkan perbaharui cukai jalan","Remind me to renew road tax","alat/keluarga/kereta"],["Pemasa masak nasi 15 minit","15-minute rice timer","alat/kit/sw"],["Pemasa rebus telur 7 minit","7-minute egg timer","alat/kit/sw"],
["Pemasa senaman 1 minit","1-minute exercise timer","alat/kit/sw"],["Pemasa tilawah 20 minit","20-minute recitation timer","alat/kit/sw"],["Pemasa main anak 30 minit","30-minute playtime timer","alat/kit/sw"],
["Kira detik 10 saat","10-second countdown","alat/kit/cd"],["Hidupkan bunyi semula","Turn the sound back on",""],["Mod senyap waktu solat","Silent during prayer times","more/makluman"],
["Senyap hingga Isyak","Silent until Isyak",""],["Tambah RM8 kopi","Add RM8 coffee","fin/belanja"],["Tambah RM150 barang dapur","Add RM150 groceries","fin/belanja"],
["Tambah RM60 bil telefon","Add RM60 phone bill","fin/belanja"],["Tambah RM25 parkir","Add RM25 parking","alat/keluarga/kereta"],["Tambah RM35 tol minggu ini","Add RM35 tolls this week","alat/keluarga/kereta"],
["Catat RM300 yuran sekolah","Log RM300 school fees","fin/belanja"],["Catat RM120 bil api","Log RM120 electricity bill","fin/belanja"],["Catat gaji masuk RM4,200","Log RM4,200 salary in","fin/belanja"],
["Ali bayar balik RM50","Ali paid back RM50","fin/hutang"],["Saya pinjam RM100 dari Siti","I borrowed RM100 from Siti","fin/hutang"],["Bahagi RM240 untuk 6 orang","Split RM240 between 6","fin/bahagi"],
["Bahagi bil RM96 + 10% servis","Split RM96 plus 10% service","fin/bahagi"],["Isi minyak RM50","Fuel RM50","alat/keluarga/kereta"],["Tukar tayar RM400","New tyres RM400","alat/keluarga/kereta"],
["Tukar minyak hitam RM180","Oil change RM180","alat/keluarga/kereta"],["Cuci kereta RM15","Car wash RM15","alat/keluarga/kereta"],["Saman RM150 bayar bila?","RM150 fine: when to pay?","alat/keluarga/kereta"],
["Berapa RM1000 dalam USD?","RM1000 in USD?","fin/tukaran"],["Berapa 500 riyal dalam RM?","500 riyal in RM?","fin/tukaran"],["15% diskaun RM89","15% off RM89","alat/kit/sci"],
["Cukai SST 8% atas RM250","8% SST on RM250","alat/kit/sci"],["Simpan RM200 sebulan, 10 tahun?","RM200 a month for 10 years?","alat/kit/sci"],["Gaji RM3,500: berapa simpan?","How much to save from RM3,500?","fin/belanja"],
["Kos sewa rumah ideal","An ideal rent for my salary","fin/belanja"],["KWSP 11% daripada RM4,000","11% EPF of RM4,000","alat/kit/sci"],["Pinjaman rumah RM400k 35 tahun","RM400k home loan, 35 years","alat/kit/loan"],
["Ansuran kereta RM60k 9 tahun","RM60k car loan, 9 years","alat/kit/loan"],["Hibah dan wasiat bezanya?","Hibah vs wasiat","learn/bahasa/fiqh/1"],["Zakat ASB berapa?","Zakat on ASB?","fin/zakat"],
["Zakat KWSP perlu?","Is zakat due on EPF?","fin/zakat"],["Nisab zakat tahun ini","This year's zakat nisab","fin/zakat"],["Sedekah jariah contoh","Examples of sadaqah jariah","sunat/amal/sedekah"],
["Wakaf tunai apa?","What is cash waqf?","sunat/amal/sedekah"],["Kalori teh tarik","Calories in teh tarik","alat/halal/kal"],["Kalori mi goreng","Calories in fried noodles","alat/halal/kal"],
["Kalori kurma 3 biji","Calories in 3 dates","alat/halal/kal"],["Sarapan sihat bawah 400 kalori","A healthy breakfast under 400 kcal","alat/halal/kal"],["Menu sahur tahan lama","A sahur that keeps me full","alat/halal/plan"],
["Menu berbuka ringkas","A simple iftar menu","alat/halal/plan"],["Resepi bubur lambuk","Bubur lambuk recipe","alat/halal/list"],["Resepi rendang daging","Beef rendang recipe","alat/halal/list"],
["Resepi kuih untuk raya","Raya kuih recipe","alat/halal/list"],["Resepi bekal sekolah","School lunchbox ideas","alat/halal/list"],["Gantian halal untuk wain masak","Halal swap for cooking wine","alat/halal/check"],
["Gelatin halal atau tidak?","Is gelatin halal?","alat/halal/check"],["Coklat ini ada logo halal?","Does this chocolate have a halal logo?","alat/halal/check"],["Pengesahan halal JAKIM","JAKIM halal check","alat/halal/check"],
["Langkah 10,000 hari ini?","Did I walk 10,000 steps today?","cal/senaman/track"],["Regangan selepas lari","Stretches after a run","cal/senaman/moves"],["Senaman sakit belakang","Exercises for back pain","cal/senaman/moves"],
["Senaman untuk warga emas","Exercises for the elderly","cal/senaman/moves"],["Kadar nadi normal","Normal heart rate","cal/senaman/health"],["Tekanan darah 140/90 tinggi?","Is 140/90 high?","cal/senaman/health"],
["Gula darah selepas makan normal","Normal sugar after eating","cal/senaman/health"],["Berat ideal untuk 160cm","Ideal weight for 160 cm","cal/senaman/body"],["Tidur berapa jam cukup?","How many hours of sleep?","cal/senaman/health"],
["Kasut sekolah saiz berapa?","What school shoe size?","cal/trip"],["Saiz kaki saya","My foot size","cal/trip"],["Kasut untuk badminton","Shoes for badminton","cal/trip"],
["Larian 10km dalam 1 jam: kadar?","10 km in 1 hour: pace?","cal/senaman/track"],["Kalori terbakar jalan 30 minit","Calories burnt walking 30 min","cal/senaman/track"],["Buka Al-Fatihah","Open Al-Fatihah","sunat/quran"],
["Buka Juz Amma","Open Juz Amma","sunat/quran/j"],["Buka juz 15","Open juz 15","sunat/quran/j"],["Buka Ar-Rahman","Open Ar-Rahman","sunat/quran"],
["Buka Maryam","Open Maryam","sunat/quran"],["Buka Yusuf ayat 4","Open Yusuf verse 4","sunat/quran"],["Buka An-Nur ayat 35","Open An-Nur verse 35","sunat/quran"],
["Buka Al-Hujurat","Open Al-Hujurat","sunat/quran"],["Buka Luqman ayat 13","Open Luqman verse 13","sunat/quran"],["Buka As-Sajdah","Open As-Sajdah","sunat/quran"],
["Dengar Al-Kahf","Listen to Al-Kahf","sunat/quran/s"],["Ulang ayat 5 kali untuk hafal","Repeat a verse 5 times to memorise","sunat/quran"],["Hafal An-Nas","Memorise An-Nas","sunat/quran"],
["Hafal Al-Asr","Memorise Al-Asr","sunat/quran"],["Semak hafalan Al-Falaq","Test my Al-Falaq memorisation","sunat/quran"],["Tadabbur Al-Asr","Reflect on Al-Asr","sunat/quran"],
["Asbabun nuzul Al-Kauthar","Why Al-Kawthar was revealed","sunat/quran"],["Ayat tentang syukur","A verse about gratitude","sunat/quran"],["Ayat tentang ibu bapa","A verse about parents","sunat/quran"],
["Ayat tentang rezeki","A verse about provision","sunat/quran"],["Ayat tentang taubat","A verse about repentance","sunat/quran"],["Ayat tentang ilmu","A verse about knowledge","sunat/quran"],
["Ayat tentang doa","A verse about dua","sunat/quran"],["Ayat penenang hati","A verse to calm the heart","sunat/quran"],["Ayat ruqyah","Ruqyah verses","sunat/doa/pelindung"],
["Surah apa paling panjang?","Which surah is the longest?","sunat/quran"],["Berapa ayat dalam Al-Quran?","How many verses in the Quran?","sunat/quran"],["Surah Makkiyah dan Madaniyah","Makkan and Madinan surahs","sunat/quran"],
["Sambung bacaan terakhir","Continue my last reading","sunat/quran"],["Khatam dalam Ramadan: jadual","Finish the Quran in Ramadan: plan","sunat/quran"],["Tadarus 2 muka sehari","2 pages a day reading plan","sunat/quran"],
["Penanda bacaan saya","My reading bookmark","sunat/quran"],["Waktu mustajab doa","Times when dua is answered","sunat/doa"],["Malam Lailatulqadar tanda","Signs of Laylatul Qadr","solat/ssunat/khas"],
["Iktikaf cara","How to do i'tikaf","solat/ssunat"],["Qiamullail susunan","Qiyamullail order","solat/ssunat/rutin"],["Tahajud berapa rakaat?","How many rakaat is tahajjud?","solat/ssunat/rutin"],
["Solat sunat rawatib","Rawatib sunnah prayers","solat/ssunat/rutin"],["Solat Jumaat untuk musafir?","Jumuah for travellers?","learn/panduan/solat/musafir"],["Masbuk: cara sambung","Joining late: what to do","learn/bahasa/fiqh/0"],
["Qada solat yang tertinggal","Making up missed prayers","learn/bahasa/fiqh/0"],["Azan dan iqamah lafaz","Words of adhan and iqamah","learn/bahasa/fiqh/0"],["Doa iftitah","Opening dua in prayer","learn/panduan/solat/bacaan"],
["Tahiyat akhir bacaan","Final tashahhud reading","learn/panduan/solat/bacaan"],["Selawat ke atas Nabi","Salawat on the Prophet","sunat/doa/2/33"],["Selawat syifa","Salawat for healing","sunat/doa/2/33"],
["Istighfar penghulu","Sayyidul istighfar","solat/zikir"],["Zikir 100 kali sehari","A dhikr 100 times a day","solat/zikir"],["Hasbunallah wanikmal wakil","Hasbunallah wa ni'mal wakil","solat/zikir"],
["Bacaan sebelum tidur Nabi","What the Prophet read before sleep","sunat/doa/0/5"],["Adab makan sunnah","Sunnah manners of eating","sunat/doa/0/19"],["Adab tetamu","Manners of a guest","sunat/doa/0/19"],
["Adab di masjid","Manners in the mosque","sunat/doa/0/19"],["Adab bersin","Sunnah when sneezing","sunat/doa/0/19"],["Adab menziarahi orang sakit","Visiting the sick","sunat/doa/1/14"],
["Hak jiran dalam Islam","Neighbours' rights in Islam","solat/ssunat"],["Birrul walidain","Kindness to parents","sunat/doa/1/24"],["Akhlak Rasulullah","The Prophet's character","learn/bahasa/sirah"],
["Kisah Nabi Yunus","Story of Prophet Yunus","learn/kisah/nabi"],["Kisah Nabi Ibrahim","Story of Prophet Ibrahim","learn/kisah/nabi"],["Kisah Nabi Musa ringkas","Prophet Musa in short","learn/kisah/nabi"],
["Kisah Nabi Yusuf untuk anak","Prophet Yusuf for kids","learn/kisah/nabi"],["Kisah Nabi Nuh dan bahtera","Prophet Nuh and the ark","learn/kisah/nabi"],["Hijrah ke Madinah","The Hijrah to Madinah","learn/bahasa/sirah"],
["Perang Badar ringkas","The Battle of Badr in short","learn/bahasa/sirah"],["Peristiwa Israk Mikraj","Isra and Mi'raj","learn/bahasa/sirah"],["Isteri-isteri Rasulullah","Wives of the Prophet","learn/bahasa/sirah"],
["Abu Bakar As-Siddiq","Abu Bakr as-Siddiq","learn/bahasa/sahabat"],["Umar Al-Khattab","Umar ibn al-Khattab","learn/bahasa/sahabat"],["Uthman bin Affan","Uthman ibn Affan","learn/bahasa/sahabat"],
["Ali bin Abi Talib","Ali ibn Abi Talib","learn/bahasa/sahabat"],["Khadijah r.a.","Khadijah, may Allah be pleased with her","learn/bahasa/sahabat"],["Bilal bin Rabah","Bilal ibn Rabah","learn/bahasa/sahabat"],
["Kisah Ashabul Kahfi","People of the Cave","sunat/quran/s"],["Rukun Iman 6","The 6 pillars of iman","learn/bahasa/fiqh/0"],["Rukun Islam 5","The 5 pillars of Islam","learn/bahasa/fiqh/0"],
["Sifat 20","The 20 attributes of Allah","learn/bahasa/fiqh/0"],["Maksud syahadah","Meaning of the shahadah","learn/bahasa/glosari"],["Malam Nisfu Syaaban amalan","Nisfu Sha'ban deeds","solat/ssunat/khas"],
["Maulidur Rasul bila?","When is Mawlid?","solat/ssunat/khas"],["Awal Muharram bila?","When is Awal Muharram?","solat/ssunat/khas"],["Hari Raya Puasa tahun depan","Eid al-Fitr next year","solat/ssunat/khas"],
["Takbir raya","Eid takbir","solat/ssunat/khas"],["Solat sunat Aidilfitri","Eid prayer","solat/ssunat/khas"],["Korban: syarat haiwan","Qurban animal conditions","solat/ssunat/sebab"],
["Agihan daging korban","Sharing the qurban meat","solat/ssunat/sebab"],["Hari tasyrik","Days of tashriq","solat/ssunat/khas"],["Bulan Haram apa?","What are the sacred months?","solat/ssunat/khas"],
["Bulan Islam ke-9","The 9th Islamic month","solat/ssunat/khas"],["📷 Isi kad waranti ini","📷 Fill in this warranty card","fin/waranti"],["📷 Resit ini untuk pelepasan cukai","📷 This receipt for tax relief","fin/cukai"],
["📷 Nota hutang ini","📷 Save this debt note","fin/hutang"],["📷 Bil ini ke komitmen","📷 This bill to my commitments","fin/komitmen"],["📷 Resit zakat ini","📷 Record this zakat receipt","fin/zakat"],
["📷 Kad nama ini ke pelanggan","📷 This business card to customers","alat/niaga/people"],["📷 Senarai harga ini ke barang","📷 This price list to my items","alat/niaga/item"],["📷 Preskripsi ini ke ubat saya","📷 This prescription to my meds","alat/keluarga/ubat"],
["📷 Bacaan tekanan darah ini","📷 This blood pressure reading","cal/senaman/health"],["📷 Kad jemputan kahwin ini","📷 This wedding invitation","cal/mesyuarat/ev"],["📷 Kad temujanji klinik","📷 This clinic appointment card","alat/keluarga/care"],
["📷 Skrin jam senaman ini","📷 This workout watch screen","cal/senaman/track"],["📷 Buku rekod bayi ini","📷 This baby record book","alat/keluarga/baby"],["📷 Invois pembekal ini","📷 This supplier invoice","alat/niaga/exp"],
["📷 Penyata bank ini","📷 This bank statement","fin/belanja"],["📷 Takwim sekolah ini","📷 This school takwim","learn/sekolah"],["📷 Poster ceramah ini","📷 This talk poster","alat/nota/karya"],
["📷 Muka surat buku ke PDF","📷 Book pages to PDF","learn/buku"],["📷 Resepi dalam majalah","📷 A recipe from a magazine","alat/halal/list"],["📷 Geran kereta ini","📷 This car grant","alat/keluarga/kereta"],
["📷 Tiket penerbangan ini","📷 This flight ticket","cal/trip"],["📷 Kad vaksin kucing","📷 Cat vaccine card","alat/keluarga/pets"],["📷 Apa nama pokok ini?","📷 What plant is this?","alat/keluarga/tanaman"],
["📷 Baca tulisan Jawi ini","📷 Read this Jawi writing","learn/bahasa/hijaiyah"],["📷 Terjemah ayat Arab ini","📷 Translate this Arabic","learn/bahasa/arab"],["📷 Kira kalori pinggan ini","📷 Calories on this plate","alat/halal/kal"],
["📷 Barang ini halal?","📷 Is this product halal?","alat/halal/check"],["📷 Ubat ini untuk apa?","📷 What is this medicine for?","alat/keluarga/ubat"],["📷 Selesaikan soalan matematik ini","📷 Solve this maths question","learn/sekolah"],
["📷 Semak kerja rumah anak","📷 Check my child's homework","learn/sekolah"],["Dengar azan Mekah","Listen to the Makkah adhan","learn/panduan/haji/live"],["Bacakan Al-Fatihah","Read Al-Fatihah aloud","sunat/quran"],
["Bacakan doa pagi","Read the morning dua aloud","sunat/wirid"],["Ajar anak Al-Ikhlas","Teach my child Al-Ikhlas","learn/kisah"],["Ajar anak rukun solat","Teach my child the pillars of prayer","learn/panduan/solat/solat"],
["Ajar anak wuduk","Teach my child wudu","learn/panduan/bersuci/wudhu"],["Ajar anak huruf Jawi","Teach my child Jawi","learn/bahasa/hijaiyah"],["Ajar anak sifir 7","Teach my child the 7 times table","learn/sekolah"],
["Cerita sebelum tidur Islam","An Islamic bedtime story","learn/kisah"],["Kuiz Asmaul Husna","A quiz on the names of Allah","solat/zikir/asma"],["Kuiz 25 nabi","A quiz on the 25 prophets","learn/bahasa/nabi"],
["Kuiz rukun Islam untuk anak","Pillars of Islam quiz for kids","learn/kisah/kg-learn"],["Kuiz tajwid","A tajweed quiz","learn/bahasa/tajwid"],["Kuiz sirah Tahun 5","Year 5 sirah quiz","learn/bahasa/sirah"],
["Teka nama surah","Guess the surah","learn/kisah/kg-word"],["Teka bendera negara","Guess the country flag","learn/kisah/kg-geo"],["Ibu negara Turki?","Capital of Turkey?","learn/kisah/kg-geo"],
["Berapa jauh Mekah dari KL?","How far is Makkah from KL?","learn/panduan/haji/diy"],["Masa di London sekarang","Time in London now","learn/kisah/kg-geo"],["Cuaca hari ini","Today's weather","solat/kiblat"],
["Hujan petang ini?","Rain this afternoon?","solat/kiblat"],["Matahari terbenam pukul berapa?","What time is sunset?","solat/kiblat"],["Bulan sabit Rejab dilihat?","Was the Rajab crescent seen?","learn/panduan/falak"],
["Fasa bulan malam ini","Tonight's moon phase","learn/panduan/falak"],["Gerhana bulan seterusnya","Next lunar eclipse","learn/panduan/falak"],["Arah kiblat dari Tokyo","Qibla direction from Tokyo","solat/kiblat"],
["Masjid terdekat","The nearest mosque","cal/trip"],["Surau terdekat","The nearest surau","cal/trip"],["Restoran halal berhampiran","Halal restaurants nearby","cal/trip"],
["Stesen minyak terdekat","The nearest petrol station","cal/trip"],["Wi-Fi percuma berhampiran","Free Wi-Fi nearby","alat/kit/wifi"],["Kongsi lokasi dengan keluarga","Share my location with family","more/keluarga"],
["Di mana anak saya sekarang?","Where is my child now?","more/keluarga"],["Mesej semua ahli kumpulan","Message all group members","alat/kumpulan"],["Buat undian dalam kumpulan","Make a poll in my group","alat/kumpulan"],
["Rancang usrah Jumaat","Plan Friday's usrah","alat/kumpulan"],["Jadual mengaji anak","My child's Quran class schedule","alat/kumpulan"],["Yuran mengaji bulan ini","This month's Quran class fee","alat/kumpulan"],
["Kehadiran kelas hari ini","Today's class attendance","alat/kumpulan"],["Rekod markah murid","Record student marks","alat/kumpulan"],["Buat soalan ujian","Make test questions","alat/kumpulan"],
["Rancangan pengajaran harian","A daily lesson plan","alat/kumpulan"],["Laporan prestasi murid","A student progress report","alat/kumpulan"],["Sijil penghargaan untuk murid","A certificate for a student","alat/kumpulan"],
["Surat cuti sakit anak","A sick-leave letter for my child","alat/nota/dokumen"],["Surat kebenaran rombongan","A school trip permission letter","alat/nota/dokumen"],["Karangan tentang ibu","An essay about my mother","alat/nota/dokumen"],
["Tolong tulis ucapan raya","Write a Raya greeting","alat/nota/kad"],["Tolong tulis kapsyen jualan","Write a sales caption","alat/nota/karya"],["Tolong tulis jemputan kenduri","Write a kenduri invitation","cal/mesyuarat/ev"],
["Tolong tulis takziah","Write a condolence message","alat/nota/kad"],["Tolong tulis ucapan perkahwinan","Write a wedding wish","alat/nota/kad"],["Ringkaskan khutbah ini","Summarise this khutbah","iman/solat"],
["Terjemah ke bahasa Arab","Translate into Arabic","learn/bahasa/arab"],["Sebut perkataan ini dalam Arab","Say this word in Arabic","learn/bahasa/arab"],["Maksud insya-Allah","Meaning of insha'Allah","learn/bahasa/glosari"],
["Bila sebut masya-Allah?","When to say masha'Allah?","sunat/doa/0/19"],["Ucapan tahniah dalam Islam","Congratulations in Islam","sunat/doa/0/19"],["Nama bayi lelaki Islam","Islamic boy names","alat/keluarga/baby"],
["Nama bayi perempuan dan maksud","Girl names with meanings","alat/keluarga/baby"],["Tahnik bayi cara","How to do tahnik","solat/ssunat/sebab"],["Azan di telinga bayi","Adhan in a newborn's ear","solat/ssunat/sebab"],
["Cukur jambul bila?","When to shave the baby's hair?","solat/ssunat/sebab"],["Khatan umur berapa?","What age for circumcision?","solat/ssunat/sebab"],["Hak isteri dalam Islam","A wife's rights in Islam","learn/bahasa/fiqh/2"],
["Nafkah anak selepas cerai","Child support after divorce","learn/bahasa/fiqh/2"],["Iddah berapa lama?","How long is iddah?","learn/bahasa/fiqh/2"],["Mas kahwin minimum Selangor","Minimum mahr in Selangor","learn/bahasa/fiqh/2"],
["Doa pengantin","Dua for the newlyweds","sunat/doa/1/9"],["Doa masuk rumah baru","Dua for a new house","sunat/doa/0/1"],["Doa memulakan perniagaan","Dua for starting a business","sunat/doa/1/12"],
["Doa ketika gempa","Dua during an earthquake","sunat/doa/0/18"],["Doa melihat anak bulan","Dua on seeing the new moon","sunat/doa/0/18"],["Doa berbuka puasa","Dua for breaking the fast","sunat/doa/0/7"],
["Doa selepas wuduk","Dua after wudu","sunat/doa/0/3"],["Doa ketika memakai baju","Dua when dressing","sunat/doa/0/6"],["Doa naik kereta","Dua for getting into a car","sunat/doa/0/2"],
["Doa ketika takut","Dua when afraid","sunat/doa/1/26"],["Doa minta jodoh","Dua for a spouse","sunat/doa/1/9"],["Doa untuk orang meninggal","Dua for the deceased","sunat/doa/1/14"],
["Doa akhir tahun Hijrah","End of Hijri year dua","sunat/doa/0/7"],["Doa awal tahun Hijrah","Start of Hijri year dua","sunat/doa/0/7"]];
/* 0.9.01: the same links for questions typed in your own words (short ones), first rule that matches wins */
var LINKS = [
[/next ramadan|ramadan tahun/i,"cal/statistik/h"],
[/shoe|kasut|foot size|saiz kaki/i,"cal/trip"],
[/nearest mosque|masjid terdekat|nearest surau|surau terdekat|halal restaurants|restoran halal|petrol station|stesen minyak/i,"cal/trip"],
[/manners|adab|masha|congratulations|tahniah/i,"sunat/doa/0/19"],
[/visiting the sick|orang sakit/i,"sunat/doa/1/14"],
[/neighbours|jiran|qailulah|islamic reminder|peringatan islam/i,"solat/ssunat"],
[/bank statement|penyata bank/i,"fin/belanja"],
[/open the planner|buka perancang/i,"cal/bulan"],
[/a month for|sebulan,/i,"alat/kit/loan"],
[/weather|cuaca|will it rain|akan hujan|temperature|suhu hari|rain this|hujan petang|sunset|terbenam/i,"solat/kiblat"],
[/exchange rate|kadar tukaran|riyal|\byen\b|\busd\b|rm.* in usd|dalam rm|convert rm|tukar rm/i,"fin/tukaran"],
[/gold price|harga emas/i,"fin/tukaran"],
[/qibla camera|kamera kiblat/i,"solat/kiblat/cam"],
[/qibla compass|kompas kiblat|compass/i,"solat/kiblat/c"],
[/qibla|kiblat/i,"solat/kiblat"],
[/prayer zone|zon waktu|prayer time method|kaedah kiraan/i,"more/lokasi"],
[/location and time|lokasi dan waktu/i,"more/lokasi"],
[/rakaat counter settings|tetapan kiraan rakaat/i,"more/rakaat"],
[/count rakaat|kira rakaat|rakaat counter|kiraan rakaat/i,"solat/rakaat"],
[/tarawih/i,"solat/rakaat"],
[/adhan for|azan penuh|turn off the .* adhan|matikan azan|reminder before prayer|peringatan sebelum waktu|notification sound|bunyi notifikasi|alert settings|tetapan amaran/i,"more/makluman"],
[/makkah adhan|azan mekah/i,"learn/panduan/haji/live"],
[/makkah live|madinah live|mekah secara langsung|madinah secara langsung|siaran langsung/i,"learn/dengar/live"],
[/time in makkah|waktu di mekah|prayer times in makkah|waktu solat di mekah/i,"learn/panduan/haji/live"],
[/prayer times?|waktu solat|when is (subuh|zohor|asar|maghrib|isyak|dhuha|imsak)|what time is (imsak|isyak|subuh)|until (maghrib|asar)|ke asar|lagi maghrib|bila subuh|isyak pukul|imsak pukul|dhuha (start|bermula)|still time for sahur|sempat sahur/i,"solat/waktu"],
[/digital tasbih|tasbih digital|tasbih 33/i,"solat/zikir/tasbih"],
[/tasbih count|tasbih selepas|after prayer|selepas solat|after-prayer/i,"solat/zikir/after"],
[/names of allah|asmaul husna|99 nama|meaning of ar-rahman|maksud ar-rahman|al-wadud/i,"solat/zikir/asma"],
[/my own dhikr|zikir saya sendiri/i,"solat/zikir/mine"],
[/ma'thurat pagi|morning ma'thurat/i,"sunat/mathurat/p"],
[/ma'thurat petang|evening ma'thurat/i,"sunat/mathurat/e"],
[/ma'thurat/i,"sunat/mathurat"],
[/wirid|morning dhikr|zikir pagi|evening dhikr|zikir petang/i,"sunat/wirid"],
[/dhikr 100|zikir 100|hasbunallah|sayyidul istighfar|istighfar penghulu/i,"solat/zikir"],
[/favourite dua|doa kegemaran|dua to favourites|doa ke kegemaran/i,"sunat/doa/fav"],
[/eating dua|doa makan|after eating|selepas makan|before eating/i,"sunat/doa/0/0"],
[/entering the house|masuk rumah|leaving the house|keluar rumah|new house|rumah baru/i,"sunat/doa/0/1"],
[/dua for travelling|naik kenderaan|getting into a car|naik kereta|for a flight|kapal terbang/i,"sunat/doa/0/2"],
[/toilet|tandas|after wudu|selepas wuduk/i,"sunat/doa/0/3"],
[/entering the mosque|masuk masjid|tahiyatul masjid/i,"sunat/doa/0/4"],
[/before sleeping|sebelum tidur|waking up|bangun tidur|before sleep|before sleeping/i,"sunat/doa/0/5"],
[/dressing|memakai baju/i,"sunat/doa/0/6"],
[/when it rains|ketika hujan|earthquake|gempa|new moon|anak bulan/i,"sunat/doa/0/18"],
[/after the adhan|selepas azan/i,"sunat/doa/0/21"],
[/newlyweds|pengantin|for a spouse|minta jodoh/i,"sunat/doa/1/9"],
[/for provision|murah rezeki|starting a business|memulakan perniagaan/i,"sunat/doa/1/12"],
[/before studying|sebelum belajar/i,"sunat/doa/1/13"],
[/when sick|ketika sakit/i,"sunat/doa/1/11"],
[/for the deceased|orang meninggal/i,"sunat/doa/1/14"],
[/dua for my children|doa untuk anak/i,"sunat/doa/1/23"],
[/for parents|ibu bapa/i,"sunat/doa/1/24"],
[/when afraid|ketika takut|in times of worry|susah hati|when angry|ketika marah/i,"sunat/doa/1/26"],
[/istikharah/i,"sunat/doa/1/27"],
[/salawat|selawat/i,"sunat/doa/2/33"],
[/grave visit|ziarah kubur|at a grave/i,"sunat/doa/2/32"],
[/ruqyah/i,"sunat/doa/pelindung"],
[/breaking the fast|berbuka puasa|hijri year dua|tahun hijrah/i,"sunat/doa/0/7"],
[/\bdua\b|\bdoa\b/i,"sunat/doa"],
[/khutbah/i,"iman/solat"],
[/al-kahf|al-mulk|last 2 verses|dua ayat akhir|ayat al-kursi|ayat kursi/i,"sunat/quran/s"],
[/yasin|tahlil/i,"sunat/tahlil"],
[/sadaqah jar|balang sedekah/i,"sunat/amal/balang"],
[/sadaqah|sedekah|waqf|wakaf/i,"sunat/amal/sedekah"],
[/\bfasts?\b|fasting|puasa|ashura|asyura|arafah|shawwal|syawal|fidyah/i,"sunat/amal/puasa"],
[/sunnah deeds|amalan harian|sunnah when|amalan ketika|amalan sebelum|good deeds|amalan bulan|amalan malam|deeds on/i,"solat/ssunat"],
[/nisfu|mawlid|maulid|muharram|laylatul|lailatulqadar|eid|raya haji|hari raya|takbir|tashriq|tasyrik|sacred months|bulan haram|9th islamic|bulan islam/i,"solat/ssunat/khas"],
[/qurban|korban|aqiqah|tahnik|newborn|cukur jambul|circumcision|khatan/i,"solat/ssunat/sebab"],
[/wudu|wuduk/i,"learn/panduan/bersuci/wudhu"],
[/ghusl|mandi wajib/i,"learn/panduan/bersuci/x_mandi"],
[/tayammum/i,"learn/panduan/bersuci/x_tayammum"],
[/istinja|najis/i,"learn/panduan/bersuci/x_istinja"],
[/period tracker|jejak haid|next period|haid seterusnya/i,"cal/statistik/haid"],
[/periods and prayer|haid dan solat|nifas|haid/i,"learn/panduan/bersuci/haid"],
[/guided prayer|solat berpandu/i,"learn/panduan/solat/prac"],
[/new muslims|mualaf|pillars of prayer|rukun solat/i,"learn/panduan/solat/solat"],
[/readings in solat|bacaan dalam solat|opening dua|iftitah|tashahhud|tahiyat|qunut/i,"learn/panduan/solat/bacaan"],
[/praying when sick|solat ketika sakit|praying seated|solat duduk/i,"learn/panduan/solat/sakit"],
[/travelling|musafir|combining prayers|jamak|travellers/i,"learn/panduan/solat/musafir"],
[/sujud sahwi|witr|witir|hajat|taubat|repentance prayer|prayer of|eclipse prayer|solat gerhana|tahajud|tahajjud|qiyam|qiam|rawatib|sunnah before subuh|sunat sebelum subuh|mu'akkadah|muakkad|dhuha/i,"solat/ssunat/rutin"],
[/joining late|masbuk|missed prayer|qada solat|solat qada|funeral prayer|solat jenazah|adhan and iqamah|azan dan iqamah|breaks wudu|batalkan wuduk/i,"learn/bahasa/fiqh/0"],
[/hajj and umrah in 3d|haji dan umrah 3d/i,"learn/panduan/haji/3d"],
[/tawaf rounds|pusingan tawaf|sa'ie|saie/i,"learn/panduan/haji/tawaf"],
[/umrah|haji|hajj|ihram|miqat|makkah|mekah|madinah|tawaf|dam umrah/i,"learn/panduan/haji/diy"],
[/mind map|peta minda/i,"learn/bahasa/fiqh/map"],
[/riba|transactions|muamalat|hibah|wasiat|faraid/i,"learn/bahasa/fiqh/1"],
[/nikah|marriage|munakahat|iddah|mahr|mas kahwin|wife's rights|isteri dalam|child support|nafkah/i,"learn/bahasa/fiqh/2"],
[/hudud|criminal|jenayah/i,"learn/bahasa/fiqh/3"],
[/fiqh/i,"learn/bahasa/fiqh/0"],
[/learn arabic|bahasa arab|in arabic|dalam arab|arabic writing|ayat arab/i,"learn/bahasa/arab"],
[/pksk/i,"learn/bahasa/pksk"],
[/25 prophets|25 nabi/i,"learn/bahasa/nabi"],
[/prophet (yunus|ibrahim|musa|yusuf|nuh)|nabi (yunus|ibrahim|musa|yusuf|nuh)/i,"learn/kisah/nabi"],
[/companions|sahabat|abu bakr|abu bakar|umar|uthman|ali ibn|ali bin|khadijah|bilal|cave|kahfi/i,"learn/bahasa/sahabat"],
[/sirah|hijrah to|hijrah ke|badr|badar|isra|israk|wives of the prophet|isteri-isteri|prophet's character|akhlak rasulullah/i,"learn/bahasa/sirah"],
[/read the quran|baca al-quran/i,"learn/bahasa/iqra"],
[/tajweed|tajwid|mad rules|hukum mad|idgham|qalqalah|noon sakinah|nun mati/i,"learn/bahasa/tajwid"],
[/jawi|arabic letters|huruf hijaiyah/i,"learn/bahasa/hijaiyah"],
[/quran words|perkataan al-quran/i,"learn/bahasa/qwords"],
[/meaning of|maksud|glossary|glosari/i,"learn/bahasa/glosari"],
[/hadith|hadis/i,"learn/kisah/n40"],
[/pillars of iman|rukun iman|pillars of islam|rukun islam|attributes of allah|sifat 20|shahadah|syahadah/i,"learn/bahasa/fiqh/0"],
[/open juz|buka juz|juz amma/i,"sunat/quran/j"],
[/school takwim|takwim sekolah|takwim|school holiday|cuti sekolah|exams|peperiksaan/i,"learn/sekolah"],
[/homework|kerja rumah|revise|ulang kaji|syllabus|silibus|science quiz|kuiz sains|times table|sifir|my child's classes|jadual kelas|school timetable|jadual sekolah|maths question|soalan matematik/i,"learn/sekolah"],
[/open school|buka sekolah|class attendance|kehadiran|student marks|markah murid|test questions|soalan ujian|lesson plan|rancangan pengajaran|progress report|laporan prestasi|certificate for a student|sijil penghargaan|quran class|kelas mengaji|mengaji/i,"alat/kumpulan"],
[/storybook|buku cerita|open books|buka buku|pdf|book pages/i,"learn/buku"],
[/3d chess|catur/i,"learn/panduan/chess"],
[/history timeline|sejarah islam/i,"learn/panduan/sejarah"],
[/astronomy|astronomi|moon phase|fasa bulan|eclipse|gerhana|crescent|bulan sabit/i,"learn/panduan/falak"],
[/algebra|khwarizmi/i,"learn/panduan/sci/algebra"],
[/ibn sina|ibnu sina/i,"learn/panduan/sci/medicine"],
[/optics|optik|haytham|haitham/i,"learn/panduan/sci/optics"],
[/idrisi/i,"learn/panduan/sci/geo"],
[/jazari/i,"learn/panduan/sci/automata"],
[/water engineering|kejuruteraan air/i,"learn/panduan/sci/water"],
[/kindi|secret codes|kod rahsia/i,"learn/panduan/sci/crypto"],
[/andalus/i,"learn/panduan/sci/botany"],
[/jabir/i,"learn/panduan/sci/chem"],
[/science in islamic|sains dalam sejarah/i,"learn/panduan/sci"],
[/open explore|buka teroka/i,"learn/panduan"],
[/radio|ikim/i,"learn/dengar/radio"],
[/podcast/i,"learn/dengar/podcast"],
[/world news|berita dunia/i,"learn/dengar/news"],
[/cities and countries|bandar dan negara|country flag|bendera|capital of|ibu negara|how far is|berapa jauh|time in london|masa di london/i,"learn/kisah/kg-geo"],
[/word games|permainan perkataan|guess the surah|teka nama surah|riddles|teka-teki/i,"learn/kisah/kg-word"],
[/sudoku|kakuro/i,"learn/kisah/kg-num"],
[/learn and play|belajar sambil|quiz|kuiz/i,"learn/kisah/kg-learn"],
[/bedtime story|cerita sebelum tidur|teach my child|ajar anak/i,"learn/kisah"],
[/kids mode|mod kanak-kanak/i,"home/kids"],
[/home widgets|widget/i,"home/w"],
[/shortcut|pintasan/i,"home"],
[/planner profile|profil saya dalam perancang/i,"cal/bulan/me"],
[/today's tasks|tugasan hari ini|add a task|tambah tugasan|on tomorrow|jadual saya esok/i,"cal/bulan/today"],
[/plan this week|rancang minggu ini/i,"cal/bulan/plan"],
[/goal|matlamat/i,"cal/bulan/goals"],
[/habit|tabiat/i,"cal/bulan/habits"],
[/focus|fokus|pomodoro/i,"cal/bulan/focus"],
[/family event|acara keluarga|family dinner/i,"cal/bulan/fam"],
[/open gather|buka himpun|kenduri|guest list|senarai tetamu|wedding invitation|jemputan kahwin/i,"cal/mesyuarat/ev"],
[/meeting|mesyuarat/i,"cal/mesyuarat/list"],
[/speaker to|pembesar suara/i,"cal/mesyuarat/spk"],
[/walkie/i,"cal/mesyuarat/wt"],
[/trip|perjalanan|flight ticket|tiket penerbangan|melaka/i,"cal/trip"],
[/open move|buka gerak|run tracker|jejak larian|track a run|bike ride|kayuhan/i,"cal/senaman"],
[/body measurement|ukuran badan|my body|bmi|ideal weight|berat ideal/i,"cal/senaman/body"],
[/no equipment|tanpa alat|back pain|sakit belakang|stretches|regangan|for the elderly|warga emas$/i,"cal/senaman/moves"],
[/workout routine|rutin senaman/i,"cal/senaman/rutin"],
[/plan this week's workouts|rancang senaman/i,"cal/senaman/plan"],
[/log today's workout|rekod senaman|workout stats|statistik senaman|watch screen|jam senaman|\bsteps\b|langkah|calories burnt|kalori terbakar|\bpace\b|min\/km|\bkm\b|heart rate|kadar nadi/i,"cal/senaman/track"],
[/blood pressure|tekanan darah|blood sugar|gula darah|sugar after|heart rate|kadar nadi|hours slept|jam tidur|hours of sleep|tidur berapa|water a day|minum air/i,"cal/senaman/health"],
[/letter exercises|senaman huruf/i,"cal/senaman/huruf"],
[/gregorian|masihi/i,"cal/statistik/g"],
[/hijri|hijrah/i,"cal/statistik/h"],
[/fasts i still|qada puasa|fidyah/i,"cal/statistik/haid"],
[/family tree|salasilah|family member|ahli keluarga/i,"alat/keluarga/tree"],
[/birthday|hari jadi|hari lahir/i,"alat/keluarga/bday"],
[/baby|bayi|girl names|boy names/i,"alat/keluarga/baby"],
[/elderly parents|ibu bapa tua|dad's medicine|ubat ayah|clinic appointment|temujanji|caring/i,"alat/keluarga/care"],
[/\bpets?\b|haiwan|cat vaccine|vaksin kucing|kucing/i,"alat/keluarga/pets"],
[/my meds|ubat saya|medicine|ubat|prescription|preskripsi/i,"alat/keluarga/ubat"],
[/\bcars?\b|car's|kereta|road tax|cukai jalan|\bfuel\b|isi minyak|minyak hitam|tyres|tayar|car wash|parking|parkir|\btolls?\b|\btol\b|fine:|saman/i,"alat/keluarga/kereta"],
[/plant|pokok/i,"alat/keluarga/tanaman"],
[/group|kumpulan|usrah|poll|undian/i,"alat/kumpulan"],
[/recipe|resepi|rendang|bubur|kuih|lunchbox|bekal/i,"alat/halal/list"],
[/menu|sahur|iftar|berbuka|breakfast|sarapan/i,"alat/halal/plan"],
[/shopping list|senarai beli/i,"alat/halal/shop"],
[/halal|e-code|kod e|e471|gelatin|jakim|wine|wain/i,"alat/halal/check"],
[/calorie|kalori/i,"alat/halal/kal"],
[/big display|paparan besar|on a tv|di tv/i,"alat/kit/paparan"],
[/\bnotes?\b|\bnota\b/i,"alat/nota/nota"],
[/greeting card|kad ucapan|raya greeting|ucapan raya|birthday card/i,"alat/nota/kad"],
[/poster|caption|kapsyen/i,"alat/nota/karya"],
[/document|dokumen|sign a pdf|tandatangan|letter|surat|essay|karangan/i,"alat/nota/dokumen"],
[/tracing|jejak tulisan/i,"alat/nota/tekap"],
[/keyboard|papan kekunci|mouse|tetikus/i,"alat/kit/kawal"],
[/calculator|kalkulator|% of|daripada rm|% off|diskaun|sst/i,"alat/kit/sci"],
[/convert inches|inci|square feet|kaki persegi|convert/i,"alat/kit/conv"],
[/quick maths|matematik pantas/i,"alat/kit/calc"],
[/level and ruler|aras|pembaris/i,"alat/kit/level"],
[/magnifier|pembesar/i,"alat/kit/lens"],
[/sound meter|meter bunyi/i,"alat/kit/db"],
[/stopwatch|jam randik/i,"alat/kit/sw"],
[/random|rawak/i,"alat/kit/pick"],
[/countdown|kira detik/i,"alat/kit/cd"],
[/measure a|ukur tinggi|ukur jarak/i,"alat/kit/meas"],
[/room layout|susun atur/i,"alat/kit/room"],
[/land area|luas tanah/i,"alat/kit/land"],
[/loan|pinjaman|hire purchase|sewa beli|instalment|ansuran/i,"alat/kit/loan"],
[/\bqr\b/i,"alat/kit/qr"],
[/grab text|ambil teks|translate this sign|terjemah papan/i,"alat/kit/ocr"],
[/electricity bill|bil elektrik|aircond/i,"alat/kit/elec"],
[/light, colour|warna dan sudut/i,"alat/kit/lux"],
[/super alarm|penggera/i,"alat/kit/alarm"],
[/remote|alat kawalan/i,"alat/kit/irr"],
[/wi-fi|wifi/i,"alat/kit/wifi"],
[/home camera|kamera rumah|baby monitor|pantau bayi|baby camera|kamera bayi/i,"alat/kit/cam"],
[/business summary|ringkasan perniagaan|net profit|untung bersih/i,"alat/niaga/papan"],
[/sell an item|jual barang/i,"alat/niaga/pos"],
[/booking|tempahan/i,"alat/niaga/book"],
[/invoice|invois|quotation|sebut harga|receipt to a customer|resit pada pelanggan/i,"alat/niaga/dok"],
[/business expense|belanja perniagaan|supplier/i,"alat/niaga/exp"],
[/customer|pelanggan|business card|kad nama/i,"alat/niaga/people"],
[/items for sale|barang jualan|price list|senarai harga/i,"alat/niaga/item"],
[/business profile|profil perniagaan/i,"alat/niaga/prof"],
[/bazaar|bazar/i,"alat/niaga"],
[/debt|hutang|\bowes?\b|borrowed|pinjam |paid back|bayar balik|berhutang/i,"fin/hutang"],
[/commitment|komitmen|instalments end|bayaran bulanan/i,"fin/komitmen"],
[/split|bahagi/i,"fin/bahagi"],
[/zakat/i,"fin/zakat"],
[/will and hibah|wasiat dan hibah|my assets|harta saya/i,"fin/wasiat"],
[/tax|cukai/i,"fin/cukai"],
[/warranty|waranti/i,"fin/waranti"],
[/expense|belanja|spend|add rm|tambah rm|log rm|catat|groceries|barang dapur|coffee|kopi|salary|gaji|budget|bajet|save from|simpan|rent|sewa rumah|epf|kwsp|savings/i,"fin/belanja"],
[/online ai|ai dalam talian|gemini key|kunci gemini|ai keys|kunci ai|which ai|ai mana|change the ai|tukar ai|ai button|butang ai/i,"more/ai"],
[/theme|tema|dark mode|mod gelap|text|tulisan|notch|takuk|display settings|tetapan paparan/i,"more/paparan"],
[/malay|melayu|english|inggeris|language|bahasa dan suara|voice|suara bacaan|qari/i,"more/bahasa"],
[/special modes|mod khas|elder mode|mod warga emas|ramadan mode|mod ramadan/i,"more/khas"],
[/family link|pautan keluarga|child's phone|telefon anak|share my location|kongsi lokasi|where is my child|di mana anak/i,"more/keluarga"],
[/back up|sandaran|restore|pulihkan|app version|versi aplikasi|suggestion|cadangan/i,"more/sandaran"],
[/tutorial/i,"more/tutorial"],
[/open settings|buka tetapan/i,"more"],
[/wake me|kejut|alarm|loceng/i,"alat/kit/alarm"],
[/timer|pemasa/i,"alat/kit/sw"],
[/surah|maryam|luqman|yusuf|yasin|\bal-|\ban-|\bar-|\bas-|verse|\bayat\b|quran|khatam|tadarus|hafal|memoris|tadabbur|recitation|tilawah|bookmark|penanda bacaan|last reading|bacaan terakhir/i,"sunat/quran"]];
function qLink(t){ var k = String(t || "").replace(/^📷\s*/, "").trim().toLowerCase(); if(!k) return "";
  for(var i = 0; i < QS.length; i++){ if(QS[i][1].replace(/^📷\s*/, "").toLowerCase() === k || QS[i][0].replace(/^📷\s*/, "").toLowerCase() === k){ qLink.exact = true; return QS[i][2] || ""; } }
  qLink.exact = false; if(k.length > 80) return ""; for(var j = 0; j < LINKS.length; j++){ if(LINKS[j][0].test(k)) return LINKS[j][1]; } return ""; }
function linkTo(m, t){ var id = qLink(t); if(!id || !H || !H.pages) return; var p = H.pages().filter(function(x){ return x.id === id; })[0]; if(!p) return;
  if(m.open && m.open.id === id) return;
  if(m.open && !qLink.exact){ if(!(m.more || []).some(function(x){ return x.id === p.id; })) m.more = (m.more || []).concat([{id: p.id, where: p.where}]).slice(0, 2); return; }   // a loose word match never replaces the page the answer found
  if(m.open){ var o = H.pages().filter(function(x){ return x.id === m.open.id; })[0]; m.more = [{id: m.open.id, where: o ? o.where : m.open.lb}].concat(m.more || []); }
  m.open = {id: p.id, lb: p.lb}; m.more = (m.more || []).filter(function(x){ return x.id !== p.id; }).slice(0, 2); }
/* 0.9.02 (owner: "all answers can give solutions 4th, 5th, 6th level deep, not just open > iman"): every answer also gets up to 3
   📍 buttons to the content inside the app (fiqh topic, guide, doa, school note, sirah, halal item…) found by TYH.deep, and an Open
   that is only a top section (Iman, Learn…) is replaced by the deepest matching page. The AI is shown the same places first. */
var deepCtx = [];
function deepStart(t){ var st = {done: false, r: [], cbs: []}, fin = function(r){ if(st.done) return; st.done = true; st.r = r || []; st.cbs.forEach(function(f){ f(st.r); }); };
  if(!H || !H.deep || String(t || "").trim().length < 3){ fin([]); return st; } try{ H.deep(t, fin, {max: 6}); }catch(e){ fin([]); } setTimeout(function(){ fin([]); }, 4000); return st; }
function deepWhen(st, ms, f){ var called = false, g = function(r){ if(called) return; called = true; f(r || []); }; if(st.done){ g(st.r); return; } st.cbs.push(g); setTimeout(function(){ g(st.r); }, ms); }
function depth(id){ return String(id || "").split("/").length; }
function deepen(m, t){ if(!m.open || depth(m.open.id) > 2 || !H || !H.pages) return; var top = m.open.id + "/";
  var d = find(t, 8).filter(function(x){ return x.id.indexOf(top) === 0 && score(t, x) >= 2; }).sort(function(a, b){ return depth(b.id) - depth(a.id); })[0]; if(!d) return;
  var o = m.open; m.open = {id: d.id, lb: d.lb}; if(depth(o.id) === 1) return; var op = H.pages().filter(function(x){ return x.id === o.id; })[0]; m.more = [{id: o.id, where: op ? op.where : o.lb}].concat(m.more || []).slice(0, 2); }
function attachDeep(m, t, r){ var have = {}; [m.open].concat(m.more || []).forEach(function(x){ if(x) have[norm(x.lb || x.where || "")] = 1; });
  var said = norm(m.t || ""), d = (r || []).filter(function(x){ return !have[norm(x.t)]; }).map(function(x){ return {t: x.t, p: x.p, src: x.src, k: x.k || x.src, q: t}; });
  d.sort(function(a, b){ return (said.indexOf(norm(b.t)) >= 0 ? 1 : 0) - (said.indexOf(norm(a.t)) >= 0 ? 1 : 0); });   /* what the AI named comes first */
  d = (m.ayah || []).concat(d).slice(0, 5); if(!d.length) return false;
  m.deep = d; if(m.open && depth(m.open.id) === 1){ m.more = [{id: m.open.id, where: m.open.lb}].concat(m.more || []).slice(0, 2); m.open = null; } return true; }
var DIC = {feat: "🕌", doa: "🤲", hadith: "📜", q: "📖", fiqh: "⚖️", sirah: "🐪", hist: "🏛️", school: "🎒", halal: "🏷️", rcp: "🍲", mine: "📝", set: "⚙️"};
function deepHtml(m, i){ return (m.deep || []).map(function(d, j){ return '<button class="tyOpen tyDeep' + (j || m.open ? ' alt' : '') + '" data-tyd="' + i + ':' + j + '">' + (DIC[d.k] || "📍") + ' <b>' + E(String(d.t).replace(/<[^>]*>/g, "")) + '</b>' + (d.p ? '<small>' + E(d.p) + '</small>' : '') + '</button>'; }).join(""); }
function redrawMsg(m){ if(!card || mode !== "chat" || panel) return; var i = H2().indexOf(m), el = i >= 0 ? body().querySelector('.tyM[data-i="' + i + '"]') : null; if(!el) return;
  var w = document.createElement("div"); w.innerHTML = msgHtml(m, i, false); el.parentNode.replaceChild(w.firstChild, el); scroll(); }
var BTN = {split: ["🧾", "Bahagi bil", "Split the bill"], expense: ["💸", "Tambah ke belanja", "Add to expenses"], vehicle: ["🚘", "Simpan ke kenderaan", "Save to my vehicle"], remind: ["🔔", "Ingatkan bayar", "Remind me to pay"]};
function shuffle(a){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
/* 0.9.00: the questions come from a shuffled order kept on the phone. Each opening lays out the next TK_N; only the pills that
   actually scroll into view count as seen (tkSeen, an IntersectionObserver), and on close the order moves past the seen ones, so the
   ones not reached come first next time. Every question is seen once before any comes back; a new round starts with the leftovers. */
var TK_N = 120, tkPick = null, tkSeen = {}, tkIO = null;
function tkLoad(){ var st = {}; try{ st = JSON.parse(localStorage.getItem("ihsan_tanya_tk") || "{}") || {}; }catch(e){}
  if(!st.o || st.o.length !== QS.length || !(st.p >= 0) || st.p > QS.length){ st.o = shuffle(QS.map(function(x, i){ return i; })); st.p = 0; } return st; }
function tkSave(st){ try{ localStorage.setItem("ihsan_tanya_tk", JSON.stringify(st)); }catch(e){} }
function tkNext(){ if(tkPick) return tkPick; var st = tkLoad(), n = Math.min(TK_N, QS.length);
  if(st.o.length - st.p < n){ var left = st.o.slice(st.p), done = st.o.slice(0, st.p), recent = done.slice(-n); /* new round: what was not reached first, what was just seen last */
    var mid = shuffle(done.filter(function(k){ return recent.indexOf(k) < 0; })); st.o = left.concat(mid, shuffle(recent)); st.p = 0; }
  tkSave(st); tkSeen = {}; return (tkPick = st.o.slice(st.p, st.p + n)); }
function tkCommit(){ if(!tkPick) return; var st = tkLoad(), w = st.o.slice(st.p, st.p + tkPick.length);
  if(w.join() === tkPick.join()){ var seen = w.filter(function(k){ return tkSeen[k]; }), un = w.filter(function(k){ return !tkSeen[k]; });
    Array.prototype.splice.apply(st.o, [st.p, w.length].concat(seen, un)); st.p += seen.length; tkSave(st); }
  tkPick = null; tkSeen = {}; if(tkIO){ tkIO.disconnect(); tkIO = null; } }
function tkWatch(){ if(tkIO){ tkIO.disconnect(); tkIO = null; } var tk = card && card.querySelector(".tyTk"); if(!tk || !window.IntersectionObserver) return;
  tkIO = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting) tkSeen[e.target.getAttribute("data-k")] = 1; }); }, {root: tk, threshold: 0.6});
  [].forEach.call(tk.querySelectorAll(".tyQp"), function(x){ tkIO.observe(x); }); }
function tickerHtml(){ var q = tkNext(), rows = [[], []]; q.forEach(function(k, i){ rows[i % 2].push(k); });
  return '<div class="tyTk" aria-label="' + E(L("Contoh soalan", "Example questions")) + '">' + rows.map(function(r, k){ var pills = r.map(function(qi){ var t = L(QS[qi][0], QS[qi][1]); return '<button class="tyQp" data-k="' + qi + '" data-tyqp="' + E(t) + '">' + E(t) + '</button>'; }).join("");
    return '<div class="tyTr" data-r="' + k + '"><div class="tyTrIn">' + pills + pills + '</div></div>'; }).join("") + '</div>'; }
function msgHtml(m, i, fresh){ var u = m.r === "u";
  return '<div class="tyM ' + (u ? "u" : "a") + (m.err ? " err" : "") + (fresh ? " new" : "") + '" data-i="' + i + '">' + (u ? "" : '<span class="tyAv">' + IbStar.el(22, m.err ? "error" : "idle") + '</span>') +
    '<div class="tyMb">' + (m.th && u ? '<img class="tyPh" src="' + E(m.th) + '" alt="">' : '') + '<div class="tyMt">' + E(m.t).replace(/\n/g, "<br>") + '</div>' +
    (m.bt && m.bt.length ? '<div class="tyBts">' + m.bt.map(function(k, j){ var b = BTN[k]; return b ? '<button class="tyBt' + (j ? "" : " best") + (m.done && m.done[k] ? " done" : "") + '" data-tyb="' + i + ':' + k + '">' + b[0] + ' ' + E(L(b[1], b[2])) + (m.done && m.done[k] ? ' ✓' : '') + '</button>' : ''; }).join("") + '</div>' : '') +
    pendHtml(m, i) + formHtml(m, i) +
    (m.ch && m.ch.length ? '<div class="tyChs">' + m.ch.map(function(o){ return '<button class="tyCh" data-tych="' + E(o) + '">' + E(o) + '</button>'; }).join("") + '</div>' : '') +
    (m.open ? '<button class="tyOpen" data-tyo="' + E(m.open.id) + '">' + E(L("Buka", "Open")) + ' › <small>' + E(m.open.lb) + '</small></button>' : '') +
    deepHtml(m, i) +
    (m.more && m.more.length ? m.more.map(function(p){ return '<button class="tyOpen alt" data-tyo="' + E(p.id) + '">' + E(p.where) + '</button>'; }).join("") : '') +
    (m.timer && m.timer > Date.now() ? '<div class="tyTimer" data-end="' + m.timer + '">⏳ <b></b></div>' : '') +
    (u ? '' : '<div class="tyMf">' + (m.local ? '<span class="tyLoc">📱 ' + E(L("Dijawab dari telefon, tanpa AI", "Answered on the phone, without AI")) + '</span>' : m.prov ? '<span class="tyLoc">✦ ' + E(m.prov) + '</span>' : '') +
      '<button data-tyc="' + i + '" aria-label="' + E(L("Salin", "Copy")) + '">⧉</button><button data-tys="' + i + '" aria-label="' + E(L("Dengar", "Listen")) + '">🔊</button>' + (m.local ? '' : '<button data-tyr="' + i + '" aria-label="' + E(L("Laporkan jawapan", "Report answer")) + '">⚑</button>') + '</div>') +
    '</div></div>'; }
function chatHtml(){ var h = H2();
  var empty = !h.length ? '<div class="tyHello"><div class="tyBig">' + IbStar.el(84, "idle") + '</div><b>' + E(L("Assalamualaikum! Apa yang boleh saya bantu?", "Assalamualaikum! How can I help?")) + '</b><small>' + E(L("Tanya apa sahaja, hantar gambar resit, atau pilih soalan di bawah. Ketik mana-mana perkataan untuk tukar.", "Ask anything, send a receipt photo, or pick a question below. Tap any word to change it.")) + '</small></div>' : '';
  return '<div class="tyBody" role="log" aria-live="polite">' + empty + h.map(function(m, i){ return msgHtml(m, i, false); }).join("") + '</div>' +
    '<div class="tyUndo" hidden></div>' +
    tickerHtml() + '<div class="tyPhC" hidden></div><div class="tyWord" hidden></div>' +
    '<div class="tyIn"><button class="tyCam" data-ty="cam" aria-label="' + E(L("Gambar", "Photo")) + '">📷</button><textarea rows="1" id="tyQ" placeholder="' + E(L("Tanya apa sahaja…", "Ask anything…")) + '" maxlength="600"></textarea><button class="tyMic" data-ty="mic" aria-label="' + E(L("Cakap", "Speak")) + '">🎙</button><button class="tySend" data-ty="send" aria-label="' + E(L("Hantar", "Send")) + '">➤</button></div>' +
    '<div class="tyNote">' + E(L("Jawapan AI boleh salah. Soalan agama: rujuk ustaz.", "AI answers can be wrong. Religious questions: ask an ustaz.")) + '</div>'; }
function voiceHtml(){ return '<div class="tyVo"><div class="tyVs"><i class="tyW w1"></i><i class="tyW w2"></i><i class="tyW w3"></i>' + IbStar.el(170, "idle") + '</div><div class="tyVt" id="tyVt">' + E(L("Ketik mikrofon dan bercakap", "Tap the mic and speak")) + '</div><div class="tyVh" id="tyVh"></div><div class="tyVr" id="tyVr"></div>' +
  '<button class="tyVm" data-ty="vmic" aria-label="' + E(L("Cakap", "Speak")) + '">🎙</button><small class="tyNote">' + E(L("Tahan untuk terus mendengar", "Hold to keep listening")) + '</small></div>'; }
function menuHtml(){ var c = cfg(), sw = function(k, on, ms, en, sub){ return '<label class="tySw"><span>' + E(L(ms, en)) + (sub ? '<small>' + E(sub) + '</small>' : '') + '</span><input type="checkbox" data-tysw="' + k + '"' + (on ? " checked" : "") + '></label>'; };
  return '<div class="tyPanel"><div class="tyPh"><button class="tyI" data-ty="back">‹</button><b>' + E(L("Tetapan Tanya Ihsan", "Ask Ihsan settings")) + '</b></div><div class="tyPb">' +
    '<div id="tyAiSet" class="tyAiSet"><div class="tyNote">' + E(L("Memuatkan tetapan AI…", "Loading the AI settings…")) + '</div></div>' +   // 0.8.96 (owner): AI settings inside Ask
    '<h5>' + E(L("AI boleh baca data saya", "AI may read my data")) + '</h5>' +
    sw("data.pray", c.data.pray, "Waktu solat & bandar", "Prayer times & city") + sw("data.rem", c.data.rem, "Peringatan & kalendar (7 hari)", "Reminders & calendar (7 days)") +
    sw("data.notes", c.data.notes, "Tajuk nota", "Note titles", L("tidak dihantar kepada AI percuma", "never sent to the free AI")) +
    '<h5>' + E(L("AI boleh ubah", "AI may change")) + '</h5>' + sw("may.disp", c.may.disp, "Paparan (saiz teks, tema, takuk)", "Display (text size, theme, notches)") + sw("may.rem", c.may.rem, "Peringatan, pemasa, loceng & senyap", "Reminders, timers, alarms & silent") + sw("may.money", c.may.money !== false, "Belanja, bahagi bil & kenderaan", "Expenses, split bill & vehicle") +
    '<h5>' + E(L("Butang", "Button")) + '</h5>' + sw("btn", c.btn !== false, "Tunjuk butang bintang", "Show the star button", L("Tetapan › AI untuk buka semula", "Settings › AI to turn it back on")) +
    '<div class="tyRow"><button class="tyB" data-ty="clear">🗑 ' + E(L("Padam sejarah", "Clear history")) + '</button></div>' +
    '<div class="tyNote">' + E(L("Sejarah 50 mesej terakhir disimpan dalam telefon ini sahaja.", "The last 50 messages stay on this phone only.")) + '</div></div></div>'; }
function errHtml(){ var w = window.AIStat && AIStat.why(); if(!w || mode !== "chat") return "";
  return '<div class="tyErr"><b>⚠️ ' + E(w.msg || w.t) + '</b><div class="tyRow"><button class="tyB on" data-ty="free">' + E(L("Guna AI percuma", "Use free AI")) + '</button><button class="tyB" data-ty="aiset">⚙ ' + E(L("Tetapan AI", "AI settings")) + '</button></div></div>'; }
function draw(){ if(!card) return; var inner = card.querySelector(".tyIn2");
  inner.innerHTML = head() + (panel === "menu" ? menuHtml() : (mode === "voice" ? voiceHtml() : errHtml() + chatHtml()));
  inner.className = "tyIn2 v-" + (panel || mode); bind(); tick(); if(mode === "chat" && !panel) scroll();
  if(panel === "menu" && window.aiSetInline){ var ab = inner.querySelector("#tyAiSet"); if(ab) window.aiSetInline(ab); } }
// the question ticker: two rows drift on their own (opposite ways), a finger scrolls them, they loop so it never ends
function ticker(){ cancelAnimationFrame(tkRaf); var rows = card ? card.querySelectorAll(".tyTr") : []; if(!rows.length) return; var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  rows.forEach(function(r){ var k = +r.getAttribute("data-r"), hold = function(){ r._hold = Date.now() + 2600; }; r.addEventListener("pointerdown", hold); r.addEventListener("touchstart", hold, {passive: true}); r.addEventListener("wheel", hold, {passive: true}); r.addEventListener("scroll", function(){ var half = r.scrollWidth / 2; if(half > 0){ if(r.scrollLeft >= half) r.scrollLeft -= half; else if(r.scrollLeft <= 0 && k === 1) r.scrollLeft += half; } }, {passive: true}); if(k === 1) r.scrollLeft = r.scrollWidth / 2; });
  if(still) return; var t0 = 0;
  // 0.8.90 (owner: "jittery"): scrollLeft only moves in whole pixels, so a slow drift stepped 0 or 1 px a frame. The drift is now a
  // sub-pixel transform on the row's inside; a touch folds it back into scrollLeft so the finger scrolls from where it is
  rows.forEach(function(r){ var fold = function(){ var o = r._o || 0; if(!o) return; r._o = 0; r.firstChild.style.transform = ""; r.scrollLeft = Math.round(r.scrollLeft + o); }; r.addEventListener("pointerdown", fold); r.addEventListener("touchstart", fold, {passive: true}); r.addEventListener("wheel", fold, {passive: true}); });
  var step = function(t){ if(!card || !document.body.contains(rows[0])) return; var dt = t0 ? Math.min(50, t - t0) : 16; t0 = t;
    rows.forEach(function(r){ if(r._hold && Date.now() < r._hold) return; var k = +r.getAttribute("data-r"), half = r.scrollWidth / 2, sl = r.scrollLeft, o = (r._o || 0) + (k ? -1 : 1) * dt * (k ? 0.024 : 0.03);
      if(sl + o >= half) o -= half; if(sl + o <= 0) o += half; r._o = o; r.firstChild.style.transform = "translate3d(" + (-o).toFixed(2) + "px,0,0)"; });
    tkRaf = requestAnimationFrame(step); };
  tkRaf = requestAnimationFrame(step); }
// a picked question goes into the box; tapping a word there selects it: type to replace it, or 🎙 to say the new word
function wordAt(v, pos){ var a = pos, b = pos; while(a > 0 && !/\s/.test(v.charAt(a - 1))) a--; while(b < v.length && !/\s/.test(v.charAt(b))) b++;
  while(a < b && /[“”"'(),.?!:;]/.test(v.charAt(a))) a++; while(b > a && /[“”"'(),.?!:;]/.test(v.charAt(b - 1))) b--; return b > a ? {a: a, b: b, w: v.slice(a, b)} : null; }
function wbar(on){ var w = card && card.querySelector(".tyWord"); if(!w) return; if(!on){ w.hidden = true; wsel = null; return; }
  w.innerHTML = '<span>✎ <b>' + E(wsel.w) + '</b> · ' + E(L("taip untuk tukar", "type to change it")) + '</span><button data-ty="wsay">🎙 ' + E(L("Sebut", "Say")) + '</button><button data-ty="wx" aria-label="' + E(L("Tutup", "Close")) + '">✕</button>';
  w.hidden = false; w.classList.remove("in"); void w.offsetWidth; w.classList.add("in"); }
function wsay(){ var q = card && card.querySelector("#tyQ"), sel = wsel; if(!q || !sel) return; var b = card.querySelector('[data-ty="wsay"]'); if(b){ b.classList.add("rec"); b.textContent = "● " + L("Mendengar…", "Listening…"); }
  var st = H.listen(lang(q.value), function(r){ if(r.err != null){ wbar(false); H.toast(r.msg || L("Tidak dengar", "Didn't catch that")); return; } if(!r.final) return;
    var t = String(r.t || "").split(" | ")[0].trim(); if(!t){ wbar(false); return; } var v = q.value; q.value = v.slice(0, sel.a) + t + v.slice(sel.b); var e = sel.a + t.length; wbar(false);
    q.dispatchEvent(new Event("input")); try{ q.setSelectionRange(e, e); }catch(x){} var nw = wordAt(q.value, sel.a); if(nw){ q.classList.remove("flash"); void q.offsetWidth; q.classList.add("flash"); } });
  if(!st){ wbar(false); H.toast(L("Pengecaman suara tiada di sini", "Speech recognition is not available here")); } }
function phChip(){ var c = card && card.querySelector(".tyPhC"); if(!c) return; if(!photo){ c.hidden = true; c.innerHTML = ""; var sb0 = card.querySelector(".tySend"), q0 = card.querySelector("#tyQ"); if(sb0 && q0) sb0.classList.toggle("on", !!q0.value.trim()); return; }
  c.innerHTML = '<img src="' + E(photo.th) + '" alt=""><span>' + E(L("Gambar sedia. Tanya, atau terus hantar.", "Photo ready. Ask about it, or just send.")) + '</span><button data-ty="phx" aria-label="' + E(L("Buang gambar", "Remove photo")) + '">✕</button>'; c.hidden = false;
  c.classList.remove("in"); void c.offsetWidth; c.classList.add("in"); var sb = card.querySelector(".tySend"); if(sb) sb.classList.add("on"); }
function shrinkImg(url, max, q){ return new Promise(function(res){ var im = new Image(); im.onload = function(){ var k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", q)); }; im.onerror = function(){ res(url); }; im.src = url; }); }
function takePhoto(mode){ H.pickImg(mode, function(data){ shrinkImg(data, 1600, 0.85).then(function(u){ return shrinkImg(u, 240, 0.7).then(function(th){ photo = {url: u, th: th, att: window.Att ? Att.keep(u, {src: "ask", ai: true}) : ""}; phChip(); var q = card && card.querySelector("#tyQ"); if(q && !q.value.trim()) q.placeholder = L("Contoh: bahagi 4 orang, tambah ke belanja…", "e.g. split 4 ways, add to expenses…"); }); }); }); }
function camMenu(b){ var old = card.querySelector(".tyCamM"); if(old){ old.remove(); return; } var m = document.createElement("div"); m.className = "tyCamM";
  m.innerHTML = '<button data-ty="camc">📷 ' + E(L("Kamera", "Camera")) + '</button><button data-ty="camg">🖼 ' + E(L("Galeri", "Gallery")) + '</button>'; card.querySelector(".tyIn").appendChild(m); }
function bind(){ var q = card.querySelector("#tyQ"); ticker(); tkWatch(); phChip();
  if(q){ q.addEventListener("click", function(){ if(!tpl) return; var s0 = q.selectionStart, e0 = q.selectionEnd; if(s0 !== e0) return; var w = wordAt(q.value, s0); if(!w){ wbar(false); return; } wsel = w; try{ q.setSelectionRange(w.a, w.b); }catch(x){} wbar(true); });
    q.addEventListener("input", function(){ if(wsel && q.selectionStart !== wsel.a) wbar(false); if(!q.value.trim()) tpl = false; }); }
  if(q){ q.addEventListener("input", function(){ q.style.height = "auto"; q.style.height = Math.min(110, q.scrollHeight) + "px"; card.querySelector(".tySend").classList.toggle("on", !!q.value.trim()); });
    q.addEventListener("keydown", function(e){ if(e.key === "Enter" && !e.shiftKey){ e.preventDefault(); send(); } }); }
  card.querySelectorAll("[data-tysw]").forEach(function(x){ x.onchange = function(){ var c = cfg(), k = x.getAttribute("data-tysw").split("."); if(k.length === 2) c[k[0]][k[1]] = x.checked; else c[k[0]] = x.checked; save(SK, c); if(k[0] === "btn" && window.AIStat) AIStat.place(); }; });
  var vm = card.querySelector('[data-ty="vmic"]'); if(vm){ var ht = 0; vm.onpointerdown = function(){ ht = setTimeout(function(){ voice.hold = true; vm.classList.add("hold"); }, 450); };
    vm.onpointerup = vm.onpointercancel = function(){ clearTimeout(ht); if(voice.hold){ voice.hold = false; vm.classList.remove("hold"); } }; } }
function onClick(e){ var b = e.target.closest("[data-ty],[data-tyq],[data-tyo],[data-tyc],[data-tys],[data-tyr],[data-tyu],[data-tyqp],[data-tych],[data-tyb],[data-typ],[data-tyf],[data-tyd]"); if(!b || !card.contains(b)) return; var k = b.getAttribute("data-ty");
  if(k !== "cam" && k !== "camc" && k !== "camg"){ var cm = card.querySelector(".tyCamM"); if(cm) cm.remove(); }
  if(b.hasAttribute("data-tyqp")){ var qq = card.querySelector("#tyQ"); if(!qq) return; var tx = b.getAttribute("data-tyqp").replace(/^📷\s*/, ""); qq.value = tx; tpl = true; wbar(false); qq.dispatchEvent(new Event("input"));
    b.classList.remove("pick"); void b.offsetWidth; b.classList.add("pick"); qq.classList.remove("flash"); void qq.offsetWidth; qq.classList.add("flash");
    if(/^📷/.test(b.getAttribute("data-tyqp")) && !photo) camMenu(); return; }
  if(b.hasAttribute("data-tyf")){ openForm(+b.getAttribute("data-tyf")); return; }
  if(b.hasAttribute("data-typ")){ var pp = b.getAttribute("data-typ").split(":"); runPend(+pp[0], pp[1]); return; }
  if(b.hasAttribute("data-tych")){ send(b.getAttribute("data-tych")); return; }
  if(b.hasAttribute("data-tyb")){ var pr = b.getAttribute("data-tyb").split(":"), mm = H2()[+pr[0]]; if(!mm || !mm.rc || (mm.done && mm.done[pr[1]])) return; var lg0 = lang(mm.t);
    try{ var rr = act(rcAct(pr[1], mm.rc, {}, mm.th ? {th: mm.th, url: ""} : null), lg0); mm.done = mm.done || {}; mm.done[pr[1]] = 1; keep(); b.classList.add("done"); b.innerHTML += " ✓"; H.toast("✓ " + rr.msg); if(rr.undo) showUndo(rr); }
    catch(x){ H.toast("⚠️ " + (x.message || x)); if(/Vehicle|Kenderaan/.test(x.message || "")) setTimeout(function(){ var pv = find("vehicle kenderaan")[0]; if(pv){ close(); H.openPage(pv.id); } }, 900); } return; }
  if(b.hasAttribute("data-tyq")){ var q0 = card.querySelector("#tyQ"); if(q0) q0.value = b.getAttribute("data-tyq"); send(); return; }
  if(b.hasAttribute("data-tyo")){ act({do: "open", id: b.getAttribute("data-tyo")}); return; }
  if(b.hasAttribute("data-tyd")){ var dk = b.getAttribute("data-tyd").split(":"), dm = H2()[+dk[0]], dd = dm && dm.deep && dm.deep[+dk[1]]; if(dd && dd.k === "q"){ close(); setTimeout(function(){ H.quran(dd.su, dd.a); }, 300); return; } if(dd && H.deepGo){ close(); setTimeout(function(){ H.deepGo(dd.src, dd.q, dd.t); }, 300); } return; }
  if(b.hasAttribute("data-tyc")){ var m = H2()[+b.getAttribute("data-tyc")]; if(m) H.copy(m.t); b.classList.add("pop"); return; }
  if(b.hasAttribute("data-tys")){ var m2 = H2()[+b.getAttribute("data-tys")]; if(m2){ b.classList.add("pop"); H.speak(m2.t, lang(m2.t)); } return; }
  if(b.hasAttribute("data-tyr")){ reportAns(+b.getAttribute("data-tyr")); return; }
  if(b.hasAttribute("data-tyu")){ doUndo(); return; }
  if(k === "cam"){ camMenu(b); return; } if(k === "camc" || k === "camg"){ var cm2 = card.querySelector(".tyCamM"); if(cm2) cm2.remove(); takePhoto(k === "camc" ? "camera" : "gallery"); return; }
  if(k === "phx"){ photo = null; phChip(); return; } if(k === "wsay"){ wsay(); return; } if(k === "wx"){ wbar(false); return; }
  if(k === "x") close(); else if(k === "send") send(); else if(k === "mic"){ mode = "voice"; draw(); listen(); }
  else if(k === "mode"){ stopVoice(); mode = mode === "voice" ? "chat" : "voice"; panel = ""; draw(); if(mode === "voice") listen(); }
  else if(k === "menu"){ panel = panel === "menu" ? "" : "menu"; draw(); } else if(k === "back"){ panel = ""; draw(); }
  else if(k === "vmic"){ if(voice.on) stopVoice(); else listen(); }
  else if(k === "aiset"){ close(); setTimeout(function(){ if(window.AIRun) AIRun.open("ask"); }, 300); }
  else if(k === "clear"){ hist = []; keep(); panel = ""; draw(); H.toast(L("Sejarah dipadam", "History cleared")); }
  else if(k === "free"){ H.useFree(); if(window.AIStat) AIStat.report(true); draw(); H.toast(L("Tanya Ihsan kini memakai AI percuma", "Ask Ihsan now uses the free AI")); } }
// the Laporkan button: keeps the pair on the phone and opens a pre-filled email (Play AI-generated content policy)
function reportAns(i){ var a = H2()[i], q = null; for(var j = i - 1; j >= 0; j--){ if(H2()[j].r === "u"){ q = H2()[j]; break; } } if(!a) return;
  var l = load("ihsan_tanya_rep", []) || []; l.push({t: Date.now(), q: q ? q.t : "", a: a.t, prov: a.prov || ""}); save("ihsan_tanya_rep", l.slice(-30));
  var sub = "Laporan jawapan AI / AI answer report", bd = "Soalan / Question:\n" + (q ? q.t : "") + "\n\nJawapan / Answer:\n" + a.t + "\n\nAI: " + (a.prov || "") + "\nApp: " + (window.APP_VER || "") + "\n\nMasalah / Problem:\n";
  H.mail(SUPPORT, sub, bd); H.toast(L("Terima kasih. Laporan disimpan.", "Thank you. Report saved.")); }
function showUndo(r){ var u = card && card.querySelector(".tyUndo"); if(!u || !r || !r.undo) return; clearTimeout(undoT); showUndo.fn = r.undo;
  u.innerHTML = '<span>✓ ' + E(r.msg) + '</span><button data-tyu="1">↶ ' + E(L("Buat asal", "Undo")) + '</button><i></i>'; u.hidden = false; u.classList.remove("go"); void u.offsetWidth; u.classList.add("go");
  undoT = setTimeout(function(){ u.classList.add("bye"); setTimeout(function(){ u.hidden = true; u.classList.remove("bye", "go"); }, 300); showUndo.fn = null; }, 8000); }
function doUndo(){ var f = showUndo.fn; showUndo.fn = null; clearTimeout(undoT); if(f){ try{ f(); logAct({do: "undo"}, true); H.toast(L("Dibuat asal", "Undone")); }catch(e){} } var u = card.querySelector(".tyUndo"); if(u) u.hidden = true; }
function push(m){ H2().push(m); keep(); if(!card || mode !== "chat" || panel) return; var b = body(), hl = b.querySelector(".tyHello"); if(hl){ hl.classList.add("out"); setTimeout(function(){ hl.remove(); }, 250); }
  var w = document.createElement("div"); w.innerHTML = msgHtml(m, H2().length - 1, true); var el = w.firstChild; b.appendChild(el);
  if(m.r === "a" && !m.err) typeOut(el.querySelector(".tyMt"), m.t); scroll(); tick(); }
// the answer appears letter by letter (at most ~1.2 s)
function typeOut(el, t){ if(!el || !card || matchMedia("(prefers-reduced-motion: reduce)").matches) return; var n = 0, step = Math.max(1, Math.ceil(t.length / 70)); el.innerHTML = "";
  var go_ = function(){ if(!card) return; n = Math.min(t.length, n + step); el.innerHTML = E(t.slice(0, n)).replace(/\n/g, "<br>") + (n < t.length ? '<i class="tyCaret"></i>' : ""); if(n < t.length) setTimeout(go_, 16); else scroll(); }; go_(); }
function thinking(on){ var b = card && body(); if(!b) return; var t = b.querySelector(".tyThink"); if(on && !t){ t = document.createElement("div"); t.className = "tyM a tyThink"; t.innerHTML = '<span class="tyAv">' + IbStar.el(22, "think") + '</span><div class="tyMb"><span class="tyDots"><i></i><i></i><i></i></span></div>'; b.appendChild(t); scroll(); }
  else if(!on && t){ t.classList.add("out"); setTimeout(function(){ t.remove(); }, 220); } }
function send(txt){ var q = card && card.querySelector("#tyQ"), t = String(txt != null ? txt : q ? q.value : "").trim(), pic = txt != null ? null : photo; if(busy || (!t && !pic)) return;
  if(!t) t = L("Apa ini, dan apa saya boleh buat dengannya?", "What is this, and what can I do with it?"); photo = null; tpl = false; wbar(false); phChip();
  if(q){ q.value = ""; q.style.height = ""; var sb = card.querySelector(".tySend"); if(sb){ sb.classList.remove("on"); sb.classList.add("fly"); setTimeout(function(){ sb.classList.remove("fly"); }, 500); } }
  push({r: "u", t: t, ts: Date.now(), th: pic ? pic.th : ""});
  var lp = pic ? -1 : lastPend(); if(lp >= 0 && YES.test(t)){ runPend(lp, "s"); var mm2 = H2()[lp]; if(mode === "voice" && mm2) voiceReply({t: (mm2.pr || []).join("\n"), err: mm2.ps === "f"}); return; }   // "yes" / "ya" saves the waiting card
  answer(t, function(m){ if(mode === "voice") voiceReply(m); }, pic); }
// a receipt read from a photo → the action that saves it
function rcSug(rc){ var l = []; if(isFuel(rc) || /service|servis|tyre|tayar|workshop|bengkel/i.test(JSON.stringify(rc.items || []) + (rc.shop || ""))) l.push("vehicle"); if((rc.items || []).length > 1 && rcCat(rc) === "food") l.push("split"); l.push("expense"); if((rc.items || []).length > 1 && l.indexOf("split") < 0) l.push("split"); if(rc.due) l.push("remind"); return l; }
function rcAct(k, rc, a, pic){ a = a || {}; if(k === "split") return {do: "split", rc: rc, people: a.people, names: a.names, thumb: pic ? pic.th : ""};
  if(k === "vehicle"){ var svc = /service|servis/i.test(JSON.stringify(rc.items || []) + (rc.shop || "") + (a.kind || "")); return {do: "vehicle", kind: a.kind || (isFuel(rc) ? "fuel" : svc ? "service" : "other"), amount: a.amount || rc.total, litres: a.litres || rc.litres, odometer: a.odometer || rc.odometer, plate: rc.plate, date: a.date || rc.date, place: a.place || rc.shop, title: a.title || rc.shop, pic: pic ? pic.url : ""}; }
  if(k === "remind"){ var due = Date.parse(String(rc.due || "") + "T09:00"); return {do: "reminder", t: due, title: L("Bayar ", "Pay ") + (rc.shop || L("bil", "the bill")) + (num(rc.total) ? " " + money2(Math.round(num(rc.total) * 100), rc.currency) : "")}; }
  return {do: "expense", amount: a.amount || rc.total, cat: a.cat || rcCat(rc), note: a.note || rc.shop || "", date: a.date || rc.date, type: "out"}; }
function answer(t, done, pic){ var lg = lang(t), lo = pic ? null : local(t), dp = pic ? deepStart("") : deepStart(t);
  if(lo){ star("speak"); setTimeout(function(){ var m = {r: "a", t: lo.t, ts: Date.now(), local: 1, open: lo.open ? {id: lo.open.id, lb: lo.open.lb} : null, more: (lo.more || []).map(function(p){ return {id: p.id, where: p.where}; }), timer: lo.timer, err: lo.err, ch: lo.ch || null};
    (lo.pa || []).forEach(function(a){ pendOn(m, a, lg); }); linkTo(m, t); deepen(m, t); push(m); if(!lo.err && !(lo.pa || []).length) deepWhen(dp, 3000, function(r){ if(attachDeep(m, t, r)){ keep(); redrawMsg(m); } }); setTimeout(function(){ star("idle"); }, 900); done && done(m); }, 260); return; }
  if(window.AIStat && AIStat.state() === "off"){ var m0 = {r: "a", t: L("AI ditutup. Buka dalam Tetapan › AI › Guna AI dalam talian.", "AI is off. Turn it on in Settings › AI › Use online AI."), ts: Date.now(), err: 1, local: 1}; push(m0); done && done(m0); return; }
  busy = true; star("think"); consent(function(){ thinking(true); deepWhen(dp, 1500, function(dr){ deepCtx = dr;
    askAI(t, lg, function(err, r){ busy = false; thinking(false); if(!err) lastFix = r.fixedModel ? (r.provider + " · " + r.model) : "";
      if(err){ star("error"); if(pic) photo = pic; var me = {r: "a", t: "⚠️ " + (err.message || err), ts: Date.now(), err: 1}; push(me); if(card && mode === "chat" && !card.querySelector(".tyErr")){ var w = document.createElement("div"); w.innerHTML = errHtml(); if(w.firstChild) body().parentNode.insertBefore(w.firstChild, body()); } done && done(me); return; }
      var pa = parseActs(r.text), m = {r: "a", t: pa.text, ts: Date.now(), prov: r.provider + (r.model && r.prov !== "pollinations" ? " · " + r.model : "")}, last = null, sug = null;
      if(pa.rc && pic){ m.rc = pa.rc; m.th = pic.th; }
      if(pic){ m.att = pic.att || ""; m.doc = pa.doc || (pa.rc ? "receipt" : ""); if(!m.th) m.th = pic.th; }   // 0.8.97: what the photo is → "Open in the form"
      for(var i = 0; i < pa.acts.length; i++){ var a = pa.acts[i];
        if(a.do !== "choices" && a.do !== "suggest") (m.ax = m.ax || []).push(a);
        if(a.do === "open"){ var p = pageFor(a); if(p){ if(m.open && m.open.id !== p.id){ (m.more = m.more || []).push({id: p.id, where: p.where}); } else m.open = {id: p.id, lb: p.lb}; } continue; }   // an Open button, not a jump
        if(a.do === "ayah"){ var su = +a.su, ay = +a.a || +a.ayah || 1, sr = SUR && SUR[su - 1]; if(sr && ay >= 1 && ay <= (sr[4] || 286) && (m.ayah = m.ayah || []).length < 2 && !m.ayah.some(function(x){ return x.su === su && x.a === ay; })) m.ayah.push({k: "q", su: su, a: ay, t: sr[1] + " " + su + ":" + ay, p: L("Al-Quran", "Quran")}); continue; }   /* 0.9.02: a verse the answer cites, checked against the surah's length */
        if(a.do === "choices"){ m.ch = (a.options || []).map(function(o){ return String(o).slice(0, 90); }).filter(Boolean).slice(0, 4); continue; }
        if(a.do === "suggest"){ sug = (a.to || []).filter(function(k){ return ["split", "expense", "vehicle", "remind"].indexOf(k) >= 0; }); continue; }
        if(a.do === "split" || a.do === "vehicle" || a.do === "expense"){ if(pa.rc || pic){ a = rcAct(a.do, pa.rc || {}, a, pic); } }
        if(a.do === "theme" && !themeOf(a.name || "")){ m.t += (m.t ? "\n" : "") + (lg === "ms" ? "Tiada tema “" + a.name + "”. Pilih satu:" : "There is no “" + a.name + "” theme. Pick one:"); m.ch = themeChoices(lg); continue; }
        pendOn(m, a, lg); last = a; }   // 0.8.95: waits for ✔ Save
      // 0.8.89: a how-to or where-is question always ends with the real page, even when the model forgot the open action
      if(!m.open && !pic && !last && HOWTO.test(t)){ var hp = find(t, 3).filter(function(x){ return score(t, x) >= 3; }); if(hp.length){ m.open = {id: hp[0].id, lb: hp[0].lb}; if(hp.length > 1 && !m.more) m.more = hp.slice(1, 2).map(function(x){ return {id: x.id, where: x.where}; }); } }
      // a model that still asks "would you like me to…?" gets a one-tap yes
      if(!last && ASKS.test(m.t)){ var yes = L("Ya, buat sekarang", "Yes, do it"); m.ch = [yes].concat((m.ch || []).filter(function(o){ return o !== yes; })).slice(0, 4); }
      if(m.rc){ var bs = (sug && sug.length ? sug : rcSug(m.rc)); if(!m.rc.due) bs = bs.filter(function(k){ return k !== "remind"; }); m.bt = bs.filter(function(k, j){ return bs.indexOf(k) === j; }).slice(0, 4); }
      if(!m.t){ if(m.open) m.t = L("Ini halamannya:", "Here it is:"); else if(m.bt || m.ch) m.t = L("Ini yang saya jumpa.", "Here is what I found."); else { var alt = find(t, 3);
          m.t = alt.length ? L("Saya kurang pasti. Mungkin salah satu ini:", "I'm not sure. Maybe one of these:") : L("Saya kurang pasti. Cuba tanya dengan cara lain:", "I'm not sure. Try asking another way:"); if(alt.length){ m.open = {id: alt[0].id, lb: alt[0].lb}; m.more = alt.slice(1).map(function(x){ return {id: x.id, where: x.where}; }); } else m.ch = [L("Apa yang awak boleh buat?", "What can you do?"), L("Senaraikan semua ciri", "List every feature")]; } }
      if(!pic){ linkTo(m, t); deepen(m, t); if(!last) attachDeep(m, t, dr); } delete m.ayah;   /* 0.9.01: the app's own page; 0.9.02: and the content deep inside it */
      star("speak"); push(m); if(r.fixedModel && card) { var hd = card.querySelector(".tyTt small"); if(hd) hd.innerHTML = '<i class="tyDot st-idle"></i>' + E(H.aiLabel() + " → " + String(r.model).replace(/^[a-z0-9-]+\//i, "").replace(/:free$/, "")); } setTimeout(function(){ star("idle"); }, 900); done && done(m); }, pic ? pic.url : null); }); }); }
// timers inside replies count down
function tick(){ if(!card) return; var any = false; card.querySelectorAll(".tyTimer").forEach(function(x){ var l = +x.getAttribute("data-end") - Date.now(); if(l <= 0){ x.classList.add("done"); x.querySelector("b").textContent = L("Tamat", "Done"); return; } any = true; var s = Math.ceil(l / 1000); x.querySelector("b").textContent = Math.floor(s / 60) + ":" + pad(s % 60); });
  clearTimeout(tick.t); if(any) tick.t = setTimeout(tick, 500); }

/* ---------- voice ---------- */
function vt(id, t){ var x = card && card.querySelector("#" + id); if(x){ x.classList.remove("in"); void x.offsetWidth; x.textContent = t; x.classList.add("in"); } }
function stopVoice(){ voice.on = false; clearTimeout(voice.fu); clearInterval(voice.wob); if(voice.stop) try{ voice.stop(); }catch(e){} voice.stop = null; if(card){ card.classList.remove("listening"); if(mode === "voice") star("idle"); } }
function listen(){ if(!card || mode !== "voice") return; if(busy) return; stopVoice();
  var lg = (H.S().lang === "en") ? "en-US" : "ms-MY";
  voice.on = true; card.classList.add("listening"); star("listen", 0.2); vt("tyVt", L("Saya mendengar…", "I'm listening…")); vt("tyVh", "");
  voice.wob = setInterval(function(){ if(voice.on) star("listen", 0.25 + Math.random() * (voice.lv || 0.5)); }, 140);
  voice.stop = H.listen(lg, function(r){ if(!voice.on) return;
    if(r.err != null){ stopVoice(); vt("tyVt", r.msg || L("Tidak dengar. Ketik mikrofon untuk cuba lagi.", "Didn't catch that. Tap the mic to try again.")); return; }
    voice.lv = 0.9; var t = String(r.t || "").split(" | ")[0].trim(); vt("tyVh", t);
    if(r.final){ if(voice.hold && t){ voice.buf = ((voice.buf || "") + " " + t).trim(); return; }
      var all = ((voice.buf || "") + " " + t).trim(); voice.buf = ""; stopVoice(); if(!all){ vt("tyVt", L("Tidak dengar apa-apa.", "I didn't hear anything.")); return; }
      vt("tyVt", L("Sedang berfikir…", "Thinking…")); star("think"); send(all); } });
  if(!voice.stop){ stopVoice(); vt("tyVt", L("Pengecaman suara tiada di sini. Taip soalan anda.", "Speech recognition is not available here. Type your question.")); } }
function voiceReply(m){ if(!card || mode !== "voice") return; if(m.pa && !m.ps && m.pl){ m = {t: m.t + "\n" + m.pl.join("\n") + "\n" + L("Sebut “ya” untuk simpan.", "Say “yes” to save."), err: m.err}; }   // 0.8.95: voice reads the card and waits for "yes"
  vt("tyVr", m.t); vt("tyVt", m.err ? "⚠️" : L("Menjawab…", "Answering…")); star(m.err ? "error" : "speak");
  var hop = setInterval(function(){ var s = card && card.querySelector(".tyVo .ibs"); if(s){ s.classList.remove("hop"); void s.offsetWidth; s.classList.add("hop"); } }, 420);
  H.speak(m.t.replace(/[✓⚠️•]/g, ""), lang(m.t), function(){ clearInterval(hop); if(!card || mode !== "voice") return; star("idle"); vt("tyVt", L("Ada lagi? Saya mendengar…", "Anything else? I'm listening…"));
    // follow-up: listen 6 s more, then go back to idle
    listen(); voice.fu = setTimeout(function(){ if(voice.on && !(card.querySelector("#tyVh") || {}).textContent){ stopVoice(); vt("tyVt", L("Ketik mikrofon untuk bertanya lagi", "Tap the mic to ask again")); } }, 6000); }); }

/* ---------- open / close with the grow animation ---------- */
function position(from){ var vw = innerWidth, vh = innerHeight, b = from ? from.getBoundingClientRect() : {left: vw - 62, top: vh - 140, width: 50, height: 50};
  var w = Math.min(420, vw - 20), bottom = Math.max(10, vh - b.top + 10), top0 = 60, room = vh - bottom - top0;
  if(room < 360){ bottom = 10; room = vh - 10 - top0; }
  var h = Math.min(640, room); card.style.width = w + "px"; card.style.height = h + "px"; card.style.bottom = bottom + "px"; card.style.right = Math.max(10, vw - b.left - b.width) + "px";
  if(vw - b.left - b.width < 10 || vw < 440) card.style.right = "10px";
  var cr = {left: vw - parseFloat(card.style.right) - w, top: vh - bottom - h};
  card.style.setProperty("--ox", (b.left + b.width / 2 - cr.left) + "px"); card.style.setProperty("--oy", (b.top + b.height / 2 - cr.top) + "px"); }
function openCard(m, from){ H = window.TYH; if(!open_) tkPick = null; try{ H.alarmPreload(); }catch(e){} if(!SUR && H.surahs) H.surahs(function(l){ SUR = l && l.length ? l : null; }); if(m) mode = m === "voice" ? "voice" : "chat"; panel = "";
  if(open_){ draw(); if(mode === "voice") listen(); return; }
  open_ = true; scrim = document.createElement("div"); scrim.id = "tyScrim"; scrim.className = "tyScrim"; document.body.appendChild(scrim);
  card = document.createElement("div"); card.id = "tyCard"; card.className = "tyCard"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", L("Tanya Ihsan", "Ask Ihsan"));
  card.innerHTML = '<div class="tyGlow"></div><div class="tyIn2"></div>'; document.body.appendChild(card); position(from || (window.AIStat && AIStat.btn()));
  scrim.onclick = close; card.addEventListener("click", onClick);
  // focusing the box can scroll the card itself (overflow hidden still scrolls): keep it still
  var pin = function(e){ var t = e.target; if(t === card || (t.classList && t.classList.contains("tyIn2"))){ if(t.scrollLeft) t.scrollLeft = 0; if(t.scrollTop) t.scrollTop = 0; } }; card.addEventListener("scroll", pin, true);
  draw(); requestAnimationFrame(function(){ scrim.classList.add("in"); card.classList.add("in"); });
  document.body.classList.add("tyOpen"); if(window.AIStat) AIStat.check();
  addEventListener("keydown", esc_); addEventListener("resize", re_);
  if(mode === "voice") setTimeout(listen, 380); else setTimeout(function(){ var q = card && card.querySelector("#tyQ"); if(q && innerWidth > 700) q.focus(); }, 420); }
function esc_(e){ if(e.key === "Escape") close(); }
function re_(){ if(card) position(window.AIStat && AIStat.btn()); }
function close(){ if(!open_) return; open_ = false; cancelAnimationFrame(tkRaf); tkCommit(); wsel = null; stopVoice(); try{ H.speakStop(); }catch(e){} var c = card, s = scrim; card = null; scrim = null;
  removeEventListener("keydown", esc_); removeEventListener("resize", re_); document.body.classList.remove("tyOpen");
  if(c){ c.classList.remove("in"); c.classList.add("out"); } if(s){ s.classList.remove("in"); }
  setTimeout(function(){ if(c) c.remove(); if(s) s.remove(); if(window.AIStat) AIStat.check(); }, 340); }
window.Tanya = {open: openCard, close: close, isOpen: function(){ return open_; }, ask: function(t){ if(!open_) openCard("chat"); send(t); },
  pure: {QS: QS, qLink: qLink, LINKS: LINKS, tkNext: function(){ tkPick = null; return tkNext(); }, tkSee: function(ks){ ks.forEach(function(k){ tkSeen[k] = 1; }); }, tkCommit: tkCommit, FORMS: FORMS, formEl: formEl, lang: lang, find: function(q, n){ H = window.TYH; return find(q, n); }, parseWhen: parseWhen, intent: intent, parseActs: parseActs, score: score, norm: norm, surahFind: surahFind, wordAt: wordAt, rcSug: rcSug, rcAct: rcAct, QS: QS, normAct: normAct, themeOf: function(q){ H = window.TYH; return themeOf(q); }, pageFor: function(a){ H = window.TYH; return pageFor(a); }, catalogue: function(f){ H = window.TYH; return catalogue(f); }}};
})();
