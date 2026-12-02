/* My Ihsan 0.8.27 (owner: "Make all pieces 3d icons in its own color"): chess pieces as small shaded SVGs instead of the ♟ text glyphs
   (Android draws ♟ as a grey emoji, so black pawns looked white). Ivory pieces for white, ebony for black, each with a gradient body,
   a highlight and a soft shadow so they read as 3D on any square. ChessPieces.svg("P"|"p"|…) → '<svg>…</svg>'. Drawn for My Ihsan. */
window.ChessPieces = (function(){
"use strict";
var DEFS = '<defs><linearGradient id="cpW" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#efe3c6"/><stop offset="1" stop-color="#b99f72"/></linearGradient>' +
  '<linearGradient id="cpB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b6b78"/><stop offset=".45" stop-color="#2b2b33"/><stop offset="1" stop-color="#0a0a0d"/></linearGradient>' +
  '<radialGradient id="cpH" cx=".35" cy=".25" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
  '<filter id="cpS" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx=".6" dy="1.4" stdDeviation=".9" flood-color="#000" flood-opacity=".45"/></filter></defs>';
var BASE = 'M10.5 39.5h24a2 2 0 0 0 2-2v-1.2a2 2 0 0 0-2-2h-24a2 2 0 0 0-2 2v1.2a2 2 0 0 0 2 2z';
var P = {
  p: BASE + 'M15 34.3c1-5 3.6-8.2 5.2-9.6-2.3-1.2-3.6-3.4-3.6-5.9 0-3.7 2.7-6.6 5.9-6.6s5.9 2.9 5.9 6.6c0 2.5-1.3 4.7-3.6 5.9 1.6 1.4 4.2 4.6 5.2 9.6z',
  r: BASE + 'M13.5 34.3l1.6-3.3h14.8l1.6 3.3zM15.6 31l.9-14.2h12l.9 14.2zM14 16.8v-6.3h3.4v2.6h3.1v-2.6h4v2.6h3.1v-2.6H31v6.3z',
  b: BASE + 'M14 34.3c1.8-3.6 4.4-5.6 5.6-6.4-3.1-2.3-4.6-5.7-3.3-9.4 1-2.9 3.6-5.4 6.2-7.4-.9-.6-1.4-1.4-1.4-2.4a2.4 2.4 0 1 1 4.8 0c0 1-.5 1.8-1.4 2.4 2.6 2 5.2 4.5 6.2 7.4 1.3 3.7-.2 7.1-3.3 9.4 1.2.8 3.8 2.8 5.6 6.4z',
  n: BASE + 'M13.6 34.3c.3-5.3 2.8-8.7 6-11.4l-4.6 1.6c-1.7.6-3.4-.4-3.7-2.1-.2-1.2.4-2.3 1.4-3l6.6-5.5.4-3.9 2.6 2.6c6.8.4 12.3 5.9 11.8 14.9l-.6 6.8z',
  q: BASE + 'M13.2 34.3l1.7-4.7-4.4-13.4 6 7.3 1.4-11 4.6 10 4.6-10 1.4 11 6-7.3-4.4 13.4 1.7 4.7z',
  k: BASE + 'M13.4 34.3l1.6-4.5c-3.2-2.4-4.8-5.6-4-8.8.9-3.4 4.4-5.2 7.6-4.3 1.7.5 3 1.6 3.9 3.1.9-1.5 2.2-2.6 3.9-3.1 3.2-.9 6.7.9 7.6 4.3.8 3.2-.8 6.4-4 8.8l1.6 4.5zM21.3 15.6v-3.3h-3v-2.6h3V6.6h2.4v3.1h3v2.6h-3v3.3z'
};
var DECO = {   // small details drawn over the body: crown balls, the bishop's slit, the knight's eye and mane
  b: '<path d="M24.6 15.4l-3.4 5" stroke-width="1.6" stroke-linecap="round" fill="none"/>',
  n: '<circle cx="21.3" cy="16.6" r="1.2" stroke="none"/><path d="M27.5 13.8c2.6 2.8 3.6 6.8 3 11.3" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
  q: '<circle cx="10.4" cy="15.2" r="1.9"/><circle cx="16.4" cy="11.4" r="1.9"/><circle cx="22.5" cy="10" r="1.9"/><circle cx="28.6" cy="11.4" r="1.9"/><circle cx="34.6" cy="15.2" r="1.9"/><path d="M15.6 30h13.8" stroke-width="1.2" fill="none"/>',
  k: '<path d="M15.4 29.8h14.2" stroke-width="1.2" fill="none"/>',
  r: '<path d="M16.4 20.5h12.2" stroke-width="1" fill="none"/>'
};
var used = false;
function svg(p){ var w = p === p.toUpperCase(), t = p.toLowerCase(), fill = w ? "url(#cpW)" : "url(#cpB)", st = w ? "#4a3520" : "#000", dfill = w ? "#4a3520" : "#d9d2c0";
  var defs = used ? "" : DEFS; used = true;
  return '<svg class="cpc ' + (w ? "w" : "k") + '" viewBox="0 0 45 45" aria-hidden="true">' + defs + '<g filter="url(#cpS)"><path d="' + P[t] + '" fill="' + fill + '" stroke="' + st + '" stroke-width="1.25" stroke-linejoin="round"/>' +
    '<path d="' + P[t] + '" fill="url(#cpH)" stroke="none" opacity="' + (w ? ".55" : ".35") + '"/></g>' + (DECO[t] ? '<g fill="' + (t === "q" ? fill : dfill) + '" stroke="' + (t === "q" ? st : dfill) + '" stroke-width="1">' + DECO[t] + '</g>' : '') + '</svg>'; }
// the gradients live once in a hidden SVG at the top of the page, so every board can use them (ids are global)
function ensure(){ if(document.getElementById("cpDefs")) return; var d = document.createElement("div"); d.id = "cpDefs"; d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; d.innerHTML = '<svg width="0" height="0">' + DEFS + '</svg>'; document.body.appendChild(d); used = true; }
return {svg: function(p){ ensure(); return svg(p); }};
})();
