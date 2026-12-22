/* My Ihsan 0.8.25 (owner): one 3D "learning path" world used by the chess course (theme "desert": low-poly dunes, oasis, fortress,
   canyon, seaside, souk and citadel) and the Arabic lessons (theme "palace": Persian/Arabian halls with glossy zellige tiles,
   arcades, carved wood, candles and chandeliers). The path starts at the bottom of the screen and climbs; drag or scroll to travel.
   Nodes are real HTML buttons laid over the 3D scene (projected every frame), so they stay tappable and readable. Without WebGL the
   same buttons sit on a painted background. three.js r159 = hajj/three.min.js (loaded on demand).
   0.9.31: theme "rainforest" (Rimba Iqra): jungle, river, candy land, toy land, waterfall and rainbow.
   PathWorld.mount(el, {theme, nodes:[{ic, label, st:"done"|"cur"|"open"|"ahead", sec, stars}], secs:[{t, sub, ic}], onTap(i), at})
   → {destroy(), go(i), pos()}. ES5. */
window.PathWorld = (function(){
"use strict";
var D = 7, AMP = 3.1, GAP = 6;
function rnd(seed){ var s = seed % 2147483647; if(s <= 0) s += 2147483646; return function(){ s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }
function layout(nodes){ var z = 0, out = [], last = null; nodes.forEach(function(n, i){ if(i){ z -= D; if(n.sec !== last) z -= GAP; } last = n.sec; out.push({x: AMP * Math.sin(i * 0.85), z: z}); }); return out; }
function pathX(P, z){ if(!P.length) return 0; if(z >= P[0].z) return P[0].x; for(var i = 1; i < P.length; i++){ if(z >= P[i].z){ var a = P[i - 1], b = P[i], t = (z - a.z) / (b.z - a.z); t = t * t * (3 - 2 * t); return a.x + (b.x - a.x) * t; } } return P[P.length - 1].x; }
function noise(x, z){ return Math.sin(x * 0.21 + z * 0.07) * 1.1 + Math.sin(x * 0.53 - z * 0.19) * 0.55 + Math.sin(x * 0.11 + z * 0.31) * 0.8 + Math.sin(x * 1.3 + z * 0.9) * 0.12; }
var DESERT = ["dunes", "oasis", "fortress", "canyon", "seaside", "souk", "citadel"];
var TILES = [["#1f4e8c", "#f4efe2", "#d9a441", "#0f2f5c"], ["#16775a", "#f6ecd2", "#c9962e", "#0c4434"], ["#1c8c94", "#fbf3df", "#b5473a", "#0e555b"], ["#9b2335", "#f7e7c4", "#d4a437", "#5e1220"], ["#3b3f8f", "#e9f0f2", "#2aa198", "#1f2257"], ["#a8661c", "#fbefd6", "#24676d", "#5c3409"], ["#6b2d7a", "#f6e9f2", "#d9a441", "#3a1544"]];

// ---------- canvas textures ----------
function tileTex(T, c){ var cv = document.createElement("canvas"); cv.width = cv.height = 256; var g = cv.getContext("2d"), P = TILES[c % TILES.length];
  g.fillStyle = P[1]; g.fillRect(0, 0, 256, 256);
  var star = function(cx, cy, r, col, rot){ g.beginPath(); for(var k = 0; k < 16; k++){ var a = rot + k * Math.PI / 8, rr = k % 2 ? r * 0.62 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = "#fff"; g.stroke(); };
  [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]].forEach(function(p){ star(p[0], p[1], 74, P[0], Math.PI / 8); star(p[0], p[1], 30, P[2], 0); });
  [[128, 0], [0, 128], [256, 128], [128, 256]].forEach(function(p){ g.save(); g.translate(p[0], p[1]); g.rotate(Math.PI / 4); g.fillStyle = P[3]; g.fillRect(-20, -20, 40, 40); g.strokeStyle = "#fff"; g.lineWidth = 3; g.strokeRect(-20, -20, 40, 40); g.restore(); });
  var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }
function woodTex(T){ var cv = document.createElement("canvas"); cv.width = 128; cv.height = 256; var g = cv.getContext("2d"); g.fillStyle = "#6b3f1d"; g.fillRect(0, 0, 128, 256);
  for(var i = 0; i < 70; i++){ g.strokeStyle = "rgba(" + (40 + i % 3 * 20) + "," + (20 + i % 5 * 6) + ",8," + (0.25 + (i % 4) * 0.08) + ")"; g.lineWidth = 1 + i % 3; g.beginPath(); var x = (i * 37) % 128; g.moveTo(x, 0); g.bezierCurveTo(x + 8, 80, x - 8, 170, x + 4, 256); g.stroke(); }
  g.strokeStyle = "rgba(255,200,120,.25)"; g.lineWidth = 3; for(var y = 0; y < 256; y += 64){ g.strokeRect(8, y + 8, 112, 48); }
  var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
function rugTex(T){ var cv = document.createElement("canvas"); cv.width = 64; cv.height = 256; var g = cv.getContext("2d"); g.fillStyle = "#8e1b22"; g.fillRect(0, 0, 64, 256); g.fillStyle = "#d9a441"; g.fillRect(0, 0, 6, 256); g.fillRect(58, 0, 6, 256);
  g.fillStyle = "#1b2a5c"; g.fillRect(9, 0, 4, 256); g.fillRect(51, 0, 4, 256);
  for(var y = 16; y < 256; y += 48){ g.save(); g.translate(32, y + 8); g.rotate(Math.PI / 4); g.fillStyle = "#e8c36a"; g.fillRect(-11, -11, 22, 22); g.fillStyle = "#1b2a5c"; g.fillRect(-6, -6, 12, 12); g.restore(); }
  var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
function latticeTex(T){ var cv = document.createElement("canvas"); cv.width = cv.height = 128; var g = cv.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#fff";
  for(var y = 0; y < 128; y += 16) for(var x = 0; x < 128; x += 16){ g.beginPath(); g.arc(x + 8, y + 8, 5.5, 0, 7); g.fill(); }
  var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }

// ---------- builders ----------
function M(T, col, o){ o = o || {}; var p = {color: col, flatShading: o.flat !== false}; if(o.em) p.emissive = o.em; if(o.emi != null) p.emissiveIntensity = o.emi; if(o.map) p.map = o.map; if(o.shine){ p.shininess = o.shine; p.specular = o.spec || 0x999999; return new T.MeshPhongMaterial(p); } return new T.MeshLambertMaterial(p); }
function add(g, mesh, x, y, z, ry){ mesh.position.set(x, y, z); if(ry) mesh.rotation.y = ry; g.add(mesh); return mesh; }
function palm(T, g, x, z, s, R){ var trunk = M(T, 0x8a5a2b), leaf = M(T, 0x3f8f3a); s = s || 1; var h = 0;
  for(var k = 0; k < 5; k++){ var seg = new T.Mesh(new T.CylinderGeometry(0.16 * s, 0.22 * s, 0.8 * s, 6), trunk); add(g, seg, x + k * 0.07 * s, h + 0.4 * s, z); seg.rotation.z = -0.06; h += 0.78 * s; }
  for(var j = 0; j < 7; j++){ var lf = new T.Mesh(new T.ConeGeometry(0.28 * s, 2.2 * s, 4), leaf), a = j / 7 * Math.PI * 2 + R() * 0.3; add(g, lf, x + 0.35 * s + Math.cos(a) * 0.9 * s, h - 0.1 * s, z + Math.sin(a) * 0.9 * s); lf.rotation.set(Math.sin(a) * 1.7, 0, -Math.cos(a) * 1.7); } }
function rock(T, g, x, z, s, col){ var r = new T.Mesh(new T.DodecahedronGeometry(s, 0), M(T, col || 0xb5764a)); add(g, r, x, s * 0.4, z); r.rotation.set(x * 0.3, z * 0.7, 0.2); r.scale.y = 0.7; return r; }
function tower(T, g, x, z, h, col){ var w = M(T, col || 0xd8b07a), d = M(T, 0xa8784a); add(g, new T.Mesh(new T.CylinderGeometry(1.1, 1.3, h, 8), w), x, h / 2, z);
  for(var k = 0; k < 8; k++){ var a = k / 8 * Math.PI * 2; add(g, new T.Mesh(new T.BoxGeometry(0.42, 0.5, 0.42), w), x + Math.cos(a) * 1.05, h + 0.25, z + Math.sin(a) * 1.05); }
  add(g, new T.Mesh(new T.BoxGeometry(0.4, 0.7, 0.1), d), x, h * 0.6, z + 1.25); }
function wall(T, g, x1, z1, x2, z2, h){ var w = M(T, 0xd2a46e), len = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
  var m = add(g, new T.Mesh(new T.BoxGeometry(0.9, h, len), w), mx, h / 2, mz, a);
  for(var t = 0.5; t < len; t += 1.1){ add(g, new T.Mesh(new T.BoxGeometry(0.95, 0.45, 0.5), w), x1 + (x2 - x1) * t / len, h + 0.22, z1 + (z2 - z1) * t / len, a); } return m; }
function dome(T, g, x, y, z, r, col){ add(g, new T.Mesh(new T.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(T, col || 0xf1e3c6)), x, y, z); add(g, new T.Mesh(new T.ConeGeometry(0.12, 0.9, 6), M(T, 0xd9a441)), x, y + r + 0.35, z); }
function house(T, g, x, z, w, d, h, col){ add(g, new T.Mesh(new T.BoxGeometry(w, h, d), M(T, col)), x, h / 2, z); add(g, new T.Mesh(new T.BoxGeometry(w + 0.2, 0.18, d + 0.2), M(T, 0xc69c6d)), x, h + 0.09, z);
  add(g, new T.Mesh(new T.BoxGeometry(0.5, 0.9, 0.05), M(T, 0x5a3a22)), x, 0.45, z + d / 2 + 0.03); }
function camel(T, g, x, z, ry){ var c = M(T, 0xc08a4b), grp = new T.Group(); add(grp, new T.Mesh(new T.BoxGeometry(1.6, 0.6, 0.6), c), 0, 1.3, 0); add(grp, new T.Mesh(new T.SphereGeometry(0.38, 6, 4), c), 0, 1.7, 0);
  add(grp, new T.Mesh(new T.BoxGeometry(0.22, 0.9, 0.22), c), 0.95, 1.8, 0).rotation.z = -0.5; add(grp, new T.Mesh(new T.BoxGeometry(0.5, 0.24, 0.24), c), 1.3, 2.2, 0);
  [[-0.6, -0.2], [-0.6, 0.2], [0.6, -0.2], [0.6, 0.2]].forEach(function(p){ add(grp, new T.Mesh(new T.BoxGeometry(0.14, 1.0, 0.14), c), p[0], 0.5, p[1]); });
  add(grp, new T.Mesh(new T.BoxGeometry(0.7, 0.2, 0.7), M(T, 0x9b2335)), 0, 1.68, 0); grp.position.set(x, 0, z); grp.rotation.y = ry || 0; g.add(grp); }
function dhow(T, g, x, z){ var grp = new T.Group(), hull = new T.Mesh(new T.CylinderGeometry(0.6, 0.25, 4, 6, 1, false, 0, Math.PI), M(T, 0x7a4a23)); hull.rotation.set(0, 0, Math.PI / 2); hull.rotation.x = Math.PI / 2; grp.add(hull);
  add(grp, new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 3.4, 5), M(T, 0x5a3a22)), 0, 1.6, 0); var sail = new T.Mesh(new T.ConeGeometry(1.2, 2.8, 3), M(T, 0xf4ead2)); add(grp, sail, 0.5, 1.9, 0); sail.scale.z = 0.08; sail.rotation.y = Math.PI / 2;
  grp.position.set(x, 0.25, z); g.add(grp); return grp; }
function lighthouse(T, g, x, z){ add(g, new T.Mesh(new T.CylinderGeometry(0.6, 0.95, 6, 8), M(T, 0xf2ead7)), x, 3, z); add(g, new T.Mesh(new T.CylinderGeometry(0.98, 0.98, 0.6, 8), M(T, 0xb5473a)), x, 2, z);
  add(g, new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.7, 8), M(T, 0xffe9a3, {em: 0xffc04a, emi: 0.9})), x, 6.35, z); add(g, new T.Mesh(new T.ConeGeometry(0.7, 0.8, 8), M(T, 0xb5473a)), x, 7.1, z); }
function pointArch(T, w, h, depth){ var s = new T.Shape(), r = w / 2; s.moveTo(-r - 0.6, 0); s.lineTo(-r - 0.6, h + r + 0.8); s.lineTo(r + 0.6, h + r + 0.8); s.lineTo(r + 0.6, 0); s.lineTo(r, 0); s.lineTo(r, h);
  s.quadraticCurveTo(r, h + r * 0.9, 0, h + r * 1.25); s.quadraticCurveTo(-r, h + r * 0.9, -r, h); s.lineTo(-r, 0); s.lineTo(-r - 0.6, 0);
  return new T.ExtrudeGeometry(s, {depth: depth, bevelEnabled: false}); }
function chandelier(T, g, x, z, flames){ var gold = M(T, 0xd9a441, {shine: 90, spec: 0xffe2a0}), y = 9.2;
  add(g, new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 8, 4), gold), x, y + 4, z);
  add(g, new T.Mesh(new T.SphereGeometry(0.55, 10, 8), gold), x, y, z); add(g, new T.Mesh(new T.TorusGeometry(1.5, 0.07, 6, 18), gold), x, y - 0.35, z).rotation.x = Math.PI / 2;
  add(g, new T.Mesh(new T.TorusGeometry(0.95, 0.06, 6, 14), gold), x, y + 0.45, z).rotation.x = Math.PI / 2;
  for(var k = 0; k < 10; k++){ var a = k / 10 * Math.PI * 2, cx = x + Math.cos(a) * 1.5, cz = z + Math.sin(a) * 1.5; add(g, new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.35, 5), M(T, 0xfff4dc)), cx, y - 0.15, cz);
    flames.push(add(g, new T.Mesh(new T.ConeGeometry(0.07, 0.22, 5), M(T, 0xffcf6b, {em: 0xffa030, emi: 1.4})), cx, y + 0.12, cz)); } }
