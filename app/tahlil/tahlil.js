/* 0.8.79 (owner): Iman › Amal › Tahlil: a clean step-by-step guide for Yasin & Tahlil with a counter on every repeated zikir.
   Sticky top: title, progress, Malay/English meaning switches and ⌃ (collapse all). Each step opens in place; one open at a time.
   Surah Yasin starts hidden as one card; tapping it opens the real Quran reader in a window (its own sticky top, whose ‹ collapses it,
   and the Quran's sticky bottom player). Arabic in Scheherazade; Quran text, Saheeh International and Basmeih come from the Quran data.
   Storage: localStorage ihsan_tahlil {done, cnt, open, names, ms, en, yd}. ES5. */
(function(){
var H, box, ST, DATA, SUR={}, MS=null, msTry=false, yasinOn=false, ydMax=0;
var KEY="ihsan_tahlil";
function E(s){ return H.esc(String(s==null?"":s)); }
function L(ms, en){ return H.L2x(ms, en); }
function loadST(){ var s=H.load(KEY, null)||{}; s.done=s.done||{}; s.cnt=s.cnt||{}; s.names=s.names||[]; if(s.ms==null) s.ms=true; if(s.en==null) s.en=true; return s; }
function saveST(){ H.save(KEY, ST); }
function steps(){ return DATA.STEPS; }
function stepOf(id){ var r=null; steps().forEach(function(s){ if(s.id===id) r=s; }); return r; }
function nextOf(id){ var L0=steps(); for(var i=0;i<L0.length;i++) if(L0[i].id===id) return L0[i+1]||null; return null; }
function doneN(){ return steps().filter(function(s){ return ST.done[s.id]; }).length; }
function view(){ return document.getElementById("view"); }

// ---- Quran text (Arabic from the app's tajwid data, English bundled, Malay = the reader's downloaded Basmeih)
function segTxt(segs){ return segs.map(function(sg){ return typeof sg==="string"?sg:sg[0]; }).join(""); }
function needSur(n, cb){ if(SUR[n]){ cb(); return; } H.quran(function(){ QuranView.surah(n, function(d){ SUR[n]=d; cb(); }); }); }
function enOf(s, a){ return window.QEN && window.QuranView ? window.QEN[QuranView.idx(s, a)] : null; }
function msOf(s, a){ if(!MS && !msTry){ msTry=true; try{ if(window.Native && H.N.qRead){ var t=H.N.qRead("quran/tr/ms.json"); if(t){ var x=JSON.parse(t); if(x && x.length===6236) MS=x; } } }catch(e){} }
  return MS && window.QuranView ? MS[QuranView.idx(s, a)] : null; }
function msGet(btn){ btn.disabled=true; btn.textContent=L("Memuat turun…","Downloading…");
  H.fetch("https://api.alquran.cloud/v1/quran/ms.basmeih", function(status, body){ var arr=null;
    try{ var j=JSON.parse(body); arr=[]; j.data.surahs.forEach(function(s){ s.ayahs.forEach(function(a){ arr.push(String(a.text||"").trim()); }); }); }catch(e){ arr=null; }
    if(!arr || arr.length!==6236){ btn.disabled=false; btn.textContent=L("Cuba lagi","Try again"); H.toast(L("Muat turun gagal. Semak internet.","Download failed. Check the internet.")); return; }
    MS=arr; if(window.Native && H.N.qWrite) try{ H.N.qWrite("quran/tr/ms.json", JSON.stringify(arr)); }catch(e){}
    H.toast(L("Terjemahan Melayu sedia","Malay translation ready")); draw(); }); }

// ---- names of the deceased (Doa Tahlil)
function nameTxt(x){ return (x.n||"").trim()+((x.p||"").trim()?(x.f?" binti ":" bin ")+x.p.trim():""); }
function namesHtml(){ var L0=ST.names.length?ST.names:[{n:"",p:"",f:false}];
  return '<div class="tlNames"><div class="tlNh">🕊 '+L("Nama arwah","Names of the deceased")+'<small>'+L("Disimpan untuk kali seterusnya","Kept for next time")+'</small></div>'+
    L0.map(function(x, i){ return '<div class="tlNr"><input class="tlNi" data-nn="'+i+'" maxlength="40" autocapitalize="words" placeholder="'+L("Nama","Name")+'" value="'+E(x.n)+'">'+
      '<button class="tlNg'+(x.f?' f':'')+'" data-ng="'+i+'">'+(x.f?"binti":"bin")+'</button><input class="tlNi" data-np="'+i+'" maxlength="40" autocapitalize="words" placeholder="'+L("Nama bapa","Father's name")+'" value="'+E(x.p)+'">'+
      '<button class="tlNx" data-nx="'+i+'" aria-label="'+L("Buang","Remove")+'">✕</button></div>'; }).join("")+
    '<button class="tlNa" id="tlNa">＋ '+L("Tambah nama","Add a name")+'</button></div>'; }
function grabNames(){ var L0=[]; Array.prototype.forEach.call(box.querySelectorAll("[data-nn]"), function(i){ var k=+i.getAttribute("data-nn"), p=box.querySelector('[data-np="'+k+'"]'), g=box.querySelector('[data-ng="'+k+'"]');
  L0.push({n:H.cap(i.value).slice(0,40), p:H.cap(p?p.value:"").slice(0,40), f:!!(g && g.classList.contains("f"))}); }); ST.names=L0.filter(function(x){ return x.n||x.p; }); saveST(); }

// ---- one step's body
function mean(ms, en){ var h=''; if(ST.ms && ms) h+='<div class="tlMs">'+E(ms)+'</div>'; if(ST.en && en) h+='<div class="tlEn">'+E(en)+'</div>'; return h; }
function arB(ar, cls){ return '<div class="tlAr'+(cls?' '+cls:'')+'" dir="rtl" lang="ar">'+E(ar)+'</div>'; }
function para(p, sid, i){ var h='<div class="tlP">'+arB(p.ar);
  if(p.n){ var c=(ST.cnt[sid+"."+i]||0); h+='<button class="tlMini'+(c>=p.n?' ok':'')+'" data-pc="'+sid+'.'+i+'" data-pn="'+p.n+'">'+(c>=p.n?'✓ ':'')+c+' / '+p.n+'</button>'; }
  return h+mean(p.ms, p.en)+'</div>'; }
var enTry=false;
function enNeed(){ if(window.QEN || enTry) return; enTry=true; H.loadEn(draw); }
function qBody(s){ enNeed(); if(!SUR[s.s]){ needSur(s.s, draw); return '<div class="mut small">'+L("Memuatkan…","Loading…")+'</div>'; }
  var d=SUR[s.s], h='';
  if(s.bas && SUR[1]) h+=arB(segTxt(SUR[1].t[0]), "tlBas"); else if(s.bas) needSur(1, draw);
  var msNeed=false;
  for(var a=s.a; a<=s.b; a++){ var ms=msOf(s.s, a), en=enOf(s.s, a); if(ST.ms && !ms) msNeed=true;
    h+='<div class="tlP">'+arB(segTxt(d.t[a-1])+' ﴿'+arNum(a)+'﴾')+mean(ms, en)+'</div>'; }
  if(msNeed) h+='<button class="tlMsGet" id="tlMsGet">⬇ '+L("Muat turun terjemahan Melayu al-Quran (sekali)","Download the Malay Quran translation (once)")+'</button>';
  h+='<div class="tlRef">'+E(QuranView.sname(s.s))+' '+s.s+':'+(s.a===s.b?s.a:s.a+'–'+s.b)+'</div>';
  return h; }
function arNum(n){ return String(n).replace(/[0-9]/g, function(d){ return "٠١٢٣٤٥٦٧٨٩".charAt(+d); }); }
// the doa paragraph that carries the names; redrawn in place while typing, so a tap on the next box is never lost
function namesPara(p){
  var M=ST.names.filter(function(x){ return !x.f; }), F=ST.names.filter(function(x){ return x.f; }), nm=function(x){ return '<span class="tlNm" dir="ltr">'+E(nameTxt(x))+'</span>'; };
  var ar=E(p.ar)+' '+(M.length||!F.length?E(p.arM).replace("{N}", M.length?M.map(nm).join("، "):'<span class="tlNm" dir="ltr">……</span>'):'')+' '+(F.length?E(p.arF).replace("{N}", F.map(nm).join("، ")):'');
  var who=ST.names.length?ST.names.map(nameTxt).join(", "):"……";
  return '<div class="tlP tlNP"><div class="tlAr" dir="rtl" lang="ar">'+ar+'</div>'+mean(p.ms.replace("{N}", who), p.en.replace("{N}", who))+'</div>'; }
function namesRefresh(){ var el=box.querySelector(".tlNP"), s0=null; steps().forEach(function(s){ if(s.k==="names") s0=s; }); if(!el || !s0) return;
  s0.p.forEach(function(p){ if(p.names) el.outerHTML=namesPara(p); }); }
function body(s){
  var h='';
  if(s.k==="q") h+=qBody(s);
  else if(s.k==="names"){ h+=namesHtml(); s.p.forEach(function(p, i){
      h+=p.names?namesPara(p):para(p, s.id, i); }); }
  else if(s.p) s.p.forEach(function(p, i){ h+=para(p, s.id, i); });
  else { h+=arB(s.ar)+mean(s.ms, s.en); if(s.ref) h+='<div class="tlRef">'+E(s.ref)+'</div>'; }
  if(s.after) h+='<div class="tlAfter"><small>'+L("Selepas setiap kali","After each time")+'</small>'+arB(s.after.ar)+mean(s.after.ms, s.after.en)+'</div>';
  if(s.then) h+='<div class="tlAfter"><small>'+L("Kemudian","Then")+'</small>'+arB(s.then.ar)+mean(s.then.ms, s.then.en)+'</div>';
  // the counter, or Done
  var c=ST.cnt[s.id]||0, n=s.n||1, dn=!!ST.done[s.id];
  if(n>1){ var pc=Math.min(1, c/n), R=34, C=2*Math.PI*R;
    h+='<button class="tlCnt'+(dn?' ok':'')+'" data-cnt="'+s.id+'"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="'+R+'" class="tlCr0"/><circle cx="40" cy="40" r="'+R+'" class="tlCr1" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+(C*(1-pc)).toFixed(1)+'"/></svg>'+
      '<b>'+c+'</b><small>/ '+n+'</small></button><div class="tlCh">'+(dn?'✓ '+L("Selesai","Done"):L("Ketik bulatan setiap kali","Tap the circle each time")+(window.Native?' · '+L("atau butang volum","or a volume button"):''))+(c?' · <a href="#" data-rst="'+s.id+'">'+L("Mula semula","Reset")+'</a>':'')+'</div>'; }
  else h+='<button class="tlDone'+(dn?' ok':'')+'" data-dn="'+s.id+'">'+(dn?'✓ '+L("Selesai","Done"):L("Selesai, seterusnya ›","Done, next ›"))+'</button>';
  return h; }

// ---- the page
function draw(){ if(!box || !document.body.contains(box)) return; if(yasinOn){ return; }
  var sc=view()?view().scrollTop:0, tot=steps().length, dn=doneN(), no=0;
  var h='<div class="tlTop"><div class="tlTr"><div class="tlTt"><b>'+L("Yasin & Tahlil","Yasin & Tahlil")+'</b><small>'+dn+' / '+tot+' '+L("langkah","steps")+'</small></div>'+
    '<button class="tlTg'+(ST.ms?' on':'')+'" data-tg="ms">BM</button><button class="tlTg'+(ST.en?' on':'')+'" data-tg="en">EN</button>'+
    '<button class="tlTg" id="tlCol" aria-label="'+L("Tutup semua","Collapse all")+'">⌃</button></div><div class="tlBar"><i style="width:'+Math.round(dn*100/tot)+'%"></i></div></div>';
  DATA.SEC.forEach(function(sc0, si){ var L0=steps().filter(function(s){ return s.sec===sc0[0]; });
    h+='<div class="tlSec"><div class="tlSh"><span>'+(si+1)+'</span><b>'+E(L(sc0[1], sc0[2]))+'</b><small>'+E(L(sc0[3], sc0[4]))+'</small></div>';
    L0.forEach(function(s){ no++; var dn1=!!ST.done[s.id], op=ST.open===s.id;
      if(s.k==="y"){ h+='<button class="tlYas'+(dn1?' ok':'')+'" id="tlYas"><span class="tlYi">يس</span><span class="tlYt"><b>'+L("Surah Yasin","Surah Yasin")+'</b><small>'+L("83 ayat · ~25 minit · ketik untuk buka","83 ayat · ~25 min · tap to open")+'</small></span><span class="tlYo">'+(dn1?'✓':'›')+'</span></button>'; return; }
      h+='<div class="tlSt'+(op?' op':'')+(dn1?' ok':'')+'" id="tl-'+s.id+'"><button class="tlRow" data-tl="'+s.id+'"><span class="tlNo">'+(dn1?'✓':no)+'</span><span class="tlT">'+E(L(s.t[0], s.t[1]))+'</span>'+((s.n||1)>1?'<span class="tlX">×'+s.n+'</span>':'')+'<span class="tlCv">'+(op?'⌃':'⌄')+'</span></button>'+
        (op?'<div class="tlBody">'+body(s)+'</div>':'')+'</div>'; });
    h+='</div>'; });
  h+='<div class="tlFoot">'+(dn?'<button class="tlReset" id="tlReset">↺ '+L("Mula semula semua","Start again")+'</button>':'')+
    '<div class="mut tiny">'+L("Susunan mengikut kaifiat tahlil yang biasa di Malaysia. Teks al-Quran: KFGQPC Uthmani; terjemahan: Abdullah Muhammad Basmeih dan Saheeh International. Zikir dan doa ditulis semula oleh aplikasi, maknanya terjemahan aplikasi: draf, perlu disemak oleh ustaz.",
      "The order follows the usual Malaysian tahlil. Quran text: KFGQPC Uthmani; translations: Abdullah Muhammad Basmeih and Saheeh International. The zikir and doa are typed by the app and their meanings are the app's own translation: a draft, to be checked by an ustaz.")+'</div></div>';
  box.innerHTML='<div class="tlW">'+h+'</div>';
  if(view()) view().scrollTop=sc; bind(); volSet(); }
function openStep(id, scroll){ ST.open=id; saveST(); draw(); if(scroll!==false){ var e=box.querySelector("#tl-"+id); if(e && view()){ var top=box.querySelector(".tlTop"), off=top?top.offsetHeight:0;
  view().scrollTop+= e.getBoundingClientRect().top-view().getBoundingClientRect().top-off-6; } } }
function finish(id){ ST.done[id]=1; saveST(); if(H.N.vibrate) try{ H.N.vibrate(70); }catch(e){}
  var nx=nextOf(id); if(!nx){ ST.open=null; saveST(); draw(); H.toast(L("Tahlil selesai. Semoga diterima Allah.","Tahlil complete. May Allah accept it.")); return; }
  if(nx.k==="y"){ ST.open=null; saveST(); draw(); var y=box.querySelector("#tlYas"); if(y && view()) view().scrollTop+=y.getBoundingClientRect().top-view().getBoundingClientRect().top-80; return; }
  setTimeout(function(){ openStep(nx.id); }, 350); }
function tap(id){ var s=stepOf(id); if(!s) return; var c=(ST.cnt[id]||0)+1; if(c>s.n) return; ST.cnt[id]=c; saveST();
  if(H.N.vibrate) try{ H.N.vibrate(c>=s.n?0:18); }catch(e){}
  var b=box.querySelector('[data-cnt="'+id+'"]'); if(b && c<s.n){ var R=34, C=2*Math.PI*R; b.querySelector("b").textContent=c; b.querySelector(".tlCr1").setAttribute("stroke-dashoffset", (C*(1-c/s.n)).toFixed(1)); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); return; }
  if(c>=s.n) finish(id); }
function volSet(){ var s=ST.open && stepOf(ST.open); H.vol(!yasinOn && s && (s.n||1)>1 && !ST.done[s.id] ? function(){ if(box && document.body.contains(box) && ST.open===s.id) tap(s.id); } : null); }
function bind(){
  box.querySelectorAll("[data-tl]").forEach(function(b){ b.onclick=function(){ var id=b.getAttribute("data-tl"); if(ST.open===id){ ST.open=null; saveST(); draw(); } else openStep(id); }; });
  box.querySelectorAll("[data-tg]").forEach(function(b){ b.onclick=function(){ var k=b.getAttribute("data-tg"); ST[k]=!ST[k]; saveST(); draw(); }; });
  var c=box.querySelector("#tlCol"); if(c) c.onclick=function(){ ST.open=null; saveST(); draw(); if(view()) view().scrollTop=0; };
  box.querySelectorAll("[data-cnt]").forEach(function(b){ b.onclick=function(){ tap(b.getAttribute("data-cnt")); }; });
  box.querySelectorAll("[data-dn]").forEach(function(b){ b.onclick=function(){ var id=b.getAttribute("data-dn"); if(ST.done[id]){ delete ST.done[id]; saveST(); draw(); return; } if(stepOf(id).k==="names") grabNames(); finish(id); }; });
  box.querySelectorAll("[data-rst]").forEach(function(a){ a.onclick=function(e){ e.preventDefault(); var id=a.getAttribute("data-rst"); delete ST.cnt[id]; delete ST.done[id]; saveST(); draw(); }; });
  box.querySelectorAll("[data-pc]").forEach(function(b){ b.onclick=function(){ var k=b.getAttribute("data-pc"), n=+b.getAttribute("data-pn"), c2=Math.min(n,(ST.cnt[k]||0)+1); ST.cnt[k]=c2; saveST(); if(H.N.vibrate) try{ H.N.vibrate(18); }catch(e){} b.textContent=(c2>=n?'✓ ':'')+c2+' / '+n; b.classList.toggle("ok", c2>=n); }; });
  var y=box.querySelector("#tlYas"); if(y) y.onclick=yasinOpen;
  var r=box.querySelector("#tlReset"); if(r) r.onclick=function(){ if(!confirm(L("Kosongkan semua tanda dan kiraan?","Clear all ticks and counts?"))) return; ST.done={}; ST.cnt={}; ST.open=null; ST.yd=0; saveST(); draw(); if(view()) view().scrollTop=0; };
  var mg=box.querySelector("#tlMsGet"); if(mg) mg.onclick=function(){ msGet(mg); };
  // names: typing keeps them; bin/binti; add; remove
  box.querySelectorAll("[data-nn],[data-np]").forEach(function(i){ i.onchange=function(){ i.value=H.cap(i.value); grabNames(); namesRefresh(); }; });
  box.querySelectorAll("[data-ng]").forEach(function(b){ b.onclick=function(){ b.classList.toggle("f"); b.textContent=b.classList.contains("f")?"binti":"bin"; grabNames(); namesRefresh(); }; });
  box.querySelectorAll("[data-nx]").forEach(function(b){ b.onclick=function(){ grabNames(); ST.names.splice(+b.getAttribute("data-nx"), 1); saveST(); draw(); }; });
  var na=box.querySelector("#tlNa"); if(na) na.onclick=function(){ grabNames(); ST.names.push({n:"", p:"", f:false}); saveST(); draw(); var L0=box.querySelectorAll("[data-nn]"); if(L0.length) L0[L0.length-1].focus(); };
}

// ---- Surah Yasin in its own window: the Quran reader (sticky top whose ‹ collapses it, sticky bottom player)
function yasinOpen(){ yasinOn=true; ydMax=0; H.vol(null); var sc0=view()?view().scrollTop:0; yasinOpen.sc=sc0;
  box.innerHTML='<div class="tlYW"><div id="tlQ"><div class="card mut">'+L("Membuka Surah Yasin…","Opening Surah Yasin…")+'</div></div></div>';
  var q=box.querySelector("#tlQ");
  q.addEventListener("click", function(e){ if(e.target.closest && e.target.closest("#qBack")){ e.stopPropagation(); e.preventDefault(); yasinClose(); } }, true);
  H.quran(function(){ if(!yasinOn || !document.body.contains(q)) return; QuranView.ensure(H.qh()); QuranView.open(QuranView.idx(36, 1)); QuranView(q, H.qh()); if(view()) view().scrollTop=0;
    var tb=q.querySelector(".qtop"); if(tb) tb.classList.add("tlYTop"); }); }
function ydTrack(){ if(!yasinOn || !view()) return; var v=view(), p=(v.scrollTop+v.clientHeight)/Math.max(1, v.scrollHeight); if(p>ydMax) ydMax=p; }
function yasinClose(){ if(!yasinOn) return; ydTrack(); try{ QuranView.stop(); }catch(e){} yasinOn=false;
  if(ydMax>=0.9 && !ST.done.yasin){ ST.done.yasin=1; saveST(); H.toast(L("✓ Yasin selesai","✓ Yasin done")); }
  draw(); var y=box.querySelector("#tlYas"); if(y && view()) view().scrollTop+=y.getBoundingClientRect().top-view().getBoundingClientRect().top-80;
  if(ST.done.yasin && !ST.open){ var nx=nextOf("yasin"); if(nx && !ST.done[nx.id]) setTimeout(function(){ openStep(nx.id); }, 300); } }

window.Tahlil={
  mount:function(el, helpers){ H=helpers; box=el; DATA=window.TAHLIL_DATA; ST=loadST(); yasinOn=false; draw();
    if(view() && !view()._tlS){ view()._tlS=1; view().addEventListener("scroll", function(){ if(yasinOn) ydTrack(); }, {passive:true}); } },
  back:function(){ if(yasinOn && box && document.body.contains(box)){ yasinClose(); return true; } if(ST && ST.open && box && document.body.contains(box)){ ST.open=null; saveST(); draw(); return true; } return false; },
  isYasin:function(){ return yasinOn; },
  steps:function(){ return DATA?DATA.STEPS:[]; }
};
})();
