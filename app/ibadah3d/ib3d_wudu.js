/* My Ihsan 0.8.11: Wudhu 3D: a tiled wudhu area with a brass tap over a floor channel, water that falls, stops on whatever is under it,
   splashes, drips from wet fingers, chin and elbows and ripples in the channel. The figure sits on a low stool facing the tap (+z).
   Ib3DWudu.scene(stage), .P (poses, built around anchors measured on the figure's own head), .STEPS, .frame (water every frame). */
window.Ib3DWudu = (function(){
"use strict";
var T = THREE, PI = Math.PI, C = Ib3D, V = C.V;
var TAP = V(0, 0.68, 0.62), FLOOR_Y = 0.012, A = null;   // A: anchors on the face measured from the figure (mouth, nose, forehead, ears, nape)
function mat(c, r, m){ return new T.MeshStandardMaterial({color: new T.Color(c), roughness: r == null ? 0.8 : r, metalness: m || 0}); }

// ---------------- the wudhu area ----------------
var W = null;   // water system
function scene(st){ var sc = st.sc, g = new T.Group(); sc.add(g); sc.background = new T.Color("#17201f"); sc.fog = new T.Fog("#17201f", 7, 16);
  // floor: small light stone tiles, a little glossy (wet)
  var fl = C.tex(512, 512, function(cx, w, h){ cx.fillStyle = "#cfc8b8"; cx.fillRect(0, 0, w, h); for(var y = 0; y < 8; y++) for(var x = 0; x < 8; x++){ var v = 196 + Math.floor(Math.random() * 24); cx.fillStyle = "rgb(" + v + "," + (v - 6) + "," + (v - 18) + ")"; cx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } }, [10, 10]);
  var floor = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshStandardMaterial({map: fl, roughness: 0.32, metalness: 0.05})); floor.rotation.x = -PI / 2; floor.receiveShadow = true; g.add(floor);
  // the channel under the taps, with shallow water and a brass grille line
  var ch = new T.Mesh(new T.BoxGeometry(8, 0.02, 0.3), mat("#9b958a", 0.4)); ch.position.set(0, 0.0, 0.64); g.add(ch);
  var chW = new T.Mesh(new T.PlaneGeometry(8, 0.26), new T.MeshStandardMaterial({color: new T.Color("#7fb3c4"), roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55})); chW.rotation.x = -PI / 2; chW.position.set(0, FLOOR_Y, 0.64); g.add(chW);
  // wall: zellige of eight-point stars in green and blue, a cream band and a marble ledge
  var zl = C.tex(512, 512, function(cx, w, h){ cx.fillStyle = "#e8efe9"; cx.fillRect(0, 0, w, h); for(var y = 0; y < 4; y++) for(var x = 0; x < 4; x++){ cx.save(); cx.translate(x * 128, y * 128);
      cx.fillStyle = (x + y) % 2 ? "#2f7d74" : "#2b5e86"; cx.beginPath(); for(var k = 0; k < 16; k++){ var a = k * PI / 8, r = k % 2 ? 30 : 58; cx.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } cx.closePath(); cx.fill();
      cx.strokeStyle = "rgba(255,255,255,.65)"; cx.lineWidth = 3; cx.stroke(); cx.restore(); } }, [8, 2]);
  var wall = new T.Mesh(new T.PlaneGeometry(10, 2.4), new T.MeshStandardMaterial({map: zl, roughness: 0.25, metalness: 0.05})); wall.position.set(0, 1.2, 2.4); wall.rotation.y = PI; wall.receiveShadow = true; g.add(wall);
  var up = new T.Mesh(new T.PlaneGeometry(10, 2), mat("#efe7d6", 0.9)); up.position.set(0, 3.4, 2.4); up.rotation.y = PI; g.add(up);
  var band = new T.Mesh(new T.BoxGeometry(10, 0.08, 0.06), mat("#efece6", 0.25)); band.position.set(0, 2.42, 2.38); g.add(band);
  [-1, 1].forEach(function(sx){ var sw = new T.Mesh(new T.PlaneGeometry(6, 2.4), new T.MeshStandardMaterial({map: zl, roughness: 0.25})); sw.position.set(sx * 3, 1.2, 0); sw.rotation.y = -sx * PI / 2; g.add(sw); });
  // a row of slim stone posts along the channel, each with a brass tap (the middle one runs), so nothing hides the hands and face
  var brass = mat("#c9a24e", 0.25, 0.85), stone = mat("#e9e4da", 0.35);
  [-2.4, -1.2, 0, 1.2, 2.4].forEach(function(x){ var tg = new T.Group(); tg.position.set(x, 0, 0); g.add(tg);
    var post = new T.Mesh(new T.BoxGeometry(0.11, 0.86, 0.11), stone); post.position.set(-0.24, 0.43, 0.68); post.castShadow = true; post.receiveShadow = true; tg.add(post);   /* beside the place, so the hands stay in view */
    var capS = new T.Mesh(new T.BoxGeometry(0.15, 0.04, 0.15), mat("#c9c1b0", 0.3)); capS.position.set(-0.24, 0.88, 0.68); tg.add(capS);
    var arm = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.2, 14), brass); arm.rotation.z = PI / 2; arm.position.set(-0.1, 0.74, 0.66); tg.add(arm);
    var arm2 = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.06, 14), brass); arm2.rotation.x = PI / 2; arm2.position.set(0, 0.74, 0.64); tg.add(arm2);
    var bend = new T.Mesh(new T.TorusGeometry(0.03, 0.014, 10, 16, PI / 2), brass); bend.position.set(0, 0.71, 0.6); bend.rotation.y = PI / 2; tg.add(bend);
    var sp = new T.Mesh(new T.CylinderGeometry(0.014, 0.012, 0.03, 14), brass); sp.position.set(0, 0.695, 0.62); tg.add(sp);
    var hd = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.03, 6), brass); hd.position.set(-0.15, 0.775, 0.66); tg.add(hd);
    if(x !== 0 && Math.abs(x) > 1){ var st2 = stool(); st2.position.set(x, 0, 0); g.add(st2); } });
  var me = stool(); me.position.z = 0.08; g.add(me);
  // light: soft daylight from a high window, a warm lamp, a cool fill
  sc.add(new T.HemisphereLight(0xf2fbff, 0x3a3025, 0.7));
  var sun = new T.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-1.8, 3.6, -1.2); sun.target.position.set(0, 0.4, 0.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  var sh = sun.shadow.camera; sh.left = -1.5; sh.right = 1.5; sh.top = 1.8; sh.bottom = -1; sh.near = 0.5; sh.far = 9; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sc.add(sun); sc.add(sun.target);
  var lamp = new T.PointLight(0xffd59a, 4, 4, 2); lamp.position.set(0.6, 1.9, 0.2); sc.add(lamp);
  var fill = new T.DirectionalLight(0xb8d8ff, 0.6); fill.position.set(2, 1.5, 2.5); sc.add(fill);
  W = water(sc); return g; }
