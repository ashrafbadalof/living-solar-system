// Builds the 3D world: paints textures, creates meshes, moves them to the right place
// for a given day, and renders the frame. app.js drives it.

const AU_U = 40;            // scene units per astronomical unit
const POW_NEAR = .55;       // distance = 40 · AU^0.55 squeezes the outer planets in; 1 = true scale
const FOV = 45;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const glog = (a, b, t) => Math.exp(lerp(Math.log(a), Math.log(b), t));
const hex3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const v3 = a => new THREE.Vector3(a[0], a[1], a[2]);
const lonlat = (lat, lon) => { const a = lat * DEG, o = lon * DEG; return [Math.cos(a) * Math.cos(o), Math.sin(a), -Math.cos(a) * Math.sin(o)]; };
// let the page paint between steps; a message is not slowed down in background tabs the way a timer is
const pause = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

const rest = () => new Promise(r => setTimeout(r, 24));

const world = {
  bodies: [], byId: {}, origin: [0, 0, 0], jd: jdOf(Date.now()), exp: POW_NEAR, trueness: 0,
  show: { orbits: true, moons: true, belts: true, small: true, craft: true, figures: false, zones: false }, group: '', sel: '', scale: 1, time: 0,
  sunlife: { R: 1, L: 1, tint: [1, .9, .8], mono: 0, dry: 0 },   // the Sun as it is today
  hole: { on: true, atSun: false, mass: 4.3, disk: 1, diskGoal: 1, bend: 1, bendGoal: 1, S: [0, 0, 0], rs: 3.39 },
};

let gl3, cam, scene, tri, triScene, triCam, RT = {}, M = {}, U, small = false, lite = false;   // small: phones and tablets. lite: a phone that could not cope with that
const cv = document.getElementById('c');

function mat(vs, fs, uniforms, opt) {
  if (fs.includes('sampler3D')) uniforms.tN = U.noise;
  return new THREE.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms }, opt));
}
// tileable gradient noise, 16 cells across, 8 samples per cell
function noiseTex() {
  const N = 128, C = 16, S = N / C, g = new Float32Array(C * C * C * 3), out = new Uint16Array(N * N * N); let s = 12345;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647 * 2 - 1;
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  const w = [], half = THREE.DataUtils.toHalfFloat; for (let i = 0; i < S; i++) { const f = (i + .5) / S; w.push([f, f * f * f * (f * (f * 6 - 15) + 10)]); }
  const at = (x, y, z, fx, fy, fz) => { const i = ((z % C) * C * C + (y % C) * C + x % C) * 3; return g[i] * fx + g[i + 1] * fy + g[i + 2] * fz; };
  let k = 0;
  for (let z = 0; z < N; z++) { const c = z / S | 0, [fz, uz] = w[z % S]; for (let y = 0; y < N; y++) { const b = y / S | 0, [fy, uy] = w[y % S]; for (let x = 0; x < N; x++) {
    const a = x / S | 0, [fx, ux] = w[x % S], X = fx - 1, Y = fy - 1, Z = fz - 1;
    const p = lerp(lerp(lerp(at(a, b, c, fx, fy, fz), at(a + 1, b, c, X, fy, fz), ux), lerp(at(a, b + 1, c, fx, Y, fz), at(a + 1, b + 1, c, X, Y, fz), ux), uy), lerp(lerp(at(a, b, c + 1, fx, fy, Z), at(a + 1, b, c + 1, X, fy, Z), ux), lerp(at(a, b + 1, c + 1, fx, Y, Z), at(a + 1, b + 1, c + 1, X, Y, Z), ux), uy), uz);
    out[k++] = half(p * 1.45);
  } } }
  const t = new THREE.Data3DTexture(out, N, N, N); t.format = THREE.RedFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 2; t.needsUpdate = true; return t;
}
// add light without touching alpha, so stars behind stay hidden only by solid things
const ADD = () => ({ transparent: true, depthWrite: false, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
const OVER = () => ({ transparent: true, depthWrite: false, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });

function pass(m, target, face) {
  tri.material = m;
  gl3.setRenderTarget(target || null, face || 0);
  gl3.render(triScene, triCam);
}

function initGL() {
  world.planets = [];
  gl3 = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl3.capabilities.isWebGL2) throw new Error('WebGL 2 is not available');
  gl3.setPixelRatio(1); gl3.setClearColor(0, 0);
  small = lite || Math.min(screen.width, screen.height) < 700 || matchMedia('(hover: none) and (pointer: coarse)').matches || gl3.capabilities.maxTextureSize < 8192;
  cam = new THREE.PerspectiveCamera(FOV, 1, .1, 1e5);
  scene = new THREE.Scene(); scene.matrixAutoUpdate = false;
  triScene = new THREE.Scene(); triCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  tri = new THREE.Mesh(g); tri.frustumCulled = false; triScene.add(tri);
  U = { noise: { value: noiseTex() }, sunCol: { value: new THREE.Vector3(1, .96, .9) }, dry: { value: 0 }, clip: { value: new THREE.Vector4(0, 0, 0, -1) }, px: { value: .001 }, time: { value: 0 }, fill: { value: 0 }, moon: { value: new THREE.Vector3(0, 0, 99) } };
}

// ---------- texture painting ----------
const painters = {};
function painter(type) {
  if (painters[type]) return painters[type];
  const m = painters[type] = mat(FULL_VS, type === 'SKY' ? SKY_FS : BAKE_HEAD + BAKE[type], {}, { depthTest: false, depthWrite: false });
  m.ok = compiled(m, true); return m;
}
// start compiling in the background; resolves when the graphics driver is done
function compiled(m, toTexture) {
  const s = new THREE.Scene(), o = new THREE.Mesh(tri.geometry, m); s.add(o); gl3.setRenderTarget(toTexture ? RT.any || (RT.any = new THREE.WebGLRenderTarget(4, 4)) : null);
  const p = gl3.compileAsync(s, triCam); gl3.setRenderTarget(null); return p;
}
// live: painting while the visitor is flying around, so never block and never leave the renderer half set
async function bake(type, uniforms, w, h, strips, live) {
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8 });
  const m = painter(type); await m.ok; Object.assign(m.uniforms, uniforms); m.uniformsNeedUpdate = true;
  rt.scissorTest = true; rt.texture.rt = rt;
  const buf = new Uint8Array(4);
  for (let i = 0; i < strips; i++) {
    rt.scissor.set(0, Math.floor(h * i / strips), w, Math.ceil(h / strips) + 1);
    rt.texture.generateMipmaps = i === strips - 1;
    gl3.autoClear = false; pass(m, rt); gl3.autoClear = true;
    if (live) { gl3.setRenderTarget(null); await rest(); continue; }
    gl3.readRenderTargetPixels(rt, 0, 0, 1, 1, buf);   // wait for the GPU so progress is real
    await pause();
  }
  return rt.texture;
}

