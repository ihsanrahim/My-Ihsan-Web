/* My Ihsan 0.8.30: Workout › 📷 Follow (Ikut kamera), owner spec ihsan-fit-follow-cam.md (2026-12-06).
   Inside the workout player: the front camera full screen, a glowing outline of the trainer on top, the player's own 3D trainer
   moved to a corner, and a score for how well you follow. The camera and the MediaPipe pose tracker are Letters' (HurufCam):
   the same downloaded, hash-checked pack; frames stay in memory on the phone, nothing is recorded or sent.
   Outline: a hidden copy of the trainer is drawn with each body part in its own flat colour (ID pass), then a shader draws a glowing
   line where the part changes, except between parts joined in a chain (no lines at elbows, knees, shoulders, hips or the neck).
   Matching: 8 bones (upper arms, forearms, thighs, shins) as 3D directions in a body frame (hips level, facing the camera, mirrored);
   Easy tolerance 40° arms / 50° legs; a moment counts when ≥ 80% of the visible bones match (5+ visible); the trainer is also
   checked 0.1–0.5 s earlier (you always lag a little); a set passes at ≥ 80% time in pose. Floor moves: outline only, or with the
   phone sideways a side view that is scored in 2D. FitCam.open(ov, ctx) / close() / on(); test hooks in FitCam._t. */
(function(){
"use strict";
var T=null, H=null, L2=null, E=null, D=null, C=null, S=null, LR={};
// trainer bones (L = the trainer's left, on screen right) ↔ the user's landmarks on the same side of the mirrored picture
var SEGS=[["armL","elbowL",12,14],["elbowL","handL",14,16],["armR","elbowR",11,13],["elbowR","handR",13,15],
  ["legL","kneeL",24,26],["kneeL","footL",26,28],["legR","kneeR",23,25],["kneeR","footR",25,27]];
var SEGPART=[3,4,5,6,7,8,9,10];
var PART={head:1, spine:2, hip:2, armL:3, elbowL:4, handL:4, armR:5, elbowR:6, handR:6, legL:7, kneeL:8, footL:8, legR:9, kneeR:10, footR:10};
var TOL=[40,50], NEED=0.8, PASS=0.8, LAG=[0,0.1,0.2,0.3,0.4,0.5];
function dfc(){ return {on:false, corner:"tr", mini:true, floor:"view", dim:false, ok:false}; }
function fc(){ if(!D.fc) D.fc=dfc(); var d=dfc(); for(var k in d) if(D.fc[k]===undefined) D.fc[k]=d[k]; return D.fc; }

// ---------------- matching (pure, tested in tools/tests/fitcam.js) ----------------
function v3(a, b){ return [b[0]-a[0], b[1]-a[1], b[2]-a[2]]; }
function nrm(v){ var l=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2])||1; return [v[0]/l, v[1]/l, v[2]/l]; }
function angle(a, b){ var d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; return Math.acos(Math.max(-1, Math.min(1, d)))*180/Math.PI; }
// turn about the vertical so the hip line (screen-left hip → screen-right hip) points along +x: "hips level, facing the camera"
function yawFix(vs, hip){ var a=Math.atan2(hip[2], hip[0]), c=Math.cos(a), s=Math.sin(a);
  return vs.map(function(v){ return v && [v[0]*c+v[2]*s, v[1], -v[0]*s+v[2]*c]; }); }
// trainer: bone world positions (three.js: y up, the figure faces +z, the camera looks from +z) -> 8 unit vectors + the hip line
function trainerSegs(F){ var b=F.ch.bones, p={}, w=new T.Vector3();
  ["armL","elbowL","handL","armR","elbowR","handR","legL","kneeL","footL","legR","kneeR","footR"].forEach(function(n){ b[n].getWorldPosition(w); p[n]=[w.x, w.y, w.z]; });
  return {v:SEGS.map(function(g){ return nrm(v3(p[g[0]], p[g[1]])); }), hip:v3(p.legR, p.legL), p:p}; }
// user: MediaPipe world landmarks (x right in the picture, y down, z smaller = nearer) -> the trainer's frame, mirrored like the screen
function userSegs(W){ var q=function(i){ var l=W[i]; return l?[-l.x, -l.y, -(l.z||0)]:null; }, vis=function(i){ var l=W[i]; return !!l && (l.visibility==null || l.visibility>=0.5); };
  var h1=q(23), h2=q(24);
  return {v:SEGS.map(function(g){ return vis(g[2]) && vis(g[3]) ? nrm(v3(q(g[2]), q(g[3]))) : null; }), hip:h1&&h2?v3(h1, h2):[1,0,0]}; }
