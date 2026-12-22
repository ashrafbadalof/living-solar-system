// Everything beyond the solar system in 3D: other planetary systems, the map of stars, and the galaxies.
// Two scenes share the camera, glow and exposure of scene.js. voyage.js decides where to go and what to say.
const COSMOS = (() => {
const RS_AU = .00465047, RE_AU = 6371 / AU_KM, SPAN = 100;   // a whole system is drawn about 100 units in radius
const X = { ready: false, loaded: false, systems: [], byName: new Map(), byKey: new Map(), cur: null, gal: GALAXIES, tint: null };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const lin = h => hex3(h).map(x => Math.pow(x, 2.2)), vec = a => new THREE.Vector3(...a), keyOf = n => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ’']/g, '').replace(/[^a-z0-9+.-]+/g, '-');
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const GLOWS = [[1500, [.5, .09, .02]], [2300, [.66, .16, .04]], [3400, [.78, .27, .08]], [4600, [.92, .47, .18]], [5700, [1, .8, .5]], [7200, [.98, .92, .88]], [9000, [.80, .88, 1.08]], [25000, [.58, .74, 1.2]]];
const glowOf = T => { T = clamp(T || 5700, 1500, 25000); let i = 0; while (i < GLOWS.length - 2 && T > GLOWS[i + 1][0]) i++; const [a, b] = [GLOWS[i], GLOWS[i + 1]]; return V.mix(a[1], b[1], Math.log(T / a[0]) / Math.log(b[0] / a[0])); };
// the colour of a star as a dot
const dotOf = T => { T = T || 4500; return T < 3900 ? V.mix([1, .42, .20], [1, .60, .36], clamp((T - 2400) / 1500, 0, 1)) : T < 6000 ? V.mix([1, .62, .38], [1, .92, .78], (T - 3900) / 2100) : V.mix([1, .94, .86], [.62, .76, 1.15], clamp((T - 6000) / 5000, 0, 1)); };

// ---------- directions ----------
const G = galacticAxes(), toGal = d => [V.dot(d, G[0]), V.dot(d, G[2]), -V.dot(d, G[1])];   // map axes: x to the centre of the galaxy, y to its north
const skyVec = (ra, de) => V.norm(toScene(skyDir(ra, de)));
const lbVec = (l, b) => { const a = l * DEG, c = b * DEG; return [Math.cos(c) * Math.cos(a), Math.sin(c), -Math.cos(c) * Math.sin(a)]; };
const GC = [26700, -60, 0];

// ---------- data files, fetched after the solar system is up ----------
function script(u) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); }); }
X.load = v => X.loading || (X.loading = (async () => {
  const get = u => fetch(u + '?v=' + v).then(r => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); });
  const [, st, ga] = await Promise.all([script('js/systems.js?v=' + v), get('data/stars.bin'), get('data/galaxies.bin')]);
  X.at = SYSTEMS_AT; let sp = 0;
  X.systems = SYSTEMS_RAW.split('\n').map((l, i) => {
    const f = l.split('|'), n = x => x === '' ? null : +x, s = { i, name: f[0], alt: f[1], ly: n(f[4]), T: n(f[5]), R: n(f[6]), M: n(f[7]), logL: n(f[8]), age: n(f[9]), type: f[10], stars: n(f[11]) || 1, two: f[12] === '1', con: f[13], mag: n(f[14]), raw: f[15], n: f[15].split(';').length, key: keyOf(f[0]) };
    s.sky = skyVec(+f[2], +f[3]); s.dec = +f[3]; s.at = V.mul(toGal(s.sky), s.ly || 4000); s.star = FAMOUS[s.name] ? ++sp : 0; X.byName.set(s.name, s); if (X.byKey.has(s.key)) s.key += '-' + i; X.byKey.set(s.key, s); return s;
  });
  const D = new DataView(st), S = X.bright = []; for (let o = 0; o + 8 <= st.byteLength; o += 8) S.push({ d: skyVec(D.getUint16(o, true) / 65535 * 360, D.getUint16(o + 2, true) / 65535 * 180 - 90), ly: 10 ** (D.getUint16(o + 4, true) / 65535 * 5), m: D.getUint8(o + 6) / 28 - 2, bv: D.getUint8(o + 7) / 90 - .5 });
  X.field = new DataView(ga); X.loaded = true;
})().catch(e => { X.loading = null; throw e; }));

// planets of a system, read when needed
X.planets = s => s.planets || (s.planets = s.raw.split(';').map(q => {
  const f = q.split(','), n = i => f[i] === undefined || f[i] === '' ? null : +f[i], fl = n(12) || 0;
  const p = { l: f[0], P: n(1), a: n(2), R: n(3), M: n(4), e: n(5) || 0, T: n(6), y: 1900 + n(7), how: f[8], t0: n(9) === null ? null : n(9) + 2450000, w: n(10), inc: n(11), estR: !!(fl & 1), estM: !!(fl & 2), doubt: !!(fl & 4), min: !!(fl & 8), estP: !!(fl & 16), peri: !!(fl & 32), top: null }; if (fl & 64) { p.top = p.M; if (p.R === null) p.R = 12; p.M = null; }
  // a few published masses would make a small planet denser than any known material: say so instead of repeating them
  if (p.M && !p.estM && !p.estR && p.R && p.R < 8 && p.M / p.R ** 3 > 4.5) { p.M = null; p.odd = true; }
  if (p.estR && p.M < 10 && starKind(s) === 'Pulsar') p.R = p.M ** .28; if (p.R === null) p.R = p.M ? p.M > 120 ? 12.5 : p.M ** .5 * 1.1 : 3; if (p.t0 !== null && (Math.abs(p.t0 - 2455000) > 60000 || p.how === 'I')) p.t0 = null;
  const L = s.logL !== null ? 10 ** s.logL : s.R && s.T ? s.R * s.R * (s.T / 5772) ** 4 : s.M && starKind(s) !== 'Pulsar' ? s.M < .43 ? .23 * s.M ** 2.3 : s.M ** 4 : null; s.L = L; if (p.T === null && L) { p.T = Math.round(278.5 * L ** .25 / Math.sqrt(p.a)); p.estT = true; }
  const z = s.zone = zoneOf(s.T, L); p.zone = !!(z && p.a >= z[0] && p.a <= z[1]); p.glow = p.T > 550 && (p.how === 'I' && p.a > 2 || p.a > 1 && s.age !== null && s.age < .1); p.transits = p.how === 'T' && p.t0 !== null && !p.peri; p.locked = p.a < .09 * Math.cbrt(s.M || 1) * 2.2; p.kind = kindOf(p); p.sys = s; p.id = p.l; p.name = `${s.name} ${p.l}`; return p;
}));
const colorOf = p => { const k = p.kind.k, T = p.T || 300; return k === 'lava' ? '#ff8a4c' : k === 'rock' ? p.zone ? '#7fd0c0' : T > 330 ? '#c9a58a' : T > 200 ? '#d0b9a0' : '#cfe3f2' : k === 'mini' ? T < 350 ? '#8fd0dc' : T < 700 ? '#c3bde6' : '#d9a58c' : k === 'nep' ? T < 700 ? '#6fa8f0' : '#a98fd0' : p.glow ? '#ff9a7a' : T > 1600 ? '#ff9560' : T > 900 ? '#8d9ad0' : T > 330 ? '#7fb0ea' : T > 160 ? '#e8eef2' : '#e6c79c'; };