function lutTex(stops) {
  const d = new Uint8Array(1024), s = stops.map(([l, c]) => [l, hex3(c)]);
  for (let i = 0; i < 256; i++) {
    const l = i / 255 * 180 - 90; let k = 0; while (k < s.length - 2 && s[k + 1][0] < l) k++;
    let t = clamp((l - s[k][0]) / (s[k + 1][0] - s[k][0]), 0, 1); t = t * t * (3 - 2 * t);
    for (let j = 0; j < 3; j++) d[i * 4 + j] = 255 * lerp(s[k][1][j], s[k + 1][1][j], t);
    d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, 256, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ring brightness and opacity by radius, 1 to 2.5 planet radii
function ringTex(kind) {
  const N = 2048, d = new Uint8Array(N * 4); let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const oct = n => { const a = Array.from({ length: n + 2 }, rnd); return x => { const p = x * n, i = Math.floor(p), f = p - i; return lerp(a[i], a[i + 1], f * f * (3 - 2 * f)); }; };
  const n1 = oct(60), n2 = oct(190), n3 = oct(620), n4 = oct(1500);
  const box = (r, a, b, s) => clamp((r - a) / s + .5, 0, 1) * clamp((b - r) / s + .5, 0, 1);
  for (let i = 0; i < N; i++) {
    const x = i / (N - 1), r = 1 + x * 1.5, n = n1(x) * .4 + n2(x) * .3 + n3(x) * .2 + n4(x) * .1; let a = 0, c = [.8, .72, .6];
    if (kind === 'saturn') {
      const D = box(r, 1.11, 1.236, .01), C = box(r, 1.239, 1.526, .004), B = box(r, 1.526, 1.951, .004), K = box(r, 1.951, 2.027, .003), A = box(r, 2.027, 2.269, .003);
      a = D * .05 * n + C * (.07 + .22 * n * n + (n2(x) > .8 ? .12 : 0)) + B * clamp(.62 + .28 * clamp((r - 1.6) * 6, 0, 1) + (n - .5) * .5, .3, .97) + K * (.05 + .16 * n) + A * (.60 + (n - .5) * .22);
      a *= 1 - .95 * box(r, 2.211, 2.2175, .0015); a *= 1 - .8 * box(r, 2.2635, 2.2655, .001);
      a += .32 * box(r, 2.3235, 2.3275, .002);
      const w = B * 1 + A * .86 + K * .7 + C * .62 + D * .5 + .2;
      c = [.93, .84, .69].map((v, j) => clamp(v * clamp(w, .5, 1.05) * (.80 + n * .34) + (A ? [-.02, 0, .035][j] : 0), 0, 1));
    } else if (kind === 'haumea') { a = .55 * box(r, 1.94, 2, .01); c = [.72, .7, .68]; } else {
      for (const [q, w, o] of [[1.637, .003, .2], [1.652, .003, .2], [1.666, .003, .2], [1.75, .004, .35], [1.786, .004, .35], [1.834, .003, .25], [1.863, .003, .3], [1.89, .003, .35], [2.001, .008, .6]]) a += o * box(r, q - w / 2, q + w / 2, .0015);
      c = [.52, .54, .56];
    }
    d[i * 4] = 255 * c[0]; d[i * 4 + 1] = 255 * c[1]; d[i * 4 + 2] = 255 * c[2]; d[i * 4 + 3] = 255 * clamp(a, 0, 1);
  }
  const t = new THREE.DataTexture(d, N, 1); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// ---------- Earth's land, from the public world outline loaded in index.html ----------
function drawEarth() {
  const W = 2048, H = 1024, k = document.createElement('canvas'); k.width = W; k.height = H;
  const x = k.getContext('2d', { willReadFrequently: false }); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 1.1; x.lineJoin = 'round';
  const px = (lon, lat) => [(lon + 180) / 360 * W, (90 - lat) / 180 * H];
  const poly = pts => { x.beginPath(); pts.forEach((p, i) => { const q = px(p[0], p[1]); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.closePath(); x.fill(); x.stroke(); };
  const un = (s, o, sc) => { let a = o[0], b = o[1]; const r = []; for (let i = 0; i < s.length; i += 2) { let u = s.charCodeAt(i) - 64, v = s.charCodeAt(i + 1) - 64; u = (u >> 1) ^ -(u & 1); v = (v >> 1) ^ -(v & 1); a += u; b += v; r.push([a / sc, b / sc]); } return r; };
  const g = window.WORLD_OUTLINE;
  if (g) for (const f of g.features) {
    const c = f.geometry.coordinates, o = f.geometry.encodeOffsets, sc = g.UTF8Scale || 1024, one = (ring, off) => ring && ring.length && poly(typeof ring === 'string' ? un(ring, off, sc) : ring);
    if (f.geometry.type === 'Polygon') one(c[0], o && o[0]); else c.forEach((p, i) => one(p[0], o && o[i][0]));
  }
  poly([[-180, -90], [-180, -78], [-165, -78], [-150, -77], [-135, -74.5], [-115, -74], [-100, -72.5], [-85, -73], [-75, -71], [-68, -67.5], [-62, -64.5], [-57, -63.3], [-60, -66], [-62, -70], [-61, -74], [-50, -78], [-36, -78.5], [-25, -75], [-12, -71.5], [0, -70], [15, -69.5], [33, -69], [50, -66.8], [60, -67.5], [70, -69.5], [80, -67.5], [95, -66.5], [115, -66.6], [135, -66.3], [150, -68.5], [165, -71], [170, -74], [165, -78], [180, -78], [180, -90]]);
  x.fillStyle = '#000';
  for (const [lat, lon, a, b, t] of [[42, 51, 1.6, 4.6, .15], [47.7, -87.5, 3.4, .9, 0], [43.8, -87, .8, 2.3, 0], [44.8, -82.3, 1.3, 1.5, 0], [42.2, -81.2, 2, .4, -.3], [43.7, -77.8, 1.4, .35, 0], [-1, 33, 1.4, 1.3, 0], [-6.2, 29.6, .3, 2.8, .1], [-12, 34.5, .3, 2.5, 0], [53.5, 108, .5, 2.6, .7], [66, -121, 1.7, .7, 0], [61.7, -114, 2.2, .5, .3], [61, 31.5, .8, .8, 0]]) { const q = px(lon, lat); x.beginPath(); x.ellipse(q[0], q[1], a * W / 360, b * H / 180, t, 0, 7); x.fill(); }
  const tex = (el, f) => { const t = new THREE.CanvasTexture(el); t.wrapS = THREE.RepeatWrapping; t.minFilter = f || THREE.LinearFilter; t.generateMipmaps = false; return t; };
  const blur = document.createElement('canvas'); blur.width = 256; blur.height = 128; const b = blur.getContext('2d'); b.imageSmoothingQuality = 'high'; b.drawImage(k, 0, 0, 256, 128); b.globalAlpha = .25; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) b.drawImage(blur, i, j);
  const ct = document.createElement('canvas'); ct.width = W; ct.height = H; const y = ct.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, W, H); y.globalCompositeOperation = 'lighter';
  const glow = (lat, lon, r, a) => { const q = px(lon, lat), sx = 1 / Math.max(.3, Math.cos(lat * DEG)); y.save(); y.translate(q[0], q[1]); y.scale(sx, 1); const h = y.createRadialGradient(0, 0, 0, 0, 0, r); h.addColorStop(0, `rgba(255,255,255,${a})`); h.addColorStop(.25, `rgba(255,255,255,${a * .35})`); h.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = h; y.fillRect(-r, -r, 2 * r, 2 * r); y.restore(); };
  for (const [lat, lon, s] of CITIES) { glow(lat, lon, 5 + s * 5, s * .95); glow(lat, lon, 26, s * .20); }
  for (const [lat, lon, r, a] of [[40, -80, 60, .22], [35, -87, 60, .15], [50, 8, 60, .28], [45, 11, 30, .2], [51, 24, 60, .12], [27, 79, 60, .3], [15, 77, 45, .22], [32, 117, 60, .3], [36, 137, 26, .25], [-7, 110, 22, .2], [30.5, 31, 14, .3], [-23, -47, 34, .16], [55, 38, 40, .12], [38, 32, 30, .12], [8, 6, 26, .13], [32, -97, 36, .14]]) glow(lat, lon, r, a);
  return { land: tex(k), soft: tex(blur), city: tex(ct) };
}

function bakeUniforms(t) {
  const u = {
    uB: { value: Array.from({ length: 18 }, () => new THREE.Vector4(0, 0, 0, 1)) }, uW: { value: new Array(18).fill(0) }, uN: { value: 0 },
    uRay: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uC: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, uP: { value: new THREE.Vector4() },
  };
  (t.blobs || []).forEach(([la, lo, r, w], i) => { u.uB.value[i].set(...lonlat(la, lo), r); u.uW.value[i] = w; u.uN.value = i + 1; });
  (t.rays || []).forEach(([la, lo, r], i) => u.uRay.value[i].set(...lonlat(la, lo), r));
  (t.c || []).forEach((c, i) => u.uC.value[i].set(...hex3(c)));
  if (t.p) u.uP.value.set(...t.p);
  if (t.type === 'GAS') {
    u.tLut = { value: lutTex(t.lut) }; u.uG = { value: new THREE.Vector4(...t.g) }; u.uHex = { value: t.hex || 0 };
    u.uSp = { value: Array.from({ length: 9 }, () => new THREE.Vector4()) }; u.uSc = { value: Array.from({ length: 9 }, () => new THREE.Vector4()) };
    t.spots.forEach(([la, lo, w, h, c, k], i) => { u.uSp.value[i].set(lo * DEG, la * DEG, w * DEG, h * DEG); u.uSc.value[i].set(...hex3(c), k); });
  }
  return u;
}

const EARTH_T = {
  type: 'EARTH',
  // deserts (+) and rainforests (−), then Greenland's ice in the last slot
  blobs: [[23, -5, .3, 1.3], [23, 15, .3, 1.3], [22, 30, .22, 1.3], [22, 46, .24, 1.3], [32, 57, .18, .9], [42, 62, .2, .8], [40, 88, .22, 1.1], [43, 105, .16, .9], [-25, 128, .3, 1.15], [-24, 18, .17, 1], [34, -112, .2, .85], [-24, -69, .1, 1.2], [-45, -69, .14, .7], [-4, -62, .3, -1.4], [0, 20, .22, -1.3], [0, 112, .3, -1.3], [8, 48, .12, .9], [73, -41, .22, 0]],
  // mountain ranges: Himalaya, Andes, Rockies, Alps and Caucasus
  rays: [[33, 88, .2], [-20, -67, .2], [44, -113, .22], [45, 12, .1]],
};

// bare: without the bright stars, for skies seen from somewhere else
function galacticAxes() { const gz = V.norm(toScene(skyDir(192.85948, 27.12825))), gx0 = V.norm(toScene(skyDir(266.405, -28.936))), gx = V.norm(V.sub(gx0, V.mul(gz, V.dot(gx0, gz)))); return [gx, V.cross(gz, gx), gz]; }
async function bakeSky(onStep, bare) {
  const N = bare ? (small ? 512 : 1024) : lite ? 512 : small ? 1024 : 2048, rt = new THREE.WebGLCubeRenderTarget(N, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const [gx, gy, gz] = galacticAxes();
  const S = [], C = [];
  for (const [ra, dec, mag, bv] of STARS) {
    const t = clamp((bv + .3) / 2, 0, 1), c = [lerp(.66, 1, clamp(t * 2.2, 0, 1)), lerp(.78, t > .4 ? .70 : .96, clamp(t * 1.8, 0, 1)), lerp(1, .42, t)];
    S.push(new THREE.Vector4(...toScene(skyDir(ra * 15, dec)), Math.pow(2.512, -mag * .62) * 1.35)); C.push(v3(c));
  }
  while (S.length < 100) { S.push(new THREE.Vector4()); C.push(new THREE.Vector3()); }
  const m = painter('SKY'); await m.ok; Object.assign(m.uniforms, {
    uFace: { value: 0 }, uGal: { value: new THREE.Matrix3().set(...gx, ...gy, ...gz) }, uS: { value: S }, uSC: { value: C }, uSN: { value: bare ? 0 : STARS.length },
    uCloud: { value: [v3(toScene(skyDir(80.9, -69.75))), v3(toScene(skyDir(13.2, -72.8))), v3(toScene(skyDir(10.68, 41.27)))] },
  }); m.uniformsNeedUpdate = true;
  rt.scissorTest = true; rt.texture.rt = rt;
  const gl = gl3.getContext(), buf = new Uint8Array(4);
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    m.uniforms.uFace.value = f; rt.scissor.set(0, N * i / 4, N, N / 4); gl3.autoClear = false; pass(m, rt, f); gl3.autoClear = true; if (bare) { gl3.setRenderTarget(null); await rest(); continue; } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf); onStep(); await pause();
  }
  return rt.texture;
}

// ---------- meshes ----------
function makeBody(d, parent) {
  const b = Object.assign({ parent: null, moons: [], S: [0, 0, 0], au: [0, 0, 0], sun: [0, 0, 1], spin: null, vis: 1 }, d);
  b.parent = parent || null; b.isMoon = !!parent; if (parent) parent.moons.push(b);
  b.Rvis = d.id === 'sun' ? 8 : d.comet ? .07 : d.craft ? .05 : Math.max(.045, Math.pow(d.R / 6371, .6)); b.Rtrue = d.R / AU_KM * AU_U; b.r = b.Rvis;
  if (d.rot) b.frame = spinFrame(d.rot);
  world.bodies.push(b); world.byId[b.id] = b; return b;
}

function sphereGeo() { return sphereGeo.g || (sphereGeo.g = new THREE.SphereGeometry(1, 160, 96)); }
function ribbonGeo() {
  if (ribbonGeo.g) return ribbonGeo.g;
  const n = 420, p = new Float32Array((n + 1) * 6), s = new Float32Array((n + 1) * 2), ix = [];
  for (let i = 0; i <= n; i++) { p[i * 6] = p[i * 6 + 3] = i / n; s[i * 2] = -1; s[i * 2 + 1] = 1; if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('side', new THREE.BufferAttribute(s, 1)); g.setIndex(ix); return ribbonGeo.g = g;
}

function addMesh(geo, m, order) { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = order || 0; o.layers.set(1); scene.add(o); return o; }

// meshes are made before their textures so that every shader can compile at once
function dress(b, w, rings) {
  const col = v3(hex3(b.c).map(x => Math.pow(x, 2.2)));
  if (b.fly || b.craft) b.trail = makeTrail(col);
  if (b.craft) { b.u = { uFill: { value: b.model === 'webb' ? .42 : .1 }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uSunL: { value: new THREE.Vector3() }, uAx: { value: new THREE.Matrix3() } }; b.mesh = addMesh(craftGeo(b.model), mat(PROBE_VS, PROBE_FS, b.u, { side: THREE.DoubleSide })); return; }
  if (b.id === 'sun') {
    b.mesh = addMesh(sphereGeo(), mat(PLANET_VS, SUN_FS, { uT: U.time, uOb: { value: 1 }, uLump: { value: 0 }, uTint: { value: new THREE.Vector3(1, .9, .8) }, uMono: { value: 0 } }));
    b.glow = addMesh(new THREE.PlaneGeometry(2, 2), mat(GLOW_VS, GLOW_FS, { uT: U.time, uR: { value: .16 }, uK: { value: 1.5 }, uSize: { value: 1 }, uCtr: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector3(1, .58, .22) } }, ADD()), 5);
    return;
  }
  const ob = 1 / (1 - (b.f || 0)), atm = b.atm ? v3(hex3(b.atm[0]).map(x => Math.pow(x, 2.2))) : new THREE.Vector3();
  const gas = b.tex.type === 'GAS' || b.tex.type === 'HAZE';
  const u = b.u = {
    tMap: { value: null }, tMap2: { value: null }, tRing: { value: rings || null }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uSunL: { value: new THREE.Vector3(1, 0, 0) }, uSunCol: U.sunCol,
    uAtm: { value: atm }, uAtmK: { value: b.atm ? b.atm[1] : 0 }, uTex: { value: new THREE.Vector2(1 / w, 2 / w) }, uBump: { value: b.bump || 0 }, uFill: U.fill, uRock: { value: b.rock || (b.isMoon && !gas) ? 1 : 0 },
    uRing: { value: rings ? 1 : 0 }, uCloud: { value: 0 }, uOb: { value: ob }, uLump: { value: b.lump || 0 }, uAx: { value: new THREE.Matrix3() }, uMoon: U.moon, uDry: U.dry,
  };
  const def = {}; if (b.id === 'earth') def.EARTH = 1; if (gas) def.SOFT = 1; if (b.id === 'moon') def.LUNA = 1; if (b.xo) { def.XO = 1; u.uHot = { value: new THREE.Vector3() }; u.uHk = { value: new THREE.Vector4() }; }
  b.mesh = addMesh(sphereGeo(), mat(PLANET_VS, PLANET_FS, u, { defines: def }));
  if (b.atm && b.atm[2]) {
    b.air = addMesh(sphereGeo(), mat(PLANET_VS, ATM_FS, { uSun: u.uSun, uSunCol: U.sunCol, uAtm: u.uAtm, uAtmK: u.uAtmK, uCtr: { value: new THREE.Vector3() }, uIn: { value: 1 }, uOut: { value: 1 }, uOb: { value: ob }, uLump: { value: 0 } }, Object.assign(ADD(), { side: THREE.BackSide })), 3);
  }
  if (rings) {
    const g = new THREE.RingGeometry(1.05, 2.48, 256, 1); g.rotateX(-Math.PI / 2);
    b.ring3 = addMesh(g, mat(RING_VS, RING_FS, { tRing: u.tRing, uSunL: u.uSunL, uSunCol: U.sunCol, uCamL: { value: new THREE.Vector3() }, uOb: { value: ob } }, Object.assign(OVER(), { side: THREE.DoubleSide })), 4);
  }
  b.line = addMesh(ribbonGeo(), mat(LINE_VS, LINE_FS, {
    uP: { value: new THREE.Vector3() }, uQ: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, uOff: { value: new THREE.Vector3() }, uE: { value: 0 }, uE0: { value: 0 },
    uK: { value: 1 }, uPow: { value: 1 }, uPx: U.px, uDir: { value: !b.xo && b.P < 0 ? -1 : 1 }, uCol: { value: col }, uA: { value: 0 }, uClip: U.clip,
  }, Object.assign(ADD(), { side: THREE.DoubleSide })), 1);
  b.lineA = 0;
  if (b.comet) {
    const tail = (c, k) => addMesh(tail.g || (tail.g = new THREE.PlaneGeometry(2, 1, 1, 40).translate(0, .5, 0)), mat(TAIL_VS, TAIL_FS, { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uW: { value: 1 }, uCol: { value: new THREE.Vector3(...c) }, uK: { value: 0 }, uT: U.time }, Object.assign(ADD(), { side: THREE.DoubleSide })), 6);
    b.tails = [tail([.35, .62, 1]), tail([1, .86, .66])];
    b.glow = addMesh(new THREE.PlaneGeometry(2, 2), mat(GLOW_VS, GLOW_FS, { uT: U.time, uR: { value: .02 }, uK: { value: 0 }, uSize: { value: 1 }, uCtr: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector3(.55, .85, 1) } }, ADD()), 5);
  }
}

// ---------- spacecraft ----------
const TRAIL_N = 900;
function makeTrail(col) {
  const n = TRAIL_N, g = new THREE.BufferGeometry(), sd = new Float32Array(n * 2), ix = []; for (let i = 0; i < n; i++) { sd[i * 2] = -1; sd[i * 2 + 1] = 1; if (i < n - 1) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const at = (name, k) => { const a = new THREE.BufferAttribute(new Float32Array(n * 2 * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a.array; };
  const t = { pos: at('position', 3), nxt: at('nxt', 3), al: at('al', 1), A: 0 }; g.setAttribute('side', new THREE.BufferAttribute(sd, 1)); g.setIndex(ix);
  t.mesh = addMesh(g, mat(TRAIL_VS, TRAIL_FS, { uPx: U.px, uCol: { value: col }, uA: { value: 0 }, uClip: U.clip }, Object.assign(ADD(), { side: THREE.DoubleSide })), 1); t.mesh.visible = false; return t;
}
// pts: [x, y, z, brightness] relative to the camera
function fillTrail(t, pts) {
  const n = Math.min(pts.length, TRAIL_N), g = t.mesh.geometry; if (n < 2) { t.mesh.visible = false; return; }
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = i < n - 1 ? pts[i + 1] : [2 * p[0] - pts[i - 1][0], 2 * p[1] - pts[i - 1][1], 2 * p[2] - pts[i - 1][2]];
    for (let k = 0; k < 2; k++) { const j = (i * 2 + k) * 3; for (let c = 0; c < 3; c++) { t.pos[j + c] = p[c]; t.nxt[j + c] = q[c]; } t.al[i * 2 + k] = p[3]; }
  }
  g.setDrawRange(0, (n - 1) * 6); for (const a of ['position', 'nxt', 'al']) g.attributes[a].needsUpdate = true;
}
// simple models, about two units across; +y points at Earth, or at the Sun for Parker, or away from it for Webb
function craftGeo(kind) {
  if (craftGeo[kind]) return craftGeo[kind];
  const P = [], N = [], C = [], T = THREE, m = new T.Matrix4(), white = [.82, .82, .8], gold = [.85, .52, .16], dark = [.07, .07, .08], grey = [.42, .42, .44], blue = [.05, .10, .30];
  const add = (g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.makeRotationFromEuler(new T.Euler(rx, ry, rz)); m.setPosition(x, y, z); g = (g.index ? g.toNonIndexed() : g).applyMatrix4(m); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(...c); };
  const box = (a, b, c) => new T.BoxGeometry(a, b, c), rod = (r, h, n = 8) => new T.CylinderGeometry(r, r, h, n), H = Math.PI / 2;
  const dish = (r, d, c, y) => { const q = []; for (let i = 0; i <= 14; i++) { const x = i / 14; q.push(new T.Vector2(Math.max(.002, x * r), x * x * d)); } add(new T.LatheGeometry(q, 40), c, 0, y); for (let i = 0; i < 3; i++) { const a = i * 2.094, h = d + r * .55; const s = rod(.006, Math.hypot(r * .75, h - d * .56), 5); add(s, grey, Math.cos(a) * r * .375, y + (h + d * .56) / 2, Math.sin(a) * r * .375, 0, -a, Math.atan2(r * .75, h - d * .56)); } add(rod(.05 * r / .5, .03, 16), white, 0, y + d + r * .55); };
  if (kind === 'voyager') { dish(.5, .15, white, .06); add(rod(.24, .13, 10), gold, 0, -.02); add(rod(.008, 1.5, 5), grey, .85, -.04, .1, 0, 0, H); for (const x of [-.45, -.6, -.75]) add(rod(.055, .12, 12), dark, x, -.1, 0, 0, 0, H); add(rod(.012, .5, 5), grey, -.4, -.07, 0, 0, 0, H - .1); add(rod(.01, .45, 5), grey, 0, -.06, -.42, H); add(box(.13, .12, .13), dark, 0, -.06, -.66); add(rod(.005, 1.1, 4), grey, .2, -.1, .5, H - .2, 0, .4); add(rod(.005, 1.1, 4), grey, -.2, -.1, .5, H - .2, 0, -.4); }
  else if (kind === 'horizons') { add(rod(.42, .2, 3), gold, 0, -.04); dish(.36, .1, white, .1); add(rod(.075, .42, 12), dark, 0, -.04, .62, H); for (let i = 0; i < 4; i++) add(box(.2, .006, .4), dark, 0, -.04, .62, 0, 0, i * Math.PI / 4); add(box(.12, .1, .14), grey, -.3, -.02, -.1); }
  else if (kind === 'parker') { add(new T.CylinderGeometry(.42, .42, .07, 48), white, 0, .42); add(new T.CylinderGeometry(.36, .2, .22, 6), grey, 0, .25); add(rod(.17, .55, 6), dark, 0, -.1); add(box(.5, .012, .15), blue, .38, .06, 0, 0, 0, -.5); add(box(.5, .012, .15), blue, -.38, .06, 0, 0, 0, .5); for (const a of [.8, 2.35, 3.95, 5.5]) add(rod(.006, .5, 5), grey, Math.cos(a) * .42, .36, Math.sin(a) * .42, 0, -a, H - .35); add(rod(.008, .7, 5), grey, 0, -.72); }
  else if (kind === 'webb') {
    const hx = new T.CylinderGeometry(.098, .098, .02, 6); for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { if (Math.abs(q + r) > 2 || !q && !r) continue; add(hx.clone(), gold, .1 + .012 * (q * q + r * r + q * r), .42 + .1 * Math.sqrt(3) * (r + q / 2), .15 * 1.155 * q, 0, 0, H); }
    add(rod(.045, .02, 6), gold, .62, .42, 0, 0, 0, H); for (const [y, z] of [[.8, 0], [.2, .3], [.2, -.3]]) { const L = Math.hypot(.5, y - .42, z), a = rod(.007, L, 5); const o = new T.Object3D(); o.position.set(.36, (y + .42) / 2, z / 2); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(.5, .42 - y, -z).normalize()); o.updateMatrix(); const g = a.toNonIndexed().applyMatrix4(o.matrix); add(g, dark); }
    add(box(.16, .4, .3), grey, -.02, .22); const sh = new T.Shape(); [[-1, 0], [-.35, -.52], [.35, -.52], [1, 0], [.35, .52], [-.35, .52]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); for (let i = 0; i < 5; i++) { const g = new T.ShapeGeometry(sh); g.scale(1 - i * .03, 1 - i * .03, 1); add(g, [.62 - i * .03, .52, .60], 0, -.02 - i * .03, 0, H); } add(box(.22, .1, .22), gold, 0, -.24);
  }
  else { add(box(.2, .34, .2), gold); dish(.19, .05, white, .18); for (const s of [-1, 1]) { add(rod(.01, .16, 5), grey, s * .16, 0, 0, 0, 0, H); for (let i = 0; i < 5; i++) add(box(.155, .008, .24), blue, s * (.3 + i * .165), 0, 0); } add(rod(.006, .9, 4), grey, 0, -.1, .45, H); add(box(.1, .1, .1), dark, .05, -.2, .05); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return craftGeo[kind] = g;
}

// ---------- constellations and zones ----------
function buildExtras() {
  const seg = [], dot = []; world.figs = [];
  for (const [name, st, ln] of FIGURES) {
    const p = st.split(' ').map(q => { const [a, d] = q.split(',').map(Number); return V.norm(toScene(skyDir(a * 15, d))); }); let c = [0, 0, 0]; p.forEach(q => { dot.push(...q); c = V.add(c, q); }); world.figs.push({ name, dir: V.norm(c) });
    for (const ch of ln.split(' ')) { const k = ch.split('-').map(Number); for (let i = 1; i < k.length; i++) { const a = p[k[i - 1]], b = p[k[i]], g = .012; if (V.len(V.sub(a, b)) < g * 2.4) continue; const d = V.norm(V.sub(b, a)); seg.push(...V.add(a, V.mul(d, g)), ...V.sub(b, V.mul(d, g))); } }
  }
  const mk = (arr, dots) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); const m = mat(FIG_VS, FIG_FS, { uR: { value: 1.6e4 }, uPt: { value: 4 }, uCol: { value: new THREE.Vector3(...(dots ? [.9, .95, 1] : [.32, .5, .85])) }, uA: { value: 0 } }, Object.assign(ADD(), { defines: dots ? { DOT: 1 } : {} })); const o = dots ? new THREE.Points(g, m) : new THREE.LineSegments(g, m); o.frustumCulled = false; o.layers.set(1); o.renderOrder = -1; o.visible = false; scene.add(o); return o; };
  world.figLines = mk(seg); world.figDots = mk(dot, true);
  const n = 256, q = [], ix = []; for (let i = 0; i <= n; i++) { q.push(0, i / n, 0, 1, i / n, 0); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ix);
  world.band = addMesh(g, mat(BAND_VS, BAND_FS, { uR0: { value: 1 }, uR1: { value: 2 }, uC: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector3(.16, .85, .38) }, uA: { value: 0 }, uClip: U.clip }, Object.assign(ADD(), { side: THREE.DoubleSide })), 1);
  world.bubble = addMesh(sphereGeo(), mat(BUBBLE_VS, BUBBLE_FS, { uCol: { value: new THREE.Vector3(.35, .5, 1) }, uA: { value: 0 }, uClip: U.clip }, Object.assign(ADD(), { side: THREE.BackSide })), 1);
}