function candle(T, g, x, z, flames){ var gold = M(T, 0xc99a3c, {shine: 70}); add(g, new T.Mesh(new T.CylinderGeometry(0.12, 0.35, 1.8, 8), gold), x, 0.9, z); add(g, new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.55, 8), M(T, 0xfff4dc)), x, 2.05, z);
  flames.push(add(g, new T.Mesh(new T.ConeGeometry(0.1, 0.32, 6), M(T, 0xffd27a, {em: 0xffa030, emi: 1.5})), x, 2.5, z)); }
function lantern(T, g, x, y, z, flames){ var br = M(T, 0xb07a2a, {shine: 80}); add(g, new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 4, 4), br), x, y + 2.3, z);
  add(g, new T.Mesh(new T.CylinderGeometry(0.35, 0.25, 0.7, 6, 1, true), M(T, 0xffcf7a, {em: 0xff9a30, emi: 0.9})), x, y, z); add(g, new T.Mesh(new T.ConeGeometry(0.4, 0.4, 6), br), x, y + 0.55, z); flames.push({scale: {y: 1}, position: {y: 0}}); }

// ---------- 0.9.31 rainforest: green jungle floor, a river, and one little land per section ----------
var CANDY = [0xff5c8a, 0xffb703, 0x3ec1d3, 0x8ac926, 0xa06cd5, 0xff8a3d];
function jtree(T, g, x, z, s, R){ var tr = M(T, 0x8a5a2b), h = (3 + R() * 2.2) * s; add(g, new T.Mesh(new T.CylinderGeometry(0.22 * s, 0.4 * s, h, 6), tr), x, h / 2, z);
  for(var k = 0; k < 4; k++){ var b = new T.Mesh(new T.IcosahedronGeometry((1.1 + R() * 0.7) * s, 0), M(T, [0x2f8f3f, 0x3fa34a, 0x58b84f, 0x278046][k])); add(g, b, x + (R() - 0.5) * 1.8 * s, h + (R() - 0.2) * 1.1 * s, z + (R() - 0.5) * 1.8 * s); b.scale.y = 0.72; }
  if(R() < 0.5) add(g, new T.Mesh(new T.TorusGeometry(0.8 * s, 0.05, 5, 12, Math.PI), M(T, 0x4d9b45)), x + s, h * 0.82, z).rotation.z = Math.PI; }