// ---------- painted surfaces, chosen by size and warmth ----------
const HAZES = { cool: ['#3f8f9f', '#86c3ca', '#cdeae6'], pale: ['#8f93b8', '#bcbdd8', '#e8e4f0'], cream: ['#b08f68', '#dac39c', '#f3e8cf'], rose: ['#8a4f46', '#bd8573', '#e6c3ae'], dusk: ['#34222b', '#63403f', '#9a6e5c'], sulfur: ['#a87f3c', '#d9bd78', '#f3e4b4'] };
const BANDS = {
  cold: ['#8f6e50', '#cbab85', '#efe2cb', '#ad7a52', '#dfcaa8', '#f3ead8'], water: ['#cdd7de', '#f4f6f5', '#b3c3cd', '#e9e1d5', '#93abb9', '#ffffff'], blue: ['#2d5c9c', '#5189c8', '#3a6eb0', '#79acdc', '#254b8a', '#4478b8'],
  cobalt: ['#1b3f94', '#2f5fc4', '#234ca8', '#5b8ae0', '#16357f', '#7aa3ea'], dark: ['#262a45', '#4b5680', '#1c2036', '#626e98', '#353c60', '#434d78'], ember: ['#4a322f', '#7d5a4a', '#2c1d22', '#9a7258', '#5f4238', '#3a2628'],
  blaze: ['#5c2b1c', '#a5512a', '#3c1b18', '#d07a3c', '#7c3a22', '#4a2018'], young: ['#5a2230', '#8e3c40', '#3a1624', '#b3584a', '#6c2a36', '#43182a'], coal: ['#0b0b10', '#17161c', '#07070a', '#221f24', '#100f14', '#1a181e'], nep: ['#3d78b8', '#6aa6d8', '#4d8ac6', '#8fc4e6', '#35699f', '#5a97cf'], lilac: ['#6a5f96', '#9d92c4', '#7a70a8', '#c0b6de', '#564c80', '#8a80b6'],
};
const heatColor = T => { const k = [[700, [.35, .02, .0]], [1100, [.85, .10, .015]], [1700, [1, .26, .05]], [2400, [1, .46, .15]], [4200, [1, .82, .6]]]; T = clamp(T, 700, 4200); let i = 0; while (i < 3 && T > k[i + 1][0]) i++; return V.mix(k[i][1], k[i + 1][1], (T - k[i][0]) / (k[i + 1][0] - k[i][0])); };
function skin(p) {
  const h = hash(p.name), q = i => (h * (i * 137.31 + 1)) % 1, T = p.T || 300, k = p.kind.k, look = ((FAMOUS[p.sys.name] || {}).look || {})[p.l], o = { hot: [0, 0, 0], hk: [0, 0, 0, 0] };
  const gas = (cols, turb, con) => { const lut = [], n = 15; for (let i = 0; i <= n; i++) lut.push([-90 + 180 * i / n, cols[Math.floor(q(i + 3) * cols.length)]]); const spots = []; if (q(41) > .35) spots.push([-32 + 60 * q(42), 360 * q(43) - 180, 7 + 9 * q(44), 3.4 + 3 * q(45), cols[q(46) > .5 ? 2 : 3], .45]); return { type: 'GAS', g: [turb, 1, con, 3 + 60 * q(47)], lut, spots }; };
  const day = T > 1150 ? smooth(1150, 3600, T) : 0;
  if (k === 'lava') { o.tex = { type: 'LAVA', c: ['#15110f', '#3d2f29', '#000000', '#000000'], p: [.8 + .5 * q(1), lerp(.55, -.25, clamp((T - 1000) / 1400, 0, 1)), 0, 20 * q(2)] }; o.hot = heatColor(T + 120); o.hk = [0, .03 + .3 * day, .52, 0]; o.bump = .02; o.rock = 1; if (T > 1900) o.atm = ['#ff8a50', .35, 1.02]; }
  else if (k === 'rock' && look !== 'eyeball' && !p.zone && T > 330) {
    if (q(5) > .55 && p.R > .85) { o.tex = { type: 'HAZE', c: T > 600 ? HAZES.rose : HAZES.sulfur, p: [1.6, .9, 0, 0] }; o.atm = ['#f0cf9a', .9, 1.02]; }
    else { o.tex = { type: 'ROCK', c: [['#2e2724', '#6b5a4e', '#a08a76', '#c9b8a2'], ['#3a2a22', '#8a6248', '#b98d68', '#d9bd9c'], ['#26262b', '#565560', '#8a8890', '#b5b2b6']][Math.floor(q(6) * 3)], p: [1.8 + q(7), .85, .45, 1], blobs: [[20, 40, .4, .5], [-30, -100, .35, .4]], rays: [[30 * q(8), 100 * q(9), .5], [-40 * q(10), -80, .35]] }; o.bump = .06; o.rock = 1; }
  }
  else if (k === 'rock' || look === 'eyeball') {
    if (T < 195 && !p.zone && look !== 'eyeball') { o.tex = { type: 'ICE', c: ['#7f6f66', '#c9dbe6', '#f2f6f8', '#ffffff'], p: [.8 + .5 * q(11), .8, 0, 0] }; o.bump = .03; o.atm = ['#a8cdf0', .35, 1.02]; }
    else if (T < 230 && !p.zone) { o.tex = { type: 'MARS', blobs: [[10, 60, .3, 1], [-30, -40, .3, .9], [20, -120, .3, .8]], rays: [] }; o.bump = .05; o.atm = ['#d8b49a', .5, 1.015]; }
    else { const cold = clamp((270 - T) / 90, 0, 1); o.tex = { type: 'TERRA', c: [['#6e5a3c', '#a58a5c', '#0c2c48', '#eef3f6'], ['#4e5a38', '#9a8658', '#0b3350', '#eef3f6'], ['#6b4636', '#a8775a', '#123048', '#f0f2f4']][Math.floor(q(12) * 3)], p: [1.15 + .7 * q(13), .02 + .22 * q(14), p.locked ? .28 * cold - .04 : .5 * cold, p.locked ? 1 : 0], seed: [q(15) * 40, q(16) * 40, q(17) * 40], cloud: -.10 + .16 * q(18) }; o.bump = .007; o.atm = ['#79aefa', 1, 1.026]; o.hk = [0, 0, 0, 1]; }
  }
  else if (k === 'mini') { const c = look === 'pale' ? HAZES.pale : T < 330 ? HAZES.cool : T < 600 ? (q(20) > .5 ? HAZES.pale : HAZES.cream) : T < 1000 ? HAZES.rose : HAZES.dusk; o.tex = { type: 'HAZE', c, p: [1.1 + .7 * q(21), .7 + .5 * q(22), 0, 0] }; o.atm = [c[2], 1.05, 1.035]; }
  else if (k === 'nep') { o.tex = gas(T < 700 ? BANDS.nep : q(23) > .5 ? BANDS.lilac : BANDS.dark, .012, .1); o.atm = [T < 700 ? '#8cc0ff' : '#b9a8e8', .95, 1.028]; }
  else { const c = look ? BANDS[look] : p.glow || k === 'huge' && T > 700 ? BANDS.young : T > 2100 ? BANDS.blaze : T > 1400 ? BANDS.ember : T > 850 ? BANDS.dark : T > 330 ? BANDS.blue : T > 160 ? BANDS.water : BANDS.cold; o.tex = gas(c, .02, look === 'coal' ? .1 : .2); o.atm = [look === 'cobalt' ? '#6f9cff' : p.glow ? '#ff9a80' : T > 1400 ? '#ffa070' : T > 330 ? '#8fb6ff' : '#f0dcc0', .8, 1.02]; }
  if (k === 'giant' || k === 'nep' || k === 'mini') { o.hot = heatColor(T * 1.12); o.hk = [.02 * day, 1.5 * day, 0, 0]; if (look === 'coal') { o.hk = [.006, .014, 0, 0]; o.atm = ['#8a4a34', .12, 1.02]; } }
  if (p.glow || k === 'huge' && T > 700) { o.hot = heatColor(T); o.hk = [clamp((T - 400) / 900, .25, 1.5), 0, 0, 0]; }
  return o;
}

