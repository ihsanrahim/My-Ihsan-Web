/* My Ihsan 0.8.58 (owner: "Mockup 3 svg, also threejs" › "Do all"): the whole shoe in 3D, one per kind, from the same models as
   the side-view drawings (fit/shoe_art.js, ShoeArt.M). The upper is a cross-section swept heel → toe (the collar dips into the
   opening); its panels, stitching, mesh and holes are painted on a canvas in (along, around) space; the sole is built by kind
   (foam, cupsole, lugs, heel, studs, plate, clog, footbed); laces are tubes through eyelets. three.js r159, ES5.
   ShoeModel3D.mount(el, id) → {set(yaw), stop()}; it stops itself when el leaves the page. */
(function(){
"use strict";
var T, A, F;
function init(){ T = window.THREE; A = window.ShoeArt; F = A.fn; }
// a side position (f: 0 at the sole … 1 at the top line) → v around the upper (outer side .5 … 1)
function vOf(f){ f = Math.max(0, Math.min(1, f)); return (Math.PI - Math.asin(Math.pow(f, 1/.55))) / Math.PI; }
function upperPt(m, t, v){ var a = v*Math.PI, b = F.base(m, t), tp = F.top(m, t), w = F.W(m, t), c = Math.cos(a), sn = Math.sin(a);
  var y = b + (tp - b) * Math.pow(sn, .55), z = -w * (c<0?-1:1) * Math.pow(Math.abs(c), .8);
  var o = m.op, k = F.sm(o[0]-.01, o[0]+.04, t) * (1 - F.sm(o[1]-.05, o[1]+.01, t)), g = 1 - F.sm(.24, .32, Math.abs(v-.5));
  if(o[1] > o[0] && k > 0 && g > 0){ y -= k * g * (tp - b - .02); z *= 1 - .12*k*g; }
  return [t, y, z]; }
function loft(f, N, M){ var pos = [], uv = [], idx = [], i, j;
  for(i=0;i<=N;i++) for(j=0;j<=M;j++){ var p = f(i/N, j/M); pos.push(p[0], p[1], p[2]); uv.push(i/N, 1-j/M); }
  for(i=0;i<N;i++) for(j=0;j<M;j++){ var a=i*(M+1)+j, b=a+M+1; idx.push(a, b, a+1, b, b+1, a+1); }
  var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function slab(m, y0f, y1f, grow, t0, t1){ t0 = t0 || 0; t1 = t1 == null ? 1 : t1;
  return loft(function(u, v){ var t = t0 + (t1-t0)*u, a = v*2*Math.PI, w = F.W(m, t)*grow + .004*grow, c = Math.cos(a), sn = Math.sin(a), y0 = y0f(t), y1 = y1f(t);
    return [t, (y0+y1)/2 + (y1-y0)/2 * (sn<0?-1:1) * Math.pow(Math.abs(sn), .25), w * (c<0?-1:1) * Math.pow(Math.abs(c), .25)]; }, 140, 36); }
function std(c, r, o){ var p = {color: c, roughness: r == null ? .8 : r}; for(var k in (o||{})) p[k] = o[k]; return new T.MeshStandardMaterial(p); }

// ---- the painted upper, 2048 x 1024 in (t, v)
function paint(m){ var cv = document.createElement("canvas"), bp = document.createElement("canvas"); cv.width = bp.width = 2048; cv.height = bp.height = 1024;
  var c = cv.getContext("2d"), b = bp.getContext("2d"), X = function(t){ return Math.max(0, Math.min(1, t))*2048; }, Y = function(v){ return v*1024; }, i, x, y;
  b.fillStyle = "#808080"; b.fillRect(0, 0, 2048, 1024);
  c.fillStyle = m.up; c.fillRect(0, 0, 2048, 1024);
  var tx = m.tx, rnd = function(a, col, n){ for(var k=0;k<(n||50000);k++){ c.fillStyle = col; c.globalAlpha = Math.random()*a; c.fillRect(Math.random()*2048, Math.random()*1024, 2, 2); } c.globalAlpha = 1; };
  if(tx === "nub") { rnd(.25, "#000"); rnd(.12, "#fff"); }
  else if(tx === "leather"){ rnd(.06, "#000"); }
  else if(tx === "mesh"){ for(y=0;y<1024;y+=9) for(x=(y/9)%2?4:0;x<2048;x+=9){ c.fillStyle = "rgba(10,20,40,.25)"; c.beginPath(); c.arc(x, y, 2.1, 0, 7); c.fill(); b.fillStyle = "#5c5c5c"; b.beginPath(); b.arc(x, y, 2.4, 0, 7); b.fill(); } }
  else if(tx === "knit"){ c.strokeStyle = "rgba(0,0,0,.25)"; b.strokeStyle = "#5a5a5a"; c.lineWidth = b.lineWidth = 1.6; for(y=0;y<1024;y+=7){ c.beginPath(); b.beginPath(); for(x=0;x<2048;x+=8){ c.lineTo(x, y + (x%16?5:0)); b.lineTo(x, y + (x%16?5:0)); } c.stroke(); b.stroke(); } }
  else if(tx === "canvas"){ c.strokeStyle = "rgba(0,0,0,.06)"; for(x=0;x<2048;x+=4){ c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1024); c.stroke(); } for(y=0;y<1024;y+=4){ c.beginPath(); c.moveTo(0, y); c.lineTo(2048, y); c.stroke(); } }
  var path = function(x2, pts, side, close){ x2.beginPath(); var o = [];
      for(var k=0;k<pts.length;k++){ var a = pts[k], bb = pts[(k+1)%pts.length]; if(!close && k === pts.length-1){ o.push(a); break; } for(var s=0;s<8;s++){ var u = s/8; o.push([a[0]+(bb[0]-a[0])*u, a[1]+(bb[1]-a[1])*u]); } }
      o.forEach(function(p, k){ var v = vOf(p[1]); if(!side) v = 1 - v; x2[k?"lineTo":"moveTo"](X(p[0]), Y(v)); }); if(close) x2.closePath(); };
  var fillP = function(pts, col){ [0,1].forEach(function(sd){ path(c, pts, sd, 1); c.fillStyle = col; c.fill(); }); };
  var stitch = function(pts, close){ [0,1].forEach(function(sd){ [c, b].forEach(function(x2, k){ x2.save(); x2.setLineDash([7, 6]); x2.lineWidth = k ? 4 : 2.4; x2.strokeStyle = k ? "#404040" : "rgba(255,236,200,.7)"; path(x2, pts, sd, close); x2.stroke(); x2.restore(); }); }); };
  var edge = function(pts, close){ [0,1].forEach(function(sd){ [c, b].forEach(function(x2, k){ x2.save(); x2.lineWidth = k ? 6 : 2; x2.strokeStyle = k ? "#303030" : "rgba(0,0,0,.4)"; path(x2, pts, sd, close); x2.stroke(); x2.restore(); }); }); };
  // lining inside the collar opening
  if(m.ln){ c.fillStyle = m.ln; c.fillRect(X(m.op[0]-.03), Y(.23), X(m.op[1]+.01)-X(m.op[0]-.03), Y(.54)); }
  (m.pn || []).forEach(function(q){ fillP(q[1], q[0]); if(q[2]) stitch(q[1], 1); else edge(q[1], 1); });
  if(m.lc){ c.fillStyle = m.tg || m.up; c.fillRect(X(m.op[1]-.01), Y(.43), X(m.lc.t[1]+.03)-X(m.op[1]-.01), Y(.14)); }
  var x2 = m.x || {};
  (x2.strap || []).forEach(function(s){ var t = s[0], d = .045, pts = [[t-d,.32],[t+d*.4,.3],[t+d*.9,1.02],[t-d*.5,1.02]]; fillP(pts, s[1]); stitch(pts, 1);
    [0,1].forEach(function(sd){ path(b, pts, sd, 1); b.fillStyle = "#9a9a9a"; b.fill(); }); });
  (x2.holes || []).forEach(function(h){ [0,1].forEach(function(sd){ var v = vOf(h[1]); if(!sd) v = 1-v; c.fillStyle = "rgba(0,0,0,.7)"; c.beginPath(); c.ellipse(X(h[0]), Y(v), 11, 9, 0, 0, 7); c.fill(); b.fillStyle = "#202020"; b.beginPath(); b.ellipse(X(h[0]), Y(v), 12, 10, 0, 0, 7); b.fill(); }); });
  if(x2.zip){ c.save(); c.lineWidth = 9; c.strokeStyle = "#222"; path(c, [[x2.zip,.12],[x2.zip+.012,.95]], 1, 0); c.stroke(); c.setLineDash([3, 3]); c.lineWidth = 6; c.strokeStyle = "#bbb"; path(c, [[x2.zip,.12],[x2.zip+.012,.95]], 1, 0); c.stroke(); c.restore(); }
  if(x2.brogue){ for(i=0;i<26;i++){ var bf = i/25; [0,1].forEach(function(sd){ var v = vOf(bf); if(!sd) v = 1-v; c.fillStyle = "#150a04"; c.beginPath(); c.arc(X(x2.brogue - .012), Y(v), 3.2, 0, 7); c.fill(); b.fillStyle = "#202020"; b.beginPath(); b.arc(X(x2.brogue - .012), Y(v), 4, 0, 7); b.fill(); }); } }
  if(m.lc && m.lc.bar){ c.fillStyle = "#1a0f08"; c.fillRect(X(m.op[1]), Y(.497), X(m.lc.t[1]+.02)-X(m.op[1]), 6); }
  var tx0 = new T.CanvasTexture(cv), bx = new T.CanvasTexture(bp); tx0.colorSpace = T.SRGBColorSpace; tx0.anisotropy = 8; return [tx0, bx]; }

function tube(pts, r, mat){ return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, r, 8, false), mat); }
function V(p, dy){ return new T.Vector3(p[0], p[1] + (dy||0), p[2]); }