function fern(T, g, x, z, s, R){ for(var k = 0; k < 6; k++){ var a = k / 6 * 6.28 + R(), l = add(g, new T.Mesh(new T.ConeGeometry(0.16 * s, 1.3 * s, 4), M(T, k % 2 ? 0x46a84c : 0x6cc45a)), x + Math.cos(a) * 0.42 * s, 0.42 * s, z + Math.sin(a) * 0.42 * s); l.rotation.set(Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95); } }
function mushroom(T, g, x, z, s, col){ add(g, new T.Mesh(new T.CylinderGeometry(0.16 * s, 0.24 * s, 0.7 * s, 8), M(T, 0xfff4e0)), x, 0.35 * s, z); add(g, new T.Mesh(new T.SphereGeometry(0.55 * s, 12, 6, 0, 6.29, 0, 1.6), M(T, col)), x, 0.66 * s, z); }
function lolly(T, g, x, z, h, col){ add(g, new T.Mesh(new T.CylinderGeometry(0.09, 0.09, h, 6), M(T, 0xffffff)), x, h / 2, z); var d = add(g, new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.3, 22), M(T, col, {shine: 80, flat: false})), x, h + 0.7, z); d.rotation.x = Math.PI / 2; add(g, new T.Mesh(new T.TorusGeometry(0.55, 0.1, 6, 22), M(T, 0xffffff)), x, h + 0.7, z + 0.14); }
function cane(T, g, x, z){ for(var k = 0; k < 7; k++) add(g, new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.36, 8), M(T, k % 2 ? 0xffffff : 0xe0353f)), x, 0.18 + k * 0.36, z); var c = add(g, new T.Mesh(new T.TorusGeometry(0.42, 0.17, 8, 12, Math.PI), M(T, 0xe0353f)), x + 0.42, 2.5, z); return c; }
function block(T, g, x, y, z, s, col, ry){ add(g, new T.Mesh(new T.BoxGeometry(s, s, s), M(T, col)), x, y + s / 2, z, ry); add(g, new T.Mesh(new T.BoxGeometry(s * 0.62, s * 0.62, s * 1.04), M(T, 0xfff8e6)), x, y + s / 2, z, ry); }
function balloon(T, g, x, z, col, anim, k){ var b = new T.Group(), e = new T.Mesh(new T.SphereGeometry(0.62, 12, 9), M(T, col, {shine: 100, flat: false})); e.scale.y = 1.2; b.add(e); add(b, new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 2.2, 3), M(T, 0xffffff)), 0, -1.7, 0); b.position.set(x, 4, z); g.add(b); anim.boats.push({fn: function(t){ b.position.y = 4 + Math.sin(t * 0.9 + k) * 0.5; b.rotation.z = Math.sin(t + k) * 0.08; }}); }
function parrot(T, g, x, y, z, col, anim, k){ var b = new T.Group(); add(b, new T.Mesh(new T.SphereGeometry(0.34, 8, 6), M(T, col)), 0, 0, 0).scale.z = 1.4; add(b, new T.Mesh(new T.SphereGeometry(0.24, 8, 6), M(T, col)), 0, 0.3, 0.38); add(b, new T.Mesh(new T.ConeGeometry(0.1, 0.24, 5), M(T, 0xffb703)), 0, 0.28, 0.66).rotation.x = Math.PI / 2; add(b, new T.Mesh(new T.BoxGeometry(0.2, 0.07, 0.8), M(T, 0x2b6fd6)), 0, -0.05, -0.7);
  var w = [-1, 1].map(function(s){ var q = new T.Group(); add(q, new T.Mesh(new T.BoxGeometry(0.85, 0.05, 0.42), M(T, 0x2fa84f)), s * 0.45, 0, 0); q.position.x = s * 0.2; b.add(q); return q; }); g.add(b); anim.boats.push({fn: function(t){ var a = t * 0.45 + k * 2; b.position.set(x + Math.cos(a) * 5, y + Math.sin(t * 1.3 + k) * 0.6, z + Math.sin(a) * 4); b.rotation.y = -a; w[0].rotation.z = Math.sin(t * 9) * 0.6; w[1].rotation.z = -Math.sin(t * 9) * 0.6; }}); }
function train(T, g, x, z, anim, k){ var tr = new T.Group(); [0xe5383b, 0xffb703, 0x26a0c4, 0x5aa52f].forEach(function(c, i){ var w = new T.Group(); add(w, new T.Mesh(new T.BoxGeometry(1.2, 0.8, 0.9), M(T, c)), 0, 0.75, 0); [[-0.4, 0.45], [0.4, 0.45], [-0.4, -0.45], [0.4, -0.45]].forEach(function(p){ add(w, new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.12, 10), M(T, 0x3a3150)), p[0], 0.25, p[1]).rotation.x = Math.PI / 2; });
    if(!i){ add(w, new T.Mesh(new T.CylinderGeometry(0.16, 0.24, 0.6, 8), M(T, 0x3a3150)), 0.35, 1.4, 0); add(w, new T.Mesh(new T.BoxGeometry(0.5, 0.6, 0.8), M(T, 0xfff4e0)), -0.3, 1.4, 0); } w.userData = i; tr.add(w); }); g.add(tr); add(g, new T.Mesh(new T.TorusGeometry(3.2, 0.09, 4, 36), M(T, 0x8a6239)), x, 0.1, z).rotation.x = Math.PI / 2;
  anim.boats.push({fn: function(t){ tr.children.forEach(function(w){ var a = -(t * 0.35 + k) + w.userData * 0.44; w.position.set(x + Math.cos(a) * 3.2, 0, z + Math.sin(a) * 3.2); w.rotation.y = -a + Math.PI / 2; }); }}); }