// ---------- one-time setup: scenes, shaders, reusable meshes ----------
let stems, sysScene, mapScene, volScene, A, B2, lights, reach, band, au, sky, dust, rubble, beams, dots, stars, field, vol, sparks, here, loops, volMat;
const inScene = (s, f) => { const keep = scene; scene = s; try { return f(); } finally { scene = keep; } };
const newScene = () => { const s = new THREE.Scene(); s.matrixAutoUpdate = false; return s; };
const points = (n, attrs, m, order) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (const [k, w] of attrs) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * w), w)); const p = new THREE.Points(g, m); p.frustumCulled = false; p.layers.set(1); p.renderOrder = order; scene.add(p); return p; };
const quad = () => quad.g || (quad.g = new THREE.PlaneGeometry(2, 2)), over = () => Object.assign(ADD(), { depthTest: false });
const glowMesh = (c, t) => addMesh(quad(), mat(GLOW_VS, GLOW_FS, { uT: U.time, uR: { value: .16 }, uK: { value: 1.5 }, uSize: { value: 1 }, uCtr: { value: new THREE.Vector3() }, uCol: { value: vec(c) } }, Object.assign(ADD(), t ? { depthTest: false } : {})), 5);
const loopMesh = (c, dash) => addMesh(ribbonGeo(), mat(LINE_VS, LOOP_FS, { uP: { value: new THREE.Vector3(1, 0, 0) }, uQ: { value: new THREE.Vector3(0, 0, 1) }, uC: { value: new THREE.Vector3() }, uOff: { value: new THREE.Vector3() }, uE: { value: 0 }, uE0: { value: 0 }, uK: { value: 1 }, uPow: { value: 1 }, uPx: U.px, uDir: { value: 1 }, uCol: { value: vec(c) }, uA: { value: 0 }, uClip: { value: new THREE.Vector4(dash, 0, 0, 0) } }, Object.assign(ADD(), { side: THREE.DoubleSide })), 1);
const starMesh = () => ({ mesh: addMesh(sphereGeo(), mat(PLANET_VS, SUN_FS, { uT: U.time, uOb: { value: 1 }, uLump: { value: 0 }, uTint: { value: new THREE.Vector3(1, .9, .8) }, uMono: { value: 1 } })), glow: glowMesh([1, .6, .3]) });
const seeds = [];