// one moment: which bones match (true/false, null = not visible), the matched share and whether the moment counts
function matchSegs(tr, us){ var tv=yawFix(tr.v, tr.hip), uv=yawFix(us.v, us.hip), ok=[], vis=0, good=0;
  for(var i=0;i<8;i++){ if(!uv[i]){ ok.push(null); continue; } vis++; var m=angle(tv[i], uv[i])<=TOL[i<4?0:1]; ok.push(m); if(m) good++; }
  return {ok:ok, vis:vis, good:good, frac:vis?good/vis:0, seen:vis>=5, counts:vis>=5 && good/vis>=NEED-1e-9}; }
// side view (floor moves, phone sideways): directions in the picture plane only; either side may face the camera and either way round
function flat(v){ return v && nrm([v[0], v[1], 0]); }
function matchSide(trV, usV){ var best=null;
  [false,true].forEach(function(swap){ [1,-1].forEach(function(fx){ var ok=[], vis=0, good=0;
    for(var i=0;i<8;i++){ var j=swap?(i^2):i, u=usV[j]; if(!u){ ok.push(null); continue; } vis++; var t=flat(trV[i]); u=flat([u[0]*fx, u[1], 0]);
      var m=angle(t, u)<=TOL[i<4?0:1]; ok.push(m); if(m) good++; }
    var r={ok:ok, vis:vis, good:good, frac:vis?good/vis:0, seen:vis>=5, counts:vis>=5 && good/vis>=NEED-1e-9}; if(!best || r.good>best.good) best=r; }); });
  return best; }
// the best of the trainer now and up to 0.5 s ago
function bestOf(list){ var b=null; list.forEach(function(r){ if(!b || r.good>b.good || (r.good===b.good && r.frac>b.frac)) b=r; }); return b; }

// ---------------- the outline renderer ----------------
var EDGE_FS=[
"uniform sampler2D idT; uniform vec2 px; uniform float ok[11]; uniform float glow; varying vec2 vUv;",
"float idAt(vec2 o){ return floor(texture2D(idT, vUv+o*px).r*16.0+0.5); }",
// parts joined in a chain get no line: head-torso, torso-upper arms and thighs, upper-lower arm, thigh-shin
"bool nb(float a, float b){ if(a==b) return true; float lo=min(a,b), hi=max(a,b);",
"  if(lo==1.0 && hi==2.0) return true; if(lo==2.0 && (hi==3.0||hi==5.0||hi==7.0||hi==9.0)) return true;",
"  if((lo==3.0&&hi==4.0)||(lo==5.0&&hi==6.0)||(lo==7.0&&hi==8.0)||(lo==9.0&&hi==10.0)) return true; return false; }",
"float okOf(float id){ float r=0.0; for(int i=0;i<11;i++){ if(abs(float(i)-id)<0.5) r=ok[i]; } return r; }",
"void main(){ float c=idAt(vec2(0.0)), best=0.0, part=c;",
"  for(int r=0;r<3;r++){ float rad=r==0?1.0:(r==1?2.2:3.6), w=r==0?1.0:(r==1?0.6:0.28);",
"    for(int k=0;k<8;k++){ float a=float(k)*0.7853982; float n=idAt(vec2(cos(a),sin(a))*rad);",
"      if(!nb(c,n) && w>best){ best=w; part=max(c,n); } } }",
"  if(best<=0.0) discard;",
"  vec3 col=mix(vec3(0.918,0.988,1.0), vec3(1.0,0.827,0.302), okOf(part));",
"  gl_FragColor=vec4(col, best*glow); }"].join("\n");
var QUAD_VS="varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }";
function partAttr(F){ var g=F.ch.mesh.geometry, si=g.attributes.skinIndex, sw=g.attributes.skinWeight, bones=F.ch.mesh.skeleton.bones, n=si.count, a=new Float32Array(n);
  for(var i=0;i<n;i++){ var bi=0, bw=-1; for(var k=0;k<4;k++){ var w=sw.getComponent?sw.getComponent(i,k):sw.array[i*4+k]; if(w>bw){ bw=w; bi=si.getComponent?si.getComponent(i,k):si.array[i*4+k]; } } a[i]=PART[bones[bi].name]||2; }
  g.setAttribute("part", new T.BufferAttribute(a,1)); }
