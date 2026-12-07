/* My Ihsan 0.8.28: recitation engine for the Quran reader (follow-along, mistakes, memorise, recite-to-find).
   Uses the phone's own speech recogniser (Android SpeechRecognizer through the bridge, or the browser's), so nothing
   is sent to My Ihsan. It compares letters only: harakat and tajwid are not checked.
   Pure parts (skel, sim, align, find) are also exported for node tests. */
(function(root){
"use strict";
// Uthmani and plain spellings differ mostly in alef, hamza seats and ta marbuta: compare a consonant skeleton
function skel(t){ return String(t||"").replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g,"")
  .replace(/[إأآٱاٰء]/g,"").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/[^ء-ي\s]/g,"").trim(); }
function toks(t){ return skel(t).split(/\s+/).filter(function(x){ return x; }); }
function lev(a, b){ var m=a.length, n=b.length, p=[], c, i, j; for(j=0;j<=n;j++) p[j]=j;
  for(i=1;i<=m;i++){ c=[i]; for(j=1;j<=n;j++) c[j]=Math.min(p[j]+1, c[j-1]+1, p[j-1]+(a[i-1]===b[j-1]?0:1)); p=c; } return p[n]; }
function sim(a, b){ if(a===b) return 1; var L=Math.max(a.length, b.length); return L?1-lev(a,b)/L:0; }
var OK=0.6;
// expected: skeleton words; heard: skeleton tokens. Every heard token is used; where the reciter stopped is free.
// returns {end: expected words covered, cost, marks:[{i, st:1 ok | 2 wrong | 3 skipped, h}]}
function align(expected, heard){
  var n=expected.length, m=heard.length, C=[], B=[], i, j;
  for(i=0;i<=n;i++){ C[i]=[]; B[i]=[]; }
  C[0][0]=0; for(j=1;j<=m;j++){ C[0][j]=C[0][j-1]+0.6; B[0][j]=2; }
  for(i=1;i<=n;i++){ C[i][0]=C[i-1][0]+1; B[i][0]=1;
    for(j=1;j<=m;j++){ var s=sim(expected[i-1], heard[j-1]), d=C[i-1][j-1]+(s>=OK?(1-s)*0.5:1), u=C[i-1][j]+1, l=C[i][j-1]+0.6;
      if(d<=u && d<=l){ C[i][j]=d; B[i][j]=0; } else if(u<=l){ C[i][j]=u; B[i][j]=1; } else { C[i][j]=l; B[i][j]=2; } } }
  var best=0; for(i=1;i<=n;i++) if(C[i][m]<=C[best][m]) best=i;
  var marks=[]; i=best; j=m;
  while(i>0 || j>0){ var b=B[i][j];
    if(i>0 && j>0 && b===0){ marks.unshift({i:i-1, st:sim(expected[i-1],heard[j-1])>=OK?1:2, h:heard[j-1]}); i--; j--; }
    else if(i>0 && (j===0 || b===1)){ marks.unshift({i:i-1, st:3, h:""}); i--; }
    else j--; }
  return {end:best, cost:C[best][m], marks:marks};
}
// alts: the recogniser's alternatives ("a | b | c" already split); picks the one that fits best
function alignAlts(expected, alts){ var best=null; (alts||[]).forEach(function(t){ var h=toks(t); if(!h.length) return; var r=align(expected, h); r.n=h.length; r.score=r.cost/h.length; if(!best || r.score<best.score) best=r; }); return best; }
// recite-to-find: the ayat (indexes into an array of skeleton strings) whose words best contain what was heard
function find(index, text, max){
  var h=toks(text); if(h.length<2) return [];
  var out=[], k, w, i, hit;
  for(k=0;k<index.length;k++){ w=index[k]; hit=0;
    for(i=0;i<h.length;i++) if(w.indexOf(" "+h[i]+" ")>=0) hit++;
    if(hit>=Math.max(2, Math.ceil(h.length*0.5))) out.push([k, hit]); }
  out.sort(function(a,b){ return b[1]-a[1]; }); out=out.slice(0, 40);
  out.forEach(function(o){ var ew=index[o[0]].trim().split(" "), best=0, s;
    for(s=0;s<ew.length;s++){ var r=align(ew.slice(s, s+h.length+4), h), sc=1-r.cost/Math.max(h.length,1); if(sc>best) best=sc; }
    o[2]=best; });
  out.sort(function(a,b){ return b[2]-a[2]; });
  return out.slice(0, max||5).filter(function(o){ return o[2]>0.35; }).map(function(o){ return {k:o[0], score:Math.round(o[2]*100)}; });
}

