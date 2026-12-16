/* My Ihsan · Pasar / Bazaar data layer (0.8.73). ES5, no supabase-js: plain REST over XHR. docs/plans/bazaar-pasar.md §A6.
   Settings come from remote config (version.json → pasar:{url,key,on,photos,approve}); until a project is set there, Pasar runs in
   PREVIEW: invented sample listings, and your own posts stay on this phone only (nothing is published).
   Sign-in: a Google ID token (N.googleIdToken, event "gid": Android = the Drive account, web = Google's button, iPhone = Google's page) or,
   on iPhone, Sign in with Apple (N.appleIdToken, event "aid") → Supabase /auth/v1/token?grant_type=id_token. */
(function(){
"use strict";
var CFG_K="ihsan_pasar_cfg", SESS_K="ihsan_pasar_sess", LOC_K="ihsan_pasar_local", WEB_CID="410824624710-f13segitsaabb16q3b88m53cmr1tk5kh.apps.googleusercontent.com";
// 0.8.78: three sections, each with main categories and their subs (names live in pasar.js). Same codes as tools/pasar/schema.sql.
var TREE={
  goods:[["books",["quran","kitab","schoolbk","novel","ibadah"]],["baby",["kidwear","stroller","babyfurn","toys","feed"]],["school",["uniform","bag","textbook","hostel"]],
    ["clothing",["men","women","shoes","bags","watch"]],["home",["furniture","kitchen","decor","bedding","tools"]],["appliance",["fridge","cooling","cooker","tv","clean"]],
    ["tech",["phone","laptop","acc","camera","console"]],["food",["kuih","lauk","sambal","drink","dry"]],["sport",["bike","fitness","sports","outdoor"]],
    ["vehicle",["car","moto","helmet","tyre"]],["pet",["petfood","cage","litter","petacc"]],["others",["craft","bulk","misc"]]],
  services:[["edu",["tuition","mengaji","fardu","lang","swim","skill"]],["repair",["plumb","elec","aircond","carpentry","paint","roof","lock"]],
    ["clean",["house","sofa","laundry","tank","pest","garden"]],["event",["catering","kenduri","cake","tent","ware","marhaban","photo"]],
    ["tailor",["sew","alter","curtain","embroid","tudung"]],["care",["bekam","urut","andam","hair","pantang"]],["caring",["child","elder","patient","petcare"]],
    ["auto",["mechanic","battery","wash","motosvc"]],["digital",["fix","design","type","video","web","print"]],["othersvc",["lift","help","svcmisc"]]],
  hantar:[["cycle",[]],["bike",[]],["car",[]],["suv",[]],["van",[]],["pickup",[]],["lorry",[]],["tolong",[]]]   // 0.8.79 (owner): bicycle, motorcycle, car, SUV, van, pickup, lorry, Tolong
};
var SECS=["goods","services","hantar"], LICSUB=["elec","pest","bekam","urut","child"];
var CATS=[]; SECS.forEach(function(k){ TREE[k].forEach(function(c){ CATS.push(c[0]); }); });
function secOf(cat){ var r=null; SECS.forEach(function(k){ TREE[k].forEach(function(c){ if(c[0]===cat) r=k; }); }); return r; }
function subsOf(cat){ var r=[]; SECS.forEach(function(k){ TREE[k].forEach(function(c){ if(c[0]===cat) r=c[1]; }); }); return r; }
var MONEY=/(^|[^a-z])(rm|ringgit|bayar|bayaran|upah|harga|caj|tambang|duit|sen|fee|fees|pay|paid|price|charge|cost|fare|tip)([^a-z]|$)|\$/i;
// 0.9.23 (safe launch): goods-only Hantar, no passenger offers; prohibited items (mirrors pasar_bad_words in tools/pasar/schema.sql; the server decides)
var PASS=/(^|[^a-z])(tumpang|tumpangan|penumpang|passenger|passengers|ride|rides|e-hailing|ehailing|teksi|taxi|carpool|kongsi kereta|hantar orang|ambil orang|drop orang)([^a-z]|$)/i;
var BANW=/(^|[^a-z0-9])(arak|alkohol|alcohol|beer|bir|wine|wain|vodka|whisky|todi|tuak|samsu|babi|pork|bacon|ham|lard|judi|gamble|gambling|betting|casino|kasino|4d|toto|magnum|dadah|drug|drugs|ganja|weed|syabu|meth|heroin|ketum|pistol|senapang|peluru|bullet|replica|replika|counterfeit|tiruan|ic palsu|fake ic|lesen palsu|antibiotic|antibiotik|viagra|sialis|cialis|tramadol|steroid|trenggiling|pangolin|gading|ivory|penyu|turtle egg|telur penyu|vape|vapes|vaping|e-cig|ecig|rokok elektronik|rokok|cigarette|cigarettes|tembakau|tobacco|shisha|preskripsi|prescription|ubat kuat|insulin|senjata|weapon|weapons|airsoft|airgun|air gun|crossbow|taser|stun gun|pepper spray|semburan lada|hidupan liar|wildlife|monyet|kongkang|slow loris|sugar glider|burung hantu|helang|kakak tua|parrot|kura-kura|tortoise|ular sawa|permit cites)([^a-z0-9]|$)/i;
var HALW=/(^|[^a-z])halal([^a-z]|$)/i, DECL=["reg","apad","ins","goods"], DECLV=["car","suv"];
var LIM={title:60, body:200, full:80*1024, thumb:20*1024, fullPx:800, thumbPx:320, perDay:5, live:30, reveal:30, photos:3};

function ld(k, d){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } }
function sv(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
// 0.8.79 (owner's project): built-in until version.json carries pasar:{url,key}. The publishable key is public by design;
// the secret/service key is never in the app. The 🏪 button still only shows in the dev APK or when version.json says show:true.
var DEF={url:"https://urfmogfdelggxeuvdors.supabase.co", key:"sb_publishable_sTqp_u9xmuRXwjGr2xbglQ_1TKjXHMX"};
function cfg(){ var c=ld(CFG_K, {}) || {}; if(!(c.url && c.key)){ c.url=DEF.url; c.key=DEF.key; } return c; }
function live(){ var c=cfg(); return !!(c.url && c.key && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c.url)); }
function isOn(){ var c=cfg(); return c.on!==false; }   // remote kill switch: pasar.on=false shows "Pasar is resting"
// code points, so an emoji counts as one character (the database counts the same way)
function clen(s){ return Array.from ? Array.from(String(s||"")).length : String(s||"").replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g,"_").length; }