function idMat(){ var m=new T.MeshBasicMaterial({side:T.DoubleSide}); m.toneMapped=false;
  m.onBeforeCompile=function(sh){ sh.vertexShader="attribute float part; varying float vPart;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvPart=part;");
    sh.fragmentShader="varying float vPart;\n"+sh.fragmentShader.replace("vec4 diffuseColor = vec4( diffuse, opacity );","vec4 diffuseColor = vec4( vPart/16.0, 0.0, 0.0, 1.0 );"); };
  m.customProgramCacheKey=function(){ return "fitcam-id"; }; return m; }
function makeGL(cv){ var r; try{ r=new T.WebGLRenderer({canvas:cv, antialias:false, alpha:false}); }catch(e){ return null; }
  r.setPixelRatio(Math.min(window.devicePixelRatio||1, 1.5)); r.setClearColor(0x0d241a, 1);
  var F=Fit3D.figure(C.sex||"m", C.col); if(F.cap) F.cap.visible=false; partAttr(F); F.ch.mesh.material=idMat();
  var sa=new T.Scene(); sa.add(F.spin); var co=new T.OrthographicCamera(-1,1,1,-1,-10,10); co.position.z=5;
  var rt=new T.WebGLRenderTarget(16,16,{minFilter:T.NearestFilter, magFilter:T.NearestFilter, depthBuffer:true});
  var sb=new T.Scene(), cq=new T.OrthographicCamera(-1,1,1,-1,0,10);
  var vq=new T.Mesh(new T.PlaneGeometry(2,2), new T.MeshBasicMaterial({depthTest:false, depthWrite:false})); vq.visible=false; sb.add(vq);
  var ok=[]; for(var i=0;i<11;i++) ok.push(0);
  var em=new T.ShaderMaterial({uniforms:{idT:{value:rt.texture}, px:{value:new T.Vector2(1/16,1/16)}, ok:{value:ok}, glow:{value:1}}, vertexShader:QUAD_VS, fragmentShader:EDGE_FS, transparent:true, depthTest:false, depthWrite:false});
  var eq=new T.Mesh(new T.PlaneGeometry(2,2), em); eq.frustumCulled=false; sb.add(eq);
  // the trainer's rest size: shoulder → hip → knee → ankle on one side, in metres
  Fit3D.pose(F, "idle", 0); var p=trainerSegs(F).p; F.chain=d3(p.armL,p.legL)+d3(p.legL,p.kneeL)+d3(p.kneeL,p.footL);
  return {r:r, F:F, sa:sa, co:co, rt:rt, sb:sb, cq:cq, vq:vq, em:em, ok:ok}; }
function d3(a,b){ return Math.sqrt(Math.pow(a[0]-b[0],2)+Math.pow(a[1]-b[1],2)+Math.pow(a[2]-b[2],2)); }

