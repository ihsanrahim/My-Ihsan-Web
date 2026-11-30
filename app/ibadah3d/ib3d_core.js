/* My Ihsan 0.8.11: Ibadah 3D core (solat and wudhu guides). Three.js r159 (hajj/three.min.js), primitives only, ES5.
   Uses the Move › Cardio figure (fit/fit3d.js, Fit3D.figure) without its grouped hands and shoes, and adds:
   - jointed hands: palm, 4 fingers × 3 segments, a 3-segment thumb and nails, posed by curl / spread / thumb values;
   - bare feet with 5 toes that bend at the ball of the foot (sujud: toes bent toward the qibla);
   - two-bone IK for arms and legs, so every pose places the wrists, ankles, palms and toes exactly where they belong.
   A pose is plain data in figure space (+z = qibla, +x = the figure's left, y up, floor y = 0):
   {root:[x,y,z], rr:[rx,ry,rz], sp:[x,y,z], hd:[x,y,z], wL/wR:[wrist], eL/eR:[elbow pole], hL/hR:{f:[finger dir], n:[palm normal]},
    aL/aR:[ankle], kL/kR:[knee pole], ftL/ftR:{f:[toe dir], u:[top of foot]}, gL/gR:[hand shape], toeL/toeR: toe bend, drL/drR: garment drape}.
   Faceless figure, no drawings of any prophet, angel or companion. */