function stool(){ var g = new T.Group(), m = mat("#b9b2a3", 0.5); var top = new T.Mesh(new T.CylinderGeometry(0.17, 0.16, 0.06, 28), m); top.position.y = 0.3; top.castShadow = true; top.receiveShadow = true; g.add(top);
  var leg = new T.Mesh(new T.CylinderGeometry(0.1, 0.13, 0.27, 24), m); leg.position.y = 0.135; leg.castShadow = true; g.add(leg); return g; }

// ---------------- water ----------------
function water(sc){
  // the stream: a thin tube with moving streaks, brighter at its edges, a little wider as it falls
  var sm = new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {t: {value: 0}, len: {value: 0.5}},
    vertexShader: "varying vec2 vU; varying vec3 vN; varying vec3 vV; uniform float len; void main(){ vU = uv; vec3 p = position; float k = 1.0 + (1.0 - uv.y) * 0.35; p.x *= k; p.z *= k; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec2 vU; varying vec3 vN; varying vec3 vV; uniform float t; uniform float len; float h(float n){ return fract(sin(n) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = h(i.x + i.y * 57.0), b = h(i.x + 1.0 + i.y * 57.0), c = h(i.x + (i.y + 1.0) * 57.0), d = h(i.x + 1.0 + (i.y + 1.0) * 57.0); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }" +
      " void main(){ float fr = pow(1.0 - abs(dot(vN, vV)), 2.0); float s = ns(vec2(vU.x * 6.0, vU.y * len * 18.0 + t * 9.0)); float s2 = ns(vec2(vU.x * 13.0 + 3.0, vU.y * len * 40.0 + t * 14.0)); float a = 0.28 + fr * 0.55 + s * 0.18 + smoothstep(0.82, 1.0, s2) * 0.35; vec3 col = mix(vec3(0.62, 0.82, 0.92), vec3(1.0), fr * 0.7 + s2 * 0.25); gl_FragColor = vec4(col, a * smoothstep(0.0, 0.06, vU.y)); }"});
  var geo = new T.CylinderGeometry(0.0075, 0.0075, 1, 12, 24, true); geo.translate(0, -0.5, 0);
  var stream = new T.Mesh(geo, sm); stream.position.copy(TAP); stream.position.y -= 0.01; sc.add(stream);
  // droplets (splash and drips): one Points cloud with gravity
  var N = 700, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), alive = 0;
  var dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(pos, 3));
  var dm = new T.PointsMaterial({size: 0.009, map: C.glowTex("rgba(225,245,255,1)"), transparent: true, depthWrite: false, opacity: 0.9, color: new T.Color("#dff4ff")});
  var pts = new T.Points(dg, dm); pts.frustumCulled = false; sc.add(pts);
  for(var i = 0; i < N; i++){ life[i] = 0; pos[i * 3 + 1] = -10; }
  var cur = 0; function emit(p, v, l){ var i = cur; cur = (cur + 1) % N; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; vel[i * 3] = v.x; vel[i * 3 + 1] = v.y; vel[i * 3 + 2] = v.z; life[i] = l || 1.2; }
  // ripples on the channel
  var rt = C.tex(128, 128, function(cx){ cx.strokeStyle = "rgba(255,255,255,.9)"; cx.lineWidth = 5; cx.beginPath(); cx.arc(64, 64, 52, 0, PI * 2); cx.stroke(); });
  var rip = []; for(var r = 0; r < 6; r++){ var m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: rt, transparent: true, depthWrite: false, opacity: 0})); m.rotation.x = -PI / 2; m.position.set(0, FLOOR_Y + 0.002, TAP.z); sc.add(m); rip.push({m: m, a: 1 + r / 6}); }
  var on = true;
  return {set: function(v){ on = v; stream.visible = v; }, step: function(dt, now, stopY, wet){
    sm.uniforms.t.value = now; var len = Math.max(0.01, TAP.y - 0.01 - stopY); stream.scale.y = len; sm.uniforms.len.value = len;
    if(on){ var hit = V(TAP.x, stopY, TAP.z), n = Math.round(dt * (stopY > FLOOR_Y + 0.02 ? 160 : 90));
      for(var k = 0; k < n; k++){ var a = Math.random() * PI * 2, s = 0.25 + Math.random() * (stopY > FLOOR_Y + 0.02 ? 0.55 : 0.35); emit(hit, V(Math.cos(a) * s, 0.25 + Math.random() * 0.6, Math.sin(a) * s), 0.5 + Math.random() * 0.4); } }
    (wet || []).forEach(function(p){ if(Math.random() < dt * 9) emit(p, V((Math.random() - 0.5) * 0.02, -0.05, (Math.random() - 0.5) * 0.02), 1.4); });
    for(var i = 0; i < N; i++){ if(life[i] <= 0) continue; life[i] -= dt; var j = i * 3; vel[j + 1] -= 9.8 * dt; pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
      if(pos[j + 1] < FLOOR_Y){ if(vel[j + 1] < -1.2 && Math.random() < 0.3){ vel[j + 1] *= -0.25; vel[j] *= 0.5; vel[j + 2] *= 0.5; pos[j + 1] = FLOOR_Y; } else { life[i] = 0; pos[j + 1] = -10; } } }
    dg.attributes.position.needsUpdate = true;
    rip.forEach(function(o){ o.a += dt * 1.4; if(o.a > 1){ o.a -= 1; } var s = 0.03 + o.a * 0.22; o.m.scale.set(s, s, 1); o.m.material.opacity = (on && stopY <= FLOOR_Y + 0.02 ? 0.5 : 0.18) * (1 - o.a); }); }}; }

