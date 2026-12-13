/* My Ihsan 0.8.98 (owner, batch 4 of docs/plans/ai-everywhere.md): one "✨ Fill from photo" for every form.
   When a form opens (a sheet or overlay with 2+ boxes to fill and a Save / Add button, and no scan of its own), app.js calls
   AIScan.attach(root). The button picks a photo (ibPickImage, so a photo handed over from Ask is used), keeps it in Att, reads THIS
   form's own boxes (label, kind, dropdown choices), asks the AI chosen for "Fill a form from a photo" (private: never the free AI)
   to fill them, and fills the boxes. Nothing is saved: the person checks the boxes and taps the form's own Save.
   ID pages (IC, passport, visa) are never sent. ES5. */
window.AIScan = (function(){
"use strict";
var T = function(ms, en){ var H = window.TYH; return H && H.L ? H.L(ms, en) : en; };
function toast(t){ if(window.TYH && TYH.toast) TYH.toast(t); }
function vis(el){ if(!el || el.disabled || el.readOnly) return false;
  if(el.classList.contains("ibhid")){ var w = el.nextElementSibling; return !!(w && /\b(ibdt|ibrows)\b/.test(w.className) && vis(w)); } /* the app's date wheel and rows hide the real box */
  var r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; }
var SKIP = /^(hidden|password|file|checkbox|radio|range|color|button|submit|reset|search|image)$/;
function txt(el){ return String(el && el.textContent || "").replace(/\s+/g, " ").trim(); }
function bare(el){ var c = el.cloneNode(true); [].slice.call(c.querySelectorAll("input,select,textarea,button,.ibdt,.ibrows,small.hint")).forEach(function(x){ x.remove(); }); return txt(c); }
// what the box is called: <label for>, a wrapping <label>, aria-label, placeholder, or the words just before it
function label(el, root){ var id = el.id, l = "";
  if(id){ try{ var lf = root.querySelector('label[for="' + id.replace(/"/g, "") + '"]'); if(lf) l = txt(lf); }catch(e){} }
  if(!l){ var wl = el.closest("label"); if(wl) l = bare(wl); }
  if(!l) l = el.getAttribute("aria-label") || el.getAttribute("title") || "";
  var ph = el.getAttribute("placeholder") || ""; if(!l && !/^[\d.,\s\-]*$/.test(ph)) l = ph;
  /* the words just before it, but never another box's own label */
  if(!l){ var p = el.previousElementSibling; for(var i = 0; i < 3 && p && !l; i++){ if(/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(p.tagName) || /\b(ibdt|ibrows)\b/.test(p.className) || (p.tagName === "LABEL" && (p.htmlFor || p.querySelector("input,select,textarea")))) break; l = bare(p); p = p.previousElementSibling; } }
  if(!l && el.parentElement && el.parentElement !== root && el.parentElement.querySelectorAll("input,select,textarea").length === 1){ l = bare(el.parentElement); }
  return String(l).replace(/[*:：]+\s*$/, "").slice(0, 70); }
function fields(root){ var out = [];
  [].slice.call(root.querySelectorAll("input,select,textarea")).forEach(function(el){ if(out.length >= 25) return;
    if(el.tagName === "INPUT" && SKIP.test((el.type || "text").toLowerCase())) return; if(!vis(el) || el.closest(".aiScanB,.tyCard")) return;
    if(/search|cari/i.test(el.id + " " + (el.getAttribute("placeholder") || ""))) return;
    var f = {el: el, lb: label(el, root), t: el.tagName === "SELECT" ? "choice" : el.tagName === "TEXTAREA" ? "text" : (el.type || "text").toLowerCase()};
    if(f.t === "choice") f.opts = [].slice.call(el.options).map(function(o){ return [o.value, txt(o)]; }).filter(function(o){ return o[1]; }).slice(0, 40);
    if(el.inputMode === "decimal" || el.inputMode === "numeric") f.t = "number";
    out.push(f); });
  return out; }
// a form worth a button: 2+ boxes, a Save / Add button, no scan of its own, not a settings, search, sign-in or share sheet
var SAVE = /\b(simpan|save|tambah|add|kemas ?kini|update|sahkan|confirm|rekod|record|daftar|register)\b|✔|✓/i;
var OWN = /imbas|\bscan\b|isi dari|fill from|baca dari|read from|baca tarikh|baca gambar|tangkapan skrin|screenshot/i;
var DENY = /tetapan|settings|cari\b|search|log masuk|sign in|kata laluan|password|tandatangan|signature|import|eksport|export|kongsi|share|pratonton|preview|warna|colou?r|padam|delete|terjemah|translate|kod |code|tanya ihsan|ask ihsan|tema|theme|pembesar suara|speaker|walkie|kiblat|qibla|tasbih|kalkulator|calculator|zikir/i;
var IDS = /\b(ic|mykad|kad pengenalan|pasport|passport|visa)\b/i;
/* 0.9.02: [data-noscan] marks a sheet that reads photos itself (the shopping list preview) */
function wants(root){ if(!root || root.querySelector(".aiScanB,[data-noscan]")) return false; var h = root.querySelector("h3,h2,.ttl,.title"), tt = txt(h);
  if(DENY.test(tt)) return false; var bs = [].slice.call(root.querySelectorAll("button")).filter(function(x){ return !x.closest(".ibdt,.ibrows,.aiScanB"); }).map(txt);
  if(bs.some(function(b){ return OWN.test(b); })) return false; if(!bs.some(function(b){ return SAVE.test(b); })) return false;
  return fields(root).length >= 2; }
function prompt(fl, title){ var ln = fl.map(function(f, i){ var k = f.t === "number" ? "number, digits only" : f.t === "date" ? "date YYYY-MM-DD" : f.t === "time" ? "time HH:MM" : f.t === "datetime-local" ? "YYYY-MM-DDTHH:MM" : f.t === "month" ? "YYYY-MM" : f.t === "tel" ? "phone number" : f.t === "email" ? "email" : f.t === "choice" ? "one of: " + f.opts.map(function(o){ return o[1]; }).join(" | ") : "text";
    return (i + 1) + ". " + (f.lb || "box " + (i + 1)) + " (" + k + ")"; });
  return "This photo is a document for the form \"" + title + "\" in a Malaysian family app. Read the photo and fill the form's boxes.\n" + ln.join("\n") +
    "\nReply ONLY with JSON like {\"1\":\"...\",\"2\":\"...\"}. Use null when the photo does not show it. Never guess. Numbers without currency signs or commas. Keep the photo's language for names and notes." +
    "\nIf the photo is an IC, passport or visa page, reply only {\"id\":true}."; }
function parse(t){ var s = String(t || "").replace(/```(?:json)?/g, ""), a = s.indexOf("{"), b = s.lastIndexOf("}"); if(a < 0 || b < a) return null; try{ return JSON.parse(s.slice(a, b + 1)); }catch(e){ return null; } }
function set(el, v){ var proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : el.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  try{ Object.getOwnPropertyDescriptor(proto, "value").set.call(el, v); }catch(e){ el.value = v; }
  el.dispatchEvent(new Event("input", {bubbles: true})); el.dispatchEvent(new Event("change", {bubbles: true})); }
var MON = {jan:1, feb:2, mac:3, mar:3, apr:4, mei:5, may:5, jun:6, jul:7, ogo:8, aug:8, sep:9, okt:10, oct:10, nov:11, dis:12, dec:12};
function date(v){ v = String(v).trim(); var m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if(m) return m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2);
  m = v.match(/^(\d{1,2})[\/.\- ](\d{1,2})[\/.\- ](\d{2,4})$/); if(m){ var y = m[3].length === 2 ? "20" + m[3] : m[3]; return y + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2); }
  m = v.match(/^(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})$/i); if(m && MON[m[2].toLowerCase()]) return m[3] + "-" + ("0" + MON[m[2].toLowerCase()]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
  return ""; }
function today(){ var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
// fill(fl, j) → how many boxes were filled; only empty boxes and dropdowns are changed, so nothing typed is lost
function fill(fl, j){ var n = 0;
  fl.forEach(function(f, i){ var v = j[String(i + 1)]; if(v == null || v === "" || typeof v === "object") return; v = String(v).trim(); var el = f.el;
    var cur = String(el.value || "").trim(); /* a date box that only holds today's date (the form's default) may be filled */
    if(f.t !== "choice" && cur && !/^0([.,]0+)?$/.test(cur) && !(f.t === "date" && cur === today())) return;
    if(f.t === "number"){ v = v.replace(/[^\d.\-]/g, ""); if(!v || isNaN(+v)) return; }
    else if(f.t === "date"){ v = date(v); if(!v) return; }
    else if(f.t === "time"){ var tm = v.match(/(\d{1,2})[:.](\d{2})\s*(am|pm|pagi|petang|malam)?/i); if(!tm) return; var hh = +tm[1]; if(/pm|petang|malam/i.test(tm[3] || "") && hh < 12) hh += 12; if(/am|pagi/i.test(tm[3] || "") && hh === 12) hh = 0; v = ("0" + hh).slice(-2) + ":" + tm[2]; }
    else if(f.t === "choice"){ var lo = v.toLowerCase(), o = f.opts.filter(function(x){ return x[0].toLowerCase() === lo || x[1].toLowerCase() === lo; })[0] || f.opts.filter(function(x){ return x[1].toLowerCase().indexOf(lo) >= 0 || lo.indexOf(x[1].toLowerCase()) >= 0; })[0]; if(!o) return; v = o[0]; }
    set(el, v); el.classList.add("aiFilled"); n++; });
  return n; }
function run(root, title, kind){ var fl = fields(root); if(fl.length < 2) return;
  if(IDS.test(title)){ toast(T("IC, pasport dan visa tidak dihantar kepada AI.", "IC, passport and visa pages are never sent to an AI.")); return; }
  var pick = window.ibPickImage; if(!pick) return;
  pick("ask", 1600, function(u){ if(!u) return; if(window.Att) Att.keep(u, {src: "form:" + (kind || "form"), ai: true});
    var b = root.querySelector(".aiScanB"); if(b){ b.disabled = true; b.textContent = "⏳ " + T("AI sedang membaca…", "The AI is reading…"); }
    var done = function(msg){ if(b){ b.disabled = false; b.textContent = "✨ " + T("Isi dari gambar", "Fill from photo"); } if(msg) toast(msg); };
    if(!window.HalalAI){ done(T("AI belum sedia", "The AI is not ready")); return; }
    HalalAI.complete([{role: "user", content: [{type: "text", text: prompt(fl, title)}, {type: "image_url", image_url: {url: u}}]}], 1500, T, "", "form").then(function(r){
      var j = parse(r && r.text); if(!j){ done(T("AI tidak dapat membaca. Cuba gambar yang lebih jelas.", "The AI could not read it. Try a clearer photo.")); return; }
      if(j.id){ done(T("Ini halaman pengenalan. Ia disimpan sebagai gambar sahaja.", "This is an ID page. It is kept as a photo only.")); return; }
      var n = fill(fl, j); done(n ? "✓ " + T("Diisi " + n + " kotak. Semak, kemudian tekan Simpan.", "Filled " + n + " boxes. Check them, then tap Save.") : T("Tiada yang dapat diisi dari gambar ini.", "Nothing could be filled from this photo.")); },
    function(e){ done("⚠️ " + (e && e.message || e)); }); }); }
function attach(root, kind){ if(!wants(root)) return false; var h = root.querySelector("h3,h2,.ttl,.title"), title = txt(h).replace(/^[^\wÀ-ɏ]+/, "") || T("Borang", "Form");
  var b = document.createElement("button"); b.type = "button"; b.className = "btn alt full aiScanB"; b.textContent = "✨ " + T("Isi dari gambar", "Fill from photo");
  b.onclick = function(e){ e.preventDefault(); e.stopPropagation(); run(root, title, kind); };
  var body = root.querySelector(".shb"); if(body) body.insertBefore(b, body.firstChild);
  else { var hh = root.querySelector("h3,h2,.ttl,.title"); if(hh && hh.parentNode === root) root.insertBefore(b, hh.nextSibling); else root.insertBefore(b, root.firstChild); }
  return true; }
/* forms that sit on the page itself (My meds, Vitals, Planner): the smallest card that holds the boxes and its Save button */
function scanView(v){ var n = 0; if(!v) return 0;
  [].slice.call(v.querySelectorAll(".card")).forEach(function(c){ if(c.querySelector(".card")) return; if(attach(c, "page")) n++; });
  return n; }
return {attach: attach, wants: wants, scanView: scanView, pure: {fields: fields, label: label, prompt: prompt, parse: parse, fill: fill, date: date}};
})();