// ---------------- the window ----------------
function L(ms, en){ return L2(ms, en); }
function q(s){ return S ? S.ov.querySelector(s) : null; }
function open(ov, ctx){
  if(S) close(); T=window.THREE; C=ctx; H=ctx.H; L2=H.L2x; E=H.esc; D=ctx.D; var F0=fc();
  S={ov:ov, res:{}, step:-1, cur:null, fr:0, est:0, cx:null, cy:null, lm:null, wl:null, live:null, t0:performance.now(), hid:0};
  var lay=document.createElement("div"); lay.className="fcLay"; S.lay=lay;
  lay.innerHTML='<canvas class="fcCv" data-ib3d="off"></canvas>'; var pn=document.createElement("div"); pn.className="fcPanel hidden"; pn.id="fcPanel"; S.pn=pn;
  var ui=document.createElement("div"); ui.className="fcUi"; S.ui=ui;
  ui.innerHTML='<div class="fcHud"><div class="fcRing"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="fcr0"/><circle cx="50" cy="50" r="42" class="fcr1" id="fcRing"/></svg><b id="fcPc">–</b></div>'+
    '<button class="fcGear" id="fcGear" aria-label="'+E(L("Tetapan","Settings"))+'">⚙</button><button class="fcGear" id="fcMini" aria-label="🧍">🧍</button></div>'+
    '<div class="fcHint" id="fcHint"></div><div class="fcRes" id="fcRes"></div>'+
    '<div class="fcPose"><div class="fcPb"><i id="fcPf"></i><s></s></div><span id="fcPt"></span></div>';
  ov.insertBefore(lay, ov.firstChild); (ov.querySelector(".fpStage")||ov).appendChild(ui); ov.appendChild(pn); ov.classList.add("fc-on"); F0.on=true; C.save();
  corner();
  q("#fcGear").onclick=function(){ panel(q("#fcPanel").classList.contains("hidden")?"set":null); };
  q("#fcMini").onclick=function(){ fc().mini=true; C.save(); corner(); };
  bindCorner();
  // the outline and the camera share one WebGL canvas; without WebGL there is no outline (the score still works)
  S.gl=makeGL(q(".fcCv")); size();
  S.onRs=function(){ size(); }; window.addEventListener("resize", S.onRs);
  if(!F0.ok) return panel("intro");
  startCam();
}
function startCam(){ var HC=window.HurufCam; if(!S) return;
  if(window.__FITCAM_FAKE){ S.fake=window.__FITCAM_FAKE; loop(); return; }
  if(!HC){ hint(L("Kamera tidak tersedia","The camera is not available")); loop(); return; }
  HC.init(H);
  if(!HC.havePack()){ if(HC.canDownload()) panel("dl"); else { hint(L("Ikut kamera berfungsi dalam aplikasi telefon.","Follow camera works in the phone app.")); loop(); } return; }
  HC.perm(function(){ hint(HC.netPack&&HC.netPack()?L("Memuatkan penjejak (kali pertama ~23 MB)…","Loading the tracker (first time ~23 MB)…"):L("Menyediakan kamera…","Starting the camera…"));
    HC.start().then(function(v){ if(!S) { HC.stop(); return; } S.video=v; hint(""); })
      .catch(function(e){ var m=String(e&&e.message||e); hint(/hash|size|read|lib/.test(m)?L("Pakej penjejak rosak. Buka Huruf untuk memuat turun semula.","The tracking pack is damaged. Open Letters to download it again."):L("Kamera tidak dapat dibuka.","The camera could not be opened.")); }); },
    function(){ hint(L("Perlu kebenaran kamera.","Camera permission is needed.")); });
  loop(); }
function close(){ if(!S) return; try{ finishSet(); }catch(e){} var s=S; S=null; LR=s.res; cancelAnimationFrame(s.raf); window.removeEventListener("resize", s.onRs);
  try{ if(window.HurufCam && !window.__FITCAM_FAKE) HurufCam.stop(); }catch(e){}
  if(s.gl){ try{ s.gl.rt.dispose(); s.gl.r.dispose(); s.gl.F.ch.dispose(); if(s.vt) s.vt.dispose(); }catch(e){} }
  [s.lay, s.ui, s.pn].forEach(function(n){ if(n.parentNode) n.parentNode.removeChild(n); }); s.ov.classList.remove("fc-on","fc-tl","fc-tr","fc-bl","fc-br","fc-hide");
 }
function size(){ if(!S) return; var r=S.lay.getBoundingClientRect(), w=Math.max(120, Math.round(r.width)), h=Math.max(120, Math.round(r.height));
  S.w=w; S.h=h; if(S.gl){ S.gl.r.setSize(w,h,false); var pr=S.gl.r.getPixelRatio(), hw=Math.round(w*pr), hh=Math.round(h*pr); S.gl.rt.setSize(hw,hh); S.gl.em.uniforms.px.value.set(1/hw,1/hh); } }
function hint(t){ var h=q("#fcHint"); if(h){ h.textContent=t||""; h.style.display=t?"":"none"; } }
// corner trainer: the player's own 3D figure; tap moves it round the corners, long press hides it (🧍 brings it back)
var CORN=["tr","tl","bl","br"];
function cls(){ var f=fc(); return "fc-on fc-"+f.corner+(f.mini?"":" fc-hide"); }
function corner(){ var ov=S.ov, f=fc(); ov.classList.remove("fc-tl","fc-tr","fc-bl","fc-br","fc-hide"); cls().split(" ").forEach(function(c){ ov.classList.add(c); }); var m=q("#fcMini"); if(m) m.style.display=f.mini?"none":""; }
function bindCorner(){ var fig=S.ov.querySelector(".fpFig"); if(!fig || fig._fc) return; fig._fc=1; var t0=0, x0=0, y0=0, lp=null;
  fig.addEventListener("pointerdown", function(e){ if(!S) return; t0=Date.now(); x0=e.clientX; y0=e.clientY; clearTimeout(lp); lp=setTimeout(hide, 650); }, true);
  var hide=function(){ if(!S || !t0) return; fc().mini=false; C.save(); corner(); t0=0; };
  fig.addEventListener("pointerup", function(e){ clearTimeout(lp); if(!S || !t0) return; if(Date.now()-t0>=650) return hide(); if(Date.now()-t0<400 && Math.abs(e.clientX-x0)<10 && Math.abs(e.clientY-y0)<10){ var f=fc(); f.corner=CORN[(CORN.indexOf(f.corner)+1)%4]; C.save(); corner(); } t0=0; }, true);
  fig.addEventListener("pointercancel", function(){ clearTimeout(lp); }, true); }