// ---------------- poses: sitting on the stool, leaning to the tap ----------------
function base(){ return {root: [0, 0.425, 0.07], rr: [0.3, 0, 0], sp: [0.16, 0, 0], hd: [0.12, 0, 0],
  wL: [0.14, 0.5, 0.44], wR: [-0.14, 0.5, 0.44], eL: [0.45, 0.7, -0.1], eR: [-0.45, 0.7, -0.1], hL: {f: [-0.1, -0.35, 1], n: [0, -1, -0.3]}, hR: {f: [0.1, -0.35, 1], n: [0, -1, -0.3]}, gL: "thigh", gR: "thigh",
  aL: [0.13, 0.12, 0.48], aR: [-0.13, 0.12, 0.48], kL: [0.2, 0.9, 1.4], kR: [-0.2, 0.9, 1.4], ftL: {f: [0.08, 0, 1], u: [0, 1, 0]}, ftR: {f: [-0.08, 0, 1], u: [0, 1, 0]}, toeL: 0, toeR: 0}; }
var U = TAP.z - 0.065;   // wrist z that puts the palm centre under the tap
function under(y){ return y; }
function face(k, d){ var a = A[k]; return [a.x + (d ? d[0] : 0), a.y + (d ? d[1] : 0), a.z + (d ? d[2] : 0)]; }
var P = {
  duduk: function(){ return base(); },
  // hands under the tap, palms together, then the right palm over the back of the left and the other way, fingers through each other
  tanganA: function(){ return C.withPose(base(), {wL: [0.03, 0.5, U], wR: [-0.03, 0.5, U], eL: [0.35, 0.35, 0.2], eR: [-0.35, 0.35, 0.2], hL: {f: [-0.12, -0.25, 1], n: [-1, 0, 0]}, hR: {f: [0.12, -0.25, 1], n: [1, 0, 0]}, gL: "flat", gR: "flat"}); },
  tanganB: function(){ return C.withPose(base(), {wL: [0.02, 0.5, U - 0.01], wR: [-0.05, 0.53, U - 0.03], eL: [0.35, 0.35, 0.2], eR: [-0.35, 0.45, 0.2], hL: {f: [-0.3, -0.2, 1], n: [0, 1, 0]}, hR: {f: [0.45, -0.25, 1], n: [0, -1, 0]}, gL: "spread", gR: "spread"}); },
  tanganC: function(){ return C.withPose(base(), {wL: [0.05, 0.53, U - 0.03], wR: [-0.02, 0.5, U - 0.01], eL: [0.35, 0.45, 0.2], eR: [-0.35, 0.35, 0.2], hL: {f: [-0.45, -0.25, 1], n: [0, -1, 0]}, hR: {f: [0.3, -0.2, 1], n: [0, 1, 0]}, gL: "spread", gR: "spread"}); },
  // the right hand cups water under the tap, then brings it to the mouth / nose; the left hand holds the nose to blow it out
  cedok: function(){ return C.withPose(base(), {wR: [-0.02, 0.52, U], eR: [-0.4, 0.4, 0.1], hR: {f: [0.2, 0.1, 1], n: [0, 1, 0]}, gR: "cup"}); },
  mulut: function(){ return C.withPose(base(), {wR: face("mouth", [-0.05, -0.08, 0.04]), eR: [-0.35, 0.6, 0.4], hR: {f: [0.45, 0.85, 0.1], n: [0.05, 0.25, -1]}, gR: "cup", hd: [0.0, 0, 0]}); },
  hidung: function(){ return C.withPose(base(), {wR: face("nose", [-0.05, -0.1, 0.05]), eR: [-0.35, 0.6, 0.4], hR: {f: [0.4, 0.88, 0.1], n: [0.05, 0.3, -1]}, gR: "cup", hd: [0.0, 0, 0]}); },
  hembus: function(){ return C.withPose(base(), {wL: face("nose", [0.06, -0.09, 0.04]), eL: [0.35, 0.6, 0.4], hL: {f: [-0.45, 0.85, 0.1], n: [-0.4, 0, -1]}, gL: "ear", hd: [0.25, 0, 0]}); },
  // both hands cup water together, then over the face from the hairline down to the chin and from ear to ear
  cedok2: function(){ return C.withPose(base(), {wL: [0.035, 0.52, U], wR: [-0.035, 0.52, U], eL: [0.35, 0.4, 0.1], eR: [-0.35, 0.4, 0.1], hL: {f: [-0.15, 0.1, 1], n: [-0.3, 1, 0]}, hR: {f: [0.15, 0.1, 1], n: [0.3, 1, 0]}, gL: "cup", gR: "cup"}); },
  mukaA: function(){ return C.withPose(base(), {wL: face("brow", [0.07, -0.17, 0.05]), wR: face("brow", [-0.07, -0.17, 0.05]), eL: [0.35, 0.6, 0.4], eR: [-0.35, 0.6, 0.4], hL: {f: [-0.15, 1, 0.05], n: [0, 0, -1]}, hR: {f: [0.15, 1, 0.05], n: [0, 0, -1]}, gL: "wipe", gR: "wipe", hd: [0.05, 0, 0]}); },
  mukaB: function(){ return C.withPose(base(), {wL: face("chin", [0.07, -0.16, 0.06]), wR: face("chin", [-0.07, -0.16, 0.06]), eL: [0.35, 0.5, 0.4], eR: [-0.35, 0.5, 0.4], hL: {f: [-0.1, 1, 0.15], n: [0, 0.1, -1]}, hR: {f: [0.1, 1, 0.15], n: [0, 0.1, -1]}, gL: "wipe", gR: "wipe", hd: [0.05, 0, 0]}); },
  // arms: the right forearm under the tap, the left hand rubs it from the fingers to (and including) the elbow; then the left arm
  lenganRA: function(){ return C.withPose(base(), {wR: [0.03, 0.53, U], eR: [-0.25, 0.4, 0.1], hR: {f: [0.3, -0.1, 1], n: [0, -1, 0]}, gR: "flat", wL: [-0.02, 0.57, U - 0.05], eL: [0.35, 0.5, 0.2], hL: {f: [-0.9, -0.1, 0.4], n: [0, -1, 0]}, gL: "wrap"}); },
  lenganRB: function(){ return C.withPose(base(), {wR: [0.03, 0.53, U], eR: [-0.25, 0.4, 0.1], hR: {f: [0.3, -0.1, 1], n: [0, -1, 0]}, gR: "flat", wL: [-0.17, 0.57, 0.4], eL: [0.3, 0.45, 0.1], hL: {f: [-0.9, -0.1, -0.2], n: [0, -1, 0]}, gL: "wrap"}); },
  lenganLA: function(){ return C.withPose(base(), {wL: [-0.03, 0.53, U], eL: [0.25, 0.4, 0.1], hL: {f: [-0.3, -0.1, 1], n: [0, -1, 0]}, gL: "flat", wR: [0.02, 0.57, U - 0.05], eR: [-0.35, 0.5, 0.2], hR: {f: [0.9, -0.1, 0.4], n: [0, -1, 0]}, gR: "wrap"}); },
  lenganLB: function(){ return C.withPose(base(), {wL: [-0.03, 0.53, U], eL: [0.25, 0.4, 0.1], hL: {f: [-0.3, -0.1, 1], n: [0, -1, 0]}, gL: "flat", wR: [0.17, 0.57, 0.4], eR: [-0.3, 0.45, 0.1], hR: {f: [0.9, -0.1, -0.2], n: [0, -1, 0]}, gR: "wrap"}); },
  // head: both wet hands from the front of the head to the nape and back; ears: index fingers inside, thumbs behind
  kepalaA: function(){ return C.withPose(base(), {wL: face("crownF", [0.035, -0.02, 0.12]), wR: face("crownF", [-0.035, -0.02, 0.12]), eL: [0.4, 1.3, 0.5], eR: [-0.4, 1.3, 0.5], hL: {f: [-0.1, 0.2, -1], n: [0, -1, 0]}, hR: {f: [0.1, 0.2, -1], n: [0, -1, 0]}, gL: "wipe", gR: "wipe", hd: [0.3, 0, 0]}); },
  kepalaB: function(){ return C.withPose(base(), {wL: face("crownB", [0.035, 0.02, 0.02]), wR: face("crownB", [-0.035, 0.02, 0.02]), eL: [0.45, 1.4, 0.3], eR: [-0.45, 1.4, 0.3], hL: {f: [-0.1, -0.5, -1], n: [0, -0.6, 0.6]}, hR: {f: [0.1, -0.5, -1], n: [0, -0.6, 0.6]}, gL: "wipe", gR: "wipe", hd: [0.3, 0, 0]}); },
  telinga: function(){ return C.withPose(base(), {wL: face("earL", [0.03, -0.12, -0.005]), wR: face("earR", [-0.03, -0.12, -0.005]), eL: [0.5, 1.0, 0.1], eR: [-0.5, 1.0, 0.1], hL: {f: [-0.15, 1, 0.1], n: [-1, 0, 0]}, hR: {f: [0.15, 1, 0.1], n: [1, 0, 0]}, gL: "ear", gR: "ear", hd: [0.12, 0, 0]}); },
  // feet: the right foot forward under the tap, the left hand washes it and passes the little finger between the toes; then the left foot
  kakiRA: function(){ return C.withPose(base(), {rr: [0.78, 0, 0], sp: [0.4, 0, 0], hd: [0.2, 0, 0], aR: [-0.02, 0.17, 0.53], kR: [-0.1, 0.9, 1.0], ftR: {f: [0.05, -0.2, 1], u: [0, 1, 0.2]}, wL: [0.05, 0.2, 0.46], eL: [0.4, 0.6, 0.0], hL: {f: [-0.4, -0.3, 1], n: [-0.3, -1, 0]}, gL: "wrap", wR: [-0.16, 0.42, 0.41], hR: {f: [0.1, -0.4, 1], n: [0, -1, -0.3]}}); },
  kakiRB: function(){ return C.withPose(P.kakiRA(), {wL: [0.03, 0.185, 0.5], hL: {f: [-1, -0.1, 0.4], n: [0, -1, 0]}, gL: "pinky"}); },
  kakiLA: function(){ return C.withPose(base(), {rr: [0.78, 0, 0], sp: [0.4, 0, 0], hd: [0.2, 0, 0], aL: [0.02, 0.17, 0.53], kL: [0.1, 0.9, 1.0], ftL: {f: [-0.05, -0.2, 1], u: [0, 1, 0.2]}, wL: [0.05, 0.2, 0.48], eL: [0.4, 0.6, 0.0], hL: {f: [-0.6, -0.3, 1], n: [-0.3, -1, 0]}, gL: "wrap", wR: [-0.16, 0.42, 0.41], hR: {f: [0.1, -0.4, 1], n: [0, -1, -0.3]}}); },
  kakiLB: function(){ return C.withPose(P.kakiLA(), {wL: [0.08, 0.16, 0.55], hL: {f: [-1, -0.1, 0.4], n: [0, -1, 0]}, gL: "pinky"}); },
  // after wudhu: sit straight, face up a little, the right index finger raised for the shahadah
  doa: function(){ return C.withPose(base(), {rr: [0.05, 0, 0], sp: [0, 0, 0], hd: [-0.2, 0, 0], wR: [-0.1, 0.52, 0.41], hR: {f: [0.1, -0.3, 1], n: [0.55, -0.8, -0.1]}, gR: "t53up"}); }};