function makeBelt(n, lo, hi, col, px, a, gaps) {
  const e1 = new Float32Array(n * 4), e2 = new Float32Array(n * 3), r = Math.random, ga = () => (r() + r() + r() - 1.5) / 1.5;
  for (let i = 0; i < n; i++) {
    let q; do q = lerp(lo, hi, .5 + .5 * ga() * 1.05); while (q < lo || q > hi || gaps.some(g => Math.abs(q - g) < .025));
    e1.set([q, Math.abs(ga()) * .2, Math.abs(ga()) * .28, r() * 6.283], i * 4); e2.set([r() * 6.283, r() * 6.283, .35 + 1.5 * r() ** 5], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('el', new THREE.BufferAttribute(e1, 4)); g.setAttribute('el2', new THREE.BufferAttribute(e2, 3));
  const p = new THREE.Points(g, mat(BELT_VS, BELT_FS, { uD: { value: 0 }, uK: { value: AU_U }, uPow: { value: 1 }, uPx: { value: px }, uA: { value: a }, uC: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector3(...col) }, uClip: U.clip }, ADD()));
  p.frustumCulled = false; p.layers.set(1); p.renderOrder = 2; p.base = [px, a]; scene.add(p); return p;
}

// ---------- build everything, reporting progress from 0 to 1 ----------
async function buildWorld(report) {
  initGL(); await pause();
  [...PLANETS, ...MINORS, ...CRAFT].forEach(p => makeBody(p)); MOONS.forEach(m => makeBody(m, world.byId[m.parent])); world.planets = world.bodies.filter(b => !b.isMoon && !b.group && !b.comet && b.id !== 'sun');
  const dressed = world.bodies.filter(b => b.id !== 'sun'), list = dressed.filter(b => b.tex && !b.tex.same), total = 24 + list.reduce((s, b) => s + (b.id === 'earth' ? 16 : 8), 0) + 8; let done = 0;
  const step = (n, what) => report((done += n) / total, what);
  const big = lite ? 1024 : small ? 2048 : 4096, mid = small ? 1024 : 2048, low = small ? 512 : 1024;
  const wide = b => ['earth', 'moon', 'mars', 'jupiter', 'saturn'].includes(b.id) ? big : b.isMoon || b.comet || b.group ? low : mid;
  report(0, 'Preparing shaders');
  for (const t of ['SKY', 'ROCK', 'GAS', 'HAZE', 'EARTH', 'EARTH2', 'MARS', 'IO', 'ICE']) painter(t);
  dress(world.byId.sun); for (const b of dressed) dress(b, wide(b), b.ring ? ringTex(b.ring) : null); buildExtras();
  world.belt = makeBelt(small ? 4000 : 9000, 2.06, 3.4, [.62, .54, .46], 1, .5, [2.5, 2.825, 2.958, 3.279]);
  world.kuiper = makeBelt(small ? 2500 : 6000, 37, 50, [.42, .5, .62], 1, .3, []);
  buildPost(); gl3.setRenderTarget(RT.any);
  const drawing = [gl3.compileAsync(scene, cam), ...[M.lens, M.comp, M.down, M.up].map(m => compiled(m, true)), compiled(M.final)];
  M.sky = M.lensU.tSky.value = await bakeSky(() => step(1, 'Lighting the Milky Way'));
  const maps = drawEarth();
  for (const b of list) {
    const t = b.tex.type === 'EARTH' ? EARTH_T : b.tex, u = bakeUniforms(t), w = wide(b);
    const what = 'Painting ' + b.name; report(done / total, what); await pause();
    if (b.id === 'earth') {
      Object.assign(u, { tLand: { value: maps.land }, tSoft: { value: maps.soft }, tCity: { value: maps.city } }); u.uN.value = 17;
      u.uCy = { value: [[52, -30, .22], [45, 165, .24], [-50, 70, .25], [-48, -110, .26], [-55, 160, .22], [18, -55, .09], [16, 135, .1], [-15, 80, .09]].map(([la, lo, r]) => new THREE.Vector4(...lonlat(la, lo), r)) };
      b.u.tMap2.value = await bake('EARTH2', u, w, w / 2, small ? 12 : 6); step(8, what);
    }
    b.u.tMap.value = await bake(t.type, u, w, w / 2, w > 2048 ? 6 : w > 1024 ? (small ? 8 : 2) : small ? 2 : 1); step(8, what);
  }
  for (const b of dressed) if (b.tex && b.tex.same) b.u.tMap.value = world.byId[b.tex.same].u.tMap.value;
  report((done += 4) / total, 'Bending light'); await Promise.all(drawing);
  for (const t in painters) { painters[t].dispose(); delete painters[t]; } for (const t in maps) maps[t].dispose();
}

// ---------- render targets and full-screen passes ----------
function buildPost() {
  const o = { depthTest: false, depthWrite: false };
  const u = M.lensU = {
    tBack: { value: null }, tFront: { value: null }, tSky: { value: M.sky }, uCam: { value: new THREE.Matrix3() }, uTan: { value: new THREE.Vector2() }, uShift: { value: new THREE.Vector2() }, uPix: { value: .001 }, uSky: { value: 1 },
    uBH: { value: new THREE.Vector3() }, uRs: { value: 1 }, uBend: { value: 1 }, uT: { value: 0 }, uL: { value: 200 }, uDisk: { value: 1 }, uHot: { value: 1 }, uFrame: { value: new THREE.Matrix3() },
  };
  M.lens = mat(FULL_VS, LENS_FS, u, Object.assign({ defines: { HOLE: 1 } }, o)); M.comp = mat(FULL_VS, LENS_FS, u, o);
  M.down = mat(FULL_VS, DOWN_FS, { t: { value: null }, uTx: { value: new THREE.Vector2() }, uFirst: { value: 0 } }, o);
  M.up = mat(FULL_VS, UP_FS, { t: { value: null }, uTx: { value: new THREE.Vector2() }, uK: { value: 1 } }, Object.assign({ transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }, o));
  M.final = mat(FULL_VS, FINAL_FS, { t: { value: null }, tB: { value: null }, uExp: { value: 1 }, uT: { value: 0 }, uAsp: { value: 1 }, uWarp: { value: 0 }, uDim: { value: 1 }, uMid: { value: new THREE.Vector2() } }, o);
  const d = new THREE.DataTexture(new Uint8Array(4), 1, 1); d.needsUpdate = true; M.empty = d;
}

function resizeWorld() {
  const cw = innerWidth, ch = innerHeight, pr = Math.min(devicePixelRatio || 1, lite ? 1 : small ? 1.5 : 1.75) * world.scale, w = Math.max(2, Math.round(cw * pr)), h = Math.max(2, Math.round(ch * pr));
  if (RT.w === w && RT.h === h && RT.cw === cw) return;
  for (const k of ['back', 'front', 'mix']) RT[k] && RT[k].dispose(); (RT.bloom || []).forEach(r => r.dispose());
  gl3.setSize(w, h, false); cam.aspect = cw / ch;
  const f = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  const samples = lite ? 0 : small ? 2 : 4;
  RT.back = new THREE.WebGLRenderTarget(w, h, { ...f, samples }); RT.front = new THREE.WebGLRenderTarget(w, h, { ...f, samples }); RT.mix = new THREE.WebGLRenderTarget(w, h, { ...f, depthBuffer: false });
  RT.bloom = []; for (let i = 1; i <= 7 && (h >> i) > 4; i++) RT.bloom.push(new THREE.WebGLRenderTarget(Math.max(1, w >> i), Math.max(1, h >> i), { ...f, depthBuffer: false }));
  RT.w = w; RT.h = h; RT.cw = cw; RT.ch = ch;
}

// ---------- put every body where it belongs on day jd ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
function orient(b, X, Y) {
  const Z = V.cross(X, Y); _m.set(X[0], Y[0], Z[0], 0, X[1], Y[1], Z[1], 0, X[2], Y[2], Z[2], 0, 0, 0, 0, 1);
  b.axes = [X, Y, Z]; b.q = _q.setFromRotationMatrix(_m).clone();
}
// Very close to the Sun the squeezed scale is stretched a little, or Parker would fly inside the Sun as drawn.
const squash = v => { const l = V.len(v) || 1e-9; let r = AU_U * Math.pow(l, world.exp); if (l < .3 && world.trueness < 1) r = glog(lerp(8.7, 20.63, l / .3), l * AU_U, world.trueness); return V.mul(v, r / l); };
// Close to a planet, distances are drawn on the same scale as its moons. d: vector from the planet in AU, scene axes
function nearby(par, d) {
  const l = V.len(d) || 1e-12, k = l * AU_KM / par.R, m = par.Rvis * (k < 60 ? 1.55 + .95 * Math.pow(k, .45) : 7.55 + 2.7 * Math.log(k / 60)); return V.mul(d, glog(m, l * AU_U, world.trueness) / l);
}
// Put a spacecraft or passing asteroid in place, moving smoothly between the planet's scale and the Sun's
function settle(b) {
  const N = squash(b.au); let best = null, q = 1e9; for (const p of world.planets) { const x = V.len(V.sub(N, p.S)) / p.Rvis; if (x < q && V.len(V.sub(b.au, p.au)) < 2) { q = x; best = p; } }
  let w = clamp((q - 4) / 8, 0, 1); w = w * w * (3 - 2 * w); b.nearW = 1; b.host = null; if (!best || w >= 1) return N;
  const d = nearby(best, V.sub(b.au, best.au)), n = V.sub(N, best.S), L = lerp(V.len(d), V.len(n), w); b.nearW = w; b.host = best; return V.add(best.S, V.mul(V.norm(V.mix(V.norm(d), V.norm(n), w)), L));
}

// dt is real seconds; rate is simulated seconds per real second
function placeBodies(jd, dt, rate) {
  world.jd = jd; const t = world.trueness; world.exp = lerp(POW_NEAR, 1, t);
  const mg = moonGeo(jd); U.moon.value.set(...V.mul(toScene(mg), AU_KM / 6371));
  for (const b of world.bodies) {
    b.r = glog(b.Rvis, b.Rtrue, t); if (b.id === 'sun') { const k = world.sunlife.R; b.r = glog(b.Rvis * Math.pow(k, .307), b.Rtrue * k, t); }
    if (!b.isMoon) {
      if (b.id === 'sun') b.S = b.au = [0, 0, 0];
      else if (b.fly || b.craft) {
        const o = roam(b, jd); b.au = toScene(o.p); b.hit = o.hit; b.orb = o.o; b.S = settle(b); b.sun = V.norm(V.mul(b.S, -1));
        const on = (b.craft ? world.show.craft && jd >= b.t0 : world.show.small) || b.id === world.sel; b.vis = clamp(b.vis + (on ? 1 : -1) * dt * 3, 0, 1);
      }
      else {
        const o = helio(b, jd); let p = o.pos; if (b.id === 'earth') p = V.sub(p, V.mul(mg, 1 / 82.3));
        if (b.group) b.vis = clamp(b.vis + (world.show.small || b.id === world.sel ? 1 : -1) * dt * 3, 0, 1);
        b.au = toScene(p); b.S = squash(b.au); b.sun = V.norm(V.mul(b.S, -1)); b.orb = o;
      }
    } else {
      const par = b.parent, k = b.a / par.R, dist = glog(par.Rvis * (1.55 + .95 * Math.pow(k, .45)), b.a / AU_KM * AU_U, t); let dir, n, f = 1;
      if (b.id === 'moon') { const l = V.len(mg); f = l * AU_KM / b.a; dir = V.mul(mg, 1 / l); n = V.norm(V.cross(mg, moonGeo(jd + .3))); b.lx = V.mul(dir, dist * f); b.ly = V.mul(V.cross(n, dir), dist * f); b.ph = 0; }
      else { const e = b.eq || (b.eq = equatorFrame(par.rot, b.inc)); b.ph = moonPhase(b, jd); dir = V.add(V.mul(e.x, Math.cos(b.ph)), V.mul(e.y, Math.sin(b.ph))); n = e.n; b.lx = V.mul(e.x, dist); b.ly = V.mul(e.y, dist); }
      const ds = toScene(dir); b.S = V.add(par.S, V.mul(ds, dist * f)); b.au = V.add(par.au, V.mul(ds, b.a * f / AU_KM)); b.sun = V.norm(V.mul(b.S, -1));
      orient(b, V.mul(ds, -1), toScene(n));
      // very fast time would make close moons strobe, so they shrink away
      const goal = world.show.moons && Math.abs(rate) / 86400 / Math.abs(b.P) < .9 ? 1 : 0; b.vis = clamp(b.vis + Math.sign(goal - b.vis) * dt * 3, 0, 1);
    }
    if (b.rot) {
      // true spin when it can be followed by eye; at high speed it turns at a steady readable pace instead
      const real = spinAngle(b.rot, jd), max = 1.6 * dt; if (b.spin === null) b.spin = real;
      const want = b.rot[3] * DEG * rate / 86400 * dt; b.spin += clamp(want, -max, max);
      if (Math.abs(want) <= max) { let e = (real - b.spin) % (2 * Math.PI); if (e > Math.PI) e -= 2 * Math.PI; if (e < -Math.PI) e += 2 * Math.PI; b.spin += Math.abs(rate) < 4000 || Math.abs(e) < .02 ? e : e * Math.min(1, dt * 2); }
      const F = b.frame, c = Math.cos(b.spin), s = Math.sin(b.spin); orient(b, toScene(V.add(V.mul(F.node, c), V.mul(F.side, s))), toScene(F.pole));
    } else if (b.craft) {
      const e = world.byId.earth, Y = V.norm(b.model === 'parker' ? b.sun : b.model === 'webb' ? V.mul(b.sun, -1) : V.sub(e.au, b.au)), X = V.norm(V.cross(Math.abs(Y[1]) < .95 ? [0, 1, 0] : [1, 0, 0], Y)); orient(b, X, Y);
    } else if (!b.isMoon) orient(b, [1, 0, 0], [0, 1, 0]);
  }
  const H = world.hole, step = (a, g, k) => a + (g - a) * Math.min(1, dt * k);
  H.bend = step(H.bend, H.bendGoal, 2.5); H.disk = step(H.disk, H.diskGoal, 3); if (Math.abs(H.disk) < .004) H.disk = 0; H.rsGoal = H.mass * 1e6 * 2.95325 / AU_KM * AU_U; H.rs = step(H.rs, H.rsGoal, 6);
  H.S = H.atSun ? [0, 0, 0] : squash(V.mul(V.norm([.52, -.02, .85]), 78));
}

// ---------- trails ----------
function trackOf(b) {
  if (b.track) return b.track; const a = pathOf(b), o = [];
  for (let i = 0; i < a.length - 1; i++) { const n = clamp(Math.ceil((a[i + 1][0] - a[i][0]) / (a[i][0] < a[0][0] + 1500 ? 6 : 60)), 1, 40); for (let k = 0; k < n; k++) { const t = lerp(a[i][0], a[i + 1][0], k / n); o.push([t, toScene(roam(b, t).p)]); } }
  o.push([a[a.length - 1][0], toScene(a[a.length - 1].slice(1, 4))]); const step = Math.ceil(o.length / (TRAIL_N - 20)); return b.track = o.filter((_, i) => i % step === 0 || i === o.length - 1);
}
function drawTrail(b, O, dt) {
  const T = b.trail, jd = world.jd, on = world.show.orbits && b.vis > .5 && !b.l2, main = b.id === world.sel || b.group === world.group || b.id === world.guest, pts = []; let goal = on && main ? .9 : 0;
  const push = (S, a) => pts.push([S[0] - O[0], S[1] - O[1], S[2] - O[2], a]);
  if (on && b.hit && b.host && b.host.id === b.hit.id && b.nearW < .5) {
    // the curve of the flyby, drawn around the planet
    const h = b.hit; if (!h.table) { h.table = []; const n = 160; for (let i = 0; i <= n; i++) { const x = i / n * 2 - 1, t = h.jd + Math.sign(x) * Math.pow(Math.abs(x), 2.2) * h.days * .95; h.table.push([t, toScene(relAt(h, t))]); } }
    let done = false; for (const [t, d] of h.table) { if (!done && t > jd) { push(b.S, 1); done = true; } push(V.add(b.host.S, nearby(b.host, d)), t <= jd ? .35 + .65 * Math.exp((t - jd) / (h.days * .12)) : .16); }
    goal = (main ? .9 : .5) * (1 - b.nearW * 2);
  } else if (goal && b.orb0) {
    if (b.craft) { const o = b.orb, n = 260, e0 = o.E; for (let i = 0; i <= n; i++) { const E = e0 + i / n * 2 * Math.PI, x = Math.cos(E) - o.e, y = Math.sin(E); push(squash(toScene(V.add(V.mul(o.P, x), V.mul(o.Q, y)))), .12 + .9 * Math.pow(i / n, 3)); } } else goal = 0;
  } else if (goal && b.path) {
    let done = false; for (const [t, p] of trackOf(b)) { if (!done && t > jd) { push(b.S, 1); done = true; } push(squash(p), t <= jd ? .28 + .72 * Math.exp((t - jd) / 1500) : .13); } if (!done) push(b.S, 1);
    if (b.host && b.nearW < 1) goal *= clamp(b.nearW * 2 - 1, 0, 1);
  }
  T.A = lerp(T.A, goal, Math.min(1, dt * 5)); T.mesh.material.uniforms.uA.value = T.A; T.mesh.visible = T.A > .004 && pts.length > 1; if (T.mesh.visible) fillTrail(T, pts);
}

// ---------- draw ----------
function drawWorld(rig, dt, playing) {
  const O = world.origin = rig.eye, rel = p => V.sub(p, O), H = world.hole;   // floating origin: the camera sits at 0,0,0
  world.time += dt; U.time.value = world.time;
  const th = Math.tan(FOV * DEG / 2), pix = 2 * th / RT.h, css = 2 * th / RT.ch; U.px.value = css * .75;
  const F = rig.fwd, R = V.norm(V.cross(F, [0, 1, 0])), Up = V.cross(R, F), hot = H.on && H.atSun;
  const life = world.sunlife, sunR = world.byId.sun.r, shine = clamp(Math.pow(life.L, .12), .3, 1.6), day_ = [1, .96, .9].map((x, i) => lerp(x, life.tint[i], life.mono) * shine);
  U.sunCol.value.set(...(hot ? [1, .70, .46] : day_)); U.dry.value = life.dry;
  U.fill.value = lerp(U.fill.value, rig.wide ? .13 : .012, Math.min(1, dt * 2)); let near = 1e9;
  for (const b of world.bodies) {
    const P = rel(b.S), d = V.len(P), r = b.r * b.vis, gone = b.id !== 'sun' && !hot && life.R > 2 && V.len((b.parent || b).S) < sunR * 1.02, hidden = b.id === 'sun' && hot || r < 1e-7 || gone; b.P3 = P; b.dist = d; b.gone = gone;
    if (!hidden) near = Math.min(near, Math.max(d - r * (b.ring ? 2.5 : 1.08), d * .02, r * .04));
    b.mesh.visible = !hidden; b.mesh.position.set(...P); if (b.q) b.mesh.quaternion.copy(b.q); b.mesh.scale.set(r, r * (1 - (b.f || 0)), r * (b.depth || 1));
    if (b.id === 'sun') { const s = Math.max(r * lerp(6.5, 2.6, clamp(Math.log10(Math.max(1, life.R)) / 2, 0, 1)), d * .014), q = b.mesh.material.uniforms, G = b.glow.material.uniforms.uCol.value; q.uTint.value.set(...life.tint); q.uMono.value = life.mono; G.set(...[1, .58, .22].map((x, i) => lerp(x, life.tint[i] * [1, .75, .6][i], life.mono))); b.glow.visible = !hot; b.glow.material.uniforms.uSize.value = s; b.glow.material.uniforms.uR.value = r / s; b.glow.material.uniforms.uCtr.value.set(...P); continue; }
    const u = b.u, [X, Y, Z] = b.axes, s = b.sun; u.uSun.value.set(...s); u.uSunL.value.set(V.dot(s, X), V.dot(s, Y), V.dot(s, Z)); u.uAx.value.set(X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]);
    if (b.trail) drawTrail(b, O, dt); if (b.craft) continue;
    if (b.id === 'earth') u.uCloud.value = (world.jd * .021) % 1;
    if (b.air) { const a = b.air.material.uniforms, k = b.atm[2] + (b.atm[2] - 1) * 1.2; b.air.position.set(...P); b.air.quaternion.copy(b.q); b.air.scale.set(r * k, r * k * (1 - (b.f || 0)), r * k); a.uCtr.value.set(...P); a.uIn.value = r; a.uOut.value = r * k; b.air.visible = r / d > .002 && !b.f; }
    if (b.ring3) { b.ring3.position.set(...P); b.ring3.quaternion.copy(b.q); b.ring3.scale.setScalar(r); const c = V.mul(P, -1 / r); b.ring3.material.uniforms.uCamL.value.set(V.dot(c, X), V.dot(c, Y), V.dot(c, Z)); }
    const l = b.line.material.uniforms; let goal;
    if (b.isMoon) {
      const pd = b.parent.dist, span = V.len(b.lx); goal = world.show.orbits && world.show.moons ? .34 * clamp((span / pd - .02) * 14, 0, 1) : 0;
      l.uP.value.set(...toScene(b.lx)); l.uQ.value.set(...toScene(b.ly)); l.uC.value.set(...rel(b.parent.S)); l.uE0.value = b.ph;
    } else {
      const o = b.orb; goal = world.show.orbits ? (b.id === rig.id ? .8 : b.comet || b.group || b.id === 'pluto' ? .5 : .85) * (rig.wide ? 1 : rig.id && rig.id !== 'sun' && b.id !== rig.id ? .22 : .7) : 0;
      if (b.group && b.id !== rig.id && b.group !== world.group) goal = 0; if (b.gone) goal *= .3; if (b.fly) goal *= b.nearW; if (b.vis < .5) goal = 0;
      l.uP.value.set(...toScene(o.P)); l.uQ.value.set(...toScene(o.Q)); l.uE.value = o.e; l.uE0.value = o.E; l.uK.value = AU_U; l.uPow.value = world.exp; l.uC.value.set(-O[0], -O[1], -O[2]);
      const x = V.sub(b.au, toScene(o.raw)); l.uOff.value.set(...x);
    }
    b.lineA = lerp(b.lineA, goal, Math.min(1, dt * 5)); l.uA.value = b.lineA; b.line.visible = b.lineA > .004;
    if (b.comet) {
      const rh = V.len(b.au), k = clamp((3.2 - rh) / 2.4, 0, 1) * b.vis, away = V.mul(b.sun, -1), back = V.norm(V.sub(toScene(helio(b, world.jd - 2).pos), b.au)), len = lerp(26, 12, world.trueness) * k * k + 1e-4;
      const ends = [V.mul(away, len * 1.35), V.mul(V.norm(V.add(away, V.mul(back, .42))), len)];
      b.tails.forEach((m, i) => { const q = m.material.uniforms; m.visible = k > .01; q.uA.value.set(...P); q.uB.value.set(...V.add(P, ends[i])); q.uW.value = len * (i ? .17 : .07); q.uK.value = k * (i ? .62 : .75); });
      const g = b.glow.material.uniforms; b.glow.visible = k > .01; g.uCtr.value.set(...P); g.uSize.value = Math.max(b.r * 9 * k, d * .012 * k) + 1e-5; g.uK.value = k * 3.2;
    }
  }
  if (H.on) near = Math.min(near, Math.max(1e-3, V.len(rel(H.S)) * .05));
  for (const m of [world.belt, world.kuiper]) { const u = m.material.uniforms; m.visible = world.show.belts; u.uD.value = world.jd - 2461000; u.uPow.value = world.exp; u.uC.value.set(-O[0], -O[1], -O[2]); u.uPx.value = .13 / css * RT.h / RT.ch * lerp(1, .5, world.trueness); u.uA.value = m.base[1]; }

  const fade = (m, on, k) => { const u = m.material.uniforms.uA; u.value = lerp(u.value, on ? k : 0, Math.min(1, dt * 4)); m.visible = u.value > .004; };
  fade(world.figLines, world.show.figures, .34); fade(world.figDots, world.show.figures, .8); world.figDots.material.uniforms.uPt.value = 3.4 * RT.h / RT.ch;
  { const u = world.band.material.uniforms, z = Math.sqrt(life.L), at = a => V.len(squash([a * z, 0, 0])); fade(world.band, world.show.zones && !hot, 1); u.uR0.value = at(.95); u.uR1.value = at(1.67); u.uC.value.set(-O[0], -O[1], -O[2]); world.zoneR = [at(.95), at(1.67), at(120)]; fade(world.bubble, world.show.zones, .5); world.bubble.position.set(-O[0], -O[1], -O[2]); world.bubble.scale.setScalar(world.zoneR[2]); }

  cam.near = clamp(near * .5, 1e-6, 50); cam.far = 2e4; cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[8] = rig.shift[0]; cam.projectionMatrix.elements[9] = rig.shift[1];
  _m.set(R[0], Up[0], -F[0], 0, R[1], Up[1], -F[1], 0, R[2], Up[2], -F[2], 0, 0, 0, 0, 1);
  cam.position.set(0, 0, 0); cam.quaternion.setFromRotationMatrix(_m); cam.updateMatrixWorld();

  const L = M.lensU; L.tSky.value = M.sky; L.uSky.value = 1; L.uCam.value.set(R[0], Up[0], -F[0], R[1], Up[1], -F[1], R[2], Up[2], -F[2]); L.uTan.value.set(th * cam.aspect, th); L.uShift.value.set(...rig.shift); L.uPix.value = pix;
  const BH = rel(H.S), bd = V.len(BH), n = V.mul(BH, 1 / (bd || 1)), rad = H.rs * 60, ang = V.dot(n, F);
  // does any of the bent region reach the screen?
  const seen = H.on && (bd < rad || (ang > 0 && Math.acos(clamp(ang, -1, 1)) < Math.asin(clamp(rad / bd, 0, 1)) + Math.atan(Math.hypot(th * cam.aspect, th) * (1 + Math.abs(rig.shift[0])))));
  const tagged = b => [b.mesh, b.glow, b.air, b.ring3, ...(b.tails || [])];
  if (seen) {
    let best = -2, far = 150; const w = V.dot(n, BH);
    for (const b of world.bodies) {
      const z = V.dot(n, b.P3), front = z < w; for (const m of tagged(b)) m && m.layers.set(front ? 2 : 1);
      if (!front && b.mesh.visible && !b.isMoon && !b.group) { const c = V.dot(V.norm(V.sub(b.S, H.S)), n); if (c > best) { best = c; far = V.len(V.sub(b.S, H.S)); } }
      b.line && b.line.layers.enable(2); b.trail && b.trail.mesh.layers.enable(2);
    }
    world.band.layers.enable(2); world.bubble.layers.enable(2); world.belt.layers.enable(2); world.kuiper.layers.enable(2);
    world.farL = world.farL ? glog(world.farL, Math.max(far, H.rs), Math.min(1, dt * 3)) : far;
    U.clip.value.set(...n, w); cam.layers.set(1); gl3.setRenderTarget(RT.back); gl3.render(scene, cam);
    U.clip.value.set(-n[0], -n[1], -n[2], -w); cam.layers.set(2); gl3.setRenderTarget(RT.front); gl3.render(scene, cam);
    const D = holeFrame(); L.uFrame.value.set(...D[0], ...D[1], ...D[2]);
    L.uBH.value.set(...BH); L.uRs.value = H.rs; L.uBend.value = H.bend; L.uDisk.value = H.disk; L.uL.value = world.farL / H.rs; L.uT.value += playing ? dt : 0; L.uHot.value = Math.pow(4.3 / H.mass, .25);
    L.tBack.value = RT.back.texture; L.tFront.value = RT.front.texture; pass(M.lens, RT.mix);
  } else {
    for (const b of world.bodies) for (const m of tagged(b)) m && m.layers.set(1);
    U.clip.value.set(0, 0, 0, -1); cam.layers.set(1); gl3.setRenderTarget(RT.back); gl3.render(scene, cam);
    L.tBack.value = RT.back.texture; L.tFront.value = M.empty; pass(M.comp, RT.mix);
  }
  world.lensing = seen;
  develop(rig);
}