function rainforest(T, g, P, secRange, zA, zB, anim, R){ var W = 90, Lz = zA - zB, geo = new T.PlaneGeometry(W, Lz, 46, Math.max(20, Math.round(Lz / 2.4))); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, (zA + zB) / 2); var pos = geo.attributes.position, cols = [], riv = function(z){ return pathX(P, z) - 9.5 + Math.sin(z * 0.12) * 1.6; };
  for(var v = 0; v < pos.count; v++){ var x = pos.getX(v), z = pos.getZ(v), dx = Math.abs(x - pathX(P, z)), dr = Math.abs(x - riv(z)), h = (noise(x, z) + 1.6) * 0.8 * Math.min(1, Math.max(0, (dx - 3) / 6)); if(dx > 15) h += (dx - 15) * 0.4; if(dr < 3.2) h = -1.1 + dr * 0.24; pos.setY(v, h); var sh = R() * 0.06; cols.push(0.40 + sh, 0.74 + sh, 0.34 + sh * 0.5); }
  geo.setAttribute("color", new T.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals(); g.add(new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors: true, flatShading: true})));
  var wat = new T.Mesh(new T.PlaneGeometry(26, Lz), new T.MeshPhongMaterial({color: 0x36b9d6, shininess: 120, specular: 0xffffff, transparent: true, opacity: 0.88})); wat.rotation.x = -Math.PI / 2; add(g, wat, -9.5, -0.45, (zA + zB) / 2); anim.water2 = wat;
  for(z = 6; z > zB + 34; z -= 1.3){ x = pathX(P, z); add(g, new T.Mesh(new T.CylinderGeometry(0.78, 0.82, 0.16, 8), M(T, CANDY[Math.abs(Math.round(z / 1.3)) % 6])), x, 0.08, z); }
  secRange.forEach(function(s, si){ var len = s.a - s.b, at = function(off, sp){ var z = s.a - R() * len, sd = R() < 0.32 ? -1 : 1, o = off + R() * (sp || 9); if(sd < 0) o += 9.5; return {x: pathX(P, z) + sd * o, z: z}; }, mid = (s.a + s.b) / 2, k, p, kind = si % 6;
    for(k = 0; k < 13; k++){ p = at(6.5); jtree(T, g, p.x, p.z, 0.8 + R() * 0.5, R); } for(k = 0; k < 4; k++){ p = at(4.2); palm(T, g, p.x, p.z, 0.9, R); } for(k = 0; k < 12; k++){ p = at(2.8, 6); fern(T, g, p.x, p.z, 0.8 + R() * 0.6, R); }
    for(k = 0; k < 5; k++){ p = at(2.7, 4); mushroom(T, g, p.x, p.z, 0.8 + R() * 0.7, CANDY[k]); } parrot(T, g, pathX(P, mid) + 1, 5.4, mid - 4, [0xe5383b, 0x2a9d4a, 0xffb703, 0x26a0c4][si % 4], anim, si);
    if(kind !== 3) for(k = 0; k < 4; k++){ p = at(3, 3); lolly(T, g, p.x, p.z, 1.6 + R(), CANDY[(k + si) % 6]); }
    if(kind === 1 || kind === 3){ train(T, g, pathX(P, mid) + 7.4, mid, anim, si); for(k = 0; k < 7; k++){ p = at(3.2, 3); block(T, g, p.x, 0, p.z, 0.9, CANDY[k % 6], R() * 3); if(k % 2) block(T, g, p.x, 0.9, p.z, 0.7, CANDY[(k + 2) % 6], R() * 3); } for(k = 0; k < 4; k++) balloon(T, g, pathX(P, mid) + (k % 2 ? 4.5 : -4) + R(), mid - k * 4 + 6, CANDY[k], anim, k); }
    if(kind === 2 || kind === 5) for(k = 0; k < 7; k++){ p = at(2.9, 3); cane(T, g, p.x, p.z); var gd = add(g, new T.Mesh(new T.SphereGeometry(0.6, 12, 6, 0, 6.29, 0, 1.6), M(T, CANDY[k % 6], {shine: 100, flat: false})), p.x + 1.4, 0, p.z + 1); gd.scale.y = 1.3; }
    if(kind === 4 || kind === 0){ var wx = pathX(P, mid) + 14, cl = add(g, new T.Mesh(new T.BoxGeometry(6, 8, 5), M(T, 0x7a8a6a)), wx, 4, mid); add(g, new T.Mesh(new T.BoxGeometry(2.4, 8.2, 0.3), M(T, 0xbdefff, {shine: 100})), wx - 1, 4, mid + 2.6); add(g, new T.Mesh(new T.CylinderGeometry(3, 3, 0.2, 18), M(T, 0x36b9d6, {shine: 100})), wx - 1, 0.5, mid + 4.4); }
    if(kind === 5 || kind === 2){ var cx = pathX(P, s.b), cz = s.b - 5; [0xe5383b, 0xff8a3d, 0xffd23f, 0x5fbf4a, 0x2f9fe0, 0x8a5cd6].forEach(function(c, i){ add(g, new T.Mesh(new T.TorusGeometry(9 - i * 0.55, 0.28, 6, 36, Math.PI), M(T, c)), cx, 0, cz); }); } }); }

