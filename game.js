// INFERNO: THE NINTH LOCK — engine, gameplay, UI
'use strict';

const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const wrapA = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const DEBUG = /[?&]debug/.test(location.search);

// ---------------------------------------------------------------- settings & save
const RES = [[240, 135], [320, 180], [426, 240], [640, 360]];
const DIFF = [{ name: 'Pilgrim', dmg: .55, ps: .85 }, { name: 'Fallen', dmg: 1, ps: 1 }, { name: 'Damned', dmg: 1.45, ps: 1.15 }];
const SET = Object.assign({ res: 1, sens: 5, vol: 6, diff: 1, fps: 0, bob: 1 }, JSON.parse(localStorage.getItem('inferno9.settings') || '{}'));
const saveSet = () => localStorage.setItem('inferno9.settings', JSON.stringify(SET));
const NEWPROF = () => ({ ci: 0, maxHp: 100, w: [1, 0, 0, 0, 0], dash: 0, nova: 0, pact: 0, ammo: { ash: 0, ember: 0, star: 0, soul: 0 }, codex: {}, endings: {}, started: 0 });
let PROF = Object.assign(NEWPROF(), JSON.parse(localStorage.getItem('inferno9.save') || 'null') || {});
const saveProf = () => localStorage.setItem('inferno9.save', JSON.stringify(PROF));

// ---------------------------------------------------------------- audio (synthesized)
const AU = { ctx: null };
function auInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try {
    const c = AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
    AU.master = c.createGain(); AU.master.connect(c.destination); auVol();
    const n = c.sampleRate * 1.5, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = b;
    if (G.L && G.state === 'play') drone(G.L.C.drone);
  } catch (e) { AU.ctx = null; }
}
function auVol() { if (AU.master) AU.master.gain.value = (SET.vol / 10) * .7; }
function tone(f, dur, type = 'square', vol = .1, slide = 0, delay = 0) {
  const c = AU.ctx; if (!c) return; const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, vol = .2, freq = 1200, q = 1, type = 'lowpass', delay = 0) {
  const c = AU.ctx; if (!c) return; const t = c.currentTime + delay;
  const s = c.createBufferSource(); s.buffer = AU.noise; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  s.connect(f); f.connect(g); g.connect(AU.master); s.start(t, Math.random()); s.stop(t + dur + .02);
}
const SFX = {
  w0: () => { noise(.12, .18, 2400); tone(330, .12, 'sawtooth', .05, -200); },
  w1: () => { noise(.35, .42, 900); tone(90, .3, 'square', .1, -50); },
  w2: () => { noise(.05, .1, 3500, 1, 'bandpass'); tone(700, .05, 'square', .03, -300); },
  w3: () => { tone(160, .5, 'sawtooth', .12, 300); noise(.3, .15, 600); },
  w4: () => { tone(900, .7, 'sine', .15, -700); tone(1350, .6, 'triangle', .08, -900); noise(.4, .15, 5000, 1, 'highpass'); },
  boom: () => { noise(.8, .5, 400); tone(60, .6, 'sine', .3, -30); },
  hit: () => { noise(.06, .1, 1800, 2, 'bandpass'); },
  ehit: () => { tone(140 + Math.random() * 60, .08, 'square', .05, -60); },
  die: () => { noise(.4, .2, 700); tone(180, .4, 'sawtooth', .07, -140); },
  hurt: () => { tone(110, .25, 'sawtooth', .14, -60); noise(.15, .2, 900); },
  pick: () => { tone(660, .08, 'triangle', .08); tone(990, .12, 'triangle', .07, 0, .07); },
  lore: () => { [440, 554, 659, 880].forEach((f, i) => tone(f, .9, 'sine', .05, 0, i * .12)); },
  eshot: () => { tone(420 + Math.random() * 120, .14, 'triangle', .035, -250); },
  roar: () => { tone(70, 1.4, 'sawtooth', .2, -30); tone(105, 1.3, 'sawtooth', .12, -50); noise(1.2, .2, 300); },
  gate: () => { tone(55, 2, 'sawtooth', .15, 40); noise(1.5, .25, 250); [220, 277, 330].forEach((f, i) => tone(f, 1.6, 'sine', .05, 0, .3 + i * .1)); },
  dash: () => { noise(.2, .2, 3000, 1, 'highpass'); },
  nova: () => { tone(200, .9, 'sine', .2, 800); noise(.6, .3, 2000); },
  lock: () => { [262, 330, 392, 523, 659].forEach((f, i) => tone(f, 2, 'sine', .06, 0, i * .18)); tone(65, 3, 'sawtooth', .08); },
  mark: () => { tone(880, .3, 'square', .03, 400); },
  click: () => { tone(500, .04, 'square', .03); },
  empty: () => { tone(200, .05, 'square', .04); }
};
const sfx = k => { if (AU.ctx && SFX[k]) SFX[k](); };
function drone(f) {
  const c = AU.ctx; if (!c) return; stopDrone();
  const g = c.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(.06, c.currentTime + 3);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 4;
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .07; lg.gain.value = 220; lfo.connect(lg); lg.connect(lp.frequency);
  const os = [f, f * 1.006, f * 1.5, f * .5].map((fr, i) => { const o = c.createOscillator(); o.type = i === 2 ? 'triangle' : 'sawtooth'; o.frequency.value = fr; const og = c.createGain(); og.gain.value = i === 2 ? .3 : .6; o.connect(og); og.connect(lp); o.start(); return o; });
  lp.connect(g); g.connect(AU.master); lfo.start();
  AU.drone = { g, os: [...os, lfo] };
}
function stopDrone() { const d = AU.drone; if (!d || !AU.ctx) return; const t = AU.ctx.currentTime; d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(d.g.gain.value, t); d.g.gain.linearRampToValueAtTime(0, t + 1); d.os.forEach(o => o.stop(t + 1.1)); AU.drone = null; }

// ---------------------------------------------------------------- render setup
const cv = $('c'), ctx = cv.getContext('2d');
let RW, RH, IMG, BUF, ZB;
const FOVK = .66;
function setRes() {
  [RW, RH] = RES[SET.res]; cv.width = RW; cv.height = RH;
  IMG = ctx.createImageData(RW, RH); BUF = new Uint32Array(IMG.data.buffer); ZB = new Float32Array(RW);
  ctx.imageSmoothingEnabled = false;
}
setRes();
const ART = buildCommonArt();
const ARTC = [];  // per-circle art cache
const circleArt = ci => ARTC[ci] || (ARTC[ci] = buildCircleArt(CIRCLES[ci], ci));

// ---------------------------------------------------------------- game state
const G = { state: 'title', L: null, t: 0, msgT: 0, flash: 0, shake: 0 };
const P = { x: 0, y: 0, a: 0, hp: 100, maxHp: 100, w: 0, cd: 0, dashCd: 0, dashT: 0, dvx: 0, dvy: 0, iframe: 0, novaCd: 0, bobP: 0, bobY: 0, pitch: 0, z: 0, vz: 0, kick: 0, muzzle: 0, god: 0, ammo: { ash: 0, ember: 0, star: 0, soul: 0 } };
const WALLH = 3;                       // wall/ceiling height in world units (tall enough for every boss)
const eyeH = () => .5 + (G.state === 'title' ? 0 : P.z);
const K = {}; let mouseDown = false, mouseDX = 0, mouseDY = 0;

const ARCH = {
  shade: { hp: 34, spd: 1.75, r: .3, dmg: 11, melee: 1, range: .95, cd: 1.0, scale: .85, z: 0 },
  imp: { hp: 26, spd: 1.45, r: .28, dmg: 9, ranged: 1, range: 10, cd: 2.0, scale: .7, z: 0, pspd: 5.5 },
  wisp: { hp: 18, spd: 2.4, r: .25, dmg: 7, ranged: 1, range: 8, cd: 1.7, scale: .55, z: .35, pspd: 6.5, fly: 1 },
  brute: { hp: 125, spd: 1.1, r: .42, dmg: 17, melee: 1, range: 1.25, cd: 1.6, scale: 1.15, z: 0, slam: 1 }
};
const WEAPONS = [
  { name: 'Ember Palm', ammo: null, rate: .32, dmg: 10, pel: 1, spread: .012, kind: 'hit', snd: 'w0', col: [255, 140, 40] },
  { name: 'Brimstone Scatter', ammo: 'ash', rate: .85, dmg: 6, pel: 8, spread: .1, kind: 'hit', snd: 'w1', col: [255, 100, 30] },
  { name: "Seraph's Thorn", ammo: 'ember', rate: .09, dmg: 6, pel: 1, spread: .035, kind: 'hit', snd: 'w2', col: [255, 230, 140] },
  { name: 'Fallen Star', ammo: 'star', rate: .9, dmg: 70, kind: 'proj', aoe: 2.3, snd: 'w3', col: [255, 210, 90] },
  { name: 'Morning Star', ammo: 'soul', use: 3, rate: 1.1, dmg: 58, kind: 'beam', snd: 'w4', col: [210, 235, 255] }
];
const AMMOMAX = { ash: 50, ember: 250, star: 20, soul: 30 };

