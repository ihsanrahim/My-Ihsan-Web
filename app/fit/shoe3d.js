/* My Ihsan 0.8.52 (owner): Footwear › 🔍 Inside the shoe. An exploded axonometric 3D model (three.js r159, hajj/three.min.js) built from
   the footprint: outsole, midsole, plate, insole, lining, upper, heel counter, toe cap, tongue, laces, plus what each kind of shoe adds
   (lugs, studs, steel toe, puncture plate, cleat, dial, straps, heel, welt, rand…). Drag to turn, slide to explode, tap a part or its number
   for what it is, why it is there and what to look for. ShoeInside.open(H, catId). Text is [Malay, English]. */
(function(){
"use strict";
var P = {   // id: [colour, name, what, why, look]
  outsole: ["#3a3f46", ["Tapak luar", "Outsole"], ["Lapisan getah yang menyentuh tanah.", "The rubber layer that touches the ground."], ["Cengkaman dan ketahanan: getah karbon lebih tahan, getah lembut lebih mencengkam.", "Grip and wear: carbon rubber lasts longer, softer rubber grips better."], ["Corak yang sesuai dengan permukaan, dan getah di bahagian yang cepat haus.", "A pattern for your surface, and rubber where you wear it down."]],
  midsole: ["#e8e4da", ["Midsole", "Midsole"], ["Busa di antara tapak luar dan kaki (EVA, PU atau busa super).", "The foam between the outsole and your foot (EVA, PU or super foams)."], ["Menyerap hentakan dan memberi rasa lembut atau pantas. 'Drop' ialah beza tinggi tumit dan depan.", "Absorbs impact and sets the soft or fast feel. 'Drop' is the height difference from heel to toe."], ["Tekan dengan ibu jari: lembut untuk jarak jauh, lebih keras untuk kestabilan.", "Press it with a thumb: softer for distance, firmer for stability."]],
  plate: ["#1d1f24", ["Plat", "Plate"], ["Kepingan keras (karbon atau nilon) dalam midsole.", "A stiff sheet (carbon or nylon) inside the midsole."], ["Menjadikan tapak kaku supaya langkah bergolek ke depan dengan cekap.", "Stiffens the sole so each step rolls forward efficiently."], ["Untuk lumba atau tempo; terlalu kaku untuk berjalan harian.", "For racing or tempo runs; too stiff for daily walking."]],
  rock: ["#55606b", ["Plat batu", "Rock plate"], ["Lapisan nipis yang keras di bawah tapak dalam.", "A thin, firm layer under the insole."], ["Melindungi tapak kaki daripada batu dan akar yang tajam.", "Protects the sole of your foot from sharp rocks and roots."], ["Penting untuk denai berbatu; boleh dilangkau untuk taman.", "Worth it on rocky trails; skip it for park paths."]],
  punct: ["#8a9099", ["Plat anti-tusuk", "Puncture plate"], ["Lapisan keluli atau tekstil kalis tusuk di dalam tapak.", "A steel or puncture-resistant textile layer in the sole."], ["Menghalang paku dan serpihan menembusi tapak (S1P / S3).", "Stops nails and debris going through the sole (S1P / S3)."], ["Tekstil lebih ringan dan lentur; keluli lebih murah.", "Textile is lighter and flexes better; steel costs less."]],
  insole: ["#c9a646", ["Tapak dalam", "Insole"], ["Lapisan yang anda pijak, selalunya boleh ditanggal.", "The layer you stand on, often removable."], ["Keselesaan, bentuk lengkung dan menyerap peluh. Boleh ditukar dengan orthotik.", "Comfort, arch shape and sweat. Swap in an orthotic if you use one."], ["Tanggalkan dan berdiri di atasnya: jari tidak patut terkeluar.", "Take it out and stand on it: your toes shouldn't hang over."]],
  lining: ["#9fb7a8", ["Lapik", "Lining"], ["Kain di bahagian dalam kasut.", "The fabric inside the shoe."], ["Mengurangkan geseran dan menyerap lembapan.", "Reduces rubbing and wicks moisture."], ["Jahitan licin, tiada tepi kasar di tumit atau jari.", "Smooth seams, no rough edges at the heel or toes."]],
  upper: ["#4a9be8", ["Atas", "Upper"], ["Semua yang membalut kaki di atas tapak.", "Everything that wraps the foot above the sole."], ["Memegang kaki di tempatnya dan menentukan pengudaraan, kalis air dan gaya.", "Holds the foot in place and sets breathability, water resistance and look."], ["Tiada tekanan di jari kelingking atau ibu jari semasa berjalan.", "No pressure at the little toe or big toe when you walk."]],
  heelc: ["#e0605a", ["Kaunter tumit", "Heel counter"], ["Cawan keras di belakang tumit.", "A stiff cup around the back of the heel."], ["Mengunci tumit supaya tidak tergelincir dan menstabilkan pendaratan.", "Locks the heel so it doesn't slip and steadies each landing."], ["Picit bahagian belakang: patut kukuh, kecuali kasut minimal.", "Squeeze the back: it should be firm, except in minimal shoes."]],
  toecap: ["#f2c94c", ["Pelindung jari", "Toe cap"], ["Lapisan tambahan di hujung depan.", "An extra layer over the front."], ["Melindungi jari dan menahan haus seretan.", "Protects the toes and resists scuffs."], ["Ruang jari yang cukup tinggi supaya kuku tidak tertekan.", "A toe box tall enough that nails aren't pressed."]],
  steel: ["#b8c0c8", ["Pelindung jari keluli", "Steel toe cap"], ["Kubah keluli atau komposit di atas jari.", "A steel or composite dome over the toes."], ["Melindungi daripada benda jatuh dan himpitan (200 J dalam EN ISO 20345).", "Protects against falling and crushing loads (200 J in EN ISO 20345)."], ["Komposit lebih ringan dan tidak mengesan logam; semak tanda piawai.", "Composite is lighter and metal-detector friendly; check the standard marking."]],
  tongue: ["#7bc8a4", ["Lidah", "Tongue"], ["Panel di bawah tali.", "The panel under the laces."], ["Melindungi kekura kaki daripada tekanan tali.", "Shields the top of the foot from lace pressure."], ["Lidah bergusset (bersambung) menghalang pasir dan air masuk.", "A gusseted tongue keeps sand and water out."]],
  laces: ["#ffffff", ["Tali", "Laces"], ["Tali yang mengetatkan atas kasut.", "Cords that tighten the upper."], ["Melaraskan muat di sepanjang kaki.", "Adjusts the fit along the whole foot."], ["Lubang terakhir 'heel lock' membantu jika tumit tergelincir.", "The last eyelet's 'heel lock' helps if your heel slips."]],
  lugs: ["#2b2f35", ["Bunga tapak (lug)", "Lugs"], ["Gerigi dalam di tapak luar.", "Deep teeth on the outsole."], ["Mencengkam lumpur, tanah dan akar.", "Bite into mud, soil and roots."], ["4–6 mm untuk denai; jarak lebar supaya lumpur terlepas.", "4–6 mm for trails; wide spacing so mud sheds."]],
  studs: ["#d9d9d9", ["Stud", "Studs"], ["Paku pendek di bawah kasut bola.", "Short cleats under football boots."], ["Cengkaman di rumput; bentuk ikut jenis padang (FG, AG, TF).", "Grip on grass; the shape matches the pitch (FG, AG, TF)."], ["Gunakan jenis yang dibenarkan padang anda.", "Use the type your pitch allows."]],
  cleat: ["#ff8a00", ["Klit", "Cleat"], ["Plat logam atau plastik yang dikunci ke pedal.", "A metal or plastic plate that clips into the pedal."], ["Memindahkan kuasa terus ke pedal.", "Transfers power straight into the pedal."], ["2 bolt (SPD) boleh berjalan; 3 bolt untuk jalan raya.", "2-bolt (SPD) you can walk in; 3-bolt for road."]],
  dial: ["#ff8a00", ["Dail", "Dial"], ["Roda pengetat kabel.", "A wheel that tightens a cable."], ["Ketatkan atau longgarkan sedikit semasa berkayuh.", "Fine adjustments while riding."], ["Mudah dicapai dengan satu tangan.", "Easy to reach with one hand."]],
  strap: ["#7bc8a4", ["Tali velkro", "Strap"], ["Tali cangkuk-dan-gelung.", "A hook-and-loop strap."], ["Mudah dipakai sendiri, sesuai untuk kanak-kanak dan satu tangan.", "Easy to fasten alone: children and one-handed use."], ["Pastikan tali cukup panjang untuk kaki yang tinggi.", "Make sure it's long enough for a high instep."]],
  zip: ["#e8e4da", ["Zip sisi", "Side zip"], ["Zip di sisi dalam.", "A zip on the inner side."], ["Bukaan lebar untuk pendakap atau kaki yang bengkak.", "A wide opening for braces or swollen feet."], ["Zip berlapik supaya tidak menekan.", "A padded zip so it doesn't press."]],
  heel: ["#3a3f46", ["Tumit", "Heel"], ["Blok di bawah tumit.", "The block under the heel."], ["Menaikkan tumit; blok lebar lebih stabil daripada stiletto.", "Raises the heel; a wider block is steadier than a stiletto."], ["Tinggi 2–5 cm untuk dipakai lama.", "2–5 cm for long wear."]],
  welt: ["#8b5a2b", ["Welt", "Welt"], ["Jalur kulit yang menjahit atas ke tapak.", "A leather strip stitching the upper to the sole."], ["Membolehkan tapak ditukar berkali-kali (Goodyear welt).", "Lets the sole be replaced many times (Goodyear welt)."], ["Jahitan kelihatan di sekeliling tapak.", "Visible stitching around the sole."]],
  rand: ["#2b2f35", ["Rand getah", "Rubber rand"], ["Getah yang membalut hujung dan sisi.", "Rubber wrapping the toe and sides."], ["Cengkaman untuk 'toe hook' dan perlindungan.", "Grip for toe hooks and protection."], ["Tebal di hujung untuk pemula.", "Thicker at the toe for beginners."]],
  footbed: ["#c9a646", ["Tapak berkontur", "Contoured footbed"], ["Tapak sandal yang berbentuk.", "The shaped sandal bed."], ["Menyokong lengkung dan tumit tanpa kasut tertutup.", "Supports the arch and heel without a closed shoe."], ["Cawan tumit yang dalam dan lengkung yang terasa.", "A deep heel cup and an arch you can feel."]],
  bands: ["#4a9be8", ["Tali sandal", "Straps"], ["Tali yang memegang kaki.", "The straps that hold the foot."], ["Menahan kaki tanpa menggenggam jari.", "Hold the foot without toe-gripping."], ["Tali belakang supaya kekal di kaki untuk berjalan jauh.", "A back strap so it stays on for longer walks."]],
  mesh: ["#4a9be8", ["Jaring cepat kering", "Quick-dry mesh"], ["Atas berjaring terbuka.", "An open mesh upper."], ["Air keluar dan cepat kering.", "Water drains out and dries fast."], ["Lubang saliran di tapak juga membantu.", "Drain holes in the sole help too."]]
};
// per use: parts, upper height (heel / instep / toe), midsole thickness and heel drop, notes
var K = {walk: {p: ["outsole", "midsole", "insole", "lining", "upper", "heelc", "toecap", "tongue", "laces"]},
  office: {p: ["outsole", "welt", "heel", "insole", "lining", "upper", "heelc", "toecap", "tongue", "laces"], mid: 0, low: 1},
  run: {p: ["outsole", "midsole", "plate", "insole", "lining", "upper", "heelc", "tongue", "laces"], mid: 3.6, drop: 1.4},
  school: {p: ["outsole", "midsole", "insole", "lining", "upper", "heelc", "toecap", "strap"], mid: 1.2},
  court: {p: ["outsole", "midsole", "insole", "lining", "upper", "heelc", "toecap", "tongue", "laces"], mid: 1.6},
  hike: {p: ["outsole", "lugs", "midsole", "rock", "insole", "lining", "upper", "heelc", "toecap", "tongue", "laces"], boot: 1, mid: 2.6},
  travel: {p: ["outsole", "midsole", "insole", "lining", "upper", "heelc"], mid: 1.6},
  home: {p: ["outsole", "footbed", "bands"], mid: 0},
  gym: {p: ["outsole", "midsole", "insole", "lining", "upper", "heelc", "strap", "tongue", "laces"], mid: 1.2, drop: 0},
  ball: {p: ["outsole", "studs", "insole", "lining", "upper", "heelc", "tongue", "laces"], mid: 0},
  work: {p: ["outsole", "lugs", "midsole", "punct", "insole", "lining", "upper", "heelc", "steel", "tongue", "laces"], boot: 1, mid: 2.6},
  care: {p: ["outsole", "midsole", "insole", "upper", "heelc"], mid: 3},
  formal: {p: ["outsole", "heel", "insole", "lining", "upper", "heelc", "toecap"], mid: 0, low: 1, heel: 1},
  street: {p: ["outsole", "midsole", "insole", "lining", "upper", "heelc", "toecap", "tongue", "laces"], boot: 1, mid: 3},
  access: {p: ["outsole", "midsole", "insole", "lining", "upper", "heelc", "zip", "strap"], mid: 1.6},
  water: {p: ["outsole", "midsole", "insole", "mesh", "heelc", "toecap", "laces"], mid: 1.4},
  cycle: {p: ["outsole", "cleat", "plate", "insole", "lining", "upper", "heelc", "dial", "strap"], mid: 0},
  special: {p: ["outsole", "rand", "insole", "upper", "heelc", "laces"], mid: 0},
  fitter: {p: ["outsole", "midsole", "insole", "lining", "upper", "heelc", "toecap", "tongue", "laces"], mid: 2}};
var NOTE = {run: ["Plat ditunjukkan untuk kasut lumba; kasut harian biasanya tanpa plat.", "The plate is shown for race shoes; daily trainers usually have none."], fitter: ["Tapak dalam boleh ditanggal dan kedalaman lebih memberi ruang untuk orthotik.", "A removable insole and extra depth make room for an orthotic."],
  work: ["Hanya kasut bertanda piawai yang dinyatakan majikan anda yang sah.", "Only shoes marked with the standard your employer names count."]};

var LEN = 26;
function outline(s){ var V = THREE.Vector2, pts = [[0, 0], [0.6, -2.8], [3, -3.9], [9, -4.1], [15, -4.9], [19, -5.2], [23, -4.4], [25.6, -2.2], [26, 0.2], [25.2, 2.4], [22.5, 3.9], [18, 4.6], [12, 3.0], [6.5, 3.5], [2.5, 3.3], [0.4, 2.2]];
  return pts.map(function(p){ return new V((p[0]-13)*s, p[1]*s); }); }
function footGeo(s, depth, drop){ var sh = new THREE.Shape(); var o = outline(s); sh.moveTo(o[0].x, o[0].y); sh.splineThru(o.slice(1).concat([o[0]]));
  var g = new THREE.ExtrudeGeometry(sh, {depth: depth, bevelEnabled: true, bevelThickness: Math.min(0.25, depth/3), bevelSize: 0.25, bevelSegments: 2, curveSegments: 24}); g.rotateX(-Math.PI/2);
  if(drop){ var a = g.attributes.position; for(var i = 0; i < a.count; i++){ if(a.getY(i) > depth*0.5) a.setY(i, a.getY(i)+drop*(1-(a.getX(i)+13*s)/(26*s))); } a.needsUpdate = true; g.computeVertexNormals(); }
  return g; }
// a shell over the footprint: rows from the edge (v=0) to the ridge (v=1); x0..x1 limit it along the foot, v0..v1 up the side
function hgt(xf, k){ var heel = k.boot ? 13 : k.low ? 5 : 7, inst = k.boot ? 8.5 : k.low ? 6 : 7.4, toe = k.low ? 3 : 3.8;
  return xf < 0.45 ? heel+(inst-heel)*(xf/0.45) : xf < 0.72 ? inst+(inst*0.9-inst)*((xf-0.45)/0.27) : inst*0.9+(toe-inst*0.9)*((xf-0.72)/0.28); }
function shell(k, o){ o = o || {}; var s = o.s || 1, x0 = o.x0 || 0, x1 = o.x1 == null ? 1 : o.x1, v0 = o.v0 || 0, v1 = o.v1 == null ? 1 : o.v1, N = 48, M = 10, ring = outline(s), pts = [], tmp = new THREE.Shape();
  tmp.moveTo(ring[0].x, ring[0].y); tmp.splineThru(ring.slice(1).concat([ring[0]])); pts = tmp.getSpacedPoints(N);
  var pos = [], idx = [], i, j;
  for(j = 0; j <= M; j++){ var v = v0+(v1-v0)*j/M; for(i = 0; i <= N; i++){ var p = pts[i%N], xf = (p.x/s+13)/26, h = hgt(xf, k)*(o.hs || 1);
    pos.push(p.x*(1-0.04*v), (o.lift || 0)+h*Math.sin(v*Math.PI/2), -p.y*Math.cos(v*Math.PI/2)); } }
  for(j = 0; j < M; j++) for(i = 0; i < N; i++){ var p0 = pts[i%N], xf2 = (p0.x/s+13)/26, vm = v0+(v1-v0)*(j+0.5)/M;
    if(xf2 < x0 || xf2 > x1) continue; if(o.collar && xf2 < 0.4 && vm > 0.72) continue;
    var a = j*(N+1)+i, b = a+1, c = a+N+1, d = c+1; idx.push(a, c, b, b, c, d); }
  var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function mat(c, o){ o = o || {}; return new THREE.MeshStandardMaterial({color: c, roughness: o.r == null ? 0.65 : o.r, metalness: o.m || 0, transparent: o.t != null, opacity: o.t == null ? 1 : o.t, side: THREE.DoubleSide, wireframe: !!o.w}); }
// builds the parts: [{id, mesh, y (stack level), dx (sideways explode)}]
function build(cat){ var k = K[cat] || K.walk, list = [], mid = k.mid == null ? 2.2 : k.mid, drop = k.drop == null ? 0.9 : k.drop, rl = real(cat, k), done = {}, add = function(id, mesh, lvl, dx){ mesh.userData.part = id; list.push({id: id, m: mesh, lvl: lvl, dx: dx || 0}); };
  if(rl) rl.list.forEach(function(x){ done[x.id] = 1; });
  var C = function(id){ return P[id][0]; };
  k.p.forEach(function(id){ var m; if(done[id]){ list.push(rl.list.filter(function(x){ return x.id === id; })[0]); return; }
    if(id === "outsole") add(id, new THREE.Mesh(footGeo(1, 0.8, 0), mat(C(id))), 0);
    else if(id === "midsole") add(id, new THREE.Mesh(footGeo(0.99, mid, drop), mat(C(id))), 1);
    else if(id === "plate" || id === "rock" || id === "punct") add(id, new THREE.Mesh(footGeo(0.9, 0.22, 0), mat(C(id), id === "punct" ? {m: 0.6, r: 0.4} : {r: 0.3})), 1.5);
    else if(id === "insole" || id === "footbed") add(id, new THREE.Mesh(footGeo(id === "footbed" ? 1 : 0.94, 0.45, 0.3), mat(C(id))), 2);
    else if(id === "lining") add(id, new THREE.Mesh(shell(k, {s: 0.93, collar: true, hs: 0.95}), mat(C(id), {t: 0.55})), 3);
    else if(id === "upper" || id === "mesh") add(id, new THREE.Mesh(shell(k, {collar: true}), mat(C(id), {t: id === "mesh" ? 1 : 0.88, w: id === "mesh"})), 4);
    else if(id === "heelc") add(id, new THREE.Mesh(shell(k, {s: 1.04, x1: 0.24, v1: 0.78}), mat(C(id))), 4, -1);
    else if(id === "toecap") add(id, new THREE.Mesh(shell(k, {s: 1.04, x0: 0.78, v1: 0.85}), mat(C(id))), 4, 1);
    else if(id === "steel") add(id, new THREE.Mesh(shell(k, {s: 1.05, x0: 0.74, v1: 0.95}), mat(C(id), {m: 0.9, r: 0.25})), 4, 1);
    else if(id === "rand") add(id, new THREE.Mesh(shell(k, {s: 1.04, x0: 0.62, v1: 0.4}), mat(C(id))), 4, 1);
    else if(id === "tongue") add(id, new THREE.Mesh(shell(k, {x0: 0.36, x1: 0.74, v0: 0.82, v1: 1, lift: 0.35}), mat(C(id))), 5);
    else if(id === "laces" || id === "strap" || id === "bands"){ var g = new THREE.Group(), n = id === "laces" ? 6 : 2;
      for(var i = 0; i < n; i++){ var xf = id === "bands" ? (i ? 0.6 : 0.3) : 0.42+i*(id === "laces" ? 0.055 : 0.14), x = xf*26-13, h = hgt(xf, k)+0.5, w = id === "bands" ? 8 : id === "laces" ? 4.2 : 5.5;
        var mm = id === "laces" ? new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, w, 8), mat(C(id))) : new THREE.Mesh(new THREE.TorusGeometry(id === "bands" ? 4 : 4.4, id === "bands" ? 0.45 : 0.5, 8, 24, Math.PI), mat(C(id)));
        if(id === "laces"){ mm.rotation.x = Math.PI/2; mm.position.set(x, h, 0); } else { mm.rotation.y = Math.PI/2; mm.position.set(x, id === "bands" ? 0.8 : h-4.4, 0); mm.scale.set(1, id === "bands" ? 1.1 : 1, 1); }
        mm.userData.part = id; g.add(mm); }
      add(id, g, id === "bands" ? 3 : 6); }
    else if(id === "lugs" || id === "studs"){ var g2 = new THREE.Group(), pts = id === "lugs" ? [[-10, -2], [-10, 2], [-6, -2.6], [-6, 2.4], [0, -3], [0, 2.4], [5, -3.6], [5, 3], [9, -3.8], [9, 3.2], [11.5, 0]] : [[-10, -2], [-10, 2], [3, -3.4], [3, 2.6], [8, -3.6], [8, 3], [11, 0]];
      pts.forEach(function(q){ var mm = id === "lugs" ? new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 1.6), mat(C(id))) : new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 1.4, 12), mat(C(id), {m: 0.4}));
        mm.position.set(q[0], -0.6, q[1]); mm.userData.part = id; g2.add(mm); }); add(id, g2, -1); }
    else if(id === "cleat"){ m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 2.8), mat(C(id))); m.position.set(4, -0.4, 0); add(id, m, -1); }
    else if(id === "heel"){ m = new THREE.Mesh(new THREE.BoxGeometry(4.5, k.heel ? 5 : 1.8, 4.2), mat(C(id))); m.position.set(-10, k.heel ? -2.5 : -0.9, 0); add(id, m, -1); }
    else if(id === "welt"){ m = new THREE.Mesh(footGeo(1.04, 0.3, 0), mat(C(id))); add(id, m, 0.5); }
    else if(id === "dial"){ m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.8, 20), mat(C(id))); m.rotation.x = Math.PI/2; m.position.set(-1, 5.6, -3.8); add(id, m, 6, 0); }
    else if(id === "zip"){ m = new THREE.Mesh(new THREE.BoxGeometry(9, 0.6, 0.3), mat(C(id))); m.position.set(-4, 4, 4.3); m.rotation.z = -0.25; add(id, m, 4, -0.5); }
  });
  if(rl){ // the inner parts sit on the realistic sole, just inside its upper
    list.forEach(function(x){ if(done[x.id]) return; var inner = {lining: .95, heelc: .97, toecap: .97, steel: .97, tongue: .97}[x.id];
      if(x.id === "insole") x.m.position.y = rl.top-0.5; else if(x.id === "plate" || x.id === "rock" || x.id === "punct") x.m.position.y = rl.top*0.55;
      else if(inner){ x.m.scale.set(inner, 1, 0.88*inner); x.m.position.y = rl.top-0.3; } });
    // extra parts the realistic model has but this kind's list doesn't name are kept under their own id
    rl.list.forEach(function(x){ if(list.indexOf(x) < 0) list.push(x); });
    return list; }
  if(k.heel) list.forEach(function(x){ if(x.id !== "heel") x.m.rotation.z = 0.16; });
  return list; }

