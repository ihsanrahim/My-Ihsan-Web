/* My Ihsan 0.8.58 (owner: "make the svg more realistic like an actual specific identifiable shoe" › mockup › "Do all"):
   one shared model per kind of shoe (real proportions: length 1, heights as a fraction of the length), drawn here as a detailed
   side view (SVG) and in fit/shoe_model3d.js as a 3D shoe you can turn. Original drawings of shoe TYPES: no brands, no logos.
   Model: b = upper base (sole top) keys [t, y], o = sole bottom keys, tp = upper top keys (collar, throat, toe box), op = collar
   opening [t0, t1], wid = width factor, up = upper colour, tx = surface (mesh, knit, canvas, nub, leather, eva), pn = panels
   [colour, [[t, f]...], stitch] where f = 0 at the sole … 1 at the top line, lc = laces, so = sole, x = extras.
   ShoeArt.svg(id, cls) → "<svg …>"; ShoeArt.M = models; ShoeArt.fn = shared shape functions. */
(function(){
"use strict";
function sm(a, b, x){ var t = Math.max(0, Math.min(1, (x-a)/(b-a))); return t*t*(3-2*t); }
function key(k, t){ if(t <= k[0][0]) return k[0][1]; for(var i=1;i<k.length;i++) if(t <= k[i][0]){ var a=k[i-1], b=k[i], u=(t-a[0])/(b[0]-a[0]); u=u*u*(3-2*u); return a[1]+(b[1]-a[1])*u; } return k[k.length-1][1]; }
// rounded heel (radius .06, plan only) and toe (radius .12, plan and profile)
function ends(t){ var h = .06, r = .12; return [t < h ? Math.sqrt(Math.max(0, 1-Math.pow((h-t)/h, 2))) : 1, t > 1-r ? Math.sqrt(Math.max(0, 1-Math.pow((t-1+r)/r, 2))) : 1]; }
var DW = [[0,.085],[.12,.1],[.45,.09],[.7,.13],[.9,.115],[1,.1]];
function W(m, t){ var e = ends(t); return key(m.w || DW, t) * (m.wid || 1) * 1.25 * Math.max(.03, e[0]*e[1]); }
function base(m, t){ return key(m.b, t); }
function bot(m, t){ return key(m.o || [[0,0],[.8,0],[1,.02]], t); }
function top(m, t){ var b = base(m, t), h = key(m.tp, t), e = ends(t)[1]; return b + Math.max(.006, (h-b) * Math.max(.06, Math.pow(e, .8))); }
function hy(m, t, f){ var b = base(m, t); return b + (top(m, t) - b) * f; }

// ---- panel helpers, in (t, f)
function HC(c){ return [c, [[0,0],[.19,0],[.21,.35],[.14,.72],[0,.78]], 1]; }
function TC(c, t0){ return [c, [[t0,0],[t0+.025,.55],[t0+.08,1],[1.01,1],[1.01,0]], 1]; }
function MG(c, t0, t1, f){ return [c, [[t0,0],[t1,0],[t1,f],[t0,f]], 1]; }
function EY(c, t0, t1){ return [c, [[t0,.74],[t1,.8],[t1+.01,.93],[t0,.93]], 1]; }
function CL(c, t1){ return [c, [[0,.86],[t1,.86],[t1,1.02],[0,1.02]], 0]; }

var M = {
  walk: {b: [[0,.095],[.6,.075],[1,.075]], o: [[0,0],[.78,0],[1,.035]], tp: [[0,.33],[.12,.31],[.22,.29],[.3,.32],[.55,.24],[.8,.185],[1,.165]], op: [.06,.3],
    up: "#6b7a8f", tx: "mesh", ln: "#2a3140", tg: "#7d8ca2", pn: [MG("#4b5768", .2, .94, .16), HC("#3d4756"), TC("#55637a", .84), EY("#3d4756", .32, .58), CL("#2a3140", .3)],
    lc: {t: [.33,.58], n: 6, f: .84, c: "#eef0f3", e: "#2a3140"}, so: {k: "foam", c: "#3a3a3a", m: "#f1efe9"}, x: {tab: "#3d4756"}},
  office: {b: [[0,.07],[.22,.07],[.45,.04],[.65,.03],[1,.035]], o: [[0,0],[.22,0],[.24,.058],[.45,.03],[.6,.014],[.75,.002],[.95,.008],[1,.02]], tp: [[0,.29],[.15,.28],[.33,.25],[.42,.28],[.6,.225],[.85,.17],[1,.15]], op: [.06,.33],
    up: "#1e1b1a", tx: "leather", gl: .7, ln: "#9c7b5b", tg: "#26211f", pn: [["#272321", [[.2,0],[.36,0],[.42,.45],[.55,.84],[.56,.97],[.33,.99],[.2,.65]], 1], HC("#141211"), ["#1e1b1a", [[.78,0],[.785,.5],[.8,1.02]], 0], CL("#9c7b5b", .32)],
    lc: {t: [.37,.53], n: 4, f: .86, c: "#141211", e: "#3a3330"}, so: {k: "heel", c: "#2a2220", h: .23}},
  run: {b: [[0,.12],[.5,.1],[.8,.075],[1,.08]], o: [[0,0],[.75,0],[1,.045]], tp: [[0,.38],[.12,.36],[.22,.33],[.3,.36],[.55,.27],[.8,.195],[.94,.175],[1,.165]], op: [.06,.3],
    up: "#5d7fae", tx: "mesh", ln: "#20283a", tg: "#7a97c2", pn: [HC("#33425c"), ["#3e5a82", [[.3,.74],[.6,.8],[.62,0],[.42,0]], 1], TC("#45648f", .88), MG("#3e5a82", .25, .88, .08), EY("#2f3f5c", .3, .6), CL("#20283a", .3)],
    lc: {t: [.32,.6], n: 6, f: .84, c: "#f4f6f9", e: "#1d2433"}, so: {k: "foam", c: "#2b3340", m: "#f2f4f7"}, x: {tab: "#f0a63a"}},
  school: {b: [[0,.065],[1,.065]], o: [[0,0],[.85,0],[1,.015]], tp: [[0,.27],[.15,.26],[.3,.29],[.55,.215],[.8,.16],[1,.14]], op: [.06,.3],
    up: "#f3f2ee", tx: "canvas", ln: "#d9d6cf", tg: "#ecebe6", pn: [TC("#fbfbf9", .86), EY("#e6e4de", .32, .58), CL("#d9d6cf", .3)],
    lc: {t: [.33,.58], n: 6, f: .84, c: "#ffffff", e: "#b9bcc2", metal: 1}, so: {k: "cup", c: "#fbfbf9", line: "#c9c7c0"}},
  court: {b: [[0,.08],[1,.065]], o: [[0,0],[.85,0],[1,.02]], tp: [[0,.31],[.15,.29],[.3,.31],[.55,.235],[.8,.175],[1,.15]], op: [.06,.3],
    up: "#f4f5f7", tx: "mesh", ln: "#1f3f8a", tg: "#e8ebf2", pn: [HC("#2456c4"), MG("#2456c4", .22, .9, .16), ["#c98a4b", [[.9,0],[.92,.35],[1.01,.6],[1.01,0]], 0], EY("#2456c4", .32, .58), CL("#1f3f8a", .3)],
    lc: {t: [.33,.58], n: 6, f: .84, c: "#ffffff", e: "#1f3f8a"}, so: {k: "cup", c: "#c98a4b", line: "#a86f38"}, x: {tab: "#2456c4"}},
  hike: {b: [[0,.1],[1,.085]], o: [[0,0],[.85,0],[1,.03]], tp: [[0,.47],[.25,.47],[.33,.42],[.55,.28],[.8,.21],[1,.19]], op: [.06,.26], dip: 1,
    up: "#6f7a5a", tx: "nub", ln: "#2c2f28", tg: "#7d8866", pn: [HC("#4c5440"), ["#8a8f80", [[.3,.2],[.55,.3],[.6,.75],[.34,.72]], 1], ["#2e3230", [[.84,0],[.87,.3],[.95,.55],[1.01,.7],[1.01,0]], 0], MG("#2e3230", .1, .9, .1), EY("#4c5440", .3, .56), CL("#2c2f28", .26)],
    lc: {t: [.3,.56], n: 6, f: .82, c: "#a0522d", e: "#9aa0a6", metal: 1, hook: 2}, so: {k: "lug", c: "#2f3236", m: "#cdbb92"}, x: {tab: "#2c2f28"}},
  travel: {b: [[0,.075],[1,.065]], o: [[0,0],[.82,0],[1,.025]], tp: [[0,.28],[.12,.26],[.3,.28],[.55,.225],[.8,.17],[1,.145]], op: [.06,.38],
    up: "#4d5562", tx: "knit", ln: "#2f343c", tg: "#4d5562", pn: [HC("#3c424c"), CL("#2f343c", .38)],
    so: {k: "foam", c: "#5c636e", m: "#e7e5e0"}, x: {tab: "#c9a646", loop: "#c9a646"}},
  home: {sandal: 1, b: [[0,.05],[.5,.045],[1,.04]], o: [[0,0],[1,0]], tp: [[0,.05],[1,.04]], op: [0,0],
    up: "#6a4a32", tx: "leather", st: [[.42,.7,.11], [.76,.86,.07]], hs: 1, so: {k: "bed", c: "#2a2522", m: "#c9a77a"}},
  gym: {b: [[0,.06],[1,.055]], o: [[0,0],[.88,0],[1,.015]], tp: [[0,.29],[.15,.27],[.3,.3],[.55,.23],[.8,.17],[1,.145]], op: [.06,.3], wid: 1.08,
    up: "#2b2b2e", tx: "mesh", ln: "#1a1a1c", tg: "#38383c", pn: [HC("#1d1d20"), TC("#3a3a3e", .88), EY("#1d1d20", .32, .58), CL("#c23b3b", .3)],
    lc: {t: [.33,.52], n: 4, f: .84, c: "#e6e6e6", e: "#111"}, so: {k: "cup", c: "#e9e9e9", line: "#bdbdbd"}, x: {strap: [[.58, "#c23b3b"]], tab: "#c23b3b"}},
  ball: {b: [[0,.045],[1,.035]], o: [[0,0],[1,.005]], tp: [[0,.28],[.15,.26],[.3,.27],[.55,.2],[.8,.145],[1,.115]], op: [.06,.3], wid: .95,
    up: "#1f8f6a", tx: "leather", gl: .4, ln: "#0f3f30", tg: "#22a07a", pn: [HC("#146b4f"), TC("#22a07a", .86), EY("#146b4f", .33, .6), CL("#0f3f30", .3)],
    lc: {t: [.34,.6], n: 6, f: .85, c: "#f4f4f4", e: "#0f3f30"}, so: {k: "stud", c: "#2d2d2d", studs: [.07,.17,.55,.66,.77,.88]}},
  work: {b: [[0,.075],[1,.075]], o: [[0,0],[.85,0],[1,.02]], tp: [[0,.6],[.28,.6],[.37,.48],[.55,.3],[.8,.215],[.92,.2],[1,.19]], op: [.06,.27], dip: 1,
    up: "#b47a40", tx: "nub", ln: "#2f2a27", tg: "#8a5a2c", pn: [HC("#8f5d2e"), TC("#9a6532", .84), ["#2e2824", [[.92,0],[.93,.25],[1.01,.4],[1.01,0]], 0], ["#d9dde0", [[.04,.31],[.19,.31],[.19,.345],[.04,.345]], 0], EY("#7d4f26", .3, .57), CL("#2f2a27", .27)],
    lc: {t: [.3,.57], n: 6, f: .82, c: "#e8dcc6", e: "#b8b8b8", metal: 1, hook: 2}, so: {k: "lug", c: "#2a2522", m: "#3b2a1c"}, x: {tab: "#2f2a27"}},
  care: {b: [[0,.075],[1,.07]], o: [[0,0],[.85,0],[1,.02]], tp: [[0,.25],[.15,.24],[.3,.27],[.5,.255],[.75,.22],[1,.2]], op: [.06,.42], wid: 1.06,
    up: "#3c7fbf", tx: "eva", gl: .35, ln: "#2c5f8f", pn: [CL("#2c5f8f", .42)],
    so: {k: "clog", c: "#2c5f8f"}, x: {holes: [[.6,.9],[.66,.93],[.72,.92],[.78,.9],[.63,.75],[.69,.78],[.75,.76],[.81,.72]]}},
  formal: {b: [[0,.07],[.22,.07],[.45,.035],[.65,.022],[1,.03]], o: [[0,0],[.22,0],[.24,.06],[.45,.03],[.6,.012],[.75,0],[.95,.006],[1,.02]], tp: [[0,.29],[.15,.28],[.33,.25],[.45,.27],[.6,.22],[.85,.16],[1,.14]], op: [.06,.34], wid: .92,
    up: "#4a2a17", tx: "leather", gl: 1, ln: "#c89b6a", tg: "#3c2212", pn: [HC("#40240f"), ["#3c2212", [[.33,.6],[.5,.72],[.5,1.02],[.33,1.02]], 1], ["#4a2a17", [[.78,0],[.785,.5],[.8,1.02]], 0], CL("#c89b6a", .34)],
    lc: {t: [.36,.48], n: 4, f: .95, c: "#1a0f08", e: "#1a0f08", bar: 1}, so: {k: "heel", c: "#2a1a10", h: .23}, x: {brogue: .79}},
  street: {b: [[0,.085],[1,.075]], o: [[0,0],[.85,0],[1,.02]], tp: [[0,.43],[.22,.43],[.3,.39],[.55,.26],[.8,.185],[1,.16]], op: [.06,.27], dip: 1,
    up: "#f2f2f0", tx: "leather", gl: .45, ln: "#1b1b1b", tg: "#f2f2f0", pn: [HC("#1b1b1b"), TC("#1b1b1b", .84), ["#1b1b1b", [[.08,.72],[.3,.6],[.32,.98],[.08,.98]], 1], EY("#1b1b1b", .29, .58), MG("#d9d9d6", .2, .84, .1), CL("#1b1b1b", .27)],
    lc: {t: [.29,.58], n: 8, f: .84, c: "#f6f6f4", e: "#333"}, so: {k: "cup", c: "#f6f6f4", line: "#c6c6c2"}},
  access: {b: [[0,.09],[1,.075]], o: [[0,0],[.82,0],[1,.03]], tp: [[0,.32],[.15,.31],[.3,.33],[.55,.26],[.8,.2],[1,.18]], op: [.06,.32], wid: 1.12,
    up: "#5b6470", tx: "mesh", ln: "#353b44", tg: "#69727e", pn: [HC("#454c56"), TC("#454c56", .86), CL("#353b44", .32)],
    so: {k: "foam", c: "#3a3a3a", m: "#ecebe6"}, x: {strap: [[.42, "#3a414b"], [.56, "#3a414b"]], zip: .2, tab: "#c9a646"}},
  water: {b: [[0,.06],[1,.055]], o: [[0,0],[.85,0],[1,.02]], tp: [[0,.26],[.15,.25],[.3,.265],[.55,.205],[.8,.155],[1,.135]], op: [.06,.33],
    up: "#2a9db0", tx: "mesh", ln: "#1b5f6a", tg: "#2a9db0", pn: [["#1b5f6a", [[0,0],[1.01,0],[1.01,.45],[.94,.3],[.6,.18],[.2,.2],[0,.25]], 1], CL("#1b5f6a", .33)],
    lc: {t: [.36,.6], n: 5, f: .86, c: "#e9eef0", e: "#1b5f6a", bungee: 1}, so: {k: "cup", c: "#3a3f44", line: "#2a2e32", drain: 1}, x: {tab: "#1b5f6a"}},
  cycle: {b: [[0,.05],[1,.04]], o: [[0,0],[.88,0],[1,.012]], tp: [[0,.29],[.15,.27],[.3,.29],[.55,.22],[.8,.155],[1,.13]], op: [.06,.3], wid: .95,
    up: "#f4f4f4", tx: "leather", gl: .5, ln: "#1b1b1b", tg: "#f4f4f4", pn: [HC("#1b1b1b"), TC("#e2e2e2", .9), CL("#1b1b1b", .3)],
    so: {k: "plate", c: "#1b1b1b"}, x: {strap: [[.64, "#1b1b1b"]], dial: [.45, .8], cleat: .64}},
  special: {b: [[0,.05],[1,.03]], o: [[0,0],[.7,0],[.9,.004],[1,.02]], tp: [[0,.27],[.15,.25],[.3,.27],[.55,.19],[.8,.13],[1,.1]], op: [.06,.33], wid: .9,
    up: "#c0392b", tx: "nub", ln: "#2b2b2b", tg: "#a83224", pn: [["#2b2b2b", [[0,0],[1.01,0],[1.01,.6],[.85,.35],[.5,.22],[.15,.2],[0,.35]], 0], HC("#2b2b2b"), CL("#2b2b2b", .33)],
    so: {k: "thin", c: "#2b2b2b"}, x: {strap: [[.44, "#2b2b2b"], [.56, "#2b2b2b"]], tab: "#2b2b2b"}},
  fitter: {b: [[0,.09],[1,.08]], o: [[0,0],[.82,0],[1,.03]], tp: [[0,.33],[.15,.32],[.3,.34],[.55,.28],[.8,.215],[1,.195]], op: [.06,.32], wid: 1.15,
    up: "#2a2624", tx: "leather", gl: .5, ln: "#a88a6a", tg: "#2a2624", pn: [HC("#1e1b19"), TC("#33302d", .86), CL("#a88a6a", .32)],
    so: {k: "foam", c: "#232323", m: "#3a3634"}, x: {strap: [[.42, "#1e1b19"], [.55, "#1e1b19"]]}}
};

// ---- side view, toe to the right. One scale for every shoe (190 units = the shoe's length), so a boot stands taller than a shoe.
// side views read long next to a photo, so they are drawn a little narrower (as in the approved mockup)
var SC = 190, SX = SC*.86, VH = 136, G = VH - 8, X0 = 12, n = 0;
function X(t){ return X0 + t*SX; }
function Y(h){ return G - h*SC; }
function P(x, y){ return x.toFixed(1) + " " + y.toFixed(1); }
function poly(m, pts, close){ var o = [], i, k;   // (t, f) polygon, each edge split so curves follow the shoe
  for(i=0;i<pts.length;i++){ var a = pts[i], b = pts[(i+1)%pts.length]; if(!close && i === pts.length-1){ o.push([a[0], a[1]]); break; }
    for(k=0;k<8;k++){ var u = k/8; o.push([a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u]); } }
  return "M" + o.map(function(p){ var t = Math.max(0, Math.min(1, p[0])); return P(X(t), Y(hy(m, t, Math.min(1, p[1])))); }).join("L") + (close ? "Z" : ""); }
function upperPath(m){ var s = [], i, N = 90;
  for(i=0;i<=12;i++){ var f = i/12; s.push(P(X(0) - 3.2*Math.sin(Math.PI*f*.85) + (f>.9?(f-.9)*8:0), Y(hy(m, 0, f)))); }
  for(i=1;i<=N;i++){ var t = i/N; s.push(P(X(t), Y(top(m, t)))); }
  for(i=N;i>=0;i--){ t = i/N; s.push(P(X(t), Y(base(m, t)))); }
  return "M" + s.join("L") + "Z"; }
function slabPath(m, f0, f1, t0, t1, ext){ var s = [], i, N = 70; t0 = t0 || 0; t1 = t1 == null ? 1 : t1; ext = ext == null ? .016 : ext;
  for(i=0;i<=N;i++){ var t = t0 + (t1-t0)*i/N, x = X(t0 === 0 && i === 0 ? -ext : t1 === 1 && i === N ? 1+ext : t); s.push(P(x, Y(f1(t)))); }
  for(i=N;i>=0;i--){ t = t0 + (t1-t0)*i/N; x = X(t0 === 0 && i === 0 ? -ext : t1 === 1 && i === N ? 1+ext : t); s.push(P(x, Y(f0(t)))); }
  return "M" + s.join("L") + "Z"; }

function defs(p, m){ return '<defs>' +
  '<filter id="'+p+'b" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="2.4"/></filter>' +
  '<filter id="'+p+'nub" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .22"/></feComponentTransfer><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="multiply"/></filter>' +
  '<pattern id="'+p+'mesh" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="1.6" cy="1.6" r=".75" fill="rgba(20,30,50,.26)"/></pattern>' +
  '<pattern id="'+p+'knit" width="3" height="2.6" patternUnits="userSpaceOnUse"><path d="M0 0L1.5 2.2L3 0" fill="none" stroke="rgba(0,0,0,.25)" stroke-width=".6"/></pattern>' +
  '<pattern id="'+p+'canvas" width="1.8" height="1.8" patternUnits="userSpaceOnUse"><path d="M0 .9H1.8M.9 0V1.8" stroke="rgba(0,0,0,.07)" stroke-width=".5"/></pattern>' +
  '<pattern id="'+p+'lug" width="9" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 L4.5 2 L9 8" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="1.4"/></pattern>' +
  '<linearGradient id="'+p+'gu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>' +
  '<radialGradient id="'+p+'gt" cx=".75" cy=".3" r=".6"><stop offset="0" stop-color="#fff" stop-opacity="'+(.25+.3*(m.gl||0))+'"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
  '<linearGradient id="'+p+'gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>' +
  '<linearGradient id="'+p+'gm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset=".5" stop-color="#9a9a9a"/><stop offset="1" stop-color="#5a5a5a"/></linearGradient>' +
  '</defs>'; }
var ST = 'fill="none" stroke="rgba(255,240,210,.55)" stroke-width=".7" stroke-dasharray="2.2 1.6" stroke-linecap="round"';
var ED = 'fill="none" stroke="rgba(0,0,0,.35)" stroke-width=".8"';

function sole(m, p){ var s = m.so, k = s.k, o = "", b = function(t){ return bot(m, t); }, bs = function(t){ return base(m, t); }, i;
  if(k === "foam"){
    o += '<path d="'+slabPath(m, b, function(t){ return bot(m, t) + .022; })+'" fill="'+s.c+'"/>';
    o += '<path d="'+slabPath(m, function(t){ return bot(m, t) + .018; }, function(t){ return base(m, t) + .006; })+'" fill="'+s.m+'"/>';
    o += '<path d="'+slabPath(m, function(t){ return bot(m, t) + .018; }, function(t){ return base(m, t) + .006; })+'" fill="url(#'+p+'gs)" opacity=".5"/>';
    o += '<path d="M'+P(X(.04), Y(bot(m, .04)+.05))+'C'+P(X(.3), Y(.045))+' '+P(X(.6), Y(.05))+' '+P(X(.95), Y(bot(m,.95)+.03))+'" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="1"/>';
  } else if(k === "cup" || k === "clog"){
    var up = k === "clog" ? .0 : .012;
    o += '<path d="'+slabPath(m, b, function(t){ return base(m, t) + up; })+'" fill="'+s.c+'"/>';
    if(k === "cup") o += '<path d="M'+P(X(-.01), Y(bot(m,0)+.03))+'L'+P(X(1.01), Y(bot(m,1)+.03))+'" stroke="'+s.line+'" stroke-width="1.4"/>';
    o += '<path d="'+slabPath(m, b, function(t){ return bot(m, t) + .012; })+'" fill="rgba(0,0,0,.25)"/>';
    if(s.drain) for(i=0;i<7;i++) o += '<ellipse cx="'+X(.1+i*.13).toFixed(1)+'" cy="'+Y(bot(m, .1+i*.13)+.03).toFixed(1)+'" rx="2.2" ry="1.3" fill="#111"/>';
  } else if(k === "lug"){
    o += '<path d="'+slabPath(m, b, function(t){ return base(m, t) - .02; })+'" fill="'+s.c+'"/>';
    o += '<path d="'+slabPath(m, b, function(t){ return base(m, t) - .02; })+'" fill="url(#'+p+'lug)"/>';
    o += '<path d="'+slabPath(m, function(t){ return base(m, t) - .022; }, function(t){ return base(m, t) + .004; })+'" fill="'+s.m+'"/>';
    o += '<path d="M'+P(X(0), Y(base(m,0)-.009))+'L'+P(X(1), Y(base(m,1)-.009))+'" '+ST+'/>';
    for(i=0;i<9;i++){ var lt = .03+i*.12; o += '<rect x="'+X(lt).toFixed(1)+'" y="'+(G-.5).toFixed(1)+'" width="'+(SX*.06).toFixed(1)+'" height="2.6" fill="#1c1916"/>'; }
  } else if(k === "heel"){
    var h = s.h;
    o += '<path d="M'+P(X(0)-1, Y(base(m,0)))+'L'+P(X(h), Y(base(m,h)))+'L'+P(X(h), G)+'L'+P(X(0)-1, G)+'Z" fill="'+s.c+'"/>';
    o += '<path d="M'+P(X(0)-1, G-5)+'H'+X(h).toFixed(1)+'M'+P(X(0)-1, G-10)+'H'+X(h).toFixed(1)+'" stroke="rgba(255,255,255,.12)" stroke-width=".8"/>';
    o += '<path d="M'+P(X(0)-1, G-2.4)+'H'+X(h).toFixed(1)+'V'+G+'H'+(X(0)-1).toFixed(1)+'Z" fill="#111"/>';
    o += '<path d="'+slabPath(m, function(t){ return Math.max(bot(m, t), base(m, t) - .016); }, function(t){ return base(m, t) + .003; }, h - .01, 1)+'" fill="'+s.c+'"/>';
    o += '<path d="'+poly(m, [[h,-.02],[1,-.02]], 0).replace(/[\d.]+ [\d.]+/g, function(q){ var a = q.split(" "); return a[0] + " " + (+a[1]+2.2).toFixed(1); })+'" '+ST+'/>';
  } else if(k === "stud"){
    o += '<path d="'+slabPath(m, b, function(t){ return base(m, t) + .004; })+'" fill="'+s.c+'"/>';
    s.studs.forEach(function(t){ var x = X(t), y = Y(bot(m, t)); o += '<path d="M'+P(x-4, y)+'L'+P(x-2.6, y+7)+'L'+P(x+2.6, y+7)+'L'+P(x+4, y)+'Z" fill="#cfd3d6"/>'; });
  } else if(k === "plate" || k === "thin"){
    o += '<path d="'+slabPath(m, b, function(t){ return base(m, t) + (k === "thin" ? .01 : .003); })+'" fill="'+s.c+'"/>';
    o += '<path d="'+slabPath(m, b, function(t){ return base(m, t) + .003; })+'" fill="url(#'+p+'gs)"/>';
  } else if(k === "bed"){
    o += '<path d="'+slabPath(m, b, function(t){ return bot(m, t) + .014; })+'" fill="'+s.c+'"/>';
    o += '<path d="'+slabPath(m, function(t){ return bot(m, t) + .012; }, function(t){ return base(m, t) + (t < .2 ? .012*(1-t/.2) : t > .55 && t < .75 ? .006 : 0); })+'" fill="'+s.m+'"/>';
    o += '<path d="M'+P(X(-.01), Y(base(m,0)+.004))+'L'+P(X(1.01), Y(base(m,1)+.002))+'" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>';
  }
  return o; }

function laces(m, p){ var l = m.lc, o = "", i, pts = [];
  for(i=0;i<l.n;i++){ var t = l.t[0] + (l.t[1]-l.t[0])*i/(l.n-1); pts.push([X(t), Y(hy(m, t, l.f))]); }
  if(l.bar){ pts.forEach(function(q){ o += '<path d="M'+P(q[0], q[1])+'L'+P(q[0]-1.5, q[1]-5)+'" stroke="'+l.c+'" stroke-width="1.6" stroke-linecap="round"/>'; }); return o; }
  pts.forEach(function(q, i){
    if(i < pts.length-1){ var r = pts[i+1]; o += '<path d="M'+P(q[0], q[1])+'L'+P(r[0]+1, r[1]-3.2)+'" stroke="'+l.c+'" stroke-width="'+(l.bungee?1.4:1.9)+'" stroke-linecap="round"/>'; }
    o += i < (l.hook||0) ? '<path d="M'+P(q[0]-2, q[1]+1)+'c0-4 5-5 6-2" fill="none" stroke="url(#'+p+'gm)" stroke-width="1.7"/>'
      : '<circle cx="'+q[0].toFixed(1)+'" cy="'+q[1].toFixed(1)+'" r="'+(l.metal?1.7:1.3)+'" fill="'+(l.metal?'url(#'+p+'gm)':l.e)+'"'+(l.metal?' stroke="#333" stroke-width=".4"':'')+'/>'; });
  var a = pts[0];
  if(l.bungee) o += '<path d="M'+P(a[0], a[1])+'C'+P(a[0]-6, a[1]-2)+' '+P(a[0]-8, a[1]+4)+' '+P(a[0]-6, a[1]+9)+'" stroke="'+l.c+'" stroke-width="1.4" fill="none"/><rect x="'+(a[0]-9).toFixed(1)+'" y="'+(a[1]+8).toFixed(1)+'" width="5" height="6" rx="1.6" fill="#222"/>';
  else o += '<path d="M'+P(a[0]+1, a[1]-1)+'C'+P(a[0]-4, a[1]+3)+' '+P(a[0]-6, a[1]+8)+' '+P(a[0]-4, a[1]+12)+'M'+P(a[0]+2, a[1]-1)+'C'+P(a[0]-1, a[1]+5)+' '+P(a[0]-1, a[1]+9)+' '+P(a[0]+2, a[1]+13)+'" stroke="'+l.c+'" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
    '<path d="M'+P(a[0]-1, a[1]-1)+'c-3-2-6-1-6 1.5s4 2.5 6 0zM'+P(a[0]+2, a[1]-1)+'c2-3 6-3 6 0s-4 2.5-6 .5z" fill="none" stroke="'+l.c+'" stroke-width="1.2"/>';
  return o; }

function extras(m, p){ var x = m.x || {}, o = "";
  (x.strap || []).forEach(function(s){ var t = s[0], d = .045;
    o += '<path d="'+poly(m, [[t-d,.32],[t+d*.4,.3],[t+d*.9,1.02],[t-d*.5,1.02]], 1)+'" fill="'+s[1]+'"/>';
    o += '<path d="'+poly(m, [[t-d+.006,.38],[t-d*.5+.006,.98]], 0)+'" '+ST+'/><path d="'+poly(m, [[t+d*.4-.006,.36],[t+d*.9-.006,.98]], 0)+'" '+ST+'/>';
    var q = [X(t-d*.3), Y(hy(m, t-d*.3, .3))]; o += '<rect x="'+(q[0]-3).toFixed(1)+'" y="'+(q[1]-1).toFixed(1)+'" width="7" height="3.4" rx="1" fill="none" stroke="url(#'+p+'gm)" stroke-width="1.1"/>'; });
  if(x.zip){ var zt = x.zip; o += '<path d="'+poly(m, [[zt,.12],[zt+.012,.95]], 0)+'" stroke="#222" stroke-width="2.4" fill="none"/><path d="'+poly(m, [[zt,.12],[zt+.012,.95]], 0)+'" stroke="#bbb" stroke-width="1.6" stroke-dasharray=".6 .8" fill="none"/>';
    var zq = [X(zt+.012), Y(hy(m, zt+.012, .92))]; o += '<rect x="'+(zq[0]-1.6).toFixed(1)+'" y="'+zq[1].toFixed(1)+'" width="3.2" height="7" rx="1.2" fill="url(#'+p+'gm)"/>'; }
  (x.holes || []).forEach(function(h){ o += '<ellipse cx="'+X(h[0]).toFixed(1)+'" cy="'+Y(hy(m, h[0], h[1])).toFixed(1)+'" rx="2.3" ry="1.5" fill="rgba(0,0,0,.55)"/>'; });
  if(x.dial){ var dq = [X(x.dial[0]), Y(hy(m, x.dial[0], x.dial[1]))]; o += '<path d="'+poly(m, [[x.dial[0]-.05,.86],[x.dial[0]+.14,.45]], 0)+'" stroke="#555" stroke-width=".9" fill="none"/><circle cx="'+dq[0].toFixed(1)+'" cy="'+dq[1].toFixed(1)+'" r="5.2" fill="#2a2a2a"/><circle cx="'+dq[0].toFixed(1)+'" cy="'+dq[1].toFixed(1)+'" r="3.4" fill="#ff8a00"/><circle cx="'+dq[0].toFixed(1)+'" cy="'+dq[1].toFixed(1)+'" r="3.4" fill="none" stroke="#222" stroke-width=".6" stroke-dasharray=".7 .7"/>'; }
  if(x.cleat){ var cq = X(x.cleat); o += '<path d="M'+P(cq-9, G-4)+'L'+P(cq+9, G-4)+'L'+P(cq+7, G+1)+'L'+P(cq-7, G+1)+'Z" fill="#ff8a00"/>'; }
  if(x.brogue){ for(var i=0;i<9;i++){ var bt = x.brogue + .004*i/8, bf = i/8; o += '<circle cx="'+(X(bt)-2.4).toFixed(1)+'" cy="'+Y(hy(m, bt, bf*.97)).toFixed(1)+'" r=".8" fill="#150a04"/>'; } }
  if(x.tab){ var tq = [X(0)-1, Y(top(m, 0))]; o += '<path d="M'+P(tq[0]+3, tq[1]+1)+'C'+P(tq[0]-6, tq[1]-1)+' '+P(tq[0]-7, tq[1]+8)+' '+P(tq[0]+1, tq[1]+10)+'" fill="none" stroke="'+x.tab+'" stroke-width="3" stroke-linecap="round"/>'; }
  if(x.loop){ var lq = [X(m.op[1]+.01), Y(top(m, m.op[1]+.01))]; o += '<path d="M'+P(lq[0]-2, lq[1]+1)+'c-1-6 6-8 8-3" fill="none" stroke="'+x.loop+'" stroke-width="2.4" stroke-linecap="round"/>'; }
  return o; }

function sandal(m, p){ var o = sole(m, p);
  m.st.forEach(function(s){ var t0 = s[0], t1 = s[1], h = s[2], a = [X(t0), Y(base(m, t0))], b = [X(t1), Y(base(m, t1))], hh = h*SC;
    o += '<path d="M'+P(a[0], a[1])+'C'+P(a[0]+2, a[1]-hh*1.1)+' '+P(b[0]-2, b[1]-hh*1.1)+' '+P(b[0], b[1])+'Z" fill="'+m.up+'"/>';
    o += '<path d="M'+P(a[0], a[1])+'C'+P(a[0]+2, a[1]-hh*1.1)+' '+P(b[0]-2, b[1]-hh*1.1)+' '+P(b[0], b[1])+'Z" fill="url(#'+p+'gu)"/>';
    o += '<path d="M'+P(a[0]+2, a[1]-1)+'C'+P(a[0]+4, a[1]-hh*.95)+' '+P(b[0]-4, b[1]-hh*.95)+' '+P(b[0]-2, b[1]-1)+'" '+ST+'/>'; });
  if(m.hs){ var q0 = [X(.4), Y(base(m, .4)+.045)], q1 = [X(.02), Y(base(m, .02)+.1)];
    o += '<path d="M'+P(q0[0], q0[1])+'C'+P(X(.25), Y(base(m,.25)+.06))+' '+P(X(.08), Y(base(m,.08)+.115))+' '+P(q1[0], q1[1])+'C'+P(X(-.01), Y(base(m,0)+.085))+' '+P(X(0), Y(base(m,0)+.05))+' '+P(X(.04), Y(base(m,.04)+.02))+'" fill="none" stroke="'+m.up+'" stroke-width="5" stroke-linecap="round"/>';
    o += '<rect x="'+(q0[0]-4).toFixed(1)+'" y="'+(q0[1]-3).toFixed(1)+'" width="7" height="6" rx="1.5" fill="none" stroke="url(#'+p+'gm)" stroke-width="1.3"/>'; }
  return o; }

function svg(id, cls){ var m = M[id] || M.walk, p = "sa" + (n++) + "_", o = defs(p, m);
  o += '<ellipse cx="'+X(.5).toFixed(1)+'" cy="'+G+'" rx="'+(SX*.54).toFixed(1)+'" ry="4.2" fill="rgba(0,0,0,.42)" filter="url(#'+p+'b)"/>';
  if(m.sandal) o += sandal(m, p);
  else {
    var up = upperPath(m), tx = m.tx;
    o += sole(m, p);
    o += '<path d="'+up+'" fill="'+m.up+'"'+(tx === "nub" ? ' filter="url(#'+p+'nub)"' : '')+'/>';
    if(tx === "mesh" || tx === "knit" || tx === "canvas") o += '<path d="'+up+'" fill="url(#'+p+tx+')"/>';
    (m.pn || []).forEach(function(q){ var d = poly(m, q[1], 1); o += '<path d="'+d+'" fill="'+q[0]+'"/>' + (q[2] ? '<path d="'+d+'" '+ST+'/>' : '<path d="'+d+'" '+ED+'/>'); });
    if(m.lc) o += '<path d="'+poly(m, [[m.op[1]-.012,.9],[m.op[1]+.01,1.12],[m.op[1]+.06,1.05]], 1)+'" fill="'+(m.tg || m.up)+'"/>';
    if(m.lc) o += laces(m, p);
    o += extras(m, p);
    o += '<path d="'+up+'" fill="url(#'+p+'gu)"/>';
    o += '<path d="'+poly(m, [[.8,.05],[.86,.6],[1.01,.9],[1.01,.05]], 1)+'" fill="url(#'+p+'gt)"/>';
    if(m.gl) o += '<path d="'+poly(m, [[.55,.72],[.85,.62]], 0)+'" stroke="rgba(255,255,255,'+(.2+.2*m.gl)+')" stroke-width="1.4" stroke-linecap="round" fill="none"/>';
  }
  return '<svg viewBox="0 0 '+Math.round(X0*2+SX)+' '+VH+'" preserveAspectRatio="xMidYMax meet" class="sa '+(cls||"")+'" aria-hidden="true">'+o+'</svg>'; }

window.ShoeArt = {svg: svg, ids: Object.keys(M), M: M, fn: {sm: sm, key: key, ends: ends, W: W, base: base, bot: bot, top: top, hy: hy}};
})();