// ---------- remote config ----------
function refreshCfg(cb){
  var got=function(st, body){ try{ if(st===200){ var j=JSON.parse(body), p=j && j.pasar; if(p && typeof p==="object"){ sv(CFG_K, {url:String(p.url||""), key:String(p.key||""), on:p.on!==false, show:p.show===true, photos:p.photos!==false, approve:!!p.approve, at:Date.now()}); } } }catch(e){} if(cb) cb(); };
  var u="https://myihsan.app/version.json?t="+Date.now();
  var H=window.PSH; if(H && H.native()) H.nFetch(u, got); else xget(u, got);
}
function xget(u, cb){ try{ var x=new XMLHttpRequest(); x.open("GET", u, true); x.onload=function(){ cb(x.status, x.responseText); }; x.onerror=function(){ cb(0, ""); }; x.send(); }catch(e){ cb(0, ""); } }

// ---------- REST ----------
function req(method, path, body, opt, cb){ opt=opt||{}; var c=cfg(), x=new XMLHttpRequest();
  var go=function(tok){
    x=new XMLHttpRequest(); x.open(method, c.url+path, true); x.timeout=20000;
    x.setRequestHeader("apikey", c.key); if(tok || /^eyJ/.test(c.key)) x.setRequestHeader("Authorization", "Bearer "+(tok||c.key));   // 0.8.79: new sb_publishable_ keys are not JWTs: never as Bearer, only the user's session token is
    if(opt.ctype!==null) x.setRequestHeader("Content-Type", opt.ctype||"application/json");
    if(opt.prefer) x.setRequestHeader("Prefer", opt.prefer);
    if(opt.cache) x.setRequestHeader("Cache-Control", opt.cache);
    x.onload=function(){ var j=null; try{ j=x.responseText?JSON.parse(x.responseText):null; }catch(e){}
      if(x.status===401 && tok && !opt._re){ opt._re=1; refresh(function(ok){ if(ok) req(method, path, body, opt, cb); else cb({err:"signin"}); }); return; }
      if(x.status>=200 && x.status<300) cb(null, j); else cb({err:errName(j, x.status), status:x.status, body:j, msg:String(j && (j.message||j.msg||j.error_description||j.error)||"").slice(0,80), where:path.split("?")[0].split("/").slice(1,4).join("/")}); };
    x.onerror=x.ontimeout=function(){ cb({err:"offline"}); };
    x.send(body==null?null:(typeof body==="string"||body instanceof Blob)?body:JSON.stringify(body)); };
  if(opt.auth){ token(function(t){ if(!t) cb({err:"signin"}); else go(t); }); } else go(null);
}
function errName(j, st){ var m=j && (j.message||j.msg||j.error_description||j.error)||""; m=String(m);
  var k=["tolong_money","passenger","decl","halal","seller","rate","photos","price","limit_day","limit_live","duplicate","banned_words","renew_limit","limit_reveal","not_admin","signin"].filter(function(n){ return m.indexOf(n)>=0; })[0];
  return k || (st===413?"too_big":st===409?"duplicate":"server"); }

