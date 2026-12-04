// INFERNO: THE NINTH LOCK — procedural art (all textures & sprites generated at runtime, no external assets)
'use strict';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const RGB = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const shc = (c, k) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function noise2(rng, cells = 8) {
  const g = []; for (let i = 0; i < cells * cells; i++) g.push(rng());
  const m = cells - 1;
  return (x, y) => {
    const fx = x / 64 * cells, fy = y / 64 * cells, ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy;
    const a = g[(iy & m) * cells + (ix & m)], b = g[(iy & m) * cells + ((ix + 1) & m)], c = g[((iy + 1) & m) * cells + (ix & m)], d = g[((iy + 1) & m) * cells + ((ix + 1) & m)];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

function makeTex(kind, base, acc, rng) {
  const t = new Uint32Array(4096), n = noise2(rng, 8), n2 = noise2(rng, 16);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    let v = 0.7 + 0.35 * n(x, y) + 0.18 * n2(x, y) - 0.12 + (rng() - .5) * 0.1, mix = 0;
    if (kind === 'brick') { const row = y >> 3, bx = (x + (row & 1) * 8) & 15; if ((y & 7) === 0 || bx === 0) v *= 0.42; else if ((y & 7) === 1 || bx === 1) v *= 1.15; }
    else if (kind === 'block') { const row = y >> 4, bx = (x + (row & 1) * 16) & 31; if ((y & 15) === 0 || bx === 0) v *= 0.4; else if ((y & 15) === 15 || bx === 31) v *= .75; }
    else if (kind === 'panel') { const ex = x & 31, ey = y & 31; if (ex === 0 || ey === 0) v *= 0.38; else if (ex === 1 || ey === 1) v *= 1.3; if ((ex === 4 || ex === 27) && (ey === 4 || ey === 27)) { v = 1.5; mix = .5; } }
    else if (kind === 'vein') { const w = Math.abs(Math.sin(x * 0.19 + n(x, y) * 7) + Math.sin(y * 0.13 + n2(x, y) * 6)); if (w < 0.22) { mix = 0.75; v = 1.1; } else v *= 0.85; }
    else if (kind === 'gate') { const bx = x & 15; if (bx < 5) { mix = 0.9; v = 1.25 - Math.abs(bx - 2) * 0.22; } else v *= 0.25; if ((y & 31) < 3) { v = .9; mix = .3; } }
    else if (kind === 'floor') { if ((x & 15) === 0 || (y & 15) === 0) v *= 0.6; if (n2(x, y) > .82) { mix = .35; } }
    else if (kind === 'ceil') { v = 0.6 + 0.5 * n(x, y); }
    let r = base[0] * v, g = base[1] * v, b = base[2] * v;
    if (mix) { r = r * (1 - mix) + acc[0] * mix * v; g = g * (1 - mix) + acc[1] * mix * v; b = b * (1 - mix) + acc[2] * mix * v; }
    t[y * 64 + x] = RGB(clamp(r, 0, 255) | 0, clamp(g, 0, 255) | 0, clamp(b, 0, 255) | 0);
  }
  return t;
}

function spr(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); fn(g, w, h);
  const d = g.getImageData(0, 0, w, h);
  return { w, h, d: new Uint32Array(d.data.buffer), cv: c };
}
function P_(g, pts, c) { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); }
function C_(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, 7); g.fill(); }

