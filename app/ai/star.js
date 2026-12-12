/* My Ihsan 0.8.85 · Tanya Ihsan star mascot (plan docs/plans/tanya-ihsan.md §6): a chubby 8-point star with rounded tips, no face.
   SVG + CSS only. IbStar.el(size, state) → HTML string · IbStar.set(el, state, level) · IbStar.path(R, r, k) (pure).
   States: idle (blue, floats) · listen (blue, squish with level) · think (yellow, twirls) · speak (light blue, hops) · error (red, sits) · off (grey). ES5. */
(function(){ "use strict";
var N = 0, CACHE = {};
// 8 outer + 8 inner points; every corner is cut at k/2 of each edge and rounded with a quadratic curve through the corner
function path(R, r, k){ var key = R + "," + r + "," + k; if(CACHE[key]) return CACHE[key];
  var p = [], i, d = "";
  for(i = 0; i < 16; i++){ var a = (-90 + i * 22.5) * Math.PI / 180, rad = i % 2 ? r : R; p.push([50 + rad * Math.cos(a), 50 + rad * Math.sin(a)]); }
  var lerp = function(a, b, t){ return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, f = function(q){ return q[0].toFixed(2) + " " + q[1].toFixed(2); };
  for(i = 0; i < 16; i++){ var P = p[i], A = p[(i + 15) % 16], B = p[(i + 1) % 16], p1 = lerp(P, A, k / 2), p2 = lerp(P, B, k / 2);
    d += (i ? "L" : "M") + f(p1) + "Q" + f(P) + " " + f(p2); }
  return (CACHE[key] = d + "Z"); }
function el(size, state){ var id = "ibs" + (++N), s = size || 40, d = path(42, 29, 0.62);
  return '<span class="ibs ibs-' + (state || "idle") + '" style="--ibsz:' + s + 'px" aria-hidden="true"><span class="ibsSh"></span><span class="ibsB"><svg viewBox="0 0 100 100" width="' + s + '" height="' + s + '">' +
    '<defs><radialGradient id="' + id + 'g" cx="38%" cy="32%" r="72%"><stop offset="0" class="s1"/><stop offset=".55" class="s2"/><stop offset="1" class="s3"/></radialGradient>' +
    '<radialGradient id="' + id + 'h" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
    '<path class="ibsD" d="' + d + '" transform="translate(0 3.2)"/>' +          // thickness: an offset darker layer
    '<path d="' + d + '" fill="url(#' + id + 'g)"/>' +
    '<path class="ibsRim" d="' + d + '" fill="none"/>' +                          // soft rim light
    '<ellipse cx="38" cy="30" rx="15" ry="9" fill="url(#' + id + 'h)" transform="rotate(-28 38 30)" opacity=".85"/>' +   // gloss
    '<path class="ibsSp" d="M70 24l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="#fff"/>' +              // sparkle
    '</svg></span></span>'; }
// state change keeps the element (animations cross-fade through CSS transitions); level 0–1 drives the listening squish
function set(node, state, level){ if(!node) return; var s = node.classList && node.classList.contains("ibs") ? node : node.querySelector(".ibs"); if(!s) return;
  var want = "ibs ibs-" + state; if(s.className !== want) s.className = want;
  if(level != null) s.style.setProperty("--lv", Math.max(0, Math.min(1, level)).toFixed(2)); }
window.IbStar = {el: el, set: set, path: path};
})();