// ---------- session ----------
// 0.8.79: a sign-in kept from PREVIEW (no project then) is not a real session: once live it is dropped, so the app asks for Google sign-in
// (it used to send "preview" as the token and the post failed with "Something went wrong")
// 0.9.10 (owner: "account B only shows A's listing in My listings"): the session follows the phone's Google account; when the app switches account, the old one is dropped
function phoneAcct(){ try{ var H=window.PSH, N=H && H.native() ? H.N() : null; return N && N.driveAccountName ? String(N.driveAccountName()||"") : null; }catch(e){ return null; } }
function sess(){ var s=ld(SESS_K, null); if(s && s.preview && live()){ try{ localStorage.removeItem(SESS_K); }catch(e){} return null; }
  if(s && !s.preview && s.email && s.prov!=="apple"){ var a=phoneAcct(); if(a !== null && a.toLowerCase() !== String(s.email).toLowerCase()){ try{ localStorage.removeItem(SESS_K); }catch(e){} return null; } }
  return s; }
function signedIn(){ var s=sess(); return !!(s && (s.preview || s.refresh_token)); }
function token(cb){ var s=sess(); if(!s) return cb(null); if(s.preview) return cb("preview");
  if(s.expires_at*1000 > Date.now()+60000) return cb(s.access_token); refresh(function(ok){ cb(ok?sess().access_token:null); }); }
function refresh(cb){ var s=sess(); if(!s || !s.refresh_token) return cb(false);
  req("POST", "/auth/v1/token?grant_type=refresh_token", {refresh_token:s.refresh_token}, {}, function(e, j){ if(e || !j || !j.access_token){ if(e && e.err!=="offline") sv(SESS_K, null); return cb(false); } keep(j); cb(true); }); }
function keep(j, prov){ var o=ld(SESS_K, null)||{}; sv(SESS_K, {access_token:j.access_token, refresh_token:j.refresh_token, expires_at:j.expires_at || Math.floor(Date.now()/1000)+(j.expires_in||3600), uid:j.user&&j.user.id, email:j.user&&j.user.email, prov:prov||o.prov||"google"}); }
// the Google ID token: Android (native, the Drive account), the web app (Google's own button, webbridge.js) and iPhone (ios-app/bridge.js)
// all answer N.googleIdToken with the "gid" event; cb(err, {token, email, claims})
function nat(){ var H=window.PSH; return H && H.N ? H.N() : null; }
function googleId(interactive, cb){
  var H=window.PSH, N=nat(); if(!(N && N.googleIdToken)) return cb({err:"platform"});
  var id="g"+Date.now(), h=function(r){ if(!r || r.id!==id) return; H.off("gid", h);
    if(!r.ok) return cb({err:r.err||"failed"}); cb(null, {token:r.token, email:r.email, claims:claims(r.token)}); };
  H.on("gid", h); N.googleIdToken(id, WEB_CID, !!interactive);
}
// 0.9.12 Sign in with Apple (iPhone / iPad only; App Store 4.8 asks for it next to Google). Apple puts sha256(nonce) in the token,
// Supabase gets the raw nonce and checks it.
function canApple(){ var N=nat(); return !!(N && N.appleIdToken); }
function sha256hex(t, cb){ try{ crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)).then(function(b){ var a=new Uint8Array(b), o=""; for(var i=0;i<a.length;i++) o+=("0"+a[i].toString(16)).slice(-2); cb(o); }, function(){ cb(null); }); }catch(e){ cb(null); } }
function appleId(cb){ var H=window.PSH, N=nat(); if(!(N && N.appleIdToken)) return cb({err:"platform"});
  var raw="", a=new Uint8Array(24); try{ crypto.getRandomValues(a); }catch(e){} for(var i=0;i<a.length;i++) raw+=("0"+a[i].toString(16)).slice(-2);
  sha256hex(raw, function(hash){ if(!hash) return cb({err:"platform"});
    var id="a"+Date.now(), h=function(r){ if(!r || r.id!==id) return; H.off("aid", h); if(!r.ok) return cb({err:r.err||"failed"}); cb(null, {token:r.token, nonce:raw, email:r.email||""}); };
    H.on("aid", h); N.appleIdToken(id, hash); }); }