// ---------- the scene ----------
function build(T, theme, P, nodes, secs, R){ var g = new T.Group(), anim = {flames: [], water: null, boats: [], peds: []}, zMin = P.length ? P[P.length - 1].z : 0, L0 = 40, zA = 18, zB = zMin - L0;
  var kindOf = function(i){ return (secs[i] && secs[i].kind) || DESERT[i % DESERT.length]; }, secRange = secs.map(function(s, i){ var idx = []; nodes.forEach(function(n, k){ if(n.sec === i) idx.push(k); }); return idx.length ? {i: i, a: P[idx[0]].z + D / 2 + GAP / 2, b: P[idx[idx.length - 1]].z - D / 2, idx: idx} : null; }).filter(Boolean);
  if(theme === "desert"){
    // terrain: dunes everywhere, flattened along the path, the sea section dips under water on the left
    var W = 90, Lz = zA - zB, geo = new T.PlaneGeometry(W, Lz, 60, Math.max(20, Math.round(Lz / 2))); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, (zA + zB) / 2);
    var pos = geo.attributes.position, cols = [], sea = secRange.filter(function(s){ return kindOf(s.i) === "seaside"; })[0];
    for(var v = 0; v < pos.count; v++){ var x = pos.getX(v), z = pos.getZ(v), px = pathX(P, z), dx = Math.abs(x - px), h = (noise(x, z) + 1.6) * 0.9;
      h *= Math.min(1, Math.max(0, (dx - 2.6) / 6)); if(dx > 14) h += (dx - 14) * 0.35;
      if(sea && z < sea.a + 4 && z > sea.b - 4 && x < px - 5){ h = -1.2 - (px - 5 - x) * 0.08; }
      pos.setY(v, h); var c = 0.86 + (h > 0 ? Math.min(0.12, h * 0.03) : -0.1), sh = R() * 0.03; cols.push(0.93 * c + sh, 0.76 * c + sh, 0.52 * c); }
    geo.setAttribute("color", new T.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    g.add(new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors: true, flatShading: true})));
    // the road: sandstone slabs
    var slab = M(T, 0xc59b68); for(var z = 6; z > zMin - 4; z -= 1.25){ var x = pathX(P, z), x2 = pathX(P, z - 0.5); add(g, new T.Mesh(new T.BoxGeometry(1.6, 0.12, 1.05), slab), x, 0.06, z, Math.atan2(x2 - x, -0.5)); }
    secRange.forEach(function(s){ var kind = kindOf(s.i), mid = (s.a + s.b) / 2, len = s.a - s.b, side = function(){ return R() < 0.5 ? -1 : 1; };
      var at = function(off){ var z = s.a - R() * len, px = pathX(P, z), sd = side(); return {x: px + sd * (off + R() * 8), z: z}; };
      if(kind === "dunes"){ for(var k = 0; k < 4; k++){ var p = at(5); camel(T, g, p.x, p.z, R() * 6); } for(k = 0; k < 6; k++){ p = at(4); rock(T, g, p.x, p.z, 0.4 + R() * 0.5, 0xc79a62); } }
      if(kind === "oasis"){ var ox = pathX(P, mid) + 7; var pond = new T.Mesh(new T.CircleGeometry(4.2, 14), new T.MeshPhongMaterial({color: 0x2bb3c0, shininess: 120, specular: 0xffffff, flatShading: true})); pond.rotation.x = -Math.PI / 2; add(g, pond, ox, 0.05, mid); anim.water2 = pond;
        for(k = 0; k < 9; k++){ var a = k / 9 * Math.PI * 2; palm(T, g, ox + Math.cos(a) * (5 + R()), mid + Math.sin(a) * (5 + R()), 0.8 + R() * 0.5, R); }
        for(k = 0; k < 5; k++){ p = at(4); palm(T, g, p.x, p.z, 0.7 + R() * 0.4, R); } add(g, new T.Mesh(new T.ConeGeometry(1.6, 1.8, 4), M(T, 0xe9dcc0)), ox - 4, 0.9, mid - 6, 0.7); }
      if(kind === "fortress"){ var fx = pathX(P, mid), L = fx - 9, Rr = fx + 9; tower(T, g, L, s.a - 2, 5); tower(T, g, Rr, s.a - 2, 5); tower(T, g, L, s.b + 1, 6); tower(T, g, Rr, s.b + 1, 6);
        wall(T, g, L, s.a - 2, L, s.b + 1, 3.2); wall(T, g, Rr, s.a - 2, Rr, s.b + 1, 3.2); dome(T, g, Rr + 4, 0, mid, 2.2);
        for(k = 0; k < 3; k++){ var fl = add(g, new T.Mesh(new T.BoxGeometry(0.05, 0.6, 0.9), M(T, 0x16775a)), L + 0.45, 6.9, s.b + 1.45); anim.boats.push({m: fl, k: k, flag: true}); } }
      if(kind === "canyon"){ for(k = 0; k < 10; k++){ p = at(6); var hh = 3 + R() * 6, mesa = new T.Mesh(new T.CylinderGeometry(1.5 + R() * 2, 2.5 + R() * 2.5, hh, 7), M(T, [0xb5643a, 0xc77a48, 0xa5532f][k % 3])); add(g, mesa, p.x, hh / 2, p.z); }
        for(k = 0; k < 8; k++){ p = at(3); rock(T, g, p.x, p.z, 0.5 + R() * 0.8); } }
      if(kind === "seaside"){ var sea2 = new T.PlaneGeometry(60, len + 30, 30, 20); sea2.rotateX(-Math.PI / 2); var sm = new T.Mesh(sea2, new T.MeshPhongMaterial({color: 0x1f8fb3, shininess: 140, specular: 0xbfefff, flatShading: true, transparent: true, opacity: 0.92}));
        add(g, sm, pathX(P, mid) - 36, -0.2, mid); anim.water = sm; anim.water0 = sea2.attributes.position.array.slice(0);
        anim.boats.push({m: dhow(T, g, pathX(P, mid) - 16, mid + 4), k: 0}); anim.boats.push({m: dhow(T, g, pathX(P, mid) - 24, mid - 8), k: 1.4}); lighthouse(T, g, pathX(P, s.b) - 8, s.b + 2);
        for(k = 0; k < 4; k++){ p = at(3); if(p.x > pathX(P, p.z)) palm(T, g, p.x, p.z, 0.8, R); } }
      if(kind === "souk"){ var colsH = [0xe9d3ae, 0xdcc19a, 0xf0e0c0, 0xd6b48a, 0xc9a77c]; for(k = 0; k < 12; k++){ p = at(4.5); house(T, g, p.x, p.z, 2 + R() * 2, 2 + R() * 2, 1.6 + R() * 2.2, colsH[k % 5]); }
        for(k = 0; k < 4; k++){ p = at(3.2); add(g, new T.Mesh(new T.BoxGeometry(1.6, 0.06, 1.2), M(T, [0x9b2335, 0x1f4e8c, 0x16775a, 0xd9a441][k])), p.x, 1.8, p.z); add(g, new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1.8, 4), M(T, 0x5a3a22)), p.x, 0.9, p.z); } }
      if(kind === "citadel"){ var cx = pathX(P, s.b) , cz = s.b - 8; add(g, new T.Mesh(new T.BoxGeometry(18, 4, 8), M(T, 0xe0c08a)), cx, 2, cz); tower(T, g, cx - 9, cz + 4, 7); tower(T, g, cx + 9, cz + 4, 7);
        dome(T, g, cx, 4, cz, 3.4, 0xd9a441); dome(T, g, cx - 5, 4, cz, 1.6); dome(T, g, cx + 5, 4, cz, 1.6); add(g, new T.Mesh(new T.CylinderGeometry(0.6, 0.8, 9, 8), M(T, 0xf1e3c6)), cx + 12, 4.5, cz - 1); add(g, new T.Mesh(new T.ConeGeometry(0.8, 1.6, 8), M(T, 0xd9a441)), cx + 12, 9.8, cz - 1); }
    });
  } else if(theme === "rainforest") rainforest(T, g, P, secRange, zA, zB, anim, R);
  else {
    // palace: one hall per section; glossy zellige floor, carved wood walls, arcades, candles, chandeliers, a fountain, lanterns
    var wood = woodTex(T), rug = rugTex(T), lat = latticeTex(T), marble = M(T, 0xf3ece0, {shine: 120, spec: 0xffffff, flat: false}), gold = M(T, 0xd9a441, {shine: 100, spec: 0xffe7a8});
    var halls = secRange.length ? secRange : [{i: 0, a: 10, b: zMin - 10, idx: []}];
    halls.forEach(function(s, hi){ var a = hi === 0 ? zA : s.a, b = hi === halls.length - 1 ? zB : s.b - GAP / 2 + 1, len = a - b, mid = (a + b) / 2, HW = 11;
      var k2, tt = tileTex(T, s.i); tt.repeat.set(5, len / 4.4); var floor = new T.Mesh(new T.PlaneGeometry(HW * 2, len), new T.MeshPhongMaterial({map: tt, shininess: 140, specular: 0xffffff})); floor.rotation.x = -Math.PI / 2; add(g, floor, 0, 0, mid);
      var wt = wood.clone(); wt.needsUpdate = true; wt.repeat.set(len / 6, 1); var wm = new T.MeshPhongMaterial({map: wt, shininess: 60, specular: 0x553311});
      [-1, 1].forEach(function(sd){ var w = new T.Mesh(new T.PlaneGeometry(len, 14), wm); w.rotation.y = -sd * Math.PI / 2; add(g, w, sd * HW, 7, mid);
        var dado = tileTex(T, s.i + 3); dado.repeat.set(len / 3, 1); var dm = new T.Mesh(new T.PlaneGeometry(len, 1.6), new T.MeshPhongMaterial({map: dado, shininess: 120, specular: 0xffffff})); dm.rotation.y = -sd * Math.PI / 2; add(g, dm, sd * (HW - 0.02), 0.8, mid);
        for(var z = a - 3; z > b + 2; z -= 5.5){ add(g, new T.Mesh(new T.CylinderGeometry(0.32, 0.38, 6, 12), marble), sd * (HW - 2.2), 3, z); add(g, new T.Mesh(new T.BoxGeometry(0.95, 0.35, 0.95), gold), sd * (HW - 2.2), 6.15, z);
          add(g, new T.Mesh(new T.BoxGeometry(1, 0.3, 1), gold), sd * (HW - 2.2), 0.15, z);
          var scr = new T.Mesh(new T.PlaneGeometry(3.4, 3.2), new T.MeshLambertMaterial({color: 0x5a3416, alphaMap: lat, transparent: true, side: T.DoubleSide})); scr.rotation.y = -sd * Math.PI / 2; add(g, scr, sd * (HW - 0.06), 4.6, z - 2.75);
          if(R() < 0.75) candle(T, g, sd * (HW - 3.4), z - 2.75, anim.flames); }
        var seat = new T.Mesh(new T.BoxGeometry(1.2, 0.5, len - 8), M(T, [0x9b2335, 0x1f4e8c, 0x16775a][hi % 3])); add(g, seat, sd * (HW - 0.9), 0.25, mid); });
      var rt = rug.clone(); rt.needsUpdate = true; rt.repeat.set(1, len / 8);
      for(var z = a; z > b; z -= 2){ var x1 = pathX(P, z), x2 = pathX(P, z - 2), seg = new T.Mesh(new T.PlaneGeometry(2.2, 2.08), new T.MeshLambertMaterial({map: rug})); seg.rotation.x = -Math.PI / 2; seg.rotation.z = -Math.atan2(x2 - x1, 2); add(g, seg, (x1 + x2) / 2, 0.02, z - 1); }
      // the gate into this hall: a pointed arch with gold trim
      var ag = pointArch(T, 7, 5, 0.9), arch = new T.Mesh(ag, M(T, 0xefe2c8, {shine: 50})); add(g, arch, 0, 0, a - 0.2);
      var trim = new T.Mesh(pointArch(T, 7.3, 5.1, 0.2), gold); add(g, trim, 0, 0, a + 0.75); trim.scale.set(1, 1, 1);
      add(g, new T.Mesh(new T.BoxGeometry(HW * 2, 3, 0.8), M(T, 0x6b3f1d, {map: wood})), 0, 13, a);
      for(z = a - 6, k2 = 0; z > b + 3; z -= 8, k2++) chandelier(T, g, (k2 % 2 ? 1 : -1) * 6.8, z, anim.flames);
      if(hi % 2 === 1){ var fz = mid, fxp = pathX(P, fz) > 0 ? -6.2 : 6.2; add(g, new T.Mesh(new T.CylinderGeometry(2.2, 2.4, 0.7, 8), marble), fxp, 0.35, fz); var fw = new T.Mesh(new T.CylinderGeometry(1.95, 1.95, 0.05, 8), new T.MeshPhongMaterial({color: 0x3fb7c7, shininess: 150, specular: 0xffffff})); add(g, fw, fxp, 0.66, fz); anim.water2 = fw;
        add(g, new T.Mesh(new T.CylinderGeometry(0.18, 0.3, 1.6, 8), marble), fxp, 1.2, fz); add(g, new T.Mesh(new T.SphereGeometry(0.45, 8, 6), gold), fxp, 2.1, fz); }
      for(z = a - 9; z > b + 4; z -= 13){ lantern(T, g, -7.5, 8.5, z, anim.flames); lantern(T, g, 7.5, 8.5, z - 6, anim.flames); } });
  }
  // nodes: stone pedestals (desert) or marble medallions with a gold rim (palace)
  nodes.forEach(function(n, i){ var p = P[i], top = theme === "rainforest" ? M(T, n.st === "done" ? 0xffcf40 : n.st === "cur" ? 0xff4f86 : [0xffa7c0, 0x9fe0c0, 0xa9d8f5, 0xd3b8f2][i % 4], {shine: 90, spec: 0xffffff, flat: false}) : theme === "desert" ? M(T, n.st === "done" ? 0xd9a441 : n.st === "cur" ? 0x2bb3c0 : 0xb79b77, {em: n.st === "cur" ? 0x1a6f78 : 0x000000, emi: 0.6}) : M(T, n.st === "done" ? 0xd9a441 : n.st === "cur" ? 0x2bb3c0 : 0xe8e0d0, {shine: 120, spec: 0xffffff, em: n.st === "cur" ? 0x1a6f78 : 0, emi: 0.5});
    var base = new T.Mesh(new T.CylinderGeometry(1.25, 1.45, 0.55, theme === "desert" ? 6 : 24), theme === "rainforest" ? M(T, 0xfff4e0) : theme === "desert" ? M(T, 0x9c7a55) : gold || M(T, 0xd9a441)); add(g, base, p.x, 0.28, p.z);
    var cap = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, 0.22, theme === "desert" ? 6 : 24), top); add(g, cap, p.x, 0.62, p.z); anim.peds.push({m: cap, cur: n.st === "cur"}); });
  return {g: g, anim: anim}; }