// 0.8.60 (owner: "can the see inside 3d footwear actually use the update 3d?"): the outer parts (upper, sole, laces, lugs, straps) come from the
// realistic model (fit/shoe_model3d.js, 1 unit = shoe length, heel at 0) scaled to this view's 26 units; the hidden inner parts keep this builder
function real(cat, k){ if(!window.ShoeModel3D || !window.ShoeArt) return null; var g; try{ g = window.ShoeModel3D.build(cat); }catch(e){ return null; }
  var has = function(id){ return k.p.indexOf(id) >= 0; }, kids = g.children.slice(), by = {}, slabs = [], put = function(id, o){ (by[id] = by[id] || []).push(o); };
  kids.forEach(function(o, i){ var t = o.geometry ? o.geometry.type : "Group";
    if(t === "TubeGeometry" || t === "TorusGeometry") put(has("laces") ? "laces" : has("bands") ? "bands" : has("strap") ? "strap" : "upper", o);
    else if(t === "BoxGeometry") put(has("lugs") ? "lugs" : has("cleat") ? "cleat" : "outsole", o);
    else if(t === "CylinderGeometry") put(has("studs") ? "studs" : "outsole", o);
    else if(t === "Group") put(has("dial") ? "dial" : "upper", o);
    else if(i === 0 && !has("bands")) put(has("mesh") ? "mesh" : "upper", o);
    else if(has("bands") && slabs.length >= 1) put("bands", o);
    else slabs.push(o); });
  // sole slabs: foam/lug = midsole then outsole; one slab = outsole; a third = the heel block
  if(slabs.length === 1) put(has("footbed") ? "footbed" : "outsole", slabs[0]);
  else slabs.forEach(function(o, i){ put(i === 0 ? (has("midsole") ? "midsole" : has("welt") ? "welt" : "outsole") : i === 1 ? "outsole" : has("heel") ? "heel" : "outsole", o); });
  var lvl = {outsole: 0, midsole: 1, welt: 0.5, heel: -1, lugs: -1, studs: -1, cleat: -1, footbed: 2, upper: 4, mesh: 4, laces: 6, strap: 6, bands: 3, dial: 6}, out = [], top = 0;
  Object.keys(by).forEach(function(id){ var w = new THREE.Group(); w.scale.setScalar(26); w.position.x = -13; by[id].forEach(function(o){ w.add(o); });
    w.traverse(function(o){ if(o.isMesh){ o.userData.part = id; if(o.material && !o.material.userData.own){ o.material = o.material.clone(); o.material.userData.own = 1; } } }); w.userData.part = id;
    if(id === "midsole" || id === "outsole" || id === "footbed"){ w.updateMatrixWorld(true); top = Math.max(top, new THREE.Box3().setFromObject(w).max.y); }
    out.push({id: id, m: w, lvl: lvl[id] == null ? 4 : lvl[id], dx: 0}); });
  return {list: out, top: top}; }
