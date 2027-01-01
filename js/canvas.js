// DinoPixel - canvas a resolución nativa, escala entera y márgenes del notch.
// Classic script: shares the page's global scope with the other js/ files, loaded in order by index.html.
'use strict';

/* ---------- canvas ---------- */
const canvas = $('game');
let ctx = canvas.getContext('2d');                      // (swapped for a moment while scenery.js paints a strip)
ctx.imageSmoothingEnabled = false;

// Native-resolution canvas: every logical px is K whole device px, so pixel art stays razor sharp.
// The world is ~560+ logical px wide and ~300 tall, whatever the screen.
let K = 1, insetR = 0, insetL = 0, insetT = 0;          // safe-area (notch) on each side, in logical px (the top one, only upright)
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-right:env(safe-area-inset-right,0px);padding-left:env(safe-area-inset-left,0px);padding-top:env(safe-area-inset-top,0px)';
document.body.appendChild(probe);
// Upright phone: as wide as lying down (so obstacles are seen coming no sooner), with more sky above and more ground, for the thumb, below.
const portraitTouch = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
const UPRIGHT_W = 560, UPRIGHT_GROUND = 0.64;            // the width it aims for; how far down the ground line is
let DPR = 1;                                             // device px per CSS px of the canvas (the screen's own, nearly always)
let sideOnly = false, upright = false;                   // sideOnly: what is being played needs the phone sideways (the race of the day, for now)
function resize() {
  let dpr = window.devicePixelRatio || 1;
  upright = portraitTouch.matches && !sideOnly;
  const uk = Math.max(2, Math.round(window.innerWidth * dpr / UPRIGHT_W)), soft = upright && Math.abs(window.innerWidth * dpr / uk - 590) > 70;
  if (soft) dpr = uk * UPRIGHT_W / window.innerWidth;    // no whole number of px gives a fair width (small or old phones, tablets): the browser scales the picture a little
  DPR = dpr;
  const dw = Math.max(1, Math.round(window.innerWidth * dpr));
  const dh = Math.max(1, Math.round(window.innerHeight * dpr));
  K = Math.max(1, Math.round(dh / 300));
  if (upright) K = uk; else while (K > 1 && dw / K < 560) K--;
  W = Math.ceil(dw / K); H = Math.ceil(dh / K);
  canvas.width = W * K; canvas.height = H * K;
  canvas.style.imageRendering = soft ? 'auto' : '';
  canvas.style.width = (W * K / dpr) + 'px';
  canvas.style.height = (H * K / dpr) + 'px';
  ctx.setTransform(K, 0, 0, K, 0, 0);
  ctx.imageSmoothingEnabled = false;
  GROUND = upright ? Math.round(H * UPRIGHT_GROUND) : H - 40;
  insetR = Math.ceil((parseFloat(getComputedStyle(probe).paddingRight) || 0) * dpr / K);
  insetL = Math.ceil((parseFloat(getComputedStyle(probe).paddingLeft) || 0) * dpr / K);
  insetT = upright ? Math.ceil((parseFloat(getComputedStyle(probe).paddingTop) || 0) * dpr / K) : 0;
  document.body.classList.toggle('upright', upright);
}
// Upright, the texts are drawn one step bigger than the world: inside ui(fn) the logical size is that of a screen with fewer, larger px.
let uiTop = 0;                                           // space left above for the notch, in those px
function ui(fn) {
  if (!upright) return fn();
  const was = [K, W, H, GROUND, insetL, insetR, uiTop], k = K / (K + 1);
  ctx.save();
  K++; uiTop = Math.ceil(insetT * k); W = Math.floor(W * k); H = Math.floor(H * k) - uiTop; GROUND = Math.round(GROUND * k) - uiTop; insetL = Math.ceil(insetL * k); insetR = Math.ceil(insetR * k);
  ctx.setTransform(K, 0, 0, K, 0, uiTop * K);
  try { return fn(k); } finally { ctx.restore(); [K, W, H, GROUND, insetL, insetR, uiTop] = was; }
}
resize();