// ---------------------------------------------------------------- level generation
function bfs(map, MW, MH, sx, sy, out) {
  const d = out || new Int16Array(MW * MH); d.fill(-1);
  const q = new Int32Array(MW * MH); let h = 0, t = 0; const s = sy * MW + sx;
  if (map[s] !== 0) return d;
  d[s] = 0; q[t++] = s;
  while (h < t) { const i = q[h++], v = d[i] + 1; const nb = [i - 1, i + 1, i - MW, i + MW]; for (const j of nb) if (map[j] === 0 && d[j] < 0) { d[j] = v; q[t++] = j; } }
  return d;
}
function genLevel(ci, salt = 0) {
  const C = CIRCLES[ci];
  for (let att = 0; att < 200; att++) {
    const rng = mulberry32(ci * 7919 + att * 131 + salt * 104729 + 17);
    const MW = 56, MH = 56, map = new Uint8Array(MW * MH).fill(1);
    const over = (a, b, m) => a.x - m < b.x + b.w && a.x + a.w + m > b.x && a.y - m < b.y + b.h && a.y + a.h + m > b.y;
    const boss = { x: 3 + ((rng() * (MW - 19)) | 0), y: 3 + ((rng() * (MH - 19)) | 0), w: 13, h: 13 };
    let start = null, best = -1;
    for (let i = 0; i < 50; i++) { const w = 6 + (rng() * 3 | 0), h = 6 + (rng() * 3 | 0), r = { x: 2 + (rng() * (MW - w - 4) | 0), y: 2 + (rng() * (MH - h - 4) | 0), w, h }; if (over(r, boss, 3)) continue; const d = Math.hypot(r.x - boss.x, r.y - boss.y); if (d > best) { best = d; start = r; } }
    if (!start) continue;
    const rooms = [start], want = 7 + Math.min(ci, 5);
    for (let i = 0; i < 600 && rooms.length < want; i++) { const w = 5 + (rng() * 7 | 0), h = 5 + (rng() * 7 | 0), r = { x: 2 + (rng() * (MW - w - 4) | 0), y: 2 + (rng() * (MH - h - 4) | 0), w, h }; if (over(r, boss, 3) || rooms.some(o => over(r, o, 2))) continue; rooms.push(r); }
    if (rooms.length < want - 1) continue;
    const cx = r => r.x + r.w / 2, cy = r => r.y + r.h / 2;
    const chain = [rooms[0]], left = rooms.slice(1);
    while (left.length) { const l = chain[chain.length - 1]; let bi = 0, bd = 1e9; left.forEach((r, i) => { const d = Math.hypot(cx(r) - cx(l), cy(r) - cy(l)); if (d < bd) { bd = d; bi = i; } }); chain.push(left.splice(bi, 1)[0]); }
    const carve = r => { for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) map[y * MW + x] = 0; };
    chain.forEach(carve); carve(boss);
    chain.forEach((r, i) => { if (i === 0 || r.w < 9 || r.h < 9) return; for (let y = r.y + 2; y < r.y + r.h - 2; y += 3) for (let x = r.x + 2; x < r.x + r.w - 2; x += 3) if (rng() < .45) map[y * MW + x] = 3; });
    [[3, 3], [9, 3], [3, 9], [9, 9]].forEach(([a, b]) => map[(boss.y + b) * MW + boss.x + a] = 4);
    const dig = (x, y) => { for (let oy = 0; oy < 2; oy++) for (let ox = 0; ox < 2; ox++) { const X = x + ox, Y = y + oy; if (X > 0 && Y > 0 && X < MW - 1 && Y < MH - 1) map[Y * MW + X] = 0; } };
    const corr = (a, b) => {
      let x = cx(a) | 0, y = cy(a) | 0; const tx = cx(b) | 0, ty = cy(b) | 0;
      if (rng() < .5) { while (x !== tx) { dig(x, y); x += Math.sign(tx - x); } while (y !== ty) { dig(x, y); y += Math.sign(ty - y); } }
      else { while (y !== ty) { dig(x, y); y += Math.sign(ty - y); } while (x !== tx) { dig(x, y); x += Math.sign(tx - x); } }
      dig(x, y);
    };
    for (let i = 0; i < chain.length - 1; i++) corr(chain[i], chain[i + 1]);
    for (let k = 0; k < 2; k++) { const a = chain[(rng() * chain.length) | 0], b = chain[(rng() * chain.length) | 0]; if (a !== b) corr(a, b); }
    corr(chain[chain.length - 1], boss);
    // the Seal: every opening into the arena becomes a gate
    const gates = [];
    for (let y = boss.y - 1; y <= boss.y + boss.h; y++) for (let x = boss.x - 1; x <= boss.x + boss.w; x++) {
      if (x >= boss.x && x < boss.x + boss.w && y >= boss.y && y < boss.y + boss.h) continue;
      const i = y * MW + x; if (map[i] === 0) { map[i] = 9; gates.push(i); }
    }
    if (!gates.length) continue;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = y * MW + x; if (map[i] === 1) { const h = (((x >> 2) * 73856093) ^ ((y >> 2) * 19349663)) >>> 0; map[i] = h % 3 === 0 ? 2 : 1; if (h % 13 === 0) map[i] = 3; } }
    for (let y = boss.y - 1; y <= boss.y + boss.h; y++) for (let x = boss.x - 1; x <= boss.x + boss.w; x++) { const i = y * MW + x; if (map[i] >= 1 && map[i] <= 3) map[i] = 4; }
    const openCell = r => { for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (map[y * MW + x] === 0) return [x, y]; return null; };
    const sc = openCell(start); if (!sc) continue;
    const reach = bfs(map, MW, MH, sc[0], sc[1]);
    if (!chain.every(r => { const c = openCell(r); return c && reach[c[1] * MW + c[0]] >= 0; })) continue;
    // every arena interior cell must be reachable once the seal opens
    const m2 = map.slice(); gates.forEach(i => m2[i] = 0);
    const r2 = bfs(m2, MW, MH, sc[0], sc[1]);
    if (r2[(boss.y + 6) * MW + boss.x + 6] < 0) continue;
    const L = { ci, C, MW, MH, map, rooms: chain, boss, gates, rng, art: circleArt(ci), enemies: [], projs: [], items: [], decor: [], parts: [], marks: [],
      explored: new Uint8Array(MW * MH), flow: new Int16Array(MW * MH).fill(-1), flowT: 0, gateOpen: false, bossActive: false, bossDead: false, t: 0, kills: 0, frags: 0, total: 0, summoned: 0 };
    populate(L);
    return L;
  }
  throw new Error('level generation failed');
}
function randCell(L, r, avoid) {
  for (let i = 0; i < 60; i++) {
    const x = r.x + 1 + L.rng() * (r.w - 2), y = r.y + 1 + L.rng() * (r.h - 2);
    if (L.map[(y | 0) * L.MW + (x | 0)] !== 0) continue;
    if (avoid && Math.hypot(x - avoid[0], y - avoid[1]) < avoid[2]) continue;
    return [(x | 0) + .5, (y | 0) + .5];
  }
  return null;
}
function populate(L) {
  const C = L.C, R = L.rooms, n = R.length, rng = L.rng, ci = L.ci;
  const s = R[0]; P.x = s.x + s.w / 2; P.y = s.y + s.h / 2;
  if (L.map[(P.y | 0) * L.MW + (P.x | 0)] !== 0) { const c = randCell(L, s); P.x = c[0]; P.y = c[1]; }
  const mid = R[R.length - 1]; P.a = Math.atan2(mid.y - P.y, mid.x - P.x);
  const miniRooms = [Math.max(1, Math.floor(n / 3)), Math.max(2, Math.floor(2 * n / 3))];
  if (miniRooms[1] >= n) miniRooms[1] = n - 1;
  miniRooms.forEach((ri, k) => { const r = R[ri], c = [r.x + r.w / 2 | 0, r.y + r.h / 2 | 0]; let p = L.map[c[1] * L.MW + c[0]] === 0 ? [c[0] + .5, c[1] + .5] : randCell(L, r); spawnEnemy(L, C.minis[k].kind, p[0], p[1], C.minis[k], 1, r, k); });
  const loreRooms = []; while (loreRooms.length < 3) { const ri = 1 + (rng() * (n - 1) | 0); if (!loreRooms.includes(ri) || loreRooms.length >= n - 1) loreRooms.push(ri); }
  loreRooms.forEach((ri, k) => { const p = randCell(L, R[ri]); if (p) L.items.push({ x: p[0], y: p[1], type: 'lore', id: ci + '-' + k, k }); });
  for (let i = 1; i < n; i++) {
    const r = R[i], cnt = 2 + Math.floor(ci / 2) + (rng() * 2 | 0) + (r.w * r.h > 70 ? 1 : 0);
    for (let k = 0; k < cnt; k++) { const p = randCell(L, r, [P.x, P.y, 7]); if (!p) continue; spawnEnemy(L, C.types[(rng() * C.types.length) | 0], p[0], p[1]); }
    const pk = 1 + (rng() * 2 | 0);
    for (let k = 0; k < pk; k++) { const p = randCell(L, r); if (p) L.items.push({ x: p[0], y: p[1], type: pickupType(rng) }); }
    if (rng() < .6) [[r.x + .7, r.y + .7], [r.x + r.w - .7, r.y + .7], [r.x + .7, r.y + r.h - .7], [r.x + r.w - .7, r.y + r.h - .7]].forEach(([x, y]) => { if (L.map[(y | 0) * L.MW + (x | 0)] === 0) L.decor.push({ x, y, type: 'brazier' }); });
    if (rng() < .5) { const p = randCell(L, r); if (p) L.decor.push({ x: p[0], y: p[1], type: 'bones' }); }
  }
  // starting room shrine
  L.decor.push({ x: s.x + .7, y: s.y + .7, type: 'brazier' }, { x: s.x + s.w - .7, y: s.y + .7, type: 'brazier' });
  const b = L.boss;
  [[1.5, 1.5], [11.5, 1.5], [1.5, 11.5], [11.5, 11.5]].forEach(([dx, dy], i) => { L.items.push({ x: b.x + dx, y: b.y + dy, type: i < 2 ? 'heart' : pickupType(rng, true) }); L.decor.push({ x: b.x + dx + (dx < 6 ? -1 : 1) * .6, y: b.y + dy, type: 'brazier' }); });
  [[6.5, .8], [.8, 6.5], [12.2, 6.5], [6.5, 12.2]].forEach(([dx, dy]) => L.decor.push({ x: b.x + dx, y: b.y + dy, type: 'statue' }));
  spawnEnemy(L, C.boss.kind, b.x + 6.5, b.y + 6.5, C.boss, 2, b);
  L.total = L.enemies.length; P.pitch = 0; P.z = 0; P.vz = 0;
  buildLight(L);
}
// baked light: warm pools around braziers and lore tablets (LS sub-cells per tile)
const LS = 4;
function buildLight(L) {
  const MW = L.MW, MH = L.MH, LW = MW * LS, N = LW * MH * LS, R = new Float32Array(N), Gc = new Float32Array(N), B = new Float32Array(N);
  const srcs = [];
  const ac = L.C.pal.acc, mx = Math.max(...ac), fc = ac.map(v => .25 + .75 * v / mx);
  L.decor.forEach(d => { if (d.type === 'brazier') srcs.push([d.x, d.y, 5.5, fc[0], fc[1], fc[2], 1.6]); });
  L.items.forEach(i => { if (i.type === 'lore') srcs.push([i.x, i.y, 3, 1.0, .85, .5, .7]); });
  for (const [sx, sy, rad, cr, cg, cb, k] of srcs) {
    const tx0 = Math.max(0, (sx - rad) | 0), tx1 = Math.min(MW - 1, (sx + rad) | 0), ty0 = Math.max(0, (sy - rad) | 0), ty1 = Math.min(MH - 1, (sy + rad) | 0);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      if (L.map[ty * MW + tx] !== 0 || !los(L, sx, sy, tx + .5, ty + .5)) continue;
      for (let j = 0; j < LS; j++) for (let i = 0; i < LS; i++) {
        const x = tx + (i + .5) / LS, y = ty + (j + .5) / LS, d = Math.hypot(x - sx, y - sy); if (d >= rad) continue;
        const f = (1 - d / rad) ** 2 * k, o = (ty * LS + j) * LW + tx * LS + i; R[o] += cr * f; Gc[o] += cg * f; B[o] += cb * f;
      }
    }
  }
  // one soft blur pass so tile-visibility edges don't step
  const blur = a => { const o = new Float32Array(N), H = MH * LS; for (let y = 1; y < H - 1; y++) for (let x = 1; x < LW - 1; x++) { const i = y * LW + x; o[i] = (a[i] * 4 + a[i - 1] + a[i + 1] + a[i - LW] + a[i + LW]) / 8; } return o; };
  L.light = { r: blur(R), g: blur(Gc), b: blur(B), LW, N };
}
function pickupType(rng, ammoOnly) {
  const opts = ammoOnly ? [] : ['heart', 'heart', 'heart'];
  if (PROF.w[1]) opts.push('ash', 'ash'); if (PROF.w[2]) opts.push('ember', 'ember'); if (PROF.w[3]) opts.push('star'); if (PROF.w[4]) opts.push('soul');
  if (!opts.length) opts.push('heart');
  return opts[(rng() * opts.length) | 0];
}
function spawnEnemy(L, type, x, y, B = null, tier = 0, room = null, idx = 0) {
  const A = ARCH[type] || ARCH.brute, ci = L.ci;
  const e = { x, y, type, A, B, tier, room, idx, anim: Math.random() * 3, cd: 1 + Math.random(), wind: 0, flash: 0, state: 'idle', see: false, losT: Math.random() * .3, r: A.r, z: A.z, scale: A.scale, dead: false, orbit: 1, orbitT: 2, ai: 0, spiralT: 0, spA: 0, spAcc: 0, chargeT: 0, wob: Math.random() * 6 };
  const hm = 1 + ci * .13, dm = 1 + ci * .09;
  if (tier) {
    e.hp = e.maxHp = B.hp * (SET.diff === 0 ? .8 : SET.diff === 2 ? 1.15 : 1); e.scale = B.scale; e.z = B.z || 0; e.r = .35 + B.scale * .15;
    e.frames = tier === 2 ? L.art.boss : L.art.minis[idx]; e.name = B.name; e.pdmg = (9 + ci * 1.4); e.cd = 1.2;
  } else {
    e.hp = e.maxHp = A.hp * hm; e.dm = dm; e.frames = L.art.enemy[type]; e.name = L.C.en[type];
  }
  L.enemies.push(e); return e;
}