// where the stream stops: the highest wet part under the tap (palms, forearm, foot), else the channel
function stopAt(fig){ var best = FLOOR_Y, cand = [fig.at("hand", "L", [0, -0.06, 0.02]), fig.at("hand", "R", [0, -0.06, 0.02]), fig.at("hand", "L", [0, -0.06, -0.02]), fig.at("hand", "R", [0, -0.06, -0.02]),
    fig.at("foot", "L", [0, -0.03, 0.05]), fig.at("foot", "R", [0, -0.03, 0.05])];
  ["L", "R"].forEach(function(s){ var e = fig.bones["elbow" + s]; e.updateMatrixWorld(true); for(var k = 1; k <= 4; k++) cand.push(e.localToWorld(V(0, -0.055 * k, 0.03))); });
  cand.forEach(function(p){ if(Math.hypot(p.x - TAP.x, p.z - TAP.z) < 0.055 && p.y < TAP.y - 0.02 && p.y > best) best = p.y; }); return best; }
function frame(fig, s, t, dt, now){ if(!W) return; var wet = [];
  if(s.wet) s.wet.forEach(function(w){ if(w === "fingers") ["L", "R"].forEach(function(sd){ wet.push(fig.at("hand", sd, [0, -0.19, 0.0])); }); else if(w === "chin") wet.push(fig.headAt([0, 0.045, 0.08])); else if(w === "elbow") ["L", "R"].forEach(function(sd){ var e = fig.bones["elbow" + sd]; e.updateMatrixWorld(true); wet.push(e.localToWorld(V(0, 0, -0.05))); }); else if(w === "toes") ["L", "R"].forEach(function(sd){ wet.push(fig.at("foot", sd, [0, -0.11, 0.2])); }); });
  W.set(s.tap !== false); W.step(dt, now, stopAt(fig), wet); }