// ---------- mount ----------
var CSS = ".pwWrap{position:relative;overflow:hidden;isolation:isolate;touch-action:none;user-select:none;-webkit-user-select:none}.pwWrap .pwC{position:absolute;inset:0;width:100%;height:100%;display:block}" +
  ".pwWrap.pwFlat.pw-desert{background:linear-gradient(#f6dcae,#e3b77a)}.pwWrap.pwFlat.pw-rainforest{background:radial-gradient(circle at 10% 20%,#4d9b45 0 14%,transparent 15%),radial-gradient(circle at 92% 60%,#3f8f3f 0 16%,transparent 17%),linear-gradient(#bfe9f0,#a5dc8c)}.pwWrap.pwFlat.pw-palace{background:repeating-linear-gradient(45deg,#1f4e8c 0 18px,#f4efe2 18px 22px,#0f2f5c 22px 40px)}" +
  ".pwL{position:absolute;inset:0;pointer-events:none}.pwN{position:absolute;left:0;top:0;width:66px;height:66px;margin:-58px 0 0 -33px;transform-origin:50% 100%;border-radius:50%;pointer-events:auto;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;font:inherit;transition:filter .15s}" +
  ".pwN .pwI{font-size:28px;line-height:1}.pwN.far small{display:none}.pwN small{position:absolute;top:70px;left:50%;transform:translateX(-50%);width:120px;text-align:center;font:700 11px/1.25 sans-serif;padding:2px 6px;border-radius:8px;pointer-events:none}" +
  ".pw-desert .pwN{background:radial-gradient(circle at 35% 30%,#fff3d6,#d8b27a 55%,#9c7a55);border:3px solid #6b4a2b;box-shadow:0 5px 0 #4a3018,0 8px 16px rgba(60,30,0,.35);color:#3a230e}" +
  ".pw-desert .pwN small{background:rgba(255,246,226,.92);color:#4a2c10;border:1px solid #c79a62}" +
  ".pw-desert .pwN.done{background:radial-gradient(circle at 35% 30%,#fff4c8,#e2b44a 55%,#a77a1f);border-color:#7a5512}.pw-desert .pwN.ahead{filter:saturate(.35) brightness(.92)}" +
  ".pw-rainforest .pwN{background:radial-gradient(circle at 32% 26%,#fff 0 10%,transparent 11%),radial-gradient(circle at 40% 35%,#ffe3ee,#ff9ebb 60%,#e06a90);border:4px solid #fff;box-shadow:0 5px 0 #b24a6e,0 8px 16px rgba(0,60,20,.35);color:#2b2440}" +
  ".pw-rainforest .pwN small{background:rgba(255,255,255,.95);color:#1d3324;border:2px solid #7fbf78}.pw-rainforest .pwN.done{background:radial-gradient(circle at 32% 26%,#fff 0 10%,transparent 11%),radial-gradient(circle at 40% 35%,#fff3c4,#ffcf40 60%,#d99b00);box-shadow:0 5px 0 #a87400}.pw-rainforest .pwN.ahead{filter:saturate(.6)}" +
  ".pw-rainforest .pwN.cur{background:radial-gradient(circle at 32% 26%,#fff 0 10%,transparent 11%),radial-gradient(circle at 40% 35%,#ff9ebb,#e0457b 60%,#a82256)}.pw-rainforest .pwGo{color:#a82256;border-color:#e0457b}.pw-rainforest .pwSec{background:#fffdf4;color:#1d3324;border:4px solid #e0457b;border-radius:18px;box-shadow:0 4px 0 #a82256}" +
  ".pw-palace .pwN{background:radial-gradient(circle at 35% 30%,#5a8fd6,#1f4e8c 55%,#0d2448);border:3px solid #d9a441;box-shadow:0 0 0 3px rgba(217,164,65,.35),0 6px 18px rgba(0,0,0,.55);color:#fff}" +
  ".pw-palace .pwN small{background:rgba(28,16,8,.85);color:#f6e2b4;border:1px solid #d9a441}" +
  ".pw-palace .pwN.done{background:radial-gradient(circle at 35% 30%,#ffe9a8,#d9a441 55%,#8a6216);color:#3a230e}.pw-palace .pwN.ahead{filter:saturate(.4) brightness(.8)}" +
  ".pwN.cur{animation:pwPulse 1.6s ease-in-out infinite}.pw-desert .pwN.cur{background:radial-gradient(circle at 35% 30%,#c9fbff,#2bb3c0 55%,#11616a);color:#fff;border-color:#0d4c53}" +
  ".pw-palace .pwN.cur{background:radial-gradient(circle at 35% 30%,#c9fbff,#1c8c94 55%,#0b4a50)}" +
  "@keyframes pwPulse{0%,100%{box-shadow:0 0 0 0 rgba(43,179,192,.6),0 6px 14px rgba(0,0,0,.3)}50%{box-shadow:0 0 0 14px rgba(43,179,192,0),0 6px 14px rgba(0,0,0,.3)}}" +
  ".pwGo{position:absolute;top:-30px;left:50%;transform:translateX(-50%);font:800 11.5px sans-serif;font-style:normal;letter-spacing:1px;padding:4px 10px;border-radius:10px;white-space:nowrap;background:#fff7e6;color:#11616a;border:2px solid #2bb3c0}" +
  ".pwS{position:absolute;bottom:-4px;right:-6px;font-style:normal;font-size:11px;color:#ffd34d;text-shadow:0 1px 2px #000}" +
  ".pwSec{position:absolute;left:0;top:0;text-align:center;padding:6px 14px;border-radius:14px;pointer-events:none;max-width:86%}.pwSec b{display:block;font-size:14px}.pwSec small{display:block;font-size:11px;opacity:.9}" +
  ".pw-desert .pwSec{background:linear-gradient(#fff3d9,#f0d4a2);color:#5a3510;border:2px solid #b07a3c;box-shadow:0 4px 10px rgba(80,40,0,.25)}" +
  ".pw-palace .pwSec{background:linear-gradient(#2a1a0e,#120b05);color:#f6e2b4;border:2px solid #d9a441;box-shadow:0 0 16px rgba(217,164,65,.35)}" +
  ".pwHint{position:absolute;right:10px;bottom:10px;font:700 11px sans-serif;padding:4px 9px;border-radius:10px;background:rgba(0,0,0,.4);color:#fff;pointer-events:none}.pwHint:empty{display:none}";