// ---------------------------------------------------------------- world queries
function solidAt(L, x, y) { if (x < 0 || y < 0 || x >= L.MW || y >= L.MH) return true; return L.map[(y | 0) * L.MW + (x | 0)] !== 0; }
function blocked(L, x, y, r) { return solidAt(L, x - r, y - r) || solidAt(L, x + r, y - r) || solidAt(L, x - r, y + r) || solidAt(L, x + r, y + r); }
function tryMove(L, o, dx, dy, r) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / .15)); let hit = false;
  for (let i = 0; i < n; i++) { const sx = dx / n, sy = dy / n; if (!blocked(L, o.x + sx, o.y, r)) o.x += sx; else hit = true; if (!blocked(L, o.x, o.y + sy, r)) o.y += sy; else hit = true; }
  return hit;
}
function los(L, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.hypot(dx, dy) / .2); for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(L, x0 + dx * t, y0 + dy * t)) return false; } return true; }
function rayDist(L, ox, oy, ang) {
  const rdx = Math.cos(ang), rdy = Math.sin(ang); let mx = ox | 0, my = oy | 0;
  const ddx = Math.abs(1 / rdx), ddy = Math.abs(1 / rdy); let stx, sty, sdx, sdy;
  if (rdx < 0) { stx = -1; sdx = (ox - mx) * ddx; } else { stx = 1; sdx = (mx + 1 - ox) * ddx; }
  if (rdy < 0) { sty = -1; sdy = (oy - my) * ddy; } else { sty = 1; sdy = (my + 1 - oy) * ddy; }
  for (let s = 0; s < 120; s++) { let side; if (sdx < sdy) { sdx += ddx; mx += stx; side = 0; } else { sdy += ddy; my += sty; side = 1; } if (solidAt(L, mx, my)) return side ? sdy - ddy : sdx - ddx; }
  return 60;
}
const inRect = (r, x, y, m = 0) => x >= r.x + m && x < r.x + r.w - m && y >= r.y + m && y < r.y + r.h - m;

// ---------------------------------------------------------------- effects
function puff(L, x, y, col, n = 6, z = .4, spd = 1.5, life = .5, size = .25) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = Math.random() * spd; L.parts.push({ x, y, z: z + Math.random() * .2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: Math.random() * 1.5, life: life * (.6 + Math.random() * .6), img: ART.glow(col), scale: size * (.6 + Math.random() * .8), add: 1 }); }
}
function say(name, line, dur = 5.5) { if (!line) return; const el = $('say'); el.innerHTML = `<div class="sn">${name}</div><div class="sl">${line}</div>`; el.classList.add('show'); G.sayT = dur; }
function showMsg(t, dur = 2.5) { const el = $('msg'); el.textContent = t; el.style.opacity = 1; G.msgT = dur; }
function card(name, title, line) { const el = $('card'); el.innerHTML = `<div class="cn">${name}</div><div class="ct">${title}</div>${line ? `<div class="cl">${line}</div>` : ''}`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
function lorePanel(it) {
  const lo = CIRCLES[G.L.ci].lore[it.k]; const el = $('lore');
  el.innerHTML = `<div class="ls">${lo.src}</div><div class="lt">${lo.t}</div><div class="lh">Fragment recorded in the Codex</div>`;
  el.classList.add('show'); clearTimeout(lorePanel.t); lorePanel.t = setTimeout(() => el.classList.remove('show'), 10000);
}

// ---------------------------------------------------------------- player combat
function hurtPlayer(dmg) {
  if (P.iframe > 0 || P.god || G.state !== 'play') return;
  P.hp -= dmg * DIFF[SET.diff].dmg; P.iframe = .15; G.hurt = Math.min(1, (G.hurt || 0) + .5); G.shake = .25; sfx('hurt');
  if (P.hp <= 0) { P.hp = 0; die(); }
}
function damageEnemy(L, e, dmg) {
  if (e.dead) return;
  if (e.tier === 2 && !L.bossActive) return;
  e.hp -= dmg; e.flash = .08; sfx('ehit');
  if (e.state === 'idle') wake(L, e);
  if (e.hp <= 0) killEnemy(L, e);
}
function wake(L, e) {
  if (e.state !== 'idle') return; e.state = 'chase';
  if (e.tier === 1 && !e.announced) { e.announced = 1; card(e.B.name, e.B.title, ''); sfx('roar'); }
}
function killEnemy(L, e) {
  e.dead = true; L.kills++; sfx('die');
  puff(L, e.x, e.y, L.C.pal.acc, e.tier ? 40 : 10, .4, e.tier ? 4 : 2, .8, e.tier ? .5 : .3);
  L.decor.push({ x: e.x, y: e.y, type: 'remains', scale: e.tier ? 1.2 : .6 });
  P.ammo.soul = Math.min(AMMOMAX.soul, P.ammo.soul + (e.tier ? 6 : 1));
  if (PROF.pact) P.hp = Math.min(P.maxHp, P.hp + (e.tier ? 25 : 4));
  if (e.summoned) L.summoned--;
  if (!e.tier) {
    if (Math.random() < .28) L.items.push({ x: e.x, y: e.y, type: pickupType(Math.random) });
  } else if (e.tier === 1) {
    L.items.push({ x: e.x, y: e.y, type: 'heart' }, { x: e.x + .3, y: e.y, type: pickupType(Math.random, true) });
    showMsg(`${e.B.name} is unmade.`, 3);
    if (!L.enemies.some(o => o.tier === 1 && !o.dead)) openGate(L);
  } else {
    L.bossDead = true; L.bossActive = false; $('bossbar').classList.remove('show');
    card(e.B.name, 'is broken'); say(e.B.name, e.B.death);
    L.enemies.forEach(o => { if (!o.dead && o.summoned) { o.dead = true; puff(L, o.x, o.y, L.C.pal.acc, 8); } });
    L.projs.forEach(p => { if (p.from === 'e') p.dead = true; });
    L.items.push({ x: e.x, y: e.y, type: 'lock' });
    L.gates.forEach(i => L.map[i] = 0);
    sfx('gate');
  }
}
function openGate(L) {
  if (L.gateOpen) return; L.gateOpen = true; L.gates.forEach(i => L.map[i] = 0); sfx('gate'); G.shake = .6;
  showMsg(`The Seal of ${L.C.name} shatters. ${L.C.boss.name} awaits.`, 4);
}
function fireWeapon(L) {
  const W = WEAPONS[P.w];
  if (W.ammo) { const use = W.use || 1; if (P.ammo[W.ammo] < use) { sfx('empty'); P.cd = .3; autoSwitch(); return; } P.ammo[W.ammo] -= use; }
  P.cd = W.rate; P.kick = 1; P.muzzle = .07; G.flash = .25; sfx(W.snd);
  L.enemies.forEach(e => { if (e.state === 'idle' && !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 9) wake(L, e); });
  if (W.kind === 'hit') {
    for (let k = 0; k < W.pel; k++) {
      const ang = P.a + (Math.random() - .5) * 2 * W.spread, tp = Math.tan(aimPitch() + (Math.random() - .5) * 2 * W.spread);
      const wd = Math.min(rayDist(L, P.x, P.y, ang), flatLimit(tp)), dx = Math.cos(ang), dy = Math.sin(ang);
      let best = null, bd = wd;
      for (const e of L.enemies) { if (e.dead) continue; const sx = e.x - P.x, sy = e.y - P.y, dep = sx * dx + sy * dy; if (dep <= 0 || dep >= bd) continue; const lat = Math.abs(-sx * dy + sy * dx); if (lat < e.r + .08 && hitsHeight(e, eyeH() + tp * dep, .12)) { bd = dep; best = e; } }
      const hx = P.x + dx * (bd - .05), hy = P.y + dy * (bd - .05), hz = clamp(eyeH() + tp * (bd - .05), .02, WALLH - .02);
      if (best) { damageEnemy(L, best, W.dmg); puff(L, hx, hy, [255, 60, 40], 3, hz, 1, .3, .2); }
      else puff(L, hx, hy, W.col, 2, hz, .6, .25, .15);
    }
  } else if (W.kind === 'proj') {
    const pp = aimPitch(), cp = Math.cos(pp);
    L.projs.push({ x: P.x + Math.cos(P.a) * .3, y: P.y + Math.sin(P.a) * .3, vx: Math.cos(P.a) * 11 * cp, vy: Math.sin(P.a) * 11 * cp, z: eyeH() - .1, vz: Math.sin(pp) * 11, r: .15, from: 'p', dmg: W.dmg, aoe: W.aoe, life: 4, img: ART.glow(W.col), scale: .45 });
  } else if (W.kind === 'beam') {
    const tp = Math.tan(aimPitch()), wd = Math.min(rayDist(L, P.x, P.y, P.a), flatLimit(tp)), dx = Math.cos(P.a), dy = Math.sin(P.a);
    for (const e of L.enemies) { if (e.dead) continue; const sx = e.x - P.x, sy = e.y - P.y, dep = sx * dx + sy * dy; if (dep <= 0 || dep > wd) continue; if (Math.abs(-sx * dy + sy * dx) < e.r + .25 && hitsHeight(e, eyeH() + tp * dep, .3)) damageEnemy(L, e, W.dmg); }
    for (let d = .5; d < wd; d += .35) L.parts.push({ x: P.x + dx * d, y: P.y + dy * d, z: eyeH() - .08 + tp * d, vx: 0, vy: 0, vz: 0, life: .35, img: ART.glow(W.col), scale: .3, add: 1 });
    G.flash = .6;
  }
}
// 3D aim: the software renderer can't show steep pitch, so it aims within the range it draws
function aimPitch() { return (typeof GLR !== 'undefined' && GLR && !glFail) ? P.pitch : clamp(P.pitch, -.36, .36); }
// horizontal distance at which a ray from eye height (.5) meets the floor or ceiling
function flatLimit(tp) { return Math.abs(tp) < 1e-4 ? 1e9 : (tp < 0 ? eyeH() : WALLH - eyeH()) / Math.abs(tp); }
function hitsHeight(e, h, tol) { return h >= e.z - tol && h <= e.z + e.scale * .9 + tol; }
function autoSwitch() { for (let i = WEAPONS.length - 1; i >= 0; i--) if (PROF.w[i] && hasAmmo(i)) { P.w = i; return; } P.w = 0; }
function hasAmmo(i) { const W = WEAPONS[i]; return !W.ammo || P.ammo[W.ammo] >= (W.use || 1); }
function nova(L) {
  if (!PROF.nova || P.novaCd > 0) return;
  P.novaCd = 10; sfx('nova'); G.flash = 1; G.shake = .3;
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; L.projs.push({ x: P.x, y: P.y, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, z: .4, r: .25, from: 'p', dmg: 40, life: .9, img: ART.glow([255, 250, 220]), scale: .5, pierce: 1, hitSet: new Set() }); }
  L.projs.forEach(p => { if (p.from === 'e' && Math.hypot(p.x - P.x, p.y - P.y) < 3.5) { p.dead = true; puff(L, p.x, p.y, [255, 255, 255], 2); } });
}