function claims(t){ try{ var p=String(t).split(".")[1].replace(/-/g,"+").replace(/_/g,"/"); while(p.length%4) p+="="; return JSON.parse(decodeURIComponent(escape(atob(p)))); }catch(e){ return null; } }
function signIn(cb, prov){
  if(!live()){ sv(SESS_K, {preview:true, uid:"me", email:""}); return cb(null); }
  if(prov==="apple") return appleId(function(e, g){ if(e) return cb(e);
    req("POST", "/auth/v1/token?grant_type=id_token", {provider:"apple", id_token:g.token, nonce:g.nonce}, {}, function(e2, j){ if(e2 || !j || !j.access_token) return cb(e2||{err:"server"}); keep(j, "apple"); cb(null); }); });
  googleId(true, function(e, g){ if(e) return cb(e);
    var go=function(tok, again){ req("POST", "/auth/v1/token?grant_type=id_token", {provider:"google", id_token:tok}, {}, function(e2, j){
      if(e2 || !j || !j.access_token){ var N2=window.Native; if(!again && N2 && N2.driveInvalidate){ N2.driveInvalidate(tok); googleId(true, function(e3, g2){ if(e3) cb(e3); else go(g2.token, true); }); return; } return cb(e2||{err:"server"}); }
      keep(j, "google"); cb(null); }); };
    go(g.token, false); });
}
function signOut(){ sv(SESS_K, null); }
function uid(){ var s=sess(); return s && s.uid; }

// ---------- photos: canvas re-encode (strips EXIF and GPS, converts HEIC), quality loop to the byte limit ----------
function bytes(d){ var i=d.indexOf(","); return Math.floor((d.length-i-1)*3/4); }
function compress(src, px, max, cb){ var im=new Image(); im.onload=function(){ var k=Math.min(1, px/Math.max(im.width, im.height)), w=Math.round(im.width*k), h=Math.round(im.height*k), q=0.7, out=null, n=0;
    while(n++<12){ var c=document.createElement("canvas"); c.width=w; c.height=h; var g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,w,h); g.drawImage(im, 0, 0, w, h); out=c.toDataURL("image/jpeg", q);
      if(bytes(out)<=max) break; if(q>0.35) q-=0.1; else { w=Math.round(w*0.85); h=Math.round(h*0.85); } }
    cb(bytes(out)<=max?out:null); }; im.onerror=function(){ cb(null); }; im.src=src; }
function both(src, cb){ compress(src, LIM.fullPx, LIM.full, function(f){ if(!f) return cb(null); compress(f, LIM.thumbPx, LIM.thumb, function(t){ cb(t?{full:f, thumb:t}:null); }); }); }
function blob(d){ var i=d.indexOf(","), b=atob(d.slice(i+1)), a=new Uint8Array(b.length); for(var k=0;k<b.length;k++) a[k]=b.charCodeAt(k); return new Blob([a], {type:"image/jpeg"}); }
function photoUrl(p, thumb){ if(!p) return ""; if(/^data:/.test(p)) return p; if(/^sample:/.test(p)) return ""; var c=cfg(); return c.url+"/storage/v1/object/public/pasar/"+(thumb?p.replace(/\.jpg$/,"_t.jpg"):p); }

