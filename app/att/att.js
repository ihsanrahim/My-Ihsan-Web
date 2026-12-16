/* My Ihsan 0.8.14 (owner): one store for every photo and screenshot the app keeps (window.Att).
   - Att.put(dataUrl, {src, ai}) keeps the full picture (longest side 1600 px; PNG stays PNG, e.g. signatures) and a small thumbnail (200 px).
   - The index ihsan_att = [{id, t (thumbnail data URL), w, h, src, ai, at, d (Drive file id)}] is synced (Drive section "photos"),
     so the web app shows every thumbnail at once; the full picture is in app storage (phone: files att/<id>.txt, web: IndexedDB)
     and on Drive (appDataFolder att_<id>.txt, uploaded after each sync, "Photos over Wi-Fi only" respected); the web app downloads it when opened.
   - Att.strip(ids, {add, del}) → thumbnails html; Att.bind(root, {onAdd, onDel}); Att.view(id) full-screen viewer with share and delete.
   - Photos taken for the AI (src flagged ai) can be removed automatically after 30 days (Settings › Photos; off unless the user turns it on).
   ES5. No network calls of its own: Drive goes through DriveSync (Att.push / Att.drive). */
window.Att = (function(){
"use strict";
var KEY = "ihsan_att", GONE = "ihsan_attgone", FGONE = "ihsan_attfgone", FDIR = "ihsan_attdir", CFG = "ihsan_attcfg", H = {}, MEM = {}, DRV = null, idb = null;
function L(a, b){ return H.L ? H.L(a, b) : b; }
function E(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
function N(){ return H.N || {}; }
function nat(){ var n = N(); return !!(window.Native && n.qWrite && n.qRead); }
function rid(){ var s = "", a = "abcdefghijkmnpqrstuvwxyz23456789"; for(var i = 0; i < 14; i++) s += a[Math.floor(Math.random() * a.length)]; return "a" + s; }
function load(k, d){ try{ var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; }catch(e){ return d; } }
// the index is read once and kept for 1.5 s (lists ask for many thumbnails in one go); every save here refreshes it, a sync from Drive within 1.5 s
var CA = null, CM = null, CT = 0;
function idx(){ if(CA && Date.now() - CT < 1500) return CA.slice(); var a = load(KEY, []); CA = Array.isArray(a) ? a : []; CM = {}; CA.forEach(function(x){ CM[x.id] = x; }); CT = Date.now(); return CA.slice(); }
function saveIdx(a){ try{ localStorage.setItem(KEY, JSON.stringify(a)); }catch(e){ if(H.toast) H.toast(L("Storan penuh", "Storage is full")); } CA = null; upSoon(); }
function rec(id){ if(!CA || Date.now() - CT >= 1500) idx(); return CM[id] || null; }
function cfg(){ return load(CFG, {auto30: false}) || {auto30: false}; }
// ---------- pictures ----------
function fit(url, px, q, png){ return new Promise(function(res){ var im = new Image(); im.onload = function(){ var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, px / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); var x = c.getContext("2d"); if(!png){ x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); } x.drawImage(im, 0, 0, c.width, c.height);
    res({d: png ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", q), w: c.width, h: c.height}); }; im.onerror = function(){ res(null); }; im.src = url; }); }
// ---------- full pictures in app storage ----------
function db(){ if(idb) return idb; idb = new Promise(function(ok){ if(!window.indexedDB){ ok(null); return; } var r; try{ r = indexedDB.open("ihsan_att", 1); }catch(e){ ok(null); return; }
    r.onupgradeneeded = function(){ r.result.createObjectStore("f"); }; r.onsuccess = function(){ ok(r.result); }; r.onerror = function(){ ok(null); }; }); return idb; }
function fullPut(id, data){ MEM[id] = data; if(nat()){ N().qWrite("att/" + id + ".txt", data); return Promise.resolve(); }
  return db().then(function(d){ if(!d) return; return new Promise(function(ok){ var t = d.transaction("f", "readwrite"); t.objectStore("f").put(data, id); t.oncomplete = ok; t.onerror = ok; }); }); }
function fullLocal(id){ if(MEM[id]) return Promise.resolve(MEM[id]); if(nat()){ var v = "", r = rec(id); try{ v = r && r.p && N().photoFull ? N().photoFull(id) || "" : N().qRead("att/" + id + ".txt") || ""; }catch(e){} return Promise.resolve(v); }
  return db().then(function(d){ if(!d) return ""; return new Promise(function(ok){ var t = d.transaction("f"), g = t.objectStore("f").get(id); g.onsuccess = function(){ ok(g.result || ""); }; g.onerror = function(){ ok(""); }; }); }); }
function fullDel(id){ delete MEM[id]; if(nat()){ try{ N().qDelete("att/" + id + ".txt"); }catch(e){} return; } db().then(function(d){ if(d) d.transaction("f", "readwrite").objectStore("f").delete(id); }); }
// the full picture: app storage, else Drive (then kept), else the thumbnail
function get(id){ return fullLocal(id).then(function(v){ if(v) return v; var r = rec(id); if(r && r.d && DRV){ return DRV.down(r.d).then(function(t){ if(t && /^data:image\//.test(t)){ fullPut(id, t); return t; } return r.t || ""; }, function(){ return r.t || ""; }); } return r ? r.t || "" : ""; }); }
function sig(v){ v = String(v || ""); return v.length + ":" + v.slice(-24); }
// ---------- keep / remove ----------
// put(data, {src, ai, id}) → Promise(id). id: keep a caller's own id (Business keeps its image ids).
function put(data, o){ o = o || {}; if(!/^data:image\//.test(String(data || ""))) return Promise.resolve(""); var png = /^data:image\/png/.test(data), id = o.id || rid();
  return Promise.all([fit(data, 1600, 0.82, png), fit(data, 200, 0.72, png)]).then(function(r){ if(!r[0]) return "";
    var sg = sig(data), dup = o.auto ? [] : idx().filter(function(x){ return x.auto && x.s === sg && x.id !== id; });   // 0.8.96: a feature saving its own copy replaces the picker's automatic one
    dup.forEach(function(x){ del(x.id); });
    if(o.auto && idx().some(function(x){ return !x.auto && x.s === sg; })) return id;   // the feature already keeps it
    var a = idx().filter(function(x){ return x.id !== id; }), rw = {id: id, t: r[1] ? r[1].d : "", w: r[0].w, h: r[0].h, src: o.src || "", ai: !!o.ai, at: Date.now(), d: "", s: sg}; if(o.auto) rw.auto = 1; a.push(rw); saveIdx(a);
    return fullPut(id, r[0].d).then(function(){ if(cfg().gf) fSoon(); return id; }); }); }
// keep(data, o) → the id at once; the picture is saved in the background (callers that store the id before the AI answers)
// 0.8.16: without an id of its own the picture's id comes from its content, so the same picture (an AI retry, a feature that also keeps it) is kept once
var PEND = {};
function keep(data, o){ o = o || {}; if(!/^data:image\//.test(String(data || ""))) return ""; var id = o.id || ("k" + hid(data).slice(1)); if(!o.id && (rec(id) || PEND[id])) return id;
  var c = {}; for(var k in o) c[k] = o[k]; c.id = id; PEND[id] = 1; put(data, c).then(function(){ delete PEND[id]; }, function(){ delete PEND[id]; }); return id; }
function del(id){ var r = rec(id); if(!r) return; saveIdx(idx().filter(function(x){ return x.id !== id; })); if(r.p){ try{ if(nat() && N().photoDel) N().photoDel(id); }catch(e){} } else fullDel(id); if(r.d){ var g = load(GONE, []); g.push(r.d); try{ localStorage.setItem(GONE, JSON.stringify(g)); }catch(e){} } if(r.g){ var gg = load(FGONE, []); gg.push(r.g); try{ localStorage.setItem(FGONE, JSON.stringify(gg)); }catch(e){} fSoon(); } }
// Stage 2 (0.8.15): features that keep their own copy mirror it here under a fixed id, so it syncs and opens in the web app.
// mirror(id, data, {src, ai}): saved once; saving the same picture again does nothing; empty data removes it.
function mirror(id, data, o){ o = o || {}; if(!id) return Promise.resolve(""); var r = rec(id); if(!data){ if(r) del(id); return Promise.resolve(""); }
  if(r && (r.s === sig(data) || r.t === data)) return Promise.resolve(id); var c = {id: id}; for(var k in o) c[k] = o[k]; return put(data, c); }
// ref(id, src): a photo already in the phone's own photo folder (Baby, Run, TV Display: files/photos/<id>.jpg) — only the thumbnail and the Drive copy are added
function ref(id, src){ if(!id || rec(id) || !nat() || !N().photoThumb) return Promise.resolve(""); var t = ""; try{ t = N().photoThumb(id) || ""; }catch(e){} if(!t) return Promise.resolve("");
  return fit(t, 200, 0.72, false).then(function(f){ if(!f || rec(id)) return ""; var a = idx(); a.push({id: id, t: f.d, w: 0, h: 0, src: src || "", ai: false, at: Date.now(), d: "", p: 1}); saveIdx(a); return id; }); }
// own(ids, src): photos of the phone's photo folder (or the browser preview's ihsan_phx_<id>) brought in once; missing ones are skipped
function own(ids, src){ var ch = Promise.resolve(); (ids || []).forEach(function(id){ if(!id || rec(id)) return; ch = ch.then(function(){ if(/^f/.test(id)){ var v = ""; try{ v = localStorage.getItem("ihsan_phx_" + id) || ""; }catch(e){} return v ? mirror(id, v, {src: src}) : ""; } return ref(id, src); }); }); return ch; }
// pic(id, local): what a feature shows: its own copy when it has one, else the synced thumbnail (another phone, the web app)
function pic(id, local){ return local || (rec(id) ? rec(id).t : "") || ""; }
// hid(data): a stable id for a picture that has no id of its own (Kids photo log)
function hid(v){ v = String(v || ""); var h = 5381, st = Math.max(1, Math.floor(v.length / 4000)); for(var i = 0; i < v.length; i += st) h = ((h * 33) ^ v.charCodeAt(i)) >>> 0; return "h" + h.toString(36) + v.length.toString(36); }
function list(src){ return idx().filter(function(x){ return !src || x.src === src || x.src.indexOf(src + ":") === 0; }).sort(function(a, b){ return b.at - a.at; }); }
// photos taken for the AI or a one-time tool: removed after 30 days when the setting is on
function sweep(){ if(!cfg().auto30) return 0; var lim = Date.now() - 30 * 864e5, n = 0; idx().forEach(function(x){ if(x.ai && x.at < lim){ del(x.id); n++; } }); return n; }
// ---------- Drive (called by DriveSync after each sync) ----------
function wifiOk(m){ if(!m || !m.wifi) return true; var c = navigator.connection || {}; return !c.type || c.type === "wifi" || c.type === "ethernet"; }
function push(api){ DRV = api; var a = idx(), m = api.meta ? api.meta() : null, ch = Promise.resolve(), changed = false;
  var g = load(GONE, []); if(g.length){ ch = ch.then(function(){ return Promise.all(g.map(function(fid){ return api.del(fid).catch(function(){}); })).then(function(){ localStorage.removeItem(GONE); }); }); }
  // 0.8.60: tell DriveSync how many photos and how many bytes are waiting (api.plan), then each one as it goes up (api.one)
  var wait = wifiOk(m) ? a.filter(function(r){ return !r.d; }) : [], sizes = {}, k = 0;
  if(wait.length && api.plan){ var pc = Promise.resolve(); wait.forEach(function(r){ pc = pc.then(function(){ return fullLocal(r.id).then(function(v){ sizes[r.id] = v ? v.length : 0; }, function(){}); }); });
    ch = ch.then(function(){ return pc; }).then(function(){ var t = 0; Object.keys(sizes).forEach(function(i){ t += sizes[i]; }); api.plan(wait.length, t); }); }
  wait.forEach(function(r){ ch = ch.then(function(){ return fullLocal(r.id).then(function(v){ if(!v){ k++; return; } return api.up("att_" + r.id + ".txt", v).then(function(f){ k++; if(api.one) api.one(k, v.length); if(f && f.id){ var cur = rec(r.id); if(cur){ var b = idx().map(function(x){ if(x.id === r.id) x.d = f.id; return x; }); saveIdx(b); changed = true; } } }); }); }); });
  return ch.then(function(){ fSoon(); return changed; }); }
// ---------- 0.9.21 (owner: "any upload for any receipt, a small link to open the actual image in a saved My Ihsan folder in Google Drive … also can delete") ----------
// Settings › Photos "Save photos as images in Google Drive" (cfg().gf, off by default): each photo is also uploaded as a real
// JPEG/PNG to My Drive › My Ihsan › <feature> (scope drive.file: the app sees only the files it made). rec.g = file id, rec.gl = its link.
// Deleting in the app deletes that copy too (queue ihsan_attfgone). The token comes from H.ftok(interactive) (event "drivef").
var FT = 0, FBUSY = false, FAPI = "https://www.googleapis.com";
var SUB = {zakat: ["Zakat", "Zakat"], fin: ["Kewangan", "Finance"], finance: ["Kewangan", "Finance"], bill: ["Bil", "Bills"], split: ["Bil", "Bills"], health: ["Kesihatan", "Health"], baby: ["Bayi", "Baby"], ask: ["Tanya", "Ask"]};
function fSoon(){ if(!FT) FT = setTimeout(function(){ FT = 0; fsync(false); }, 1500); }
function fdir(){ return load(FDIR, {}) || {}; }
function fname(r){ var d = new Date(r.at || Date.now()), p = function(n){ return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + p(d.getMinutes()) + " " + fsub(r.src) + " " + r.id.slice(-4) + (/^data:image\/png/.test(r.t || "") ? ".png" : ".jpg"); }
function fsub(src){ var k = String(src || "").split(":")[0].toLowerCase(); return SUB[k] ? SUB[k][1] : (k ? k.charAt(0).toUpperCase() + k.slice(1) : "Other"); }
function freq(tok, method, url, body, ctype){ var h = {Authorization: "Bearer " + tok}; if(ctype) h["Content-Type"] = ctype;
  return fetch(FAPI + url, {method: method, headers: h, body: body}).then(function(r){ if(r.status === 404 && method === "DELETE") return null; if(!r.ok){ var e = new Error("HTTP " + r.status); e.code = r.status; throw e; } return r.status === 204 ? null : r.json(); }); }
function fdirId(tok, name, parent){ var q = "name='" + name.replace(/'/g, "\\'") + "' and mimeType='application/vnd.google-apps.folder' and trashed=false" + (parent ? " and '" + parent + "' in parents" : " and 'root' in parents");
  return freq(tok, "GET", "/drive/v3/files?q=" + encodeURIComponent(q) + "&fields=files(id)&pageSize=1").then(function(r){ if(r && r.files && r.files[0]) return r.files[0].id;
    return freq(tok, "POST", "/drive/v3/files?fields=id", JSON.stringify({name: name, mimeType: "application/vnd.google-apps.folder", parents: [parent || "root"]}), "application/json").then(function(f){ return f.id; }); }); }
function fbytes(data){ var b64 = String(data).split(",")[1] || "", bin = atob(b64), u = new Uint8Array(bin.length); for(var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
function fup(tok, name, parent, data){ var b = "ihsan" + Math.random().toString(36).slice(2), mt = (String(data).match(/^data:([^;,]+)/) || [])[1] || "image/jpeg";
  var body = new Blob(["--" + b + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + JSON.stringify({name: name, parents: [parent]}) + "\r\n--" + b + "\r\nContent-Type: " + mt + "\r\n\r\n", fbytes(data), "\r\n--" + b + "--"]);
  return freq(tok, "POST", "/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink", body, "multipart/related; boundary=" + b); }
function fset(id, g, gl){ var a = idx(); a.forEach(function(x){ if(x.id === id){ if(g){ x.g = g; x.gl = gl || ""; } else { delete x.g; delete x.gl; } } }); try{ localStorage.setItem(KEY, JSON.stringify(a)); }catch(e){} CA = null; upSoon(); }
// fsync(interactive) → Promise {n (uploaded), del (deleted)}; does nothing when the setting is off or there is no token
function fsync(interactive){ if(FBUSY || !cfg().gf || !H.ftok) return Promise.resolve({n: 0, del: 0}); FBUSY = true; var out = {n: 0, del: 0};
  return H.ftok(!!interactive).then(function(tok){ if(!tok) return out; var dir = fdir(), ch = Promise.resolve(), gone = load(FGONE, []);
    if(gone.length){ ch = ch.then(function(){ return Promise.all(gone.map(function(fid){ return freq(tok, "DELETE", "/drive/v3/files/" + fid).then(function(){ out.del++; }, function(){}); })).then(function(){ localStorage.removeItem(FGONE); }); }); }
    var wait = wifiOk(DRV && DRV.meta ? DRV.meta() : null) ? idx().filter(function(r){ return !r.g; }) : [];
    if(wait.length) ch = ch.then(function(){ return dir.root ? dir.root : fdirId(tok, "My Ihsan").then(function(id){ dir.root = id; dir.sub = {}; try{ localStorage.setItem(FDIR, JSON.stringify(dir)); }catch(e){} return id; }); });
    wait.forEach(function(r){ ch = ch.then(function(){ return get(r.id).then(function(v){ if(!v || !/^data:image\//.test(v) || !rec(r.id)) return; var sn = fsub(r.src), sid = (dir.sub || {})[sn];
      return (sid ? Promise.resolve(sid) : fdirId(tok, sn, dir.root).then(function(id){ dir.sub = dir.sub || {}; dir.sub[sn] = id; try{ localStorage.setItem(FDIR, JSON.stringify(dir)); }catch(e){} return id; }))
        .then(function(p){ return fup(tok, fname(r), p, v); }).then(function(f){ if(f && f.id){ if(rec(r.id)){ fset(r.id, f.id, f.webViewLink || ("https://drive.google.com/file/d/" + f.id + "/view")); out.n++; } else freq(tok, "DELETE", "/drive/v3/files/" + f.id).catch(function(){}); } }); }); }); });
    return ch.then(function(){ return out; }, function(e){ if(e && e.code === 404){ try{ localStorage.removeItem(FDIR); }catch(x){} } return out; }); }).then(function(o){ FBUSY = false; return o; }, function(){ FBUSY = false; return out; }); }
function fopen(u){ if(H.open) H.open(u); else window.open(u, "_blank"); }
function folder(){ var d = fdir(); return d.root ? "https://drive.google.com/drive/folders/" + d.root : ""; }
// ---------- thumbnails and the viewer ----------
function strip(ids, o){ o = o || {}; ids = (ids || []).filter(Boolean);
  return '<div class="attS">' + ids.map(function(id){ var r = rec(id); return '<span class="attT"><img data-att="' + E(id) + '" src="' + E(r && r.t || "") + '" alt="' + E(L("Gambar", "Photo")) + '">' + (o.del ? '<button class="attX" data-attx="' + E(id) + '" aria-label="' + E(L("Padam", "Delete")) + '">✕</button>' : '') + (r && r.gl ? '<button class="attG" data-attg="' + E(id) + '" aria-label="' + E(L("Buka di Google Drive", "Open in Google Drive")) + '">↗</button>' : '') + '</span>'; }).join("") +
    (o.add ? '<button class="attA" data-atta="1" aria-label="' + E(L("Tambah gambar", "Add a photo")) + '">＋📷</button>' : '') + '</div>'; }
function bind(root, o){ o = o || {}; if(!root) return;
  [].forEach.call(root.querySelectorAll("[data-att]"), function(im){ im.onclick = function(e){ e.stopPropagation(); view(im.getAttribute("data-att"), o); }; });
  [].forEach.call(root.querySelectorAll("[data-attx]"), function(b){ b.onclick = function(e){ e.stopPropagation(); var id = b.getAttribute("data-attx"); if(!confirm(dq(id))) return; del(id); if(o.onDel) o.onDel(id); }; });
  [].forEach.call(root.querySelectorAll("[data-attg]"), function(b){ b.onclick = function(e){ e.stopPropagation(); var r = rec(b.getAttribute("data-attg")); if(r && r.gl) fopen(r.gl); }; });
  [].forEach.call(root.querySelectorAll("[data-atta]"), function(b){ b.onclick = function(e){ e.stopPropagation(); if(o.onAdd) o.onAdd(); }; }); }
function dq(id){ var r = rec(id); return r && r.g ? L("Padam gambar ini? Salinan dalam Google Drive › My Ihsan juga dipadam.", "Delete this photo? Its copy in Google Drive › My Ihsan is deleted too.") : L("Padam gambar ini?", "Delete this photo?"); }
function view(id, o){ o = o || {}; var r = rec(id), old = document.getElementById("attView"); if(old) old.parentNode.removeChild(old);
  var v = document.createElement("div"); v.id = "attView"; v.innerHTML = '<div class="attVb"><button data-k="x" aria-label="' + E(L("Tutup", "Close")) + '">✕</button><span>' + (r ? E(new Date(r.at).toLocaleDateString()) : "") + '</span>' +
    (r && r.gl ? '<button data-k="g">↗ Drive</button>' : '') + (H.share ? '<button data-k="s">↗ ' + E(L("Kongsi", "Share")) + '</button>' : '') + (o.del !== false && r ? '<button data-k="d">🗑 ' + E(L("Padam", "Delete")) + '</button>' : '') + '</div><div class="attVi"><img alt="" src="' + E(r && r.t || "") + '"></div><div class="attVl">⏳</div>';
  document.body.appendChild(v); var img = v.querySelector("img"), lo = v.querySelector(".attVl");
  get(id).then(function(full){ if(full) img.src = full; lo.style.display = "none"; }, function(){ lo.textContent = L("Gambar penuh tiada (belum disegerak)", "The full photo isn't here yet (not synced)"); });
  v.querySelector('[data-k="x"]').onclick = close;
  var gb = v.querySelector('[data-k="g"]'); if(gb) gb.onclick = function(){ fopen(r.gl); };
  var s = v.querySelector('[data-k="s"]'); if(s) s.onclick = function(){ get(id).then(function(full){ if(full) H.share(full, id); }); };
  var d = v.querySelector('[data-k="d"]'); if(d) d.onclick = function(){ if(!confirm(dq(id))) return; del(id); close(); if(o.onDel) o.onDel(id); }; }
// ---------- 0.8.17 (owner "show the thumbnail as gallery or under the upload button for all uploads") ----------
// A button with data-up="src[,src2]" gets a row of the photos uploaded there right under it (under its button row); an empty
// <div class="attUp" data-up="src"></div> is filled in place. The rows fill and refresh by themselves (new photo, delete, sync).
var ROW = /(^|\s)(btns|tpTwo|hOpts|kpWays|rseg|row)(\s|$)/, UT = 0, MO = null;
function upList(srcs){ var out = [], seen = {}; String(srcs || "").split(",").forEach(function(s){ s = s.trim(); if(s) list(s).forEach(function(r){ if(!seen[r.id]){ seen[r.id] = 1; out.push(r); } }); }); return out.sort(function(a, b){ return b.at - a.at; }); }
function upDraw(box){ var a = upList(box.getAttribute("data-up")), n = a.length, key = n + ":" + (n ? a[0].id + a[n - 1].id : "");
  if(box.getAttribute("data-k") === key) return; box.setAttribute("data-k", key);
  box.innerHTML = n ? '<div class="attUpH">📷 ' + E(L("Dimuat naik di sini", "Uploaded here")) + ' · ' + n + (n > 12 && H.gallery ? ' <button class="attUpM" data-upm="1">' + E(L("Semua", "All")) + ' ›</button>' : '') + '</div>' + strip(a.slice(0, 12).map(function(r){ return r.id; }), {del: true}) : "";
  bind(box, {}); var m = box.querySelector("[data-upm]"); if(m) m.onclick = function(e){ e.stopPropagation(); H.gallery(box.getAttribute("data-up").split(",")[0]); }; }
function upScan(){ UT = 0; if(!document.body) return;
  [].forEach.call(document.querySelectorAll("[data-up]:not(.attUp)"), function(b){ var src = b.getAttribute("data-up"), p = b.parentNode, at = p && p.className && ROW.test(String(p.className)) ? p : b;
    if(at === b){ var sib = b.nextElementSibling; while(sib && sib.getAttribute && sib.getAttribute("data-up") === src && !/attUp/.test(sib.className)){ at = sib; sib = sib.nextElementSibling; } }
    var nx = at.nextElementSibling; if(nx && /(^|\s)attUp(\s|$)/.test(nx.className) && nx.getAttribute("data-up") === src) return;
    var box = document.createElement("div"); box.className = "attUp"; box.setAttribute("data-up", src); if(at.parentNode) at.parentNode.insertBefore(box, at.nextSibling); });
  [].forEach.call(document.querySelectorAll(".attUp[data-up]"), upDraw); }
function upSoon(){ if(!UT) UT = setTimeout(upScan, 60); }
function upWatch(){ if(MO || !window.MutationObserver || !document.body) return; MO = new MutationObserver(function(ms){ for(var i = 0; i < ms.length; i++){ var t = ms[i].target; if(t && t.closest && t.closest(".attUp")) continue; upSoon(); return; } }); MO.observe(document.body, {childList: true, subtree: true}); upSoon(); }
function close(){ var v = document.getElementById("attView"); if(v){ v.parentNode.removeChild(v); return true; } return false; }
function css(){ if(document.getElementById("attCss")) return; var s = document.createElement("style"); s.id = "attCss";
  s.textContent = ".attS{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.attT{position:relative;width:56px;height:56px;border-radius:10px;overflow:hidden;background:rgba(127,127,127,.18);flex:0 0 auto}.attT img{width:100%;height:100%;object-fit:cover;display:block;cursor:zoom-in}" +
    ".attG{position:absolute;left:2px;bottom:2px;width:20px;height:20px;border-radius:50%;border:0;background:rgba(26,115,232,.9);color:#fff;font-size:11px;line-height:20px;padding:0}.attX{position:absolute;top:2px;right:2px;width:20px;height:20px;border-radius:50%;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:11px;line-height:20px;padding:0}.attA{width:56px;height:56px;border-radius:10px;border:1.5px dashed currentColor;background:transparent;color:inherit;opacity:.7;font-size:13px}" +
    "#attView{position:fixed;inset:0;z-index:9999;background:#000;display:flex;flex-direction:column;color:#fff}.attVb{display:flex;align-items:center;gap:8px;padding:10px;padding-top:calc(10px + env(safe-area-inset-top))}.attVb span{flex:1;opacity:.7;font-size:13px}" +
    ".attVb button{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);color:#fff;border-radius:12px;min-height:40px;min-width:40px;padding:0 12px;font-size:14px}.attVi{flex:1;overflow:auto;display:flex;align-items:center;justify-content:center;touch-action:pinch-zoom pan-x pan-y}" +
    ".attUp:empty{display:none}.attUp{margin:6px 0 2px}.attUpH{font-size:12px;opacity:.75;margin:2px 2px 0;display:flex;align-items:center;gap:6px}.attUpM{margin-left:auto;background:transparent;border:0;color:inherit;font-size:12px;text-decoration:underline;padding:4px}" +
    ".attVi img{max-width:100%;max-height:100%;object-fit:contain}.attVl{position:absolute;left:0;right:0;bottom:24px;text-align:center;font-size:13px;opacity:.75}";
  document.head.appendChild(s); }
function init(h){ H = h || {}; css(); try{ sweep(); }catch(e){} try{ upWatch(); }catch(e){} }
return {init: init, scan: upScan, put: put, keep: keep, mirror: mirror, ref: ref, hid: hid, own: own, pic: pic, get: get, del: del, rec: rec, list: list, thumb: function(id){ var r = rec(id); return r ? r.t : ""; }, strip: strip, bind: bind, view: view, close: close, sweep: sweep, push: push,
  cfg: cfg, setCfg: function(c){ try{ localStorage.setItem(CFG, JSON.stringify(c)); }catch(e){} }, stats: function(){ var a = idx(); return {n: a.length, ai: a.filter(function(x){ return x.ai; }).length, onDrive: a.filter(function(x){ return x.d; }).length, inFolder: a.filter(function(x){ return x.g; }).length}; },
  drive: function(api){ DRV = api; }, fsync: fsync, folder: folder, open: fopen, _fapi: function(u){ FAPI = u; }};
})();