// ---------------------------------------------------------------- enemy AI
function fireE(L, e, ang, spd, o = {}) {
  const col = e.tier ? (e.B.look.eye) : L.C.pal.proj;
  L.projs.push(Object.assign({ x: e.x + Math.cos(ang) * e.r, y: e.y + Math.sin(ang) * e.r, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, z: e.tier ? .5 + e.z : .45 + e.z, r: .14, from: 'e', dmg: e.tier ? e.pdmg : e.A.dmg * e.dm, life: 6, img: e.tier ? ART.glow(col) : L.art.eproj, scale: .32 }, o));
}
function updEnemy(L, e, dt) {
  e.flash = Math.max(0, e.flash - dt); e.anim += dt; e.cd -= dt;
  const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || .001;
  e.losT -= dt; if (e.losT <= 0) { e.losT = .2 + Math.random() * .15; e.see = d < 18 && los(L, e.x, e.y, P.x, P.y); }
  if (e.state === 'idle') { if (e.see && d < (e.tier ? 10 : 13)) wake(L, e); else return; }
  if (e.tier === 2 && !L.bossActive) return;
  if (e.tier) return updBoss(L, e, dt, dx, dy, d);
  const A = e.A, ps = DIFF[SET.diff].ps;
  if (e.wind > 0) {
    e.wind -= dt;
    if (e.wind <= 0) {
      if (A.melee) { if (d < A.range + .4) hurtPlayer(A.dmg * e.dm); if (A.slam && Math.random() < .5) { for (let i = 0; i < 10; i++) fireE(L, e, i / 10 * TAU, 3.5 * ps); } }
      else { const lead = d / (A.pspd * ps); const tx = P.x + (P.vx || 0) * lead * .5, ty = P.y + (P.vy || 0) * lead * .5; fireE(L, e, Math.atan2(ty - e.y, tx - e.x), A.pspd * ps); sfx('eshot'); }
    }
    return;
  }
  if (A.melee && d < A.range + .15 && e.cd <= 0) { e.wind = .38; e.cd = A.cd; return; }
  if (A.ranged && e.see && d < A.range && e.cd <= 0 && Math.random() < dt * 3) { e.wind = .42; e.cd = A.cd * (.8 + Math.random() * .6); return; }
  let mx = 0, my = 0;
  if (e.see && (d < 5 || A.fly)) { mx = dx / d; my = dy / d; if (A.ranged && d < 3.5) { mx = -mx * .7; my = -my * .7; } }
  else {
    const f = L.flow, MW = L.MW, cx = e.x | 0, cy = e.y | 0; let best = f[cy * MW + cx], bx = cx + .5, by = cy + .5; if (best < 0) best = 9999;
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [ox, oy] of nb) { const v = f[(cy + oy) * MW + cx + ox]; if (v >= 0 && v < best) { best = v; bx = cx + ox + .5; by = cy + oy + .5; } }
    mx = bx - e.x; my = by - e.y; const m = Math.hypot(mx, my) || 1; mx /= m; my /= m;
  }
  if (A.fly) { e.wob += dt * 3; mx += -dy / d * Math.sin(e.wob) * .8; my += dx / d * Math.sin(e.wob) * .8; e.z = A.z + Math.sin(e.wob * 1.3) * .1; }
  if (A.melee && d < A.range * .7) { mx = my = 0; }
  for (const o of L.enemies) { if (o === e || o.dead) continue; const ox = e.x - o.x, oy = e.y - o.y, od = ox * ox + oy * oy; if (od < .4 && od > 1e-4) { mx += ox / od * .06; my += oy / od * .06; } }
  const sp = A.spd * dt; tryMove(L, e, mx * sp, my * sp, e.r);
}
// Big bosses look wide but collide with a slimmer body, so they fit through doorways and slide off corners.
function moveR(e) { return Math.min(e.r, .42); }
// Walk downhill on the player flow field (8 directions, no corner cutting) up to n cells ahead.
function flowTarget(L, x, y, n, r = 0) {
  const f = L.flow, MW = L.MW, MH = L.MH; let cx = x | 0, cy = y | 0; const path = [];
  for (let k = 0; k < n; k++) {
    let best = f[cy * MW + cx]; if (best < 0) best = 9999; let nx = -1, ny = -1;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const tx = cx + ox, ty = cy + oy; if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) continue;
      if (ox && oy && (L.map[cy * MW + tx] !== 0 || L.map[ty * MW + cx] !== 0)) continue;
      const v = f[ty * MW + tx]; if (v >= 0 && v < best) { best = v; nx = tx; ny = ty; }
    }
    if (nx < 0) break; cx = nx; cy = ny; path.push([cx + .5, cy + .5]);
  }
  if (!path.length) return [cx + .5, cy + .5];
  // aim at the farthest path cell reachable in a straight line for this body size, so corners are walked around, not into
  for (let k = path.length - 1; k > 0; k--) if (clearLine(L, x, y, path[k][0], path[k][1], r)) return path[k];
  return path[0];
}
function clearLine(L, x0, y0, x1, y1, r) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .2); for (let i = 1; i <= n; i++) { const t = i / n; if (blocked(L, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r)) return false; } return true; }
// Move, and if the way is blocked try angled directions so the body slides around obstacles instead of freezing.
function steer(L, e, mx, my, step) {
  const r = moveR(e), ox = e.x, oy = e.y;
  tryMove(L, e, mx * step, my * step, r);
  if (Math.hypot(e.x - ox, e.y - oy) >= step * .5) return;
  // score detours by progress toward the goal, not raw distance, so a blocked boss never flip-flops away from it
  let best = (e.x - ox) * mx + (e.y - oy) * my, bx = e.x, by = e.y;
  for (const da of [.6, -.6, 1.2, -1.2, 1.9, -1.9]) {
    const c = Math.cos(da), sn = Math.sin(da), t = { x: ox, y: oy };
    tryMove(L, t, (mx * c - my * sn) * step, (mx * sn + my * c) * step, r);
    const sc = (t.x - ox) * mx + (t.y - oy) * my - Math.abs(da) * 1e-4; if (sc > best + 1e-5) { best = sc; bx = t.x; by = t.y; }
  }
  e.x = bx; e.y = by;
}
function updBoss(L, e, dt, dx, dy, d) {
  const B = e.B, ps = DIFF[SET.diff].ps, ph = e.hp < e.maxHp * .5 ? 2 : 1;
  if (ph === 2 && !e.p2) { e.p2 = 1; sfx('roar'); G.shake = .5; showMsg(`${B.name} rages.`, 2); }
  if (e.spiralT > 0) {
    e.spiralT -= dt; e.spAcc += dt; const arms = ph === 2 ? 3 : 2;
    while (e.spAcc > .075) { e.spAcc -= .075; e.spA += .41 * e.spDir; for (let k = 0; k < arms; k++) fireE(L, e, e.spA + k * TAU / arms, B.pspd * .7 * ps); }
  }
  if (e.chargeT > 0) {
    e.chargeT -= dt; const hit = tryMove(L, e, e.cvx * dt, e.cvy * dt, moveR(e));
    if (!e.chHit && d < e.r + .45) { e.chHit = 1; hurtPlayer(e.pdmg * 2); }
    if (hit) { e.chargeT = 0; G.shake = .4; sfx('boom'); for (let i = 0; i < 12; i++) fireE(L, e, i / 12 * TAU, B.pspd * .6 * ps); }
    return;
  }
  if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) bossAttack(L, e, e.next, ph); return; }
  const ang = Math.atan2(dy, dx), pref = e.type === 'wisp' ? 5.5 : 4.5;
  let mx, my;
  e.pathT = (e.pathT || 0) - dt;
  if (e.see && e.pathT <= 0) { const k = d > pref ? 1 : -.5; mx = Math.cos(ang) * k + Math.cos(ang + Math.PI / 2) * e.orbit * .8; my = Math.sin(ang) * k + Math.sin(ang + Math.PI / 2) * e.orbit * .8; }
  else {
    const t = flowTarget(L, e.x, e.y, 4, moveR(e)); mx = t[0] - e.x; my = t[1] - e.y; const m = Math.hypot(mx, my) || 1; mx /= m; my /= m;
  }
  e.orbitT -= dt; if (e.orbitT <= 0) { e.orbitT = 1.5 + Math.random() * 2.5; e.orbit = -e.orbit; }
  steer(L, e, mx, my, B.spd * dt);
  // stuck watchdog: if a second of walking moved us almost nowhere while still far from the player, path around instead of pushing at the wall
  e.chkT = (e.chkT || 0) - dt;
  if (e.chkT <= 0) { if (e.cx0 !== undefined && Math.hypot(e.x - e.cx0, e.y - e.cy0) < .45 && d > 2.5) e.pathT = 2.5; e.cx0 = e.x; e.cy0 = e.y; e.chkT = 1; }
  if (e.type === 'wisp') e.z = (B.z || 0) + Math.sin(e.anim * 2) * .1;
  if (e.cd <= 0 && (e.see || d < 7)) {
    const list = ph === 2 ? B.atk2 : B.atk; let pick = list[(Math.random() * list.length) | 0]; if (pick === e.last && list.length > 1) pick = list[(list.indexOf(pick) + 1) % list.length];
    e.next = e.last = pick; e.wind = ph === 2 ? .38 : .5;
    let cd = B.cd * (ph === 2 ? .68 : 1); if (B.final && e.hp < e.maxHp * .25) cd *= .7;
    e.cd = cd + e.wind;
  }
}
function bossAttack(L, e, name, ph) {
  const B = e.B, ps = DIFF[SET.diff].ps, sp = B.pspd * ps, ang = Math.atan2(P.y - e.y, P.x - e.x);
  sfx('eshot');
  switch (name) {
    case 'fan': { const n = ph === 2 ? 4 : 3; for (let i = -n; i <= n; i++) fireE(L, e, ang + i * .14, sp); break; }
    case 'ring': { const n = ph === 2 ? 26 : 18, o = Math.random(); for (let i = 0; i < n; i++) fireE(L, e, o + i / n * TAU, sp * .75); break; }
    case 'spiral': e.spiralT = ph === 2 ? 2.2 : 1.6; e.spA = ang; e.spDir = Math.random() < .5 ? 1 : -1; e.spAcc = 0; break;
    case 'charge': e.chargeT = .75; e.chHit = 0; { const s = B.spd * 3.5 + 6; e.cvx = Math.cos(ang) * s; e.cvy = Math.sin(ang) * s; } sfx('roar'); break;
    case 'summon': {
      const n = e.tier === 2 ? (ph === 2 ? 2 : 1) : 1, cap = e.tier === 2 ? 3 : 2;
      for (let i = 0; i < n && L.summoned < cap; i++) { const a = Math.random() * TAU, x = e.x + Math.cos(a) * 1.5, y = e.y + Math.sin(a) * 1.5; if (blocked(L, x, y, .3)) continue; const t = L.C.types[(Math.random() * L.C.types.length) | 0], m = spawnEnemy(L, t, x, y); m.state = 'chase'; m.summoned = 1; L.summoned++; puff(L, x, y, L.C.pal.acc, 10, .4, 2); }
      break;
    }
    case 'homing': { for (let i = -1; i <= 1; i++) fireE(L, e, ang + i * .7, 3.4 * ps, { homing: 1.6, life: 4.5, scale: .45, r: .18 }); break; }
    case 'mark': {
      const n = ph === 2 ? 5 : 3; sfx('mark');
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = i === 0 ? 0 : 1 + Math.random() * 2.5; L.marks.push({ x: P.x + Math.cos(a) * r + (P.vx || 0) * .5, y: P.y + Math.sin(a) * r + (P.vy || 0) * .5, t: 1.1 + i * .12, r: 1.2, dmg: e.pdmg * 1.6 }); }
      break;
    }
    case 'teleport': {
      const r = e.room || L.boss;
      for (let i = 0; i < 30; i++) { const x = r.x + 1 + Math.random() * (r.w - 2), y = r.y + 1 + Math.random() * (r.h - 2); if (blocked(L, x, y, e.r) || Math.hypot(x - P.x, y - P.y) < 3.5) continue; puff(L, e.x, e.y, B.look.eye, 16, .6, 3); e.x = x; e.y = y; puff(L, x, y, B.look.eye, 16, .6, 3); break; }
      e.cd = .5; e.wind = 0;
      const a2 = Math.atan2(P.y - e.y, P.x - e.x); for (let i = -2; i <= 2; i++) fireE(L, e, a2 + i * .16, sp);
      break;
    }
    case 'wall': {
      const px = -Math.sin(ang), py = Math.cos(ang), gap = (Math.random() * 9 | 0) - 4;
      for (let i = -6; i <= 6; i++) { if (i === gap || i === gap + 1) continue; L.projs.push({ x: e.x + px * i * .5, y: e.y + py * i * .5, vx: Math.cos(ang) * sp * .65, vy: Math.sin(ang) * sp * .65, z: .45, r: .16, from: 'e', dmg: e.pdmg, life: 6, img: ART.glow(B.look.eye), scale: .35 }); }
      break;
    }
    case 'nova': { const n = 40, g = Math.random() * n | 0; for (let i = 0; i < n; i++) { if (((i - g + n) % n) < 5) continue; fireE(L, e, i / n * TAU, sp * .55, { scale: .38 }); } break; }
  }
}