// ---------- the calls ----------
var SEL="id,owner,seller,kind,section,cat,sub,extra,title,body,price,currency,zone,state,town,country,photos,halal_own,status,renews,created_at,expires_at";
function q(v){ return encodeURIComponent(v); }
function list(f, page, cb){ f=f||{}; page=page||0;
  if(!live()) return cb(null, Local.list(f, page));
  var p="/rest/v1/listings?select="+SEL+"&status=in.(live,sold)&expires_at=gt."+q(new Date().toISOString())+"&order=created_at.desc&limit=20&offset="+(page*20);
  if(f.scope==="zone" && f.zone) p+="&zone=eq."+q(f.zone); else if(f.scope==="state" && f.state) p+="&state=eq."+q(f.state);
  if(f.sec) p+="&section=eq."+q(f.sec);
  if(f.cat==="free") p+="&kind=eq.free"; else if(f.cat && f.cat!=="all") p+="&cat=eq."+q(f.cat);
  if(f.sub) p+="&sub=eq."+q(f.sub);
  if(f.q) p+="&title=ilike."+q("*"+String(f.q).replace(/[*,()]/g," ").trim()+"*");
  req("GET", p, null, {}, cb); }
function get(id, cb){ if(!live()) return cb(null, Local.get(id)); req("GET", "/rest/v1/listings?select="+SEL+"&id=eq."+q(id), null, {}, function(e, j){ cb(e, j && j[0]); }); }
function mine(cb){ if(!live()) return cb(null, Local.mine()); var u=uid(); if(!u) return cb({err:"signin"}); req("GET", "/rest/v1/listings?select="+SEL+"&owner=eq."+q(u)+"&order=created_at.desc&limit=100", null, {auth:true}, cb); }
function reveal(id, cb){ if(!signedIn()) return cb({err:"signin"}); if(!live()) return cb(null, Local.phone(id)); req("POST", "/rest/v1/rpc/reveal", {lid:id}, {auth:true}, cb); }
// 0.9.11 moderation: only uids in public.admins pass these (the server checks; the app only hides the screen)
function isAdmin(cb){ if(!live() || !signedIn() || (sess()||{}).preview) return cb(null, false); req("POST", "/rest/v1/rpc/pasar_is_admin", {}, {auth:true}, function(e, j){ cb(e, j===true); }); }
function modList(cb){ req("POST", "/rest/v1/rpc/pasar_mod_list", {}, {auth:true}, function(e, j){ cb(e, j||[]); }); }
function modAct(id, act, cb){ req("POST", "/rest/v1/rpc/pasar_mod_act", {lid:id, act:act}, {auth:true}, function(e){ if(e && e.msg){ if(/\bgone\b/.test(e.msg)) e.err="gone"; else if(/\bself\b/.test(e.msg)) e.err="self"; } cb(e, !e); }); }
function report(id, reason, cb){ if(!signedIn()) return cb({err:"signin"}); if(!live()) return cb(null, true); req("POST", "/rest/v1/reports", {listing:id, reason:reason}, {auth:true, prefer:"return=minimal"}, function(e){ cb(e && e.status!==409?e:null, true); }); }
function update(id, patch, cb){ if(!live()) return cb(null, Local.update(id, patch)); req("PATCH", "/rest/v1/listings?id=eq."+q(id), patch, {auth:true, prefer:"return=representation"}, function(e, j){ cb(e, j && j[0]); }); }
function renew(it, cb){ if(!live()) return cb(null, Local.renew(it.id)); update(it.id, {expires_at:new Date(Date.now()+30*864e5).toISOString()}, cb); }
function remove(it, cb){ if(!live()) return cb(null, Local.remove(it.id));
  var files=[]; (it.photos||[]).forEach(function(p){ files.push(p, p.replace(/\.jpg$/,"_t.jpg")); });
  req("DELETE", "/rest/v1/listings?id=eq."+q(it.id), null, {auth:true}, function(e){ if(e) return cb(e); if(files.length) req("DELETE", "/storage/v1/object/pasar", {prefixes:files}, {auth:true}, function(){}); cb(null, true); }); }