window.Ib3D = (function(){
"use strict";
var T = THREE, PI = Math.PI;
function V(x, y, z){ return new T.Vector3(x || 0, y || 0, z || 0); }
function va(a){ return V(a[0], a[1], a[2]); }
function clamp(x, a, b){ return Math.max(a, Math.min(b, x)); }
function lerp(a, b, t){ return a + (b - a) * t; }
function ease(t){ t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

// ---------------- hands ----------------
// local frame of a hand (child of the hand bone, origin at the wrist): fingers along -y, palm faces +z, thumb on the +x*s side
var FING = [[0.0255, -0.097, [0.044, 0.026, 0.021], 0.0095], [0.0083, -0.101, [0.048, 0.029, 0.022], 0.0098],
  [-0.0092, -0.098, [0.045, 0.027, 0.021], 0.0093], [-0.0255, -0.089, [0.035, 0.021, 0.018], 0.0083]];
var SHAPE = {   // c: curl of [mcp, pip, dip] per finger (index, middle, ring, little), s: spread per finger, t: thumb [abduct, oppose, c1, c2, c3]
  relax: {c: [[0.25, 0.35, 0.2], [0.3, 0.4, 0.22], [0.34, 0.45, 0.25], [0.38, 0.5, 0.28]], s: [0.06, 0.01, -0.04, -0.09], t: [0.45, 0.25, 0.15, 0.2, 0.15]},
  flat: {c: [[0.02, 0.04, 0.03], [0.02, 0.04, 0.03], [0.02, 0.04, 0.03], [0.03, 0.05, 0.03]], s: [0.015, 0, -0.015, -0.03], t: [0.12, 0.05, 0.05, 0.05, 0.05]},
  open: {c: [[0.04, 0.06, 0.04], [0.04, 0.06, 0.04], [0.05, 0.07, 0.04], [0.06, 0.08, 0.05]], s: [0.07, 0.02, -0.05, -0.11], t: [0.12, 0.0, 0.05, 0.08, 0.05]},
  grip: {c: [[0.45, 0.45, 0.25], [0.45, 0.48, 0.25], [0.45, 0.5, 0.28], [0.45, 0.5, 0.3]], s: [0.13, 0.03, -0.08, -0.17], t: [0.55, 0.4, 0.2, 0.3, 0.25]},
  thigh: {c: [[0.12, 0.14, 0.08], [0.12, 0.14, 0.08], [0.13, 0.16, 0.09], [0.15, 0.18, 0.1]], s: [0.05, 0.01, -0.03, -0.07], t: [0.3, 0.1, 0.08, 0.12, 0.1]},
  // tashahhud (Shafi'i, "53"): middle, ring and little fingers closed, the index free, the thumb's tip against the side of the index at its base
  t53: {c: [[0.25, 0.2, 0.12], [1.45, 1.6, 0.9], [1.5, 1.62, 0.9], [1.5, 1.6, 0.9]], s: [0.02, 0, -0.04, -0.08], t: [0.18, 0.6, 0.45, 0.35, 0.25]},
  t53up: {c: [[-0.12, 0.04, 0.03], [1.45, 1.6, 0.9], [1.5, 1.62, 0.9], [1.5, 1.6, 0.9]], s: [0.02, 0, -0.04, -0.08], t: [0.18, 0.6, 0.45, 0.35, 0.25]},
  wrap: {c: [[0.5, 0.55, 0.3], [0.48, 0.55, 0.3], [0.5, 0.58, 0.32], [0.55, 0.6, 0.35]], s: [0.02, 0, -0.03, -0.06], t: [0.6, 0.7, 0.35, 0.4, 0.3]},
  under: {c: [[0.18, 0.2, 0.12], [0.18, 0.22, 0.12], [0.2, 0.24, 0.14], [0.22, 0.26, 0.15]], s: [0.02, 0, -0.03, -0.05], t: [0.25, 0.15, 0.1, 0.15, 0.1]},
  cup: {c: [[0.32, 0.4, 0.3], [0.3, 0.4, 0.3], [0.32, 0.42, 0.3], [0.36, 0.45, 0.32]], s: [0, 0, 0, 0], t: [0.08, 0.35, 0.3, 0.3, 0.2]},
  wipe: {c: [[0.08, 0.12, 0.08], [0.06, 0.1, 0.07], [0.08, 0.12, 0.08], [0.1, 0.14, 0.1]], s: [0.0, 0, 0, -0.02], t: [0.35, 0.15, 0.1, 0.12, 0.1]},
  ear: {c: [[0.35, 0.55, 0.45], [1.3, 1.5, 0.9], [1.35, 1.5, 0.9], [1.4, 1.5, 0.9]], s: [0.05, 0, -0.03, -0.06], t: [0.9, 0.0, -0.05, 0.05, 0.05]},
  spread: {c: [[0.1, 0.12, 0.08], [0.1, 0.12, 0.08], [0.1, 0.12, 0.08], [0.12, 0.14, 0.1]], s: [0.22, 0.06, -0.12, -0.26], t: [0.6, 0.1, 0.05, 0.1, 0.05]},
  pinky: {c: [[1.3, 1.4, 0.8], [1.3, 1.45, 0.85], [1.35, 1.45, 0.85], [0.05, 0.08, 0.05]], s: [0, 0, 0, -0.08], t: [0.2, 0.7, 0.4, 0.4, 0.3]}};
function shapeOf(g){ return typeof g === "string" ? (SHAPE[g] || SHAPE.relax) : (g || SHAPE.relax); }
function mixShape(a, b, t){ a = shapeOf(a); b = shapeOf(b); var o = {c: [], s: [], t: []};
  for(var i = 0; i < 4; i++){ o.c.push([lerp(a.c[i][0], b.c[i][0], t), lerp(a.c[i][1], b.c[i][1], t), lerp(a.c[i][2], b.c[i][2], t)]); o.s.push(lerp(a.s[i], b.s[i], t)); }
  for(var k = 0; k < 5; k++) o.t.push(lerp(a.t[k], b.t[k], t)); return o; }
function capsule(L, r, mat){ var g = new T.CapsuleGeometry(r, Math.max(0.001, L - 2 * r), 4, 12); g.translate(0, -L / 2, 0); var m = new T.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m; }
function ellip(sx, sy, sz, mat, ws, hs){ var m = new T.Mesh(new T.SphereGeometry(1, ws || 20, hs || 14), mat); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; return m; }
function mkHand(s, mat, nailMat){ var g = new T.Group(), fingers = [];
  var palm = ellip(0.041, 0.056, 0.016, mat, 28, 18); palm.position.set(0, -0.053, 0.001); g.add(palm);
  var heel = ellip(0.018, 0.028, 0.013, mat); heel.position.set(s * 0.02, -0.036, 0.007); g.add(heel);    /* thenar (thumb mound) */
  var knk = ellip(0.038, 0.012, 0.014, mat); knk.position.set(0, -0.095, -0.002); g.add(knk);    /* knuckle line joining the fingers to the palm */
  var wr = ellip(0.03, 0.02, 0.019, mat); wr.position.set(0, -0.004, 0); g.add(wr);
  FING.forEach(function(f){ var base = new T.Group(); base.position.set(s * f[0], f[1], 0); g.add(base); var j = base, segs = [];
    f[2].forEach(function(L, k){ var jt = new T.Group(); if(k) jt.position.y = -f[2][k - 1]; j.add(jt); var r = f[3] * (1 - k * 0.1); jt.add(capsule(L + r * 0.6, r, mat));
      if(k === 2){ var nl = ellip(r * 0.72, L * 0.42, r * 0.25, nailMat, 10, 6); nl.position.set(0, -L * 0.62, -r * 0.78); jt.add(nl); }
      segs.push(jt); j = jt; });
    fingers.push({base: base, segs: segs}); });
  var tb = new T.Group(); tb.position.set(s * 0.03, -0.026, 0.011); g.add(tb); var tj = tb, tsegs = [];
  [0.04, 0.031, 0.027].forEach(function(L, k){ var jt = new T.Group(); if(k) jt.position.y = -[0.04, 0.031][k - 1]; tj.add(jt); var r = 0.0112 * (1 - k * 0.08); jt.add(capsule(L + r * 0.5, r, mat));
    if(k === 2){ var nl = ellip(r * 0.7, L * 0.38, r * 0.25, nailMat, 10, 6); nl.position.set(0, -L * 0.6, -r * 0.8); jt.add(nl); }
    tsegs.push(jt); tj = jt; });
  var H = {g: g, set: function(sh){ sh = shapeOf(sh);
    fingers.forEach(function(f, i){ f.base.rotation.set(0, 0, s * sh.s[i]); f.segs[0].rotation.x = -sh.c[i][0]; f.segs[1].rotation.x = -sh.c[i][1]; f.segs[2].rotation.x = -sh.c[i][2]; });
    // thumb: abduct swings it out to the thumb side, oppose turns it across the palm, then 3 curls
    tb.rotation.set(-0.35 - sh.t[1] * 0.6, s * sh.t[1] * 0.5, s * (0.25 + sh.t[0] * 0.9), "YXZ");
    tsegs[0].rotation.x = -sh.t[2]; tsegs[1].rotation.x = -sh.t[3]; tsegs[2].rotation.x = -sh.t[4]; }};
  g.scale.setScalar(1.18); H.set("relax"); return H; }

// ---------------- feet ----------------
// local frame of a foot (child of the foot bone, origin at the ankle, 0.12 above the floor when standing): toes +z, sole -y; medial side is -x*s
function mkFoot(s, mat, nailMat){ var g = new T.Group();
  var body = ellip(0.044, 0.042, 0.1, mat); body.position.set(-s * 0.004, -0.072, 0.048); g.add(body);
  var arch = ellip(0.036, 0.03, 0.07, mat); arch.position.set(-s * 0.01, -0.05, 0.03); g.add(arch);
  var heel = ellip(0.036, 0.04, 0.042, mat); heel.position.set(0, -0.08, -0.032); g.add(heel);
  var ank = ellip(0.036, 0.04, 0.038, mat); ank.position.set(0, -0.012, 0); g.add(ank);
  var toes = new T.Group(); toes.position.set(-s * 0.002, -0.104, 0.138); g.add(toes);
  [[-0.024, 0.046, 0.0128], [-0.004, 0.036, 0.0094], [0.011, 0.031, 0.0088], [0.024, 0.027, 0.0082], [0.035, 0.022, 0.0076]].forEach(function(t, i){
    var tg = new T.Group(); tg.position.set(s * t[0], 0.006 - i * 0.0012, -i * 0.006); tg.rotation.x = -PI / 2; tg.rotation.z = -s * (i - 1.5) * 0.04; toes.add(tg);
    tg.add(capsule(t[1], t[2], mat)); var nl = ellip(t[2] * 0.7, t[1] * 0.25, t[2] * 0.25, nailMat, 10, 6); nl.position.set(0, -t[1] * 0.72, t[2] * 0.78); tg.add(nl); });
  var F = {g: g, toes: toes, set: function(bend){ toes.rotation.x = -(bend || 0); }};
  return F; }

// ---------------- figure ----------------
var _q = new T.Quaternion(), _qp = new T.Quaternion(), _m = new T.Matrix4(), _v = new T.Vector3();
function basisQ(x, y, z){ _m.makeBasis(x, y, z); return new T.Quaternion().setFromRotationMatrix(_m); }
function setWorldQ(bone, qw){ bone.parent.updateMatrixWorld(true); bone.parent.getWorldQuaternion(_qp); bone.quaternion.copy(_qp.invert().multiply(qw)); bone.updateMatrixWorld(true); }
function handQ(f, n){ var y = va(f).normalize().negate(), z = va(n); z.addScaledVector(y, -z.dot(y)).normalize(); var x = new T.Vector3().crossVectors(y, z); return basisQ(x, y, z); }
function footQ(f, u){ var z = va(f).normalize(), y = va(u); y.addScaledVector(z, -y.dot(z)).normalize(); var x = new T.Vector3().crossVectors(y, z); return basisQ(x, y, z); }
function Figure(sex, col){
  var fem = sex === "f", F = Fit3D.figure(sex, col, {hands: false, bare: true, skirt: fem, hem: fem ? 0 : 0.92}), b = F.ch.bones, pal = Fit3D.palOf(sex, col);
  F.ch.mesh.castShadow = true; F.ch.mesh.receiveShadow = true; if(F.cap) F.cap.traverse(function(o){ if(o.isMesh) o.castShadow = true; });
  var skin = new T.MeshStandardMaterial({color: new T.Color(pal.skin), roughness: 0.58, metalness: 0}), nail = new T.MeshStandardMaterial({color: new T.Color(pal.skin).lerp(new T.Color("#f4d9cf"), 0.55), roughness: 0.35});
  var sock = fem ? new T.MeshStandardMaterial({color: new T.Color("#f3f0ea"), roughness: 0.95}) : skin;
  var hand = {L: mkHand(1, skin, nail), R: mkHand(-1, skin, nail)}, foot = {L: mkFoot(1, sock, fem ? sock : nail), R: mkFoot(-1, sock, fem ? sock : nail)};
  b.handL.add(hand.L.g); b.handR.add(hand.R.g); b.footL.add(foot.L.g); b.footR.add(foot.R.g);
  var len = {arm: b.elbowL.position.length(), fore: b.handL.position.length(), thigh: b.kneeL.position.length(), shin: b.footL.position.length()};
  function limb(top, mid, end, tgt, pole, leg, endQ){
    top.updateMatrixWorld(true); var S = top.getWorldPosition(new T.Vector3()), a = leg ? len.thigh : len.arm, c = leg ? len.shin : len.fore;
    var d = tgt.clone().sub(S), dn = d.clone().normalize(), dist = clamp(d.length(), Math.abs(a - c) + 0.002, a + c - 0.002); err.push(Math.abs(d.length() - dist));   /* how far the limb falls short of its target (tests) */
    var W = S.clone().addScaledVector(dn, dist), cosA = (a * a + dist * dist - c * c) / (2 * a * dist), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    var pp = pole.clone().sub(S); pp.addScaledVector(dn, -pp.dot(dn)); if(pp.lengthSq() < 1e-9) pp.set(0, 0, 1); pp.normalize();
    var E = S.clone().addScaledVector(dn, a * cosA).addScaledVector(pp, a * sinA);
    var y = S.clone().sub(E).normalize(), fw = W.clone().sub(E), z = fw.clone().addScaledVector(y, -fw.dot(y));
    if(z.lengthSq() < 1e-8) z = pp.clone().negate().addScaledVector(y, pp.dot(y)); z.normalize(); if(leg) z.negate();
    var x = new T.Vector3().crossVectors(y, z); setWorldQ(top, basisQ(x, y, z));
    var y2 = E.clone().sub(W).normalize(), z2 = new T.Vector3().crossVectors(x, y2).normalize(), x2 = new T.Vector3().crossVectors(y2, z2);
    setWorldQ(mid, basisQ(x2, y2, z2)); if(endQ) setWorldQ(end, endQ); }
  var err = [];
  function pose(P){ err.length = 0;
    b.hip.position.set(P.root[0], P.root[1], P.root[2]); b.hip.rotation.set(P.rr[0], P.rr[1], P.rr[2], "YXZ");
    b.spine.rotation.set(P.sp[0], P.sp[1], P.sp[2], "YXZ"); b.head.rotation.set(P.hd[0], P.hd[1], P.hd[2], "YXZ"); F.spin.updateMatrixWorld(true);
    limb(b.armL, b.elbowL, b.handL, va(P.wL), va(P.eL), false, handQ(P.hL.f, P.hL.n));
    limb(b.armR, b.elbowR, b.handR, va(P.wR), va(P.eR), false, handQ(P.hR.f, P.hR.n));
    limb(b.legL, b.kneeL, b.footL, va(P.aL), va(P.kL), true, footQ(P.ftL.f, P.ftL.u));
    limb(b.legR, b.kneeR, b.footR, va(P.aR), va(P.kR), true, footQ(P.ftR.f, P.ftR.u));
    hand.L.set(P.gL); hand.R.set(P.gR); foot.L.set(P.toeL); foot.R.set(P.toeR);
    try{ F.ch.deformGarment(0, 0); }catch(e){}   /* the skirt weights (fit3d {skirt:true}) drape the garment instead */ }
  // world position of a point on a hand or foot (for water, contact marks and the camera)
  function at(part, side, p){ var o = (part === "hand" ? hand : foot)[side].g; o.updateMatrixWorld(true); return o.localToWorld(va(p || [0, 0, 0])); }
  function headAt(p){ b.head.updateMatrixWorld(true); return b.head.localToWorld(va(p || [0, 0.16, 0.06])); }
  return {g: F.spin, F: F, fem: fem, pose: pose, reach: function(){ return err.slice(); }, at: at, headAt: headAt, bones: b,
    dispose: function(){ try{ F.ch.dispose(); }catch(e){} F.spin.traverse(function(o){ if(o.geometry) o.geometry.dispose(); }); skin.dispose(); nail.dispose(); if(sock !== skin) sock.dispose(); }};
}
// pose blending: numbers and arrays lerp, hand shapes mix, objects recurse
function mixPose(A, B, t){ if(t <= 0) return A; if(t >= 1) return B; var o = {}, k;
  for(k in B){ var a = A[k], b = B[k];
    if(a == null){ o[k] = b; continue; }
    if(k === "gL" || k === "gR") o[k] = mixShape(a, b, t);
    else if(typeof b === "number") o[k] = lerp(a, b, t);
    else if(Array.isArray(b)) o[k] = b.map(function(x, i){ return lerp(a[i], x, t); });
    else if(typeof b === "object") o[k] = mixPose(a, b, t);
    else o[k] = t < 0.5 ? a : b; }
  return o; }
function withPose(base, over){ var o = {}, k; for(k in base) o[k] = base[k]; for(k in over) o[k] = over[k]; return o; }

// ---------------- stage: renderer, lights, camera that flies to each step, drag to look around ----------------
function Stage(box, o){ o = o || {};
  var W = box.clientWidth || 360, H = box.clientHeight || 420, rnd;
  try{ rnd = new T.WebGLRenderer({antialias: true, alpha: false, powerPreference: "high-performance"}); }catch(e){ return null; }
  rnd.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); rnd.setSize(W, H); rnd.shadowMap.enabled = true; rnd.shadowMap.type = T.PCFSoftShadowMap;
  rnd.outputColorSpace = T.SRGBColorSpace; rnd.toneMapping = T.ACESFilmicToneMapping; rnd.toneMappingExposure = o.exposure || 1.05;
  var cv = rnd.domElement; cv.dataset.ib3d = "off"; cv.style.display = "block"; cv.style.touchAction = "none"; box.appendChild(cv);
  var sc = new T.Scene(), cam = new T.PerspectiveCamera(o.fov || 38, W / H, 0.02, 80);
  var camP = V(0, 1.6, 3.4), camL = V(0, 0.9, 0), toP = camP.clone(), toL = camL.clone(), orb = {yaw: 0, pitch: 0, zoom: 1, ty: 0, tp: 0}, dead = false, cbs = [];
  function fly(p, l, now){ toP.copy(va(p)); toL.copy(va(l)); orb.ty = 0; orb.tp = 0; orb.tz = 1; if(now){ camP.copy(toP); camL.copy(toL); orb.yaw = 0; orb.pitch = 0; orb.zoom = 1; } }
  var last = performance.now();
  function frame(){ if(dead) return; if(!document.body.contains(cv)){ dispose(); return; } requestAnimationFrame(frame); if(document.hidden) return;
    var now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    var k = 1 - Math.pow(0.02, dt); camP.lerp(toP, k); camL.lerp(toL, k);
    orb.yaw += (orb.ty - orb.yaw) * k; orb.pitch += (orb.tp - orb.pitch) * k; orb.zoom += ((orb.tz || 1) - orb.zoom) * k;
    var off = camP.clone().sub(camL), r = off.length() * orb.zoom, az = Math.atan2(off.x, off.z) + orb.yaw, el = clamp(Math.asin(clamp(off.y / Math.max(r, 1e-6) * orb.zoom, -1, 1)) + orb.pitch, -0.2, 1.45);
    cam.position.set(camL.x + r * Math.cos(el) * Math.sin(az), camL.y + r * Math.sin(el), camL.z + r * Math.cos(el) * Math.cos(az)); cam.lookAt(camL);
    cbs.forEach(function(f){ try{ f(dt, now / 1000); }catch(e){ if(window.console) console.error(e); } }); rnd.render(sc, cam); }
  // drag to look around (comes back on the next step), pinch / wheel to zoom
  var down = null, pts = {}, pd0 = 0;
  cv.addEventListener("pointerdown", function(e){ pts[e.pointerId] = [e.clientX, e.clientY]; var ks = Object.keys(pts); if(ks.length === 2){ var a = pts[ks[0]], c = pts[ks[1]]; pd0 = Math.hypot(a[0] - c[0], a[1] - c[1]) / (orb.tz || 1); down = null; } else down = {x: e.clientX, y: e.clientY, yaw: orb.ty, p: orb.tp}; try{ cv.setPointerCapture(e.pointerId); }catch(er){} });
  cv.addEventListener("pointermove", function(e){ if(!pts[e.pointerId]) return; pts[e.pointerId] = [e.clientX, e.clientY]; var ks = Object.keys(pts);
    if(ks.length === 2 && pd0){ var a = pts[ks[0]], c = pts[ks[1]]; orb.tz = clamp(pd0 / Math.max(10, Math.hypot(a[0] - c[0], a[1] - c[1])), 0.45, 2.2); return; }
    if(down){ orb.ty = down.yaw - (e.clientX - down.x) * 0.008; orb.tp = clamp(down.p + (e.clientY - down.y) * 0.005, -0.6, 0.9); } });
  function up(e){ delete pts[e.pointerId]; if(Object.keys(pts).length < 2) pd0 = 0; if(!Object.keys(pts).length) down = null; }
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", function(e){ e.preventDefault(); orb.tz = clamp((orb.tz || 1) * (e.deltaY > 0 ? 1.1 : 0.9), 0.45, 2.2); }, {passive: false});
  var ro = window.ResizeObserver ? new ResizeObserver(function(){ var w = box.clientWidth, h = box.clientHeight; if(w > 10 && h > 10){ rnd.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); } }) : null; if(ro) ro.observe(box);
  function dispose(){ if(dead) return; dead = true; if(ro) ro.disconnect(); cbs.length = 0;
    sc.traverse(function(x){ if(x.geometry) x.geometry.dispose(); if(x.material){ (Array.isArray(x.material) ? x.material : [x.material]).forEach(function(m){ ["map", "normalMap", "roughnessMap", "emissiveMap", "alphaMap"].forEach(function(t){ if(m[t]) m[t].dispose(); }); m.dispose(); }); } });
    try{ rnd.dispose(); rnd.forceContextLoss(); }catch(e){} if(cv.parentNode) cv.parentNode.removeChild(cv); }
  requestAnimationFrame(frame);
  return {sc: sc, cam: cam, rnd: rnd, cv: cv, fly: fly, onFrame: function(f){ cbs.push(f); }, dispose: dispose, look: function(){ orb.ty = 0; orb.tp = 0; orb.tz = 1; }}; }

// ---------------- canvas textures ----------------
function tex(w, h, draw, rep){ var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if(rep){ t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
// an eight-point star lattice (geometric only)
function starTile(cx, s, c1, c2, lw){ cx.strokeStyle = c1; cx.lineWidth = lw || 2; cx.beginPath(); cx.rect(s * 0.2, s * 0.2, s * 0.6, s * 0.6); cx.stroke();
  cx.save(); cx.translate(s / 2, s / 2); cx.rotate(PI / 4); cx.beginPath(); cx.rect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6); cx.stroke(); cx.restore();
  cx.fillStyle = c2; cx.beginPath(); cx.arc(s / 2, s / 2, s * 0.08, 0, PI * 2); cx.fill(); }
// soft round glow (contact marks, light pools)
function glowTex(col){ return tex(128, 128, function(cx){ var g = cx.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = g; cx.fillRect(0, 0, 128, 128); }); }
// gold contact marks for the parts that must touch the floor
function Marks(sc){ var t = glowTex("rgba(255,214,110,0.95)"), list = [], g = new T.Group(); sc.add(g);
  return {set: function(pts){ while(list.length < pts.length){ var m = new T.Mesh(new T.PlaneGeometry(0.16, 0.16), new T.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending})); m.rotation.x = -PI / 2; g.add(m); list.push(m); }
    list.forEach(function(m, i){ var p = pts[i]; m.visible = !!p; if(p){ m.position.set(p.x, 0.004, p.z); } }); },
    pulse: function(tt){ list.forEach(function(m){ m.material.opacity = 0.55 + 0.45 * Math.sin(tt * 4); }); }}; }

return {Figure: Figure, mixPose: mixPose, withPose: withPose, Stage: Stage, tex: tex, starTile: starTile, glowTex: glowTex, Marks: Marks, ease: ease, clamp: clamp, lerp: lerp, V: V, SHAPE: SHAPE};
})();
