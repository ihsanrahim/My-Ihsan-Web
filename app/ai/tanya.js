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
var DOAL = {open: "open", openpage: "open", navigate: "open", goto: "open", go: "open", page: "open", showpage: "open", gotopage: "open", opentool: "open", openfeature: "open",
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
  else if(d === "quran"){ a.su = +pick(o, "su", "surah", "surah_number", "surahNumber", "chapter", "number") || 0; a.a = +pick(o, "a", "ayah", "ayat", "verse", "aya") || 1; a.q = pick(o, "q", "name", "query"); if(!a.su && typeof o.surah === "string") a.q = o.surah; }
  else if(d === "expense" || d === "income"){ a.do = "expense"; a.amount = pick(o, "amount", "amt", "value", "price", "total", "rm"); a.cat = String(pick(o, "cat", "category") || "").toLowerCase(); a.note = pick(o, "note", "description", "desc", "title", "item", "name", "memo"); a.date = pick(o, "date", "day"); a.pay = pick(o, "pay", "payment", "method"); a.type = d === "income" || /^(in|income|masuk)$/i.test(String(o.type || o.kind || "")) ? "in" : "out"; }
  else if(d === "vehicle"){ for(k in o) a[k] = o[k]; a.do = "vehicle"; a.amount = pick(o, "amount", "rm", "total", "price", "cost"); a.litres = pick(o, "litres", "liters", "l", "volume"); a.odometer = pick(o, "odometer", "odo", "km", "mileage"); a.kind = String(pick(o, "kind", "category", "cat") || (verb.toLowerCase().indexOf("fuel") >= 0 ? "fuel" : "")).toLowerCase(); }
  else if(d === "choices"){ var op = pick(o, "options", "choices", "items", "questions", "suggestions", "list"); a.options = Array.isArray(op) ? op.map(function(v){ return typeof v === "object" && v ? (v.text || v.label || v.q || "") : v; }) : []; }
  else { for(k in o) if(a[k] === undefined && k !== "action" && k !== "type") a[k] = o[k]; a.do = d; }
  return a; }