X.init = () => X.initing || (X.initing = (async () => {
  sysScene = newScene(); mapScene = newScene(); volScene = newScene();
  inScene(sysScene, () => {
    A = starMesh(); B2 = starMesh(); lights = { value: new THREE.Vector3(1, 1, 1) };
    sky = points(9200, [['aC', 3], ['aS', 1]], mat(FARSKY_VS, FARSKY_FS, { uPx: { value: 1 }, uA: { value: 1 } }, ADD()), -2);
    const q = [], ix = [], n = 256; for (let i = 0; i <= n; i++) { q.push(0, i / n, 0, 1, i / n, 0); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ix); const two = () => Object.assign(ADD(), { side: THREE.DoubleSide });
    band = addMesh(g, mat(BAND_VS, BAND_FS, { uR0: { value: 1 }, uR1: { value: 2 }, uC: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector3(.16, .85, .38) }, uA: { value: 0 }, uClip: U.clip }, two()), 1);
    dust = addMesh(g, mat(BAND_VS, DUST_FS, { uR0: { value: 1 }, uR1: { value: 2 }, uC: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector3(1, .8, .6) }, uA: { value: 0 }, uGap: { value: new THREE.Vector3(.5, .4, 0) } }, two()), 1);
    au = loopMesh([.5, .6, .8], 60);
    beams = [0, 1].map(() => addMesh(new THREE.PlaneGeometry(2, 1, 1, 40).translate(0, .5, 0), mat(TAIL_VS, TAIL_FS, { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uW: { value: 1 }, uCol: { value: new THREE.Vector3(.5, .75, 1) }, uK: { value: 0 }, uT: U.time }, two()), 6));
    for (const t of ['ROCK', 'GAS']) seeds.push(dressPlanet({ tex: { type: t }, c: '#ffffff', atm: ['#ffffff', 1, 1.02], xo: 1 }));   // kept, so that the shaders stay compiled
  });
  inScene(volScene, () => {
    volMat = () => mat(GAL_VS, GAL_FS, { uCtr: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(1, 1, 1) }, uRot: { value: new THREE.Matrix3() }, uInv: { value: new THREE.Matrix3() }, uO: { value: new THREE.Vector3() }, tGal: { value: M.empty }, uOld: { value: new THREE.Vector3(.56, .40, .245) }, uYng: { value: new THREE.Vector3(.46, .66, 1.25) }, uBul: { value: new THREE.Vector3(1, .72, .42) },
      ...Object.fromEntries(['uDisk', 'uH', 'uBulge', 'uRc', 'uQ', 'uSl', 'uDust', 'uK', 'uLod', 'uCut', 'uGrain'].map(k => [k, { value: 1 }])) }, Object.assign(OVER(), { side: THREE.BackSide, depthTest: false, defines: { STEPS: lite ? 18 : small ? 26 : 46 } }));
    const box = new THREE.SphereGeometry(1.03, 48, 32), one = volMat();
    for (const g of GALAXIES) {
      g.at3 = g.mw ? GC : V.mul(toGal(skyVec(...g.at)), g.ly); g.r = g.R; const u = V.norm(g.at3);
      if (g.mw) g.ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      else { const N = toGal(skyVec(0, 90)), e = V.norm(V.cross(N, V.mul(u, -1))), nn = V.norm(V.cross(V.mul(u, -1), e)), pa = g.pa * DEG, i = g.inc * DEG, ma = V.add(V.mul(nn, Math.cos(pa)), V.mul(e, Math.sin(pa))), mi = V.add(V.mul(nn, -Math.sin(pa)), V.mul(e, Math.cos(pa))), y = V.norm(V.add(V.mul(u, -Math.cos(i)), V.mul(mi, g.near * Math.sin(i)))); g.ax = [ma, y, V.cross(ma, y)]; }
      const parts = [g]; if (g.mate) parts.push(g.pal = { mate: g, at3: V.add(g.at3, [0, 1, 2].map(k => g.R * (g.mate[0] * g.ax[0][k] + g.mate[1] * g.ax[1][k] + g.mate[2] * g.ax[2][k]))), R: g.R * g.mate[3], ax: g.ax, vol: { disk: 0, h: .05, bulge: 1.1, rc: .10, q: .8, sl: 1.15, cut: 1, dust: 0, grain: 0 } });
      for (const p of parts) { const m = one.clone(); m.uniforms.tN = U.noise; p.m = addMesh(box, m); const v = p.vol, q = m.uniforms, y = Math.max(v.h * 4.6, v.cut * v.q); q.uDisk.value = v.disk; q.uH.value = v.h; q.uBulge.value = v.bulge; q.uRc.value = v.rc; q.uQ.value = v.q; q.uSl.value = v.sl; q.uCut.value = v.cut; q.uDust.value = v.dust; q.uGrain.value = v.grain; p.boxY = clamp(y, .06, 1); const [a, b, c] = p.ax; q.uRot.value.set(a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]); q.uInv.value.set(...a, ...b, ...c); }
    }
  });
  inScene(mapScene, () => {
    vol = addMesh(tri.geometry, mat(FULL_VS, VOL_FS, { t: { value: null } }, Object.assign(OVER(), { depthTest: false })), -9);
    const dm = (min, max, pow) => mat(DOT_VS, DOT_FS, { uEye: { value: new THREE.Vector3() }, uPx: { value: 1 }, uRef: { value: 1 }, uMin: { value: min }, uMax: { value: max }, uPow: { value: pow }, uA: { value: 1 } }, over());
    const S = X.systems.filter(s => s.ly); dots = points(S.length, [['aC', 3], ['aS', 1]], dm(1.9, 11, .6), 3); dots.list = S; const p = dots.geometry.attributes; S.forEach((s, i) => { p.position.setXYZ(i, ...s.at); p.aC.setXYZ(i, ...V.mul(dotOf(s.T), s.star ? 1.5 : .85)); p.aS.array[i] = s.star ? 4.4 : 2.1 + .22 * Math.min(4, s.n - 1); });
    stars = points(X.bright.length, [['aC', 3], ['aS', 1]], dm(.8, 5, .6), 2); const b = stars.geometry.attributes; X.bright.forEach((s, i) => { s.at = V.mul(toGal(s.d), s.ly); const L = 10 ** (-.4 * (s.m - 5 * Math.log10(s.ly / 32.6) - 4.8)); b.position.setXYZ(i, ...s.at); b.aC.setXYZ(i, ...V.mul(dotOf(s.bv > 1.4 ? 3500 : s.bv > .9 ? 4700 : s.bv > .4 ? 6200 : 10000), .42)); b.aS.array[i] = clamp(.55 + .33 * Math.log10(Math.max(.1, L)), .4, 2.4); });
    // thin stems down to the plane of the galaxy make the depth readable
    { const F = S.filter(s => s.star || s.ly < 24), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(F.flatMap(s => [...s.at, s.at[0], 0, s.at[2]]), 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(F.flatMap(() => [1, 0]), 1)); stems = new THREE.LineSegments(g, mat('attribute float k;uniform vec3 uEye;uniform float uD;varying float v;void main(){v=mix(.3,1.,k)*smoothstep(uD*1.5,uD*.4,length(position.xz));gl_Position=projectionMatrix*viewMatrix*vec4(position-uEye,1.);}', 'varying float v;uniform float uA;void main(){gl_FragColor=vec4(vec3(.36,.5,.8)*uA*v,1.);}', { uEye: { value: new THREE.Vector3() }, uA: { value: 0 }, uD: { value: 1 } }, over())); stems.frustumCulled = false; stems.layers.set(1); stems.renderOrder = 1; scene.add(stems); }
    const D = X.field, n = D.byteLength / 8 | 0; field = points(n, [['aG', 4]], mat(FIELD_VS, FIELD_FS, { uEye: { value: new THREE.Vector3() }, uPx: { value: 1 }, uA: { value: 1 }, uPix: { value: .001 } }, over()), 1); const f = field.geometry.attributes, a = f.aG.array;
    for (let i = 0, o = 0; i < n; i++, o += 8) { const r = 10 ** (D.getUint16(o + 4, true) / 65535 * 4) * 1e6, v = lbVec(D.getUint16(o, true) / 65535 * 360, D.getUint16(o + 2, true) / 65535 * 180 - 90), L = D.getUint8(o + 7) / 50 + 7.5; f.position.setXYZ(i, v[0] * r, v[1] * r, v[2] * r); a[i * 4] = 48000 * 10 ** ((L - 10.9) * .42); a[i * 4 + 1] = clamp((L - 9.6) / 2, 0, 1); a[i * 4 + 2] = D.getUint8(o + 6); a[i * 4 + 3] = hash('g' + i); }
    const N = lite ? 6000 : small ? 14000 : 42000; sparks = points(N, [['rnd', 3]], mat(SPARK_VS, SPARK_FS, { tGal: { value: M.empty }, uCtr: { value: new THREE.Vector3() }, uRot: { value: new THREE.Matrix3() }, uR: { value: 1 }, uPx: { value: 1 }, uH: { value: .01 }, uA: { value: 1 }, uSize: { value: 1 } }, over()), 2); const r = sparks.geometry.attributes.rnd.array; for (let i = 0; i < r.length; i++) r[i] = Math.random();
    X.jet = addMesh(new THREE.PlaneGeometry(2, 1, 1, 40).translate(0, .5, 0), mat(TAIL_VS, TAIL_FS, { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uW: { value: 1 }, uCol: { value: new THREE.Vector3(.45, .62, 1.1) }, uK: { value: 0 }, uT: U.time }, Object.assign(over(), { side: THREE.DoubleSide })), 6); X.jet2 = addMesh(X.jet.geometry, X.jet.material.clone(), 6);
    loops = [10, 100, 1e3, 1e4, 1e6, 1e7, 1e8, 1e9].map(r => { const o = loopMesh([.30, .42, .66], 90); o.material.depthTest = false; o.R = r; return o; });
    here = glowMesh([1, .7, .4], 1); X.beacon = glowMesh([1, .7, .4], 1);
  });
  // compile in the background, a few at a time, so that the solar system keeps moving
  const tgt = RT.any; for (const s of [sysScene, volScene, mapScene]) { gl3.setRenderTarget(tgt); const p = gl3.compileAsync(s, cam); gl3.setRenderTarget(null); await p; await rest(); }
  X.sky2 = await bakeSky(() => {}, true); painters.SKY.dispose(); delete painters.SKY; await paintGalaxies(); X.ready = true;
})().catch(e => { X.initing = null; throw e; }));