function drawCreature(g, kind, L, f) {
  const bob = f === 1 ? 1.5 : 0, atk = f === 2;
  const B = css(L.body), D = css(shc(L.body, .5)), M = css(shc(L.body, .75)), T = css(L.trim), E = css(L.eye);
  const eyes = (cx, cy, n, sp, r) => { for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * sp; C_(g, x, cy, r * 1.9, css(L.eye, .35)); C_(g, x, cy, r, E); } };
  const horns = (cx, cy, s) => { P_(g, [cx - 4 * s, cy, cx - 10 * s, cy - 10 * s, cx - 2 * s, cy - 3 * s], T); P_(g, [cx + 4 * s, cy, cx + 10 * s, cy - 10 * s, cx + 2 * s, cy - 3 * s], T); };
  const halo = (cx, cy, r) => { g.strokeStyle = T; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, Math.PI * .85, Math.PI * 2.25); g.stroke(); };
  if (kind === 'hound') return drawHound(g, L, f, bob, atk, B, D, M, T, E, eyes);
  if (L.wings) { const w = atk ? 5 : bob * 2; P_(g, [30, 22, 2, 4 - w, 9, 18, 0, 28, 10, 32, 3, 44, 26, 38], D); P_(g, [34, 22, 62, 4 - w, 55, 18, 64, 28, 54, 32, 61, 44, 38, 38], D); }
  if (L.tail) { g.strokeStyle = D; g.lineWidth = 3; g.beginPath(); g.moveTo(36, 54); g.quadraticCurveTo(60, 62, 57, 40 + bob * 2); g.stroke(); P_(g, [57, 38 + bob * 2, 52, 34, 61, 33], T); }
  switch (kind) {
    case 'shade': {
      P_(g, [23, 22, 41, 22, 48, 63, 42, 59 + bob, 36, 63, 30, 59 - bob, 24, 63, 16, 63], B);
      P_(g, [29, 26, 35, 26, 37, 60, 27, 60], M);
      C_(g, 32, 18, 10, B); C_(g, 32, 20, 6.5, '#050307'); eyes(32, 20, 2, 5, 1.5);
      if (atk) { P_(g, [22, 28, 7, 13, 12, 11, 25, 24], B); P_(g, [42, 28, 57, 13, 52, 11, 39, 24], B); P_(g, [7, 13, 3, 7, 11, 10], T); P_(g, [57, 13, 61, 7, 53, 10], T); C_(g, 6, 10, 4, css(L.eye, .6)); C_(g, 58, 10, 4, css(L.eye, .6)); }
      else { P_(g, [22, 30, 15, 45, 19, 47, 25, 34], B); P_(g, [42, 30, 49, 45, 45, 47, 39, 34], B); }
      if (L.horns) horns(32, 11, .8);
      if (L.halo) halo(32, 7, 9);
    } break;
    case 'imp': {
      const y = bob;
      P_(g, [24, 42 + y, 40, 42 + y, 42, 56, 39, 63, 35, 56, 29, 56, 25, 63, 22, 56], B);
      C_(g, 32, 40 + y, 9, B); C_(g, 32, 41 + y, 5, M);
      C_(g, 32, 27 + y, 8, B); eyes(32, 26 + y, 2, 6, 1.7); P_(g, [28, 31 + y, 36, 31 + y, 32, 34 + y], '#200');
      horns(32, 21 + y, .9);
      P_(g, [24, 38, 14, 30, 13, 40, 22, 44], D); P_(g, [40, 38, 50, 30, 51, 40, 42, 44], D);
      if (atk) { P_(g, [23, 36, 12, 24, 16, 22, 26, 32], B); C_(g, 13, 22, 4.5, css(L.eye, .5)); C_(g, 13, 22, 2.5, E); }
      else { P_(g, [23, 40, 17, 50, 20, 51, 26, 44], B); P_(g, [41, 40, 47, 50, 44, 51, 38, 44], B); }
      if (L.halo) halo(32, 15, 8);
    } break;
    case 'wisp': {
      const y = bob * 2, gr = g.createRadialGradient(32, 28 + y, 2, 32, 28 + y, 22);
      gr.addColorStop(0, css(L.trim, 1)); gr.addColorStop(.45, css(L.body, .85)); gr.addColorStop(1, css(L.body, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(32, 28 + y, 22, 0, 7); g.fill();
      C_(g, 32, 28 + y, 10, B);
      for (let i = 0; i < 4; i++) P_(g, [26 + i * 4, 34 + y, 29 + i * 4, 34 + y, 27 + i * 4 + (i % 2 ? 3 : -3) + bob, 56 + y], D);
      C_(g, 32, 28 + y, 5.5, '#fff'); C_(g, 32, 28 + y, 3.5, E); C_(g, 32, 28 + y, 1.4, '#000');
      if (atk) C_(g, 32, 28 + y, 9, css(L.eye, .45));
      if (L.halo) halo(32, 12 + y, 8);
    } break;
    case 'brute': {
      P_(g, [14, 22, 50, 22, 54, 46, 44, 51, 20, 51, 10, 46], B);
      P_(g, [20, 48, 30, 48, 29, 63, 18, 63], D); P_(g, [34, 48, 44, 48, 46, 63, 35, 63], D);
      P_(g, [24, 28, 40, 28, 37, 42, 27, 42], M);
      C_(g, 32, 17, 8, B); eyes(32, 17, L.eyes || 2, 5, 1.7); if (L.horns !== 0) horns(32, 12, 1.1);
      const ay = atk ? -12 : bob;
      P_(g, [14, 24, 3, 40 + ay, 5, 50 + ay, 14, 48 + ay, 18, 32], B); P_(g, [50, 24, 61, 40 + ay, 59, 50 + ay, 50, 48 + ay, 46, 32], B);
      C_(g, 5, 50 + ay, 5, T); C_(g, 59, 50 + ay, 5, T);
      if (atk) { C_(g, 5, 50 + ay, 8, css(L.eye, .4)); C_(g, 59, 50 + ay, 8, css(L.eye, .4)); }
    } break;
    case 'boss': {
      P_(g, [18, 40, 46, 40, 53, 63, 11, 63], D);
      P_(g, [16, 20, 48, 20, 46, 44, 18, 44], B);
      P_(g, [26, 22, 38, 22, 36, 40, 28, 40], M);
      const ay = atk ? -12 : bob;
      P_(g, [16, 22, 4, 34 + ay, 6, 42 + ay, 18, 32], B); P_(g, [48, 22, 60, 34 + ay, 58, 42 + ay, 46, 32], B);
      C_(g, 5, 40 + ay, 4, T); C_(g, 59, 40 + ay, 4, T);
      if (atk) { C_(g, 5, 40 + ay, 7, css(L.eye, .5)); C_(g, 59, 40 + ay, 7, css(L.eye, .5)); }
      const heads = (L.faces || 1) === 3 ? [[19, 14, 6], [32, 11, 7.5], [45, 14, 6]] : [[32, 12, 8]];
      if (L.halo) halo(32, 6, 12);
      for (const [hx, hy, hr] of heads) { C_(g, hx, hy, hr, B); if (L.horns) horns(hx, hy - hr * .5, hr / 8); eyes(hx, hy, L.eyes || 2, hr * .6, hr * .18 + .5); }
      if (L.crown) P_(g, [24, 7, 25, 0, 28.5, 4, 32, -1, 35.5, 4, 39, 0, 40, 7], T);
      g.fillStyle = T; g.fillRect(18, 40, 28, 2);
    } break;
  }
}

function creatureFrames(kind, look) { const w = kind === 'hound' ? 96 : 64; return [0, 1, 2].map(f => spr(w, 64, g => drawCreature(g, kind, look, f))); }
// A three-headed hound on all fours, seen from the front-quarter so it reads as a dog while it faces you. 96x64.
function drawHound(g, L, f, bob, atk, B, D, M, T, E, eyes) {
  const ell = (x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
  const leg = (x, top, bot, w, c, lift) => { P_(g, [x - w, top, x + w, top, x + w * .8, bot - lift, x - w * .8, bot - lift], c); ell(x, bot - lift - 1, w * 1.25, 2.4, c); for (let k = -1; k <= 1; k++) C_(g, x + k * w * .7, bot - lift + .5, .9, T); };
  const step = f === 1 ? 2 : 0, lunge = atk ? 3 : 0;
  // tail, curling up behind the back
  g.strokeStyle = D; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(70, 24); g.quadraticCurveTo(86, 20, 84 + bob, 5); g.stroke(); P_(g, [84 + bob, 2, 80 + bob, 8, 88 + bob, 8], T);
  // hind quarters (further away: higher, darker) and hind legs
  ell(48, 27, 27, 10, M);
  leg(25, 28, 57, 3.6, D, step); leg(71, 28, 57, 3.6, D, 2 - step);
  ell(25, 30, 7, 6, D); ell(71, 30, 7, 6, D);
  // spine ridge
  for (let i = 0; i < 7; i++) P_(g, [30 + i * 6, 21, 33 + i * 6, 14 + (i % 2) * 2, 36 + i * 6, 21], T);
  // chest and front legs
  ell(48, 41, 21, 13, B);
  ell(48, 45, 11, 8, M);
  leg(37, 44, 63, 4.6, B, 2 - step); leg(59, 44, 63, 4.6, B, step);
  // three necks with spiked collars, then three heads
  const heads = [[48, 21 + lunge, 1], [25, 27 + lunge * .6, .86], [71, 27 + lunge * .6, .86]];
  g.lineCap = 'round';
  for (const [hx, hy, s] of heads) { g.strokeStyle = B; g.lineWidth = 9 * s; g.beginPath(); g.moveTo(48 + (hx - 48) * .35, 36); g.lineTo(hx, hy + 5 * s); g.stroke(); }
  for (const [hx, hy, s] of heads) { const cx = 48 + (hx - 48) * .62, cy = 31 + (hy - 21) * .5; g.strokeStyle = T; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, 5 * s, 2 * s, 0, 0, 7); g.stroke(); }
  for (const [hx, hy, s] of heads) {
    P_(g, [hx - 8 * s, hy - 3 * s, hx - 6 * s, hy - 13 * s, hx - 2 * s, hy - 5 * s], D);        // ears
    P_(g, [hx + 8 * s, hy - 3 * s, hx + 6 * s, hy - 13 * s, hx + 2 * s, hy - 5 * s], D);
    ell(hx, hy, 8.5 * s, 7.5 * s, B);                                                          // skull
    if (L.horns) { P_(g, [hx - 4 * s, hy - 5 * s, hx - 7 * s, hy - 11 * s, hx - 2 * s, hy - 6 * s], T); P_(g, [hx + 4 * s, hy - 5 * s, hx + 7 * s, hy - 11 * s, hx + 2 * s, hy - 6 * s], T); }
    if (atk) {                                                                                 // jaws open
      ell(hx, hy + 6 * s, 5.5 * s, 4.8 * s, '#3a0606'); ell(hx, hy + 3.5 * s, 5 * s, 2.8 * s, M); ell(hx, hy + 10 * s, 4.6 * s, 2 * s, M);
      for (let k = -2; k <= 2; k++) { P_(g, [hx + k * 1.8 * s - .8, hy + 5 * s, hx + k * 1.8 * s + .8, hy + 5 * s, hx + k * 1.8 * s, hy + 7.4 * s], '#f0e8d0'); }
    } else { ell(hx, hy + 4.5 * s, 5 * s, 3.8 * s, M); g.fillStyle = '#2a1608'; g.fillRect(hx - 3 * s, hy + 6.6 * s, 6 * s, 1); }
    C_(g, hx, hy + 2.6 * s, 1.6 * s, '#120806');                                               // nose
    eyes(hx, hy - 1.5 * s, 2, 6 * s, 1.2 * s + .3);
  }
}

function glowSpr(col, size = 16) {
  return spr(size, size, g => { const h = size / 2, gr = g.createRadialGradient(h, h, 0, h, h, h); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, css(col, 1)); gr.addColorStop(1, css(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, size, size); });
}

function buildCommonArt() {
  const A = {};
  A.heart = spr(32, 32, g => { C_(g, 16, 16, 15, 'rgba(255,40,40,.25)'); P_(g, [16, 27, 5, 14, 8, 7, 13, 7, 16, 11, 19, 7, 24, 7, 27, 14], '#c41a24'); P_(g, [16, 24, 9, 14, 11, 10, 14, 10, 16, 13], '#ff6a6a'); });
  A.ash = spr(32, 32, g => { P_(g, [9, 14, 23, 14, 26, 28, 6, 28], '#4a4440'); P_(g, [11, 9, 21, 9, 23, 14, 9, 14], '#6a625a'); for (let i = 0; i < 6; i++) C_(g, 10 + i * 2.4, 20 + (i % 2) * 4, 1.4, '#ff8a2a'); });
  A.ember = spr(32, 32, g => { C_(g, 16, 18, 13, 'rgba(255,150,40,.25)'); P_(g, [8, 26, 11, 8, 14, 26], '#ff9a30'); P_(g, [14, 27, 17, 5, 20, 27], '#ffd070'); P_(g, [20, 26, 23, 10, 26, 26], '#ff7a20'); });
  A.star = spr(32, 32, g => { C_(g, 16, 16, 14, 'rgba(255,220,100,.3)'); const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 12; p.push(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); } P_(g, p, '#ffe07a'); C_(g, 16, 16, 3, '#fff'); });
  A.soul = spr(32, 32, g => { C_(g, 16, 18, 13, 'rgba(120,180,255,.3)'); P_(g, [16, 3, 24, 18, 21, 27, 11, 27, 8, 18], '#8cc4ff'); P_(g, [16, 10, 20, 19, 16, 25, 12, 19], '#eef6ff'); });
  A.lore = spr(32, 40, g => { C_(g, 16, 20, 16, 'rgba(255,230,160,.25)'); P_(g, [7, 6, 25, 6, 26, 36, 6, 36], '#cbb98a'); P_(g, [7, 6, 25, 6, 25, 9, 7, 9], '#8a7a50'); g.fillStyle = '#5a3a20'; for (let i = 0; i < 7; i++) g.fillRect(10, 12 + i * 3.4, 12 - (i * 5 % 7), 1.4); C_(g, 16, 31, 2.5, '#c03020'); });
  A.lock = spr(48, 48, g => { C_(g, 24, 24, 23, 'rgba(255,210,90,.3)'); g.strokeStyle = '#ffd25a'; g.lineWidth = 4; g.beginPath(); g.arc(24, 24, 15, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(24, 24, 20, 0, 7); g.stroke(); C_(g, 24, 21, 5, '#2a1404'); P_(g, [21, 23, 27, 23, 29, 33, 19, 33], '#2a1404'); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; C_(g, 24 + Math.cos(a) * 20, 24 + Math.sin(a) * 20, 2, '#fff2c0'); } });
  A.mark = spr(64, 64, g => { g.strokeStyle = 'rgba(255,60,30,1)'; g.lineWidth = 3; g.beginPath(); g.ellipse(32, 56, 28, 7, 0, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.ellipse(32, 56, 18, 4.5, 0, 0, 7); g.stroke(); });
  A.glows = {};
  A.glow = (col) => { const k = col.join(','); return A.glows[k] || (A.glows[k] = glowSpr(col, 16)); };
  A.vm = buildViewmodels();
  return A;
}

function buildCircleArt(C, ci) {
  const rng = mulberry32(1234 + ci * 77), p = C.pal, A = { tex: {} };
  for (let i = 0; i < 4; i++) A.tex[i + 1] = makeTex(p.kinds[i], p.walls[i], p.acc, rng);
  A.tex[9] = makeTex('gate', [40, 30, 30], p.acc, rng);
  A.floor = makeTex('floor', p.floor, p.acc, rng);
  A.ceil = makeTex('ceil', p.ceil, p.acc, rng);
  const [eb, et, ee] = C.ecol;
  const looks = {
    shade: { body: eb, trim: et, eye: ee, horns: ci >= 4 ? 1 : 0 },
    imp: { body: mixc(eb, [160, 40, 30], .35), trim: et, eye: ee },
    wisp: { body: mixc(eb, p.acc, .5), trim: et, eye: ee },
    brute: { body: shc(eb, .85), trim: et, eye: ee, horns: 1 }
  };
  A.enemy = {}; for (const k in looks) A.enemy[k] = creatureFrames(k, looks[k]);
  A.minis = C.minis.map(m => creatureFrames(m.kind, m.look));
  A.boss = creatureFrames(C.boss.kind, C.boss.look);
  A.remains = spr(64, 64, g => { P_(g, [14, 63, 20, 56, 30, 53, 40, 55, 50, 63], css(shc(eb, .35))); for (let i = 0; i < 6; i++) C_(g, 20 + i * 5, 59 + (i % 2) * 2, 1.2, css(p.acc)); });
  A.brazier = [0, 1].map(f => spr(32, 64, g => {
    g.fillStyle = '#2a2220'; g.fillRect(14, 36, 4, 28); P_(g, [6, 30, 26, 30, 22, 38, 10, 38], '#4a3a30');
    const fl = f ? 2 : -2; P_(g, [8, 31, 12 + fl, 12, 16, 20, 20 - fl, 8, 24, 31], css(p.acc)); P_(g, [11, 31, 15, 18, 18, 24, 21, 31], '#fff4d0');
  }));
  A.bones = spr(64, 64, g => { for (let i = 0; i < 5; i++) { g.fillStyle = '#c8bfae'; g.save(); g.translate(18 + i * 7, 58); g.rotate(i * 1.3); g.fillRect(-6, -1.2, 12, 2.4); g.restore(); } C_(g, 32, 54, 4.5, '#d8cfbe'); C_(g, 30.5, 53.5, 1, '#000'); C_(g, 33.5, 53.5, 1, '#000'); });
  A.statue = spr(64, 64, g => drawCreature(g, 'shade', { body: shc(p.walls[2], 1.1), trim: shc(p.walls[2], 1.4), eye: shc(p.walls[2], .6), halo: 1 }, 0));
  A.eproj = glowSpr(p.proj, 16);
  return A;
}

function buildViewmodels() {
  const W = 128, H = 96;
  const arm = (g) => { P_(g, [70, 96, 96, 96, 84, 60, 66, 62], '#3a1814'); P_(g, [74, 96, 90, 96, 82, 66, 70, 68], '#5a2a20'); };
  return [
    spr(W, H, g => { arm(g); P_(g, [62, 66, 88, 60, 84, 46, 64, 48], '#7a3a2a'); for (let i = 0; i < 4; i++) P_(g, [64 + i * 6, 50, 66 + i * 6, 34 - (i === 1 || i === 2 ? 6 : 0), 70 + i * 6, 50], '#8a4a36'); for (let i = 0; i < 4; i++) P_(g, [65 + i * 6, 36 - (i === 1 || i === 2 ? 6 : 0), 67 + i * 6, 28 - (i === 1 || i === 2 ? 6 : 0), 69 + i * 6, 36 - (i === 1 || i === 2 ? 6 : 0)], '#e8d8c0'); }),
    spr(W, H, g => { arm(g); P_(g, [52, 96, 82, 96, 76, 40, 58, 40], '#1e1a1a'); P_(g, [56, 44, 78, 44, 80, 30, 54, 30], '#2c2626'); g.fillStyle = '#b08a3a'; g.fillRect(55, 52, 24, 4); g.fillRect(53, 70, 28, 4); C_(g, 67, 32, 8, '#0a0606'); C_(g, 67, 32, 5, '#401008'); }),
    spr(W, H, g => { arm(g); P_(g, [60, 96, 76, 96, 72, 30, 64, 30], '#3a2a1a'); g.strokeStyle = '#5a4428'; g.lineWidth = 4; g.beginPath(); g.moveTo(36, 52); g.quadraticCurveTo(68, 30, 100, 52); g.stroke(); for (let i = 0; i < 6; i++) P_(g, [62 + (i % 2) * 10, 40 + i * 8, 58 + (i % 2) * 18, 42 + i * 8, 62 + (i % 2) * 10, 44 + i * 8], '#c8b080'); P_(g, [64, 30, 68, 16, 72, 30], '#f0e0a0'); }),
    spr(W, H, g => { arm(g); g.strokeStyle = '#2a2420'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(68, 46, 18, Math.PI * (1 + i * .2), Math.PI * (1.1 + i * .2)); g.stroke(); } g.beginPath(); g.arc(68, 46, 18, 0, 7); g.stroke(); C_(g, 68, 46, 13, 'rgba(255,210,90,.6)'); C_(g, 68, 46, 8, '#fff0b0'); P_(g, [56, 62, 80, 62, 84, 80, 52, 80], '#2a2420'); }),
    spr(W, H, g => { arm(g); P_(g, [64, 96, 72, 96, 70, 20, 66, 20], '#d8d0b0'); P_(g, [60, 24, 76, 24, 68, 0], '#fffbe8'); C_(g, 68, 26, 7, 'rgba(200,230,255,.8)'); g.fillStyle = '#b09040'; g.fillRect(62, 40, 12, 4); g.fillRect(62, 60, 12, 4); })
  ];
}