// d = {section,cat,sub,title,body,price,extra,phone,halal_own,zone,state,town}; pics = [{full,thumb}] (data URLs). kind comes from section and price.
function kindOf(d){ if(d.section==="services") return "service"; if(d.section==="hantar") return d.cat==="tolong"?"free":"service"; return +d.price>0?"priced":"free"; }
function priceOf(d){ if(d.section==="hantar") return null; var n=d.price===""||d.price==null?null:+d.price; return n>0?Math.round(n*100)/100:null; }
function post(d, pics, cb){ d.kind=kindOf(d); var err=check(d); if(err) return cb({err:err});
  if(!live()) return cb(null, Local.add(d, pics));
  var u=uid(); if(!u) return cb({err:"signin"}); var paths=[], i=0;
  var up=function(){ if(i>=pics.length) return ins(); var nm=u+"/"+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+".jpg", pc=pics[i];
    req("POST", "/storage/v1/object/pasar/"+nm, blob(pc.full), {auth:true, ctype:"image/jpeg", cache:"max-age=31536000"}, function(e){ if(e) return cb(e);
      req("POST", "/storage/v1/object/pasar/"+nm.replace(/\.jpg$/,"_t.jpg"), blob(pc.thumb), {auth:true, ctype:"image/jpeg", cache:"max-age=31536000"}, function(e2){ if(e2) return cb(e2); paths.push(nm); i++; up(); }); }); };
  var ins=function(){ var row={kind:d.kind, section:d.section, cat:d.cat, sub:d.sub||null, extra:d.extra||{}, title:d.title, body:d.body||"", price:priceOf(d), zone:d.zone, state:d.state||null, town:d.town, photos:paths, halal_own:!!d.halal_own}; if(d.seller) row.seller=d.seller;
    req("POST", "/rest/v1/listings", row, {auth:true, prefer:"return=representation"}, function(e, j){ if(e) return cb(e); var it=j && j[0]; if(!it) return cb({err:"server"});
      if(!d.phone) return cb(null, it); req("POST", "/rest/v1/contacts", {listing:it.id, phone:d.phone}, {auth:true, prefer:"return=minimal"}, function(){ cb(null, it); }); }); };
  up(); }
function check(d){ if(SECS.indexOf(d.section)<0) return "section"; if(secOf(d.cat)!==d.section) return "cat";
  if(d.sub && subsOf(d.cat).indexOf(d.sub)<0) return "sub"; if(d.section!=="hantar" && !d.sub) return "sub";
  var t=clen(d.title); if(t<3 || t>LIM.title) return "title"; if(clen(d.body)>LIM.body) return "body";
  if(d.price!=="" && d.price!=null && !(+d.price>=0 && +d.price<=1000000)) return "price";
  var x=d.extra||{};
  if(BANW.test(d.title) || BANW.test(d.body||"")) return "banned_words";
  if(d.seller!=null && (clen(d.seller)<2 || clen(d.seller)>40 || BANW.test(d.seller))) return "seller";
  if(d.cat==="food" && (HALW.test(d.title) || HALW.test(d.body||"")) && !d.halal_own) return "halal";
  if(d.section==="hantar" && (PASS.test(d.title) || PASS.test(d.body||""))) return "passenger";
  if(d.section==="hantar" && DECLV.indexOf(d.cat)>=0){ var dc=x.decl||{}; if(DECL.some(function(k){ return dc[k]!==true; })) return "decl"; }
  if(d.section==="services" && LICSUB.indexOf(d.sub)>=0 && !x.lic) return "lic";
  if(d.section==="hantar" && d.cat==="tolong" && (MONEY.test(d.title) || MONEY.test(d.body||""))) return "tolong_money";
  if(d.section==="hantar" && d.cat!=="tolong"){ var r=x.rate||{}, rg=function(v, a, b){ return v!=="" && v!=null && +v>=a && +v<=b; };
    if(!(rg(r.base,0,2000) && rg(r.inc,0,100) && rg(r.perkm,0,50) && rg(r.max,1,500) && (r.helper==null || r.helper==="" || rg(r.helper,0,500)))) return "rate"; }
  if(d.phone && !/^\+?[0-9]{8,15}$/.test(d.phone)) return "phone"; if(!d.zone || !d.town) return "zone"; return null; }
function deleteMe(cb){ if(!live()){ Local.clear(); signOut(); return cb(null); } req("POST", "/rest/v1/rpc/pasar_delete_me", {}, {auth:true}, function(e){ if(!e) signOut(); cb(e); }); }