// ---------- galaxy faces ----------
let galPaint;
const galSize = () => lite ? 256 : small ? 384 : 512;
async function paintFace(g, N, hi) {
  galPaint = galPaint || mat(FULL_VS, GAL_PAINT, { ...Object.fromEntries(['uSeed', 'uN', 'uTan', 'uPh', 'uW', 'uFl', 'uBar', 'uBarA', 'uRd', 'uIn', 'uYg', 'uHi', 'uDu', 'uMess', 'uSw', 'uMW'].map(k => [k, { value: 0 }])), uVoid: { value: new THREE.Vector2() }, uRing: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uArm: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4()) }, uArmB: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector2()) } }, { depthTest: false, depthWrite: false });
  await (galPaint.ok || (galPaint.ok = compiled(galPaint, true))); const t = g.tex, u = galPaint.uniforms, set = o => { for (const k in o) u[k].value = o[k]; };
  set({ uSeed: t.seed, uN: t.n || 0, uTan: Math.tan((t.pitch || 15) * DEG), uPh: t.ph || 0, uW: t.w || .06, uFl: t.fl || 0, uBar: t.bar || 0, uBarA: (t.barA || 0) * DEG, uRd: t.rd, uIn: t.in || .02, uYg: t.yg, uHi: t.hi, uDu: t.du, uMess: t.mess || 0, uSw: t.flip ? -1 : 1, uMW: g.mw ? 1 : 0 });
  u.uVoid.value.set(...(t.gap || [8, 9]));
  u.uRing.value.forEach((v, i) => { const r = (t.ring || [])[i]; r ? v.set(...r) : v.set(0, 1, 0, 0); });
  // the Milky Way's arms as measured by radio telescopes (Reid and others, 2019): distance and angle of a point on each, how tightly it winds, strength, where it starts and ends
  if (g.mw) [[4.91, 23, 13.1, 1, -280, 110], [6.04, 24, 14, .72, -240, 100], [8.87, 40, 9.5, 1, -90, 300], [12.24, 18, 9.4, .7, -100, 430], [8.26, 9, 11.4, .5, -20, 70]].forEach((a, i) => { u.uArm.value[i].set(a[0] / 15.94, a[1] * DEG, Math.tan(a[2] * DEG), a[3]); u.uArmB.value[i].set(a[4] * DEG, a[5] * DEG); });
  const rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); rt.scissorTest = true; const S = hi ? 8 : 1;
  const args = { uSeed: u.uSeed.value }; for (let i = 0; i < S; i++) { if (u.uSeed.value !== args.uSeed) { rt.dispose(); return null; } rt.scissor.set(0, Math.floor(N * i / S), N, Math.ceil(N / S) + 1); rt.texture.generateMipmaps = i === S - 1; gl3.autoClear = false; pass(galPaint, rt); gl3.autoClear = true; gl3.setRenderTarget(null); await rest(); }
  rt.texture.rt = rt; rt.texture.N = N; return rt.texture;
}
async function paintGalaxies() { for (const g of GALAXIES) if (g.tex) { g.face = await paintFace(g, galSize()); g.m.material.uniforms.tGal.value = g.face; } }
let fine = null, fineJob = Promise.resolve();
// the galaxy being visited gets a sharper picture; only one at a time is kept
X.sharpen = g => fineJob = fineJob.then(async () => {
  if (fine && fine.g === g || lite || !g || !g.tex) return; if (fine) { fine.g.m.material.uniforms.tGal.value = fine.g.face; fine.t.rt.dispose(); fine = null; }
  const t = await paintFace(g, small ? 1024 : 2048, true); if (t) { fine = { g, t }; g.m.material.uniforms.tGal.value = t; }
}).catch(() => {});

// ---------- a planetary system ----------
function dressPlanet(b) {
  dress(b, 1024, null); const u = b.u; u.uSunCol = lights; b.mesh.material.uniforms.uSunCol = lights; if (b.air) b.air.material.uniforms.uSunCol = lights; b.mesh.visible = false; if (b.air) b.air.visible = false; b.line.visible = false; u.tMap.value = M.empty; return b;
}
function strip(b) { for (const m of [b.mesh, b.air, b.line]) if (m) { sysScene.remove(m); m.material.dispose(); } for (const t of [b.map, b.map2]) if (t && t.rt) t.rt.dispose(); b.gone = true; }
X.leave = () => { if (!X.cur) return; X.cur.planets.forEach(strip); if (rubble) { sysScene.remove(rubble); rubble.geometry.dispose(); rubble.material.dispose(); rubble = null; } X.cur = null; };

X.enter = s => {
  X.leave(); const P = X.planets(s), z = s.zone, S = X.cur = { s, planets: [], byId: {}, spin: 0 }, fam = FAMOUS[s.name] || {};
  // how much to squeeze: near and far planets, the life zone and any disk should all fit
  const lo = Math.min(...P.map(p => p.a * (1 - p.e))), hi = Math.max(...P.map(p => p.a * (1 + p.e)));
  let L0 = hi, l0 = lo; if (z) { if (z[1] < hi * 60) L0 = Math.max(L0, z[1]); if (z[0] > lo / 60) l0 = Math.min(l0, z[0]); } if (fam.disk) L0 = Math.max(L0, fam.disk[1]); S.outer = L0;
  S.p0 = clamp(Math.log(9) / Math.log(Math.max(1.01, L0 / l0)), .28, 1); S.K0 = SPAN / L0 ** S.p0; S.K1 = SPAN / L0; const at = a => S.K0 * a ** S.p0; S.at0 = at;
  // the way to the Sun: planets seen crossing their star have it in the plane of their orbits
  const inc = P.filter(p => p.inc !== null).map(p => p.inc > 90 ? 180 - p.inc : p.inc).sort((a, b) => a - b); S.knownTilt = inc.length > 0; let el = 90 - (inc.length ? inc[inc.length >> 1] : 62); if (P.some(p => p.transits)) el = Math.min(el, 11); if (fam.disk && s.name === 'Beta Pictoris') el = 1.5;
  S.home = [Math.cos(el * DEG), Math.sin(el * DEG), 0]; const b1 = V.mul(s.sky, -1), n = [0, .917, .398], b2 = V.norm(V.sub(toScene([0, -.398, .917]), V.mul(b1, V.dot(toScene([0, -.398, .917]), b1)))), b3 = V.cross(b1, b2), a1 = S.home, a2 = [-Math.sin(el * DEG), Math.cos(el * DEG), 0], a3 = [0, 0, 1];
  S.toSky = [0, 1, 2].map(r => [0, 1, 2].map(c => b1[r] * a1[c] + b2[r] * a2[c] + b3[r] * a3[c]));   // rows: scene direction to real sky direction
  // stars
  const T = s.T || 5700, R = s.R || (s.M ? s.M ** .8 : .6), kind = starKind(s), tight = at(lo); S.kind = kind;
  const sec = s.two && SECOND[s.name], mk = (o, id, T, R, cap) => Object.assign(o, { id, name: s.name, isStar: true, T, R, S: [0, 0, 0], Rv: Math.max(.35, Math.min(cap, kind === 'Pulsar' ? 1.1 : kind === 'White dwarf' ? 1.7 : 6.6 * R ** .36)), Rt: Math.max(R, kind === 'Pulsar' ? 1.4e-5 : 0) * RS_AU * S.K1, tint: glowOf(kind === 'Pulsar' ? 25000 : T), c: '#' + dotOf(kind === 'Pulsar' ? 25000 : T).map(x => Math.round(255 * Math.min(1, Math.pow(x, 1 / 1.3))).toString(16).padStart(2, '0')).join('') });
  if (sec) { const [T2, R2, M2, Pb, ab, eb] = sec, m = s.M || 1, sep = at(ab * (1 - eb)); S.pair = { P: Pb, a: ab, e: eb, fa: M2 / (m + M2), fb: m / (m + M2) }; mk(A, 'star', T, R, sep * .36 * Math.min(1, 1.25 * (R / (R + R2)) ** .4)); mk(B2, 'star2', T2, R2, sep * .30 * (R2 / (R + R2)) ** .4 * 1.3); B2.M = M2; }
  else mk(A, 'star', T, R, tight * .42); S.star = A; S.star2 = sec ? B2 : null; A.M = s.M; S.byId.star = A; if (sec) S.byId.star2 = B2;
  lights.value.set(...V.mix([1, .97, .92], V.mul(A.tint, 1 / Math.max(...A.tint)), .42));
  // planets
  const ord = P.slice().sort((a, b) => a.a - b.a); S.planets = ord.map((p, i) => {
    const gap = Math.min(i ? at(p.a) - at(ord[i - 1].a) : 1e9, i < ord.length - 1 ? at(ord[i + 1].a) - at(p.a) : 1e9, (at(p.a * (1 - p.e)) - A.Rv) * 1.4), o = skin(p), w = p.w === null ? 360 * hash(p.name + 'w') : p.w, f0 = (w - 90) * DEG, b = Math.sqrt(1 - p.e * p.e);
    const q = Object.assign({ p, id: p.l, name: p.name, xo: 1, c: colorOf(p), Rv: Math.min(clamp(1.75 * p.R ** .42, .2, Math.max(.25, gap * .40)), kind === 'Pulsar' || kind === 'White dwarf' ? 9 : A.Rv * .9), Rt: p.R * RE_AU * S.K1, S: [0, 0, 0], au: [0, 0, 0], sun: [1, 0, 0], vis: 0, spin: 6 * hash(p.name), f: 0, look: o, tex: o.tex, atm: o.atm, bump: o.bump, rock: o.rock }, { Pv: [Math.cos(f0) * p.a, Math.sin(f0) * p.a, 0], Qv: [-Math.sin(f0) * p.a * b, Math.cos(f0) * p.a * b, 0] });
    if (p.t0 !== null) { if (p.peri) q.M0 = 0; else { const v = Math.PI / 2 - w * DEG, E = 2 * Math.atan(Math.sqrt((1 - p.e) / (1 + p.e)) * Math.tan(v / 2)); q.M0 = E - p.e * Math.sin(E); } q.t0 = p.t0; } else { q.M0 = 2 * Math.PI * hash(p.name + 'm'); q.t0 = 2461000; }
    const a = p.locked ? 0 : (hash(p.name + 't') * 34) * DEG, h = 6.28 * hash(p.name + 'h'); q.pole = [Math.sin(a) * Math.cos(h), Math.cos(a), Math.sin(a) * Math.sin(h)];
    inScene(sysScene, () => dressPlanet(q)); q.u.uHot.value.set(...o.hot); q.u.uHk.value.set(...o.hk); S.byId[q.id] = q; return q;
  });
  // the disk
  if (fam.disk) { const [r0, r1, c, k, n] = fam.disk, col = lin(c); S.dust = { r0, r1, k }; dust.material.uniforms.uCol.value.set(...col); dust.material.uniforms.uGap.value.set(.42, .5, s.name === 'PDS 70' ? 0 : .5); inScene(sysScene, () => { const keep = scene; rubble = makeBelt(small ? n >> 1 : n, r0, r1, col, 1, .4 * k, []); }); }
  S.zone = z; S.earth = L0 > 1.15 && l0 < 1.4; S.beam = kind === 'Pulsar';
  S.sunMag = s.ly ? 4.83 + 5 * Math.log10(s.ly / 32.6156) : null; fillSky(S); paintSystem(S); return S;
};