// ---------------------------------------------------------------- per-frame update
function update(dt) {
  const L = G.L; L.t += dt; G.t += dt;
  // --- player movement
  const fw = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), st = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0);
  P.a += mouseDX * SET.sens * .00045; mouseDX = 0;
  P.pitch = clamp(P.pitch - mouseDY * SET.sens * .00045, -1.5, 1.5); mouseDY = 0;
  if (K.PageUp) P.pitch = Math.min(1.5, P.pitch + 1.8 * dt); if (K.PageDown) P.pitch = Math.max(-1.5, P.pitch - 1.8 * dt); if (K.End) P.pitch = 0;
  if (K.Space && P.z <= 0 && P.vz <= 0) { P.vz = 4.6; sfx('dash'); }
  if (P.z > 0 || P.vz > 0) { P.vz -= 13 * dt; P.z += P.vz * dt; if (P.z <= 0) { P.z = 0; P.vz = 0; } }
  if (K.ArrowLeft) P.a -= 2.6 * dt; if (K.ArrowRight) P.a += 2.6 * dt;
  let mx = Math.cos(P.a) * fw - Math.sin(P.a) * st, my = Math.sin(P.a) * fw + Math.cos(P.a) * st; const ml = Math.hypot(mx, my);
  if (ml > 0) { mx /= ml; my /= ml; }
  const spd = 3.7; P.vx = mx * spd; P.vy = my * spd;
  P.dashCd -= dt; P.iframe -= dt;
  if ((K.ShiftLeft || K.ShiftRight) && PROF.dash && P.dashCd <= 0) {
    const dx = ml ? mx : Math.cos(P.a), dy = ml ? my : Math.sin(P.a); P.dvx = dx * 15; P.dvy = dy * 15; P.dashT = .17; P.dashCd = 1.1; P.iframe = .25; sfx('dash'); puff(L, P.x, P.y, [200, 220, 255], 6, .3, 1);
  }
  let vx = P.vx, vy = P.vy; if (P.dashT > 0) { P.dashT -= dt; vx = P.dvx; vy = P.dvy; }
  tryMove(L, P, vx * dt, vy * dt, .24);
  if (ml) { P.bobP += dt * 9; } P.bobY = SET.bob ? Math.sin(P.bobP) * (ml ? 2.2 : 0) * RH / 180 : 0;
  // --- weapons
  P.cd -= dt; P.kick = Math.max(0, P.kick - dt * 6); P.muzzle -= dt; P.novaCd -= dt;
  if (mouseDown && P.cd <= 0) fireWeapon(L);
  if (K.KeyQ) nova(L);
  // --- flow field
  L.flowT -= dt; if (L.flowT <= 0) { L.flowT = .35; bfs(L.map, L.MW, L.MH, P.x | 0, P.y | 0, L.flow); }
  // --- explore
  const pcx = P.x | 0, pcy = P.y | 0;
  for (let y = pcy - 4; y <= pcy + 4; y++) for (let x = pcx - 4; x <= pcx + 4; x++) if (x >= 0 && y >= 0 && x < L.MW && y < L.MH) L.explored[y * L.MW + x] = 1;
  // --- enemies
  for (const e of L.enemies) if (!e.dead) updEnemy(L, e, dt);
  if (L.enemies.length > 80) L.enemies = L.enemies.filter(e => !e.dead);
  // --- projectiles
  for (const p of L.projs) {
    if (p.dead) continue;
    if (p.homing) { const ta = Math.atan2(P.y - p.y, P.x - p.x); let ca = Math.atan2(p.vy, p.vx); ca += clamp(wrapA(ta - ca), -p.homing * dt, p.homing * dt); const s = Math.hypot(p.vx, p.vy); p.vx = Math.cos(ca) * s; p.vy = Math.sin(ca) * s; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.vz) p.z += p.vz * dt;
    if (solidAt(L, p.x, p.y) || p.life <= 0 || (p.vz && (p.z < 0 || p.z > WALLH))) { if (p.vz) p.z = clamp(p.z, .05, WALLH - .05); p.dead = true; if (p.aoe) explode(L, p); else puff(L, p.x - p.vx * dt, p.y - p.vy * dt, p.from === 'e' ? L.C.pal.proj : [255, 200, 120], 3, p.z, 1, .3, .18); continue; }
    if (p.from === 'e') { if (Math.hypot(p.x - P.x, p.y - P.y) < .26 + p.r && Math.abs(p.z - (P.z + .45)) < .55) { p.dead = true; hurtPlayer(p.dmg); } }
    else for (const e of L.enemies) {
      if (e.dead || (p.hitSet && p.hitSet.has(e))) continue;
      if (Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r && (!p.vz || hitsHeight(e, p.z, .25))) { if (p.aoe) { p.dead = true; explode(L, p); } else { damageEnemy(L, e, p.dmg); if (p.pierce) p.hitSet.add(e); else p.dead = true; } if (p.dead) break; }
    }
  }
  if (L.projs.length > 60) L.projs = L.projs.filter(p => !p.dead);
  // --- marks (telegraphed blasts)
  for (const m of L.marks) { m.t -= dt; if (m.t <= 0 && !m.done) { m.done = 1; puff(L, m.x, m.y, [255, 90, 40], 14, .1, 3, .6, .35); sfx('boom'); if (Math.hypot(P.x - m.x, P.y - m.y) < m.r && P.z < .25) hurtPlayer(m.dmg); } }
  L.marks = L.marks.filter(m => !m.done);
  // --- particles
  for (const p of L.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 3 * dt; if (p.z < 0) { p.z = 0; p.vz = 0; } }
  L.parts = L.parts.filter(p => p.life > 0); if (L.parts.length > 400) L.parts.splice(0, L.parts.length - 400);
  // --- items
  for (const it of L.items) {
    if (it.taken || Math.hypot(it.x - P.x, it.y - P.y) > .6) continue;
    if (pickup(L, it)) it.taken = true;
  }
  L.items = L.items.filter(i => !i.taken);
  // --- arena trigger
  if (L.gateOpen && !L.bossActive && !L.bossDead && inRect(L.boss, P.x, P.y, 1.2)) {
    L.bossActive = true; L.gates.forEach(i => L.map[i] = 9);
    const b = L.enemies.find(e => e.tier === 2); if (b) { b.state = 'chase'; b.cd = 2; }
    card(L.C.boss.name, L.C.boss.title); say(L.C.boss.name, L.C.boss.intro); sfx('roar'); G.shake = .8; $('bossbar').classList.add('show');
  }
  // timers
  G.flash = Math.max(0, G.flash - dt * 3); G.shake = Math.max(0, G.shake - dt); G.hurt = Math.max(0, (G.hurt || 0) - dt * 1.4);
  if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) $('msg').style.opacity = 0; }
  if (G.sayT > 0) { G.sayT -= dt; if (G.sayT <= 0) $('say').classList.remove('show'); }
}
function explode(L, p) {
  sfx('boom'); G.shake = .3; puff(L, p.x, p.y, [255, 180, 60], 26, .3, 4, .7, .45);
  for (const e of L.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < p.aoe) damageEnemy(L, e, p.dmg * (1 - d / p.aoe * .6)); }
}
function pickup(L, it) {
  const A = P.ammo;
  switch (it.type) {
    case 'heart': if (P.hp >= P.maxHp) return false; P.hp = Math.min(P.maxHp, P.hp + 25); showMsg('+25 vitality', 1.2); break;
    case 'ash': if (A.ash >= AMMOMAX.ash) return false; A.ash = Math.min(AMMOMAX.ash, A.ash + 8); showMsg('Brimstone ash', 1.2); break;
    case 'ember': if (A.ember >= AMMOMAX.ember) return false; A.ember = Math.min(AMMOMAX.ember, A.ember + 40); showMsg('Thorn embers', 1.2); break;
    case 'star': if (A.star >= AMMOMAX.star) return false; A.star = Math.min(AMMOMAX.star, A.star + 2); showMsg('Fallen stars', 1.2); break;
    case 'soul': if (A.soul >= AMMOMAX.soul) return false; A.soul = Math.min(AMMOMAX.soul, A.soul + 6); showMsg('Harvested souls', 1.2); break;
    case 'lore': PROF.codex[it.id] = 1; saveProf(); L.frags++; sfx('lore'); lorePanel(it); return true;
    case 'lock': sfx('lock'); circleComplete(); return true;
  }
  sfx('pick'); return true;
}

