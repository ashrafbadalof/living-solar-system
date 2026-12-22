// Camera, time, interface and the main loop.
{
const VERSION = '2026-12-23.1';
const $ = id => document.getElementById(id), B = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const saved = (() => { try { return JSON.parse(localStorage.getItem('living-solar-system') || '{}'); } catch { return {}; } })();
const boot = window.claude?.hot?.data || {};

const beyond = { on: false, realm: 'home', trueness: () => 0 };

// ---------- time ----------
const clock = { ms: Date.now(), rate: 86400, playing: true, live: false };
const MAXP = 8.2, LIMIT = [Date.UTC(1000, 0, 1), Date.UTC(9999, 11, 30)];
const STEPS = [1, 60, 3600, 21600, 86400, 604800, 2629746, 31557600, 157788000];
const rateOf = x => x < 0 ? -Math.pow(10, -x / 1000 * MAXP) : Math.pow(10, x / 1000 * MAXP);
const posOf = r => Math.round(Math.sign(r) * Math.log10(Math.max(1, Math.abs(r))) / MAXP * 1000);
function rateText(r) {
  const a = Math.abs(r); if (a < 1.5) return r < 0 ? 'Real time, backwards' : 'Real time';
  const [n, u] = a < 58 ? [a, 'second'] : a < 3500 ? [a / 60, 'minute'] : a < 82000 ? [a / 3600, 'hour'] : a < 2.4e6 ? [a / 86400, 'day'] : a < 3.05e7 ? [a / 2629746, 'month'] : [a / 31557600, 'year'];
  const k = n < 9.95 ? Math.round(n * 10) / 10 : Math.round(n);
  return `${r < 0 ? 'Back ' : ''}${k} ${u}${k === 1 ? '' : 's'} a second`;
}
function setRate(r, live) {
  clock.rate = r; clock.live = !!live; clock.playing = true;
  $('speed').value = posOf(r); paintClock();
}
function goTo(ms, rate) { setLife(TODAY); clock.ms = clamp(ms, ...LIMIT); clock.live = false; if (rate) setRate(rate); world.bodies.forEach(b => b.spin = null); placeBodies(jdOf(clock.ms), 0, clock.rate); paintClock(); }
function goLive() { setLife(TODAY); clock.ms = Date.now(); setRate(1, true); world.bodies.forEach(b => b.spin = null); placeBodies(jdOf(clock.ms), 0, 1); }
const dfmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), tfmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' });
let shown = '';
function paintClock() {
  const d = new Date(clock.ms), far = lifeGoal !== TODAY, a = far ? agoText(lifeAge(lifeGoal)) : dfmt.format(d), t = far ? SUN_LIFE[Math.round(lifeGoal)][4] : Math.abs(clock.rate) > 40000 && clock.playing ? '' : tfmt.format(d), s = a + t + clock.playing + clock.rate + clock.live, y = d.getUTCFullYear();
  if (s === shown) return; shown = s;
  $('date').textContent = a; $('time').textContent = t || (clock.rate < 0 ? 'Rewinding' : 'Fast-forwarding');
  $('rate').textContent = clock.playing ? rateText(clock.rate) : 'Paused'; $('speed').setAttribute('aria-valuetext', rateText(clock.rate));
  $('now').classList.toggle('live', clock.live && clock.playing && !far);
  $('play').setAttribute('aria-label', clock.playing ? 'Pause' : 'Play'); $('play-i').setAttribute('d', clock.playing ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M7 4.5v15l12-7.5z');
  if (!beyond.on) $('status').textContent = far ? 'Where the planets are is only for show this far away' : y > 3000 ? 'Outer planets are a rough guide this far ahead' : clock.live && clock.playing ? 'Live: every planet where it is right now' : Math.abs(clock.ms - Date.now()) < 6e4 ? 'Every planet where it is right now' : 'Real positions for this date';
}
function togglePlay() { clock.playing = !clock.playing; if (clock.playing && clock.live) clock.ms = Date.now(); paintClock(); }
function stepRate(dir) {
  const all = [...STEPS.map(s => -s).reverse(), ...STEPS], r = clock.rate;
  const next = dir > 0 ? all.find(s => s > r * (r > 0 ? 1.02 : .98)) : all.slice().reverse().find(s => s < r * (r > 0 ? .98 : 1.02));
  if (next !== undefined) setRate(next);
}

// ---------- the Sun's age: a place in SUN_LIFE, 1 = today ----------
const TODAY = 1; let lifeGoal = TODAY, lifeNow = TODAY;
const lifeMix = (x, k, log) => { const i = Math.min(SUN_LIFE.length - 2, Math.floor(x)), a = SUN_LIFE[i][k], b = SUN_LIFE[i + 1][k], f = x - i; return log ? Math.exp(lerp(Math.log(a), Math.log(b), f)) : lerp(a, b, f); };
const lifeAge = x => lifeMix(x, 0), agoText = age => { const d = age - SUN_LIFE[1][0], a = Math.abs(d); return a < .0005 ? 'Today' : a < .05 ? `${Math.round(a * 1000)} million years ${d < 0 ? 'ago' : 'ahead'}` : d < 0 ? `${a.toFixed(1)} billion years ago` : `In ${a.toFixed(a < 7 || a > 7.65 ? 1 : 2)} billion years`; };
const GLOWS = [[2300, [.62, .15, .035]], [3400, [.72, .24, .07]], [4600, [.85, .42, .16]], [5700, [1, .8, .5]], [8000, [.95, .95, 1]], [25000, [.62, .76, 1.15]]];
function setLife(x) { lifeGoal = x; if (x !== TODAY && hole.atSun) { hole.atSun = false; hole.mass = 4.3; } }
function ageSun(dt) {
  const d = lifeGoal - lifeNow; if (!d && world.sunlife.mono === (lifeNow === TODAY ? 0 : 1)) return;
  lifeNow = Math.abs(d) < .004 || calm ? lifeGoal : lifeNow + d * (1 - Math.exp(-dt * 3.2)); const x = lifeNow, K = lifeMix(x, 3, 1) + 273, off = Math.min(1, Math.abs(x - TODAY) * 2.5); let i = 0; while (i < GLOWS.length - 2 && K > GLOWS[i + 1][0]) i++;
  world.sunlife = { R: lifeMix(x, 1, 1), L: lifeMix(x, 2, 1), tint: V.mix(GLOWS[i][1], GLOWS[i + 1][1], clamp(Math.log(K / GLOWS[i][0]) / Math.log(GLOWS[i + 1][0] / GLOWS[i][0]), 0, 1)), mono: off, dry: clamp((x - 1.2) / .7, 0, 1) };
}

// ---------- camera: circles a target; yaw th, tilt ph from straight up, distance d ----------
const rig = { id: 'sun', wide: true, free: [0, 0, 0], th: -1.7, ph: 1.0, d: 1500, gth: -1.7, gph: 1.2, gd: 1500, fly: null, eye: [0, 0, 1], fwd: [0, 0, -1], shift: [0, 0], expo: 1, tgt: [0, 0, 0], lens: 1, warp: 0, dark: 0 };
const hole = world.hole, body = () => world.byId[rig.id];
const placeOf = id => beyond.on && id ? beyond.place(id) : id === 'blackhole' ? hole.S : id ? world.byId[id].S : rig.free;
const sizeOf = id => beyond.on && id ? beyond.minD(id) / 1.22 : id === 'blackhole' ? hole.rs * 3 : id ? world.byId[id].r : .02;
const narrow = () => innerWidth < innerHeight ? clamp(innerHeight / innerWidth * .95, 1, 2.1) : 1;
const overview = () => (state.real ? 1480 : 262) * narrow();

function viewFor(id, wide, off, far = 1, face) {
  if (id === 'sun') { const t = hole.on && hole.atSun; return wide ? { d: overview(), th: -1.81, ph: 1.12 } : { d: (t ? hole.rs * 22 : world.byId.sun.r * 5) * narrow(), th: -1.81, ph: t ? 1.42 : 1.38 }; }
  if (id === 'blackhole') return hole.atSun ? { d: hole.rs * 24 * narrow(), th: -1.81, ph: 1.43 } : { d: hole.rs * 25 * narrow(), th: -1.45, ph: 1.50 };
  // arrive on the lit side, with the Sun about 50° off to one side
  if (face) { const g = V.norm(V.sub(face, world.byId[id].S)); return { d: world.byId[id].r * 9 * narrow(), th: Math.atan2(-g[2], -g[0]), ph: 1.34 }; }   // look past it at something else
  const b = world.byId[id], s = b.sun, th = Math.atan2(s[2], s[0]) + (off || (b.model === 'webb' ? 2 : b.ring3 ? .75 : .85)); let ph = 1.36;
  if (b.ring3) { const n = b.axes[1], side = Math.sign(V.dot(s, n)) || 1, f = p => side * V.dot([Math.sin(p) * Math.cos(th), Math.cos(p), Math.sin(p) * Math.sin(th)], n); ph = [1.05, 1.2, 1.35, 1.5, 1.65, 1.8, 1.95].reduce((a, p) => Math.abs(f(p) - .30) < Math.abs(f(a) - .30) ? p : a); }
  return { d: b.r * (b.id === 'saturn' || b.id === 'haumea' ? 7.6 : 4.7) * (b.comet && V.len(b.au) < 2.6 ? lerp(30, 4000, world.trueness) : 1) * far * narrow(), th, ph };
}
function flyTo(id, o = {}) {
  const from = rig.tgt.slice(), v = viewFor(id, o.wide, o.sun, o.far, o.face), near = th => rig.th + ((th - rig.th + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  if (o.d) { v.d = o.d; v.ph = 1.12; } rig.lens = 1; const L = V.len(V.sub(placeOf(id), from));
  if (rig.id === 'blackhole' && id !== rig.id && world.scale < 1) { world.scale = 1; resizeWorld(); }   // the hole is the heaviest thing to draw
  rig.id = id; rig.wide = !!o.wide; rig.last = null;
  rig.fly = { t: 0, dur: calm ? .01 : o.dur || clamp(2.2 + Math.log10(1 + L / v.d) * 1.1, 2.4, 5), from, l0: Math.log(rig.d), l1: Math.log(v.d), th0: rig.th, th1: near(v.th), ph0: rig.ph, ph1: v.ph, hop: Math.max(0, Math.log(Math.max(L, .001) * .55) - (Math.log(rig.d) + Math.log(v.d)) / 2) * .8, steer: true, warp: o.warp };
}
function moveRig(dt) {
  const id = rig.id;
  if (beyond.on ? id && rig.lens < 1.5 && beyond.radius(id) : id && !rig.wide && id !== 'blackhole' && !(id === 'sun' && tab === 'life')) { const r = beyond.on ? beyond.radius(id) : world.byId[id].r; if (rig.last && rig.last !== r) { const k = r / rig.last; rig.d *= k; rig.gd *= k; if (rig.fly) rig.fly.l1 += Math.log(k); } rig.last = r; }
  if (rig.fly) {
    const f = rig.fly; f.t = Math.min(1, f.t + dt / f.dur); const t = f.t, e = t * t * t * (t * (t * 6 - 15) + 10), e2 = clamp(e * 1.15, 0, 1);
    rig.tgt = V.mix(f.from, placeOf(id), e2 * e2 * (3 - 2 * e2));
    rig.d = rig.gd = Math.exp(lerp(f.l0, f.l1, e) + f.hop * Math.sin(Math.PI * t) ** 2);
    if (f.steer) { rig.th = rig.gth = lerp(f.th0, f.th1, e); rig.ph = rig.gph = lerp(f.ph0, f.ph1, e); }
    if (f.warp) { rig.warp = lerp(f.warp[0], f.warp[1], e); rig.dark = Math.pow(rig.warp, 5); } if (f.z1 !== undefined) rig.lens = Math.exp(lerp(f.z0, f.z1, e));
    if (f.t >= 1) { rig.fly = null; if (f.done) { rig.eye = [0, 0, 1]; f.done(); } }
  } else { rig.tgt = placeOf(id).slice(); if (rig.warp && !beyond.busy) { rig.warp = Math.max(0, rig.warp - dt * 2); rig.dark = Math.pow(rig.warp, 5); } }
  const k = calm ? 1 : 1 - Math.exp(-dt * 9);
  rig.gph = clamp(rig.gph, .03, 3.11); rig.gd = clamp(rig.gd, id ? sizeOf(id) * 1.22 : beyond.realm === 'map' ? .08 : .02, beyond.on ? beyond.maxD() : beyond.busy ? 1e5 : lerp(1500, 9000, world.trueness));
  if (B.classList.contains('tour')) rig.gth += dt * .045;
  rig.th += (rig.gth - rig.th) * k; rig.ph += (rig.gph - rig.ph) * k; rig.d *= Math.pow(rig.gd / rig.d, k);
  // keyboard flight
  const m = [0, 0, 0]; if (keys.w) m[2]++; if (keys.s) m[2]--; if (keys.d) m[0]++; if (keys.a) m[0]--; if (keys.e) m[1]++; if (keys.q) m[1]--;
  if (m.some(x => x)) { const v = rig.d * dt * (keys.shift ? 2.4 : .8); drift(m[0] * v, m[1] * v, m[2] * v); }
  const s = Math.sin(rig.ph), dir = [s * Math.cos(rig.th), Math.cos(rig.ph), s * Math.sin(rig.th)];
  rig.eye = V.add(rig.tgt, V.mul(dir, rig.d)); rig.fwd = V.mul(dir, -1);
  // keep the subject centred in the space the panels leave free
  const open = B.classList.contains('info') && !B.classList.contains('tour') && !B.classList.contains('bare') && !rig.wide, p = open ? $('info') : null, low = innerWidth <= 620;
  const want = [p && !low ? Math.min(.45, p.offsetWidth / innerWidth * .78) : 0, B.matches('.tour,.bare') ? 0 : low ? -(p ? .46 : .16) : -.07];
  const q = calm ? 1 : 1 - Math.exp(-dt * 4); rig.shift[0] += (want[0] - rig.shift[0]) * q; rig.shift[1] += (want[1] - rig.shift[1]) * q;
}
function axes() { const F = rig.fwd, R = V.norm(V.cross(F, [0, 1, 0])); return [R, V.cross(R, F), F]; }
function drift(x, y, z) {
  if (beyond.busy) return;
  const [R, U_, F] = axes(); if (rig.id) { rig.free = rig.tgt.slice(); rig.id = null; rig.fly = null; rig.wide = false; beyond.on ? beyond.mark() : markRail(); }
  rig.free = V.add(rig.free, V.add(V.add(V.mul(R, x), V.mul(U_, y)), V.mul(F, z)));
}

// ---------- pointer and keyboard ----------
const cvs = $('c'), pts = new Map(), keys = {}; let moved = 0, pinch = 0;
const px = () => 2 * Math.tan(FOV * DEG / 2) / rig.lens / innerHeight;
cvs.addEventListener('contextmenu', e => e.preventDefault());
cvs.addEventListener('pointerdown', e => { cvs.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; shut(); if (B.classList.contains('tour')) endTour(); });
cvs.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') hoverAt = [e.clientX, e.clientY]; return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
  if (pts.size === 2) {
    const o = [...pts.entries()].find(k => k[0] !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]);
    zoom(a / Math.max(b, 1)); drift(-dx * .5 * rig.d * px(), dy * .5 * rig.d * px(), 0);
  } else if (e.buttons & 2 || e.buttons & 4 || e.shiftKey) { if (moved > 3) drift(-dx * rig.d * px(), dy * rig.d * px(), 0); }
  else if (moved > (e.pointerType === 'mouse' ? 3 : 8)) { if (rig.fly) rig.fly.steer = false; rig.gth += dx * .0052; rig.gph -= dy * .0052; cvs.classList.add('drag'); }
  p[0] = e.clientX; p[1] = e.clientY;
});
const up = e => { const had = pts.delete(e.pointerId); cvs.classList.remove('drag'); if (had && e.type === 'pointerup' && moved < (e.pointerType === 'mouse' ? 6 : 16) && !pts.size && e.button === 0) { const h = beyond.on ? beyond.pick(e.clientX, e.clientY) : pick(e.clientX, e.clientY); if (h) beyond.on ? beyond.goHit(h) : visit(h); } };
cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
function zoom(f) { if (beyond.push(f)) return; if (rig.fly) { rig.fly = null; if (rig.id) rig.gd = rig.d; } rig.gd *= f; }
cvs.addEventListener('wheel', e => { e.preventDefault(); if (B.classList.contains('tour')) endTour(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * .0017)); }, { passive: false });