// ---------- the microphone loop ----------
// start(H, lang, onText(alts, final), onState("listening"|"stopped"|"error", why)); keeps listening until stop()
var LS={on:false, h:null, sr:null, t:0};
function stop(H){ LS.on=false; clearTimeout(LS.t);
  try{ if(LS.h && H && H.off) H.off("speech", LS.h); }catch(e){}
  try{ if(window.Native && H && H.N && H.N.stopListen) H.N.stopListen(); }catch(e){}
  try{ if(LS.sr){ LS.sr.onend=null; LS.sr.abort(); } }catch(e){}
  LS.h=null; LS.sr=null; }
function start(H, onText, onState){
  stop(H); LS.on=true;
  if(window.Native && H.N && H.N.listen && H.on){
    if(H.N.hasPerm && !H.N.hasPerm("mic")){ var hp=function(p){ if(p.which!=="mic") return; H.off("perm", hp); if(p.granted && LS.on) start(H, onText, onState); else { LS.on=false; onState("error","perm"); } }; H.on("perm", hp); H.N.requestPerm("mic"); return; }
    var again=function(ms){ clearTimeout(LS.t); LS.t=setTimeout(function(){ if(LS.on) try{ H.N.listen("ar-SA"); }catch(e){} }, ms); };
    LS.h=function(r){ if(!LS.on || !r) return;
      if(r.ready){ onState("listening"); return; }
      if(r.err!=null){ if(r.err===6 || r.err===7 || r.err===8 || r.err===5 || r.err===11) again(r.err===8?600:150); else { LS.on=false; onState("error", r.err); } return; }
      if(r.t!=null){ onText(String(r.t).split(" | "), !!r.final); if(r.final) again(80); } };
    H.on("speech", LS.h); H.N.listen("ar-SA"); return;
  }
  var SR=window.SpeechRecognition || window.webkitSpeechRecognition; if(!SR){ LS.on=false; onState("error","none"); return; }
  var go=function(){ var r=new SR(); LS.sr=r; r.lang="ar-SA"; r.continuous=true; r.interimResults=true; r.maxAlternatives=3;
    r.onstart=function(){ onState("listening"); };
    r.onresult=function(e){ for(var i=e.resultIndex;i<e.results.length;i++){ var R=e.results[i], alts=[]; for(var a=0;a<R.length;a++) alts.push(R[a].transcript); onText(alts, R.isFinal); } };
    r.onerror=function(e){ if(e.error==="not-allowed" || e.error==="service-not-allowed"){ LS.on=false; onState("error","perm"); } };
    r.onend=function(){ if(LS.on) setTimeout(function(){ if(LS.on) go(); }, 150); };
    try{ r.start(); }catch(e){ LS.on=false; onState("error","start"); } };
  go();
}
function can(H){ if(window.Native && H && H.N && H.N.listen) return !H.N.canListen || !!H.N.canListen(); return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }

var API={skel:skel, toks:toks, sim:sim, align:align, alignAlts:alignAlts, find:find, start:start, stop:stop, can:can, on:function(){ return LS.on; }};
if(typeof module!=="undefined" && module.exports) module.exports=API; else root.QRecite=API;
})(typeof window!=="undefined"?window:this);