// ---------------------------------------------------------------- renderer
function collectSprites(L, add, isGL) {
  const A = L.art;
  const tt = G.t;
  for (const d of L.decor) {
    if (d.type === 'brazier') add(d, A.brazier[((tt * 6 + d.x) | 0) & 1], .65, 0, 1);
    else if (d.type === 'remains') add(d, A.remains, d.scale || .6, 0, 0);
    else if (d.type === 'bones') add(d, A.bones, .5, 0, 0);
    else if (d.type === 'statue') add(d, A.statue, 1.15, 0, 0);
  }
  for (const e of L.enemies) {
    if (e.dead) continue;
    const f = (e.wind > 0 || e.chargeT > 0 || e.spiralT > 0) ? 2 : (((e.anim * 4) | 0) & 1);
    add(e, e.frames[f], e.scale, e.z, e.flash > 0 ? 4 : 0);
    if (e.tier && (e.wind > 0 || e.spiralT > 0 || e.chargeT > 0)) add(e, ART.glow(e.B.look.eye), e.scale * 1.1, e.z, 3, .15);
  }
  for (const it of L.items) {
    const img = ART[it.type], bob = Math.sin(tt * 3 + it.x) * .05;
    if (it.type === 'lock') { add(it, ART.glow([255, 220, 120]), 1.4, -.2 + bob, 3); add(it, img, .6, .25 + bob, 1); }
    else if (it.type === 'lore') { add(it, ART.glow([255, 230, 160]), .7, .1 + bob, 3); add(it, img, .4, .15 + bob, 1); }
    else add(it, img, .3, .05 + bob, 1);
  }
  if (!isGL) for (const m of L.marks) { add(m, ART.mark, m.r * 1.4 * (1 + Math.max(0, m.t) * .2), -m.r * .55, 1); if (m.t < .4) add(m, ART.glow([255, 120, 40]), m.r, 0, 3); }
  for (const p of L.projs) if (!p.dead) add(p, p.img, p.scale, p.z - p.scale * .5, 3);
  for (const p of L.parts) add(p, p.img, p.scale * Math.min(1, p.life * 3), p.z, 3);
}
const SPRL = [];
let glFail = false;
function render(camOverride) {
  if (typeof GLR !== 'undefined' && GLR && !glFail) {
    try { GLR.draw(G.L, { title: G.state === 'title' || !!camOverride }); cv.style.background = 'transparent'; ctx.clearRect(0, 0, RW, RH); if (G.state !== 'title' && !camOverride) drawViewmodel(); return; }
    catch (err) { console.error('WebGL renderer failed, using software renderer', err); glFail = true; $('g').style.display = 'none'; cv.style.background = '#000'; }
  }
  const L = G.L, W = RW, H = RH, buf = BUF, map = L.map, MW = L.MW, MH = L.MH, A = L.art, T = A.tex;
  const fog = L.C.pal.fog, fr = fog[0], fg = fog[1], fb = fog[2];
  const fogD = L.C.fogD + G.flash * 2;
  const pa = P.a + (G.shake ? (Math.random() - .5) * G.shake * .05 : 0);
  const dx = Math.cos(pa), dy = Math.sin(pa), plx = -dy * FOVK, ply = dx * FOVK;
  const hz = ((H >> 1) + (camOverride || G.state === 'title' ? 0 : clamp(P.pitch, -.36, .36) * H) + (P.bobY || 0) + (G.shake ? (Math.random() - .5) * G.shake * 8 : 0)) | 0;
  const px = P.x, py = P.y, lb = G.flash * .25, EH = eyeH();
  const LM = L.light, LR = LM.r, LG = LM.g, LBl = LM.b, LLW = LM.LW, LN = LM.N, fk = 1 + Math.sin(G.t * 11) * .06 + Math.sin(G.t * 23.7) * .04;
  const lit = (x, y) => { if (x < 0 || y < 0) return -1; const i = ((y * LS) | 0) * LLW + ((x * LS) | 0); return i < LN ? i : -1; };
  // floor + ceiling
  const rx0 = dx - plx, ry0 = dy - ply, rx1 = dx + plx, ry1 = dy + ply, FT = A.floor, CT = A.ceil;
  for (let y = 0; y < H; y++) {
    const isF = y > hz, p = isF ? y - hz : hz - y, row = y * W;
    if (p === 0) { const c = 0xff000000 | (fb << 16) | (fg << 8) | fr; for (let x = 0; x < W; x++) buf[row + x] = c; continue; }
    const rd = (H * (isF ? EH : WALLH - EH)) / p, sx = rd * (rx1 - rx0) / W, sy = rd * (ry1 - ry0) / W;
    let fx = px + rd * rx0, fy = py + rd * ry0;
    let t = 1.1 - rd / fogD + lb; t = t < 0 ? 0 : t > 1 ? 1 : t; if (!isF) t *= .75;
    const tex = isF ? FT : CT, it = 1 - t, fR = fr * it, fG = fg * it, fB = fb * it, lmul = isF ? 1 : .55;
    for (let x = 0; x < W; x++) {
      const c = tex[(((fy * 64) | 0) & 63) * 64 + (((fx * 64) | 0) & 63)], li = lit(fx, fy);
      if (li < 0 || LR[li] < .01) buf[row + x] = 0xff000000 | ((((c >> 16) & 255) * t + fB) << 16) | ((((c >> 8) & 255) * t + fG) << 8) | ((c & 255) * t + fR);
      else { const lw = (.35 + .65 * t) * fk * lmul; let r = (c & 255) * (t + LR[li] * lw) + fR, g = ((c >> 8) & 255) * (t + LG[li] * lw) + fG, b = ((c >> 16) & 255) * (t + LBl[li] * lw) + fB; buf[row + x] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r); }
      fx += sx; fy += sy;
    }
  }
  // walls
  for (let x = 0; x < W; x++) {
    const cam = 2 * x / W - 1, rdx = dx + plx * cam, rdy = dy + ply * cam;
    let mx = px | 0, my = py | 0; const ddx = Math.abs(1 / rdx), ddy = Math.abs(1 / rdy);
    let stx, sty, sdx, sdy;
    if (rdx < 0) { stx = -1; sdx = (px - mx) * ddx; } else { stx = 1; sdx = (mx + 1 - px) * ddx; }
    if (rdy < 0) { sty = -1; sdy = (py - my) * ddy; } else { sty = 1; sdy = (my + 1 - py) * ddy; }
    let side = 0, tile = 1;
    for (let s = 0; s < 96; s++) { if (sdx < sdy) { sdx += ddx; mx += stx; side = 0; } else { sdy += ddy; my += sty; side = 1; } if (mx < 0 || my < 0 || mx >= MW || my >= MH) { tile = 1; break; } tile = map[my * MW + mx]; if (tile) break; }
    const pd = Math.max(.02, side === 0 ? sdx - ddx : sdy - ddy); ZB[x] = pd;
    let wx = side === 0 ? py + pd * rdy : px + pd * rdx; wx -= Math.floor(wx);
    let tx = (wx * 64) | 0; if (side === 0 && rdx > 0) tx = 63 - tx; if (side === 1 && rdy < 0) tx = 63 - tx;
    const lh = H / pd, y0 = (hz - (WALLH - EH) * lh) | 0, y1 = (hz + EH * lh) | 0, tex = T[tile] || T[1], step = 64 / lh, TB = 64 * WALLH - 12;
    const ys = y0 < 0 ? 0 : y0, ye = y1 >= H ? H - 1 : y1;
    let tp = (ys - hz + (WALLH - EH) * lh) * step;
    let t = 1.1 - pd / fogD + lb; t = t < 0 ? 0 : t > 1 ? 1 : t; if (side) t *= .8;
    if (tile === 9) t = Math.max(t, .7 + Math.sin(G.t * 4) * .15);
    const it = 1 - t, fR = fr * it, fG = fg * it, fB = fb * it, li = lit(px + rdx * (pd - .03), py + rdy * (pd - .03));
    const lw = (.35 + .65 * t) * fk * (side ? .8 : 1), kR = t + (li < 0 ? 0 : LR[li] * lw), kG = t + (li < 0 ? 0 : LG[li] * lw), kB = t + (li < 0 ? 0 : LBl[li] * lw);
    for (let y = ys; y <= ye; y++) { const c = tex[((tp | 0) & 63) * 64 + tx], ao = tp > TB ? 1 - (tp - TB) * .028 : tp < 4 ? .8 + tp * .05 : 1; tp += step; let r = (c & 255) * kR * ao + fR, g = ((c >> 8) & 255) * kG * ao + fG, b = ((c >> 16) & 255) * kB * ao + fB; buf[y * W + x] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r); }
  }
  // sprites
  const list = SPRL; list.length = 0;
  const add = (o, img, scale, z, flags, bias = 0) => { const sx = o.x - px, sy = o.y - py, dep = sx * dx + sy * dy + bias; if (dep < .12 || dep > 24) return; list.push({ dep, lat: -sx * dy + sy * dx, img, scale, z, emis: flags & 1, add: flags & 2, flash: flags & 4, li: lit(o.x, o.y) }); };
  collectSprites(L, add, false);
  list.sort((a, b) => b.dep - a.dep);
  const half = W / 2;
  for (const s of list) {
    const img = s.img, dep = s.dep, scrX = half * (1 + s.lat / (FOVK * dep)), unit = H / dep;
    const sh = unit * s.scale, sw = sh * img.w / img.h, left = scrX - sw / 2;
    const bottom = hz + unit * EH - s.z * unit, top = bottom - sh;
    const x0 = Math.max(0, left | 0), x1 = Math.min(W - 1, (scrX + sw / 2) | 0); if (x1 < 0 || x0 >= W) continue;
    const yA = Math.max(0, top | 0), yB = Math.min(H - 1, bottom | 0);
    let t = s.emis ? 1 : 1.1 - dep / fogD + lb; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const lw = s.emis || s.li < 0 ? 0 : (.35 + .65 * t) * fk, kR = t + (lw ? LR[s.li] * lw : 0), kG = t + (lw ? LG[s.li] * lw : 0), kB = t + (lw ? LBl[s.li] * lw : 0);
    const it = 1 - t, fR = fr * it, fG = fg * it, fB = fb * it, d = img.d, iw = img.w, ih = img.h, kx = iw / sw, ky = ih / sh;
    for (let x = x0; x <= x1; x++) {
      if (dep >= ZB[x]) continue; const tx = ((x - left) * kx) | 0; if (tx < 0 || tx >= iw) continue;
      for (let y = yA; y <= yB; y++) {
        const ty = ((y - top) * ky) | 0; if (ty < 0 || ty >= ih) continue;
        const c = d[ty * iw + tx], a = c >>> 24, o = y * W + x;
        if (s.add) { if (a < 6) continue; const k = a / 255, dc = buf[o]; const r = (dc & 255) + (c & 255) * k, g = ((dc >> 8) & 255) + ((c >> 8) & 255) * k, b = ((dc >> 16) & 255) + ((c >> 16) & 255) * k; buf[o] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r); continue; }
        if (a < 128) continue;
        if (s.flash) { buf[o] = 0xffe0f0ff; continue; }
        { const r = (c & 255) * kR + fR, g = ((c >> 8) & 255) * kG + fG, b = ((c >> 16) & 255) * kB + fB; buf[o] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r); }
      }
    }
  }
  ctx.putImageData(IMG, 0, 0);
  if (G.state === 'title' || camOverride) return;
  drawViewmodel();
}
function drawViewmodel() {
  const W = RW, H = RH;
  const vm = ART.vm[P.w], vw = W * .42, vh = vw * vm.h / vm.w;
  const bx = W * .64 - vw * .5 + Math.cos(P.bobP * .5) * (SET.bob ? W * .012 : 0), by = H - vh + Math.abs(Math.sin(P.bobP * .5)) * (SET.bob ? H * .02 : 0) + P.kick * H * .05 + H * .02;
  if (P.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; const g = ART.glow(WEAPONS[P.w].col); ctx.drawImage(g.cv, bx + vw * .53 - W * .08, by - W * .04, W * .16, W * .16); ctx.globalCompositeOperation = 'source-over'; }
  ctx.drawImage(vm.cv, bx, by, vw, vh);
  if (P.w === 0 || P.w === 3) { ctx.globalCompositeOperation = 'lighter'; const g = ART.glow(P.w === 0 ? [255, 120, 30] : [255, 210, 90]); const fl = 1 + Math.sin(G.t * 20) * .1; ctx.globalAlpha = .7; ctx.drawImage(g.cv, bx + vw * (P.w === 0 ? .52 : .53) - vw * .12 * fl, by + vh * (P.w === 0 ? .25 : .48) - vw * .12 * fl, vw * .24 * fl, vw * .24 * fl); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
}

// ---------------------------------------------------------------- HUD
const HC = {};
const setT = (id, v) => { if (HC[id] !== v) { HC[id] = v; $(id).textContent = v; } };
const setH = (id, v) => { if (HC[id] !== v) { HC[id] = v; $(id).innerHTML = v; } };
function hud() {
  const L = G.L;
  setT('hpn', Math.ceil(P.hp)); $('hpb').style.width = (P.hp / P.maxHp * 100) + '%';
  const W = WEAPONS[P.w]; setT('wn', `${P.w + 1} · ${W.name}`); setT('am', W.ammo ? `${P.ammo[W.ammo]}` : '∞');
  setH('wl', WEAPONS.map((w, i) => `<span class="${PROF.w[i] ? (i === P.w ? 'on' : 'has') : ''}">${i + 1}</span>`).join(''));
  setH('locks', ORD.map((_, i) => `<span class="${i < L.ci ? 'got' : i === L.ci ? 'cur' : ''}">✦</span>`).join(''));
  const ab = []; if (PROF.dash) ab.push(P.dashCd > 0 ? '<i>Dash</i>' : '<b>Dash</b> SHIFT'); if (PROF.nova) ab.push(P.novaCd > 0 ? `<i>Nova ${Math.ceil(P.novaCd)}</i>` : '<b>Nova</b> Q'); if (PROF.pact) ab.push('<b>Blood Pact</b>');
  setH('abil', ab.join(' · '));
  const minis = L.enemies.filter(e => e.tier === 1 && !e.dead).length;
  setT('obj', !L.gateOpen ? `Slay the Wardens of the Seal (${2 - minis}/2)` : !L.bossDead ? `The Seal is broken. Face ${L.C.boss.name}.` : `Claim the ${ORD[L.ci]} Lock.`);
  setT('circ', `${ORD[L.ci].toUpperCase()} CIRCLE · ${L.C.name.toUpperCase()}`);
  let bb = null;
  if (L.bossActive) bb = L.enemies.find(e => e.tier === 2 && !e.dead);
  else { let bd = 14; for (const e of L.enemies) if (e.tier === 1 && !e.dead && e.state !== 'idle') { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < bd) { bd = d; bb = e; } } }
  if (bb) { $('bossbar').classList.add('show'); setT('bbn', bb.name); $('bbf').style.width = (Math.max(0, bb.hp) / bb.maxHp * 100) + '%'; }
  else $('bossbar').classList.remove('show');
  $('vig').style.opacity = Math.min(1, (G.hurt || 0) + (P.hp < P.maxHp * .25 ? .25 + Math.sin(G.t * 5) * .1 : 0));
}
let mmMode = 1; const mm = $('mm'), mmc = mm.getContext('2d');
function minimap() {
  const L = G.L; mm.style.display = mmMode ? 'block' : 'none'; if (!mmMode) return;
  const big = mmMode === 2, S = big ? 6 : 3, R = big ? 28 : 18, sz = R * 2 * S;
  if (mm.width !== sz) { mm.width = mm.height = sz; } mm.className = big ? 'big' : '';
  mmc.fillStyle = 'rgba(0,0,0,.55)'; mmc.fillRect(0, 0, sz, sz);
  const pcx = P.x | 0, pcy = P.y | 0, acc = L.C.pal.acc;
  for (let y = -R; y < R; y++) for (let x = -R; x < R; x++) {
    const X = pcx + x, Y = pcy + y; if (X < 0 || Y < 0 || X >= L.MW || Y >= L.MH) continue; const i = Y * L.MW + X; if (!L.explored[i]) continue;
    const t = L.map[i]; mmc.fillStyle = t === 0 ? 'rgba(80,70,70,.7)' : t === 9 ? '#ff3020' : css(shc(acc, .45));
    if (t === 0 || t === 9 || neighborsOpen(L, X, Y)) mmc.fillRect((x + R) * S, (y + R) * S, S, S);
  }
  for (const it of L.items) { const x = it.x - pcx + R, y = it.y - pcy + R; if (!L.explored[(it.y | 0) * L.MW + (it.x | 0)]) continue; mmc.fillStyle = it.type === 'lore' ? '#ffe9a0' : it.type === 'lock' ? '#ffd25a' : '#9cf'; mmc.fillRect(x * S - 1, y * S - 1, 3, 3); }
  for (const e of L.enemies) { if (e.dead || !e.tier || !L.explored[(e.y | 0) * L.MW + (e.x | 0)]) continue; mmc.fillStyle = '#ff4040'; mmc.fillRect((e.x - pcx + R) * S - 2, (e.y - pcy + R) * S - 2, 5, 5); }
  const c = R * S; mmc.save(); mmc.translate(c + (P.x - pcx) * S, c + (P.y - pcy) * S); mmc.rotate(P.a); mmc.fillStyle = '#fff'; mmc.beginPath(); mmc.moveTo(6, 0); mmc.lineTo(-4, -4); mmc.lineTo(-4, 4); mmc.fill(); mmc.restore();
}
function neighborsOpen(L, x, y) { for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const X = x + ox, Y = y + oy; if (X >= 0 && Y >= 0 && X < L.MW && Y < L.MH && L.map[Y * L.MW + X] === 0) return true; } return false; }