addEventListener('keydown', e => {
  if (e.target.matches?.('input') && e.target.type !== 'range' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(); if ('wasdqe'.includes(k) && k.length === 1) { keys[k] = 1; return; } keys.shift = e.shiftKey; if (beyond.key(k)) { e.preventDefault(); return; }
  if (k === ' ') { if (e.target.matches?.('button')) return; e.preventDefault(); togglePlay(); }
  else if (k === '[') stepRate(-1); else if (k === ']') stepRate(1);
  else if (/^\d$/.test(k)) visit(PLANETS[+k].id); else if (k === 'b') visit('blackhole');
  else if (k === 'o') toggle('orbits'); else if (k === 'l') toggle('labels'); else if (k === 'i') toggle('info'); else if (k === 't') toggle('real'); else if (k === 'c') toggle('figures'); else if (k === 'z') toggle('zones'); else if (k === 'j') $('jump-btn').click();
  else if (k === 'h') B.classList.toggle('bare');
  else if (k === 'escape') { if (!closeAny()) home(); }
});
function closeAny() { if (Object.keys(pops).some(p => !$(p).hidden) || $('view').classList.contains('open')) shut(); else if (B.classList.contains('tour')) endTour(); else if (B.classList.contains('bare')) B.classList.remove('bare'); else return false; return true; }
addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; keys.shift = e.shiftKey; });
addEventListener('blur', () => { for (const k in keys) delete keys[k]; });