function seg(id, opts, cur){ return '<div class="fcSeg">'+opts.map(function(o){ return '<button class="'+(String(cur)===String(o[0])?"on":"")+'" data-fc="'+id+'" data-v="'+o[0]+'">'+o[1]+'</button>'; }).join("")+'</div>'; }
function panel(kind){ var p=q("#fcPanel"); if(!p) return; if(!kind){ p.classList.add("hidden"); return; } var f=fc(), h;
  if(kind==="intro") h='<b>📷 '+E(L("Ikut kamera","Follow camera"))+'</b><p>'+E(L("Berdiri 2–3 langkah dari telefon supaya seluruh badan kelihatan. Masuk ke dalam garis bercahaya dan ikut jurulatih. Bahagian yang betul bertukar emas.","Stand 2–3 steps from the phone so your whole body shows. Step into the glowing outline and follow the trainer. Parts you get right turn gold."))+'</p>'+
    '<p class="mut">🔒 '+E(L("Kamera diproses dalam telefon ini sahaja. Tiada video dirakam, disimpan atau dihantar.","The camera is processed on this phone only. No video is recorded, saved or sent."))+'</p><button class="btn gold full" id="fcOk">✓ '+E(L("Mula","Start"))+'</button>';
  else if(kind==="dl") h='<b>⬇️ '+E(L("Pakej penjejak","Tracking pack"))+'</b><p>'+E(L("Sekali sahaja, kira-kira "+HurufCam.packMB()+" MB (sama seperti Huruf). Guna Wi-Fi jika boleh.","One time only, about "+HurufCam.packMB()+" MB (the same as Letters). Use Wi-Fi if you can."))+'</p><div class="fcDlB"><i id="fcDlB"></i></div><div class="mut tiny" id="fcDlT"></div><button class="btn gold full" id="fcDl">⬇️ '+E(L("Muat turun","Download"))+'</button>';
  else h='<b>⚙ '+E(L("Ikut kamera","Follow camera"))+'</b>'+
    '<div class="fcL">'+E(L("Gerakan lantai","Floor moves"))+'</div>'+seg("floor",[["view",L("Ikut sahaja","Follow only")],["side",L("Telefon sisi (dinilai)","Phone sideways (scored)")]],f.floor)+
    '<div class="fcL">'+E(L("Kamera","Camera"))+'</div>'+seg("dim",[["false",L("Biasa","Normal")],["true",L("Malap (garis lebih jelas)","Dimmed (clearer outline)")]],f.dim)+
    '<div class="fcL">'+E(L("Jurulatih kecil","Small trainer"))+'</div>'+seg("mini",[["true",L("Tunjuk","Show")],["false",L("Sembunyi","Hide")]],f.mini)+
    '<div class="mut tiny">'+E(L("Ketik jurulatih kecil untuk alih ke sudut lain, tekan lama untuk sembunyi.","Tap the small trainer to move it to another corner, long-press to hide it."))+'</div><button class="btn full" id="fcDone">✓ '+E(L("Siap","Done"))+'</button>';
  p.innerHTML=h; p.classList.remove("hidden");
  [].forEach.call(p.querySelectorAll("[data-fc]"), function(b){ b.onclick=function(){ var k=b.getAttribute("data-fc"), v=b.getAttribute("data-v"); f[k]=v==="true"?true:v==="false"?false:v; C.save(); corner(); panel("set"); }; });
  var ok=p.querySelector("#fcOk"); if(ok) ok.onclick=function(){ f.ok=true; C.save(); panel(null); startCam(); };
  var dn=p.querySelector("#fcDone"); if(dn) dn.onclick=function(){ panel(null); };
  var dl=p.querySelector("#fcDl"); if(dl) dl.onclick=function(){ dl.disabled=true; var fs=HurufCam.files(), id="fitcam"+Date.now(), tx=p.querySelector("#fcDlT"), bar=p.querySelector("#fcDlB");
    var hd=function(r){ if(r.id!==id) return; bar.style.width=Math.round(100*r.done/Math.max(1,r.total))+"%"; tx.textContent=r.done+" / "+r.total;
      if(r.end){ H.off("qdl",hd); if(!r.fail && r.done===r.total){ panel(null); startCam(); } else { tx.textContent=L("Muat turun tidak lengkap. Cuba lagi.","The download did not finish. Try again."); dl.disabled=false; } } };
    H.on("qdl",hd); H.N.qDownload(id, JSON.stringify(fs.map(function(x){ return {u:x.u, f:"huruf/mp/"+x.f}; }))); };
}