function sole(m, g){ var s = m.so, k = s.k, bot = function(t){ return F.bot(m, t); }, base = function(t){ return F.base(m, t) + .004; }, me, i;
  var add = function(geo, mat){ var x = new T.Mesh(geo, mat); x.castShadow = true; g.add(x); return x; };
  if(k === "foam"){ add(slab(m, function(t){ return bot(t) + .018; }, base, 1.1), std(s.m, .7)); add(slab(m, bot, function(t){ return bot(t) + .022; }, 1.08), std(s.c, .9)); }
  else if(k === "cup"){ add(slab(m, bot, function(t){ return base(t) + .012; }, 1.07), std(s.c, .75)); add(slab(m, bot, function(t){ return bot(t) + .012; }, 1.075), std(0x222222, .9, {transparent: true, opacity: .35})); }
  else if(k === "clog"){ add(slab(m, bot, base, 1.06), std(s.c, .6)); }
  else if(k === "lug"){ add(slab(m, function(t){ return base(t) - .022; }, base, 1.07), std(s.m, .8)); add(slab(m, bot, function(t){ return base(t) - .02; }, 1.09), std(s.c, .95));
    me = std(0x1c1916, 1); for(i=0;i<14;i++){ var t = .04 + i*.07; if(t > .97) break; var w = F.W(m, t)*1.05; for(var q=-1;q<=1;q+=2){ var lug = new T.Mesh(new T.BoxGeometry(.035, .016, w*.8), me); lug.position.set(t, bot(t)+.004, q*w*.45); lug.rotation.y = q*.5; g.add(lug); } } }
  else if(k === "heel"){ add(slab(m, function(t){ return Math.max(bot(t), F.base(m, t) - .014); }, base, 1.05, s.h - .02, 1), std(s.c, .6));
    var hm = {w: [[0,.075],[.5,.085],[1,.08]], wid: m.wid || 1}, hb = add(slab(hm, function(){ return 0; }, function(){ return F.base(m, 0) + .002; }, 1), std(0x2a1a10, .7)); hb.scale.x = s.h; }
  else if(k === "stud"){ add(slab(m, bot, function(t){ return base(t) + .004; }, 1.06), std(s.c, .6)); me = std(0xcfd3d6, .5);
    s.studs.forEach(function(t){ var w = F.W(m, t); [-1, 1].forEach(function(q){ var st = new T.Mesh(new T.CylinderGeometry(.009, .013, .03, 14), me); st.position.set(t, bot(t) - .013, q*w*.55); g.add(st); }); }); }
  else if(k === "plate" || k === "thin"){ add(slab(m, bot, function(t){ return base(t) + (k === "thin" ? .012 : .003); }, 1.05), std(s.c, k === "thin" ? .85 : .35)); }
  else if(k === "bed"){ add(slab(m, bot, function(t){ return bot(t) + .014; }, 1.06), std(s.c, .9)); add(slab(m, function(t){ return bot(t) + .012; }, base, 1.05), std(s.m, .85)); }
  if(m.x && m.x.cleat){ var cl = new T.Mesh(new T.BoxGeometry(.07, .012, .05), std(0xff8a00, .5)); cl.position.set(m.x.cleat, -.004, 0); g.add(cl); } }