function css(){ if(document.getElementById("pwCss")) return; var st = document.createElement("style"); st.id = "pwCss"; st.textContent = CSS; document.head.appendChild(st); }
function mount(el, o){ css(); var T = window.THREE, theme = o.theme || "desert", out = theme !== "palace", nodes = o.nodes || [], secs = o.secs || [], P = layout(nodes), R = rnd(o.seed || 7), alive = true, raf = 0, three = null;
  el.classList.add("pwWrap", "pw-" + theme); el.innerHTML = '<canvas class="pwC" data-ib3d="off"></canvas><div class="pwL"></div><div class="pwHint">' + (o.hint || "") + '</div>';
  var lay = el.querySelector(".pwL"), cv = el.querySelector(".pwC");
  lay.innerHTML = nodes.map(function(n, i){ return '<button class="pwN ' + n.st + '" data-pn="' + i + '"><span class="pwI">' + n.ic + '</span>' + (n.st === "cur" ? '<em class="pwGo">' + (o.goLabel || "▶") + '</em>' : '') + (n.stars ? '<i class="pwS">' + "★".repeat(n.stars) + '</i>' : '') + '<small>' + n.label + '</small></button>'; }).join("") +
    secs.map(function(s, i){ return '<div class="pwSec" data-ps="' + i + '"><b>' + (s.ic || "") + ' ' + s.t + '</b>' + (s.sub ? '<small>' + s.sub + '</small>' : '') + '</div>'; }).join("");
  var btn = [].slice.call(lay.querySelectorAll(".pwN")), secEl = [].slice.call(lay.querySelectorAll(".pwSec")), secFirst = secs.map(function(s, i){ for(var k = 0; k < nodes.length; k++) if(nodes[k].sec === i) return k; return -1; });
  var zEnd = P.length ? P[P.length - 1].z - 4 : 0, zStart = 2, cam = o.at != null && P[o.at] ? P[o.at].z : zStart, drag = null, moved = 0, vel = 0;
  var clamp = function(z){ return Math.max(zEnd, Math.min(zStart, z)); }; cam = clamp(cam);
  var W = 0, Hh = 0, camera = null, scene = null, renderer = null, A = null;
  try{ if(!T) throw 0; renderer = new T.WebGLRenderer({canvas: cv, antialias: true, powerPreference: "low-power"}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    scene = new T.Scene(); var bg = theme === "rainforest" ? 0xbfe9f0 : theme === "desert" ? 0xf2cf98 : 0x1d120a; scene.background = new T.Color(bg); scene.fog = new T.Fog(bg, out ? 30 : 18, out ? 85 : 62);
    camera = new T.PerspectiveCamera(out ? 50 : 58, 1, 0.5, 200);
    if(theme === "rainforest"){ scene.add(new T.HemisphereLight(0xffffff, 0x9fd68a, 1.15)); var sn = new T.DirectionalLight(0xfff6dc, 1.3); sn.position.set(-14, 30, 12); scene.add(sn); }
    else if(theme === "desert"){ scene.add(new T.HemisphereLight(0xcfe8ff, 0xd9a46a, 0.85)); var sun = new T.DirectionalLight(0xfff0d0, 1.25); sun.position.set(-20, 30, 10); scene.add(sun); }
    else { scene.add(new T.AmbientLight(0x6b4a2c, 0.85)); scene.add(new T.HemisphereLight(0xffd9a0, 0x3a2010, 0.55)); var key = new T.DirectionalLight(0xffd7a0, 0.75); key.position.set(6, 14, 8); scene.add(key);
      var pl1 = new T.PointLight(0xffb15c, 1.4, 26, 1.6), pl2 = new T.PointLight(0xffc57a, 1.1, 22, 1.6); scene.add(pl1); scene.add(pl2); }
    var B = build(T, theme, P, nodes, secs, R); scene.add(B.g); A = B.anim; three = {pl1: pl1, pl2: pl2};
  }catch(e){ renderer = null; el.classList.add("pwFlat"); }
  var size = function(){ W = el.clientWidth || 360; Hh = el.clientHeight || 600; if(renderer){ renderer.setSize(W, Hh, false); camera.aspect = W / Hh; camera.updateProjectionMatrix(); } };
  var v3 = T ? new T.Vector3() : null;
  var proj = function(x, y, z){ if(!renderer){ var sy = Hh * 0.8 - (cam - z) * (Hh / 26), sx = W / 2 + x * W / 16; return [sx, sy, true]; } v3.set(x, y, z); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * Hh, v3.z < 1 && v3.z > -1]; };
  var place = function(){ var cx = pathX(P, cam - 6);
    if(renderer){ if(out){ camera.position.set(cx * 0.55, 13.5, cam + 10); camera.lookAt(cx * 0.55, 0, cam - 11); } else { camera.position.set(cx * 0.45, 8.2, cam + 8.5); camera.lookAt(cx * 0.45, 1.6, cam - 9); if(three.pl1){ three.pl1.position.set(cx, 4.5, cam - 6); three.pl2.position.set(-cx, 5, cam - 18); } } camera.updateMatrixWorld(); }
    var far = out ? 48 : 25;
    btn.forEach(function(b, i){ var p = P[i], s = proj(p.x, 1.4, p.z), d = cam - p.z, vis = s[2] && d > -12 && d < far && s[1] > 30 && s[1] < Hh + 60; b.style.display = vis ? "" : "none";
      if(vis){ b.style.transform = "translate(" + Math.round(s[0]) + "px," + Math.round(s[1]) + "px) scale(" + Math.max(0.62, Math.min(1.12, 1.12 - d / 80)).toFixed(2) + ")"; b.style.zIndex = 100 - Math.round(d); b.classList.toggle("far", d > (out ? 26 : 13)); } });
    secEl.forEach(function(e, i){ var k = secFirst[i]; if(k < 0){ e.style.display = "none"; return; } var p = P[k], zz = p.z + D * 0.55 + GAP / 2, s = proj(pathX(P, zz), 2.2, zz), dd = cam - zz, vis = s[2] && dd > -10 && dd < far - 8 && s[1] > 40 && s[1] < Hh - 20; e.style.display = vis ? "" : "none"; if(vis) e.style.transform = "translate(-50%,0) translate(" + Math.round(W / 2) + "px," + Math.round(s[1]) + "px)"; }); };
  var t0 = performance.now(), last = 0;
  var frame = function(now){ if(!alive) return; raf = requestAnimationFrame(frame); if(!document.body.contains(el)){ destroy(); return; } if(document.hidden) return;
    if(!drag && Math.abs(vel) > 0.01){ cam = clamp(cam + vel); vel *= 0.9; }
    if(now - last < 30) return; last = now; var t = (now - t0) / 1000;
    if(A){ A.flames.forEach(function(f, k){ if(f.scale) f.scale.y = 0.85 + Math.sin(t * 11 + k * 1.7) * 0.18; });
      A.peds.forEach(function(p){ if(p.cur){ p.m.position.y = 0.62 + Math.sin(t * 3) * 0.12; p.m.rotation.y = t * 0.8; } });
      A.boats.forEach(function(b){ if(b.fn){ b.fn(t); return; } if(b.flag){ b.m.rotation.y = Math.sin(t * 4 + b.k) * 0.4; } else { b.m.rotation.z = Math.sin(t * 1.3 + b.k) * 0.06; b.m.position.y = 0.25 + Math.sin(t * 1.1 + b.k) * 0.12; } });
      if(A.water){ var ar = A.water.geometry.attributes.position, a0 = A.water0; for(var v = 0; v < ar.count; v++){ ar.setY(v, a0[v * 3 + 1] + Math.sin(a0[v * 3] * 0.5 + t * 1.6) * 0.12 + Math.cos(a0[v * 3 + 2] * 0.45 + t) * 0.1); } ar.needsUpdate = true; }
      if(A.water2) A.water2.material.color.setHSL(0.52, 0.6, 0.47 + Math.sin(t * 2) * 0.03); }
    place(); if(renderer) renderer.render(scene, camera); };
  var onDown = function(e){ drag = {y: e.clientY, c: cam, t: performance.now()}; moved = 0; vel = 0; };
  var onMove = function(e){ if(!drag) return; var dy = e.clientY - drag.y; moved = Math.max(moved, Math.abs(dy)); var nz = clamp(drag.c - dy * 0.045); vel = (nz - cam) * 0.6; cam = nz; };
  var onUp = function(){ drag = null; };
  el.addEventListener("pointerdown", onDown); window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp);
  el.addEventListener("wheel", function(e){ e.preventDefault(); cam = clamp(cam + e.deltaY * 0.02); vel = 0; }, {passive: false});
  lay.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest(".pwN"); if(!b || moved > 8) return; o.onTap && o.onTap(+b.getAttribute("data-pn")); });
  var ro = window.ResizeObserver ? new ResizeObserver(function(){ size(); }) : null; if(ro) ro.observe(el); size(); place(); raf = requestAnimationFrame(frame);
  function destroy(){ if(!alive) return; alive = false; cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); if(ro) ro.disconnect();
    if(renderer){ try{ scene.traverse(function(m){ if(m.geometry) m.geometry.dispose(); if(m.material){ if(m.material.map) m.material.map.dispose(); m.material.dispose(); } }); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); }catch(e){} } }
  return {destroy: destroy, go: function(i){ if(P[i]){ cam = clamp(P[i].z); vel = 0; } }, pos: function(){ return {cam: cam, start: zStart, end: zEnd, gl: !!renderer}; }, screen: function(i){ var s = proj(P[i].x, 1.4, P[i].z); return {x: s[0], y: s[1]}; }}; }
function need(H, cb){ if(window.THREE){ cb(); return; } if(H && H.loadJs) H.loadJs(["hajj/three.min.js"], cb, cb); else { var s = document.createElement("script"); s.src = "hajj/three.min.js"; s.onload = cb; s.onerror = cb; document.head.appendChild(s); } }
return {mount: mount, need: need, _t: {layout: layout, pathX: pathX}};
})();