// every bright star, seen from there: direction and brightness change with the distance travelled
function fillSky(S) {
  const p = sky.geometry.attributes, at = V.mul(S.s.sky, S.s.ly || 4000), M_ = S.toSky, back = d => [0, 1, 2].map(c => M_[0][c] * d[0] + M_[1][c] * d[1] + M_[2][c] * d[2]); let n = 0;
  const put = (d, m, c, k = 1) => { const u = back(d), I = Math.pow(2.512, -m * .62) * 1.35; p.position.setXYZ(n, ...u); p.aC.setXYZ(n, ...V.mul(c, k)); p.aS.array[n++] = I; };
  const own = S.s.ly || 4000; for (const s of X.bright) { const v = V.sub(V.mul(s.d, s.ly), at), d = V.len(v); if (d < .4 + own * .03 && V.dot(s.d, S.s.sky) > .9999) continue; const m = s.m + 5 * Math.log10(d / s.ly); if (m < 6.8) put(V.mul(v, 1 / d), m, dotOf(s.bv > 1.4 ? 3500 : s.bv > .9 ? 4700 : s.bv > .4 ? 6200 : 10000)); }
  if (S.sunMag !== null) put(V.mul(S.s.sky, -1), Math.min(S.sunMag, 3.2), [1, .93, .75]);
  sky.geometry.setDrawRange(0, n); for (const k of ['position', 'aC', 'aS']) p[k].needsUpdate = true;
}

// surfaces are painted one after another while you look around
let paintJob = Promise.resolve();
const paintUniforms = t => { const u = bakeUniforms(t); if (t.seed) { u.uRay.value[0].set(...t.seed, 0); u.uRay.value[1].set(t.cloud, 0, 0, 0); } return u; };
function paintSystem(S) { const w = lite ? 256 : small ? 512 : 1024; paintJob = paintJob.then(async () => { for (const b of S.planets) { if (S !== X.cur) return; const t = await bake(b.tex.type, paintUniforms(b.tex), w, w / 2, 1, true); if (b.gone) t.rt.dispose(); else { b.map = b.u.tMap.value = t; b.u.uTex.value.set(1 / w, 2 / w); b.painted = true; } } }).catch(e => console.error(e)); }
X.closer = b => { if (!b || b.map2 || !b.tex || lite) return; const S = X.cur, w = small ? 1024 : 2048; b.map2 = 1; paintJob = paintJob.then(async () => { if (S !== X.cur || X.want !== b) { b.map2 = null; return; } for (const o of S.planets) if (o !== b && o.map2 && o.map2.rt) { o.u.tMap.value = o.map; o.map2.rt.dispose(); o.map2 = null; } const t = await bake(b.tex.type, paintUniforms(b.tex), w, w / 2, small ? 2 : 4, true); if (b.gone) t.rt.dispose(); else { b.map2 = b.u.tMap.value = t; b.u.uTex.value.set(1 / w, 2 / w); } }).catch(() => {}); };

// ---------- motion ----------
X.phase = (b, jd) => { const p = b.p; let m = (b.M0 + 2 * Math.PI * ((jd - b.t0) / p.P % 1)) % (2 * Math.PI); if (m > Math.PI) m -= 2 * Math.PI; if (m < -Math.PI) m += 2 * Math.PI; return m; };
X.place = (jd, dt, rate) => {
  const S = X.cur; if (!S) return; const t = world.trueness; S.pow = lerp(S.p0, 1, t); S.k = glog(S.K0, S.K1, t); S.jd = jd; const map = v => { const l = V.len(v); return l < 1e-12 ? [0, 0, 0] : V.mul(v, S.k * Math.pow(l, S.pow - 1)); };
  for (const o of [S.star, S.star2]) if (o) o.r = glog(o.Rv, o.Rt, t);
  if (S.pair) { const q = S.pair, M = 2 * Math.PI * ((jd - 2455000) / q.P % 1), E = solveKepler(M, q.e), v = toScene([q.a * (Math.cos(E) - q.e), q.a * Math.sqrt(1 - q.e * q.e) * Math.sin(E), 0]), d = V.len(v), k = S.k * Math.pow(d, S.pow - 1); S.star.S = V.mul(v, -q.fa * k); S.star2.S = V.mul(v, q.fb * k); } else S.star.S = [0, 0, 0];
  for (const b of S.planets) {
    const p = b.p; b.E = solveKepler(X.phase(b, jd), p.e); const c = Math.cos(b.E) - p.e, s = Math.sin(b.E); b.au = toScene([b.Pv[0] * c + b.Qv[0] * s, b.Pv[1] * c + b.Qv[1] * s, 0]); b.S = map(b.au); b.sun = V.norm(V.sub(S.star.S, b.S)); b.r = glog(b.Rv, b.Rt, t);
    b.az = Math.atan2(b.sun[2], b.sun[0]); b.fast = Math.abs(rate) / 86400 / p.P > .8; b.vis = clamp(b.vis + (b.fast || !b.painted ? -1 : 1) * dt * 2.5, 0, 1);
    if (p.locked) { const Y = [0, 1, 0], Xx = V.norm([b.sun[0], 0, b.sun[2]]); orient(b, Xx, Y); } else { b.spin += clamp(rate / 3600 * .26, -1, 1) * .32 * dt; const Y = b.pole, a = V.norm(V.cross(Y, [.3, .1, 1])), z = V.cross(a, Y), k = b.spin; orient(b, V.add(V.mul(a, Math.cos(k)), V.mul(z, Math.sin(k))), Y); }
  }
  if (S.beam) S.spin += dt * 5.2;
};