// measure the face on the figure: these anchors are the targets for the hands
function onFigure(fig){ fig.pose(base()); var h = function(p){ return fig.headAt(p); };
  A = {mouth: h([0, 0.095, 0.1]), nose: h([0, 0.14, 0.11]), brow: h([0, 0.215, 0.095]), chin: h([0, 0.05, 0.085]), earL: h([0.096, 0.155, 0.0]), earR: h([-0.096, 0.155, 0.0]), crownF: h([0, 0.29, 0.06]), crownB: h([0, 0.22, -0.1])}; }

// ---------------- steps (WUDHU_STEPS in content.js; Shafi'i) ----------------
function R(l, u){ return {l: l, u: u}; } var SH = "https://sunnah.com/";
var STEPS = [
 {id: "tangan", t: ["Basuh tangan (3 kali)", "Wash the hands (3 times)"], k: [["duduk", 0.6], ["tanganA", 0.8], ["tanganB", 0.6], ["tanganC", 0.6], ["tanganA", 0.6]], loop: 1, cam: [[0.72, 1.25, 1.75], [0, 0.45, 0.42]], wet: ["fingers"], rd: ["bism"],
  how: [["Baca Bismillah.", "Say Bismillah."], ["Basuh kedua tapak tangan hingga pergelangan, 3 kali.", "Wash both hands up to the wrists, 3 times."], ["Gosok tapak dengan tapak, belakang tangan, dan celah-celah jari.", "Rub palm on palm, the backs of the hands, and between the fingers."]],
  ref: [R("Sahih Muslim 226 ('Uthman)", SH + "muslim:226a"), R("Jami' at-Tirmidhi 38 (celah jari / between the fingers)", SH + "tirmidhi:38")]},
 {id: "mulut", t: ["Berkumur (3 kali)", "Rinse the mouth (3 times)"], k: [["tanganA", 0.3], ["cedok", 0.8], ["mulut", 0.9], ["mulut", 0.5], ["cedok", 0.9]], loop: 1, cam: [[0.8, 1.27, 1.88], [0, 0.82, 0.2]], wet: ["fingers", "chin"],
  how: [["Cedok air dengan tangan kanan.", "Scoop water with the right hand."], ["Masukkan ke mulut, kumur, kemudian buang. 3 kali.", "Take it into the mouth, rinse, then let it out. 3 times."]],
  ref: [R("Sahih Muslim 226 ('Uthman)", SH + "muslim:226a")]},
 {id: "hidung", t: ["Istinsyaq dan istinsar (3 kali)", "Water into the nose and out (3 times)"], k: [["cedok", 0.4], ["hidung", 0.9], ["hidung", 0.4], ["hembus", 0.8], ["hembus", 0.5], ["cedok", 0.9]], loop: 1, cam: [[0.72, 1.25, 1.8], [0, 0.85, 0.2]], wet: ["fingers"],
  how: [["Hirup air ke hidung dengan tangan kanan (istinsyaq).", "Draw water into the nose with the right hand (istinsyaq)."], ["Hembus keluar dengan tangan kiri memegang hidung (istinsar). 3 kali.", "Blow it out, the left hand at the nose (istinsar). 3 times."], ["Sungguh-sungguh ketika menghirup, kecuali ketika berpuasa.", "Draw it in well, except when fasting."]],
  ref: [R("Sahih Muslim 226 ('Uthman)", SH + "muslim:226a"), R("Jami' at-Tirmidhi 788 (Laqit bin Sabirah)", SH + "tirmidhi:788")]},
 {id: "muka", t: ["Basuh muka dan niat", "Wash the face, with the intention"], k: [["cedok", 0.3], ["cedok2", 0.9], ["mukaA", 0.9], ["mukaB", 0.9], ["cedok2", 0.9]], loop: 1, cam: [[0.48, 1.23, 1.83], [0, 0.88, 0.15]], wet: ["chin", "fingers"], rd: ["niat"], fard: true,
  how: [["Rukun pertama: niat di dalam hati ketika air mula mengenai muka.", "First obligatory act: the intention in the heart as the water first touches the face."], ["Basuh dari tempat tumbuh rambut hingga bawah dagu, dan dari telinga ke telinga. 3 kali.", "Wash from the hairline to below the chin, and from ear to ear. 3 times."]],
  ref: [R("Al-Quran 5:6", "https://quran.com/5/6"), R("Sahih Muslim 226 ('Uthman)", SH + "muslim:226a"), R("Sahih al-Bukhari 1", SH + "bukhari:1")]},
 {id: "lengan", t: ["Basuh tangan hingga siku", "Wash the arms to the elbows"], k: [["cedok2", 0.3], ["lenganRA", 0.9], ["lenganRB", 0.9], ["lenganRA", 0.9], ["lenganLA", 1.1], ["lenganLB", 0.9], ["lenganLA", 0.9]], loop: 1, cam: [[1.2, 1.31, 1.6], [0, 0.48, 0.4]], wet: ["fingers", "elbow"], fard: true,
  how: [["Mulakan dengan tangan kanan, dari hujung jari hingga termasuk siku. 3 kali.", "Start with the right arm, from the fingertips up to and including the elbow. 3 times."], ["Kemudian tangan kiri, 3 kali. Gosok supaya air sampai ke seluruh kulit.", "Then the left arm, 3 times. Rub so the water reaches all the skin."]],
  ref: [R("Al-Quran 5:6", "https://quran.com/5/6"), R("Sahih Muslim 226 ('Uthman)", SH + "muslim:226a"), R("Sahih al-Bukhari 168 (mulakan kanan / right first)", SH + "bukhari:168")]},
 {id: "kepala", t: ["Sapu kepala", "Wipe the head"], k: [["lenganLA", 0.3], ["cedok2", 0.7], ["kepalaA", 0.9], ["kepalaB", 1.0], ["kepalaA", 1.0]], loop: 2, tap: false, cam: [[1.52, 1.72, -0.91], [0, 1.0, 0.05]], fard: true,
  how: [["Rukun: sapu sebahagian kepala dengan air (mazhab Syafi'i).", "Obligatory: wipe part of the head with water (Shafi'i)."], ["Sunat: sapu seluruh kepala, dari depan ke tengkuk dan kembali ke depan.", "Sunnah: wipe the whole head, from the front to the nape and back to the front."], ["Wanita: air mesti mengenai rambut atau kulit kepala, bukan tudung (gambar memakai tudung untuk menjaga aurat).", "Women: the water must touch the hair or scalp, not the headscarf (the figure keeps the scarf on for modesty)."]],
  ref: [R("Sahih al-Bukhari 185 ('Abdullah bin Zaid)", SH + "bukhari:185"), R("Al-Quran 5:6", "https://quran.com/5/6")]},
 {id: "telinga", t: ["Sapu telinga", "Wipe the ears"], k: [["kepalaA", 0.3], ["telinga", 0.9]], tap: false, cam: [[1.18, 1.25, 1.33], [0.03, 0.98, 0.05]],
  how: [["Jari telunjuk menyapu bahagian dalam telinga, ibu jari menyapu bahagian belakang.", "The index fingers wipe inside the ears, the thumbs the back of the ears."]],
  ref: [R("Sunan an-Nasa'i 102 (Ibn 'Abbas)", SH + "nasai:102")]},
 {id: "kaki", t: ["Basuh kaki hingga buku lali", "Wash the feet to the ankles"], k: [["telinga", 0.3], ["kakiRA", 1.0], ["kakiRB", 0.8], ["kakiRA", 0.8], ["kakiLA", 1.1], ["kakiLB", 0.8], ["kakiLA", 0.8]], loop: 1, cam: [[0.88, 1.24, 1.71], [0, 0.2, 0.48]], wet: ["toes"], fard: true,
  how: [["Mulakan dengan kaki kanan hingga termasuk buku lali, 3 kali; kemudian kaki kiri.", "Start with the right foot up to and including the ankle, 3 times; then the left."], ["Celah jari kaki dengan jari kelingking tangan kiri, dari kelingking kaki kanan hingga kelingking kaki kiri.", "Go between the toes with the little finger of the left hand, from the right little toe to the left little toe."]],
  ref: [R("Al-Quran 5:6", "https://quran.com/5/6"), R("Jami' at-Tirmidhi 38 (Laqit bin Sabirah)", SH + "tirmidhi:38"), R("Sahih Muslim 226 ('Uthman)", SH + "muslim:226a")]},
 {id: "doa", t: ["Doa selepas wuduk", "The doa after wudhu"], k: [["kakiLA", 0.3], ["doa", 1.1]], tap: false, cam: [[0.72, 1.23, 2.31], [0, 0.75, 0.15]], rd: ["doa"],
  how: [["Rukun keenam ialah tertib: buat mengikut susunan di atas.", "The sixth obligatory act is order: do them in the order above."], ["Selepas wuduk, menghadap kiblat dan baca doa.", "After wudhu, face the qibla and recite the doa."]],
  ref: [R("Sahih Muslim 234 ('Umar)", SH + "muslim:234a")]}];