// ---------------- each frame ----------------
function vmap(){ var v=S.video, vw=v&&v.videoWidth||640, vh=v&&v.videoHeight||480, sc=Math.max(S.w/vw, S.h/vh); return {vw:vw, vh:vh, sc:sc, ox:(S.w-vw*sc)/2, oy:(S.h-vh*sc)/2}; }
function toScr(p, m){ return {x:S.w-(m.ox+p.x*m.vw*m.sc), y:m.oy+p.y*m.vh*m.sc, v:p.visibility==null?1:p.visibility}; }
function loop(){ if(!S) return; S.raf=requestAnimationFrame(loop); if(document.hidden) return;
  if(S.fake){ var fk=S.fake(); if(fk){ S.lm=fk.lm; S.wl=fk.world; S.fr++; score(); } else { S.lm=S.wl=null; score(); } }
  else if(S.video && window.HurufCam) HurufCam.detect(function(lm, wl){ if(!S) return; S.lm=lm||null; S.wl=wl||null; S.fr++; score(); });
  draw(); }
function stepNow(){ var x=C.step(); if(!x) return null; return x; }
// the trainer now and 0.1–0.5 s ago (posed on the hidden copy); ends on "now" so the outline shows the current pose
function trainerSamples(id, ph, sp, side){ var F=S.gl?S.gl.F:S.F2, out=[];
  if(!F){ F=S.F2=Fit3D.figure(C.sex||"m", C.col); }
  F.spin.rotation.y=side?Math.PI/2:0;
  for(var j=LAG.length-1;j>=0;j--){ Fit3D.pose(F, id, ph-LAG[j]*sp); out.unshift(trainerSegs(F)); }
  return out; }
function mode(id){ var fl=Fit3D.floor(id), land=S.w>S.h; return !fl?"front":(fc().floor==="side" && land?"side":"view"); }
function score(){
  var x=stepNow(), f3=C.f3(); if(!x || !f3) return; var ck=f3.clock(), id=ck.id, md=mode(x.id);
  // a new step: close the last work set
  if(x.i!==S.step){ finishSet(); S.step=x.i; S.cur=x.k==="work"?{id:x.id, n:0, seen:0, good:0, md:md}:null; }
  var tr=trainerSamples(id, ck.ph, ck.sp, md==="side");
  if(!S.wl){ S.live=null; return; }
  var us=userSegs(S.wl), r;
  if(md==="side") r=bestOf(tr.map(function(t){ return matchSide(t.v, us.v); }));
  else r=bestOf(tr.map(function(t){ return matchSegs(t, us); }));
  S.live=r;
  if(S.cur && C.run() && md!=="view"){ S.cur.n++; if(r.seen){ S.cur.seen++; if(r.counts) S.cur.good++; } }
  else if(S.cur && C.run()) S.cur.n++; }
function finishSet(){ var c=S.cur; if(!c || !c.n) return; S.cur=null; var res;
  if(c.md==="view") res={id:c.id, p:null, why:"floor"};
  else if(c.seen<c.n*0.5) res={id:c.id, p:null, why:"seen"};
  else res={id:c.id, p:Math.round(100*c.good/c.seen)};
  S.res[S.step]=res; if(C.onSet) C.onSet(S.step, res); badge(res); }