// ---------- drawing ----------
function aim(rig, near, far, toSky) {
  const th = Math.tan(FOV * DEG / 2) / (rig.lens || 1), F = rig.fwd, R = V.norm(V.cross(F, [0, 1, 0])), Q = V.cross(R, F), L = M.lensU; cam.fov = 2 * Math.atan(th) / DEG; cam.near = near; cam.far = far; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = rig.shift[0]; cam.projectionMatrix.elements[9] = rig.shift[1];
  const m = new THREE.Matrix4(); m.set(R[0], Q[0], -F[0], 0, R[1], Q[1], -F[1], 0, R[2], Q[2], -F[2], 0, 0, 0, 0, 1); cam.position.set(0, 0, 0); cam.quaternion.setFromRotationMatrix(m); cam.updateMatrixWorld();
  const row = r => [R, Q, V.mul(F, -1)].map(v => V.dot(toSky[r], v)); L.uCam.value.set(...row(0), ...row(1), ...row(2)); L.uTan.value.set(th * cam.aspect, th); L.uShift.value.set(...rig.shift); L.uPix.value = 2 * th / RT.h; L.tSky.value = X.sky2; U.clip.value.set(0, 0, 0, -1); U.px.value = 2 * th / RT.ch * .75; return th;
}
const show = (rig, s, sky_) => { cam.layers.set(1); gl3.setRenderTarget(RT.back); gl3.render(s, cam); const L = M.lensU; L.uSky.value = sky_; L.tBack.value = RT.back.texture; L.tFront.value = M.empty; pass(M.comp, RT.mix); cam.fov = FOV; develop(rig); };
const ease = (m, goal, dt, k = 4) => { const u = m.material.uniforms.uA; u.value = lerp(u.value, goal, Math.min(1, dt * k)); m.visible = u.value > .003; };

X.drawSystem = (rig, dt) => {
  const S = X.cur, O = world.origin = rig.eye, rel = p => V.sub(p, O), th0 = Math.tan(FOV * DEG / 2) / (rig.lens || 1), dpr = RT.h / RT.ch; world.time += dt; U.time.value = world.time; U.fill.value = lerp(U.fill.value, rig.id === 'star' ? .06 : .02, Math.min(1, dt * 2)); let near = 1e9;
  for (const o of [A, B2]) { const on = o === S.star || o === S.star2; o.mesh.visible = o.glow.visible = on; if (!on) continue; const P = o.P3 = rel(o.S), d = o.dist = V.len(P), r = o.r, s = Math.max(r * (S.beam ? 9 : 5.6), d * .012), q = o.mesh.material.uniforms, g = o.glow.material.uniforms; near = Math.min(near, Math.max(d - r * 1.08, r * .04)); o.mesh.position.set(...P); o.mesh.scale.setScalar(r); q.uTint.value.set(...V.mul(o.tint, S.beam || S.kind === 'White dwarf' ? 1.5 : 1)); g.uCtr.value.set(...P); g.uSize.value = s; g.uR.value = r / s; g.uK.value = 1.35; g.uCol.value.set(o.tint[0], o.tint[1] * .78, o.tint[2] * .66); }
  for (const b of S.planets) {
    const P = b.P3 = rel(b.S), d = b.dist = V.len(P), r = b.r * Math.max(b.vis, 1e-4), [Xx, Y, Z] = b.axes, s = b.sun, u = b.u, vis = b.vis > .01; b.mesh.visible = vis; if (vis) near = Math.min(near, Math.max(d - r * 1.08, d * .02, r * .04));
    b.mesh.position.set(...P); b.mesh.quaternion.copy(b.q); b.mesh.scale.setScalar(r); u.uSun.value.set(...s); u.uSunL.value.set(V.dot(s, Xx), V.dot(s, Y), V.dot(s, Z)); u.uAx.value.set(Xx[0], Y[0], Z[0], Xx[1], Y[1], Z[1], Xx[2], Y[2], Z[2]);
    if (b.air) { const a = b.air.material.uniforms, k = b.atm[2] + (b.atm[2] - 1) * 1.2; b.air.position.set(...P); b.air.quaternion.copy(b.q); b.air.scale.setScalar(r * k); a.uCtr.value.set(...P); a.uIn.value = r; a.uOut.value = r * k; b.air.visible = vis && r / d > .002; }
    const l = b.line.material.uniforms, on = world.show.orbits ? b.id === rig.id ? .9 : rig.id === 'star' || !rig.id ? .62 : .26 : 0; b.lineA = lerp(b.lineA, on * (rig.lens > 3 ? .0 : 1), Math.min(1, dt * 5)); l.uP.value.set(...toScene(b.Pv)); l.uQ.value.set(...toScene(b.Qv)); l.uE.value = b.p.e; l.uE0.value = b.E; l.uK.value = S.k; l.uPow.value = S.pow; l.uC.value.set(-O[0], -O[1], -O[2]); l.uA.value = b.lineA; b.line.visible = b.lineA > .004;
  }
  const at = a => S.k * Math.pow(a, S.pow), quiet = rig.lens > 3 ? 0 : 1;
  { const u = band.material.uniforms; ease(band, S.zone && world.show.life ? .26 * quiet * (rig.id === 'all' || !rig.id ? 1 : .3) * smooth(.02, .16, Math.abs(O[1]) / at(S.zone[1])) : 0, dt); if (S.zone) { u.uR0.value = at(S.zone[0]); u.uR1.value = at(S.zone[1]); u.uC.value.set(-O[0], -O[1], -O[2]); S.zoneR = (u.uR0.value + u.uR1.value) / 2; } }
  { const u = au.material.uniforms; ease(au, S.earth && world.show.orbits ? .34 * quiet : 0, dt); S.earthR = at(1); u.uP.value.set(S.earthR, 0, 0); u.uQ.value.set(0, 0, S.earthR); u.uC.value.set(-O[0], -O[1], -O[2]); }
  { const u = dust.material.uniforms; ease(dust, S.dust ? .5 * S.dust.k * quiet : 0, dt); if (S.dust) { u.uR0.value = at(S.dust.r0); u.uR1.value = at(S.dust.r1); u.uC.value.set(-O[0], -O[1], -O[2]); const v = rubble.material.uniforms; v.uD.value = S.jd - 2461000; v.uK.value = S.k; v.uPow.value = S.pow; v.uC.value.set(-O[0], -O[1], -O[2]); v.uPx.value = .18 / (2 * th0 / RT.ch) * dpr; v.uA.value = rubble.base[1]; } }
  beams.forEach((m, i) => { m.visible = !!S.beam; if (!S.beam) return; const u = m.material.uniforms, a = S.spin, n = V.mul(V.norm([Math.cos(a) * .82, .57, Math.sin(a) * .82]), i ? -1 : 1), P = rel(S.star.S); u.uA.value.set(...V.add(P, V.mul(n, S.star.r * .6))); u.uB.value.set(...V.add(P, V.mul(n, 34))); u.uW.value = 3.4; u.uK.value = 1.25; });
  sky.material.uniforms.uPx.value = dpr; sky.material.uniforms.uA.value = 1;
  aim(rig, clamp(near * .5, 1e-6, 50), 2e4, S.toSky); show(rig, sysScene, 1);
};