function build(id){ init(); var m = A.M[id] || A.M.walk, g = new T.Group(), i;
  if(m.sandal){ sole(m, g); var sm_ = std(m.up, .7, {side: T.DoubleSide});
    m.st.forEach(function(s){ var t0 = s[0], t1 = s[1], h = s[2];
      var geo = loft(function(u, v){ var t = t0 + (t1-t0)*u, w = F.W(m, t)*1.02, q = v*2-1; return [t, F.base(m, t) + h*Math.sqrt(Math.max(0, 1-Math.pow(Math.abs(q), 3))) * (1 - .25*Math.pow(2*u-1, 2)), q*w]; }, 30, 40);
      var st = new T.Mesh(geo, sm_); st.castShadow = true; g.add(st); });
    if(m.hs){ var hp = [], k; for(k=0;k<=24;k++){ var a = Math.PI*(k/24); hp.push(new T.Vector3(.4 - .38*Math.sin(a), F.base(m, .2) + .045 + .05*Math.sin(a), F.W(m, .3)*Math.cos(a))); }
      g.add(tube(hp, .009, sm_)); }
    return g; }
  var tex = paint(m), gl = m.gl || 0;
  var mat = gl > .6 ? new T.MeshPhysicalMaterial({map: tex[0], bumpMap: tex[1], bumpScale: 1.2, roughness: .32, clearcoat: .8, clearcoatRoughness: .25, side: T.DoubleSide})
          : std(0xffffff, m.tx === "nub" ? .95 : m.tx === "eva" ? .45 : gl ? .55 - .2*gl : .8, {map: tex[0], bumpMap: tex[1], bumpScale: m.tx === "mesh" ? 1.6 : 1.2, side: T.DoubleSide});
  var up = new T.Mesh(loft(function(t, v){ return upperPt(m, t, v); }, 180, 90), mat); up.castShadow = true; g.add(up);
  sole(m, g);
  var l = m.lc;
  if(l){ var vv = l.bar ? .53 : .63, pts = [], lm = std(l.c, .85), em = std(l.metal ? 0xb8b8b8 : l.e, .35, {metalness: l.metal ? .9 : 0});
    for(i=0;i<l.n;i++){ var t = l.t[0] + (l.t[1]-l.t[0])*i/(l.n-1); pts.push([upperPt(m, t, 1-vv), upperPt(m, t, vv)]); }
    pts.forEach(function(pr, i){
      pr.forEach(function(p){ var e = new T.Mesh(new T.TorusGeometry(.007, .0025, 8, 16), em); e.position.set(p[0], p[1]+.002, p[2]); e.rotation.x = Math.PI/2; g.add(e); });
      if(l.bar){ g.add(tube([V(pr[0], .003), new T.Vector3(pr[0][0], upperPt(m, pr[0][0], .5)[1]+.005, 0), V(pr[1], .003)], .0035, lm)); return; }
      if(i < pts.length-1){ var q = pts[i+1], r = l.bungee ? .003 : .0045;
        var mt = (pr[0][0]+q[0][0])/2, my = Math.max(upperPt(m, mt, .5)[1], pr[0][1], q[0][1]);
        g.add(tube([V(pr[0], .003), new T.Vector3(mt, my+.01, 0), V(q[1], .003)], r, lm));
        g.add(tube([V(pr[1], .003), new T.Vector3(mt, my+.007, 0), V(q[0], .003)], r, lm)); } });
    if(!l.bar){ var p0 = pts[0];
      if(l.bungee){ var tg = new T.Mesh(new T.BoxGeometry(.02, .028, .018), std(0x222222, .6)); tg.position.set(p0[0][0]-.03, p0[0][1]+.004, 0); g.add(tg); }
      else [0,1].forEach(function(sd){ var p = p0[sd], s = sd ? 1 : -1; g.add(tube([V(p, .004), new T.Vector3(p[0]-.02, p[1]+.03, s*.02), new T.Vector3(p[0]-.045, p[1]+.01, s*.035), new T.Vector3(p[0]-.01, p[1]+.006, 0)], .0045, lm)); }); } }
  var x = m.x || {};
  if(x.tab){ var tab = new T.Mesh(new T.TorusGeometry(.03, .006, 8, 20, Math.PI), std(x.tab, .8)); tab.position.set(.004, F.top(m, .02) - .035, 0); tab.rotation.z = Math.PI/2; g.add(tab); }
  if(x.loop){ var lp = new T.Mesh(new T.TorusGeometry(.018, .005, 8, 20, Math.PI), std(x.loop, .8)); lp.position.set(m.op[1]+.01, F.top(m, m.op[1]+.01) - .004, 0); lp.rotation.y = Math.PI/2; g.add(lp); }
  if(x.dial){ var dp = upperPt(m, x.dial[0], vOf(x.dial[1])), dial = new T.Group(), d1 = new T.Mesh(new T.CylinderGeometry(.022, .024, .012, 24), std(0x2a2a2a, .5)), d2 = new T.Mesh(new T.CylinderGeometry(.015, .015, .014, 24), std(0xff8a00, .45));
    dial.add(d1); dial.add(d2); dial.position.set(dp[0], dp[1], dp[2] - .004); dial.rotation.x = Math.PI/2; g.add(dial); }
  (x.strap || []).forEach(function(s){ var rp = upperPt(m, s[0]-.045*.3, vOf(.3)), ring = new T.Mesh(new T.TorusGeometry(.012, .0025, 8, 4), std(0xb0b0b0, .3, {metalness: .9})); ring.position.set(rp[0], rp[1], rp[2] - .003); g.add(ring); });
  return g; }

