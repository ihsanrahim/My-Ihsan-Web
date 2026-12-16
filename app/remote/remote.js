/* My Ihsan · Kekunci & Pad (Keyboard & Pad), 0.8.83. docs/plans/papan-kekunci.md.
   The phone becomes a keyboard, touchpad and 5-button mouse for a computer or TV.
   One UI for every phone; it talks to a transport:
     bt  : Android, the phone is a real Bluetooth keyboard + mouse (Native.hid*)
     net : Wi-Fi to the free "My Ihsan Kawal" program on the computer (Native.net*; on iPhone the Capacitor plugin with the same names)
   Native code sends events to window.onNative("kawal", {kind, st:"off"|"pairing"|"connecting"|"on", name, err, ...}).
   Helpers come from app.js through window.KWH (app.js runs in a closure). ES5 only. */
(function(){
"use strict";
var H=null, ROOT=null, PAGE="connect", MODE="pad", KIND=null, ST={st:"off"}, FOUND=[], timers=[];
function L(ms, en){ return H.L(ms, en); }
function E(s){ return H.esc(s==null?"":String(s)); }
function N(){ return H.N(); }
function has(f){ var n=N(); return !!(n && typeof n[f]==="function"); }

// ---------- settings ----------
var DEF={spd:1, scr:1, nat:false, tap:true, vib:true, os:"win", layout:"us", vol:true, stay:true, awake:false, left:false, auto:true, macNav:true, kb:"phone", devs:[], own:[]};
function C(){ var S=H.S(); if(!S.kawal || typeof S.kawal!=="object") S.kawal={}; for(var k in DEF) if(S.kawal[k]===undefined) S.kawal[k]=JSON.parse(JSON.stringify(DEF[k])); return S.kawal; }
function saveC(){ H.saveS(); }

// ---------- HID usage codes ----------
var MOD={ctrl:1, shift:2, alt:4, gui:8};
var K={enter:0x28, esc:0x29, bksp:0x2A, tab:0x2B, space:0x2C, del:0x4C, ins:0x49, home:0x4A, end:0x4D, pgup:0x4B, pgdn:0x4E, right:0x4F, left:0x50, down:0x51, up:0x52, prt:0x46};
for(var fi=1; fi<=12; fi++) K["f"+fi]=0x39+fi;
// US layout: char -> [usage, shift]. UK differs for " @ # ~ \ | (setting "layout").
var US={}; (function(){ var a="abcdefghijklmnopqrstuvwxyz", i; for(i=0;i<26;i++){ US[a[i]]=[4+i,0]; US[a[i].toUpperCase()]=[4+i,1]; }
  var d="1234567890", s="!@#$%^&*()"; for(i=0;i<10;i++){ US[d[i]]=[0x1E+i,0]; US[s[i]]=[0x1E+i,1]; }
  var p=[[" ",0x2C,0],["\n",0x28,0],["\t",0x2B,0],["-",0x2D,0],["_",0x2D,1],["=",0x2E,0],["+",0x2E,1],["[",0x2F,0],["{",0x2F,1],["]",0x30,0],["}",0x30,1],["\\",0x31,0],["|",0x31,1],[";",0x33,0],[":",0x33,1],["'",0x34,0],["\"",0x34,1],["`",0x35,0],["~",0x35,1],[",",0x36,0],["<",0x36,1],[".",0x37,0],[">",0x37,1],["/",0x38,0],["?",0x38,1]];
  p.forEach(function(x){ US[x[0]]=[x[1],x[2]]; }); })();
var UK={"\"":[0x1F,1],"@":[0x34,1],"#":[0x32,0],"~":[0x32,1],"\\":[0x64,0],"|":[0x64,1],"£":[0x20,1]};
function usageOf(ch){ var c=C(); if(c.layout==="uk" && UK[ch]) return UK[ch]; return US[ch]||null; }

// ---------- transports ----------
// every transport: key(mods, usage), text(str), mouse(btns, dx, dy, wheel, pan), media(usage), plus start/stop helpers
function b64(bytes){ var s=""; for(var i=0;i<bytes.length;i++) s+=String.fromCharCode(bytes[i]); return btoa(s); }
function u16(a, v){ a.push(v & 255, (v>>8) & 255); }
function i16(a, v){ v=Math.max(-32768, Math.min(32767, v|0)); u16(a, v<0?v+65536:v); }
function i8(v){ v=Math.max(-127, Math.min(127, v|0)); return v<0?v+256:v; }
function utf8(s){ var o=[], e=unescape(encodeURIComponent(s)); for(var i=0;i<e.length;i++) o.push(e.charCodeAt(i)); return o; }
var lastBtns=0;
var BT={kind:"bt",
  key:function(m, u){ N().hidKey(m, u); },
  text:function(s){ var o=[], skip=false; for(var i=0;i<s.length;i++){ var u=usageOf(s[i]); if(u) o.push((u[1]?MOD.shift:0)+","+u[0]); else skip=true; } if(o.length) N().hidKeys(o.join(";")); return skip?"skip":"ok"; },   // the page knows the US / UK layout; letters Bluetooth can't type are skipped
  mouse:function(b, dx, dy, w, p){ N().hidMouse(b, dx|0, dy|0, w|0, p|0); },
  media:function(u){ N().hidMedia(u); }};
var NET={kind:"net",
  send:function(a){ N().netSend(b64(a)); },
  key:function(m, u){ var a=[]; a.push(75, m); u16(a, u); a.push(1); a.push(75, m); u16(a, u); a.push(0); this.send(a); },
  text:function(s){ var b=utf8(s); if(b.length>4000) b=b.slice(0, 4000); var a=[84]; u16(a, b.length); this.send(a.concat(b)); return "ok"; },
  mouse:function(b, dx, dy, w, p){ var a=[]; if(dx||dy){ a.push(77); i16(a, dx); i16(a, dy); } if(b!==lastBtns){ a.push(66, b); lastBtns=b; } if(w||p){ a.push(87, i8(w), i8(p)); } if(a.length) this.send(a); },
  media:function(u){ var a=[67]; u16(a, u); this.send(a); }};
function T(){ if(window.__kawalT) return window.__kawalT; return KIND==="net"?NET:BT; }
function live(){ return ST.st==="on" || !!window.__kawalT; }
function canBt(){ if(H.ios()) return "ios"; if(!has("hidAvail")) return "app"; try{ return N().hidAvail(); }catch(e){ return "unsupported"; } }
function canNet(){ return has("netFind") || !!window.__kawalT; }

// ---------- sending, batched once per frame ----------
var acc={dx:0, dy:0, w:0, p:0}, btns=0, raf=0, held={};
function flush(){ raf=0; if(!live()) { acc.dx=acc.dy=acc.w=acc.p=0; return; }
  var dx=Math.trunc(acc.dx), dy=Math.trunc(acc.dy), w=Math.trunc(acc.w), p=Math.trunc(acc.p); acc.dx-=dx; acc.dy-=dy; acc.w-=w; acc.p-=p;
  while(dx||dy||w||p){ var sx=Math.max(-127, Math.min(127, dx)), sy=Math.max(-127, Math.min(127, dy)); try{ T().mouse(btns, sx, sy, w, p); }catch(e){} dx-=sx; dy-=sy; w=0; p=0; } }
function queue(){ if(!raf) raf=(window.requestAnimationFrame||function(f){ return setTimeout(f, 8); })(flush); }
function move(dx, dy){ var c=C(), v=Math.sqrt(dx*dx+dy*dy), a=c.spd*(1+Math.min(2, v/12)); acc.dx+=dx*a; acc.dy+=dy*a; queue(); }
function wheel(dy, dx){ var c=C(), s=c.nat?-1:1; acc.w+=dy*s*c.scr/14; acc.p+=dx*s*c.scr/14; queue(); }
function btn(bit, down){ if(!live()) return; if(down) btns|=bit; else btns&=~bit; if(raf){ flush(); } try{ T().mouse(btns, 0, 0, 0, 0); }catch(e){} }
function click(bit){ btn(bit, true); setTimeout(function(){ btn(bit, false); }, 30); buzz(); }
function buzz(){ var c=C(); if(c.vib && has("vibrate")) try{ N().vibrate(12); }catch(e){} }
function key(m, u){ if(!live()) return; m|=sticky(); try{ T().key(m, u); }catch(e){} }
function media(u){ if(!live()) return; try{ T().media(u); }catch(e){} buzz(); }
// back / forward: mouse buttons 4 / 5, except Mac + Safari (setting): Cmd-[ / Cmd-]; TVs: AC Back
function nav(fwd){ var c=C(); if(c.os==="mac" && c.macNav){ key(MOD.gui, fwd?0x30:0x2F); return; } if(c.os==="tv" && !fwd){ media(0x224); return; } click(fwd?16:8); }

// ---------- sticky modifiers: tap once = next key only, tap twice = locked ----------
var STK={};   // name -> 1 once, 2 locked
function sticky(){ var m=0; for(var k in STK) if(STK[k]) m|=MOD[k]; for(var j in STK) if(STK[j]===1) STK[j]=0; setTimeout(paintMods, 0); return m; }
function paintMods(){ if(!ROOT) return; ROOT.querySelectorAll("[data-kmod]").forEach(function(b){ var v=STK[b.getAttribute("data-kmod")]||0; b.classList.toggle("on", v===1); b.classList.toggle("lock", v===2); }); }

// ---------- text typed on the phone ----------
// The hidden field keeps what was typed; the diff since last time is sent. Gboard composition, swipe and voice typing all end up here.
function typed(s){ if(!s || !live()) return; var m=0; for(var k in STK) if(STK[k]) m|=MOD[k];
  if(m){ for(var i=0;i<s.length;i++){ var u=usageOf(s[i]); if(u) key((u[1]?MOD.shift:0), u[0]); } return; }   // with Ctrl/Alt held, each letter is a shortcut
  var r=""; try{ r=T().text(s); }catch(e){}
  if(r==="skip" && !typed.warned){ typed.warned=1; H.toast(L("Bluetooth hanya menaip huruf Latin. Untuk Arab dan emoji, guna mod Wi-Fi.","Bluetooth only types Latin letters. For Arabic and emoji, use Wi-Fi mode.")); } }
function bindField(f){ var last="";
  var sync=function(){ var v=f.value; if(v===last) return; var md=false; for(var k0 in STK) if(STK[k0]) md=true; var n=0; while(n<v.length && n<last.length && v[n]===last[n]) n++;
    var del=last.length-n, add=v.slice(n); for(var i=0;i<del;i++) key(0, K.bksp); if(add) typed(add); last=v;
    if((md || v.length>60) && !f._comp){ f.value=""; last=""; } };   // letters typed as Ctrl / Alt shortcuts are not text: clear them
  f.addEventListener("focus", function(){ var n0=f.value.length; try{ f.setSelectionRange(n0, n0); }catch(e){} setTimeout(function(){ try{ f.setSelectionRange(f.value.length, f.value.length); }catch(e){} }, 0); });   // typing always continues at the end
  f.addEventListener("compositionstart", function(){ f._comp=true; });
  f.addEventListener("compositionend", function(){ f._comp=false; sync(); });
  f.addEventListener("input", sync);
  f.addEventListener("keydown", function(e){ if(e.key==="Enter"){ e.preventDefault(); key(0, K.enter); f.value=""; last=""; } else if(e.key==="Backspace" && !f.value){ e.preventDefault(); key(0, K.bksp); }
    else if(e.key && e.key.length===1 && !f._comp){ var md=false; for(var k1 in STK) if(STK[k1]) md=true; if(md){ e.preventDefault(); typed(e.key); f.value=""; last=""; } } });   // with Ctrl / Alt held, a hardware or desktop key is a shortcut, wherever the cursor is
  return function(){ f.value=""; last=""; }; }

// ---------- touchpad gestures ----------
function bindPad(pad){
  var P={}, n=0, maxN=0, t0=0, moved=0, sx=0, sy=0, lastTap=0, drag=false, holdT=null, scrolled=false;
  var cen=function(){ var x=0, y=0, k=0; for(var i in P){ x+=P[i].x; y+=P[i].y; k++; } return k?{x:x/k, y:y/k}:{x:0,y:0}; };
  pad.addEventListener("pointerdown", function(e){ e.preventDefault(); try{ pad.setPointerCapture(e.pointerId); }catch(er){} P[e.pointerId]={x:e.clientX, y:e.clientY}; n++;
    if(n===1){ t0=Date.now(); moved=0; maxN=1; scrolled=false; var c0=cen(); sx=c0.x; sy=c0.y;
      if(Date.now()-lastTap<300){ holdT=setTimeout(function(){ if(moved<10){ drag=true; btn(1, true); buzz(); } }, 0); } }
    else { maxN=Math.max(maxN, n); if(drag){ /* keep dragging */ } var c=cen(); sx=c.x; sy=c.y; } });
  pad.addEventListener("pointermove", function(e){ var p=P[e.pointerId]; if(!p) return; var dx=e.clientX-p.x, dy=e.clientY-p.y; p.x=e.clientX; p.y=e.clientY;
    moved+=Math.abs(dx)+Math.abs(dy);
    if(n===1 && maxN===1) move(dx, dy);
    else if(n===2 && maxN===2){ wheel(-dy/2, dx/2); scrolled=true; } });
  var up=function(e){ if(!P[e.pointerId]) return; var c=cen(); delete P[e.pointerId]; n=Math.max(0, n-1);
    if(n>0) return;
    var dt=Date.now()-t0, ddx=c.x-sx, ddy=c.y-sy;
    if(drag){ drag=false; btn(1, false); lastTap=0; return; }
    if(maxN===3){ if(Math.abs(ddx)>50 && Math.abs(ddx)>Math.abs(ddy)) { nav(ddx>0); buzz(); return; }   // 3-finger swipe left = Back, right = Forward
      if(ddy<-50 && Math.abs(ddy)>Math.abs(ddx)){ overview(); return; }
      if(dt<300 && moved<30){ click(4); return; } return; }
    if(maxN===2 && !scrolled && dt<300 && moved<20){ click(2); return; }
    if(maxN===1 && dt<220 && moved<10 && C().tap){ click(1); lastTap=Date.now(); } };
  pad.addEventListener("pointerup", up); pad.addEventListener("pointercancel", up);
  pad.addEventListener("contextmenu", function(e){ e.preventDefault(); }); }
function overview(){ var os=C().os; if(os==="mac") key(MOD.ctrl, K.up); else if(os==="cros") key(0, 0x3E); else key(MOD.gui, K.tab); buzz(); }

// press-and-hold buttons (Left / Middle / Right / Back / Forward)
function bindBtns(el){ el.querySelectorAll("[data-mb]").forEach(function(b){ var bit=+b.getAttribute("data-mb");
  var dn=function(e){ e.preventDefault(); if(bit>=8){ nav(bit===16); b.classList.add("dn"); return; } btn(bit, true); b.classList.add("dn"); buzz(); };
  var upf=function(e){ e.preventDefault(); b.classList.remove("dn"); if(bit<8) btn(bit, false); };
  b.addEventListener("pointerdown", dn); b.addEventListener("pointerup", upf); b.addEventListener("pointercancel", upf); b.addEventListener("pointerleave", function(e){ if(b.classList.contains("dn")) upf(e); }); });
  // the scroll strip on the right edge
  var sc=el.querySelector(".kwScroll"); if(sc){ var ly=null; sc.addEventListener("pointerdown", function(e){ e.preventDefault(); ly=e.clientY; try{ sc.setPointerCapture(e.pointerId); }catch(er){} });
    sc.addEventListener("pointermove", function(e){ if(ly===null) return; wheel(-(e.clientY-ly)/1.5, 0); ly=e.clientY; });
    var su=function(){ ly=null; }; sc.addEventListener("pointerup", su); sc.addEventListener("pointercancel", su); } }

// ---------- shortcuts ----------
function SC(){ var os=C().os, m=os==="mac"?MOD.gui:MOD.ctrl;
  var edit=[[L("Salin","Copy"),m,6],[L("Tampal","Paste"),m,0x19],[L("Potong","Cut"),m,0x1B],[L("Buat asal","Undo"),m,0x1D],[L("Buat semula","Redo"),os==="mac"?m|MOD.shift:m,os==="mac"?0x1D:0x1C],[L("Pilih semua","Select all"),m,4],[L("Simpan","Save"),m,0x16],[L("Cari","Find"),m,9],[L("Tab baharu","New tab"),m,0x17],[L("Tutup tab","Close tab"),m,0x1A],[L("Buka semula tab","Reopen tab"),m|MOD.shift,0x17],[L("Zum +","Zoom +"),m,0x2E],[L("Zum −","Zoom −"),m,0x2D]];
  var sys=os==="mac"?[[L("Tukar app","Switch app"),MOD.gui,K.tab],["Spotlight",MOD.gui,K.space],["Mission Control",MOD.ctrl,K.up],[L("Tangkap skrin","Screenshot"),MOD.gui|MOD.shift,0x21],[L("Kunci","Lock"),MOD.ctrl|MOD.gui,0x14],[L("Sembunyi","Hide"),MOD.gui,0x0B],[L("Tutup app","Quit app"),MOD.gui,0x14]]
    : os==="cros"?[[L("Tukar app","Switch app"),MOD.alt,K.tab],[L("Gambaran","Overview"),0,0x3E],[L("Pelancar","Launcher"),0,0xE3],[L("Tangkap skrin","Screenshot"),MOD.ctrl,0x3E],[L("Kunci","Lock"),MOD.gui,0x0F],[L("Fail","Files"),MOD.alt|MOD.shift,0x10]]
    : os==="tv"?[[L("Utama","Home"),MOD.gui,K.enter],[L("Kembali","Back"),0,K.esc],["OK",0,K.enter]]
    : [[L("Tukar app","Switch app"),MOD.alt,K.tab],[L("Paparan tugas","Task view"),MOD.gui,K.tab],["Desktop",MOD.gui,7],[L("Kunci","Lock"),MOD.gui,0x0F],[L("Tangkap skrin","Screenshot"),MOD.gui|MOD.shift,0x16],[L("Fail","Files"),MOD.gui,8],[L("Tetapan","Settings"),MOD.gui,0x0C],[L("Tutup tetingkap","Close window"),MOD.alt,K.f4]];
  var med=[["⏮",-1,0xB6],["⏯",-1,0xCD],["⏭",-1,0xB5],["🔉",-1,0xEA],["🔇",-1,0xE2],["🔊",-1,0xE9]];
  var sl=[["‹ "+L("Slaid","Slide"),0,K.pgup],[L("Slaid","Slide")+" ›",0,K.pgdn],[L("Mula tayang","Start show"),os==="mac"?MOD.gui|MOD.shift:0,os==="mac"?0x13:K.f5],[L("Tamat","End"),0,K.esc],[L("Skrin hitam","Black screen"),0,5]];
  return {edit:edit, sys:sys, med:med, sl:sl}; }
function scBtn(x, i, g){ return '<button class="kwSc'+(g==="med"?" md":"")+'" data-sc="'+g+':'+i+'">'+E(x[0])+'</button>'; }
function runSc(id){ var p=id.split(":"), g=p[0], i=+p[1], x=g==="own"?C().own[i]:SC()[g][i]; if(!x) return; if(g==="own"){ key(x.m, x.u); buzz(); return; } if(x[1]<0) media(x[2]); else { key(x[1], x[2]); buzz(); } }

// ---------- pages ----------
function top(){ var d=ST.st==="on"?(ST.name||L("Peranti","Device")):(ST.st==="connecting"?L("Menyambung…","Connecting…"):L("Tidak bersambung","Not connected"));
  return '<div class="kwTop"><span class="kwDot '+(ST.st==="on"?"on":ST.st==="connecting"||ST.st==="pairing"?"mid":"")+'"></span><div class="kwTn"><b>'+E(d)+'</b><small>'+(KIND==="net"?"Wi-Fi":"Bluetooth")+'</small></div>'+
    '<button class="kwTb" data-kgo="connect">'+L("Tukar","Change")+'</button><button class="kwTb kwIc" data-kgo="set" aria-label="'+L("Tetapan","Settings")+'">⚙</button></div>'; }
function modeBar(){ return '<div class="kwModes">'+[["pad","🖱",L("Pad","Pad")],["keys","⌨",L("Kekunci","Keys")],["short","⚡",L("Pintasan","Shortcuts")]].map(function(x){ return '<button data-mode="'+x[0]+'" class="'+(MODE===x[0]?"on":"")+'"><span>'+x[1]+'</span>'+x[2]+'</button>'; }).join("")+'</div>'; }
// 0.8.92 (owner: "Make the back button left of left button and forward on right of right button, squeeze to become 1 row")
function mbtns(){ return '<div class="kwBtns kw5"><button data-mb="8" class="nav" aria-label="'+L("Undur","Back")+'">←<small>'+L("Undur","Back")+'</small></button><button data-mb="1">'+L("Kiri","Left")+'</button><button data-mb="4" class="mid" aria-label="'+L("Tengah","Middle")+'">⊙<small>'+L("Tengah","Middle")+'</small></button><button data-mb="2">'+L("Kanan","Right")+'</button><button data-mb="16" class="nav" aria-label="'+L("Maju","Forward")+'">→<small>'+L("Maju","Forward")+'</small></button></div>'; }
function padHtml(mini){ return '<div class="kwPadW'+(mini?" mini":"")+'"><div class="kwPad" id="kwPad">'+(mini?'':'<div class="kwHint">'+L("1 jari gerak · ketik klik · 2 jari skrol / klik kanan · 3 jari ketik tengah · leret 3 jari undur / maju","1 finger move · tap click · 2 fingers scroll / right click · 3-finger tap middle · 3-finger swipe back / forward")+'</div>')+'</div><div class="kwScroll" aria-label="'+L("Skrol","Scroll")+'"><i></i></div></div>'; }
function keyRow(){ var os=C().os, g=os==="mac"?"⌘":os==="cros"?"🔍":"⊞";
  return '<div class="kwKeys">'+[["esc","Esc"],["tab","Tab"]].map(function(x){ return '<button data-k="'+x[0]+'">'+x[1]+'</button>'; }).join("")+
    [["ctrl","Ctrl"],["alt",os==="mac"?"⌥":"Alt"],["shift","⇧"],["gui",g]].map(function(x){ return '<button data-kmod="'+x[0]+'">'+x[1]+'</button>'; }).join("")+
    [["del","Del"],["bksp","⌫"],["enter","↵"],["home","Home"],["end","End"],["pgup","PgUp"],["pgdn","PgDn"],["left","←"],["up","↑"],["down","↓"],["right","→"]].map(function(x){ return '<button data-k="'+x[0]+'">'+x[1]+'</button>'; }).join("")+
    '<button data-fk="1">F1–F12</button></div>'; }
function osSeg(){ var os=C().os; return '<div class="kwSeg">'+[["win","Windows"],["mac","Mac"],["cros","ChromeOS"],["tv","TV"]].map(function(x){ return '<button data-os="'+x[0]+'" class="'+(os===x[0]?"on":"")+'">'+x[1]+'</button>'; }).join("")+'</div>'; }

function pgPad(){ return top()+'<div class="kwBody'+(C().left?" left":"")+'">'+padHtml(false)+'<div class="kwGrip" role="slider" tabindex="0" aria-label="'+E(L("Tinggi pad: seret, ketik dua kali untuk penuh","Pad height: drag, double-tap for full"))+'"><i></i></div>'+mbtns()+'</div>'+modeBar(); }
// 0.8.92 (owner: "Make the pad height resizable, default to maximise and push button down to fill empty space below"): the pad grows
// until the mode bar sits just above the floating ring / star line; the grip under it sets a smaller height (C().padH, null = full)
function padMax(w){ var last=ROOT.lastElementChild, lim=(window.ibFloatTop?window.ibFloatTop():innerHeight)-50; if(!last) return 0;
  var r=w.getBoundingClientRect(), k=padK(w); return Math.round((r.height+(lim-last.getBoundingClientRect().bottom))/k); }
function padK(w){ var r=w.getBoundingClientRect(); return w.offsetHeight&&r.height ? r.height/w.offsetHeight : 1; }   // the page can be zoomed (text size): screen px per CSS px
function fitPad(){ if(!ROOT || !document.body.contains(ROOT)) return; var w=ROOT.querySelector(".kwPadW:not(.mini)"); if(!w) return; w.style.height=""; var mx=Math.max(160, padMax(w)), h=C().padH?Math.max(160, Math.min(mx, C().padH)):mx; w.style.height=h+"px"; return mx; }
function bindGrip(g){ var w=ROOT.querySelector(".kwPadW:not(.mini)"); if(!g || !w) return; var y0=0, h0=0, mx=0, on=false, lastT=0, kk=1;
  var down=function(e){ var t=e.touches?e.touches[0]:e; on=true; fitPad.busy=1; y0=t.clientY; h0=w.offsetHeight; mx=fitPad()||h0; kk=padK(w); w.style.height=h0+"px"; g.classList.add("on"); if(e.cancelable) e.preventDefault(); };
  var move=function(e){ if(!on) return; var t=e.touches?e.touches[0]:e; var h=Math.max(160, Math.min(mx, h0+(t.clientY-y0)/kk)); w.style.height=h+"px"; if(e.cancelable) e.preventDefault(); };
  var up=function(){ if(!on) return; on=false; fitPad.busy=0; g.classList.remove("on"); var h=w.offsetHeight; C().padH=h>=mx-6?null:Math.round(h); saveC(); var n=Date.now(); if(n-lastT<350){ C().padH=null; saveC(); fitPad(); } lastT=n; };
  g.addEventListener("touchstart", down, {passive:false}); g.addEventListener("touchmove", move, {passive:false}); g.addEventListener("touchend", up); g.addEventListener("touchcancel", up);
  g.addEventListener("mousedown", function(e){ down(e); var mm=function(ev){ move(ev); }, mu=function(){ up(); removeEventListener("mousemove", mm); removeEventListener("mouseup", mu); }; addEventListener("mousemove", mm); addEventListener("mouseup", mu); }); }
// ---------- 0.8.84 on-screen Windows / Mac keyboard (owner: "Also offer besides phone, windows & mac keyboard") ----------
// Each key sends its HID usage, so the computer's own layout decides the letter (Malay, Arabic, AZERTY … work, Bluetooth too).
// Row item: [id, label, shifted label, width]. "m:ctrl" etc. are the sticky modifiers (as on the phone row).
var KBU={"`":0x35,"-":0x2D,"=":0x2E,"[":0x2F,"]":0x30,"\\":0x31,";":0x33,"'":0x34,",":0x36,".":0x37,"/":0x38,caps:0x39,space:0x2C,prt:0x46,ins:0x49};
function kbUsage(id){ if(/^[a-z]$/.test(id)) return 4+id.charCodeAt(0)-97; if(/^[1-9]$/.test(id)) return 0x1E+(+id)-1; if(id==="0") return 0x27; return KBU[id]||K[id]||0; }
function kbRows(mac){ var r=[], i, f=[["esc",mac?"esc":"Esc","",1.2]];
  for(i=1;i<=12;i++) f.push(["f"+i,"F"+i,"",1]);
  if(!mac) f.push(["prt","PrtSc","",1.3]);
  r.push(f);
  var n=[["`","`","~",1]], sh="!@#$%^&*()", d="1234567890";
  for(i=0;i<10;i++) n.push([d[i], d[i], sh[i], 1]);
  n.push(["-","-","_",1],["=","=","+",1],["bksp",mac?"delete":"⌫","",1.8]); r.push(n);
  var q=[["tab",mac?"tab":"Tab","",1.5]]; "qwertyuiop".split("").forEach(function(c){ q.push([c,c,c.toUpperCase(),1]); });
  q.push(["[","[","{",1],["]","]","}",1],["\\","\\","|",1.3]); r.push(q);
  var a=[["caps",mac?"caps":"Caps","",1.8]]; "asdfghjkl".split("").forEach(function(c){ a.push([c,c,c.toUpperCase(),1]); });
  a.push([";",";",":",1],["'","'","\"",1],["enter",mac?"return ↩":"Enter ↵","",2]); r.push(a);
  var z=[["m:shift",mac?"⇧ shift":"⇧ Shift","",2.3]]; "zxcvbnm".split("").forEach(function(c){ z.push([c,c,c.toUpperCase(),1]); });
  z.push([",",",","<",1],[".",".",">",1],["/","/","?",1],["up","↑","",1],["m:shift","⇧","",1.3]); r.push(z);
  r.push(mac?[["m:ctrl","⌃ ctrl","",1.4],["m:alt","⌥ opt","",1.4],["m:gui","⌘ cmd","",1.6],["space","","",5],["m:gui","⌘","",1.2],["m:alt","⌥","",1.1],["left","←","",1],["down","↓","",1],["right","→","",1]]
    :[["m:ctrl","Ctrl","",1.4],["m:gui","⊞ Win","",1.4],["m:alt","Alt","",1.2],["space","","",5.1],["m:alt","Alt","",1.2],["m:ctrl","Ctrl","",1.3],["left","←","",1],["down","↓","",1],["right","→","",1]]);
  r.push(mac?[["home","home","",1],["end","end","",1],["pgup","page ↑","",1],["pgdn","page ↓","",1],["del","⌦ delete","",1.2]]
    :[["ins","Ins","",1],["del","Del","",1],["home","Home","",1],["end","End","",1],["pgup","PgUp","",1],["pgdn","PgDn","",1]]);
  return r; }
function kbHtml(mac){ var shf=!!STK.shift;
  return '<div class="kwKb'+(mac?" mac":"")+'" id="kwKb">'+kbRows(mac).map(function(row, ri){ return '<div class="kwKr'+(ri===0||ri===6?" sm":"")+'">'+row.map(function(k){
      var m=k[0].indexOf("m:")===0, lab=shf && k[2]?k[2]:k[1];
      return '<button style="flex:'+k[3]+'" '+(m?'data-kmod="'+k[0].slice(2)+'"':'data-kb="'+E(k[0])+'"')+(k[0]==="space"?' aria-label="'+E(L("Ruang","Space"))+'"':'')+'>'+E(lab)+'</button>'; }).join("")+'</div>'; }).join("")+'</div>'; }
function kbSeg(){ var v=C().kb; return '<div class="kwSeg kwKbSeg">'+[["phone","📱 "+L("Telefon","Phone")],["win","⊞ Windows"],["mac","⌘ Mac"]].map(function(x){ return '<button data-kbs="'+x[0]+'" class="'+(v===x[0]?"on":"")+'">'+E(x[1])+'</button>'; }).join("")+'</div>'; }
// Shift shows the shifted symbols (! @ # … A B C) while it is on
function kbLabels(kb){ var mac=kb.classList.contains("mac"), shf=!!STK.shift, btns=kb.querySelectorAll(".kwKr");
  kbRows(mac).forEach(function(row, ri){ var bs=btns[ri] && btns[ri].children; if(!bs) return; row.forEach(function(k, ki){ if(k[2] && bs[ki]) bs[ki].textContent=shf?k[2]:k[1]; }); }); }
// hold a key = it repeats, as on a real keyboard (the modifiers of the first press are kept)
var kbRep=null;
function kbStop(){ if(kbRep){ clearTimeout(kbRep.t); clearInterval(kbRep.i); kbRep=null; } }
function kbBind(el){ var kb=el.querySelector("#kwKb"); if(!kb) return;
  kb.querySelectorAll("[data-kb]").forEach(function(b){ var u=kbUsage(b.getAttribute("data-kb"));
    b.addEventListener("pointerdown", function(e){ e.preventDefault(); if(!u || !live()) return; kbStop(); var m=sticky(); try{ T().key(m, u); }catch(er){} buzz(); b.classList.add("dn");
      setTimeout(function(){ kbLabels(kb); }, 0);
      var r={t:0, i:0}; kbRep=r; r.t=setTimeout(function(){ r.i=setInterval(function(){ if(!live() || kbRep!==r){ clearInterval(r.i); return; } try{ T().key(m, u); }catch(er){} }, 60); }, 420); });
    var up=function(){ b.classList.remove("dn"); kbStop(); };
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up); });
  kb.querySelectorAll("[data-kmod]").forEach(function(b){ b.addEventListener("click", function(){ setTimeout(function(){ kbLabels(kb); }, 0); }); }); }

function pgKeys(){ var kb=C().kb;
  if(kb==="win" || kb==="mac") return top()+'<div class="kwBody">'+padHtml(true)+kbSeg()+kbHtml(kb==="mac")+'<p class="kwTip">'+L("Pusingkan telefon untuk kekunci lebih besar. Tahan kekunci untuk ulang.","Turn the phone sideways for bigger keys. Hold a key to repeat.")+'</p></div>'+modeBar();
  return top()+'<div class="kwBody">'+padHtml(true)+kbSeg()+'<div class="kwField"><input id="kwIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="'+E(L("Taip di sini, ia dihantar terus","Type here, it is sent as you type"))+'">'+(has("listen")?'<button id="kwMic" aria-label="'+L("Cakap","Speak")+'">🎤</button>':'')+'</div>'+keyRow()+'<div class="kwFk hidden" id="kwFk">'+[1,2,3,4,5,6,7,8,9,10,11,12].map(function(i){ return '<button data-k="f'+i+'">F'+i+'</button>'; }).join("")+'</div></div>'+modeBar(); }
function pgShort(){ var s=SC(), own=C().own;
  return top()+'<div class="kwBody">'+osSeg()+
    '<div class="kwH">'+L("Sunting","Edit")+'</div><div class="kwGrid">'+s.edit.map(function(x,i){ return scBtn(x,i,"edit"); }).join("")+'</div>'+
    '<div class="kwH">'+L("Sistem","System")+'</div><div class="kwGrid">'+s.sys.map(function(x,i){ return scBtn(x,i,"sys"); }).join("")+'</div>'+
    '<div class="kwH">'+L("Media","Media")+'</div><div class="kwGrid six">'+s.med.map(function(x,i){ return scBtn(x,i,"med"); }).join("")+'</div>'+
    '<div class="kwH">'+L("Slaid","Slides")+(C().vol&&!H.ios()?' <small>'+L("· butang kelantangan tukar slaid","· the volume keys change slides")+'</small>':'')+'</div><div class="kwGrid">'+s.sl.map(function(x,i){ return scBtn(x,i,"sl"); }).join("")+'</div>'+
    '<div class="kwH">'+L("Pintasan anda","Your shortcuts")+'</div><div class="kwGrid">'+own.map(function(x,i){ return '<button class="kwSc own" data-sc="own:'+i+'">'+E(x.n)+'<i data-del="'+i+'" aria-label="'+L("Padam","Delete")+'">✕</i></button>'; }).join("")+'<button class="kwSc add" id="kwAdd">+ '+L("Tambah sendiri","Add your own")+'</button></div>'+
    '</div>'+modeBar(); }
function tg(k, ms, en, sub){ return '<label class="kwRow"><span>'+L(ms,en)+(sub?'<small>'+sub+'</small>':'')+'</span><input type="checkbox" data-set="'+k+'"'+(C()[k]?" checked":"")+'></label>'; }
function pgSet(){ var c=C(), ios=H.ios();
  return '<div class="kwTop"><button class="kwTb" data-kgo="back">‹ '+L("Kembali","Back")+'</button><div class="kwTn"><b>'+L("Tetapan","Settings")+'</b></div></div><div class="kwBody">'+
    '<div class="kwH">'+L("Penunjuk","Pointer")+'</div>'+
    '<label class="kwRow"><span>'+L("Laju penunjuk","Pointer speed")+'</span><input type="range" min="0.4" max="3" step="0.1" value="'+c.spd+'" data-num="spd"></label>'+
    '<label class="kwRow"><span>'+L("Laju skrol","Scroll speed")+'</span><input type="range" min="0.4" max="3" step="0.1" value="'+c.scr+'" data-num="scr"></label>'+
    tg("nat","Skrol semula jadi","Natural scrolling")+tg("tap","Ketik untuk klik","Tap to click")+tg("vib","Getar bila klik","Vibrate on click")+tg("left","Mod kidal","Left-handed mode")+
    '<div class="kwH">'+L("Komputer","Computer")+'</div>'+osSeg()+
    '<div class="kwSeg">'+[["us","US"],["uk","UK"]].map(function(x){ return '<button data-lay="'+x[0]+'" class="'+(c.layout===x[0]?"on":"")+'">'+L("Susun atur ","Layout ")+x[1]+'</button>'; }).join("")+'</div>'+
    tg("macNav","Mac: Undur / Maju guna ⌘[ / ⌘]","Mac: Back / Forward as ⌘[ / ⌘]", L("Untuk Safari, yang tidak mengikut butang 4 / 5","For Safari, which ignores buttons 4 / 5"))+
    (ios?'':tg("vol","Butang kelantangan tukar slaid","Volume keys change slides"))+
    '<div class="kwH">'+L("Sambungan","Connection")+'</div>'+
    (ios?'<div class="kwNote">'+L("Di iPhone, sambungan kekal selagi app dibuka, dan bersambung semula dalam sesaat bila anda kembali.","On iPhone the link lasts while the app is open, and reconnects within a second when you come back.")+'</div>':tg("stay","Kekal bersambung bila skrin tutup","Stay connected when the screen is off", L("Pemberitahuan kekal dengan ‹ Slaid ›, Buka dan Putus","An ongoing notification with ‹ Slide ›, Open and Disconnect")))+
    tg("awake","Skrin sentiasa hidup","Keep the screen on")+tg("auto","Sambung semula automatik","Reconnect automatically")+
    '</div>'; }
function bars(sec){ return '<div class="kwRing"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" stroke-dasharray="327" stroke-dashoffset="'+(327-327*sec/120)+'"/></svg><div><b>'+sec+'s</b><small>'+E(ST.devName||"My Ihsan")+'</small></div></div>'; }
function pgConnect(){ var bt=canBt(), c=C(), tab=PAGE==="wifi"||bt==="ios"||bt==="unsupported"||bt==="old"||bt==="app"?"wifi":"bt";
  var seg=bt==="ios"?'':'<div class="kwSeg"><button data-kgo="connect" class="'+(tab==="bt"?"on":"")+'">Bluetooth</button><button data-kgo="wifi" class="'+(tab==="wifi"?"on":"")+'">Wi-Fi</button></div>';
  var head='<div class="kwTop"><div class="kwTn"><b>⌨️ '+L("Kekunci & Pad","Keyboard & Pad")+'</b><small>'+L("Telefon jadi papan kekunci dan tetikus komputer atau TV","Your phone as a keyboard and mouse for a computer or TV")+'</small></div>'+(live()&&PAGE!=="connect"&&PAGE!=="wifi"?'':(ST.st==="on"?'<button class="kwTb" data-kgo="pad">'+L("Pad","Pad")+' ›</button>':''))+'</div>';
  var devs=c.devs.filter(function(d){ return d.kind===tab; });
  var saved=devs.length?'<div class="kwH">'+L("Peranti tersimpan","Saved devices")+'</div>'+devs.map(function(d){ return '<div class="kwDev"><button data-dev="'+E(d.id)+'"><b>'+E(d.name)+'</b><small>'+E(d.os||"")+'</small></button><button class="x" data-forget="'+E(d.id)+'" aria-label="'+L("Lupakan","Forget")+'">✕</button></div>'; }).join(""):'';
  if(tab==="bt"){
    var why=bt==="off"?L("Bluetooth dimatikan. Hidupkan dahulu.","Bluetooth is off. Turn it on first."):bt==="perm"?L("Benarkan \"Peranti berdekatan\" supaya telefon boleh menjadi papan kekunci.","Allow \"Nearby devices\" so the phone can act as a keyboard."):"";
    var body=ST.st==="pairing"?bars(ST.left||0)+'<ol class="kwSteps"><li>'+L("Di komputer, buka Tetapan › Bluetooth.","On the computer, open Settings › Bluetooth.")+'</li><li>'+L("Pilih Tambah peranti, kemudian ","Choose Add device, then ")+'<b>'+E(ST.devName||"My Ihsan")+'</b>.</li><li>'+L("Jika komputer tunjuk kod, buka Kekunci, taip kod itu dan tekan Enter.","If the computer shows a code, open Keys, type it and press Enter.")+'</li></ol>'
      : (ST.st==="on"?'<div class="kwOk">✅ '+L("Bersambung ke ","Connected to ")+'<b>'+E(ST.name||"")+'</b></div><button class="btn gold full" data-kgo="pad">'+L("Buka pad","Open the pad")+'</button><button class="btn full kwGap" id="kwOff">'+L("Putus","Disconnect")+'</button>'
      : (why?'<div class="kwNote">'+why+'</div>':'')+'<button class="btn gold full" id="kwPair">'+L("Boleh ditemui (2 minit)","Make discoverable (2 minutes)")+'</button><div class="kwNote">'+L("Berfungsi dengan Windows, Mac, Chromebook, Linux, Android TV, iPad dan kebanyakan TV pintar. Tiada apa perlu dipasang.","Works with Windows, Mac, Chromebook, Linux, Android TV, iPad and most smart TVs. Nothing to install.")+'</div>');
    return head+'<div class="kwBody">'+seg+body+saved+'<button class="kwLink" data-kgo="wifi">'+L("Tidak berjaya? Cuba Wi-Fi","Not working? Try Wi-Fi")+' ›</button></div>'; }
  var why2=bt==="unsupported"?'<div class="kwNote">'+L("Bluetooth tidak dapat dimulakan kali ini. Cuba lagi, atau guna Wi-Fi yang berfungsi pada semua telefon.","Bluetooth couldn't start this time. Try again, or use Wi-Fi, which works on every phone.")+'</div><button class="btn full kwGap" id="kwBtRetry">'+L("Cuba Bluetooth semula","Try Bluetooth again")+'</button>':bt==="old"?'<div class="kwNote">'+L("Bluetooth perlukan Android 9 atau lebih baharu. Guna Wi-Fi.","Bluetooth needs Android 9 or newer. Use Wi-Fi.")+'</div>':bt==="app"?'<div class="kwNote">'+L("Kekunci & Pad berfungsi dalam app My Ihsan di telefon.","Keyboard & Pad works in the My Ihsan phone app.")+'</div>':'';
  var found=FOUND.length?'<div class="kwH">'+L("Komputer di Wi-Fi ini","Computers on this Wi-Fi")+'</div>'+FOUND.map(function(f, i){ return '<div class="kwDev"><button data-found="'+i+'"><b>'+E(f.name)+'</b><small>'+E(f.host)+'</small></button></div>'; }).join(""):'';
  var on=ST.st==="on"&&KIND==="net";
  return head+'<div class="kwBody">'+seg+why2+(on?'<div class="kwOk">✅ '+L("Bersambung ke ","Connected to ")+'<b>'+E(ST.name||"")+'</b></div><button class="btn gold full" data-kgo="pad">'+L("Buka pad","Open the pad")+'</button><button class="btn full kwGap" id="kwOff">'+L("Putus","Disconnect")+'</button>':
    '<ol class="kwSteps"><li>'+L("Di komputer, muat turun program percuma ","On the computer, download the free program ")+'<b>My Ihsan Kawal</b>: <button class="kwLink in" id="kwGet">myihsan.app/kawal</button></li><li>'+L("Buka program itu. Ia menunjukkan kod QR dan kod 6 aksara.","Open it. It shows a QR code and a 6-character code.")+'</li><li>'+L("Imbas QR, atau pilih komputer di bawah dan taip kod.","Scan the QR, or pick the computer below and type the code.")+'</li></ol>'+
    (canNet()?'<button class="btn gold full" id="kwScan">📷 '+L("Imbas kod QR","Scan the QR code")+'</button>':'')+found+'<div class="kwNote">'+L("Telefon dan komputer mesti di Wi-Fi yang sama. Tiada data keluar dari rangkaian anda.","The phone and computer must be on the same Wi-Fi. No data leaves your network.")+'</div>')+saved+'</div>'; }

function render(){ if(!ROOT) return; kbStop(); var p=PAGE;
  if((p==="pad"||p==="keys"||p==="short") && !live()) p=PAGE="connect";
  ROOT.className="kwRoot kw-"+p+" kwm-"+MODE+(C().left?" kwLeft":"");
  ROOT.innerHTML=p==="set"?pgSet():p==="connect"||p==="wifi"?pgConnect():MODE==="keys"?pgKeys():MODE==="short"?pgShort():pgPad();
  bind(); paintMods(); fitPad(); setTimeout(fitPad, 60); setTimeout(fitPad, 400); }
addEventListener("resize", function(){ setTimeout(fitPad, 80); });
window.kwFitPad = function(){ if(!fitPad.busy) try{ fitPad(); }catch(e){} };   // ai/tanyabtn.js calls this each time the floating line moves
function go(p){ if(p==="back"){ p=live()?"pad":"connect"; } if(p==="pad"||p==="keys"||p==="short"){ if(p!=="pad") MODE=p; PAGE="pad"; } else PAGE=p; if(p==="wifi") netFind(); render(); }

function bind(){ var el=ROOT;
  el.querySelectorAll("[data-kgo]").forEach(function(b){ b.onclick=function(){ go(b.getAttribute("data-kgo")); }; });
  el.querySelectorAll("[data-mode]").forEach(function(b){ b.onclick=function(){ MODE=b.getAttribute("data-mode"); render(); }; });
  var pad=el.querySelector("#kwPad"); if(pad) bindPad(pad); bindGrip(el.querySelector(".kwGrip"));
  bindBtns(el);
  el.querySelectorAll("[data-k]").forEach(function(b){ b.onclick=function(){ key(0, K[b.getAttribute("data-k")]); buzz(); }; });
  el.querySelectorAll("[data-kmod]").forEach(function(b){ b.onclick=function(){ var k=b.getAttribute("data-kmod"); STK[k]=((STK[k]||0)+1)%3; paintMods(); }; });
  el.querySelectorAll("[data-kbs]").forEach(function(b){ b.onclick=function(){ C().kb=b.getAttribute("data-kbs"); saveC(); render(); }; });
  kbBind(el);
  var fk=el.querySelector("[data-fk]"); if(fk) fk.onclick=function(){ el.querySelector("#kwFk").classList.toggle("hidden"); };
  var f=el.querySelector("#kwIn"); if(f){ bindField(f); setTimeout(function(){ try{ f.focus(); }catch(e){} }, 60); }
  var mic=el.querySelector("#kwMic"); if(mic) mic.onclick=function(){ var hs=function(r){ if(!r) return; if(r.err){ H.off("speech", hs); mic.classList.remove("rec"); return; } if(r["final"] && r.t){ H.off("speech", hs); mic.classList.remove("rec"); typed(r.t+" "); } };
    H.on("speech", hs); mic.classList.add("rec"); N().listen(H.S().lang==="en"?"en-US":"ms-MY"); };
  el.querySelectorAll("[data-sc]").forEach(function(b){ b.onclick=function(e){ var d=e.target.closest("[data-del]"); if(d){ e.stopPropagation(); C().own.splice(+d.getAttribute("data-del"), 1); saveC(); render(); return; } runSc(b.getAttribute("data-sc")); }; });
  var add=el.querySelector("#kwAdd"); if(add) add.onclick=addOwn;
  el.querySelectorAll("[data-os]").forEach(function(b){ b.onclick=function(){ C().os=b.getAttribute("data-os"); C().osSet=true; saveC(); render(); }; });
  el.querySelectorAll("[data-lay]").forEach(function(b){ b.onclick=function(){ C().layout=b.getAttribute("data-lay"); saveC(); render(); }; });
  el.querySelectorAll("[data-set]").forEach(function(b){ b.onchange=function(){ var k=b.getAttribute("data-set"); C()[k]=b.checked; saveC(); applySet(k); render(); }; });
  el.querySelectorAll("[data-num]").forEach(function(b){ b.oninput=function(){ C()[b.getAttribute("data-num")]=+b.value; saveC(); }; });
  var pr=el.querySelector("#kwPair"); if(pr) pr.onclick=btPair;
  var rt=el.querySelector("#kwBtRetry"); if(rt) rt.onclick=function(){ rt.disabled=true; try{ N().hidStart(); }catch(e){} setTimeout(function(){ go(canBt()==="unsupported"?"wifi":"connect"); }, 1200); };   // 0.9.24: a failed start no longer sticks
  var of=el.querySelector("#kwOff"); if(of) of.onclick=disconnect;
  var gt=el.querySelector("#kwGet"); if(gt) gt.onclick=function(){ H.openWeb("https://myihsan.app/kawal/", "My Ihsan Kawal"); };
  var sn=el.querySelector("#kwScan"); if(sn) sn.onclick=scan;
  el.querySelectorAll("[data-found]").forEach(function(b){ b.onclick=function(){ askCode(FOUND[+b.getAttribute("data-found")]); }; });
  el.querySelectorAll("[data-dev]").forEach(function(b){ b.onclick=function(){ reconnect(b.getAttribute("data-dev")); }; });
  el.querySelectorAll("[data-forget]").forEach(function(b){ b.onclick=function(){ var id=b.getAttribute("data-forget"); C().devs=C().devs.filter(function(d){ return d.id!==id; }); saveC(); if(has("netForget")) try{ N().netForget(id); }catch(e){} render(); }; }); }

// a small bottom sheet inside the Kekunci & Pad page
function sheet(title, html, cb){ closeSheet(); var d=document.createElement("div"); d.className="kwSheet"; d.innerHTML='<div class="kwShIn" role="dialog" aria-label="'+E(title)+'"><div class="kwShH"><b>'+E(title)+'</b><button class="kwTb" id="kwShX" aria-label="'+L("Tutup","Close")+'">✕</button></div>'+html+'</div>';
  document.body.appendChild(d); d.onclick=function(e){ if(e.target===d) closeSheet(); }; d.querySelector("#kwShX").onclick=closeSheet; cb(d); }
function closeSheet(){ var d=document.querySelector(".kwSheet"); if(d) d.parentNode.removeChild(d); }
function addOwn(){ var c=C();
  sheet(L("Pintasan sendiri","Your own shortcut"), '<label class="kwRow col"><span>'+L("Nama","Name")+'</span><input id="kwOn" maxlength="24" placeholder="'+E(L("cth. Bisu Zoom","e.g. Mute Zoom"))+'"></label>'+
    '<div class="kwSeg">'+["ctrl","alt","shift","gui"].map(function(m){ return '<button data-om="'+m+'">'+(m==="gui"?(c.os==="mac"?"⌘":"⊞"):m==="shift"?"⇧":m[0].toUpperCase()+m.slice(1))+'</button>'; }).join("")+'</div>'+
    '<label class="kwRow col"><span>'+L("Kekunci (huruf, nombor, atau F1–F12, Esc, Tab, Enter, Space, Del)","Key (a letter, number, or F1–F12, Esc, Tab, Enter, Space, Del)")+'</span><input id="kwOk" maxlength="6" autocapitalize="off"></label>'+
    '<button class="btn gold full" id="kwOs">'+L("Simpan","Save")+'</button>', function(s){ var mm=0;
      s.querySelectorAll("[data-om]").forEach(function(b){ b.onclick=function(){ var v=MOD[b.getAttribute("data-om")]; mm^=v; b.classList.toggle("on", !!(mm&v)); }; });
      s.querySelector("#kwOs").onclick=function(){ var nm=s.querySelector("#kwOn").value.trim(), kk=s.querySelector("#kwOk").value.trim(), lo=kk.toLowerCase(), u=null;
        if(K[lo]) u=K[lo]; else if(lo==="space") u=K.space; else if(kk.length===1){ var x=usageOf(lo); if(x){ u=x[0]; if(x[1]) mm|=MOD.shift; } }
        if(!nm || !u){ H.toast(L("Isi nama dan kekunci yang betul","Fill in a name and a valid key")); return; }
        c.own.push({n:nm, m:mm, u:u}); saveC(); closeSheet(); render(); }; }); }

function applySet(k){ var c=C(), n=N();
  if(k==="awake" && has("keepScreenOn")) try{ n.keepScreenOn(!!c.awake, -1); }catch(e){}
  if(k==="vol") volHook(); if(k==="stay" && has("kawalStay")) try{ n.kawalStay(!!c.stay); }catch(e){} }
function volHook(){ var c=C(), on=!!(ROOT && c.vol && live() && (PAGE==="pad") && !H.ios()); if(has("setVolumeKeys")) try{ N().setVolumeKeys(on); }catch(e){} }

// ---------- connecting ----------
function btPair(){ var r=canBt(); if(r==="perm"){ H.perm("btadv", function(ok){ if(ok) btPair(); }); return; }
  if(r==="off"){ H.toast(L("Hidupkan Bluetooth dahulu","Turn on Bluetooth first")); return; }
  if(r!=="ok"){ go("wifi"); return; }
  KIND="bt"; try{ N().hidStart(); N().hidDiscoverable(120); }catch(e){} }
function disconnect(){ try{ if(KIND==="net") N().netStop(); else N().hidDisconnect(); }catch(e){} ST={st:"off"}; render(); }
function reconnect(id){ var d=C().devs.filter(function(x){ return x.id===id; })[0]; if(!d) return; KIND=d.kind; ST={st:"connecting", name:d.name}; render();
  try{ if(d.kind==="bt"){ N().hidStart(); N().hidConnect(id); } else N().netConnect(id); }catch(e){} }
function netFind(){ if(has("netFind")) try{ N().netFind(); }catch(e){} }
function scan(){ H.qr(function(x){ return /^myihsan-kawal:/.test(x); }, function(x){ KIND="net"; ST={st:"connecting"}; render(); try{ N().netPair(x); }catch(e){} }, L("Imbas QR di komputer","Scan the QR on the computer")); }
function askCode(f){ if(!f) return; sheet(L("Kod di komputer","Code on the computer"), '<div class="kwNote">'+E(f.name)+' · '+E(f.host)+'</div><input id="kwCode" class="kwCode" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="ABC123"><button class="btn gold full" id="kwCodeGo">'+L("Sambung","Connect")+'</button>', function(s){
  s.querySelector("#kwCodeGo").onclick=function(){ var code=s.querySelector("#kwCode").value.trim().toUpperCase(); if(!/^[A-Z0-9]{6}$/.test(code)){ H.toast(L("Kod mesti 6 aksara","The code has 6 characters")); return; }
    closeSheet(); KIND="net"; ST={st:"connecting", name:f.name}; render(); try{ N().netPair("myihsan-kawal:"+JSON.stringify({host:f.host, port:f.port, code:code})); }catch(e){} }; }); }

// native -> here
function onEv(r){ if(!r) return; if(r.found){ FOUND=r.found||[]; if(PAGE==="wifi") render(); return; }
  if(r.kind) KIND=r.kind; var was=ST.st; ST={st:r.st||"off", name:r.name||ST.name, left:r.left, devName:r.devName||ST.devName, err:r.err};
  if(r.st==="on" && r.id){ var c=C(), d=c.devs.filter(function(x){ return x.id===r.id; })[0]; if(!d){ d={id:r.id, kind:r.kind||KIND}; c.devs.unshift(d); } d.name=r.name||d.name||"PC"; d.os=r.os||d.os||""; d.last=Date.now(); c.devs=c.devs.slice(0, 8); saveC();
    if(r.os && /^(win|mac|cros|tv)$/.test(r.os) && !c.osSet){ c.os=r.os; } }
  if(r.err && r.err!=="none"){ H.toast(errText(r.err)); }
  if(!ROOT) return;
  if(r.st==="on" && was!=="on" && (PAGE==="connect"||PAGE==="wifi")){ PAGE="pad"; MODE="pad"; buzz(); }
  if(r.st==="pairing" && PAGE!=="connect"){ PAGE="connect"; }
  if(r.st==="off" && was==="on"){ H.toast(L("Sambungan terputus","Disconnected")); }
  volHook(); render(); }
function errText(e){ var m={code:L("Kod salah. Cuba lagi.","Wrong code. Try again."), cert:L("Komputer ini bukan yang dipasangkan dahulu. Pasang semula.","This is not the computer you paired. Pair again."), unsupported:L("Bluetooth tidak dapat dimulakan. Cuba lagi atau guna Wi-Fi.","Bluetooth couldn't start. Try again or use Wi-Fi."), busy:L("Aplikasi lain sedang guna mod papan kekunci Bluetooth. Tutupnya, kemudian cuba lagi.","Another app is using Bluetooth keyboard mode. Close it, then try again."), net:L("Tidak dapat sampai ke komputer. Pastikan Wi-Fi yang sama dan program dibuka.","Couldn't reach the computer. Check it's on the same Wi-Fi with the program open."), perm:L("Perlu kebenaran Peranti berdekatan","Needs the Nearby devices permission")};
  return m[e]||(L("Ralat: ","Error: ")+String(e).slice(0, 60)); }
function onVol(r){ if(!ROOT || !C().vol || !live() || PAGE!=="pad") return; key(0, r && r.k==="up"?K.pgup:K.pgdn); buzz(); }

window.Kawal={
  open:function(el, helpers){ H=helpers; el.innerHTML="<div></div>"; ROOT=el.firstChild; if(!onEv._on){ onEv._on=1; H.on("kawal", onEv); H.on("volkey", onVol); }
    try{ if(has("kawalState")){ var s=JSON.parse(N().kawalState()||"{}"); if(s && s.st){ KIND=s.kind||KIND; ST={st:s.st, name:s.name, devName:s.devName}; } } }catch(e){}
    if(!live() && C().auto && C().devs.length && ST.st==="off" && !this._tried){ this._tried=1; var d=C().devs[0]; if(d.kind==="bt"? canBt()==="ok" : has("netConnect")) reconnect(d.id); }
    if(live()) PAGE="pad"; else if(canBt()!=="ok" && PAGE==="connect") PAGE="wifi";
    if(PAGE==="wifi") netFind();
    if(C().awake) applySet("awake");
    render(); volHook(); },
  leave:function(){ if(!ROOT) return; closeSheet(); if(has("setVolumeKeys")) try{ N().setVolumeKeys(false); }catch(e){} if(C().awake && has("keepScreenOn")) try{ N().keepScreenOn(false, -1); }catch(e){}
    if(!C().stay && live()) disconnect(); ROOT=null; },
  back:function(){ if(!ROOT || !document.body.contains(ROOT)) return false; if(document.querySelector(".kwSheet")){ closeSheet(); return true; } if(PAGE==="set"){ go("back"); return true; } if(PAGE==="wifi" && canBt()==="ok"){ go("connect"); return true; } if(PAGE==="pad" && MODE!=="pad"){ MODE="pad"; render(); return true; } return false; },
  // for tests
  _t:{usageOf:usageOf, kbUsage:kbUsage, nav:nav, typed:typed, flush:flush, onEv:onEv, state:function(){ return {page:PAGE, mode:MODE, kind:KIND, st:ST.st}; }}
};
})();