function parseActs(txt){ var s = String(txt || "").replace(/```(?:json)?/g, ""), acts = [], rc = null, i = -1;
  var take = function(a){ a = normAct(a); if(a && acts.length < 6) acts.push(a); return !!a; };
  var k = 0; while(k < s.length){ var m = s.slice(k).search(/[\[{]/); if(m < 0) break; i = k + m; var raw = jsonAt(s, i); if(!raw){ k = i + 1; continue; } var j = null; try{ j = JSON.parse(raw); }catch(e){}
    var used = false;
    if(j && !Array.isArray(j) && typeof j === "object"){ var al = j.actions || j.action_list || j.tool_calls || (Array.isArray(j.action) ? j.action : null); if(Array.isArray(al)){ al.forEach(take); used = true; } else if(al && typeof al === "object"){ take(al); used = true; }
      if(j.receipt && typeof j.receipt === "object"){ rc = j.receipt; used = true; } if(!al && normAct(j)){ take(j); used = true; } else if(!used && Object.keys(j).length === 0) used = true; }
    else if(Array.isArray(j) && j.length && j.every(function(x){ return !!normAct(x); })){ j.forEach(take); used = true; }
    if(used){ s = s.slice(0, i) + s.slice(i + raw.length); k = i; } else k = i + 1; }
  return {text: s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(), acts: acts, rc: rc}; }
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
      r = act({do: "quran", su: sq.su, a: sq.a}, lg); return {t: r.msg + "…", acts: 1}; }
    if(it.k === "open" && it.q !== "kawal"){ var sq2 = surahFind(it.q); if(sq2 && !find(it.q, 1).filter(function(p){ return norm(p.lb) === norm(it.q); }).length){ r = act({do: "quran", su: sq2.su, a: sq2.a}, lg); return {t: r.msg + "…", acts: 1}; } }
    if(it.k === "where" || (it.k === "open" && it.q !== "kawal")){ var f = find(it.q, 3); if(!f.length) return null;
      if(it.k === "open"){ r = act({do: "open", id: f[0].id}, lg); return {t: r.msg + "…", acts: 1, open: f[0]}; }
      return {t: T2("Ada di: ", "It is in: ") + f[0].where, open: f[0], more: f.slice(1)}; }
    if(it.k === "open" && it.q === "kawal"){ r = act({do: "kawal"}, lg); return {t: r.msg + "…", acts: 1}; }
    var map = {zoom: {do: "textSize", step: it.v}, dark: {do: "dark", on: it.v}, theme: {do: "theme", name: it.v}, silent: {do: "silent", on: it.v}, notch: {do: "notch", on: it.v}, timer: {do: "timer", min: it.v}, remind: {do: "reminder", t: it.t, title: it.title}, alarm: {do: "alarm", t: it.t}}[it.k];
    if(!map) return null; if(it.k === "remind" && !it.title) return null;
    r = act(map, lg); return {t: "✓ " + r.msg, undo: r.undo, timer: r.timer, acts: 1};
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
    "Do the action at once when the user asks for it or names a setting (e.g. 'a green theme', 'add RM12 lunch', 'remind me at 9pm', 'open surah Yasin'): never ask 'would you like me to…?', the app shows Undo. Never anything that sends messages, deletes, shares or pays.\n" +
    "For how-to questions about the app: you cannot see its screens, so never invent buttons, menus or steps. Say in one or two lines where it is (the path from APP PAGES) and add the open action for that page.\n" +
    "The JSON line must be exactly {\"actions\":[...]} with every action inside it, using the keys shown (\"do\", not \"action\" or \"type\").\n" +
    "Example. User: a green theme please → You: Done, switching to a green look.\n{\"actions\":[{\"do\":\"theme\",\"name\":\"green\"}]}\n" +
    "Example. User: how do I add someone to the family tree? → You: It is in <path from APP PAGES>; open it and add the person there.\n{\"actions\":[{\"do\":\"open\",\"id\":\"<id from APP PAGES>\"}]}\n" +
    "If the question is unclear or has several meanings, still give your best short answer and add {\"do\":\"choices\",\"options\":[\"...\",\"...\"]} with 2 to 4 short follow-ups the user can tap (written as the user would ask them).\n" +
    (img ? "A PHOTO is attached. Say in one sentence what it is and answer the question about it. If it is a receipt, bill or invoice, add \"receipt\":{\"shop\":\"\",\"date\":\"YYYY-MM-DD\",\"currency\":\"RM\",\"total\":N,\"items\":[{\"name\":\"\",\"qty\":N,\"amount\":N}],\"charges\":[{\"name\":\"\",\"amount\":N}],\"cat\":\"food|groc|fuel|bills|shop|health|trans|other\",\"litres\":N|null,\"odometer\":N|null,\"plate\":\"\"|null,\"due\":\"YYYY-MM-DD\"|null} " +
      "(amount = line total, numbers only, null when not shown, never guess) and add {\"do\":\"suggest\",\"to\":[\"split\",\"expense\",\"vehicle\",\"remind\"]} with the best places to save it first (vehicle only for fuel, service or car costs; remind only with a due date). If the user already said what to do, add that action instead.\n" : "") +
    "Never say an action is done: the app reports the result.\n" +
    "Religious rulings: give the general mainstream (Shafi'i, Malaysia) view in brief and advise asking an ustaz or the state mufti for their own case. Never invent hadith, verses or references.\n" +
    "THEMES: " + (H.themes ? H.themes().map(function(t){ return t.en; }).join("; ") : "") + ".\n" +
    "Now: " + now.toString().slice(0, 21) + ". Hijri: " + H.hijri() + ".\n" +
    "APP FEATURES (section: pages):\n" + catalogue(full) + "\n" +
    "APP PAGES that match the question (id | where):\n" + (pages.length ? pages.map(function(p){ return p.id + " | " + p.where; }).join("\n") : "(none matched)") +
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
/* 0.8.87 (owner: "a live ticker above search bar the types of questions it can ask … lots lots questions so it seems endless"): short questions, one pill each */
var QS = [
["Ingatkan Al-Kahf Jumaat 9 malam","Remind me Al-Kahf Friday 9pm"],["Pemasa 25 minit fokus","25-minute focus timer"],["Kejut 4:45 pagi untuk tahajud","Wake me 4:45am for tahajjud"],
["Besarkan tulisan sedikit","Make the text a bit bigger"],["Tukar ke mod gelap","Switch to dark mode"],["Buka Surah Yasin","Open Surah Yasin"],["Buka Al-Mulk ayat 1","Open Al-Mulk verse 1"],
["📷 Bahagi resit ini 4 orang","📷 Split this receipt 4 ways"],["Tambah RM12.50 makan tengah hari","Add RM12.50 lunch to expenses"],["Isi minyak RM80, 25 liter","Fuel RM80, 25 litres for my car"],
["Zakat simpanan RM40,000?","Zakat on RM40,000 savings?"],["Berapa lama lagi Maghrib?","How long until Maghrib?"],["Bila Ramadan tahun depan?","When is next Ramadan?"],
["Senyapkan telefon","Silence my phone"],["Imsak pukul berapa?","What time is imsak?"],["Di mana kompas kiblat?","Where is the qibla compass?"],["Doa sebelum tidur","Dua before sleeping"],
["Doa naik kenderaan","Dua for travelling"],["Dhuha berapa rakaat?","How many rakaat is Dhuha?"],["Niat solat qada?","Intention for a missed prayer?"],["Jamak & qasar: syarat jarak?","Combining prayers: distance rule?"],
["Puasa sunat minggu ini?","Sunnah fasts this week?"],["Ayat tentang sabar","A verse about patience"],["Maksud Al-Ikhlas ringkas","Al-Ikhlas meaning, short"],["Bajet gaji RM3,000","Budget a RM3,000 salary"],
["RM500 sebulan, 5 tahun jadi?","RM500 a month for 5 years?"],["Pinjaman RM30k, 5 tahun, 4%?","RM30k loan, 5 years, 4%?"],["Kalori nasi lemak?","Calories in nasi lemak?"],["Resepi masak merah cepat","Quick ayam masak merah recipe"],
["E471 halal atau tidak?","Is E471 halal?"],["Rancang umrah 10 hari","Plan a 10-day umrah"],["Senarai bawa ke Mekah","Packing list for Makkah"],["Ziarah di Madinah","Places to visit in Madinah"],
["Buka bahagi bil","Open split bill"],["Buka jejak larian","Open the run tracker"],["Rekod servis kereta","Log a car service"],["Ingatkan bayar bil api 25hb","Remind me to pay electricity on the 25th"],
["Tarikh Hijrah hari ini?","Today's Hijri date?"],["Ajar anak doa makan","Teach my child the eating dua"],["Kuiz sirah anak 8 tahun","Sirah quiz for an 8-year-old"],["Zikir pagi selepas Subuh","Morning dhikr after Subuh"],
["Tasbih selepas solat berapa kali?","Tasbih count after prayer?"],["Tema hijau","A green theme"],["Sembunyikan takuk","Hide the notches"],["Apa jadual saya esok?","What's on tomorrow?"],
["Peringatan seterusnya?","My next reminder?"],["Catat bil air RM45.20","Log RM45.20 water bill"],["Sedekah RM10 setiap Jumaat","Remind me RM10 sadaqah on Friday"],["Khatam 30 hari: berapa muka sehari?","Finish the Quran in 30 days: pages a day?"],
["Fidyah 3 hari puasa?","Fidyah for 3 missed fasts?"],["Nisab zakat emas","Gold zakat nisab"],["Aqiqah anak lelaki berapa ekor?","Aqiqah for a boy: how many?"],["Bila Hari Raya Haji?","When is Eid al-Adha?"],
["5km kadar 6 min/km berapa lama?","5 km at 6 min/km takes?"],["BMI 70kg 170cm","BMI for 70 kg, 170 cm"],["Minum air berapa sehari?","How much water a day?"],["Kasut lari kaki leper","Running shoes for flat feet"],
["Pemasa teh 3 minit","3-minute tea timer"],["Kejut 6:30 esok","Wake me 6:30 tomorrow"],["10% daripada RM120?","10% of RM120?"],["Bahagi RM86 kepada 4","Split RM86 between 4"],
["📷 Imbas resit ke belanja","📷 Scan a receipt to expenses"],["📷 Resit minyak ke kereta","📷 Fuel receipt to my car"],["📷 Label ini halal?","📷 Is this label halal?"],["📷 Apa ini?","📷 What is this?"],
["Buka kalkulator","Open the calculator"],["Buka Peta Wi-Fi","Open Wi-Fi Map"],["Buka alat kawalan TV","Open the TV remote"],["Loceng 10 minit sebelum Subuh","Alarm 10 min before Subuh"],
["Bila waktu Dhuha bermula?","When does Dhuha start?"],["Solat jenazah: langkah","Funeral prayer steps"],["Mandi wajib: rukun","Ghusl: essential steps"],["Apa batalkan wuduk?","What breaks wudu?"],
["Tahlil: susunan bacaan","Tahlil reading order"],["Maksud Ar-Rahman","Meaning of Ar-Rahman"],["Peringatan Islam ringkas","A short Islamic reminder"],["Belajar huruf Jawi","Learn Jawi letters"],
["Kos aircond 8 jam?","Aircond cost for 8 hours?"],["Aircond tutup waktu Subuh","Aircond off at Subuh"],["Telefon jadi papan kekunci PC","Use my phone as a PC keyboard"],["Pasang kamera bayi","Set up the baby camera"],
["Isyak pukul berapa?","What time is Isyak?"],["Sempat sahur lagi?","Still time for sahur?"],["Bila Nisfu Syaaban?","When is Nisfu Sha'ban?"],["Amalan bulan Rejab","Good deeds in Rajab"],
["Catat hutang RM200 kepada Ali","Log that I owe Ali RM200"],["Siapa belum bayar dalam trip?","Who hasn't paid in my trip?"],["Sunat muakkad vs bukan","Sunnah mu'akkadah vs other"],["Solat sunat sebelum Subuh","Sunnah before Subuh"],
["Doa selepas azan","Dua after the adhan"],["Doa untuk ibu bapa","Dua for parents"],["Doa ketika hujan","Dua when it rains"],["Ayat Kursi","Ayat al-Kursi"],["Buka Al-Baqarah 286","Open Al-Baqarah 286"],
["Surah pendek untuk solat","Short surahs for prayer"],["Hafal Al-Fil langkah demi langkah","Memorise Al-Fil step by step"],["Tajwid: hukum nun mati","Tajweed: noon sakinah rules"],["Belanja makan bulan ini","My food spending this month"],
["Zakat pendapatan RM5,000 sebulan","Income zakat on RM5,000 a month"],["Waktu terbaik qailulah?","Best time for a qailulah nap?"],["Pemasa tidur 20 minit","20-minute nap timer"],["Ingatkan makan ubat 8 malam","Remind me medicine at 8pm"],
["Ingatkan ambil anak 1:30 petang","Remind me school pickup 1:30pm"],["Kejut sahur Isnin 5 pagi","Wake me 5am Monday for sahur"],["Tema cerah","Light theme"],["Kecilkan tulisan","Smaller text"],
["Apa yang awak boleh buat?","What can you do?"],["Senaraikan semua ciri","List every feature"],["Buka Al-Waqiah","Open Al-Waqi'ah"],["Bacaan qunut Subuh","The Subuh qunut"],
["Panduan tawaf ringkas","Tawaf in short"],["Niat puasa Ramadan","Intention for Ramadan fasting"],["Perancang trip 3 hari Melaka","3-day Melaka trip plan"],["Jadual tadarus 1 juz sehari","1 juz a day plan"],
["📷 Terjemah papan tanda ini","📷 Translate this sign"],["📷 Baca jadual sekolah","📷 Read this school timetable"],["📷 Kalori hidangan ini","📷 Calories in this meal"],["📷 Resit servis ke kereta","📷 Service receipt to my car"]];
var BTN = {split: ["🧾", "Bahagi bil", "Split the bill"], expense: ["💸", "Tambah ke belanja", "Add to expenses"], vehicle: ["🚘", "Simpan ke kenderaan", "Save to my vehicle"], remind: ["🔔", "Ingatkan bayar", "Remind me to pay"]};
function shuffle(a){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function tickerHtml(){ var q = shuffle(QS), rows = [[], []]; q.forEach(function(x, i){ rows[i % 2].push(L(x[0], x[1])); });
  return '<div class="tyTk" aria-label="' + E(L("Contoh soalan", "Example questions")) + '">' + rows.map(function(r, k){ var pills = r.map(function(t){ return '<button class="tyQp" data-tyqp="' + E(t) + '">' + E(t) + '</button>'; }).join("");
    return '<div class="tyTr" data-r="' + k + '"><div class="tyTrIn">' + pills + pills + '</div></div>'; }).join("") + '</div>'; }
function msgHtml(m, i, fresh){ var u = m.r === "u";
  return '<div class="tyM ' + (u ? "u" : "a") + (m.err ? " err" : "") + (fresh ? " new" : "") + '" data-i="' + i + '">' + (u ? "" : '<span class="tyAv">' + IbStar.el(22, m.err ? "error" : "idle") + '</span>') +
    '<div class="tyMb">' + (m.th && u ? '<img class="tyPh" src="' + E(m.th) + '" alt="">' : '') + '<div class="tyMt">' + E(m.t).replace(/\n/g, "<br>") + '</div>' +
    (m.bt && m.bt.length ? '<div class="tyBts">' + m.bt.map(function(k, j){ var b = BTN[k]; return b ? '<button class="tyBt' + (j ? "" : " best") + (m.done && m.done[k] ? " done" : "") + '" data-tyb="' + i + ':' + k + '">' + b[0] + ' ' + E(L(b[1], b[2])) + (m.done && m.done[k] ? ' ✓' : '') + '</button>' : ''; }).join("") + '</div>' : '') +
    (m.ch && m.ch.length ? '<div class="tyChs">' + m.ch.map(function(o){ return '<button class="tyCh" data-tych="' + E(o) + '">' + E(o) + '</button>'; }).join("") + '</div>' : '') +
    (m.open ? '<button class="tyOpen" data-tyo="' + E(m.open.id) + '">' + E(L("Buka", "Open")) + ' › <small>' + E(m.open.lb) + '</small></button>' : '') +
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
    '<h5>' + E(L("AI boleh baca data saya", "AI may read my data")) + '</h5>' +
    sw("data.pray", c.data.pray, "Waktu solat & bandar", "Prayer times & city") + sw("data.rem", c.data.rem, "Peringatan & kalendar (7 hari)", "Reminders & calendar (7 days)") +
    sw("data.notes", c.data.notes, "Tajuk nota", "Note titles", L("tidak dihantar kepada AI percuma", "never sent to the free AI")) +
    '<h5>' + E(L("AI boleh ubah", "AI may change")) + '</h5>' + sw("may.disp", c.may.disp, "Paparan (saiz teks, tema, takuk)", "Display (text size, theme, notches)") + sw("may.rem", c.may.rem, "Peringatan, pemasa, loceng & senyap", "Reminders, timers, alarms & silent") + sw("may.money", c.may.money !== false, "Belanja, bahagi bil & kenderaan", "Expenses, split bill & vehicle") +
    '<h5>' + E(L("Butang", "Button")) + '</h5>' + sw("btn", c.btn !== false, "Tunjuk butang bintang", "Show the star button", L("Tetapan › AI untuk buka semula", "Settings › AI to turn it back on")) +
    '<div class="tyRow"><button class="tyB" data-ty="aiset">✦ ' + E(L("AI untuk Tanya Ihsan", "Which AI")) + '</button><button class="tyB" data-ty="clear">🗑 ' + E(L("Padam sejarah", "Clear history")) + '</button></div>' +
    '<div class="tyNote">' + E(L("Sejarah 50 mesej terakhir disimpan dalam telefon ini sahaja.", "The last 50 messages stay on this phone only.")) + '</div></div></div>'; }
function errHtml(){ var w = window.AIStat && AIStat.why(); if(!w || mode !== "chat") return "";
  return '<div class="tyErr"><b>⚠️ ' + E(w.msg || w.t) + '</b><div class="tyRow"><button class="tyB on" data-ty="free">' + E(L("Guna AI percuma", "Use free AI")) + '</button><button class="tyB" data-ty="aiset">⚙ ' + E(L("Tetapan AI", "AI settings")) + '</button></div></div>'; }
function draw(){ if(!card) return; var inner = card.querySelector(".tyIn2");
  inner.innerHTML = head() + (panel === "menu" ? menuHtml() : (mode === "voice" ? voiceHtml() : errHtml() + chatHtml()));
  inner.className = "tyIn2 v-" + (panel || mode); bind(); tick(); if(mode === "chat" && !panel) scroll(); }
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
function takePhoto(mode){ H.pickImg(mode, function(data){ shrinkImg(data, 1600, 0.85).then(function(u){ return shrinkImg(u, 240, 0.7).then(function(th){ photo = {url: u, th: th}; phChip(); var q = card && card.querySelector("#tyQ"); if(q && !q.value.trim()) q.placeholder = L("Contoh: bahagi 4 orang, tambah ke belanja…", "e.g. split 4 ways, add to expenses…"); }); }); }); }
function camMenu(b){ var old = card.querySelector(".tyCamM"); if(old){ old.remove(); return; } var m = document.createElement("div"); m.className = "tyCamM";
  m.innerHTML = '<button data-ty="camc">📷 ' + E(L("Kamera", "Camera")) + '</button><button data-ty="camg">🖼 ' + E(L("Galeri", "Gallery")) + '</button>'; card.querySelector(".tyIn").appendChild(m); }
function bind(){ var q = card.querySelector("#tyQ"); ticker(); phChip();
  if(q){ q.addEventListener("click", function(){ if(!tpl) return; var s0 = q.selectionStart, e0 = q.selectionEnd; if(s0 !== e0) return; var w = wordAt(q.value, s0); if(!w){ wbar(false); return; } wsel = w; try{ q.setSelectionRange(w.a, w.b); }catch(x){} wbar(true); });
    q.addEventListener("input", function(){ if(wsel && q.selectionStart !== wsel.a) wbar(false); if(!q.value.trim()) tpl = false; }); }
  if(q){ q.addEventListener("input", function(){ q.style.height = "auto"; q.style.height = Math.min(110, q.scrollHeight) + "px"; card.querySelector(".tySend").classList.toggle("on", !!q.value.trim()); });
    q.addEventListener("keydown", function(e){ if(e.key === "Enter" && !e.shiftKey){ e.preventDefault(); send(); } }); }
  card.querySelectorAll("[data-tysw]").forEach(function(x){ x.onchange = function(){ var c = cfg(), k = x.getAttribute("data-tysw").split("."); if(k.length === 2) c[k[0]][k[1]] = x.checked; else c[k[0]] = x.checked; save(SK, c); if(k[0] === "btn" && window.AIStat) AIStat.place(); }; });
  var vm = card.querySelector('[data-ty="vmic"]'); if(vm){ var ht = 0; vm.onpointerdown = function(){ ht = setTimeout(function(){ voice.hold = true; vm.classList.add("hold"); }, 450); };
    vm.onpointerup = vm.onpointercancel = function(){ clearTimeout(ht); if(voice.hold){ voice.hold = false; vm.classList.remove("hold"); } }; } }
function onClick(e){ var b = e.target.closest("[data-ty],[data-tyq],[data-tyo],[data-tyc],[data-tys],[data-tyr],[data-tyu],[data-tyqp],[data-tych],[data-tyb]"); if(!b || !card.contains(b)) return; var k = b.getAttribute("data-ty");
  if(k !== "cam" && k !== "camc" && k !== "camg"){ var cm = card.querySelector(".tyCamM"); if(cm) cm.remove(); }
  if(b.hasAttribute("data-tyqp")){ var qq = card.querySelector("#tyQ"); if(!qq) return; var tx = b.getAttribute("data-tyqp").replace(/^📷\s*/, ""); qq.value = tx; tpl = true; wbar(false); qq.dispatchEvent(new Event("input"));
    b.classList.remove("pick"); void b.offsetWidth; b.classList.add("pick"); qq.classList.remove("flash"); void qq.offsetWidth; qq.classList.add("flash");
    if(/^📷/.test(b.getAttribute("data-tyqp")) && !photo) camMenu(); return; }
  if(b.hasAttribute("data-tych")){ send(b.getAttribute("data-tych")); return; }
  if(b.hasAttribute("data-tyb")){ var pr = b.getAttribute("data-tyb").split(":"), mm = H2()[+pr[0]]; if(!mm || !mm.rc || (mm.done && mm.done[pr[1]])) return; var lg0 = lang(mm.t);
    try{ var rr = act(rcAct(pr[1], mm.rc, {}, mm.th ? {th: mm.th, url: ""} : null), lg0); mm.done = mm.done || {}; mm.done[pr[1]] = 1; keep(); b.classList.add("done"); b.innerHTML += " ✓"; H.toast("✓ " + rr.msg); if(rr.undo) showUndo(rr); }
    catch(x){ H.toast("⚠️ " + (x.message || x)); if(/Vehicle|Kenderaan/.test(x.message || "")) setTimeout(function(){ var pv = find("vehicle kenderaan")[0]; if(pv){ close(); H.openPage(pv.id); } }, 900); } return; }
  if(b.hasAttribute("data-tyq")){ var q0 = card.querySelector("#tyQ"); if(q0) q0.value = b.getAttribute("data-tyq"); send(); return; }
  if(b.hasAttribute("data-tyo")){ act({do: "open", id: b.getAttribute("data-tyo")}); return; }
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
  push({r: "u", t: t, ts: Date.now(), th: pic ? pic.th : ""}); answer(t, function(m){ if(mode === "voice") voiceReply(m); }, pic); }
// a receipt read from a photo → the action that saves it
function rcSug(rc){ var l = []; if(isFuel(rc) || /service|servis|tyre|tayar|workshop|bengkel/i.test(JSON.stringify(rc.items || []) + (rc.shop || ""))) l.push("vehicle"); if((rc.items || []).length > 1 && rcCat(rc) === "food") l.push("split"); l.push("expense"); if((rc.items || []).length > 1 && l.indexOf("split") < 0) l.push("split"); if(rc.due) l.push("remind"); return l; }
function rcAct(k, rc, a, pic){ a = a || {}; if(k === "split") return {do: "split", rc: rc, people: a.people, names: a.names, thumb: pic ? pic.th : ""};
  if(k === "vehicle"){ var svc = /service|servis/i.test(JSON.stringify(rc.items || []) + (rc.shop || "") + (a.kind || "")); return {do: "vehicle", kind: a.kind || (isFuel(rc) ? "fuel" : svc ? "service" : "other"), amount: a.amount || rc.total, litres: a.litres || rc.litres, odometer: a.odometer || rc.odometer, plate: rc.plate, date: a.date || rc.date, place: a.place || rc.shop, title: a.title || rc.shop, pic: pic ? pic.url : ""}; }
  if(k === "remind"){ var due = Date.parse(String(rc.due || "") + "T09:00"); return {do: "reminder", t: due, title: L("Bayar ", "Pay ") + (rc.shop || L("bil", "the bill")) + (num(rc.total) ? " " + money2(Math.round(num(rc.total) * 100), rc.currency) : "")}; }
  return {do: "expense", amount: a.amount || rc.total, cat: a.cat || rcCat(rc), note: a.note || rc.shop || "", date: a.date || rc.date, type: "out"}; }
function answer(t, done, pic){ var lg = lang(t), lo = pic ? null : local(t);
  if(lo){ star("speak"); setTimeout(function(){ var m = {r: "a", t: lo.t, ts: Date.now(), local: 1, open: lo.open ? {id: lo.open.id, lb: lo.open.lb} : null, more: (lo.more || []).map(function(p){ return {id: p.id, where: p.where}; }), timer: lo.timer, err: lo.err, ch: lo.ch || null};
    push(m); if(lo.undo) showUndo({msg: lo.t.replace(/^✓ /, ""), undo: lo.undo}); setTimeout(function(){ star("idle"); }, 900); done && done(m); }, 260); return; }
  if(window.AIStat && AIStat.state() === "off"){ var m0 = {r: "a", t: L("AI ditutup. Buka dalam Tetapan › AI › Guna AI dalam talian.", "AI is off. Turn it on in Settings › AI › Use online AI."), ts: Date.now(), err: 1, local: 1}; push(m0); done && done(m0); return; }
  busy = true; star("think"); consent(function(){ thinking(true);
    askAI(t, lg, function(err, r){ busy = false; thinking(false); if(!err) lastFix = r.fixedModel ? (r.provider + " · " + r.model) : "";
      if(err){ star("error"); if(pic) photo = pic; var me = {r: "a", t: "⚠️ " + (err.message || err), ts: Date.now(), err: 1}; push(me); if(card && mode === "chat" && !card.querySelector(".tyErr")){ var w = document.createElement("div"); w.innerHTML = errHtml(); if(w.firstChild) body().parentNode.insertBefore(w.firstChild, body()); } done && done(me); return; }
      var pa = parseActs(r.text), m = {r: "a", t: pa.text, ts: Date.now(), prov: r.provider + (r.model && r.prov !== "pollinations" ? " · " + r.model : "")}, last = null, sug = null;
      if(pa.rc && pic){ m.rc = pa.rc; m.th = pic.th; }
      for(var i = 0; i < pa.acts.length; i++){ var a = pa.acts[i];
        if(a.do !== "choices" && a.do !== "suggest") (m.ax = m.ax || []).push(a);
        if(a.do === "open"){ var p = pageFor(a); if(p){ if(m.open && m.open.id !== p.id){ (m.more = m.more || []).push({id: p.id, where: p.where}); } else m.open = {id: p.id, lb: p.lb}; } continue; }   // an Open button, not a jump
        if(a.do === "choices"){ m.ch = (a.options || []).map(function(o){ return String(o).slice(0, 90); }).filter(Boolean).slice(0, 4); continue; }
        if(a.do === "suggest"){ sug = (a.to || []).filter(function(k){ return ["split", "expense", "vehicle", "remind"].indexOf(k) >= 0; }); continue; }
        if(a.do === "split" || a.do === "vehicle" || a.do === "expense"){ if(pa.rc || pic){ a = rcAct(a.do, pa.rc || {}, a, pic); } }
        try{ last = act(a, lg); m.t += (m.t ? "\n" : "") + "✓ " + last.msg; if(last.timer) m.timer = last.timer; }catch(x){ m.t += (m.t ? "\n" : "") + (x.ch ? "" : "⚠️ ") + (x.message || x); if(x.ch) m.ch = x.ch; logAct(a, false); break; } }   // a run of actions stops at the first failure
      // 0.8.89: a how-to or where-is question always ends with the real page, even when the model forgot the open action
      if(!m.open && !pic && !last && HOWTO.test(t)){ var hp = find(t, 3).filter(function(x){ return score(t, x) >= 3; }); if(hp.length){ m.open = {id: hp[0].id, lb: hp[0].lb}; if(hp.length > 1 && !m.more) m.more = hp.slice(1, 2).map(function(x){ return {id: x.id, where: x.where}; }); } }
      // a model that still asks "would you like me to…?" gets a one-tap yes
      if(!last && ASKS.test(m.t)){ var yes = L("Ya, buat sekarang", "Yes, do it"); m.ch = [yes].concat((m.ch || []).filter(function(o){ return o !== yes; })).slice(0, 4); }
      if(m.rc){ var bs = (sug && sug.length ? sug : rcSug(m.rc)); if(!m.rc.due) bs = bs.filter(function(k){ return k !== "remind"; }); m.bt = bs.filter(function(k, j){ return bs.indexOf(k) === j; }).slice(0, 4); }
      if(!m.t){ if(m.open) m.t = L("Ini halamannya:", "Here it is:"); else if(m.bt || m.ch) m.t = L("Ini yang saya jumpa.", "Here is what I found."); else { var alt = find(t, 3);
          m.t = alt.length ? L("Saya kurang pasti. Mungkin salah satu ini:", "I'm not sure. Maybe one of these:") : L("Saya kurang pasti. Cuba tanya dengan cara lain:", "I'm not sure. Try asking another way:"); if(alt.length){ m.open = {id: alt[0].id, lb: alt[0].lb}; m.more = alt.slice(1).map(function(x){ return {id: x.id, where: x.where}; }); } else m.ch = [L("Apa yang awak boleh buat?", "What can you do?"), L("Senaraikan semua ciri", "List every feature")]; } }
      star("speak"); push(m); if(last && last.undo) showUndo(last); if(r.fixedModel && card) { var hd = card.querySelector(".tyTt small"); if(hd) hd.innerHTML = '<i class="tyDot st-idle"></i>' + E(H.aiLabel() + " → " + String(r.model).replace(/^[a-z0-9-]+\//i, "").replace(/:free$/, "")); } setTimeout(function(){ star("idle"); }, 900); done && done(m); }, pic ? pic.url : null); }); }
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
function voiceReply(m){ if(!card || mode !== "voice") return; vt("tyVr", m.t); vt("tyVt", m.err ? "⚠️" : L("Menjawab…", "Answering…")); star(m.err ? "error" : "speak");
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
function openCard(m, from){ H = window.TYH; try{ H.alarmPreload(); }catch(e){} if(!SUR && H.surahs) H.surahs(function(l){ SUR = l && l.length ? l : null; }); if(m) mode = m === "voice" ? "voice" : "chat"; panel = "";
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
function close(){ if(!open_) return; open_ = false; cancelAnimationFrame(tkRaf); wsel = null; stopVoice(); try{ H.speakStop(); }catch(e){} var c = card, s = scrim; card = null; scrim = null;
  removeEventListener("keydown", esc_); removeEventListener("resize", re_); document.body.classList.remove("tyOpen");
  if(c){ c.classList.remove("in"); c.classList.add("out"); } if(s){ s.classList.remove("in"); }
  setTimeout(function(){ if(c) c.remove(); if(s) s.remove(); if(window.AIStat) AIStat.check(); }, 340); }
window.Tanya = {open: openCard, close: close, isOpen: function(){ return open_; }, ask: function(t){ if(!open_) openCard("chat"); send(t); },
  pure: {lang: lang, find: function(q, n){ H = window.TYH; return find(q, n); }, parseWhen: parseWhen, intent: intent, parseActs: parseActs, score: score, norm: norm, surahFind: surahFind, wordAt: wordAt, rcSug: rcSug, rcAct: rcAct, QS: QS, normAct: normAct, themeOf: function(q){ H = window.TYH; return themeOf(q); }, pageFor: function(a){ H = window.TYH; return pageFor(a); }, catalogue: function(f){ H = window.TYH; return catalogue(f); }}};
})();