function screenOf(P) {
  const [R, U_, F] = axes(), z = V.dot(P, F), t = Math.tan(FOV * DEG / 2) / rig.lens; if (z <= 0) return null;
  return [((V.dot(P, R) / z / (t * innerWidth / innerHeight) - rig.shift[0]) * .5 + .5) * innerWidth, (.5 - (V.dot(P, U_) / z / t - rig.shift[1]) * .5) * innerHeight, z];
}
function pick(x, y) {
  let best = null, score = 1e9;
  const test = (id, P, r, min) => { const s = screenOf(P); if (!s) return; const R = r / s[2] / px(), d = Math.hypot(s[0] - x, s[1] - y); if (d < Math.max(R, min)) { const v = d < R ? s[2] * 1e-6 - 1e3 : d; if (v < score) { score = v; best = id; } } };
  for (const b of world.bodies) if (b.P3 && b.mesh.visible && b.vis > .5 && (!b.isMoon || labelOn(b)) && (!b.group || labels.get(b.id).cls.includes('on') || b.r / b.dist > px() * 2)) test(b.id, b.P3, b.r, b.isMoon ? 9 : b.group ? 12 : 16);
  if (hole.on) test('blackhole', V.sub(hole.S, rig.eye), hole.rs * 4, 18);
  return best;
}