let volRT;
X.drawMap = (rig, dt, target) => {
  const O = world.origin = rig.eye, rel = p => V.sub(p, O), D = rig.d, th = Math.tan(FOV * DEG / 2), pix = 2 * th / RT.h, dpr = RT.h / RT.ch; world.time += dt; U.time.value = world.time; rig.lens = 1;
  aim(rig, Math.max(1e-5, D * 2e-3), Math.max(4e9, D * 50), [0, 1, 2].map(r => [G[0][r], G[2][r], -G[1][r]]));
  const inMW = V.len(rel(GC)) < 1.3e5, far = inMW ? smooth(1800, 16000, D) : 1; X.outside = far;
  // galaxies, at a smaller size: they are soft, and this keeps slower graphics cards happy
  const vs = small || lite || world.scale < .9 ? .5 : .8, w = Math.max(2, RT.w * vs | 0), h = Math.max(2, RT.h * vs | 0); if (!volRT || volRT.width !== w || volRT.height !== h) { volRT && volRT.dispose(); volRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter }); }
  const parts = []; for (const g of GALAXIES) { parts.push(g); if (g.pal) parts.push(g.pal); }
  for (const g of parts) {
    const P = g.P3 = rel(g.at3), d = g.dist = V.len(P), true_ = g.R / d / pix, k = g.mate && !g.tex && g.mate.id ? 1 : Math.max(1, 3.4 * dpr / true_), R = g.r = g.R * k, u = g.m.material.uniforms, dim = clamp(true_ / 3 + .35, .35, 1); g.m.visible = (g.mw ? far > .01 : D > 2e4 || g === target) && true_ > .006; if (!g.m.visible) continue;
    u.uCtr.value.set(...P); u.uBox.value.set(R * 1.02, R * g.boxY, R * 1.02); const o = V.mul(P, -1 / R); u.uO.value.set(V.dot(o, g.ax[0]), V.dot(o, g.ax[1]), V.dot(o, g.ax[2])); u.uK.value = (g.mw ? far : 1) * dim; const N = u.tGal.value.N || 1; u.uLod.value = Math.max(0, Math.log2(N / 2 * pix / vs * d / R * .6)); g.m.renderOrder = -Math.log10(d) * 100;
  }
  cam.layers.set(1); gl3.setRenderTarget(volRT); gl3.render(volScene, cam); vol.material.uniforms.t.value = volRT.texture;
  const dot = (m, a, ref) => { const u = m.material.uniforms; u.uEye.value.set(...O); u.uPx.value = dpr; u.uA.value = a; u.uRef.value = ref; m.visible = a > .004; };
  dot(dots, lerp(1, .16, smooth(2500, 6e4, D)) * (1 - smooth(9e4, 9e5, D)), D); dot(stars, (1 - smooth(1200, 9000, D)) * .9, D);
  { const u = stems.material.uniforms; u.uEye.value.set(...O); u.uD.value = D; u.uA.value = world.show.rings ? .20 * (1 - smooth(400, 2500, D)) * smooth(1.5, 12, D) : 0; stems.visible = u.uA.value > .01; }
  { const u = field.material.uniforms; u.uEye.value.set(...O); u.uPx.value = dpr; u.uPix.value = pix; u.uA.value = Math.max(smooth(1.5e6, 1.6e7, D), .34 * far); field.visible = u.uA.value > .004; }
  // single stars of the galaxy in view
  const g = target && target.tex ? target : inMW || !target ? GALAXIES[0] : null, u = sparks.material.uniforms, near = g ? smooth(9, 2.6, g.dist / g.R) * (g.mw ? far : 1) : 0; sparks.visible = near > .01; if (sparks.visible) { u.tGal.value = g.m.material.uniforms.tGal.value; u.uCtr.value.set(...g.P3); u.uRot.value.copy(g.m.material.uniforms.uRot.value); u.uR.value = g.R; u.uPx.value = dpr; u.uH.value = g.vol.h; u.uA.value = near * .5; u.uSize.value = clamp(1.6 * g.R / g.dist, .7, 1.5); }
  const jet = (m, s) => { const j = target && target.jet; m.visible = !!j; if (!j) return; const q = m.material.uniforms, n = V.norm(V.add(V.mul(target.ax[1], target.id === 'm87' ? .25 : 1), V.mul(target.ax[0], target.id === 'm87' ? .9 : .15))); q.uA.value.set(...target.P3); q.uB.value.set(...V.add(target.P3, V.mul(n, s * j[0] * target.R))); q.uW.value = j[1] * target.R * 2; q.uK.value = s < 0 && target.id === 'm87' ? 0 : j[2]; }; jet(X.jet, 1); jet(X.jet2, -1);
  for (const o of loops) { const q = o.material.uniforms, x = Math.abs(Math.log10(D / o.R / 1.6)); ease(o, world.show.rings && rig.id !== 'gal' ? .5 * smooth(1.05, .35, x) * (o.R === 1e4 ? .6 : 1) : 0, dt); q.uP.value.set(o.R, 0, 0); q.uQ.value.set(0, 0, o.R); q.uC.value.set(-O[0], -O[1], -O[2]); }
  const beam = (m, p, c, R, k) => { const q = m.material.uniforms, P = rel(p), d = V.len(P), s = Math.max(R, d * .013 * k); m.visible = k > .01; q.uCtr.value.set(...P); q.uSize.value = s; q.uR.value = Math.max(R * .14 / s, .05); q.uK.value = 1.7 * Math.min(1, k); q.uCol.value.set(...c); };
  beam(here, [0, 0, 0], [1, .72, .36], .012, 1 - smooth(2e5, 2e6, D)); X.goal ? beam(X.beacon, X.goal.at, X.goal.c, .012, X.goal.k) : X.beacon.visible = false;
  X.loops = loops; show(rig, mapScene, lerp(.9, .5, smooth(.5, 20, D)) * (1 - far));
};
X.tidy = () => { if (volRT) { volRT.dispose(); volRT = null; } };

// ---------- crossings: when a planet passes in front of its star, as seen from Earth ----------
X.nextCross = (b, jd) => { const p = b.p || b; if (!p.transits) return null; return p.t0 + Math.ceil((jd - p.t0) / p.P) * p.P; };
X.crossing = (s, p) => {   // how deep and how long, from the sizes and the tilt
  const Rs = (s.R || 1) * RS_AU, k = p.R * RE_AU / Rs, w = (p.w || 0) * DEG, r = p.a * (1 - p.e * p.e) / (1 + p.e * Math.sin(w)), b = p.inc === null ? 0 : Math.abs(Math.cos(p.inc * DEG)) * r / Rs, b_ = Math.min(b, .8), v = Math.sqrt(1 - p.e * p.e) / (1 + p.e * Math.sin(w)), h = Math.sqrt(Math.max(.02, (1 + k) ** 2 - b_ * b_)) * Rs / p.a;
  return { k, b: b_, depth: k * k, days: p.P / Math.PI * Math.asin(Math.min(1, h)) * v, r };
};
X.glowOf = glowOf; X.dotOf = dotOf; X.keyOf = keyOf; X.toGal = toGal; X.lbVec = lbVec; X.skyVec = skyVec; X.smooth = smooth; X.hash = hash; X.colorOf = colorOf; X.GC = GC;
return X;
})();