function badge(r){ var b=q("#fcRes"); if(!b) return; clearTimeout(S.bt);
  b.className="fcRes "+(r.p==null?"na":r.p>=PASS*100?"ok":"no");
  b.innerHTML=r.p==null?(r.why==="floor"?"":'👀 '+E(L("Tidak kelihatan","Not seen"))):(r.p>=PASS*100?'✓ '+E(L("Lulus","Passed"))+' <b>'+r.p+'%</b>':'↻ '+E(L("Cuba lagi","Try again"))+' <b>'+r.p+'%</b>');
  if(!b.innerHTML){ b.className="fcRes"; return; }
  S.bt=setTimeout(function(){ if(b) b.className="fcRes"; }, 2600); }
// where to draw the outline: the trainer's size matches yours (shoulder → ankle) and it stands on your hips
function place(m){ var lm=S.lm, G=S.gl, F=G.F, w=S.w, h=S.h, k, hx, hy;
  var hp=trainerSegs(F).p, th=[(hp.legL[0]+hp.legR[0])/2, (hp.legL[1]+hp.legR[1])/2];
  if(lm){ var P=function(i){ return toScr(lm[i], m); }, dd=function(a,b){ return Math.hypot(a.x-b.x, a.y-b.y); }, ch=0, n=0;
    [[11,23,25,27],[12,24,26,28]].forEach(function(s){ var a=P(s[0]), b=P(s[1]), c=P(s[2]), d=P(s[3]); if(a.v>0.5 && b.v>0.5){ ch+=dd(a,b)+(c.v>0.5?dd(b,c):dd(a,b)*0.8)+(c.v>0.5 && d.v>0.5?dd(c,d):dd(a,b)*0.8); n++; } });
    if(n){ ch/=n; S.est=Math.max(ch, (S.est||ch)*0.985); var h1=P(23), h2=P(24); hx=(h1.x+h2.x)/2; hy=(h1.y+h2.y)/2; } }
  if(S.est && hx!=null){ k=F.chain/S.est; } else { k=(Fit3D.floor(C.f3().clock().id) && w<h?2.1/(w*0.92):1.85/(h*0.64)); hx=w/2; hy=h*0.5; }
  S.k=S.k?S.k+(k-S.k)*0.15:k; S.cx=S.cx==null?hx:S.cx+(hx-S.cx)*0.25; S.cy=S.cy==null?hy:S.cy+(hy-S.cy)*0.25;
  var co=G.co, vw=w*S.k, vh=h*S.k, cx=th[0]-(S.cx-w/2)*S.k, cy=th[1]+(S.cy-h/2)*S.k;
  co.left=cx-vw/2; co.right=cx+vw/2; co.top=cy+vh/2; co.bottom=cy-vh/2; co.updateProjectionMatrix(); }
function draw(){ var G=S.gl, r=S.live, x=stepNow();
  // HUD: match ring, time in pose for this set, hints
  var pc=r && r.seen?Math.round(r.frac*100):null, ring=q("#fcRing"), Lr=2*Math.PI*42;
  if(ring){ ring.style.strokeDasharray=Lr; ring.style.strokeDashoffset=Lr*(1-(pc||0)/100); ring.classList.toggle("ok", !!(r && r.counts)); }
  var pt=q("#fcPc"); if(pt) pt.textContent=pc==null?"–":pc+"%";
  var md=x?mode(x.id):"front", c=S.cur, tp=c && c.seen?Math.round(100*c.good/c.seen):0, pf=q("#fcPf"), pl=q("#fcPt");
  if(pf){ pf.style.width=tp+"%"; pf.className=tp>=PASS*100?"ok":""; }
  if(pl) pl.textContent=!c?(x && (x.k==="rest"||x.k==="rr")?L("Rehat","Rest"):x && x.k==="work"?"":L("Bersedia","Get ready")):md==="view"?L("Gerakan lantai: ikut sahaja","Floor move: follow only"):L("Dalam pose ","In pose ")+tp+"%";
  if(!q("#fcPanel") || q("#fcPanel").classList.contains("hidden")){
    var hn=""; if(S.video || S.fake){ if(!S.lm) hn=L("Berdiri 2 langkah ke belakang","Stand 2 steps back");
      else if(r && r.vis<5) hn=L("Undur sedikit supaya kaki kelihatan","Step back so your feet show");
      else if(x && Fit3D.floor(x.id) && S.w<S.h && fc().floor==="side") hn=L("Pusing telefon ke sisi untuk gerakan lantai","Turn the phone sideways for floor moves");
      else if(r && !r.counts && r.frac>=0.6) hn=L("Hampir!","Almost!"); }
    if(hn!==S.hn && (S.video || S.fake)){ S.hn=hn; hint(hn); } }
  if(!G) return;
  // parts that match glow gold
  var ok=G.ok; for(var i=0;i<11;i++) ok[i]=0; if(r && r.ok) r.ok.forEach(function(v,i){ if(v) ok[SEGPART[i]]=1; }); if(r && r.counts){ ok[1]=1; ok[2]=1; }
  var m=vmap(); place(m);
  if(S.video && S.video.videoWidth){ if(!S.vt){ S.vt=new T.VideoTexture(S.video); if(T.SRGBColorSpace) S.vt.colorSpace=T.SRGBColorSpace; S.vt.minFilter=T.LinearFilter; S.vt.generateMipmaps=false; G.vq.material.map=S.vt; G.vq.material.needsUpdate=true; }
    var rx=S.w/(m.vw*m.sc), ry=S.h/(m.vh*m.sc); S.vt.repeat.set(-rx, ry); S.vt.offset.set((1+rx)/2, (1-ry)/2); G.vq.material.color.setScalar(fc().dim?0.45:1); G.vq.visible=true; }
  G.r.setRenderTarget(G.rt); G.r.setClearColor(0x000000, 1); G.r.clear(); G.r.render(G.sa, G.co);
  G.r.setRenderTarget(null); G.r.setClearColor(0x0d241a, 1); G.r.clear(); G.r.render(G.sb, G.cq); }