// ---------- floating names ----------
const labels = new Map(); let hoverAt = null;
function makeLabels() {
  for (const b of [...world.bodies, HOLE]) {
    const el = document.createElement('button'); el.type = 'button'; el.tabIndex = -1; el.className = ''; el.style.setProperty('--lc', b.c); el.innerHTML = '<i></i><span></span>'; el.lastChild.textContent = b.short || b.name; el.onclick = () => visit(b.id); $('labels').append(el); labels.set(b.id, { el, w: (b.short || b.name).length * 7.6 + 14, s: el.lastChild, cls: '' });
  }
  for (const [t, c, at] of [...world.figs.map(f => [f.name, '', () => world.show.figures && V.mul(f.dir, 1e4)]),
    ['Water could be liquid here', 'zone', () => { const R = axes()[0], h = V.norm([R[0], 0, R[2]]); return world.show.zones && world.zoneR && V.sub(V.mul(h, (world.zoneR[0] + world.zoneR[1]) / 2), rig.eye); }],
    ['The solar wind ends about here', 'wind', () => { const [R, U_, F] = axes(); return world.show.zones && world.zoneR && V.sub(V.mul(V.add(V.add(V.mul(F, .8), V.mul(R, .3)), V.mul(U_, .52)), world.zoneR[2]), rig.eye); }]]) {
    const el = document.createElement('em'); el.textContent = t; el.className = c; $('labels').append(el); notes.push({ el, c, at, on: false });
  }
}
const notes = [];
// spacecraft, comets and small worlds are named in the wide view, near the camera, or when their list is open
const grpOn = b => b.vis > .5 && !b.gone && (rig.wide || !rig.id || b.id === sel || b.id === world.guest || b.group === world.group || b.host && b.host.id === rig.id && b.nearW < .8 || b.r / b.dist > px() * 3);
const labelOn = b => { const p = b.parent; if (!world.show.moons || b.vis < .9 || p.id !== rig.id && b.id !== rig.id && world.byId[rig.id]?.parent !== p && p.dist > rig.d * 4) return false; return V.len(V.sub(b.S, p.S)) / b.dist / px() > (p.r / p.dist / px()) + 14 && b.a / p.R > 0 && V.len(b.lx) / p.dist / px() > 46; };
function paintLabels() {
  const boxes = [], list = [...world.bodies].map(b => ({ b, id: b.id, P: b.P3, r: b.r, moon: b.isMoon })); if (hole.on) list.push({ id: 'blackhole', P: V.sub(hole.S, rig.eye), r: hole.rs * 2.6 }); const right = B.matches('.info:not(.wide)') && innerWidth > 620 ? innerWidth - $('info').offsetWidth * .86 : innerWidth, left = innerWidth > 940 ? 165 : -20, mid = innerHeight / 2;
  const rank = o => o.id === sel ? 0 : o.id === 'sun' ? 1 : o.id === 'blackhole' ? 2 : o.id === world.guest ? 2.5 : o.moon ? 20 - o.r : o.b.group ? (o.b.group === world.group ? 6 : 9) : 3; list.sort((a, b) => rank(a) - rank(b));
  for (const o of list) {
    const L = labels.get(o.id), s = screenOf(o.P); let on = showLabels && s && s[0] < right && (s[0] > left || Math.abs(s[1] - mid) > 235) && s[0] > -20 && s[1] > 0 && s[1] < innerHeight && !(o.id === 'sun' && hole.on && hole.atSun) && (!o.moon || labelOn(o.b)) && !(o.b && o.b.gone) && (!o.b || !o.b.group || grpOn(o.b)), R = 0;
    if (on) {
      R = o.r / s[2] / px(); const len = V.len(o.P);
      if (R > innerHeight * (o.id === 'blackhole' ? .045 : .13)) on = false;
      if (on) for (const q of world.bodies) { if (q.id === o.id || !q.mesh.visible || q.dist > len) continue; const t = V.dot(q.P3, o.P) / len; if (t > 0 && V.len(V.sub(q.P3, V.mul(o.P, t / len))) < q.r) { on = false; break; } }
      if (on) { const x = s[0] + R * .75 + 5, y = s[1], box = [x, y - 11, x + L.w, y + 11]; if (boxes.some(k => k[0] < box[2] && k[2] > box[0] && k[1] < box[3] && k[3] > box[1])) on = false; else boxes.push(box); }
    }
    const cls = (o.moon || o.b && o.b.group && o.id !== sel ? 'moon ' : '') + (on ? 'on ' : '') + (R < 2 ? 'dot ' : '') + (o.id === sel ? 'sel' : ''); if (cls !== L.cls) L.el.className = L.cls = cls;
    if (on) { L.el.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`; L.s.style.transform = `translateX(${(R * .75 + 5).toFixed(1)}px)`; }
  }
  for (const n of notes) {
    const P = n.at(), s = P && screenOf(P), on = !!(showLabels && s && s[0] > left && s[0] < right - 60 && s[1] > 40 && s[1] < innerHeight - 130 && !world.bodies.some(b => b.mesh.visible && b.r / b.dist > px() * 12 && b.dist < V.len(P) && V.len(V.sub(V.mul(b.P3, 1 / b.dist), V.norm(P))) < b.r / b.dist) && !boxes.some(k => k[0] < s[0] + 90 && k[2] > s[0] && k[1] < s[1] + 12 && k[3] > s[1] - 12));
    if (on !== n.on) { n.on = on; n.el.classList.toggle('on', on); } if (on) { n.el.style.transform = `translate(${s[0].toFixed(1)}px,${(s[1] - 10).toFixed(1)}px)`; boxes.push([s[0], s[1] - 11, s[0] + n.el.textContent.length * 7, s[1] + 11]); }
  }
  for (const [id, L] of labels) if (id === 'blackhole' && !hole.on && L.cls) L.el.className = L.cls = '';
}

// ---------- choosing a place ----------
let sel = 'sun', showLabels = true;
const dataOf = id => id === 'blackhole' ? HOLE : world.byId[id];
let tab = 'now', spot = null; const landed = () => { $('rail').innerHTML = ''; makeRail(); placeBodies(jdOf(clock.ms), .016, clock.rate); shown = ''; };   // spot: the event being watched
function visit(id, o = {}) {
  if (beyond.on || beyond.busy && !o.warp && !rig.id) return beyond.toHome(w => visit(id, { ...o, ...w }));
  if (id === 'blackhole' && !hole.on) toggle('hole', true);
  if (id === 'sun' && hole.on && hole.atSun) id = 'blackhole';
  const b = dataOf(id); if (b.gone) setLife(TODAY); if (b.craft && jdOf(clock.ms) < b.t0) { goTo(msOf(b.t0 + 1)); placeBodies(jdOf(clock.ms), .016, clock.rate); }
  if (!o.event) { spot = null; world.guest = ''; } if (id !== sel && !o.event) tab = tabsOf(id).some(t => t[0] === tab) && tab !== 'life' ? tab : 'now';
  sel = world.sel = id; if (b.group) openGroup(b.group); flyTo(id, o); markRail(); if (!B.classList.contains('tour')) drawInfo(); B.style.setProperty('--c', b.c);
  try { history.replaceState(null, '', '#' + id); } catch {}
}
function home(o) { if (beyond.on) return beyond.toHome(w => home(w)); sel = 'sun'; world.sel = world.guest = ''; spot = null; if (tab === 'life') tab = 'now'; flyTo('sun', { wide: true, ...o }); markRail(); drawInfo(); B.style.setProperty('--c', PLANETS[0].c); try { history.replaceState(null, '', '#system'); } catch {} }
function openGroup(g) { world.group = g; for (const k of $('rail').querySelectorAll('.kids')) { const on = k.dataset.g === g; k.classList.toggle('open', on); k.previousElementSibling.setAttribute('aria-expanded', on); } }
function markRail() {
  B.classList.toggle('wide', rig.wide); const box = $('rail');
  box.querySelectorAll('[data-id]').forEach(b => {
    const on = rig.wide ? b.dataset.id === 'all' : b.dataset.id === (world.byId[rig.id]?.parent?.id || rig.id); b.setAttribute('aria-current', on); if (!on) return; const how = calm ? 'auto' : 'smooth';
    innerWidth <= 940 ? box.scrollTo({ left: b.offsetLeft - innerWidth / 2 + b.offsetWidth / 2, behavior: how }) : box.scrollTo({ top: b.offsetTop - box.clientHeight / 2, behavior: how });
  });
}
function makeRail() {
  const size = b => b.craft ? 5 : Math.round(clamp(3 + Math.log10(b.R / 1000) * 5, 4, 16)), row = b => `<button type="button" data-id="${b.id}"><i style="--s:${size(b)}px;--bc:${b.c}"></i>${b.short && b.craft ? b.short : b.id === 'comet67p' ? '67P' : b.name}</button>`, all = [...PLANETS, ...MINORS, ...CRAFT];
  $('rail').innerHTML = `<button type="button" data-id="all"><i style="--s:0px"></i>Whole system</button>` + PLANETS.filter(b => !b.group).map(row).join('') + `<button type="button" class="hole" data-id="blackhole"><i style="--s:9px;--bc:${HOLE.c}"></i>Black hole</button>`
    + GROUPS.map(([g, name]) => `<button type="button" class="grp" aria-expanded="false">${name}</button><div class="kids" data-g="${g}">${all.filter(b => b.group === g).map(row).join('')}</div>`).join('');
  $('rail').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('grp')) { const k = b.nextElementSibling, open = k.classList.contains('open'); openGroup(open ? '' : k.dataset.g); if (!open && innerWidth > 940) k.lastElementChild.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } else b.dataset.id === 'all' ? home() : visit(b.dataset.id); };
}

// ---------- going to an event ----------
const jdNow = () => jdOf(clock.ms);
// e: { jd, text, sub, go, rate, lead, sun, flyby, ids }
function goEvent(e) {
  shut(); const h = e.flyby && hitsOf(BODY[e.flyby]).filter(h => h.id === e.go).sort((a, b) => Math.abs(a.jd - e.jd) - Math.abs(b.jd - e.jd))[0]; let jd = e.jd - (e.lead || 0), rate = e.rate || 3600;
  if (h) { const s = V.len(h.r) / V.len(h.v); rate = clamp(s / 3.2, 300, 7200); jd = h.jd - s * 2.6 / 86400; }   // slow enough to watch it swing past
  goTo(msOf(jd), Math.round(rate)); world.guest = h ? e.flyby : ''; spot = e; tab = 'now'; placeBodies(jdNow(), .016, rate);
  const face = e.ids && e.ids.map(i => world.byId[i].S).reduce(V.add); visit(e.go, { event: 1, sun: h ? .6 : e.sun, far: h ? 2.7 : 1, face: face && V.mul(face, 1 / e.ids.length) });
}
const fromMoment = m => ({ jd: jdOf(Date.parse(m.d)), text: m.t, sub: m.s, go: m.go, rate: m.rate, sun: m.sun, utc: 1, flyby: m.guest, ids: m.sky && m.sky.split(' '), when: m.when });
const shortFmt = { day: 'numeric', month: 'short', year: 'numeric' }, shortDate = new Intl.DateTimeFormat('en-GB', shortFmt), shortUTC = new Intl.DateTimeFormat('en-GB', { ...shortFmt, timeZone: 'UTC' }), monthDate = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }), longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateOf = e => e.when || (e.utc || e.flyby ? shortUTC : shortDate).format(new Date(msOf(e.jd)));   // worked-out events in local time, like the clock
const eventList = (list, key) => `<div class="list" data-list="${key}">${list.map((e, i) => `<button type="button" data-i="${i}"${e.big ? ' class="big"' : ''}><b>${e.text}<small>${e.sub}</small></b><span>${dateOf(e)}</span></button>`).join('')}</div>`;

let dtab = 'next', ahead = { list: [], to: 0 };
function drawDates() {
  $('dtabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === dtab)); const box = $('events');
  if (dtab === 'next') { ahead = { list: [], to: jdNow() }; moreDates(); return; }
  if (dtab === 'deep') box.innerHTML = '<p class="sub">Watch the Sun age. Ages come from a 2008 study of how stars like ours change.</p><div class="list">' + SUN_LIFE.map((s, i) => `<button type="button" data-life="${i}"><b>${s[4]}<small>${s[5]}</small></b><span>${agoText(s[0])}</span></button>`).join('') + '</div>';
  else { const flat = []; box.innerHTML = MOMENTS[dtab].map(([t, l]) => { const from = flat.length; flat.push(...l.map(fromMoment)); return `<h2>${t}</h2>` + eventList(l.map(fromMoment), 'm').replace(/data-i="(\d+)"/g, (_, n) => `data-i="${from + +n}"`); }).join(''); ahead = { list: flat, to: 0 }; }
}
function moreDates() {
  const had = ahead.list.length; while (ahead.list.length < had + 14 && ahead.to < jdOf(LIMIT[1])) { ahead.list.push(...ALM.upcoming(ahead.to, ahead.to + 240)); ahead.to += 240; }
  $('events').innerHTML = `<p class="sub">Worked out from the orbits, starting at ${dfmt.format(new Date(clock.ms))}.</p>` + eventList(ahead.list, 'n') + '<button type="button" id="more">Show more</button>';
}
$('dtabs').onclick = e => { const b = e.target.closest('button'); if (b) { dtab = b.dataset.d; drawDates(); $('jump').scrollTop = 0; } };
$('events').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'more') return moreDates(); if (b.dataset.life) { shut(); tab = 'life'; setLife(+b.dataset.life); visit('sun', { event: 1, d: 190 * narrow() }); } else goEvent(ahead.list[b.dataset.i]); };

// ---------- facts ----------
const num = (x, d = 0) => x.toLocaleString('en', { maximumFractionDigits: d }), kmText = k => k >= 1e9 ? (k / 1e9 >= 100 ? num(k / 1e9) : (k / 1e9).toFixed(2)) + ' billion km' : k >= 1e6 ? (k / 1e6).toFixed(1) + ' million km' : num(Math.round(k)) + ' km';
const lagText = s => s < 5400 ? `${Math.floor(s / 60)} min ${Math.floor(s % 60)} s` : s < 172800 ? `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min` : `${num(s / 86400, 1)} days`;
const rows = r => '<dl>' + r.map(([a, b, id]) => `<div><dt>${a}</dt><dd${id ? ` id="${id}"` : ''}>${b}</dd></div>`).join('') + '</dl>';
function sizeArt(b) {
  if (b.comet || b.R < 100) return '';
  const o = b.id === 'earth' ? world.byId.moon : world.byId.earth, m = Math.max(b.R, o.R), H = 86, r1 = Math.max(.8, b.R / m * H / 2), r2 = Math.max(.8, o.R / m * H / 2), x2 = 2 * r1 + 34 + r2, ratio = b.R / o.R;
  const t = ratio >= 1 ? `${ratio < 10 ? ratio.toFixed(1) : Math.round(ratio)} times as wide as ${o.id === 'moon' ? 'the Moon' : 'Earth'}` : `${Math.round(ratio * 100)}% as wide as Earth`;
  return `<h3>${t}</h3><svg class="size" role="img" aria-label="${b.name} drawn to scale beside ${o.name}"><circle cx="${r1}" cy="50" r="${r1}" fill="${b.c}"/><circle cx="${x2}" cy="50" r="${r2}" fill="${o.c}"/><text x="${x2 + r2 + 10}" y="55">${o.name}</text></svg>`;
}
const deepOf = b => { const d = DEPTH[b.id] || {}; return { ...d, wow: b.wow || d.wow, log: b.log || d.log }; };
function tabsOf(id) { if (id === 'blackhole') return []; const d = deepOf(dataOf(id)); return [['now', 'Now'], ['facts', 'Facts'], ...(d.in || d.air ? [['inside', 'Inside']] : []), ...(d.log ? [['log', 'History']] : []), ...(id === 'sun' ? [['life', 'Life']] : [])]; }
const wowList = w => w ? `<h3>Worth knowing</h3><ul class="wow">${w.map(x => `<li>${x}</li>`).join('')}</ul>` : '';

function drawInfo() {
  if (beyond.on) return beyond.info();
  const el = $('facts'), b = dataOf(sel);
  if (sel === 'blackhole') {
    const max = hole.atSun ? 1.4 : 10; el.innerHTML = `<h2>${b.name}</h2><p class="kind">${b.kind}</p><p class="blurb">${hole.atSun ? 'The Sun is gone and a black hole sits in its place. The planets keep circling as before: from far away, only mass matters, not what holds it.' : b.blurb}</p>
      <label for="mass"><span>Mass</span><output id="mass-o"></output></label><input id="mass" type="range" min="0.3" max="${max}" step="0.1" value="${hole.mass}">
      <div class="seg"><button type="button" data-h="bend" aria-pressed="${hole.bendGoal > .5}">Bend light</button><button type="button" data-h="disk" aria-pressed="${hole.diskGoal > .5}">Glowing disk</button></div>
      <div class="seg"><button type="button" data-h="far" aria-pressed="${!hole.atSun}">Beyond Pluto</button><button type="button" data-h="sun" aria-pressed="${hole.atSun}">In place of the Sun</button></div>
      <h3>What you are seeing</h3>${rows([['Event horizon, across', '', 'h-w'], ['Dark shadow, across', '', 'h-s'], ['Light can circle it at', '1.5 × horizon radius'], ['Gas orbits the inner disk at', 'about half the speed of light']])}
      <p class="note">The disk looks bent over the top because light from its far side is pulled up and around. The side turning toward you is brighter.</p>
      <p class="note">${hole.atSun ? 'For this swap the mass is far above the Sun’s so that you can see it. The planets move as if it weighed one Sun.' : 'Its pull on the planets is switched off here. A real one this close would tear the solar system apart.'}</p>${wowList(b.wow)}`;
    $('mass').oninput = e => { hole.mass = +e.target.value; massText(); }; massText();
    el.querySelectorAll('[data-h]').forEach(k => k.onclick = () => { const h = k.dataset.h; if (h === 'bend') hole.bendGoal = hole.bendGoal > .5 ? 0 : 1; else if (h === 'disk') hole.diskGoal = hole.diskGoal > .5 ? 0 : 1; else return swapHole(h === 'sun'); k.setAttribute('aria-pressed', hole[h + 'Goal'] > .5); });
    return;
  }
  const moons = b.moons || [], T = tabsOf(sel), links = b.isMoon ? [[b.parent.id, 'Back to ' + b.parent.name]] : moons.map(m => [m.id, m.name]);
  el.innerHTML = `<h2>${b.name}</h2><p class="kind">${b.kind || 'Moon of ' + b.parent.name}</p><p class="blurb">${b.blurb}</p>
    ${links.length ? `<div class="moons"${b.isMoon ? '' : ` role="group" aria-label="Moons of ${b.name}"`}>${links.map(([i, n]) => `<button type="button" data-id="${i}">${n}</button>`).join('')}</div>` : ''}
    <div class="seg" id="tabs" role="group" aria-label="About ${b.name}">${T.map(([k, n]) => `<button type="button" data-t="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div><div id="pane"></div>`;
  el.scrollTop = 0; el.querySelectorAll('.moons button').forEach(k => k.onclick = () => visit(k.dataset.id)); $('tabs').onclick = e => { const k = e.target.closest('button'); if (k) setTab(k.dataset.t); }; drawPane();
}
function setTab(t) {
  const was = tab; tab = t; $('tabs').querySelectorAll('button').forEach(k => k.setAttribute('aria-pressed', k.dataset.t === t)); drawPane();
  if (t === 'life' && was !== 'life') flyTo('sun', { d: 190 * narrow() }); else if (was === 'life' && t !== 'life') { setLife(TODAY); flyTo('sun'); }
}
function drawPane() {
  const b = dataOf(sel), D = deepOf(b), p = $('pane'); nextAt = null; soon = [];
  if (tab === 'now') {
    const sun = sel === 'sun', earth = sel === 'earth', r = b.craft ? [['From Earth', '', 'l-earth'], ['A radio signal takes', '', 'l-radio'], ['From the Sun', '', 'l-sun'], ['Speed', '', 'l-speed']]
      : [...(sun ? [] : [['From the Sun', '', 'l-sun'], ['In Earth–Sun distances', '', 'l-au']]), ...(earth ? [] : [['From Earth', '', 'l-earth']]), [sun ? 'Its light reaches us in' : 'Sunlight arrives after', '', 'l-light'], ...(b.isMoon || sun ? [] : [['Speed around the Sun', '', 'l-speed']])];
    p.innerHTML = `${spot ? `<h3>${spot.text}</h3><p class="sub">${spot.sub}. ${spot.when ? cap1(spot.when) : (spot.utc || spot.flyby ? longDate : dfmt).format(new Date(msOf(spot.jd)))}.</p>${spot.ids ? skyView(spot.ids, spot.jd) : ''}<h3>Right now</h3>` : ''}${rows(r)}
      <div id="look"></div><h3 id="soon-h" hidden>Coming up</h3><div id="soon"></div>${b.craft ? `<p class="note">${b.id === 'parker' ? 'It is' : 'The flight path comes from NASA tracking and planning data. The spacecraft is'} drawn far larger than life so that you can see it.</p>` : b.isMoon && b.L === undefined && b.id !== 'moon' ? '<p class="note">This moon orbits at its true pace, but its place along the orbit is not exact.</p>' : sun ? '<p class="note">Sizes and distances are squeezed so that everything is visible. Turn on True scale under View to see how empty space really is.</p>' : ''}`;
    $('soon').onclick = e => { const k = e.target.closest('button'); if (k) goEvent(soon[k.dataset.i]); }; liveFacts();
  } else if (tab === 'facts') {
    p.innerHTML = `${rows([...b.facts, ...(b.g ? [['Surface gravity', `${b.g >= .1 ? b.g : b.g.toFixed(5).replace(/0+$/, '')} m/s²`]] : []), ...(b.made ? [['Made of', b.made]] : [])])}${sizeArt(b)}${youHtml(b)}${wowList(D.wow)}`; wireYou(b);
  } else if (tab === 'inside') p.innerHTML = insideHtml(b, D);
  else if (tab === 'log') {
    p.innerHTML = `<div class="list log">${D.log.map((l, i) => { const d = new Date(l[0] + 'T12:00Z'); return `<button type="button" data-i="${i}"><span>${d.getUTCFullYear() < 1582 ? monthDate.format(d) : longDate.format(d)}</span>${l[1]}</button>`; }).join('')}</div><p class="note">Choose a date to go there.</p>`;
    p.onclick = e => { const k = e.target.closest('[data-i]'); if (k && tab === 'log') goLog(b, D.log[k.dataset.i]); };
  } else drawLife(p);
}
const cap1 = s => s[0].toUpperCase() + s.slice(1);
function goLog(b, [iso, text, who]) {
  const jd = jdOf(Date.parse(iso + 'T12:00Z')), c = b.craft ? b : who && BODY[who], pl = b.craft ? who : b.id, h = c && c.craft && hitsOf(c).find(h => h.id === pl && Math.abs(h.jd - jd) < 40);
  if (h) return goEvent({ jd: h.jd, text: b.craft ? `${b.name} at ${BODY[pl].name}` : text, sub: 'The real flight path', go: pl, flyby: c.id });
  goTo(msOf(c && c.craft ? Math.max(jd, c.t0 + .5) : jd), 3600); placeBodies(jdNow(), .016, 3600); if (who && !b.craft) visit(who, { event: 1 }); else flyTo(sel);
}

// ---------- what it would be like for you ----------
function youHtml(b) {
  return b.craft ? '' : `<h3>You on ${b.name}</h3><div class="you"><label>Your weight, kg<input id="you-kg" type="number" min="1" max="500" inputmode="decimal" value="${state.kg}"></label><label>Your age, years<input id="you-age" type="number" min="0" max="130" inputmode="numeric" value="${state.age}"></label></div><div id="you-out"></div>`;
}
function wireYou(b) {
  if (!$('you-kg')) return; const D = DEPTH[b.id] || {}, go = () => {
    const kg = +$('you-kg').value || 0, age = +$('you-age').value || 0, o = [], w = b.g ? kg * b.g / 9.81 : 0, yr = b.orb0 ? (b.orb0.P || 49745) / 365.25 : D.yr, day = D.day || b.isMoon && b.P && Math.abs(b.P) * 24, e = V.len(V.sub(b.au, world.byId.earth.au)) * AU_KM; state.kg = kg; state.age = age; keepState();
    if (w) o.push(['A scale would read', w >= 10 ? num(w) + ' kg' : w >= .1 ? w.toFixed(1) + ' kg' : w >= .001 ? num(w * 1000) + ' g' : 'under a gram']);
    if (b.g && b.id !== 'sun') { const v = Math.sqrt(2 * b.g * b.R * 1000), h = .4 * 9.81 / b.g; o.push(['A jump that lifts you 40 cm here', v < 2.9 ? 'would send you into space' : h < 100 ? `lifts you ${h < 1 ? num(h * 100) + ' cm' : num(h, 1) + ' m'}` : `lifts you ${num(h)} m`]); }
    if (yr && b.id !== 'earth') o.push(['Your age in local years', num(age / yr, age / yr < 10 ? 2 : 0)]);
    if (day && b.id !== 'earth' && age) o.push(['Your age in local days', num(age * 8766 / day)]);
    if (b.id === 'earth') o.push(['Trips you have made around the Sun', num(age)], ['Distance travelled doing it', kmText(age * 9.4e8)]);
    else o.push(['By airliner from Earth today', e / 900 / 8766 > 1.5 ? num(e / 900 / 8766) + ' years' : num(e / 900 / 24) + ' days']); $('you-out').innerHTML = rows(o);
  }; $('you-kg').oninput = $('you-age').oninput = go; go();
}

// ---------- inside ----------
function insideHtml(b, D) {
  let h = ''; if (D.in) {
    const W = 330, R = 152, out = D.in.map(l => l[1]); let k = R; const r = out.slice().reverse().map((f, i) => { const v = i ? Math.min(f * R, k - 3) : R; k = v; return v; }).reverse();   // keep thin crusts visible
    h = `<svg class="cut" viewBox="0 0 ${W} ${R + 2}" role="img" aria-label="${b.name} cut in half: ${D.in.map(l => l[0]).join(', ')}">${D.in.map((l, i) => `<path d="M${W / 2 - r[i]} ${R}A${r[i]} ${r[i]} 0 0 1 ${W / 2 + r[i]} ${R}Z" fill="${l[2]}"/>`).reverse().join('')}</svg>
      <ul class="layers">${D.in.map((l, i) => { const t = (l[1] - (i ? D.in[i - 1][1] : 0)) * b.R; return `<li><i style="background:${l[2]}"></i><span>${l[0]}${b.R > 100 ? `, about ${num(+t.toPrecision(2))} km ${i ? 'thick' : 'in radius'}` : ''}</span><small>${l[3]}</small></li>`; }).reverse().join('')}</ul>`;
  }
  if (D.air || D.airNote) h += `<h3>${D.airTitle || 'Air'}</h3>${D.air ? `<div class="bar" aria-hidden="true">${D.air.map(a => `<i style="flex:${a[1]};background:${a[2]}"></i>`).join('')}</div><ul class="air">${D.air.map(a => `<li><i style="background:${a[2]}"></i>${a[0]} ${a[1]}%</li>`).join('')}</ul>` : ''}${D.airNote ? `<p class="note">${D.airNote}</p>` : ''}`;
  return h;
}

// ---------- the Sun's life ----------
function drawLife(p) {
  p.innerHTML = `<label for="life"><span>Drag to age the Sun</span><output id="life-o"></output></label><input id="life" type="range" min="0" max="${SUN_LIFE.length - 1}" step=".01" value="${lifeGoal}"><h3 id="life-t"></h3><p class="blurb" id="life-s"></p>${rows([['Width', '', 'life-r'], ['Light', '', 'life-l'], ['Surface', '', 'life-k'], ['Reaches out to', '', 'life-e']])}<p class="note">The steps are not evenly spaced: most of the action happens in the last few hundred million years. Orbits are drawn as they are today.</p>`;
  $('life').oninput = e => { let x = +e.target.value; for (let i = 0; i < SUN_LIFE.length; i++) if (Math.abs(x - i) < .06) x = i; setLife(x); lifeText(); }; lifeText();
}
function lifeText() {
  if (!$('life-t')) return; const x = lifeGoal, s = SUN_LIFE[Math.round(x)], R = lifeMix(x, 1, 1), L = lifeMix(x, 2, 1), au = R * .00465, eaten = [['Venus', .723], ['Earth', 1], ['Mercury', .387]].filter(q => au > q[1]).sort((a, b) => b[1] - a[1])[0];
  $('life-o').textContent = agoText(lifeAge(x)); $('life-t').textContent = s[4]; $('life-s').textContent = s[5]; const times = v => Math.abs(v - 1) < .005 ? 'as today' : v < 10 ? num(v, v < .1 ? 3 : 2) + ' × today' : num(+v.toPrecision(3)) + ' × today';
  $('life-r').textContent = times(R); $('life-l').textContent = times(L); $('life-k').textContent = num(Math.round(lifeMix(x, 3, 1) / 10) * 10) + ' °C'; $('life-e').textContent = eaten ? `past the orbit of ${eaten[0]}` : au > .1 ? 'inside the orbit of Mercury' : 'nowhere near the planets';
}

function massText() { const w = hole.mass * 1e6 * 5.9065; $('mass-o').textContent = hole.mass.toFixed(1) + ' million Suns'; $('h-w').textContent = kmText(w); $('h-s').textContent = kmText(w * 2.598); }
function swapHole(at) {
  if (at === hole.atSun) return; setLife(TODAY); if (tab === 'life') tab = 'now'; hole.atSun = at; hole.mass = at ? 1 : 4.3; hole.rs = hole.mass * .788; sel = world.sel = 'blackhole'; if (!hole.on) toggle('hole', true);
  placeBodies(jdNow(), 0, 0); flyTo('blackhole'); if (at) { const v = viewFor('blackhole'); rig.fly.l1 = Math.log(v.d * 1.5); rig.fly.ph1 = 1.36; } drawInfo(); markRail();
}

// ---------- the sky from Earth ----------
const fromScene = v => [v[0], -v[2], v[1]], SKY = ['moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const sight = (el, east) => el < 11 ? 'Hidden in the Sun’s glare' : el > 150 ? 'Up all night' : el < 48 ? (east ? 'Low in the west after sunset' : 'Low in the east before sunrise') : east ? 'In the evening sky' : 'After midnight and before dawn';
const magText = m => `${m < 0 ? '−' : ''}${Math.abs(m).toFixed(1)}, ${m < -1.5 ? 'brighter than any star' : m < 1.2 ? 'like the brightest stars' : m < 4 ? 'easy to see' : m < 6 ? 'faint, needs a dark sky' : m < 9.5 ? 'needs binoculars' : 'needs a telescope'}`;
const starsAt = g => { const lon = (ALM.lonOf(g) + 360) % 360, lat = Math.asin(g[2] / V.len(g)) / DEG; return Math.abs(lat) < 9 ? (ZODIAC.slice().reverse().find(z => lon >= z[0]) || ZODIAC[ZODIAC.length - 1])[1] : null; };
function phaseName(l) { const a = (l + 360) % 360; return a < 7 || a > 353 ? 'New moon' : a < 83 ? 'Waxing crescent' : a < 97 ? 'First quarter' : a < 173 ? 'Waxing gibbous' : a < 187 ? 'Full moon' : a < 263 ? 'Waning gibbous' : a < 277 ? 'Last quarter' : 'Waning crescent'; }
// planets strung out either side of the Sun, as angles in our sky
function strip(jd) {
  const W = 330, x = e => W / 2 + e / 180 * (W / 2 - 8), used = [], s = ALM.sunGeo(jd), out = [];
  for (const id of SKY) { const b = world.byId[id], g = id === 'moon' ? moonGeo(jd) : ALM.geo(id, jd), e = ALM.wrap(ALM.lonOf(g) - ALM.lonOf(s)); out.push([x(e), b]); }
  out.sort((a, b) => (b[1].id === sel) - (a[1].id === sel) || a[0] - b[0]);
  const dots = out.map(([X, b]) => { const w = b.name.length * 6.3, c = clamp(X, w / 2, W - w / 2); let k = 0; while (used.some(u => u[2] === k && u[0] < c + w / 2 + 5 && u[1] > c - w / 2 - 5)) k++; used.push([c - w / 2, c + w / 2, k]); const y = 62 - k * 15, me = b.id === sel; return `<circle cx="${X.toFixed(1)}" cy="76" r="${me ? 5 : 3.5}" fill="${b.c}"/>${k ? `<path d="M${X.toFixed(1)} 70V${y + 4}" stroke="rgba(245,239,228,.25)"/>` : ''}<text x="${c.toFixed(1)}" y="${y}" text-anchor="middle"${me ? ' class="me"' : ''}>${b.name}</text>`; }).join('');
  const top = 47 - 15 * Math.max(...used.map(u => u[2])); return `<svg class="sky" viewBox="0 ${top} ${W} ${112 - top}" role="img" aria-label="Where the planets are in our sky, either side of the Sun"><path d="M4 76H${W - 4}" stroke="rgba(245,239,228,.28)"/>${dots}<circle cx="${W / 2}" cy="76" r="8" fill="#ffb347"/><text x="0" y="104">Morning sky</text><text x="${W / 2}" y="104" text-anchor="middle">Sun</text><text x="${W}" y="104" text-anchor="end">Evening sky</text></svg>`;
}
// a close-up of planets that meet, placed as they appear from Earth
function skyView(ids, jd) {
  const p = ids.map(id => { const g = id === 'moon' ? moonGeo(jd) : ALM.geo(id, jd); return { b: world.byId[id], lon: ALM.lonOf(g), lat: Math.asin(g[2] / V.len(g)) / DEG }; }), l0 = p[0].lon; p.forEach(q => q.x = -ALM.wrap(q.lon - l0) * Math.cos(q.lat * DEG));
  const xs = p.map(q => q.x), ys = p.map(q => q.lat), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, span = Math.max((Math.max(...xs) - Math.min(...xs)) / 210, (Math.max(...ys) - Math.min(...ys)) / 80, .5 / 330), W = 330, H = 150;
  const used = [], dots = p.map(q => { const X = W / 2 + (q.x - cx) / span, Y = H / 2 - 6 - (q.lat - cy) / span, r = q.b.id === 'moon' ? 7 : clamp(2 + Math.log10(q.b.R / 1000) * 2.2, 2.5, 6), flip = X > W - 80; let y = Y + 4; while (used.some(u => Math.abs(u[1] - y) < 13 && Math.abs(u[0] - X) < 66)) y += 13; used.push([X, y]); return `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${r.toFixed(1)}" fill="${q.b.c}"/><text x="${(X + (flip ? -r - 6 : r + 6)).toFixed(1)}" y="${y.toFixed(1)}"${flip ? ' text-anchor="end"' : ''}>${q.b.name}</text>`; }).join('');
  const full = .52 / span, unit = full < 8 ? [5 / span, '5° of sky'] : [full, 'As wide as the full Moon']; return `<svg class="sky" viewBox="0 0 ${W} ${H}" role="img" aria-label="How they line up as seen from Earth">${dots}<path d="M4 ${H - 20}h${Math.min(unit[0], W - 8).toFixed(1)}" stroke="var(--dim)" stroke-width="1.5"/><text x="4" y="${H - 5}">${unit[1]}</text></svg>`;
}

let nextAt = null, soon = [], job = 0, lookT = 0;
function drawSoon() {   // waits until the camera has arrived, because the search takes a moment
  if (rig.fly || !$('soon')) return; const jd = jdNow(), fast = Math.abs(clock.rate) > 700000 && clock.playing;
  if (nextAt !== null && jd >= nextAt - 2 && (!soon.length || jd < soon[0].jd + .02) || fast || performance.now() - job < 2500 && nextAt !== null) return;
  nextAt = jd; job = performance.now(); soon = BODY[sel] || sel === 'moon' ? ALM.nextFor(sel, jd) : []; $('soon-h').hidden = !soon.length; $('soon').innerHTML = soon.length ? eventList(soon, 's') : '';
}
function liveFacts() {
  if (beyond.on) return beyond.live(); const b = world.byId[sel]; if (!b || tab !== 'now' || !$('l-light') && !$('l-radio')) return; const set = (i, t) => { const e = $(i); if (e) e.textContent = t; }, jd = jdNow(), E = world.byId.earth, r = V.len(b.au), g = fromScene(V.sub(b.au, E.au)), e = V.len(g), c = 299792.458;
  if (sel === 'sun') { set('l-earth', kmText(e * AU_KM)); set('l-light', lagText(e * AU_KM / c)); }
  else {
    set('l-sun', kmText(r * AU_KM)); set('l-au', num(r, r < 10 ? 3 : 2) + ' AU'); set('l-earth', kmText(e * AU_KM)); set('l-light', lagText(r * AU_KM / c)); set('l-radio', lagText(e * AU_KM / c) + ' to arrive');
    if (b.craft || b.fly) set('l-speed', num(V.len(V.sub(roam(b, jd + .005).p, roam(b, jd - .005).p)) * AU_KM / 864, 1) + ' km/s'); else if (b.orb) set('l-speed', Math.sqrt(GM_SUN * (2 / r - 1 / b.orb.a) / AU_KM).toFixed(1) + ' km/s');
  }
  if (lifeGoal !== TODAY) { $('look').innerHTML = $('soon').innerHTML = ''; $('soon-h').hidden = true; soon = []; nextAt = null; return; }
  drawSoon(); if (performance.now() - lookT < 450 && $('look').firstChild) return; lookT = performance.now(); const o = [], planet = SKY.includes(sel) || sel === 'pluto';
  if (planet) { const l = ALM.look(sel, jd); if (sel === 'moon') o.push(['Phase', phaseName(ALM.moonLag(jd))]); else o.push(['When to look', sight(l.el, l.east)]); if (l.mag !== null) o.push(['Brightness', magText(l.mag)]); if (l.sign) o.push(['In front of the stars of', l.sign]); if (l.lit < .995) o.push(['Sunlit part', Math.round(l.lit * 100) + '%']); }
  else if (sel !== 'sun' && sel !== 'earth' && !b.isMoon && e > .001) { const s = fromScene(V.mul(E.au, -1)), el = ALM.ang(g, s); o.push(['When to look', sight(el, ALM.wrap(ALM.lonOf(g) - ALM.lonOf(s)) > 0)]); const t = starsAt(g); if (t) o.push(['In front of the stars of', t]); }
  if (['earth', 'mars', 'saturn', 'uranus', 'neptune'].includes(sel)) o.push(['Season in the north', ALM.SEASON[Math.floor(ALM.seasonAngle(sel, jd) / 90) % 4]]); if (sel === 'saturn') o.push(['Rings tilted toward us by', Math.abs(ALM.ringTilt(jd)[0]).toFixed(1) + '°']);
  $('look').innerHTML = (sel === 'earth' ? '<h3>Tonight’s planets</h3>' : o.length && planet || b.craft || b.group ? '<h3>Seen from Earth</h3>' : '') + (planet && sel !== 'pluto' || sel === 'earth' ? strip(jd) : '') + (o.length ? rows(o) : '');
}

// ---------- switches, popovers, tour ----------
const state = { orbits: true, labels: true, info: true, moons: true, belts: true, hole: true, real: false, kg: 70, age: 30, small: true, craft: true, figures: false, zones: false, life: true, rings: true, ...saved, ...(boot.state || {}) };
function toggle(k, v) {
  state[k] = v === undefined ? !state[k] : v; apply(k);
  if (k === 'hole' && !state.hole) { if (hole.atSun) { hole.atSun = false; hole.mass = 4.3; } if (sel === 'blackhole') home(); }
  if (k === 'real' && rig.wide && !beyond.on) flyTo('sun', { wide: true, dur: 3.2 });
  keepState();
}
function keepState() { try { const { real, ...keep } = state; localStorage.setItem('living-solar-system', JSON.stringify(keep)); } catch {} }
function apply(k) {
  $('t-' + k).setAttribute('aria-pressed', state[k]);
  if (k === 'labels') showLabels = state.labels; else if (k === 'info') B.classList.toggle('info', state.info); else if (k === 'hole') hole.on = state.hole; else if (k !== 'real') world.show[k] = state[k];
}
$('view').onclick = e => { const b = e.target.closest('[data-k]'); if (b) toggle(b.dataset.k); };
const pops = { jump: ['jump-btn', 'date-btn'], help: ['help-btn'], find: ['find-btn'] };
function shut() { for (const p in pops) { $(p).hidden = true; pops[p].forEach(i => $(i).setAttribute('aria-expanded', false)); } $('view').classList.remove('open'); $('view-btn').setAttribute('aria-expanded', false); }
for (const p in pops) for (const i of pops[p]) $(i).onclick = () => { const was = $(p).hidden; shut(); if (was) { $(p).hidden = false; $(i).setAttribute('aria-expanded', true); if (p === 'find') beyond.openFind(); if (p === 'jump') { beyond.on ? beyond.dates() : drawDates(); const d = new Date(clock.ms); $('when').value = `${String(d.getFullYear()).padStart(4, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; } } };
$('view-btn').onclick = () => { const o = !$('view').classList.contains('open'); shut(); $('view').classList.toggle('open', o); $('view-btn').setAttribute('aria-expanded', o); };
const goDate = () => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec($('when').value); if (!m) return; const d = new Date(clock.ms); d.setFullYear(+m[1], m[2] - 1, +m[3]); shut(); goTo(d.getTime()); clock.playing = false; paintClock(); };
$('go').onclick = goDate; $('when').onkeydown = e => { if (e.key === 'Enter') goDate(); };
$('speed').oninput = e => { const x = +e.target.value; setRate(rateOf(Math.abs(x) < 25 ? 0 : x)); };
$('play').onclick = togglePlay; $('slower').onclick = () => stepRate(-1); $('faster').onclick = () => stepRate(1); $('now').onclick = goLive;
$('ticks').innerHTML = [[-31557600, 'Year back'], [-86400, 'Day back', 'minor'], [1, 'Real time'], [3600, 'Hour', 'minor'], [86400, 'Day'], [31557600, 'Year']].map(([r, t, c]) => `<button type="button" class="${c || ''}" data-r="${r}" style="left:${50 + posOf(r) / 20}%">${t}</button>`).join('');
$('ticks').onclick = e => { const b = e.target.closest('button'); if (b) setRate(+b.dataset.r); };
if (document.fullscreenEnabled) $('full-btn').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); p && p.catch(() => {}); }; else $('full-btn').hidden = true;

let tour = null;
const STOPS = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'ceres', 'jupiter', 'io', 'saturn', 'titan', 'uranus', 'neptune', 'pluto', 'voyager1', 'star/proxima-centauri', 'star/trappist-1', 'star/kepler-16', 'star/beta-pictoris', 'star/psr-b1257+12', 'galaxy/milky-way', 'galaxy/andromeda', 'galaxy/sombrero', 'galaxy/whirlpool', 'universe', 'blackhole'];
async function tourStep() {
  const id = STOPS[tour.i++ % STOPS.length], c = $('caption'), mine = tour;
  if (id.includes('/') || id === 'universe') {
    c.firstElementChild.textContent = c.children[1].textContent = ''; try { await beyond.prepare(); } catch { if (tour === mine) { tour.i = STOPS.length - 1; tourStep(); } return; } if (tour !== mine) return;
    const w = beyond.caption(id) || ['Cosmic web', 'Every dot is a galaxy with billions of stars, in its real place. They gather in clusters and long threads, with empty bubbles in between.']; beyond.open(id); c.firstElementChild.textContent = w[0]; c.children[1].textContent = w[1]; tour.t = setTimeout(tourStep, 19000); return;
  }
  visit(id, { dur: 4.2 }); const d = dataOf(beyond.on ? id : sel); c.firstElementChild.textContent = d.name; c.children[1].textContent = d.blurb; tour.t = setTimeout(tourStep, 13500); }
function startTour() { shut(); tour = { i: 0 }; B.classList.add('tour'); if (Math.abs(clock.rate) > 3600) setRate(3600); tourStep(); }
function endTour() { if (!tour) return; clearTimeout(tour.t); tour = null; rig.gth = rig.th; B.classList.remove('tour'); drawInfo(); }
$('tour-btn').onclick = startTour; $('tour-end').onclick = endTour;

// ---------- beyond the solar system (voyage.js) ----------
VOYAGE({ far: beyond, $, B, rig, clock, state, calm, narrow, screenOf, px, rows, num, wowList, setRate, goTo, VERSION, shut, home, visit, endTour, closeAny, toggle, landed, kmText, longDate, keep: keepState });

// ---------- main loop ----------
let last = 0, slow = 0, frames = 0, sum = 0, factT = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; tick(clamp(raw, 0, .1), raw);
}
function tick(dt, raw) {
  if (clock.playing) { if (clock.live) clock.ms = Date.now(); else { clock.ms += clock.rate * dt * 1000; if (clock.ms < LIMIT[0] || clock.ms > LIMIT[1]) { clock.ms = clamp(clock.ms, ...LIMIT); clock.playing = false; } } }
  const goal = beyond.trueness(), rate = clock.playing ? clock.rate : 0; world.trueness = clamp(world.trueness + Math.sign(goal - world.trueness) * dt / (calm ? .01 : 3), 0, 1); if (Math.abs(goal - world.trueness) < dt / 6) world.trueness = goal;
  ageSun(dt); if (beyond.on) beyond.move(dt, rate); else placeBodies(jdOf(clock.ms), dt, rate);
  moveRig(dt);
  const warm = beyond.realm === 'system' && (rig.id === 'star' || rig.id === 'star2') || !beyond.on && rig.id === 'sun' && !rig.wide && !hole.atSun ? .72 : 1; rig.expo += (warm - rig.expo) * Math.min(1, dt * 2);
  if (beyond.on) beyond.draw(dt); else { drawWorld(rig, dt, clock.playing); paintLabels(); }
  if ((factT += dt) > .2) { factT = 0; liveFacts(); } paintClock();
  if (hoverAt) { cvs.classList.toggle('hit', beyond.on ? beyond.hover(...hoverAt) : !!pick(...hoverAt)); hoverAt = null; }
  // if the graphics card cannot keep up, draw fewer pixels
  if (raw < .25 && !document.hidden && B.classList.contains('ready')) { sum += raw; if (++frames === 50) { const ms = sum / 50 * 1000; if (ms > 26 && world.scale > .5) { if (++slow > 1) { world.scale = Math.max(.5, world.scale * .82); slow = 0; resizeWorld(); } } else slow = 0; frames = sum = 0; } }
}
addEventListener('resize', () => { if (M.final) { resizeWorld(); if (beyond.on) beyond.fit(); else if (rig.wide && !rig.fly) rig.gd = overview(); } });

// ---------- phones: recover when the browser drops the page, and pick up new versions ----------
const note = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} return null; };
const WEEK = 6048e5, goLite = () => note('lss-lite', Date.now());
// a page that ran out of memory never says goodbye, so its mark is still here on the next visit
if (note('lss-busy') && matchMedia('(pointer: coarse)').matches) goLite();
lite = /[?&]lite\b/.test(location.search) || Date.now() - (+note('lss-lite') || 0) < WEEK;
note('lss-busy', 1); setTimeout(() => note('lss-busy', null), 45000);
addEventListener('pagehide', () => note('lss-busy', null));
document.addEventListener('visibilitychange', () => { if (document.hidden) note('lss-busy', null); else { if (lost) location.reload(); fresh(); } });
let lost = false;
cvs.addEventListener('webglcontextlost', e => {
  e.preventDefault(); lost = true; if (document.hidden) return;   // reload when the visitor comes back
  const again = Date.now() - (+note('lss-lost') || 0) < 60000; note('lss-lost', Date.now()); goLite();
  if (!again) return location.reload();
  B.classList.remove('ready'); $('bar').hidden = true; $('intro-s').textContent = 'This device ran out of graphics memory. Close other tabs or apps, then reload the page.';
});
async function fresh() {
  if (window.claude || !/^https/.test(location.protocol)) return;
  try {
    const v = (await (await fetch('version.txt', { cache: 'no-store' })).text()).trim();
    if (!/^[\w.-]{4,40}$/.test(v) || v === VERSION || note('lss-tried') === v) return;
    note('lss-tried', v); note('lss-busy', null);
    await Promise.all([location.pathname, ...[...document.querySelectorAll('script[src^="js/"],link[href^="css/"]')].map(n => n.src || n.href)].map(u => fetch(u, { cache: 'reload' })));
    location.reload();
  } catch {}
}

async function start() {
  fresh();
  const say = t => $('intro-s').textContent = t, fail = t => { say(t); $('bar').hidden = true; };
  if (!window.THREE) return fail('The 3D engine could not be loaded. Check your connection and reload the page.');
  try {
    await buildWorld((p, what) => { $('bar').firstElementChild.style.width = Math.round(p * 100) + '%'; if (what) say(what); });
    for (const k in state) if ($('t-' + k)) apply(k); world.trueness = state.real ? 1 : 0;
    if (boot.ms) { clock.ms = boot.ms; clock.rate = boot.rate; clock.playing = boot.playing; clock.live = boot.live; $('speed').value = posOf(boot.rate); }
    makeRail(); makeLabels(); resizeWorld(); placeBodies(jdOf(clock.ms), .016, clock.rate); moveRig(.016); drawWorld(rig, .016, true);
    // draw once with the hole in view so its shader is compiled before anyone flies there
    const keep = { eye: rig.eye, fwd: rig.fwd }; rig.eye = V.add(hole.S, [0, 0, 80]); rig.fwd = [0, 0, -1]; drawWorld(rig, .016, true); gl3.getContext().finish(); Object.assign(rig, keep);
  } catch (e) { console.error(e); return fail(/webgl/i.test(e.message) ? 'This page needs WebGL 2, which this browser or graphics card does not offer.' : 'Something went wrong while building the scene. Reload the page to try again.'); }
  const want = (boot.id || location.hash.slice(1)), id = want && (world.byId[want] || want === 'blackhole') ? want : null;
  paintClock(); B.classList.remove('loading'); B.classList.add('ready');
  if (calm) rig.d = rig.gd = overview();
  if (id && id !== 'sun') visit(id, { dur: 5 }); else if (beyond.knows(want)) { sel = 'sun'; flyTo('sun', { wide: true, dur: .1 }); markRail(); beyond.open(want); } else { sel = 'sun'; flyTo('sun', { wide: true, dur: 5.5 }); markRail(); drawInfo(); }
  last = performance.now(); requestAnimationFrame(frame);
  if (!small) setTimeout(() => beyond.prepare().catch(() => {}), 6000);   // on phones this waits until someone goes there
}
addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (h === beyond.hash) return; if (beyond.knows(h)) return beyond.open(h); if (h === 'system') home(); else if ((world.byId[h] || h === 'blackhole') && (h !== sel || beyond.on)) visit(h); });
window.claude?.hot?.snapshot?.(() => ({ ms: clock.ms, rate: clock.rate, playing: clock.playing, live: clock.live, id: rig.wide ? '' : sel, state }));
start();
window.lab = { beyond,  setLife, goEvent, setTab, rig, clock, visit, home, toggle, goTo, setRate, swapHole, tick, state };   // handy in the console
}
