/* My Ihsan 0.8.85 · Universal Remote: infrared encoders (plan docs/plans/utility-five.md §3).
   Written for this app from the public protocol descriptions (timings and frame layouts); no code copied from other projects.
   Every encoder returns {f: carrier Hz, p: [mark, space, mark, …] in microseconds} for Android's ConsumerIrManager.transmit.
   TV: NEC, Samsung32, Sony SIRC-12, RC5, RC6 (mode 0), Kaseikyo (Panasonic). Aircond (whole state each press, with checksum):
   Coolix (Midea family), Gree, Daikin (280-bit), Panasonic AC, Mitsubishi Electric. IR.TV / IR.AC: brand tables. ES5. */
(function(){ "use strict";
function bitsLsb(out, bytes, mark, one, zero){ bytes.forEach(function(b){ for(var i = 0; i < 8; i++){ out.push(mark, (b >> i) & 1 ? one : zero); } }); }
function bitsMsb(out, v, n, mark, one, zero){ for(var i = n - 1; i >= 0; i--){ out.push(mark, (v >> i) & 1 ? one : zero); } }
/* ---------- TV ---------- */
function nec(addr, cmd){ var p = [9000, 4500], a = addr & 0xFF, ah = addr > 0xFF ? (addr >> 8) & 0xFF : (~addr) & 0xFF; bitsLsb(p, [a, ah, cmd & 0xFF, (~cmd) & 0xFF], 562, 1687, 562); p.push(562, 40000); return {f: 38000, p: p}; }
function samsung(addr, cmd){ var p = [4500, 4500]; bitsLsb(p, [addr & 0xFF, addr & 0xFF, cmd & 0xFF, (~cmd) & 0xFF], 560, 1690, 560); p.push(560, 46000); return {f: 38000, p: p}; }
// Sony 12-bit: 7 command bits then 5 address bits, LSB first; the frame is sent three times, 45 ms apart
function sony(addr, cmd){ var one = [2400, 600], i, f; for(i = 0; i < 7; i++) one.push((cmd >> i) & 1 ? 1200 : 600, 600); for(i = 0; i < 5; i++) one.push((addr >> i) & 1 ? 1200 : 600, 600);
  var len = one.reduce(function(s, x){ return s + x; }, 0); one[one.length - 1] = 600 + Math.max(0, 45000 - len); f = one.concat(one, one); return {f: 40000, p: f}; }
// Manchester helpers: a list of half-bit levels (1 = mark) folded into mark/space durations; the pattern must start with a mark
function fold(levels, unit){ var p = [], cur = levels[0], n = 0; levels.forEach(function(l, i){ if(l === cur) n++; else { p.push(n * unit); cur = l; n = 1; } }); p.push(n * unit); if(levels[0] === 0) p.shift(); if(p.length % 2) p.push(unit * 4); return p; }
var tog = 0;
function rc5(addr, cmd){ tog ^= 1; var bits = [1, cmd > 63 ? 0 : 1, tog], lv = [], i; for(i = 4; i >= 0; i--) bits.push((addr >> i) & 1); for(i = 5; i >= 0; i--) bits.push((cmd >> i) & 1);
  bits.forEach(function(b){ lv.push(b ? 0 : 1, b ? 1 : 0); }); var p = fold(lv, 889); p[p.length - 1] += 90000; return {f: 36000, p: p}; }
function rc6(addr, cmd){ tog ^= 1; var lv = [1, 1, 1, 1, 1, 1, 0, 0], i, bit = function(b, w){ for(var k = 0; k < w; k++) lv.push(b ? 1 : 0); for(k = 0; k < w; k++) lv.push(b ? 0 : 1); };
  bit(1, 1); bit(0, 1); bit(0, 1); bit(0, 1); bit(tog, 2); for(i = 7; i >= 0; i--) bit((addr >> i) & 1, 1); for(i = 7; i >= 0; i--) bit((cmd >> i) & 1, 1);
  var p = fold(lv, 444); p[p.length - 1] += 90000; return {f: 36000, p: p}; }
// Panasonic / Kaseikyo 48-bit: bytes sent LSB first
function kaseikyo(bytes){ var p = [3456, 1728]; bitsLsb(p, bytes, 432, 1296, 432); p.push(432, 74000); return {f: 37000, p: p}; }
function pana(fn){ return kaseikyo([0x02, 0x20, 0x80, 0x00, fn, 0x80 ^ fn]); }   // 0x4004 0100 xx (xx ^ 01), sent byte-wise LSB first
/* TV code tables: key → [protocol, addr, cmd]. Several sets per brand are "Try next" variants. */
var K = ["power", "volup", "voldn", "mute", "chup", "chdn", "input", "up", "down", "left", "right", "ok", "back", "home", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
var TV = {
  samsung: [["samsung", 0x07, {power: 0x02, volup: 0x07, voldn: 0x0B, mute: 0x0F, chup: 0x12, chdn: 0x10, input: 0x01, up: 0x60, down: 0x61, left: 0x65, right: 0x62, ok: 0x68, back: 0x58, home: 0x79, "1": 0x04, "2": 0x05, "3": 0x06, "4": 0x08, "5": 0x09, "6": 0x0A, "7": 0x0C, "8": 0x0D, "9": 0x0E, "0": 0x11}]],
  lg: [["nec", 0x04, {power: 0x08, volup: 0x02, voldn: 0x03, mute: 0x09, chup: 0x00, chdn: 0x01, input: 0x0B, up: 0x40, down: 0x41, left: 0x07, right: 0x06, ok: 0x44, back: 0x28, home: 0x7C, "1": 0x11, "2": 0x12, "3": 0x13, "4": 0x14, "5": 0x15, "6": 0x16, "7": 0x17, "8": 0x18, "9": 0x19, "0": 0x10}]],
  sony: [["sony", 1, {power: 21, volup: 18, voldn: 19, mute: 20, chup: 16, chdn: 17, input: 37, up: 116, down: 117, left: 52, right: 51, ok: 101, home: 96, "1": 0, "2": 1, "3": 2, "4": 3, "5": 4, "6": 5, "7": 6, "8": 7, "9": 8, "0": 9}]],
  panasonic: [["pana", 0, {power: 0x3D, volup: 0x20, voldn: 0x21, mute: 0x32, chup: 0x34, chdn: 0x35, input: 0x05, up: 0x52, down: 0x53, left: 0x51, right: 0x50, ok: 0x49, back: 0x2B, home: 0x4A, "1": 0x10, "2": 0x11, "3": 0x12, "4": 0x13, "5": 0x14, "6": 0x15, "7": 0x16, "8": 0x17, "9": 0x18, "0": 0x19}]],
  philips: [["rc6", 0, {power: 12, volup: 16, voldn: 17, mute: 13, chup: 76, chdn: 77, input: 56, up: 88, down: 89, left: 90, right: 91, ok: 92, back: 10, home: 84, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, "0": 0}],
    ["rc5", 0, {power: 12, volup: 16, voldn: 17, mute: 13, chup: 32, chdn: 33, input: 56, up: 80, down: 81, left: 85, right: 86, ok: 87, back: 10, home: 46, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, "0": 0}]],
  tcl: [["nec", 0x00, {power: 0x08, volup: 0x02, voldn: 0x03, mute: 0x10, chup: 0x00, chdn: 0x01, input: 0x0B, up: 0x40, down: 0x41, left: 0x07, right: 0x06, ok: 0x44, back: 0x28, home: 0x43}]]
};
var TVB = [["samsung", "Samsung"], ["lg", "LG"], ["sony", "Sony"], ["panasonic", "Panasonic"], ["philips", "Philips"], ["tcl", "TCL / lain-lain (NEC)"]];
function tvSend(brand, v, key){ var set = (TV[brand] || [])[v || 0]; if(!set) return null; var c = set[2][key]; if(c == null) return null;
  switch(set[0]){ case "nec": return nec(set[1], c); case "samsung": return samsung(set[1], c); case "sony": return sony(set[1], c); case "rc5": return rc5(set[1], c); case "rc6": return rc6(set[1], c);
    case "pana": return pana(c); }
  return null; }

/* ---------- Aircond ---------- */
// st = {on, mode: "cool"|"dry"|"fan"|"auto"|"heat", temp 16–30, fan: "auto"|1|2|3, swing: bool, turbo: bool}
// Coolix (Midea and many others): 3 bytes, each followed by its inverse, MSB first; the whole frame twice
var CX_T = {17: 0, 18: 1, 19: 3, 20: 2, 21: 6, 22: 7, 23: 5, 24: 4, 25: 12, 26: 13, 27: 9, 28: 8, 29: 10, 30: 11};
function coolixBytes(st){ if(!st.on) return [0xB2, 0x7B, 0xE0]; if(st.swingPress) return [0xB2, 0x6B, 0xE0];
  var t = Math.max(17, Math.min(30, st.temp | 0)), m = {cool: 0, dry: 1, auto: 2, heat: 3, fan: 1}[st.mode] || 0, f = st.mode === "auto" || st.mode === "dry" ? 0 : {auto: 5, 1: 4, 2: 2, 3: 1}[st.fan] || 5, tc = st.mode === "fan" ? 14 : CX_T[t];
  return [0xB2, (f << 5) | 0x1F, (tc << 4) | (m << 2)]; }
function coolix(st){ var b = coolixBytes(st), p = [], frame = function(){ p.push(4420, 4420); b.forEach(function(x){ bitsMsb(p, x, 8, 552, 1657, 552); bitsMsb(p, (~x) & 0xFF, 8, 552, 1657, 552); }); p.push(552, 5220); };
  frame(); frame(); p[p.length - 1] = 30000; return {f: 38000, p: p}; }
// Gree (YAA/YAC): 8 bytes LSB first; after byte 3 a 3-bit 010 block and a 20 ms gap
function greeBytes(st){ var m = {auto: 0, cool: 1, dry: 2, fan: 3, heat: 4}[st.mode] || 1, f = {auto: 0, 1: 1, 2: 2, 3: 3}[st.fan] || 0, b = [0, 0, 0x20, 0x50, 0, 0x20, 0, 0];
  b[0] = m | (st.on ? 0x08 : 0) | (f << 4) | (st.swing ? 0x40 : 0); b[1] = (Math.max(16, Math.min(30, st.temp | 0)) - 16) & 0x0F; if(st.turbo) b[2] |= 0x10; b[4] = st.swing ? 0x01 : 0x00;
  var ck = ((b[0] & 0x0F) + (b[1] & 0x0F) + (b[2] & 0x0F) + (b[3] & 0x0F) + ((b[4] & 0xF0) >> 4) + ((b[5] & 0xF0) >> 4) + ((b[6] & 0xF0) >> 4) + 0x0A) & 0x0F; b[7] = (b[7] & 0x0F) | (ck << 4); return b; }
function gree(st){ var b = greeBytes(st), p = [9000, 4500]; bitsLsb(p, b.slice(0, 4), 620, 1600, 540); p.push(620, 540, 620, 1600, 620, 540, 620, 19980); bitsLsb(p, b.slice(4), 620, 1600, 540); p.push(620, 30000); return {f: 38000, p: p}; }
// Daikin 280-bit: a 5-bit lead-in, then frames of 8, 8 and 19 bytes, each ending in a byte-sum checksum
function sum(b, n){ var s = 0; for(var i = 0; i < n; i++) s += b[i]; return s & 0xFF; }
function daikinBytes(st){ var m = {auto: 0, dry: 2, cool: 3, heat: 4, fan: 6}[st.mode], f = {auto: 0xA, 1: 3, 2: 5, 3: 7}[st.fan] || 0xA, t = st.mode === "fan" ? 25 : st.mode === "dry" ? 0x60 / 2 : Math.max(10, Math.min(32, st.temp | 0));
  var a = [0x11, 0xDA, 0x27, 0x00, 0xC5, 0x00, 0x00, 0], b = [0x11, 0xDA, 0x27, 0x00, 0x42, 0x00, 0x00, 0], c = [0x11, 0xDA, 0x27, 0x00, 0x00, 0, 0, 0x00, 0, 0x00, 0x00, 0x06, 0x60, 0x00, 0x00, 0xC0, 0x00, 0x00, 0];
  c[5] = (m << 4) | 0x08 | (st.on ? 1 : 0); c[6] = t * 2; c[8] = (f << 4) | (st.swing ? 0x0F : 0); c[13] = st.turbo ? 0x01 : 0x00;
  a[7] = sum(a, 7); b[7] = sum(b, 7); c[18] = sum(c, 18); return [a, b, c]; }
function daikin(st){ var fr = daikinBytes(st), p = [], H = function(){ p.push(3440, 1720); };
  for(var i = 0; i < 5; i++) p.push(430, 430); p[p.length - 1] = 25000;
  fr.forEach(function(x, k){ H(); bitsLsb(p, x, 430, 1300, 430); p.push(430, k < 2 ? 35000 : 30000); }); return {f: 38000, p: p}; }
// Panasonic AC: frame 1 (8 bytes, fixed) and frame 2 (19 bytes, sum checksum), 37 kHz
function panaAcBytes(st, v){ var m = {auto: 0, dry: 2, cool: 3, heat: 4, fan: 6}[st.mode], f = {auto: 0xA, 1: 3, 2: 5, 3: 7}[st.fan] || 0xA;
  var a = [0x02, 0x20, 0xE0, 0x04, 0x00, 0x00, 0x00, 0x06], b = [0x02, 0x20, 0xE0, 0x04, 0x00, 0, 0, 0x80, 0, 0x0D, 0x00, 0x0E, 0xE0, 0x00, 0x00, 0x89, 0x00, 0x00, 0];
  b[5] = (m << 4) | (v ? 0x08 : 0) | (st.on ? 1 : 0); b[6] = Math.max(16, Math.min(30, st.mode === "fan" ? 27 : st.temp | 0)) * 2; b[8] = (f << 4) | (st.swing ? 0x0F : 0x01); b[13] = st.turbo ? 0x01 : 0; b[18] = sum(b, 18); return [a, b]; }
function panaAc(st, v){ var fr = panaAcBytes(st, v), p = []; fr.forEach(function(x, k){ p.push(3456, 1728); bitsLsb(p, x, 432, 1296, 432); p.push(432, k ? 30000 : 10000); }); return {f: 37000, p: p}; }
// Mitsubishi Electric: 18 bytes, sent twice
function mitsuBytes(st){ var b = [0x23, 0xCB, 0x26, 0x01, 0x00, st.on ? 0x20 : 0x00, {heat: 0x08, dry: 0x10, cool: 0x18, auto: 0x20, fan: 0x18}[st.mode] || 0x18, (Math.max(16, Math.min(31, st.temp | 0)) - 16) & 0x0F,
    {cool: 0x36, dry: 0x32}[st.mode] || 0x30, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var f = st.fan === "auto" || !st.fan ? 0x80 : (+st.fan + (st.fan == 3 ? 1 : 0)); b[9] = f | (st.swing ? 0x78 : 0x40); b[17] = sum(b, 17); return b; }
function mitsu(st){ var b = mitsuBytes(st), p = []; for(var r = 0; r < 2; r++){ p.push(3400, 1750); bitsLsb(p, b, 450, 1300, 420); p.push(440, r ? 30000 : 17100); } return {f: 38000, p: p}; }
var AC = {coolix: coolix, gree: gree, daikin: daikin, pana: function(st){ return panaAc(st, 0); }, pana8: function(st){ return panaAc(st, 1); }, mitsu: mitsu};
var ACNAME = {coolix: "Coolix", gree: "Gree", daikin: "Daikin", pana: "Panasonic", pana8: "Panasonic (B)", mitsu: "Mitsubishi"};
// brands sold in Malaysia → encoders to try, in order ("Next" on the setup screen moves along this list, then every other one)
var ACB = [["daikin", "Daikin", ["daikin", "coolix"]], ["acson", "Acson", ["daikin", "coolix", "gree"]], ["york", "York", ["coolix", "gree"]], ["panasonic", "Panasonic", ["pana", "pana8"]],
  ["midea", "Midea", ["coolix"]], ["gree", "Gree", ["gree"]], ["hisense", "Hisense", ["coolix", "gree"]], ["mitsubishi", "Mitsubishi Electric", ["mitsu"]], ["toshiba", "Toshiba", ["coolix"]],
  ["carrier", "Carrier", ["coolix", "gree"]], ["sharp", "Sharp", ["gree", "coolix"]], ["samsung", "Samsung", ["coolix", "gree"]], ["lg", "LG", ["coolix", "gree"]], ["haier", "Haier", ["coolix", "gree"]], ["other", "Lain-lain / Other", []]];
function acTries(brand){ var b = ACB.filter(function(x){ return x[0] === brand; })[0], l = b ? b[2].slice() : []; Object.keys(AC).forEach(function(k){ if(l.indexOf(k) < 0) l.push(k); }); return l; }
function acSend(proto, st){ var f = AC[proto]; return f ? f(st) : null; }
window.IR = {nec: nec, samsung: samsung, sony: sony, rc5: rc5, rc6: rc6, kaseikyo: kaseikyo, tvSend: tvSend, TV: TV, TVB: TVB, KEYS: K, AC: AC, ACNAME: ACNAME, ACB: ACB, acTries: acTries, acSend: acSend,
  bytes: {coolix: coolixBytes, gree: greeBytes, daikin: daikinBytes, pana: panaAcBytes, mitsu: mitsuBytes}};
})();
