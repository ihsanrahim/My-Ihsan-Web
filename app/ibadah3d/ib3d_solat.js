/* My Ihsan 0.8.11: Solat 3D: a shaded prayer hall and every posture of solat (Shafi'i), posed with exact contact points.
   Ib3DSolat.scene(stage) builds the hall; Ib3DSolat.P[name](fem) returns a pose; Ib3DSolat.STEPS lists the steps (keyframes, camera, contacts). */
window.Ib3DSolat = (function(){
"use strict";
var T = THREE, PI = Math.PI, C = Ib3D;
function mat(c, r, m, e){ return new T.MeshStandardMaterial({color: new T.Color(c), roughness: r == null ? 0.8 : r, metalness: m || 0, emissive: e ? new T.Color(e) : new T.Color(0)}); }

// ---------------- the prayer hall ----------------
function scene(st){ var sc = st.sc, g = new T.Group(); sc.add(g);
  sc.background = new T.Color("#1b1712"); sc.fog = new T.Fog("#1b1712", 9, 20);
  // carpet: deep green with gold prayer-row arches (one arch per place), the qibla is +z
  var carpet = C.tex(1024, 1024, function(cx, w, h){ cx.fillStyle = "#17463a"; cx.fillRect(0, 0, w, h);
    for(var r = 0; r < 2; r++) for(var c = 0; c < 4; c++){ var x0 = c * 256, y0 = r * 512;
      cx.fillStyle = "#1c5545"; cx.fillRect(x0 + 14, y0 + 40, 228, 450);
      cx.strokeStyle = "#c9a24e"; cx.lineWidth = 6; cx.beginPath(); cx.moveTo(x0 + 26, y0 + 480); cx.lineTo(x0 + 26, y0 + 150); cx.quadraticCurveTo(x0 + 30, y0 + 60, x0 + 128, y0 + 44); cx.quadraticCurveTo(x0 + 226, y0 + 60, x0 + 230, y0 + 150); cx.lineTo(x0 + 230, y0 + 480); cx.stroke();
      cx.lineWidth = 2; cx.strokeStyle = "rgba(201,162,78,.55)"; cx.beginPath(); cx.moveTo(x0 + 44, y0 + 470); cx.lineTo(x0 + 44, y0 + 160); cx.quadraticCurveTo(x0 + 48, y0 + 82, x0 + 128, y0 + 66); cx.quadraticCurveTo(x0 + 208, y0 + 82, x0 + 212, y0 + 160); cx.lineTo(x0 + 212, y0 + 470); cx.stroke();
      cx.save(); cx.translate(x0 + 128, y0 + 150); for(var k = 0; k < 8; k++){ cx.rotate(PI / 4); cx.strokeStyle = "rgba(220,190,110,.6)"; cx.strokeRect(-16, -16, 32, 32); } cx.restore();
      for(var yy = 230; yy < 460; yy += 44){ cx.fillStyle = "rgba(220,190,110,.18)"; cx.fillRect(x0 + 60, y0 + yy, 136, 3); }
      cx.fillStyle = "#123a30"; cx.fillRect(x0, y0 + 496, 256, 16); }
    for(var i = 0; i < 9000; i++){ cx.fillStyle = "rgba(255,255,255," + (Math.random() * 0.035) + ")"; cx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } });
  carpet.wrapS = carpet.wrapT = T.RepeatWrapping; carpet.repeat.set(12 / (4 * 0.74), 12 / (2 * 1.3)); carpet.rotation = PI; carpet.center.set(0.5, 0.5);
  // place the figure's own arch: the arch head toward the qibla, about 1.05 m in front of the toes
  carpet.offset.set(0.5 / 4 - (0 / 12) * carpet.repeat.x, 0.21);
  var floor = new T.Mesh(new T.PlaneGeometry(12, 12), new T.MeshStandardMaterial({map: carpet, roughness: 0.97})); floor.rotation.x = -PI / 2; floor.position.z = 1.2; floor.receiveShadow = true; g.add(floor);
  // qibla wall with an eight-point star lattice, and the mihrab (pointed arch niche, gold frame, soft lamp)
  var wallT = C.tex(512, 512, function(cx, w, h){ cx.fillStyle = "#e9dfc9"; cx.fillRect(0, 0, w, h); for(var y = 0; y < 4; y++) for(var x = 0; x < 4; x++){ cx.save(); cx.translate(x * 128, y * 128); C.starTile(cx, 128, "rgba(150,118,60,.45)", "rgba(150,118,60,.35)", 2); cx.restore(); } }, [6, 3]);
  var wall = new T.Mesh(new T.PlaneGeometry(12, 6), new T.MeshStandardMaterial({map: wallT, roughness: 0.9})); wall.position.set(0, 3, 3.9); wall.rotation.y = PI; wall.receiveShadow = true; g.add(wall);
  var dado = new T.Mesh(new T.BoxGeometry(12, 1.1, 0.06), mat("#5b3b25", 0.6)); dado.position.set(0, 0.55, 3.86); g.add(dado);
  var arch = new T.Shape(); arch.moveTo(-0.85, 0); arch.lineTo(-0.85, 2.05); arch.quadraticCurveTo(-0.82, 2.9, 0, 3.25); arch.quadraticCurveTo(0.82, 2.9, 0.85, 2.05); arch.lineTo(0.85, 0); arch.lineTo(0.66, 0); arch.lineTo(0.66, 2.02); arch.quadraticCurveTo(0.64, 2.72, 0, 3.0); arch.quadraticCurveTo(-0.64, 2.72, -0.66, 2.02); arch.lineTo(-0.66, 0); arch.closePath();
  var frame = new T.Mesh(new T.ExtrudeGeometry(arch, {depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 24}), mat("#c9a24e", 0.35, 0.65)); frame.position.set(0, 0, 3.78); frame.castShadow = true; g.add(frame);
  var nicheS = new T.Shape(); nicheS.moveTo(-0.66, 0); nicheS.lineTo(-0.66, 2.02); nicheS.quadraticCurveTo(-0.64, 2.72, 0, 3.0); nicheS.quadraticCurveTo(0.64, 2.72, 0.66, 2.02); nicheS.lineTo(0.66, 0); nicheS.closePath();
  var nicheT = C.tex(256, 512, function(cx, w, h){ var gr = cx.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, "#3b2a1a"); gr.addColorStop(0.6, "#7a5a33"); gr.addColorStop(1, "#c79a55"); cx.fillStyle = gr; cx.fillRect(0, 0, w, h);
    for(var y = 0; y < 8; y++) for(var x = 0; x < 4; x++){ cx.save(); cx.translate(x * 64, y * 64); C.starTile(cx, 64, "rgba(255,220,150,.35)", "rgba(255,220,150,.3)", 1.5); cx.restore(); } });
  var niche = new T.Mesh(new T.ShapeGeometry(nicheS, 24), new T.MeshStandardMaterial({map: nicheT, roughness: 0.7, emissive: new T.Color("#6b4a22"), emissiveIntensity: 0.6})); niche.position.set(0, 0, 3.84); niche.rotation.y = PI; g.add(niche);
  var mlamp = new T.PointLight(0xffc477, 6, 5, 2); mlamp.position.set(0, 2.2, 3.4); g.add(mlamp);
  // pillars and arches along both sides, arched windows that let the daylight in
  var stone = mat("#d8ccb4", 0.75), wood = mat("#4a3020", 0.55);
  [-2.9, 2.9].forEach(function(x){ for(var z = -3; z <= 3; z += 2.2){ var col = new T.Mesh(new T.CylinderGeometry(0.17, 0.19, 4.2, 20), stone); col.position.set(x, 2.1, z); col.castShadow = true; col.receiveShadow = true; g.add(col);
      var cap = new T.Mesh(new T.BoxGeometry(0.46, 0.18, 0.46), mat("#c9a24e", 0.4, 0.5)); cap.position.set(x, 4.25, z); g.add(cap); var base = new T.Mesh(new T.BoxGeometry(0.46, 0.14, 0.46), stone); base.position.set(x, 0.07, z); g.add(base); }
    var sideW = new T.Mesh(new T.PlaneGeometry(12, 6), new T.MeshStandardMaterial({map: wallT, roughness: 0.9})); sideW.position.set(x * 1.45, 3, 1); sideW.rotation.y = x < 0 ? PI / 2 : -PI / 2; g.add(sideW);
    for(var z2 = -2; z2 <= 3; z2 += 2.2){ var win = new T.Mesh(new T.PlaneGeometry(0.9, 1.9), new T.MeshBasicMaterial({color: new T.Color("#fff3d6")})); win.position.set(x * 1.44, 2.6, z2); win.rotation.y = x < 0 ? PI / 2 : -PI / 2; g.add(win);
      var wt = new T.Mesh(new T.CircleGeometry(0.45, 24, 0, PI), new T.MeshBasicMaterial({color: new T.Color("#fff3d6")})); wt.position.set(x * 1.44, 3.55, z2); wt.rotation.y = x < 0 ? PI / 2 : -PI / 2; g.add(wt); } });
  var ceil = new T.Mesh(new T.PlaneGeometry(12, 12), mat("#3a2718", 0.9)); ceil.rotation.x = PI / 2; ceil.position.set(0, 4.6, 1); g.add(ceil);
  // light: warm sky fill, a low sun through the left windows (soft shadows), a cool rim from the right, a warm pool over the place of prayer
  sc.add(new T.HemisphereLight(0xfff1dc, 0x2b2016, 0.55));
  var sun = new T.DirectionalLight(0xffe2b8, 2.4); sun.position.set(3.2, 4.2, 1.6); sun.target.position.set(0, 0.6, 0.4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); var sh = sun.shadow.camera; sh.left = -2; sh.right = 2; sh.top = 2.2; sh.bottom = -1; sh.near = 0.5; sh.far = 12; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  sc.add(sun); sc.add(sun.target);
  var rim = new T.DirectionalLight(0xbcd2ff, 0.7); rim.position.set(-3, 2.5, -2.5); sc.add(rim);
  var pool = new T.SpotLight(0xffdcae, 9, 7, 0.55, 0.65, 1.6); pool.position.set(0, 4.3, 0.5); pool.target.position.set(0, 0, 0.45); pool.castShadow = true; pool.shadow.mapSize.set(1024, 1024); pool.shadow.bias = -0.0005; sc.add(pool); sc.add(pool.target);
  // chandelier: a ring of small lamps (geometry only)
  var ring = new T.Group(); ring.position.set(0, 3.7, 1.6); g.add(ring); var rm = new T.Mesh(new T.TorusGeometry(0.7, 0.02, 8, 48), mat("#c9a24e", 0.35, 0.7)); rm.rotation.x = PI / 2; ring.add(rm);
  for(var i = 0; i < 12; i++){ var a = i / 12 * PI * 2, lb = new T.Mesh(new T.SphereGeometry(0.045, 12, 8), new T.MeshBasicMaterial({color: new T.Color("#ffe2a8")})); lb.position.set(Math.cos(a) * 0.7, -0.05, Math.sin(a) * 0.7); ring.add(lb); }
  var rod = new T.Mesh(new T.CylinderGeometry(0.01, 0.01, 0.9, 6), mat("#c9a24e", 0.4, 0.6)); rod.position.set(0, 0.45, 0); ring.add(rod);
  return g; }

// ---------------- postures (male; fem adds the Shafi'i adjustments for women: limbs kept close) ----------------
var HDOWN = 0.2;   // eyes on the place of sujud
function legsStand(){ return {aL: [0.105, 0.12, 0.0], aR: [-0.105, 0.12, 0.0], kL: [0.1, 0.5, 1.2], kR: [-0.1, 0.5, 1.2], ftL: {f: [0.06, 0, 1], u: [0, 1, 0]}, ftR: {f: [-0.06, 0, 1], u: [0, 1, 0]}, toeL: 0, toeR: 0, drL: 0, drR: 0}; }
function base(){ var o = {root: [0, 0.955, 0], rr: [0, 0, 0], sp: [0, 0, 0], hd: [HDOWN, 0, 0],
  wL: [0.232, 0.905, 0.035], wR: [-0.232, 0.905, 0.035], eL: [0.45, 1.1, -0.4], eR: [-0.45, 1.1, -0.4],
  hL: {f: [0, -1, 0.06], n: [-1, 0, 0.15]}, hR: {f: [0, -1, 0.06], n: [1, 0, 0.15]}, gL: "relax", gR: "relax"}; var l = legsStand(), k; for(k in l) o[k] = l[k]; return o; }
var P = {
  berdiri: function(){ return base(); },
  // takbiratul ihram: palms facing the qibla at shoulder level, fingertips level with the tops of the ears, thumbs by the earlobes, fingers straight and a little apart
  takbir: function(f){ return C.withPose(base(), {wL: [0.165, 1.475, 0.105], wR: [-0.165, 1.475, 0.105], eL: [0.55, 1.05, 0.05], eR: [-0.55, 1.05, 0.05], hL: {f: [0.06, 1, -0.12], n: [0, 0.1, 1]}, hR: {f: [-0.06, 1, -0.12], n: [0, 0.1, 1]}, gL: "open", gR: "open"}); },
  // qiyam: the right palm over the back of the left hand, wrist and forearm, holding the left wrist; below the chest, above the navel
  qiyam: function(f){ return C.withPose(base(), {wL: [0.06, 1.085, 0.19], wR: [-0.01, 1.105, 0.222], eL: [0.4, 1.0, 0.02], eR: [-0.42, 1.02, 0.02],
    hL: {f: [-1, 0.06, 0.12], n: [0.05, -0.08, -1]}, hR: {f: [1, 0.12, 0.1], n: [0.05, -0.15, -1]}, gL: "under", gR: "wrap"}); },
  // rukuk: back straight and level with the head, knees straight, palms holding the knees with the fingers spread; elbows away from the sides (women keep them close)
  rukuk: function(f){ return C.withPose(base(), {root: [0, 0.95, -0.12], rr: [1.2, 0, 0], sp: [0.27, 0, 0], hd: [-0.12, 0, 0],
    wL: [0.12, 0.62, 0.06], wR: [-0.12, 0.62, 0.06], eL: [f ? 0.3 : 0.6, 0.9, 0.0], eR: [f ? -0.3 : -0.6, 0.9, 0.0],
    hL: {f: [-0.08, -1, 0.35], n: [0, 0.3, -1]}, hR: {f: [0.08, -1, 0.35], n: [0, 0.3, -1]}, gL: "grip", gR: "grip", aL: [0.105, 0.12, -0.02], aR: [-0.105, 0.12, -0.02]}); },
  // iktidal: back upright again, arms down at the sides
  iktidal: function(){ return C.withPose(base(), {hd: [0.12, 0, 0]}); },
  // the moment of going down: knees first
  turun: function(f){ return {root: [0, 0.6, 0.08], rr: [0.55, 0, 0], sp: [0.15, 0, 0], hd: [0.2, 0, 0],
    wL: [0.2, 0.55, 0.42], wR: [-0.2, 0.55, 0.42], eL: [0.5, 0.8, 0.2], eR: [-0.5, 0.8, 0.2], hL: {f: [0, -0.6, 1], n: [0, -1, 0]}, hR: {f: [0, -0.6, 1], n: [0, -1, 0]}, gL: "flat", gR: "flat",
    aL: [0.11, 0.17, -0.16], aR: [-0.11, 0.17, -0.16], kL: [0.12, 0.3, 1.2], kR: [-0.12, 0.3, 1.2], ftL: {f: [0.03, -0.75, 0.6], u: [0, 0.6, 0.75]}, ftR: {f: [-0.03, -0.75, 0.6], u: [0, 0.6, 0.75]}, toeL: 0.9, toeR: 0.9, drL: 0.7, drR: 0.7}; },
  // sujud: forehead and nose on the floor, palms flat at shoulder level with the fingers together toward the qibla, elbows raised and away from the sides,
  // belly away from the thighs, knees apart, toes bent toward the qibla (women: elbows and belly kept close)
  sujud: function(f){ return {root: [0, f ? 0.4 : 0.46, f ? 0.18 : 0.2], rr: [f ? 2.0 : 1.88, 0, 0], sp: [0.42, 0, 0], hd: [0.3, 0, 0],
    wL: [f ? 0.14 : 0.175, 0.035, f ? 0.58 : 0.6], wR: [f ? -0.14 : -0.175, 0.035, f ? 0.58 : 0.6], eL: [f ? 0.3 : 0.7, 0.8, 0.4], eR: [f ? -0.3 : -0.7, 0.8, 0.4],
    hL: {f: [0, 0, 1], n: [0, -1, 0]}, hR: {f: [0, 0, 1], n: [0, -1, 0]}, gL: "flat", gR: "flat",
    aL: [0.1, 0.18, -0.23], aR: [-0.1, 0.18, -0.23], kL: [0.2, 0.2, 1.2], kR: [-0.2, 0.2, 1.2], ftL: {f: [0.02, -1, 0.12], u: [0, 0.12, 1]}, ftR: {f: [-0.02, -1, 0.12], u: [0, 0.12, 1]}, toeL: 1.45, toeR: 1.45, drL: 0.95, drR: 0.95}; },
  // iftirasy (between the two sujud, first tashahhud): sit on the left foot laid flat, right foot upright with the toes bent toward the qibla,
  // palms on the thighs, fingertips at the knees pointing to the qibla
  duduk: function(f){ return {root: [0.02, 0.26, -0.02], rr: [0.08, 0, 0], sp: [-0.02, 0, 0], hd: [HDOWN, 0, 0],
    wL: [0.115, 0.36, 0.2], wR: [-0.105, 0.36, 0.2], eL: [0.4, 0.75, -0.2], eR: [-0.4, 0.75, -0.2], hL: {f: [-0.08, -0.3, 1], n: [0, -1, -0.3]}, hR: {f: [0.08, -0.3, 1], n: [0, -1, -0.3]}, gL: "thigh", gR: "thigh",
    aL: [0.05, 0.055, -0.12], aR: [-0.1, 0.165, -0.2], kL: [0.15, 0.2, 1.2], kR: [-0.15, 0.2, 1.2], ftL: {f: [-0.2, -0.1, -1], u: [0, -1, 0.1]}, ftR: {f: [-0.02, -1, 0.12], u: [0, 0.12, 1]}, toeL: 0, toeR: 1.45, drL: 1.0, drR: 1.0}; },
  // tashahhud: the right hand closed except the index finger, the thumb against its side ("53"); the left hand flat on the left thigh
  tahiyat: function(f){ return C.withPose(P.duduk(f), {wR: [-0.105, 0.37, 0.19], hR: {f: [0.15, -0.35, 1], n: [0.55, -0.8, -0.1]}, gR: "t53"}); },
  tahiyatUp: function(f){ return C.withPose(P.tahiyat(f), {gR: "t53up"}); },
  // tawarruk (final tashahhud): the left foot brought out under the right shin to the right, sitting on the floor on the left hip, the right foot upright
  tawarruk: function(f){ return {root: [0.075, 0.165, -0.04], rr: [0.08, 0, -0.08], sp: [0.0, 0, 0.07], hd: [HDOWN, 0, 0],
    wL: [0.125, 0.3, 0.22], wR: [-0.085, 0.37, 0.19], eL: [0.45, 0.7, -0.2], eR: [-0.4, 0.75, -0.2], hL: {f: [-0.08, -0.3, 1], n: [0, -1, -0.3]}, hR: {f: [0.15, -0.35, 1], n: [0.55, -0.8, -0.1]}, gL: "thigh", gR: "t53",
    aL: [-0.2, 0.055, -0.02], aR: [-0.13, 0.165, -0.2], kL: [0.35, 0.2, 1.0], kR: [-0.15, 0.2, 1.2], ftL: {f: [-1, -0.1, -0.25], u: [0.1, -1, 0]}, ftR: {f: [-0.02, -1, 0.12], u: [0, 0.12, 1]}, toeL: 0, toeR: 1.45, drL: 1.0, drR: 1.0}; },
  tawarrukUp: function(f){ return C.withPose(P.tawarruk(f), {gR: "t53up"}); },
  doa: function(f){ return C.withPose(base(), {wL: [0.14, 1.2, 0.3], wR: [-0.14, 1.2, 0.3], eL: [0.4, 0.95, 0.0], eR: [-0.4, 0.95, 0.0], hL: {f: [0.15, 0.45, 1], n: [-0.1, 1, -0.3]}, hR: {f: [-0.15, 0.45, 1], n: [0.1, 1, -0.3]}, gL: "cup", gR: "cup", hd: [0.25, 0, 0]}); },
  salamR: function(f){ return C.withPose(P.tawarruk(f), {hd: [0.05, -1.15, 0], gR: "thigh", hR: {f: [0.08, -0.3, 1], n: [0, -1, -0.3]}, wR: [-0.09, 0.36, 0.2]}); },
  salamL: function(f){ return C.withPose(P.tawarruk(f), {hd: [0.05, 1.15, 0], gR: "thigh", hR: {f: [0.08, -0.3, 1], n: [0, -1, -0.3]}, wR: [-0.09, 0.36, 0.2]}); }
};
// points that must touch the floor (shown as gold marks)
var CONTACT = {
  sujud: function(fig){ return [fig.headAt([0, 0.075, 0.12]), fig.at("hand", "L", [0, -0.06, 0.02]), fig.at("hand", "R", [0, -0.06, 0.02]), fig.at("foot", "L", [0, -0.12, 0.18]), fig.at("foot", "R", [0, -0.12, 0.18]), kneeAt(fig, "L"), kneeAt(fig, "R")]; } };
function kneeAt(fig, s){ var k = fig.bones["knee" + s]; k.updateMatrixWorld(true); return k.localToWorld(new T.Vector3(0, -0.02, 0.07)); }

// ---------------- the steps (one rakaat, then the sittings and salam). Readings index BACAAN_SOLAT (content.js) ----------------
// k: keyframes [pose, seconds]; loop: index of the keyframe the loop goes back to; cam: [position, look-at]; mark: contact points
function R(l, u){ return {l: l, u: u}; }
var SH = "https://sunnah.com/";
var STEPS = [
 {id: "niat", t: ["Berdiri dan niat", "Stand and intend"], k: [["berdiri", 0.8]], cam: [[1.4, 1.45, 3.1], [0, 0.9, 0.3]], rd: [0],
  how: [["Berdiri tegak menghadap kiblat (Kaabah).", "Stand upright facing the qibla (the Kaabah)."], ["Kedua kaki selari, jarak lebih kurang sejengkal; jari kaki menghala ke kiblat.", "Feet parallel, about a hand-span apart, toes toward the qibla."], ["Pandangan ke tempat sujud.", "Eyes on the place of sujud."], ["Niat di dalam hati, bersama takbiratul ihram.", "The intention is in the heart, together with the opening takbir."]],
  ref: [R("Al-Quran 2:144", "https://quran.com/2/144"), R("Sahih al-Bukhari 1", SH + "bukhari:1")]},
 {id: "takbir", t: ["Takbiratul ihram", "Opening takbir"], k: [["berdiri", 0.5], ["takbir", 1.0]], cam: [[0.55, 1.6, 1.25], [0, 1.45, 0.1]], rd: [1],
  how: [["Angkat kedua tangan, tapak tangan menghadap kiblat.", "Raise both hands, palms facing the qibla."], ["Tapak tangan separas bahu, hujung jari separas atas telinga, ibu jari dekat cuping telinga (mazhab Syafi'i).", "Palms level with the shoulders, fingertips level with the tops of the ears, thumbs by the earlobes (Shafi'i)."], ["Jari-jari lurus dan sedikit renggang.", "Fingers straight and slightly apart."], ["Sebut Allahu Akbar ketika mengangkat tangan.", "Say Allahu Akbar as the hands rise."]],
  ref: [R("Sahih al-Bukhari 735", SH + "bukhari:735"), R("Sahih al-Bukhari 738", SH + "bukhari:738"), R("Sahih Muslim 391 (Malik bin al-Huwairith)", SH + "muslim:391b")]},
 {id: "qiyam", t: ["Qiyam: bersedekap", "Standing: hands folded"], k: [["takbir", 0.3], ["qiyam", 1.1]], cam: [[0.75, 1.3, 0.85], [0.02, 1.08, 0.18]], rd: [2, 3, "amin", 4],
  how: [["Turunkan tangan dan letak tapak tangan kanan di atas belakang tangan kiri, pergelangan dan lengan kiri.", "Lower the hands and place the right palm over the back of the left hand, wrist and forearm."], ["Tangan kanan memegang pergelangan tangan kiri.", "The right hand holds the left wrist."], ["Letak di bawah dada, di atas pusat (mazhab Syafi'i).", "Place them below the chest and above the navel (Shafi'i)."], ["Baca doa iftitah, Al-Fatihah, Amin, kemudian surah.", "Recite the opening doa, Al-Fatihah, Amin, then a surah."]],
  ref: [R("Sunan Abi Dawud 727 (Wa'il bin Hujr)", SH + "abudawud:727"), R("Sunan an-Nasa'i 889", SH + "nasai:889"), R("Sahih Muslim 401", SH + "muslim:401"), R("Sahih al-Bukhari 740", SH + "bukhari:740")]},
 {id: "rukuk", t: ["Rukuk", "Bowing (rukuk)"], k: [["qiyam", 0.2], ["takbir", 0.8], ["rukuk", 1.2]], cam: [[2.9, 1.0, 0.25], [0, 0.82, 0.15]], rd: ["ak", 5],
  how: [["Angkat tangan sambil bertakbir, kemudian tunduk.", "Raise the hands with the takbir, then bow."], ["Belakang lurus dan rata; kepala selari dengan belakang, tidak diangkat dan tidak ditundukkan.", "Back straight and level; the head in line with it, neither raised nor lowered."], ["Lutut lurus; tapak tangan memegang lutut dengan jari direnggangkan.", "Knees straight; the palms hold the knees with the fingers spread."], ["Siku dijauhkan dari rusuk (bagi lelaki). Tuma'ninah.", "Elbows held away from the sides (for men). Be still (tuma'ninah)."]],
  ref: [R("Sahih al-Bukhari 828 (Abu Humaid)", SH + "bukhari:828"), R("Sahih Muslim 498", SH + "muslim:498"), R("Sahih al-Bukhari 735", SH + "bukhari:735")]},
 {id: "iktidal", t: ["Iktidal", "Rising (iktidal)"], k: [["rukuk", 0.3], ["takbir", 1.0], ["iktidal", 1.0]], cam: [[2.3, 1.4, 1.7], [0, 0.95, 0.1]], rd: [6],
  how: [["Bangun sambil mengangkat tangan dan membaca Sami'allahu liman hamidah.", "Rise, raising the hands, saying Sami'allahu liman hamidah."], ["Berdiri tegak sehingga setiap tulang kembali ke tempatnya; tangan diturunkan ke sisi.", "Stand straight until every bone is back in place; the hands go down to the sides."], ["Tuma'ninah.", "Be still (tuma'ninah)."]],
  ref: [R("Sahih al-Bukhari 735", SH + "bukhari:735"), R("Sahih al-Bukhari 828", SH + "bukhari:828"), R("Sahih Muslim 476", SH + "muslim:476")]},
 {id: "qunut", sub: true, t: ["Qunut (Subuh)", "Qunut (Subuh)"], k: [["iktidal", 0.3], ["doa", 1.0]], cam: [[1.0, 1.4, 1.75], [0, 1.1, 0.2]], rd: [9],
  how: [["Pada rakaat kedua Subuh, selepas iktidal (mazhab Syafi'i).", "In the second rakaat of Subuh, after rising from rukuk (Shafi'i)."], ["Angkat kedua tangan separas dada, tapak tangan ke langit.", "Raise both hands to chest level, palms toward the sky."]],
  ref: [R("Sunan Abi Dawud 1425", SH + "abudawud:1425"), R("Jami' at-Tirmidhi 464", SH + "tirmidhi:464")]},
 {id: "sujud", t: ["Sujud", "Prostration (sujud)"], k: [["iktidal", 0.3], ["turun", 0.9], ["sujud", 1.0]], cam: [[1.75, 0.65, 1.35], [0, 0.2, 0.4]], mark: "sujud", rd: ["ak", 7],
  how: [["Turun sambil bertakbir; lutut dahulu, kemudian tangan.", "Go down with the takbir; knees first, then the hands."], ["Tujuh anggota di lantai: dahi bersama hidung, dua tapak tangan, dua lutut dan hujung jari kedua kaki.", "Seven parts on the floor: forehead with the nose, both palms, both knees and the toes of both feet."], ["Tapak tangan separas bahu, jari rapat menghala kiblat.", "Palms level with the shoulders, fingers together toward the qibla."], ["Siku diangkat dan dijauhkan dari rusuk, perut dijauhkan dari paha (lelaki); hujung jari kaki menghala kiblat.", "Elbows raised and away from the sides, belly away from the thighs (men); toes pointing to the qibla."], ["Tuma'ninah.", "Be still (tuma'ninah)."]],
  ref: [R("Sahih al-Bukhari 812", SH + "bukhari:812"), R("Sahih Muslim 494", SH + "muslim:494"), R("Sahih al-Bukhari 828", SH + "bukhari:828")]},
 {id: "duduk", t: ["Duduk antara dua sujud", "Sitting between the two sujud"], k: [["sujud", 0.3], ["duduk", 1.2]], cam: [[1.5, 0.95, -0.95], [0, 0.32, 0.1]], rd: ["ak", 8],
  how: [["Bangun dari sujud sambil bertakbir.", "Rise from sujud with the takbir."], ["Duduk iftirasy: duduk di atas kaki kiri yang dihamparkan; kaki kanan ditegakkan dengan jari kaki dilipat menghala kiblat.", "Sit iftirash: on the left foot laid flat; the right foot upright with its toes bent toward the qibla."], ["Tapak tangan di atas paha, hujung jari di lutut menghala kiblat.", "Palms on the thighs, fingertips at the knees toward the qibla."], ["Tuma'ninah.", "Be still (tuma'ninah)."]],
  ref: [R("Sahih Muslim 498 ('Aisyah)", SH + "muslim:498"), R("Sahih al-Bukhari 828", SH + "bukhari:828")]},
 {id: "sujud2", t: ["Sujud kedua", "Second sujud"], k: [["duduk", 0.3], ["sujud", 1.1]], cam: [[0.75, 0.55, 1.55], [0, 0.08, 0.5]], mark: "sujud", rd: ["ak", 7],
  how: [["Sujud kali kedua seperti yang pertama, sambil bertakbir.", "Prostrate a second time like the first, with the takbir."], ["Dahi dan hidung, dua tapak tangan, dua lutut dan hujung jari kaki di lantai.", "Forehead and nose, both palms, both knees and the toes on the floor."]],
  ref: [R("Sahih al-Bukhari 812", SH + "bukhari:812")]},
 {id: "bangun", t: ["Bangun ke rakaat seterusnya", "Rise for the next rakaat"], k: [["sujud", 0.3], ["duduk", 0.9], ["turun", 0.8], ["berdiri", 1.0]], cam: [[2.3, 1.2, 1.4], [0, 0.65, 0.2]], rd: ["ak"],
  how: [["Duduk sebentar (duduk istirahah), kemudian bangun bertumpu pada tangan.", "Sit briefly (the rest sitting), then rise, pushing on the hands."], ["Ulang rakaat dari Al-Fatihah.", "Repeat the rakaat from Al-Fatihah."]],
  ref: [R("Sahih al-Bukhari 823", SH + "bukhari:823")]},
 {id: "tahiyat", t: ["Tahiyat awal", "First tashahhud"], k: [["duduk", 0.6], ["tahiyat", 1.0], ["tahiyatUp", 0.9], ["tahiyatUp", 1.4], ["tahiyat", 0.9]], loop: 1, cam: [[-0.55, 0.62, 0.78], [-0.08, 0.38, 0.18]], rd: [10],
  how: [["Duduk iftirasy selepas rakaat kedua (solat 3 dan 4 rakaat).", "Sit iftirash after the second rakaat (3 and 4 rakaat prayers)."], ["Tangan kiri di atas paha kiri, jari rapat menghala kiblat, hujung jari di lutut.", "Left hand on the left thigh, fingers together toward the qibla, tips at the knee."], ["Tangan kanan menggenggam jari tengah, manis dan kelingking; ibu jari diletak di tepi jari telunjuk (bentuk \"53\").", "The right hand closes the middle, ring and little fingers; the thumb rests against the side of the index (the \"53\" shape)."], ["Angkat jari telunjuk ketika sampai \"illallah\", tanpa menggerak-gerakkannya; pandangan ke jari telunjuk.", "Raise the index finger at \"illallah\", without moving it about; eyes on the index finger."]],
  ref: [R("Sahih Muslim 580 (Ibn 'Umar)", SH + "muslim:580b"), R("Sahih Muslim 579 (Ibn az-Zubair)", SH + "muslim:579"), R("Sahih Muslim 498", SH + "muslim:498")]},
 {id: "akhir", t: ["Tahiyat akhir", "Final tashahhud"], k: [["duduk", 0.5], ["tawarruk", 1.2], ["tawarrukUp", 0.9], ["tawarrukUp", 1.4], ["tawarruk", 0.9]], loop: 1, cam: [[0.95, 0.8, 1.35], [0.0, 0.3, 0.05]], rd: [10, 11, 12],
  how: [["Duduk tawarruk pada rakaat terakhir: keluarkan kaki kiri ke kanan di bawah betis kanan, punggung kiri di lantai.", "Sit tawarruk in the last rakaat: bring the left foot out to the right under the right shin, the left hip on the floor."], ["Kaki kanan ditegakkan, jari kaki menghala kiblat.", "The right foot stays upright, toes toward the qibla."], ["Tangan seperti tahiyat awal; angkat telunjuk pada \"illallah\".", "Hands as in the first tashahhud; raise the index finger at \"illallah\"."], ["Baca tahiyat, selawat Ibrahimiyah, kemudian doa sebelum salam.", "Recite the tashahhud, the Ibrahimi salawat, then the doa before salam."]],
  ref: [R("Sahih al-Bukhari 828 (Abu Humaid)", SH + "bukhari:828"), R("Sahih Muslim 405", SH + "muslim:405"), R("Sahih Muslim 588", SH + "muslim:588")]},
 {id: "salam", t: ["Salam", "Salam"], k: [["tawarruk", 0.5], ["salamR", 1.1], ["salamR", 0.9], ["tawarruk", 0.8], ["salamL", 1.1], ["salamL", 0.9], ["tawarruk", 0.8]], loop: 1, cam: [[0.0, 1.25, 1.3], [0, 0.98, 0.1]], rd: [13],
  how: [["Toleh ke kanan sehingga pipi kanan kelihatan dari belakang, dan beri salam. Salam pertama ialah rukun.", "Turn to the right until the right cheek can be seen from behind, and give salam. The first salam is obligatory."], ["Kemudian toleh ke kiri dan beri salam.", "Then turn to the left and give salam."]],
  ref: [R("Sahih Muslim 582", SH + "muslim:582"), R("Sunan Abi Dawud 996", SH + "abudawud:996")]}];
// extra readings that are not separate BACAAN_SOLAT items
var XR = {ak: {t: ["Takbir intiqal", "Takbir of moving"], ar: "اللَّهُ أَكْبَرُ", rm: "Allahu akbar", ms: "Allah Maha Besar (setiap kali berpindah rukun)", en: "Allah is the Greatest (at each change of posture)"},
  amin: {t: ["Selepas Al-Fatihah", "After Al-Fatihah"], ar: "آمِين", rm: "Amin", ms: "Perkenankanlah", en: "Accept (our prayer)"}};
// a Rumi reading aid for each BACAAN_SOLAT item (follow the Arabic)
var RUMI = ["Usolli fardhaz-zuhri arba'a raka'atin mustaqbilal-qiblati adaa-an lillahi ta'ala", "Allahu akbar",
 "Allahu akbar kabira, walhamdu lillahi kathira, wa subhanallahi bukratan wa asila. Inni wajjahtu wajhiya lillazi fataras-samawati wal-ardha hanifan musliman wa ma ana minal-musyrikin. Inna solati wa nusuki wa mahyaya wa mamati lillahi rabbil-'alamin, la syarika lah, wa bizalika umirtu wa ana minal-muslimin",
 "Bismillahir-rahmanir-rahim. Alhamdu lillahi rabbil-'alamin. Ar-rahmanir-rahim. Maliki yaumid-din. Iyyaka na'budu wa iyyaka nasta'in. Ihdinas-siratal-mustaqim. Siratal-lazina an'amta 'alaihim, ghairil-maghdhubi 'alaihim wa ladh-dhaallin",
 "Qul huwallahu ahad. Allahus-samad. Lam yalid wa lam yulad. Wa lam yakul-lahu kufuwan ahad", "Subhana rabbiyal-'azimi wa bihamdih",
 "Sami'allahu liman hamidah. Rabbana lakal-hamdu mil-us-samawati wa mil-ul-ardhi wa mil-u ma syi'ta min syai-in ba'd", "Subhana rabbiyal-a'la wa bihamdih",
 "Rabbighfirli warhamni wajburni warfa'ni warzuqni wahdini wa 'afini wa'fu 'anni",
 "Allahummahdini fiman hadait, wa 'afini fiman 'afait, wa tawallani fiman tawallait, wa barik li fima a'tait, wa qini syarra ma qadhait, fa innaka taqdhi wa la yuqdha 'alaik, wa innahu la yazillu man walait, wa la ya'izzu man 'adait, tabarakta rabbana wa ta'alait",
 "At-tahiyyatul-mubarakatus-solawatut-tayyibatu lillah. As-salamu 'alaika ayyuhan-nabiyyu wa rahmatullahi wa barakatuh. As-salamu 'alaina wa 'ala 'ibadillahis-solihin. Asyhadu an la ilaha illallah, wa asyhadu anna Muhammadar-rasulullah. Allahumma solli 'ala Muhammad",
 "Allahumma solli 'ala Muhammadin wa 'ala ali Muhammad, kama sollaita 'ala Ibrahima wa 'ala ali Ibrahim, wa barik 'ala Muhammadin wa 'ala ali Muhammad, kama barakta 'ala Ibrahima wa 'ala ali Ibrahim, fil-'alamina innaka hamidum majid",
 "Allahumma inni a'uzu bika min 'azabi jahannam, wa min 'azabil-qabr, wa min fitnatil-mahya wal-mamat, wa min syarri fitnatil-masihid-dajjal", "Assalamu 'alaikum wa rahmatullah"];
return {scene: scene, P: P, CONTACT: CONTACT, STEPS: STEPS, XR: XR, RUMI: RUMI};
})();