function open(H, cat){ var L2 = H.L2x, E = H.esc, k = K[cat] || K.walk;
  var ov = H.showSheet("🔍 "+L2("Di dalam kasut", "Inside the shoe"), '<div class="shz s3"><div class="s3W" id="s3W"><canvas id="s3C"></canvas><div id="s3N"></div><div class="s3Hint mut tiny">'+L2("Seret untuk pusing · ketik bahagian", "Drag to turn · tap a part")+'</div></div>'+
    '<div class="shzRow s3Ctl"><span class="mut small">'+L2("Pasang", "Built")+'</span><input type="range" id="s3E" min="0" max="100" value="0"><span class="mut small">'+L2("Pecah", "Exploded")+'</span></div>'+
    '<div class="shzOpts" id="s3P"></div><div class="shzG" id="s3I"></div>'+(NOTE[cat] ? '<div class="shzHint">'+E(L2(NOTE[cat][0], NOTE[cat][1]))+'</div>' : '')+'</div>');
  var wrap = ov.querySelector("#s3W"), cv = ov.querySelector("#s3C"), W0 = wrap.clientWidth || 340, H0 = Math.round(Math.min(W0*0.78, 360));
  var R = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true}); R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.setSize(W0, H0);
  var S = new THREE.Scene(), z = 0.06, cam = new THREE.OrthographicCamera(-W0*z, W0*z, H0*z, -H0*z, -300, 300);
  // axonometric: 45° around, 30° down
  // the camera keeps the whole model (built or exploded) in frame
  var yaw = -Math.PI/4, pitch = 0.52, sph = new THREE.Sphere(), fitR = 0, fitC = new THREE.Vector3(0, 4, 0), place = function(){ new THREE.Box3().setFromObject(root).getBoundingSphere(sph);
    fitR += ((sph.radius*0.92)-fitR)*(fitR ? 0.15 : 1); fitC.lerp(sph.center, 0.15); var asp = W0/H0;
    cam.left = -fitR*asp; cam.right = fitR*asp; cam.top = fitR; cam.bottom = -fitR; cam.updateProjectionMatrix();
    cam.position.set(fitC.x+Math.cos(pitch)*Math.sin(yaw)*80, fitC.y+Math.sin(pitch)*80, fitC.z+Math.cos(pitch)*Math.cos(yaw)*80); cam.lookAt(fitC); };
  S.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6)); var dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(20, 40, 25); S.add(dl);
  var parts = build(cat), root = new THREE.Group(); parts.forEach(function(p){ root.add(p.m); p.base = {x: p.m.position.x, y: p.m.position.y}; }); S.add(root);
  var ids = []; parts.forEach(function(p){ if(ids.indexOf(p.id) < 0) ids.push(p.id); });
  var ex = 0, exT = 0.85, sel = null, nums = ov.querySelector("#s3N");
  nums.innerHTML = ids.map(function(id, i){ return '<button class="s3Num" data-s3="'+id+'">'+(i+1)+'</button>'; }).join("");
  ov.querySelector("#s3P").innerHTML = ids.map(function(id, i){ return '<button class="shzPill sm" data-s3="'+id+'">'+(i+1)+' '+E(L2(P[id][1][0], P[id][1][1]))+'</button>'; }).join("");
  var info = function(){ var b = ov.querySelector("#s3I"); if(!sel){ b.innerHTML = '<div class="shzK">'+ids.length+' '+L2("bahagian", "parts")+'</div><div class="small">'+L2("Ketik nombor atau bahagian untuk penerangan.", "Tap a number or a part for its explanation.")+'</div>'; return; }
    var q = P[sel]; b.innerHTML = '<div class="shzQ"><i class="s3Sw" style="background:'+q[0]+'"></i>'+E(L2(q[1][0], q[1][1]))+'</div><div class="shzK">'+L2("Apa", "What")+'</div><div class="small">'+E(L2(q[2][0], q[2][1]))+'</div><div class="shzK" style="margin-top:8px">'+L2("Kenapa", "Why")+'</div><div class="small">'+E(L2(q[3][0], q[3][1]))+'</div><div class="shzK" style="margin-top:8px">'+L2("Semak", "Check")+'</div><div class="small">'+E(L2(q[4][0], q[4][1]))+'</div>'; };
  var pick = function(id){ sel = sel === id ? null : id; parts.forEach(function(p){ p.m.traverse(function(o){ if(o.material){ o.material.emissive = new THREE.Color(sel && p.id === sel ? 0x553300 : 0x000000); o.material.opacity = sel && p.id !== sel ? 0.25 : (o.material.wireframe ? 1 : p.id === "lining" ? 0.55 : p.id === "upper" ? 0.88 : 1); o.material.transparent = true; } }); });
    ov.querySelectorAll("[data-s3]").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-s3") === sel); }); info(); };
  ov.querySelectorAll("[data-s3]").forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); pick(b.getAttribute("data-s3")); }; });
  var sl = ov.querySelector("#s3E"); sl.oninput = function(){ exT = sl.value/100; };
  // drag to turn, tap to pick
  var down = null, ray = new THREE.Raycaster(), moved = 0;
  cv.addEventListener("pointerdown", function(e){ down = [e.clientX, e.clientY, yaw, pitch]; moved = 0; try{ cv.setPointerCapture(e.pointerId); }catch(x){} });
  cv.addEventListener("pointermove", function(e){ if(!down) return; var dx = e.clientX-down[0], dy = e.clientY-down[1]; moved = Math.max(moved, Math.abs(dx)+Math.abs(dy)); yaw = down[2]-dx*0.01; pitch = Math.max(-0.2, Math.min(1.35, down[3]+dy*0.008)); });
  cv.addEventListener("pointerup", function(e){ var was = down; down = null; if(!was || moved > 6) return; var r = cv.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1, -(e.clientY-r.top)/r.height*2+1), cam); var hit = ray.intersectObjects(root.children, true)[0];
    var o = hit && hit.object; while(o && !o.userData.part) o = o.parent; if(o) pick(o.userData.part); });
  var v3 = new THREE.Vector3(), alive = true, t0 = performance.now();
  var frame = function(){ if(!alive) return; if(!document.body.contains(cv)){ alive = false; R.dispose(); return; }
    ex += (exT-ex)*0.12; sl.value = Math.round(exT*100);
    parts.forEach(function(p){ p.m.position.y = p.base.y+ex*p.lvl*3.4; p.m.position.x = p.base.x+ex*p.dx*5; });
    place(); R.render(S, cam);
    // numbers follow each part (first mesh of the part)
    var r = cv.getBoundingClientRect(); ids.forEach(function(id){ var p = parts.filter(function(x){ return x.id === id; })[0], b = nums.querySelector('[data-s3="'+id+'"]'); if(!p || !b) return;
      var bb = new THREE.Box3().setFromObject(p.m), k = ids.indexOf(id); bb.getCenter(v3); v3.y = (bb.max.y+bb.min.y)/2; v3.x = k%2 ? bb.min.x+1 : bb.max.x-1; v3.project(cam); b.style.left = ((v3.x+1)/2*r.width)+"px"; b.style.top = ((1-v3.y)/2*r.height)+"px"; });
    requestAnimationFrame(frame); };
  sl.value = 0; info(); frame();
  return {pick: pick, ids: ids}; }
window.ShoeInside = {open: open, parts: function(cat){ return (K[cat] || K.walk).p.slice(); }, P: P};
})();