window.FitCam={open:open, close:close, cls:cls, on:function(){ return !!S; }, results:function(){ return S?S.res:LR; },
  _t:{edge:function(ids, w, h){ T=window.THREE; var cv=document.createElement("canvas"); cv.width=w; cv.height=h; var r=new T.WebGLRenderer({canvas:cv}), d=new Uint8Array(w*h*4);
      for(var i=0;i<w*h;i++){ d[i*4]=Math.round(ids[i]/16*255); d[i*4+3]=255; }
      var tx=new T.DataTexture(d, w, h); tx.minFilter=tx.magFilter=T.NearestFilter; tx.needsUpdate=true; var ok=[]; for(i=0;i<11;i++) ok.push(0);
      var m=new T.ShaderMaterial({uniforms:{idT:{value:tx}, px:{value:new T.Vector2(1/w,1/h)}, ok:{value:ok}, glow:{value:1}}, vertexShader:QUAD_VS, fragmentShader:EDGE_FS, transparent:true});
      var sc=new T.Scene(), q2=new T.Mesh(new T.PlaneGeometry(2,2), m); q2.frustumCulled=false; sc.add(q2); var rt=new T.WebGLRenderTarget(w,h), out=new Uint8Array(w*h*4);
      r.setRenderTarget(rt); r.setClearColor(0,0); r.clear(); r.render(sc, new T.Camera()); r.readRenderTargetPixels(rt,0,0,w,h,out); r.dispose();
      var a=[]; for(i=0;i<w*h;i++) a.push(out[i*4+3]); return a; },
    userSegs:userSegs, trainerSegs:trainerSegs, matchSegs:matchSegs, matchSide:matchSide, bestOf:bestOf, yawFix:yawFix, S:function(){ return S; },
    // landmarks made from the trainer's own pose (what a perfect copy would give the tracker), for tests
    fake:function(id, ph, side){ T=window.THREE; var F=fakeF(); F.spin.rotation.y=side?Math.PI/2:0; Fit3D.pose(F, id, ph); var p=trainerSegs(F).p, W=[], I=[];
      for(var i=0;i<33;i++){ W.push({x:0,y:0,z:0,visibility:0}); I.push({x:0.5,y:0.5,visibility:0}); }
      var map={12:"armL",14:"elbowL",16:"handL",11:"armR",13:"elbowR",15:"handR",24:"legL",26:"kneeL",28:"footL",23:"legR",25:"kneeR",27:"footR"};
      for(var k in map){ var v=p[map[k]]; W[k]={x:-v[0], y:-v[1], z:-v[2], visibility:0.99}; I[k]={x:0.5+v[0]*0.22, y:0.92-v[1]*0.22, visibility:0.99}; }
      return {world:W, lm:I}; }}};
var FF=null; function fakeF(){ if(!FF) FF=Fit3D.figure("m"); return FF; }
})();
