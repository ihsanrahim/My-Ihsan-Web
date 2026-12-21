/* My Ihsan 0.9.25: make a recorded MP4 whole before it is shared.
   MediaRecorder (Android WebView, Chrome, Safari) writes MP4 in fragments (moof + mdat about every 3 s) and leaves the
   length in the header at 0. WhatsApp and some galleries read only the first fragment, so a 45 s run video showed as 0:03.
   Mp4Fix.whole(arrayBuffer) rebuilds it as one ordinary MP4 (one moov with the full sample tables, one mdat) with the real
   length. Any file it doesn't understand comes back unchanged, so sharing never breaks because of it. ES5. */
(function(){
"use strict";
function u32(d, o){ return d.getUint32(o); }
function kids(d, o, e){ var out = [];
  while(o+8 <= e){ var sz = u32(d, o), t = String.fromCharCode(d.getUint8(o+4), d.getUint8(o+5), d.getUint8(o+6), d.getUint8(o+7)), h = 8;
    if(sz === 1){ sz = u32(d, o+8)*4294967296+u32(d, o+12); h = 16; } else if(sz === 0) sz = e-o;
    if(sz < h || o+sz > e) throw new Error("box");
    out.push({t: t, o: o, s: sz, h: h}); o += sz; }
  return out; }
function find(a, t){ for(var i = 0; i < a.length; i++) if(a[i].t === t) return a[i]; return null; }
var CONT = {moov: 1, trak: 1, mdia: 1, minf: 1, stbl: 1, edts: 1};
// a box tree we can write back: {t, raw:Uint8Array} for a leaf, {t, c:[...]} for a container
function tree(d, u8, b){ if(CONT[b.t]) return {t: b.t, c: kids(d, b.o+b.h, b.o+b.s).map(function(k){ return tree(d, u8, k); })}; return {t: b.t, raw: u8.subarray(b.o, b.o+b.s)}; }
function size(n){ if(n.raw) return n.raw.length; var s = 8; n.c.forEach(function(k){ s += size(k); }); return s; }
function put(n, out, o){ if(n.raw){ out.set(n.raw, o); return o+n.raw.length; } var s = size(n), d = new DataView(out.buffer, out.byteOffset);
  d.setUint32(o, s); for(var i = 0; i < 4; i++) out[o+4+i] = n.t.charCodeAt(i); o += 8; n.c.forEach(function(k){ o = put(k, out, o); }); return o; }
function leaf(t, len, fill){ var b = new Uint8Array(len+8), d = new DataView(b.buffer); d.setUint32(0, len+8); for(var i = 0; i < 4; i++) b[4+i] = t.charCodeAt(i); fill(d, 8); return {t: t, raw: b}; }
// set the duration field of mvhd / tkhd / mdhd (version 0 or 1)
function setDur(n, dur){ var r = new Uint8Array(n.raw), d = new DataView(r.buffer), v = r[8], at;
  if(n.t === "tkhd") at = v === 1 ? 8+4+8+8+4+4 : 8+4+4+4+4+4; else at = v === 1 ? 8+4+8+8+4 : 8+4+4+4+4;
  if(v === 1){ d.setUint32(at, Math.floor(dur/4294967296)); d.setUint32(at+4, dur % 4294967296); } else d.setUint32(at, Math.min(dur, 4294967295));
  n.raw = r; }
function timescale(n){ var d = new DataView(n.raw.buffer, n.raw.byteOffset), v = n.raw[8]; return u32(d, v === 1 ? 8+4+8+8 : 8+4+4+4); }
function whole(buf){ try{ return rebuild(buf) || buf; }catch(e){ return buf; } }
function rebuild(buf){ var d = new DataView(buf), u8 = new Uint8Array(buf), top = kids(d, 0, buf.byteLength);
  var ftyp = find(top, "ftyp"), moovB = find(top, "moov"); if(!ftyp || !moovB || !find(top, "moof")) return null;   // not fragmented: leave it
  var moov = tree(d, u8, moovB), traks = moov.c.filter(function(k){ return k.t === "trak"; }); if(traks.length !== 1) return null;   // our videos have one track (no sound)
  var trak = traks[0], mdia = find(trak.c, "mdia"), minf = mdia && find(mdia.c, "minf"), stbl = minf && find(minf.c, "stbl"), tkhd = find(trak.c, "tkhd"), mdhd = mdia && find(mdia.c, "mdhd"), mvhd = find(moov.c, "mvhd");
  if(!stbl || !tkhd || !mdhd || !mvhd) return null;
  var mvexB = find(kids(d, moovB.o+moovB.h, moovB.o+moovB.s), "mvex"), ex = mvexB && find(kids(d, mvexB.o+8, mvexB.o+mvexB.s), "trex"), tr = {dur: 0, size: 0, flags: 0};
  if(ex){ tr.dur = u32(d, ex.o+20); tr.size = u32(d, ex.o+24); tr.flags = u32(d, ex.o+28); }
  // every sample: where its bytes are, how long it lasts, whether it is a key frame, its composition offset
  var S = [];
  top.forEach(function(mf){ if(mf.t !== "moof") return; kids(d, mf.o+8, mf.o+mf.s).forEach(function(tf){ if(tf.t !== "traf") return;
    var parts = kids(d, tf.o+8, tf.o+tf.s), th = find(parts, "tfhd"); if(!th) throw new Error("tfhd");
    var fl = u32(d, th.o+8) & 0xffffff, p = th.o+16, base = mf.o, dd = tr.dur, ds = tr.size, df = tr.flags;
    if(fl & 0x1){ base = u32(d, p)*4294967296+u32(d, p+4); p += 8; }
    if(fl & 0x2) p += 4; if(fl & 0x8){ dd = u32(d, p); p += 4; } if(fl & 0x10){ ds = u32(d, p); p += 4; } if(fl & 0x20){ df = u32(d, p); p += 4; }
    parts.forEach(function(ru){ if(ru.t !== "trun") return; var v = d.getUint8(ru.o+8), rf = u32(d, ru.o+8) & 0xffffff, n = u32(d, ru.o+12), q = ru.o+16, off = base, first = null;
      if(rf & 0x1){ off = base+d.getInt32(q); q += 4; } if(rf & 0x4){ first = u32(d, q); q += 4; }
      for(var i = 0; i < n; i++){ var sd = dd, ss = ds, sf = (i === 0 && first !== null) ? first : df, sc = 0;
        if(rf & 0x100){ sd = u32(d, q); q += 4; } if(rf & 0x200){ ss = u32(d, q); q += 4; } if(rf & 0x400){ sf = u32(d, q); q += 4; } if(rf & 0x800){ sc = v ? d.getInt32(q) : u32(d, q); q += 4; }
        if(off+ss > buf.byteLength) throw new Error("range");
        S.push({o: off, s: ss, d: sd, k: !(sf & 0x10000), c: sc}); off += ss; } }); }); });
  if(!S.length) return null;
  var N = S.length, total = 0, dataLen = 0; S.forEach(function(s){ total += s.d; dataLen += s.s; });
  // new sample tables
  var stts = []; S.forEach(function(s){ var l = stts[stts.length-1]; if(l && l[1] === s.d) l[0]++; else stts.push([1, s.d]); });
  var keys = []; S.forEach(function(s, i){ if(s.k) keys.push(i+1); });
  var anyC = S.some(function(s){ return s.c !== 0; }), negC = S.some(function(s){ return s.c < 0; }), ctts = [];
  if(anyC) S.forEach(function(s){ var l = ctts[ctts.length-1]; if(l && l[1] === s.c) l[0]++; else ctts.push([1, s.c]); });
  var keep = stbl.c.filter(function(k){ return k.t === "stsd" || k.t === "sgpd" || k.t === "sbgp"; });
  keep.push(leaf("stts", 8+stts.length*8, function(v, o){ v.setUint32(o+4, stts.length); stts.forEach(function(e, i){ v.setUint32(o+8+i*8, e[0]); v.setUint32(o+12+i*8, e[1]); }); }));
  if(anyC) keep.push(leaf("ctts", 8+ctts.length*8, function(v, o){ v.setUint32(o, negC ? 0x01000000 : 0); v.setUint32(o+4, ctts.length); ctts.forEach(function(e, i){ v.setUint32(o+8+i*8, e[0]); v.setInt32(o+12+i*8, e[1]); }); }));
  if(keys.length < N) keep.push(leaf("stss", 8+keys.length*4, function(v, o){ v.setUint32(o+4, keys.length); keys.forEach(function(k, i){ v.setUint32(o+8+i*4, k); }); }));
  keep.push(leaf("stsc", 8+12, function(v, o){ v.setUint32(o+4, 1); v.setUint32(o+8, 1); v.setUint32(o+12, 1); v.setUint32(o+16, 1); }));   // one sample per chunk
  keep.push(leaf("stsz", 12+N*4, function(v, o){ v.setUint32(o+4, 0); v.setUint32(o+8, N); S.forEach(function(s, i){ v.setUint32(o+12+i*4, s.s); }); }));
  var stco = leaf("stco", 8+N*4, function(v, o){ v.setUint32(o+4, N); }); keep.push(stco); stbl.c = keep;
  // lengths: media timescale for mdhd, movie timescale for mvhd and tkhd; no more mvex (not fragmented now)
  var mts = timescale(mdhd), vts = timescale(mvhd), mvDur = Math.round(total*vts/mts);
  setDur(mdhd, total); setDur(tkhd, mvDur); setDur(mvhd, mvDur);
  moov.c = moov.c.filter(function(k){ return k.t !== "mvex"; });
  trak.c = trak.c.filter(function(k){ return k.t !== "edts"; });   // an old edit list would cut it to the first fragment again
  // write: ftyp, moov, mdat
  var fLen = ftyp.s, mLen = size(moov), big = dataLen+8 > 4294967295; if(big) return null;
  var at = fLen+mLen+8, sv = new DataView(stco.raw.buffer, stco.raw.byteOffset);
  S.forEach(function(s, i){ sv.setUint32(16+i*4, at); at += s.s; });
  var out = new Uint8Array(fLen+mLen+8+dataLen), od = new DataView(out.buffer); out.set(u8.subarray(ftyp.o, ftyp.o+fLen), 0);
  var o = put(moov, out, fLen); od.setUint32(o, dataLen+8); out[o+4] = 109; out[o+5] = 100; out[o+6] = 97; out[o+7] = 116; o += 8;
  S.forEach(function(s){ out.set(u8.subarray(s.o, s.o+s.s), o); o += s.s; });
  return out.buffer; }
// blob → fixed data: URL, for the share code that already sends data: URLs
function dataUrl(blob, mime, cb){ var fr = new FileReader();
  fr.onload = function(){ var b2 = /mp4/.test(mime) ? new Blob([whole(fr.result)], {type: mime}) : blob, f2 = new FileReader(); f2.onload = function(){ cb(f2.result); }; f2.readAsDataURL(b2); };
  fr.onerror = function(){ var f2 = new FileReader(); f2.onload = function(){ cb(f2.result); }; f2.readAsDataURL(blob); };
  fr.readAsArrayBuffer(blob); }
window.Mp4Fix = {whole: whole, dataUrl: dataUrl};
})();
