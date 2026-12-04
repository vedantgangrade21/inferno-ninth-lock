'use strict';
// gl.js — WebGL renderer with full free look (yaw + pitch to near-vertical).
// Draws the same grid world, baked light, fog and billboard sprites as the software
// raycaster in game.js, which stays as the fallback when WebGL is unavailable.
const GLR = (() => {
  const can = document.getElementById('g');
  let gl = null;
  try { gl = can.getContext('webgl', { antialias: false, alpha: false, depth: true }); } catch (e) { gl = null; }
  if (!gl) { can.style.display = 'none'; return null; }

  const SLOTS = 8, GATE = 4, FLOOR = 5, CEIL = 6, TANV = .5;
  function prog(vs, fs) {
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  const FOGFN = `
    uniform vec3 uFog; uniform float uFogD, uLb, uFk, uLMS; uniform vec3 uEye;
    float fogT(vec3 w) { return clamp(1.1 - length(w.xz - uEye.xz) / uFogD + uLb, 0.0, 1.0); }`;

  // ---------------------------------------------------------------- world shader
  const W = prog(`
    attribute vec3 aPos; attribute vec2 aUV; attribute float aTile; attribute vec3 aShade; attribute vec2 aLUV;
    uniform mat4 uMVP; varying vec3 vW; varying vec2 vUV, vLUV; varying float vTile; varying vec3 vShade;
    void main() { vW = aPos; vUV = aUV; vLUV = aLUV; vTile = aTile; vShade = aShade; gl_Position = uMVP * vec4(aPos, 1.0); }`, `
    precision mediump float;
    uniform sampler2D uAtlas, uLM; uniform float uGate, uWH; ${FOGFN}
    varying vec3 vW; varying vec2 vUV, vLUV; varying float vTile; varying vec3 vShade;
    void main() {
      vec2 f = clamp(fract(vUV), 0.002, 0.998);
      vec3 c = texture2D(uAtlas, vec2((vTile + f.x) / ${SLOTS}.0, f.y)).rgb;
      float t = fogT(vW) * vShade.x;
      if (abs(vTile - ${GATE}.0) < 0.5) t = max(t, uGate);
      vec3 L = texture2D(uLM, vLUV).rgb * uLMS;
      float lw = (0.35 + 0.65 * t) * uFk * vShade.y;
      float ao = 1.0;
      if (vShade.z > 0.5) { float v = vUV.y * 64.0, vb = uWH * 64.0 - 12.0; ao = v > vb ? 1.0 - (v - vb) * 0.028 : v < 4.0 ? 0.8 + v * 0.05 : 1.0; }
      gl_FragColor = vec4(min(c * (t + L * lw) * ao + uFog * (1.0 - t), 1.0), 1.0);
    }`);

  // ---------------------------------------------------------------- sprite shader
  const S = prog(`
    attribute vec2 aC; uniform mat4 uMVP; uniform vec3 uCen, uAx, uAy; varying vec2 vUV; varying vec3 vW;
    void main() { vec3 p = uCen + uAx * (aC.x - 0.5) + uAy * (aC.y - 0.5); vW = p; vUV = vec2(aC.x, 1.0 - aC.y); gl_Position = uMVP * vec4(p, 1.0); }`, `
    precision mediump float;
    uniform sampler2D uTex; uniform float uMode; uniform vec3 uLit; ${FOGFN}
    varying vec2 vUV; varying vec3 vW;
    void main() {
      vec4 c = texture2D(uTex, vUV);
      if (uMode > 2.5) { if (c.a < 0.025) discard; gl_FragColor = vec4(c.rgb * c.a, 1.0); return; }
      if (c.a < 0.5) discard;
      if (uMode > 1.5) { gl_FragColor = vec4(1.0, 0.94, 0.88, 1.0); return; }
      float t = uMode > 0.5 ? 1.0 : fogT(vW);
      float lw = uMode > 0.5 ? 0.0 : (0.35 + 0.65 * t) * uFk;
      gl_FragColor = vec4(min(c.rgb * (t + uLit * lw) + uFog * (1.0 - t), 1.0), 1.0);
    }`);

  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
  const wbuf = gl.createBuffer(); let wcount = 0;
  const WA = ['aPos', 'aUV', 'aTile', 'aShade', 'aLUV'].map(n => gl.getAttribLocation(W.p, n)), WSZ = [3, 2, 1, 3, 2];
  const SA = gl.getAttribLocation(S.p, 'aC');

  function mkTex(src, w, h, linear) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (src instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const f = linear ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  const sprTex = new WeakMap();
  const texOf = img => { let t = sprTex.get(img); if (!t) { t = mkTex(img.cv); sprTex.set(img, t); } return t; };
  // flat floor ring for telegraphed blasts (the 2D mark sprite is drawn in perspective)
  const ringCv = document.createElement('canvas'); ringCv.width = ringCv.height = 64;
  { const g = ringCv.getContext('2d'); g.strokeStyle = 'rgba(255,60,30,1)'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 29, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 19, 0, 7); g.stroke(); }
  const RING = { cv: ringCv };

  // ---------------------------------------------------------------- per-level resources
  let curL = null, atlas = null, lmTex = null, gateSig = '';
  function buildAtlas(L) {
    const T = L.art.tex, d = new Uint32Array(64 * SLOTS * 64);
    const put = (slot, src) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) d[y * 64 * SLOTS + slot * 64 + x] = src[y * 64 + x] | 0xff000000; };
    for (let i = 1; i <= 4; i++) put(i - 1, T[i] || T[1]); put(GATE, T[9] || T[1]); put(FLOOR, L.art.floor); put(CEIL, L.art.ceil);
    if (atlas) gl.deleteTexture(atlas); atlas = mkTex(new Uint8Array(d.buffer), 64 * SLOTS, 64, false);
  }
  function buildLM(L) {
    const M = L.light, H = M.N / M.LW, b = new Uint8Array(M.N * 4);
    for (let i = 0; i < M.N; i++) { b[i * 4] = Math.min(255, M.r[i] * 100); b[i * 4 + 1] = Math.min(255, M.g[i] * 100); b[i * 4 + 2] = Math.min(255, M.b[i] * 100); b[i * 4 + 3] = 255; }
    if (lmTex) gl.deleteTexture(lmTex); lmTex = mkTex(b, M.LW, H, true);
  }
  function buildMesh(L) {
    const MW = L.MW, MH = L.MH, map = L.map, v = [];
    const slot = t => t === 9 ? GATE : (t >= 1 && t <= 4 ? t - 1 : 0);
    // q: 4 corners [x,h,z, u,v, lx,lz] in order; emits two triangles
    const q = (c, tile, sh, lm, wall) => { for (const k of [0, 1, 2, 0, 2, 3]) { const p = c[k]; v.push(p[0], p[1], p[2], p[3], p[4], tile, sh, lm, wall, p[5] / MW, p[6] / MH); } };
    const sol = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH ? 1 : map[y * MW + x];
    const o = .125;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      if (map[y * MW + x] !== 0) continue;
      q([[x, 0, y, x, y, x, y], [x + 1, 0, y, x + 1, y, x + 1, y], [x + 1, 0, y + 1, x + 1, y + 1, x + 1, y + 1], [x, 0, y + 1, x, y + 1, x, y + 1]], FLOOR, 1, 1, 0);
      q([[x, WALLH, y, x, y, x, y], [x, WALLH, y + 1, x, y + 1, x, y + 1], [x + 1, WALLH, y + 1, x + 1, y + 1, x + 1, y + 1], [x + 1, WALLH, y, x + 1, y, x + 1, y]], CEIL, .75, .55, 0);
      let t; const Hh = WALLH;
      if ((t = sol(x + 1, y))) q([[x + 1, Hh, y, 0, 0, x + 1 - o, y], [x + 1, Hh, y + 1, 1, 0, x + 1 - o, y + 1], [x + 1, 0, y + 1, 1, Hh, x + 1 - o, y + 1], [x + 1, 0, y, 0, Hh, x + 1 - o, y]], slot(t), 1, 1, 1);
      if ((t = sol(x - 1, y))) q([[x, Hh, y + 1, 0, 0, x + o, y + 1], [x, Hh, y, 1, 0, x + o, y], [x, 0, y, 1, Hh, x + o, y], [x, 0, y + 1, 0, Hh, x + o, y + 1]], slot(t), 1, 1, 1);
      if ((t = sol(x, y + 1))) q([[x + 1, Hh, y + 1, 0, 0, x + 1, y + 1 - o], [x, Hh, y + 1, 1, 0, x, y + 1 - o], [x, 0, y + 1, 1, Hh, x, y + 1 - o], [x + 1, 0, y + 1, 0, Hh, x + 1, y + 1 - o]], slot(t), .8, .8, 1);
      if ((t = sol(x, y - 1))) q([[x, Hh, y, 0, 0, x, y + o], [x + 1, Hh, y, 1, 0, x + 1, y + o], [x + 1, 0, y, 1, Hh, x + 1, y + o], [x, 0, y, 0, Hh, x, y + o]], slot(t), .8, .8, 1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, wbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); wcount = v.length / 11;
  }

  // ---------------------------------------------------------------- matrices
  function camMVP(eye, yaw, pitch, aspect) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch), ca = Math.cos(yaw), sa = Math.sin(yaw);
    const f = [ca * cp, sp, sa * cp], x = [-sa, 0, ca];          // forward, right (world +y maps to GL +z)
    const z = [-f[0], -f[1], -f[2]], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
    const n = .04, fa = 60, fl = 1 / TANV;
    const Pm = [fl / aspect, 0, 0, 0, 0, fl, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0];
    const M = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += Pm[k * 4 + r] * V[c * 4 + k]; M[c * 4 + r] = s; }
    return { M, right: x, up: y, fwd: f };
  }

  // ---------------------------------------------------------------- draw
  const sprites = [];
  function draw(L, opts) {
    if (can.width !== RW || can.height !== RH) { can.width = RW; can.height = RH; }
    if (L !== curL) { curL = L; buildAtlas(L); buildLM(L); gateSig = ''; }
    const sig = L.gates.map(i => L.map[i]).join('');
    if (sig !== gateSig) { gateSig = sig; buildMesh(L); }
    const fog = L.C.pal.fog, fogD = L.C.fogD + G.flash * 2, lb = G.flash * .25, fk = 1 + Math.sin(G.t * 11) * .06 + Math.sin(G.t * 23.7) * .04;
    const shake = G.shake ? (Math.random() - .5) * G.shake : 0;
    const yaw = P.a + shake * .05, pitch = opts.title ? 0 : P.pitch + shake * .03;
    const eye = [P.x, (opts.title ? .5 : eyeH() + P.bobY / RH * .8) + shake * .04, P.y];
    const cam = camMVP(eye, yaw, pitch, RW / RH);

    gl.viewport(0, 0, RW, RH);
    gl.clearColor(fog[0] / 255, fog[1] / 255, fog[2] / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND); gl.depthMask(true);
    const common = u => { gl.uniform3f(u.uFog, fog[0] / 255, fog[1] / 255, fog[2] / 255); gl.uniform1f(u.uFogD, fogD); gl.uniform1f(u.uLb, lb); gl.uniform1f(u.uFk, fk); gl.uniform1f(u.uLMS, 2.55); gl.uniform3f(u.uEye, eye[0], eye[1], eye[2]); gl.uniformMatrix4fv(u.uMVP, false, cam.M); };

    // world
    gl.useProgram(W.p); common(W.u);
    gl.uniform1f(W.u.uGate, .7 + Math.sin(G.t * 4) * .15); gl.uniform1f(W.u.uWH, WALLH);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(W.u.uAtlas, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, lmTex); gl.uniform1i(W.u.uLM, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, wbuf);
    let off = 0; WA.forEach((a, i) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, WSZ[i], gl.FLOAT, false, 44, off); off += WSZ[i] * 4; });
    gl.drawArrays(gl.TRIANGLES, 0, wcount);
    WA.forEach(a => gl.disableVertexAttribArray(a));

    // sprites
    sprites.length = 0;
    const M = L.light, lit = (x, y) => { if (x < 0 || y < 0) return null; const i = ((y * LS) | 0) * M.LW + ((x * LS) | 0); return i < M.N ? [M.r[i], M.g[i], M.b[i]] : null; };
    const add = (o, img, scale, z, flags, bias = 0) => {
      const dx = o.x - eye[0], dy = o.y - eye[2]; const d2 = dx * dx + dy * dy; if (d2 > 26 * 26) return;
      let x = o.x, y = o.y; if (bias) { const d = Math.sqrt(d2) || 1; x += dx / d * bias; y += dy / d * bias; }
      sprites.push({ x, y, img, scale, z, flags, decal: 0 });
    };
    collectSprites(L, add, true);
    for (const m of L.marks) sprites.push({ x: m.x, y: m.y, img: RING, scale: m.r * 2 * (1 + Math.max(0, m.t) * .2), z: .015, flags: 1, decal: 1 });
    gl.useProgram(S.p); common(S.u);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(SA); gl.vertexAttribPointer(SA, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(S.u.uTex, 0);
    const R = cam.right, Up = cam.up;
    const drawOne = s => {
      const img = s.img, h = s.scale, w = h * (img.w || 1) / (img.h || 1);
      gl.bindTexture(gl.TEXTURE_2D, texOf(img));
      if (s.decal) { gl.uniform3f(S.u.uCen, s.x, s.z, s.y); gl.uniform3f(S.u.uAx, h, 0, 0); gl.uniform3f(S.u.uAy, 0, 0, -h); }
      else if (s.flags & 2) { gl.uniform3f(S.u.uCen, s.x, s.z + h / 2, s.y); gl.uniform3f(S.u.uAx, R[0] * w, R[1] * w, R[2] * w); gl.uniform3f(S.u.uAy, Up[0] * h, Up[1] * h, Up[2] * h); }
      else { gl.uniform3f(S.u.uCen, s.x, s.z + h / 2, s.y); gl.uniform3f(S.u.uAx, R[0] * w, 0, R[2] * w); gl.uniform3f(S.u.uAy, 0, h, 0); }
      const mode = s.flags & 2 ? 3 : s.flags & 4 ? 2 : s.flags & 1 ? 1 : 0;
      gl.uniform1f(S.u.uMode, mode);
      if (mode === 0) { const l = lit(s.x, s.y); gl.uniform3f(S.u.uLit, l ? l[0] : 0, l ? l[1] : 0, l ? l[2] : 0); }
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    for (const s of sprites) if (!(s.flags & 2)) drawOne(s);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    for (const s of sprites) if (s.flags & 2) drawOne(s);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disableVertexAttribArray(SA);
  }
  can.style.display = 'block';
  return { draw };
})();