// ---------- preview backend (no project yet): sample listings + your own posts on this phone ----------
var Local=(function(){
  var H=36e5, now=Date.now();
  // invented sample data (no real people or numbers)
  // [id, section, cat, sub, title, body, price, town, hours ago, status, extra]
  var SAMPLE=[
    ["s1","goods","books","ibadah","Rehal kayu, Quran stand","Rehal kayu jati, masih elok. Ambil sendiri selepas Asar.",null,"Subang Jaya",2],
    ["s2","goods","clothing","men","Baju Melayu teluk belanga, saiz M","Dipakai sekali untuk raya. Warna hijau zamrud.",45,"USJ 2",5],
    ["s3","goods","school","bag","Beg sekolah + alat tulis, Tahun 3","Untuk sesiapa yang memerlukan.",null,"Subang Jaya",26,"sold"],
    ["s4","services","edu","mengaji","Kelas Iqra' & mengaji, kanak-kanak 5–12","Kelas kecil, 4 orang sekali. Petang Isnin dan Rabu.",null,"SS15",30,0,{area:"zone",times:"Isnin & Rabu, 5–6.30 ptg"}],
    ["s5","goods","food","kuih","Tart nenas homemade, 50 biji","Tempahan 2 hari awal.",25,"Putra Heights",50,0,null,1],
    ["s6","goods","appliance","cooker","Periuk nasi 1.8 L, berfungsi baik","Pindah rumah, tak perlu lagi.",30,"Subang Jaya",54,"sold"],
    ["s7","services","repair","aircond","Servis aircond & tambah gas","Kawasan Subang dan Shah Alam.",80,"Shah Alam",75,0,{area:"state",times:"Setiap hari, 9 pg–6 ptg"}],
    ["s8","goods","books","kitab","Riyadus Solihin, 2 jilid","Keadaan seperti baru.",60,"USJ 9",98],
    ["s9","goods","tech","phone","Telefon Android lama untuk pelajar","Skrin ada calar sedikit, bateri OK.",null,"SS19",120],
    ["s10","goods","baby","stroller","Stroller bayi, boleh lipat","Roda baik, kain sudah dicuci.",null,"Subang Jaya",140],
    ["s11","services","tailor","alter","Potong & ubah seluar, pasang zip","Siap dalam 2 hari.",8,"USJ 4",20,0,{area:"zone",times:"Isnin–Sabtu"}],
    ["s12","services","event","marhaban","Kumpulan marhaban & berzanji","Untuk majlis cukur jambul, akikah dan perkahwinan.",null,"Subang Jaya",44,0,{area:"state",times:"Hujung minggu"}],
    ["s13","hantar","bike",null,"Penghantar motosikal, Subang & USJ","Dokumen, makanan, barang kecil sehingga 10 kg.",null,"Subang Jaya",6,0,{veh:"bike",lic:["B2"],rate:{base:5,inc:3,perkm:1,helper:0,max:40}}],
    ["s14","hantar","van",null,"Van barang, pindah rumah kecil","Van 1 tan. Boleh bawa pembantu angkat barang.",null,"Shah Alam",16,0,{veh:"van",lic:["D","GDL"],rate:{base:40,inc:5,perkm:2,helper:20,max:80}}],
    ["s15","hantar","lorry",null,"Lori 3 tan, pindah rumah & pejabat","Termasuk tali dan selimut barang.",null,"Klang",60,0,{veh:"lorry",lic:["E","GDL"],rate:{base:150,inc:10,perkm:4,helper:30,max:150}}],
    ["s16","hantar","tolong",null,"Boleh tolong angkat barang, hujung minggu","Ada kereta, boleh tolong jiran bawa barang kecil. Ikhlas.",null,"USJ 2",12]
  ].map(function(r, i){ var sec=r[1], k=sec==="services"?"service":sec==="hantar"?(r[2]==="tolong"?"free":"service"):(r[6]?"priced":"free");
    return {id:r[0], owner:"sample", seller:["Kak Ina","Hafiz","Puan Rohani","Cikgu Amin","Mak Teh","Faizal"][i%6], kind:k, section:sec, cat:r[2], sub:r[3], title:r[4], body:r[5], price:r[6], currency:"MYR", town:r[7], zone:"SGR01", state:"SGR", country:"MY", photos:[], status:r[9]||"live", extra:r[10]||{}, halal_own:!!r[11], renews:0, created_at:new Date(now-r[8]*H).toISOString(), expires_at:new Date(now+(720-r[8])*H).toISOString(), sample:true}; });
  function mineAll(){ return ld(LOC_K, []); }
  function put(a){ sv(LOC_K, a); }
  // samples take your own zone and town, so the preview looks local wherever you are
  function all(){ var h=window.PSH && window.PSH.here ? window.PSH.here() : {}; return mineAll().concat(SAMPLE.map(function(x){ if(h.zone){ x.zone=h.zone; x.state=h.state; x.town=h.town; } return x; })); }
  function vis(x){ return (x.status==="live"||x.status==="sold") && new Date(x.expires_at).getTime()>Date.now(); }
  return {
    list:function(f, page){ var t=all().filter(vis).filter(function(x){
        if(f.sec && (x.section||"goods")!==f.sec) return false; if(f.sub && x.sub!==f.sub) return false;
        if(f.cat==="free" && x.kind!=="free") return false; if(f.cat && f.cat!=="all" && f.cat!=="free" && x.cat!==f.cat) return false;
        if(f.scope==="zone" && f.zone && x.zone!==f.zone) return false; if(f.scope==="state" && f.state && x.state!==f.state) return false;
        if(f.q && String(x.title).toLowerCase().indexOf(String(f.q).toLowerCase())<0) return false; return true; });
      t.sort(function(a,b){ return a.created_at<b.created_at?1:-1; }); return t.slice(page*20, page*20+20); },
    get:function(id){ return all().filter(function(x){ return x.id===id; })[0]||null; },
    mine:function(){ return mineAll(); },
    phone:function(id){ var x=mineAll().filter(function(y){ return y.id===id; })[0]; return x ? (x.phone||null) : "60123456789"; },
    add:function(d, pics){ var a=mineAll(), it={id:"m"+Date.now().toString(36), owner:"me", kind:d.kind, section:d.section, cat:d.cat, sub:d.sub||null, extra:d.extra||{}, title:d.title, body:d.body||"", price:priceOf(d), currency:"MYR", town:d.town, zone:d.zone, state:d.state, country:"MY", photos:pics.map(function(p){ return p.thumb; }), phone:d.phone||"", seller:d.seller||null, halal_own:!!d.halal_own, status:"live", renews:0, created_at:new Date().toISOString(), expires_at:new Date(Date.now()+30*864e5).toISOString()};
      a.unshift(it); put(a); return it; },
    update:function(id, p){ var a=mineAll(), it=null; a.forEach(function(x){ if(x.id===id){ for(var k in p) if(p.hasOwnProperty(k)) x[k]=p[k]; it=x; } }); put(a); return it; },
    renew:function(id){ var a=mineAll(), it=null; a.forEach(function(x){ if(x.id===id && (x.renews||0)<3){ x.renews=(x.renews||0)+1; x.expires_at=new Date(Math.max(Date.now(), new Date(x.expires_at).getTime())+30*864e5).toISOString(); it=x; } }); put(a); return it; },
    remove:function(id){ put(mineAll().filter(function(x){ return x.id!==id; })); return true; },
    clear:function(){ put([]); }
  };
})();

window.PasarApi={LIM:LIM, CATS:CATS, TREE:TREE, SECS:SECS, LICSUB:LICSUB, MONEY:MONEY, PASS:PASS, BANW:BANW, DECL:DECL, DECLV:DECLV, secOf:secOf, subsOf:subsOf, kindOf:kindOf, priceOf:priceOf, live:live, on:isOn, cfg:cfg, refreshCfg:refreshCfg, clen:clen, signedIn:signedIn, signIn:signIn, signOut:signOut, uid:uid, sess:sess,
  googleId:googleId, canApple:canApple, claims:claims, both:both, compress:compress, bytes:bytes, photoUrl:photoUrl,
  list:list, get:get, mine:mine, reveal:reveal, report:report, isAdmin:isAdmin, modList:modList, modAct:modAct, update:update, renew:renew, remove:remove, post:post, check:check, deleteMe:deleteMe, WEB_CID:WEB_CID};
})();