// glow, exposure and the streaks of a fast journey: turns RT.mix into the picture on screen
function develop(rig) {
  let src = RT.mix; M.down.uniforms.uFirst.value = 1;
  for (const t of RT.bloom) { M.down.uniforms.t.value = src.texture; M.down.uniforms.uTx.value.set(1 / src.width, 1 / src.height); pass(M.down, t); src = t; M.down.uniforms.uFirst.value = 0; }
  gl3.autoClear = false;
  for (let i = RT.bloom.length - 1; i > 0; i--) { const s = RT.bloom[i]; M.up.uniforms.t.value = s.texture; M.up.uniforms.uTx.value.set(1 / s.width, 1 / s.height); M.up.uniforms.uK.value = .82; pass(M.up, RT.bloom[i - 1]); }
  gl3.autoClear = true;
  const f = M.final.uniforms; f.t.value = RT.mix.texture; f.tB.value = RT.bloom[0].texture; f.uT.value = world.time % 10; f.uExp.value = rig.expo; f.uAsp.value = cam.aspect; f.uWarp.value = rig.warp || 0; f.uDim.value = 1 - (rig.dark || 0); f.uMid.value.set(-rig.shift[0] / 2, -rig.shift[1] / 2); pass(M.final, null);
}

// rows of the matrix that turns scene directions into disk directions (y = disk axis)
function holeFrame() {
  const y = V.norm(world.hole.atSun ? [.10, 1, .06] : [.26, 1, -.16]), x = V.norm(V.cross(y, [0, 0, 1])), z = V.cross(x, y);
  return [x, y, z];
}