// ---------------------------------------------------------------- flow / screens
const ov = $('ov');
function screen(html, cls = '') { ov.className = 'show ' + cls; ov.innerHTML = html; $('hud').style.display = 'none'; }
function hideScreen() { ov.className = ''; ov.innerHTML = ''; }
function lockPointer() { try { cv.requestPointerLock(); } catch (e) { } }
function unlockPointer() { if (document.pointerLockElement) document.exitPointerLock(); }
function setState(s) { G.state = s; }

function titleScreen() {
  setState('title'); unlockPointer(); stopDrone();
  G.L = genLevel(Math.min(PROF.ci, 8), 99); G.titleA = 0;
  const cont = PROF.started ? `<button data-a="continue">Continue · ${ORD[Math.min(PROF.ci, 8)]} Circle</button>` : '';
  const ends = ENDINGS.filter(x => PROF.endings[x.key]).length;
  screen(`<div class="title"><div class="logo">INFERNO</div><div class="logo2">THE NINTH LOCK</div>
  <div class="menu">${cont}<button data-a="new">${PROF.started ? 'Begin a New Descent' : 'Begin the Descent'}</button><button data-a="codex">Codex (${Object.keys(PROF.codex).length}/27)</button><button data-a="settings">Settings</button><button data-a="controls">Controls</button></div>
  ${ends ? `<div class="ends">Endings witnessed: ${ends}/${ENDINGS.length}</div>` : ''}
  <div class="disc">${SETTING_LINE}</div></div>`, 'clear');
}
function story(paras, btn, act, cls = '') {
  screen(`<div class="story ${cls}">${paras.map((p, i) => `<p style="animation-delay:${i * .9}s">${p}</p>`).join('')}<button data-a="${act}" style="animation-delay:${paras.length * .9}s">${btn}</button></div>`);
}
function newGame() { const keep = { codex: PROF.codex, endings: PROF.endings }; PROF = Object.assign(NEWPROF(), keep); PROF.started = 1; saveProf(); story(PROLOGUE, 'Descend', 'intro0', 'prologue'); }
function circleIntro(ci) {
  const C = CIRCLES[ci];
  screen(`<div class="story intro"><div class="num">${ORD[ci].toUpperCase()} CIRCLE</div><div class="cname">${C.name}</div><div class="csub">${C.sub}</div><p style="animation-delay:.6s">${C.epi}</p><button data-a="play" style="animation-delay:1.4s">Enter</button></div>`);
  startCircle(ci);
}
function startCircle(ci) {
  PROF.ci = ci; saveProf();
  G.L = genLevel(ci, (Math.random() * 1000) | 0);
  P.maxHp = PROF.maxHp; P.hp = P.maxHp; P.ammo = Object.assign({}, PROF.ammo); P.cd = .5; P.dashCd = 0; P.novaCd = 0; P.iframe = 0; P.dashT = 0;
  if (!PROF.w[P.w]) P.w = 0;
  G.hurt = 0; G.flash = 0; G.shake = 0; setState('ready');
}
function beginPlay() {
  $("say").classList.remove("show"); G.sayT = 0;
  hideScreen(); $('hud').style.display = 'block'; setState('play'); lockPointer(); drone(G.L.C.drone);
  showMsg(`${G.L.C.name}. Find and unmake the two Wardens of the Seal.`, 4);
}
function circleComplete() {
  const L = G.L, ci = L.ci, R = REWARDS[ci];
  if (ci === 8) return finale();
  const s = { 0: () => { PROF.w[1] = 1; }, 1: () => { PROF.dash = 1; }, 2: () => { PROF.maxHp += 25; }, 3: () => { PROF.w[2] = 1; }, 4: () => { PROF.nova = 1; }, 5: () => { PROF.w[3] = 1; }, 6: () => { PROF.pact = 1; }, 7: () => { PROF.w[4] = 1; } }; s[ci] && s[ci]();
  PROF.ammo = { ash: Math.max(P.ammo.ash, PROF.w[1] ? 20 : 0), ember: Math.max(P.ammo.ember, PROF.w[2] ? 100 : 0), star: Math.max(P.ammo.star, PROF.w[3] ? 6 : 0), soul: Math.max(P.ammo.soul, PROF.w[4] ? 12 : 0) };
  PROF.ci = ci + 1; saveProf();
  setState('story'); unlockPointer(); stopDrone();
  const mins = Math.floor(L.t / 60), secs = (L.t % 60 | 0).toString().padStart(2, '0');
  screen(`<div class="story done"><div class="num">THE ${ORD[ci].toUpperCase()} LOCK</div><div class="cname">is yours</div>
   <p style="animation-delay:.4s">${CIRCLES[ci].done}</p>
   <div class="reward" style="animation-delay:1.2s"><b>${R.name}</b><br>${R.desc}</div>
   <div class="stats" style="animation-delay:1.6s">Souls unmade ${L.kills} · Fragments ${L.frags}/3 · Time ${mins}:${secs}</div>
   <button data-a="next" style="animation-delay:2s">Descend to the ${ORD[ci + 1]} Circle</button></div>`);
}
function finale() {
  setState('story'); unlockPointer(); stopDrone();
  const L = G.L, found = Object.keys(PROF.codex).length;
  screen(`<div class="story final">${FINAL_SPEECH.map((p, i) => `<p style="animation-delay:${i * 1.1}s">${p}</p>`).join('')}
  ${found < 27 ? `<p class="dim" style="animation-delay:${FINAL_SPEECH.length * 1.1}s">(${found} of 27 fragments recovered. The truth you carry is incomplete. So, perhaps, is everyone's.)</p>` : ''}
  <div class="choices" style="animation-delay:${(FINAL_SPEECH.length + 1) * 1.1}s">${ENDINGS.map((e, i) => `<button data-a="end${i}">${e.choice}</button>`).join('')}</div></div>`);
}
function ending(i) {
  const E = ENDINGS[i]; PROF.endings[E.key] = 1; PROF.ci = 0; PROF.started = 0; saveProf();
  screen(`<div class="story ending"><div class="cname">${E.title}</div>${E.text.map((p, k) => `<p style="animation-delay:${.8 + k * 1.3}s">${p}</p>`).join('')}
  <p class="epi" style="animation-delay:${.8 + E.text.length * 1.3 + .6}s">${EPILOGUE}</p>
  <div class="credits" style="animation-delay:${.8 + E.text.length * 1.3 + 1.6}s">INFERNO: THE NINTH LOCK<br><span>${SETTING_LINE}</span><br>Endings witnessed ${ENDINGS.filter(x => PROF.endings[x.key]).length}/${ENDINGS.length}</div>
  <button data-a="title" style="animation-delay:${.8 + E.text.length * 1.3 + 2.4}s">Return</button></div>`);
}
function die() {
  setState('dead'); unlockPointer(); stopDrone();
  screen(`<div class="story dead"><div class="cname">You fall again.</div><p style="animation-delay:.5s">${['The dark is patient. It has had practice.', 'Heaven does not notice. Hell takes note.', 'Somewhere a page of the Record turns by itself.', 'Even this, you suspect, has happened before.'][(Math.random() * 4) | 0]}</p>
  <div class="menu" style="animation-delay:1s"><button data-a="retry">Rise and try again</button><button data-a="title">Abandon the descent</button></div></div>`);
}
function pause() {
  if (G.state !== 'play') return; setState('pause'); unlockPointer();
  screen(`<div class="pause"><div class="cname">Paused</div><div class="sub">${ORD[G.L.ci]} Circle · ${G.L.C.name}</div><div class="menu">
  <button data-a="resume">Resume</button><button data-a="codex">Codex</button><button data-a="settings">Settings</button><button data-a="controls">Controls</button><button data-a="retry">Restart Circle</button><button data-a="title">Quit to Title</button></div></div>`);
}
function codex(back) {
  let h = '<div class="codex"><div class="cname">Codex</div><div class="sub">Three accounts of one Fall. None of them agree.</div><div class="cl">';
  CIRCLES.forEach((C, ci) => {
    h += `<div class="cc"><div class="ch">${ORD[ci]} Circle · ${C.name}</div>`;
    C.lore.forEach((l, k) => { h += PROF.codex[ci + '-' + k] ? `<div class="ce"><b>${l.src}</b><br>${l.t}</div>` : `<div class="ce lk">— an unrecovered fragment —</div>`; });
    h += '</div>';
  });
  screen(h + `</div><button data-a="${back}">Back</button></div>`);
}
function settings(back) {
  const opt = (k, arr) => arr.map((n, i) => `<button class="opt ${SET[k] === i ? 'on' : ''}" data-a="set:${k}:${i}:${back}">${n}</button>`).join('');
  screen(`<div class="settings"><div class="cname">Settings</div>
  <div class="row"><label>Resolution</label>${opt('res', RES.map(r => r[0] + '×' + r[1]))}</div>
  <div class="row"><label>Difficulty</label>${opt('diff', DIFF.map(d => d.name))}</div>
  <div class="row"><label>Mouse sensitivity <span id="sv">${SET.sens}</span></label><input type="range" min="1" max="15" value="${SET.sens}" data-s="sens"></div>
  <div class="row"><label>Volume <span id="vv">${SET.vol}</span></label><input type="range" min="0" max="10" value="${SET.vol}" data-s="vol"></div>
  <div class="row"><label>View bob</label>${opt('bob', ['Off', 'On'])}</div>
  <div class="row"><label>FPS counter</label>${opt('fps', ['Off', 'On'])}</div>
  <p class="dim">Lower resolution is faster on old hardware. Difficulty changes take full effect on the next circle.</p>
  <button data-a="${back}">Back</button></div>`);
}
function controls(back) {
  screen(`<div class="settings"><div class="cname">Controls</div><table class="ctl">
  <tr><td>W A S D / Arrows</td><td>Move · turn</td></tr><tr><td>Mouse</td><td>Look around and up/down (click the screen to capture)</td></tr><tr><td>PgUp / PgDn · End</td><td>Look up / down · recentre view</td></tr>
  <tr><td>Left click</td><td>Fire</td></tr><tr><td>1 – 5 / Wheel</td><td>Change weapon</td></tr>
  <tr><td>Space</td><td>Jump (hop over boss shots and floor blasts)</td></tr><tr><td>Shift</td><td>Dash (after the Second Lock)</td></tr><tr><td>Q</td><td>Wrath Nova (after the Fifth Lock)</td></tr>
  <tr><td>Tab</td><td>Map: small / large / off</td></tr><tr><td>Esc / P</td><td>Pause</td></tr></table>
  <p class="dim">Each circle: find and slay its two Wardens to break the Seal, face the circle's lord in the arena beyond, then claim the Lock. Tablets of lore glow gold; they hold three accounts of your Fall.</p>
  <button data-a="${back}">Back</button></div>`);
}
const backTo = () => G.state === 'pause' ? 'pauseback' : 'title';

ov.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; auInit(); sfx('click');
  const a = b.dataset.a;
  if (a.startsWith('set:')) { const [, k, v, back] = a.split(':'); SET[k] = +v; saveSet(); if (k === 'res') setRes(); settings(back); return; }
  if (a.startsWith('end')) return ending(+a.slice(3));
  switch (a) {
    case 'new': if (PROF.started && !confirm('Begin a new descent? Your current progress will be lost (the Codex is kept).')) return; newGame(); break;
    case 'continue': circleIntro(Math.min(PROF.ci, 8)); break;
    case 'intro0': circleIntro(0); break;
    case 'play': beginPlay(); break;
    case 'next': circleIntro(PROF.ci); break;
    case 'retry': circleIntro(PROF.ci); break;
    case 'resume': hideScreen(); $('hud').style.display = 'block'; setState('play'); lockPointer(); break;
    case 'title': titleScreen(); break;
    case 'pauseback': G.state = 'play'; pause(); break;
    case 'codex': codex(backTo()); break;
    case 'settings': settings(backTo()); break;
    case 'controls': controls(backTo()); break;
  }
});
ov.addEventListener('input', ev => { const s = ev.target.dataset.s; if (!s) return; SET[s] = +ev.target.value; saveSet(); if (s === 'vol') { auVol(); $('vv').textContent = SET.vol; } else $('sv').textContent = SET.sens; });

// ---------------------------------------------------------------- input
addEventListener('keydown', e => {
  if (e.code === 'Space' && G.state === 'play') e.preventDefault();
  if (e.code === 'Tab') { e.preventDefault(); if (G.state === 'play') mmMode = (mmMode + 1) % 3; return; }
  K[e.code] = true;
  if (G.state === 'play') {
    if (/^Digit[1-5]$/.test(e.code)) { const i = +e.code.slice(5) - 1; if (PROF.w[i]) P.w = i; }
    if (e.code === 'KeyP') pause();
    if (DEBUG) debugKey(e.code);
  }
});
addEventListener('keyup', e => { K[e.code] = false; });
addEventListener('blur', () => { for (const k in K) K[k] = false; mouseDown = false; });
cv.addEventListener('mousedown', e => { auInit(); if (G.state === 'play') { if (!document.pointerLockElement) lockPointer(); else if (e.button === 0) mouseDown = true; } });
addEventListener('mouseup', e => { if (e.button === 0) mouseDown = false; });
addEventListener('mousemove', e => { if (document.pointerLockElement === cv) { mouseDX += e.movementX; mouseDY += e.movementY; } });
addEventListener('wheel', e => { if (G.state !== 'play') return; const dir = e.deltaY > 0 ? 1 : -1; for (let k = 1; k <= 5; k++) { const i = (P.w + dir * k + 50) % 5; if (PROF.w[i]) { P.w = i; break; } } });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && G.state === 'play') pause(); });
$('hud').addEventListener('mousedown', () => { if (G.state === 'play' && !document.pointerLockElement) lockPointer(); });

// ---------------------------------------------------------------- debug / test hooks (?debug)
function debugKey(c) {
  const L = G.L;
  if (c === 'F1') { P.god = !P.god; showMsg('god ' + P.god); }
  if (c === 'F2') L.enemies.forEach(e => { if (!e.dead && !e.tier) killEnemy(L, e); });
  if (c === 'F3') L.enemies.forEach(e => { if (!e.dead && e.tier === 1) killEnemy(L, e); });
  if (c === 'F4') { const b = L.boss; P.x = b.x + 6.5; P.y = b.y + 2.5; }
}
window.INF = { G, P, PROF: () => PROF, CIRCLES, killMinis: () => debugKey('F3'), toArena: () => debugKey('F4'), god: () => { P.god = 1; },
  killBoss: () => { const e = G.L.enemies.find(e => e.tier === 2 && !e.dead); if (e) { G.L.bossActive = true; killEnemy(G.L, e); } },
  jump: ci => { PROF.started = 1; PROF.w = [1, ci > 0, ci > 3, ci > 5, ci > 7].map(Number); PROF.dash = +(ci > 1); PROF.nova = +(ci > 4); PROF.pact = +(ci > 6); PROF.ammo = { ash: 30, ember: 150, star: 8, soul: 15 }; circleIntro(ci); beginPlay(); },
  step: (n = 60, dt = 1 / 60) => { for (let i = 0; i < n; i++) if (G.state === 'play') update(dt); } };

// ---------------------------------------------------------------- main loop
let last = performance.now(), fpsAcc = 0, fpsN = 0, mmT = 0;
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  try {
    if (G.state === 'play') { update(dt); hud(); mmT -= dt; if (mmT <= 0) { mmT = .1; minimap(); } }
    if (G.state === 'title' && G.L) { const s = G.L.rooms[0]; P.x = s.x + s.w / 2; P.y = s.y + s.h / 2; P.a += dt * .08; G.t += dt; P.bobY = 0; }
    if (G.L) render();
    fpsAcc += dt; fpsN++; if (fpsAcc > .5) { $('fps').textContent = SET.fps ? Math.round(fpsN / fpsAcc) + ' fps' : ''; fpsAcc = 0; fpsN = 0; }
  } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}
titleScreen();
requestAnimationFrame(frame);