function mount(el, id){ init();
  var r = new T.WebGLRenderer({antialias: true, alpha: true}); r.setPixelRatio(Math.min(2, window.devicePixelRatio||1));
  r.setSize(el.clientWidth, el.clientHeight); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.outputColorSpace = T.SRGBColorSpace;
  el.appendChild(r.domElement);
  var sc = new T.Scene(), cam = new T.PerspectiveCamera(28, el.clientWidth/el.clientHeight, .01, 20), m = A.M[id] || A.M.walk;
  sc.add(new T.HemisphereLight(0xf2f4ff, 0x3a3020, 1.1));
  var dl = new T.DirectionalLight(0xffffff, 2.4); dl.position.set(1.2, 2.2, 1.6); dl.castShadow = true; dl.shadow.mapSize.set(1024, 1024);
  dl.shadow.camera.left = dl.shadow.camera.bottom = -.8; dl.shadow.camera.right = dl.shadow.camera.top = .8; dl.shadow.radius = 6; sc.add(dl);
  var fl = new T.DirectionalLight(0xbfd4ff, .8); fl.position.set(-1.5, .8, -1); sc.add(fl);
  var gnd = new T.Mesh(new T.PlaneGeometry(4, 4), new T.ShadowMaterial({opacity: .35})); gnd.rotation.x = -Math.PI/2; gnd.receiveShadow = true; sc.add(gnd);
  var shoe = build(id), piv = new T.Group(); shoe.position.x = -.5; piv.add(shoe); sc.add(piv);
  var ht = 0, k; for(k=0;k<=20;k++) ht = Math.max(ht, F.top(m, k/20)); var cy = Math.max(.12, ht*.4);
  var yaw = -.85, drag = null, auto = true, live = true, cv = r.domElement; cv.style.touchAction = "none"; cv.style.display = "block";
  cv.addEventListener("pointerdown", function(e){ drag = e.clientX; auto = false; try{ cv.setPointerCapture(e.pointerId); }catch(er){} });
  cv.addEventListener("pointerup", function(){ drag = null; }); cv.addEventListener("pointercancel", function(){ drag = null; });
  cv.addEventListener("pointermove", function(e){ if(drag === null) return; yaw += (e.clientX - drag)*.012; drag = e.clientX; });
  var stop = function(){ live = false; try{ r.dispose(); }catch(er){} };
  var loop = function(){ if(!live) return; if(!document.body.contains(el)){ stop(); return; }
    if(auto) yaw += .004; piv.rotation.y = yaw; cam.position.set(0, .9, 2.25); cam.lookAt(0, cy, 0); r.render(sc, cam); requestAnimationFrame(loop); };
  loop(); return {set: function(y){ yaw = y; auto = false; }, stop: stop}; }

window.ShoeModel3D = {mount: mount, build: build};
})();