var XR = {bism: {t: ["Bismillah", "Bismillah"], ar: "بِسْمِ اللَّهِ", rm: "Bismillah", ms: "Dengan nama Allah", en: "In the name of Allah"},
  niat: {t: ["Niat wuduk (di dalam hati)", "Intention for wudhu (in the heart)"], ar: "نَوَيْتُ رَفْعَ الْحَدَثِ الْأَصْغَرِ لِلَّهِ تَعَالَى", rm: "Nawaitu raf'al-hadathil-asghari lillahi ta'ala", ms: "Sahaja aku mengangkat hadas kecil kerana Allah Taala", en: "I intend to lift the minor impurity, for Allah the Most High"},
  doa: {t: ["Doa selepas wuduk", "Doa after wudhu"], ar: "أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ", rm: "Asyhadu an la ilaha illallahu wahdahu la syarika lah, wa asyhadu anna Muhammadan 'abduhu wa rasuluh", ms: "Aku bersaksi bahawa tiada tuhan melainkan Allah, Yang Esa, tiada sekutu bagi-Nya, dan aku bersaksi bahawa Muhammad hamba-Nya dan rasul-Nya", en: "I bear witness that there is no god but Allah alone, with no partner, and I bear witness that Muhammad is His servant and His messenger", src: "Sahih Muslim 234"}};
return {scene: scene, P: P, STEPS: STEPS, XR: XR, CONTACT: {}, frame: frame, onFigure: onFigure, TAP: TAP, stopAt: stopAt};
})();
