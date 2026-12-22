// Leaving the solar system: flights between scenes, the star map's controls, search, and what the panels say out there.
// app.js hands over its camera, clock and helpers as `a`.
const VOYAGE = a => {
const { $, B, rig, clock, state, calm, narrow, screenOf, px, rows, num, wowList, setRate, goTo, VERSION } = a, X = COSMOS;
const far = Object.assign(a.far, { on: false, realm: 'home', mode: 'stars', busy: false, force: false }), W = FOV * DEG / 2;
let sel = '', tab = 'now', trip = null, queued = null, kept = null, target = null, push = 0;   // target on the map: { id, at, name, … }

// ---------- words and numbers ----------
const sig = (x, n = 2) => num(+x.toPrecision(n), 6), big = n => n >= 1e9 ? sig(n / 1e9) + ' billion' : n >= 1e6 ? sig(n / 1e6, n >= 1e7 ? 2 : 3) + ' million' : n >= 1000 ? num(+n.toPrecision(3)) : n >= 100 ? num(n) : num(n, 1);
const lyText = n => n ? `${big(n)} light-years` : 'distance not known', cap = cap1st, plural = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
const lasts = d => { const h = d * 24; return h < 48 ? num(h, 1) + ' hours' : d < 100 ? num(d, d < 20 ? 1 : 0) + ' days' : d < 730 ? num(d) + ' days' : sig(d / 365.25, d > 36525 ? 2 : 3) + ' years'; };
const magText = m => m < 1.5 ? 'one of the brightest stars' : m < 4 ? 'easy to see' : m < 6.1 ? 'just visible on a dark night' : m < 9.5 ? 'needs binoculars' : m < 14 ? 'needs a telescope' : 'needs a very large telescope';
const back = ly => { const y = new Date(clock.ms).getUTCFullYear() - ly; return ly < 3000 ? (y > 0 ? 'in the year ' + Math.round(y) : `around ${num(+(1 - y).toPrecision(2))} BC`) : `about ${big(+ly.toPrecision(2))} years ago`; };
const celsius = k => { const c = k - 273.15; return `${c < 0 ? '−' : ''}${num(Math.abs(+c.toPrecision(Math.abs(c) >= 1000 ? 2 : 2)))} °C`; };
const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const list = (l, key) => `<div class="list" data-l="${key}">${l.map((e, i) => `<button type="button" data-i="${i}"${e.big ? ' class="big"' : ''}><b>${e.t}${e.s ? `<small>${e.s}</small>` : ''}</b><span>${e.r || ''}</span></button>`).join('')}</div>`;

// ---------- getting ready ----------
let ready;
far.prepare = () => ready || (ready = (async () => { await X.load(VERSION); await X.init(); })().catch(e => { ready = null; throw e; }));
const say = t => { $('status').textContent = t; };

// ---------- flights ----------
const angle = (from, to) => from + ((to - from + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
// v: { tgt or id, d, th, ph, lens, warp: [from, to], dur }
function leg(v) {
  return new Promise(ok => {
    const from = rig.tgt.slice(), to = v.id !== undefined ? far.place(v.id) : from, L = V.len(V.sub(to, from)); rig.wide = false; rig.last = null; if (v.id !== undefined) rig.id = v.id;
    const l0 = Math.log(rig.d), l1 = Math.log(v.d), th = v.th === undefined ? rig.th : angle(rig.th, v.th), w = calm ? [0, 0] : v.warp || [0, 0];
    rig.fly = { t: 0, dur: calm ? .01 : v.dur, from, l0, l1, th0: rig.th, th1: th, ph0: rig.ph, ph1: v.ph === undefined ? rig.ph : v.ph, hop: v.hop === 0 ? 0 : Math.max(0, Math.log(Math.max(L, 1e-9) * .55) - (l0 + l1) / 2) * .8, steer: true, warp: w, z0: Math.log(rig.lens || 1), z1: Math.log(v.lens || 1), done: ok, fast: v.fast };
  });
}
const cut = (d, at) => { rig.d = rig.gd = d; rig.tgt = at || [0, 0, 0]; rig.fly = null; };
function swap(realm) { far.realm = realm; far.on = realm !== 'home'; B.dataset.realm = realm; world.scale = Math.max(world.scale, .8); resizeWorld(); if (realm !== 'system') X.leave(); if (realm !== 'map') X.tidy(); far.force = false; rig.lens = 1; for (const t of tags.values()) hide(t); $('realms').querySelectorAll('[data-to]').forEach(b => b.setAttribute('aria-current', b.dataset.to === (realm === 'home' ? 'home' : realm === 'system' ? 'stars' : far.mode))); }

async function travel(to) {
  if (far.busy) { queued = to; return; } far.busy = true; push = 0; a.shut();
  try {
    if (!X.ready) { say('Getting the star catalogue…'); B.classList.add('wait'); await far.prepare(); B.classList.remove('wait'); }
    // same scene: just fly there
    if (to.realm === 'system' && far.realm === 'system' && X.cur.s === to.s) { choose(to.sel || 'all', to.o); return; }
    if (to.realm === 'map' && far.realm === 'map') { onMap(to); return; }
    if (to.realm === 'home' && !far.on) { to.go(); return; }
    // out of where we are
    if (far.realm === 'home') { kept = { ms: clock.ms, rate: clock.rate, live: clock.live, playing: clock.playing }; await leg({ d: Math.max(rig.d * 9, 7000), dur: 1.15, warp: [0, 1] }); target = { id: 'sun', at: [0, 0, 0], c: [1, .72, .36] }; swap('map'); rig.id = 'sun'; cut(.02); }
    else if (far.realm === 'system') { const s = X.cur.s; await leg({ d: 6000, dur: 1.1, warp: [0, 1] }); target = asTarget(s); swap('map'); rig.id = 'sys'; cut(.02, s.at.slice()); }
    if (to.realm === 'map') { await onMap(to, true); return; }
    // across to the next star, then in
    const s = to.realm === 'home' ? null : to.s, t = s ? asTarget(s) : { id: 'sun', at: [0, 0, 0], c: [1, .72, .36], name: 'The Sun' }, L = V.len(V.sub(t.at, rig.tgt)); say(s ? `On the way to ${s.name}` : 'On the way home'); target = t; X.goal = { at: t.at, c: t.c, k: 1 }; sel = ''; empty();
    const warm = [rig.warp || 0, 0]; if (L > .5) await leg({ id: t.id, d: clamp(L * .02, .25, 40), dur: clamp(2.2 + Math.log10(1 + L) * .45, 2.4, 4.6), warp: warm, ph: 1.25 }); await leg({ id: t.id, d: .018, dur: L > .5 ? .95 : .4, warp: [L > .5 ? 0 : warm[0], 1] });
    if (!s) { swap('home'); X.goal = null; clock.ms = kept.live ? Date.now() : kept.ms; setRate(kept.rate, kept.live); clock.playing = kept.playing; a.landed(); cut(9000); rig.warp = calm ? 0 : 1; to.go({ dur: 2.8, warp: [1, 0] }); return; }
    clock.ms = kept.live ? Date.now() : kept.ms; X.enter(s); swap('system');   // every visit starts on the date you left home
     X.goal = null; pace(); X.place(jdOf(clock.ms), .016, clock.rate); rig.warp = calm ? 0 : 1; rig.th = rig.gth = -1.2 + .8 * X.hash(s.name); rig.ph = rig.gph = 1.15; cut(over() * 16); rig.id = 'all'; rail(); choose(to.sel || 'all', { ...to.o, first: true });
  } catch (e) { console.error(e); B.classList.remove('wait'); say('Could not load the star catalogue. Check your connection and try again.'); }
  finally { far.busy = false; const q = queued; queued = null; if (q) travel(q); }
}
const asTarget = s => ({ id: 'sys', at: s.at, name: s.name, c: X.glowOf(s.T), s });
// time runs so that the innermost planet goes round in about six seconds, or the planet being visited in under a minute; a speed chosen by hand stays
let auto = null;
function pace(b) { const P = b ? b.p.P : Math.min(...X.cur.planets.map(b => b.p.P)), r = P * 86400 / (b ? 50 : 6), all = [60, 600, 3600, 7200, 21600, 43200, 86400, 259200, 604800, 1209600, 2629746, 7889238, 15778800, 31557600, 94672800, 157788000]; auto = all.reduce((x, y) => Math.abs(Math.log(y / r)) < Math.abs(Math.log(x / r)) ? y : x); setRate(auto); }
// step back until the whole thing fits in the space the panels leave free
const room = () => clamp(1.2 * innerHeight / (innerWidth - (innerWidth > 620 && B.classList.contains('info') ? $('info').offsetWidth * .8 : 0)), 1, 2.3), over = () => 205 * room();

// ---------- where things are ----------
far.place = id => far.realm === 'system' ? (id === 'all' ? [0, 0, 0] : (X.cur.byId[id] || X.cur.star).S) : id === 'sun' || !target ? [0, 0, 0] : target.at;
far.radius = id => far.realm === 'system' && id !== 'all' ? (X.cur.byId[id] || X.cur.star).r : null;
far.minD = id => far.realm === 'system' ? id === 'all' ? X.cur.star.r * 1.5 : far.radius(id) * 1.22 : target && target.g ? target.g.R * .25 : target && target.cl ? 2e6 : .08;
far.maxD = () => far.realm === 'system' ? 900 : 2.6e9;
far.trueness = () => far.realm === 'system' && (far.force || state.real) ? 1 : state.real ? 1 : 0;

// the wheel pushes on past the edge of a scene into the next one
far.push = f => {
  if (far.busy) return true; const l = Math.log(f); let out = false, inn = false;
  if (!far.on) out = f > 1 && rig.gd >= lerp(1500, 9000, world.trueness) * .98; else if (far.realm === 'system') out = f > 1 && rig.gd >= far.maxD() * .98; else inn = f < 1 && target && !target.g && !target.cl && rig.gd < .5;
  if (!out && !inn) { push = 0; return false; } push += Math.abs(l); if (push < .7) return true; push = 0;
  if (inn) target.id === 'sun' ? travel({ realm: 'home', go: o => a.home(o) }) : travel({ realm: 'system', s: target.s }); else travel(far.on ? { realm: 'map', mode: 'stars', s: X.cur.s, D: 60 } : { realm: 'map', mode: 'stars', id: 'sun', D: 55 }); return true;
};

// ---------- the map ----------
const NEAR = { id: 'sun', at: [0, 0, 0], c: [1, .72, .36], name: 'The Sun' };
async function onMap(to, fresh) {
  far.mode = to.mode || far.mode; let v; const mine = ++trip0;
  if (to.g) { const g = to.g, s = V.norm(V.sub([0, 0, 0], g.at3)); target = { id: 'gal', at: g.at3, g, name: g.name }; v = to.seen ? { d: g.R * 3.0 * room(), th: Math.atan2(s[2], s[0]), ph: Math.acos(s[1]) } : { d: g.R * (g.mw ? 2.9 : 2.75) * room(), ...above(g) }; X.sharpen(g); }
  else if (to.cl) { const c = to.cl, at = V.mul(X.lbVec(c.l, c.b), c.mly * 1e6); target = { id: 'cl', at, cl: c, name: c.name }; v = { d: c.d * 1e6 * room(), th: rig.th + .5, ph: 1.2 }; }
  else if (to.s) { target = asTarget(to.s); v = { d: to.D || clamp(to.s.ly || 60, 12, 4000), ph: 1.15 }; }
  else { target = NEAR; v = { d: to.D || 55, ph: to.D > 1e7 ? 1.25 : 1.1, th: to.D > 2e4 && to.D < 1e6 ? -2.2 : rig.th + .4 }; }
  X.target = target; sel = to.g ? to.g.id : to.cl ? to.cl.id : to.s ? to.s.key : to.D > 3e6 ? 'web' : 'near'; rail(); info(); link(); B.dataset.realm = 'map'; $('realms').querySelectorAll('[data-to]').forEach(b => b.setAttribute('aria-current', b.dataset.to === far.mode));
  const L = V.len(V.sub(target.at, rig.tgt)), wide = Math.abs(Math.log10(v.d / rig.d)); await leg({ id: target.id, ...v, dur: clamp(1.9 + wide * .38 + Math.log10(1 + L / v.d) * .8, 2.2, 5.5), warp: [rig.warp || 0, 0] });
  if (mine === trip0) X.goal = null;
}
let trip0 = 0;
// a view from three quarters above the disk, whichever way the galaxy is tilted
function above(g) { const y = g.ax[1], s = y[1] < 0 ? -1 : 1, n = V.mul(y, s), x = g.mw ? [-.75, 0, .66] : V.norm(V.cross(n, Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), k = { sombrero: .16, 'centaurus-a': .25 }[g.id] || .62, d = V.norm(V.add(V.mul(n, k), V.mul(x, 1 - k * .35))); return { th: Math.atan2(d[2], d[0]), ph: Math.acos(d[1]) }; }

// ---------- choosing something in a system ----------
function viewOf(id) {
  if (id === 'all') return { d: over(), th: rig.th, ph: 1.12 }; const b = X.cur.byId[id]; if (b.isStar) return { d: b.r * 5 * narrow(), th: rig.th, ph: 1.36 };
  const s = b.sun; return { d: b.r * 4.7 * narrow(), th: Math.atan2(s[2], s[0]) + .85, ph: 1.36 };
}
function choose(id, o = {}) {
  if (!X.cur.byId[id]) id = 'all'; const was = sel, b = X.cur.byId[id]; far.force = false; sel = id; if (was !== id && !['now', 'facts'].includes(tab)) tab = 'now'; X.want = b; if (b && b.p) X.closer(b);
  mark(); info(); link(); B.style.setProperty('--c', b ? b.c : X.cur.star.c); if (o.watch) return watch(b); if (clock.rate === auto && clock.playing) pace(b && b.p ? b : null); const v = viewOf(id), L = V.len(V.sub(far.place(id), rig.tgt));
  return leg({ id, ...v, dur: o.first ? 2.6 : clamp(2 + Math.log10(1 + L / v.d), 2.2, 4), warp: [rig.warp || 0, 0] });
}
// stand far away in the direction of Earth, with a very long lens, and wait for the planet to pass
function watch(b) {
  const S = X.cur, p = b.p, c = X.crossing(S.s, p), t0 = X.nextCross(p, jdOf(clock.ms) + c.days * .4); far.force = true; sel = b.id; tab = 'now';
  auto = Math.max(1, Math.round(c.days * 86400 * 1.9 / 20)); goTo(msOf(t0 - c.days * .95), auto); S.watch = { b, t0, c }; X.place(jdOf(clock.ms), 0, 0); const r = S.star.Rt, d = Math.max(b.p.a * S.K1 * 30, r * 60); info(); mark();
  return leg({ id: 'star', d: Math.min(d, 9000), th: 0, ph: Math.PI / 2 - c.b * r / (c.r * S.K1), lens: .40 * Math.tan(W) * Math.min(d, 9000) / r / Math.max(1, narrow() * .9), dur: 3.4, hop: 0 });
}

// ---------- entry points ----------
const byPath = h => { const m = /^(star|galaxy|cluster)\/([^/]+)(?:\/(.+))?$/.exec(decodeURIComponent(h)); if (!m) return h === 'stars' || h === 'galaxies' || h === 'universe' ? h : null; return m; };
far.knows = h => !!byPath(h);
far.open = async (h, o) => {
  const m = byPath(h); if (!m) return; if (m === 'stars') return toStars(); if (m === 'universe') return toWeb(); if (m === 'galaxies') return toGalaxy('milky-way');
  if (m[1] === 'galaxy') return toGalaxy(m[2]); if (m[1] === 'cluster') { const c = CLUSTERS.find(c => c.id === m[2]); return c && travel({ realm: 'map', mode: 'galaxies', cl: c }); }
  if (!X.loaded) { say('Getting the star catalogue…'); try { await X.load(VERSION); } catch { return say('Could not load the star catalogue. Check your connection and try again.'); } } const s = X.byKey.get(m[2]); return s ? travel({ realm: 'system', s, sel: m[3], o }) : toStars();
};
const toStars = () => travel({ realm: 'map', mode: 'stars', id: 'sun', D: 55 }), toWeb = () => travel({ realm: 'map', mode: 'galaxies', id: 'sun', D: 1.25e9 });
const toGalaxy = (id, seen) => { const g = GALAXIES.find(g => g.id === id); return g ? travel({ realm: 'map', mode: 'galaxies', g, seen }) : null; };
far.toHome = go => travel({ realm: 'home', go });
const link = () => { const h = far.realm === 'system' ? `star/${X.cur.s.key}${sel === 'all' ? '' : '/' + sel}` : target && target.g ? 'galaxy/' + target.g.id : target && target.cl ? 'cluster/' + target.cl.id : sel === 'web' ? 'universe' : 'stars'; far.hash = h; try { history.replaceState(null, '', '#' + h); } catch {} };
$('realms').onclick = e => { const b = e.target.closest('[data-to]'); if (!b) return; if (B.classList.contains('tour')) a.endTour(); const t = b.dataset.to; t === 'home' ? far.on ? far.toHome(o => a.home(o)) : a.home() : t === 'stars' ? toStars() : toGalaxy('milky-way'); };
far.goHit = h => { if (far.realm === 'system') choose(h); else if (h === 'sun') far.toHome(o => a.home(o)); else if (h.g) travel({ realm: 'map', mode: 'galaxies', g: h.g }); else if (h.cl) travel({ realm: 'map', mode: 'galaxies', cl: h.cl }); else if (h.s) travel({ realm: 'system', s: h.s }); };
far.key = k => {
  if (k === 'f' || k === '/') { $('find-btn').click(); return true; } if (k === 'm') { toStars(); return true; } if (k === 'g') { toGalaxy('milky-way'); return true; } if (!far.on) return false;
  if (/^\d$/.test(k)) { if (far.realm === 'system') { const b = X.cur.planets[k - 1]; choose(k === '0' ? 'star' : b ? b.id : 'all'); } return true; }
  if (k === 'z') { a.toggle('life'); return true; } if (k === 'c') return true;
  if (k === 'escape') { if (a.closeAny()) return true; if (far.realm === 'system' && sel !== 'all') choose('all'); else if (far.realm === 'system') travel({ realm: 'map', mode: 'stars', s: X.cur.s, D: 60 }); else far.toHome(o => a.home(o)); return true; }
  return false;
};

// ---------- the list on the left ----------
const PICKS = ['Proxima Centauri', 'TRAPPIST-1', '55 Cancri', 'K2-18', '51 Pegasi', 'Beta Pictoris', 'HR 8799', 'HD 110067', 'Kepler-16', 'Kepler-90', 'KELT-9', 'WD 1856+534', 'PSR B1257+12'];
function rail() {
  const box = $('rail'); box.innerHTML = ''; box.onclick = null; const add = (id, t, c, s, go, cls) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; if (cls) b.className = cls; b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = t; b.style.setProperty('--bc', c); b.style.setProperty('--s', s + 'px'); b.onclick = go; box.append(b); };
  if (far.realm === 'system') {
    const S = X.cur; add('out', 'Star map', '#9db8ea', 6, () => travel({ realm: 'map', mode: 'stars', s: S.s, D: 60 }), 'back'); add('all', 'Whole system', '#f5efe4', 5, () => choose('all')); add('star', S.star2 ? 'Bigger sun' : 'The star', S.star.c, 13, () => choose('star')); if (S.star2) add('star2', 'Smaller sun', S.star2.c, 9, () => choose('star2'));
    for (const b of S.planets) add(b.id, 'Planet ' + b.id, b.c, clamp(4 + Math.sqrt(b.p.R) * 2.4, 5, 13), () => choose(b.id));
  } else if (far.mode === 'stars') {
    add('near', 'Our corner', '#ffb347', 9, toStars); for (const n of PICKS) { const s = X.byName.get(n); if (s) add(s.key, n, '#' + X.dotOf(starKind(s) === 'Pulsar' ? 20000 : s.T).map(v => Math.round(255 * Math.min(1, v ** .8)).toString(16).padStart(2, '0')).join(''), clamp(5 + (s.R || .3) * 4, 6, 13), () => travel({ realm: 'system', s })); } add('more', 'All ' + num(X.systems.length), '#9db8ea', 5, () => openFind('nearest'));
  } else { for (const g of GALAXIES) { add(g.id, g.name, g.c, clamp(4 + Math.log10(g.R / 8000) * 5.5, 5, 14), () => toGalaxy(g.id)); if (g.mw) add('web', 'Cosmic web', '#9db8ea', 5, toWeb); } for (const c of CLUSTERS) add(c.id, c.name, '#c3a7ff', 7, () => travel({ realm: 'map', mode: 'galaxies', cl: c })); }
  mark();
}
function mark() { B.classList.remove('wide'); const box = $('rail'); box.querySelectorAll('[data-id]').forEach(b => { const on = b.dataset.id === sel; b.setAttribute('aria-current', on); if (!on) return; const how = calm ? 'auto' : 'smooth'; innerWidth <= 940 ? box.scrollTo({ left: b.offsetLeft - innerWidth / 2 + b.offsetWidth / 2, behavior: how }) : box.scrollTo({ top: b.offsetTop - box.clientHeight / 2, behavior: how }); }); }
far.mark = mark;

// ---------- facts ----------
const empty = () => { $('facts').innerHTML = ''; };
const tabsHtml = T => `<div class="seg" id="tabs" role="group">${T.map(([k, n]) => `<button type="button" data-t="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div><div id="pane"></div>`;
function info() {
  if (B.classList.contains('tour') || !far.on) return; const el = $('facts'); el.scrollTop = 0; far.realm === 'system' ? systemInfo(el) : mapInfo(el);
  const t = $('tabs'); if (t) t.onclick = e => { const k = e.target.closest('button'); if (!k) return; tab = k.dataset.t; t.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === k)); pane(); };
}
far.info = info;
function systemInfo(el) {
  const S = X.cur, s = S.s, b = X.cur.byId[sel], p = b && b.p; if (!p && b) { if (tab === 'compare') tab = 'now'; }
  const T = p ? [['now', 'Now'], ['facts', 'Facts']] : [['now', 'Now'], ['facts', 'Facts'], ['compare', 'Compare with home']]; if (!T.some(t => t[0] === tab)) tab = 'now';
  if (p) el.innerHTML = `<h2>${p.name}</h2><p class="kind">${p.kind.n}</p><p class="blurb">${planetWords(s, p)}</p>${tabsHtml(T)}`;
  else el.innerHTML = `<h2>${s.name}</h2><p class="kind">${sel === 'star2' ? starKind({ ...S.star2, type: '', name: '' }) : S.kind}${s.ly ? `, ${lyText(s.ly)} away` : ''}</p><p class="blurb">${systemWords(s)}</p>
    ${sel === 'all' ? list(S.planets.map(b => ({ t: 'Planet ' + b.id, s: b.p.kind.n, r: 'year: ' + lasts(b.p.P) })), 'planets') : ''}${tabsHtml(T)}`;
  const l = el.querySelector('[data-l=planets]'); if (l) l.onclick = e => { const k = e.target.closest('button'); if (k) choose(S.planets[k.dataset.i].id); }; pane();
}
const guess = '<p class="note">No telescope has seen this surface. It is painted here from what is known: the planet’s size and how warm it is.</p>';
function pane() {
  const S = X.cur, s = S.s, b = S.byId[sel], p = b && b.p, el = $('pane'); el.onclick = null;
  if (p) {
    if (tab === 'now') {
      const light = s.L ? s.L / p.a ** 2 : null, next = X.nextCross(p, jdOf(clock.ms)), w = S.watch && S.watch.b === b && far.force ? S.watch : null;
      el.innerHTML = `${w ? curve(w) : ''}${rows([['A year here lasts', lasts(p.P)], ['From its star', '', 'v-d'], ...(p.e > .05 ? [['Range over a year', `${sig(p.a * (1 - p.e), 3)} to ${sig(p.a * (1 + p.e), 3)} AU`]] : []), ['Speed', '', 'v-s'], ...(light ? [['Starlight', light > 1.95 ? `${sig(light)} times what Earth gets` : light > 1.05 ? `${Math.round((light - 1) * 100)}% more than Earth gets` : light > .95 ? 'about what Earth gets' : `${sig(light * 100)}% of what Earth gets`]] : []), ...(next ? [['Next crosses its star', '', 'v-n']] : [])])}
        ${next ? `<button type="button" class="act" id="v-watch">${w ? 'Watch the next one' : 'Watch it from Earth’s side'}</button>` : `<p class="note">${p.t0 === null ? 'Its orbit is real. Where it is along that orbit is a guess, because the catalogue does not say.' : 'Its place along the orbit is worked out from how its star moves.'}</p>`}${guess}`;
      const q = $('v-watch'); if (q) q.onclick = () => choose(b.id, { watch: true }); live();
    } else {
      const g = p.M && !p.estR && !p.estM ? 9.81 * p.M / p.R ** 2 : null, about = x => x ? 'about ' : ''; el.innerHTML = `${rows([['Width', `${about(p.estR)}${sig(p.R, 3)} × Earth${p.estR ? ', estimated' : ''}`], ...(p.M ? [['Mass', `${p.min ? 'at least ' : about(p.estM)}${p.M > 95 ? sig(p.M / EARTH_M, 3) + ' × Jupiter' : sig(p.M, 3) + ' × Earth'}${p.estM && !p.min ? ', estimated' : ''}`]] : p.top ? [['Mass', `not measured, but below ${p.top > 95 ? sig(p.top / EARTH_M, 2) + ' × Jupiter' : sig(p.top) + ' × Earth'}`]] : p.odd ? [['Mass', 'not well measured yet']] : []), ...(g ? [['Gravity, compared with Earth', `${sig(g / 9.81)} ×`]] : []), ...(p.T ? [['Expected temperature', celsius(p.T)]] : []), ['Day and night', p.locked ? 'one side probably always faces the star' : 'length of its day not known'], ['Found', String(p.y)], ['How it was found', FOUND_BY[p.how]]])}${p.doubt ? '<p class="note">Some astronomers are not convinced that this planet is real.</p>' : ''}${sizes(p)}${you(p)}${guess}`; wireYou(p, g);
    } return;
  }
  if (tab === 'now') {
    const cross = S.planets.map(b => ({ b, t: X.nextCross(b.p, jdOf(clock.ms)) })).filter(q => q.t).sort((x, y) => x.t - y.t).slice(0, 5);
    el.innerHTML = `${rows([...(s.ly ? [['The light you see left', back(s.ly)]] : []), ['Where in our sky', CONST[s.con]], ...(s.mag !== null ? [['Seen from Earth', magText(s.mag)]] : []), ...(S.sunMag !== null ? [['Our Sun, seen from there', S.sunMag < 6 ? magText(S.sunMag) : 'too faint to see']] : []), ...(s.ly ? [['A trip at Voyager’s speed', big(+(s.ly * 17600).toPrecision(2)) + ' years']] : [])])}
      ${cross.length ? `<h3>Next to pass in front of the star</h3>${list(cross.map(q => ({ t: 'Planet ' + q.b.id, s: 'Watch it from Earth’s side', r: when.format(new Date(msOf(q.t))) })), 'cross')}` : ''}<p class="note">${cross.length ? 'Times are worked out from published orbits and can be off by an hour or so. ' : ''}${S.knownTilt ? '' : 'How this system is tilted toward us is not known. '}The planets are drawn far too big, so that you can see them. True scale, under View, shows their real size.${s.two && !S.star2 ? ' These planets circle two stars. Only one is drawn here.' : ''}</p>`;
    const l = el.querySelector('[data-l=cross]'); if (l) l.onclick = e => { const k = e.target.closest('button'); if (k) choose(cross[k.dataset.i].b.id, { watch: true }); };
  } else if (tab === 'facts') {
    const k = sel === 'star2' ? S.star2 : s, f = Math.min(...S.planets.map(b => b.p.y)), l = Math.max(...S.planets.map(b => b.p.y)), pulsar = S.kind === 'Pulsar';
    el.innerHTML = `${rows([...(pulsar ? [['Width', 'about 20 km']] : k.R ? [['Width', `${sig(k.R, k.R < .1 ? 2 : 3)} × the Sun`]] : []), ...(k.M ? [['Mass', `${sig(k.M, 3)} × the Sun`]] : []), ...(k.T ? [['Surface', celsius(k.T)]] : []), ...(sel !== 'star2' && s.L ? [['Light', s.L < .01 ? `${sig(s.L * 100)}% of the Sun’s` : `${sig(s.L)} × the Sun’s`]] : []), ...(s.age ? [['Age', `about ${s.age < 1 ? num(s.age * 1000) + ' million' : sig(Math.min(s.age, 13.5)) + ' billion'} years`]] : []), ...(s.stars > 1 ? [['Stars in the system', String(s.stars)]] : []), ['Planets', String(s.n)], ['First one found', String(f)], ...(l !== f ? [['Latest one found', String(l)]] : [])])}${pulsar ? '' : starSizes(k)}${wowList((FAMOUS[s.name] || {}).w)}`;
  } else el.innerHTML = compare(S);
}
// planets of this system and ours along one line, both on the same scale
function compare(S) {
  const H = [['Mercury', .387, '#b0a295', .38], ['Venus', .723, '#e8c98f', .95], ['Earth', 1, '#7db4ff', 1], ['Mars', 1.524, '#e07a4a', .53], ['Jupiter', 5.2, '#e0b48a', 11.2], ['Saturn', 9.58, '#ecd19a', 9.4], ['Neptune', 30.1, '#6e93ff', 3.9]], P = S.planets.map(b => [b.id, b.p.a, b.c, b.p.R]);
  const lo = Math.log10(Math.min(.3, ...P.map(p => p[1])) * .75), hi = Math.log10(Math.max(1.9, ...P.map(p => p[1])) * 1.35), x = v => 8 + 314 * (Math.log10(v) - lo) / (hi - lo), r = v => clamp(1.8 + Math.sqrt(v) * 1.7, 2.4, 8);
  const row = (l, y, z) => { const used = []; return `${z ? `<rect x="${x(z[0]).toFixed(1)}" y="${y - 13}" width="${(x(z[1]) - x(z[0])).toFixed(1)}" height="26" fill="#2f9a55" opacity=".38"/>` : ''}<path d="M4 ${y}H326" stroke="rgba(245,239,228,.25)"/>` + l.filter(p => x(p[1]) <= 326).map(p => { const X_ = x(p[1]), w = p[0].length * 6.4; let k = 0; while (used.some(u => u[2] === k && Math.abs(u[0] - X_) < (w + u[1]) / 2 + 4)) k++; used.push([X_, w, k]); const c = clamp(X_, w / 2, 330 - w / 2), t = y + 26 + k * 13; return `<circle cx="${X_.toFixed(1)}" cy="${y}" r="${r(p[3]).toFixed(1)}" fill="${p[2]}"/><text x="${c.toFixed(1)}" y="${t}" text-anchor="middle">${p[0]}</text>`; }).join(''); };
  const n = P.filter(p => p[1] < .387).length, inner = n === P.length ? (n > 1 ? 'Every planet here is' : 'This planet is') + ' closer to its star than Mercury is to the Sun.' : n ? `${cap(wordNum(n))} of these planets ${n > 1 ? 'are' : 'is'} closer in than Mercury.` : 'None of these planets is closer in than Mercury.';
  return `<h3>${S.s.name}</h3><svg class="sky" viewBox="0 0 330 66" role="img" aria-label="Distances of the planets of ${S.s.name} from their star">${row(P, 18, S.zone)}</svg><h3>The solar system</h3><svg class="sky" viewBox="0 0 330 66" role="img" aria-label="Distances of our planets from the Sun, on the same scale">${row(H, 18, [.95, 1.68])}</svg><p class="note">${inner} Green marks where water could be liquid on a planet with air. Each step to the right multiplies the distance.</p>`;
}
const circ = (o, h = 86) => { const m = Math.max(...o.map(q => q[1])), y = 50; let x = 0; return '<svg class="size" aria-hidden="true">' + o.map(q => { const r = Math.max(.8, q[1] / m * h / 2), c = x + r; x += 2 * r + 12; const t = `<circle cx="${c.toFixed(1)}" cy="${y}" r="${r.toFixed(1)}" fill="${q[2]}"/><text x="${x.toFixed(1)}" y="55">${q[0]}</text>`; x += q[0].length * 7 + 22; return t; }).join('') + '</svg>'; };
const sizes = p => { const big_ = p.R > 5, o = big_ ? ['Jupiter', 11.2, '#e0b48a'] : ['Earth', 1, '#7db4ff'], k = p.R / o[1]; return `<h3>${k > .95 && k < 1.05 ? 'As wide as ' + o[0] : k > 1 ? `${sig(k)} times as wide as ${o[0]}` : `${Math.round(k * 100)}% as wide as ${o[0]}`}</h3>${circ([[p.l, p.R, X.colorOf(p)], o])}`; };
const starSizes = s => s.R ? `<h3>Beside the Sun</h3>${circ([['', s.R, '#' + X.dotOf(s.T).map(v => Math.round(255 * Math.min(1, v ** .7)).toString(16).padStart(2, '0')).join('')], ['The Sun', 1, '#ffd27a']])}` : '';
const you = p => `<h3>You on ${p.name}</h3><div class="you"><label>Your weight, kg<input id="you-kg" type="number" min="1" max="500" inputmode="decimal" value="${state.kg}"></label><label>Your age, years<input id="you-age" type="number" min="0" max="130" inputmode="numeric" value="${state.age}"></label></div><div id="you-out"></div>`;
function wireYou(p, g) { const go = () => { const kg = +$('you-kg').value || 0, age = +$('you-age').value || 0, y = age * 365.25 / p.P; state.kg = kg; state.age = age; a.keep(); $('you-out').innerHTML = rows([['Your age in local years', num(y, y < 10 ? 2 : 0)], ...(g && p.R < 1.8 ? [['A scale would read', num(kg * g / 9.81) + ' kg']] : []), ...(X.cur.s.ly ? [['A message sent today would arrive in', String(Math.round(new Date().getFullYear() + X.cur.s.ly))]] : [])]); }; $('you-kg').oninput = $('you-age').oninput = go; go(); }

// ---------- how the starlight dips during a crossing ----------
function hidden(k, z) { if (z >= 1 + k) return 0; if (z <= Math.abs(1 - k)) return Math.min(1, k * k); const A = Math.acos((k * k + z * z - 1) / (2 * k * z)), C = Math.acos((1 - k * k + z * z) / (2 * z)); return (k * k * A + C - Math.sqrt(Math.max(0, (4 * z * z - (1 + z * z - k * k) ** 2) / 4))) / Math.PI; }
const fluxAt = (c, dt) => { const x = dt / (c.days / 2) * Math.sqrt(Math.max(.02, (1 + c.k) ** 2 - c.b ** 2)), z = Math.hypot(c.b, x), mu = Math.sqrt(Math.max(0, 1 - Math.min(1, z * z))); return hidden(c.k, z) * (.75 + .37 * mu); };
function curve(w) {
  const W_ = 330, H = 88, span = w.c.days * 1.1, top = 14, most = fluxAt(w.c, 0), y = v => top + v / most * (H - 34), P = []; for (let i = 0; i <= 160; i++) { const t = (i / 160 * 2 - 1) * span; P.push(`${(i / 160 * W_).toFixed(1)} ${y(fluxAt(w.c, t)).toFixed(1)}`); }
  w.y = y; w.span = span; return `<h3>Starlight reaching Earth</h3><svg class="sky" viewBox="0 0 ${W_} ${H}" role="img" aria-label="The star gets ${sig(most * 100)}% dimmer while the planet passes"><path d="M0 ${top}H${W_}" stroke="rgba(245,239,228,.18)"/><path d="M${P.join('L')}" fill="none" stroke="var(--c)" stroke-width="1.8"/><circle id="v-dot" r="4.5" fill="#fff"/><text x="0" y="${H - 2}">The planet hides ${most * 100 < .1 ? sig(most * 1e6) + ' millionths' : sig(most * 100) + '%'} of the light for ${lasts(w.c.days).replace(/^(\d+(\.\d)?) hours$/, (_, h) => h < 2 ? `${Math.round(h * 60)} minutes` : `${h} hours`)}</text></svg><p class="sub">This is how most planets were found.</p>`;
}
function live() {
  if (far.realm !== 'system' || !X.cur) return; const b = X.cur.byId[sel], p = b && b.p; if (!p || tab !== 'now' || !$('v-d')) return; const r = V.len(b.au), v = 29.78 * Math.sqrt((X.cur.s.M || 1) * Math.max(0, 2 / r - 1 / p.a)), n = X.nextCross(p, jdOf(clock.ms));
  $('v-d').textContent = `${a.kmText(r * AU_KM)}, ${sig(r, 3)} AU`; $('v-s').textContent = `${num(v, v < 10 ? 1 : 0)} km/s`; if ($('v-n') && n) $('v-n').textContent = when.format(new Date(msOf(n)));
}
far.live = live;
function dot() { const w = X.cur && X.cur.watch, d = $('v-dot'); if (!d || !w) return; const t = jdOf(clock.ms) - w.t0, x = clamp(t / w.span * .5 + .5, 0, 1); d.setAttribute('cx', (x * 330).toFixed(1)); d.setAttribute('cy', w.y(fluxAt(w.c, clamp(t, -w.span, w.span))).toFixed(1)); if (clock.playing && t > w.span * 1.02) { clock.ms = msOf(w.t0 - w.span); } }

function mapInfo(el) {
  const g = target && target.g, c = target && target.cl; let go = null;
  if (g) {
    B.style.setProperty('--c', g.c); const d = g.mw ? null : g.ly, lt = g.id === 'ic-1101' || g.ly > 4e8; el.innerHTML = `<h2>${g.name}</h2><p class="kind">${g.kind}${d ? `, ${lyText(d)} away` : ''}</p><p class="blurb">${g.b}</p>
      <div class="seg"><button type="button" data-v="top" aria-pressed="${!target.seen}">Best view</button>${g.mw ? '<button type="button" data-v="in">Black hole up close</button>' : `<button type="button" data-v="us" aria-pressed="${!!target.seen}">As seen from Earth</button>`}</div>
      ${rows([...g.f, ...(d ? [['The light you see left', `about ${big(d)} years ago`]] : []), ...(g.far ? [['Also called', g.far]] : []), ['Where in our sky', CONST[g.con]]])}${wowList(g.w)}<p class="note">${g.mw ? 'The arms are placed where radio telescopes have measured them. The far side is partly a guess, because the centre blocks our view.' : 'Drawn from its real size, shape and tilt. The single stars are not real ones.'}${lt ? ' Light has taken so long to arrive that space has grown on the way. Distances this large depend on how you count.' : ''}</p>`;
    go = v => { if (v === 'in') return far.toHome(() => a.visit('blackhole')); travel({ realm: 'map', mode: 'galaxies', g, seen: v === 'us' }).then(() => {}); target.seen = v === 'us'; el.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); };
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => go(b.dataset.v)); return;
  }
  if (c) { B.style.setProperty('--c', '#c3a7ff'); el.innerHTML = `<h2>${c.name}</h2><p class="kind">Gathering of galaxies, ${lyText(c.mly * 1e6)} away</p><p class="blurb">${c.t}</p>${rows([['The light you see left', `about ${big(c.mly * 1e6)} years ago`]])}${wowList(c.w)}<p class="note">Every dot is a real galaxy in its real direction. How deep each one lies inside the cluster is a guess.</p>`; return; }
  B.style.setProperty('--c', '#9db8ea');
  if (sel === 'web') { el.innerHTML = `<h2>Cosmic web</h2><p class="kind">43,016 real galaxies</p><p class="blurb">Every dot is a galaxy with billions of stars, in its real place. They are not spread evenly. They gather in clusters and long threads, with empty bubbles in between.</p>${rows([['Across this map', 'about 2 billion light-years'], ['You are', 'in the middle']])}${wowList(['The two dark wedges are not empty. The dust of our own Milky Way blocks the view that way.', 'The map ends where the survey ends. The universe goes on far beyond it.', 'The most distant galaxy confirmed so far, MoM-z14, was found by Webb. We see it as it was only 280 million years after the Big Bang, about 13.5 billion years ago.'])}<p class="note">Positions come from the 2MASS Redshift Survey and its catalogue of galaxy groups.</p>`; return; }
  const fam = X.systems.filter(s => s.star && s.name !== 'SWEEPS-11').slice(0, 40), top = ['TRAPPIST-1', 'Kepler-16', 'Beta Pictoris', '55 Cancri', 'Proxima Centauri', 'PSR B1257+12'].map(n => X.byName.get(n)).filter(Boolean);
  el.innerHTML = `<h2>Other systems</h2><p class="kind">${num(X.systems.length)} systems with ${num(X.systems.reduce((n, s) => n + s.n, 0))} planets</p><p class="blurb">Every dot is a star with planets, in its real place. Zoom out to see how far we have looked. Choose any dot to go there.</p>${list(top.map(s => ({ t: s.name, s: cap(blurbShort[s.name]), r: s.ly < 10 ? num(s.ly, 1) + ' ly' : num(s.ly) + ' ly' })), 'top')}<button type="button" class="act" id="v-all">Search all of them</button>${wowList(['The long beam of dots is where the Kepler telescope stared at one patch of sky for four years. There are planets in every other direction too. We just have not looked as hard.', 'On average, every star in our galaxy has at least one planet.'])}<p class="note">From NASA’s Exoplanet Archive, as of ${a.longDate.format(new Date(X.at + 'T12:00Z'))}.</p>`;
  el.querySelector('[data-l=top]').onclick = e => { const k = e.target.closest('button'); if (k) travel({ realm: 'system', s: top[k.dataset.i] }); }; $('v-all').onclick = () => openFind('famous');
}
const blurbShort = { 'TRAPPIST-1': 'seven worlds the size of Earth', 'Kepler-16': 'a planet with two suns', 'Beta Pictoris': 'young planets in a disk of dust', '55 Cancri': 'a world of lava', 'Proxima Centauri': 'the closest of all', 'PSR B1257+12': 'planets of a dead star' };

// ---------- find ----------
let ftab = 'famous', found = [];
const sysRow = (s, sub, r) => ({ t: s.name, s: sub || `${starKind(s)}, ${plural(s.n, 'planet')}`, r: r || (s.ly ? big(s.ly < 100 ? s.ly : Math.round(s.ly)) + ' ly' : ''), go: () => travel({ realm: 'system', s }) }), plRow = (p, sub, r) => ({ t: p.name, s: sub || p.kind.n, r: r || (p.sys.ly ? big(p.sys.ly) + ' ly' : ''), go: () => travel({ realm: 'system', s: p.sys, sel: p.l }) });
const galRow = g => ({ t: g.name, s: g.kind + (g.far ? ', ' + g.far : ''), r: g.mw ? 'home' : big(g.ly) + ' ly', go: () => toGalaxy(g.id) });
let all; const everyPlanet = () => all || (all = X.systems.flatMap(s => X.planets(s)));
const LISTS = {
  famous: () => [['', X.systems.filter(s => s.star).map(s => sysRow(s, FAMOUS[s.name].b.split(/(?<=[.!])\s/)[0]))]],
  nearest: () => [['', X.systems.filter(s => s.ly).slice(0, 60).map(s => sysRow(s))]],
  earth: () => [['Small worlds at the right distance for liquid water', everyPlanet().filter(p => p.zone && p.R < 1.7 && p.sys.ly).sort((x, y) => x.sys.ly - y.sys.ly).slice(0, 40).map(p => plRow(p, `${p.kind.n}, ${sig(p.R)} × Earth’s width${p.estR ? ' (estimated)' : ''}`))]],
  records: () => {
    const P = everyPlanet().filter(p => !p.doubt), top = (f, k, up) => P.filter(p => f(p) !== null).sort((x, y) => (up ? 1 : -1) * (f(x) - f(y))).slice(0, k), R = [];
    const one = (t, ps, r) => R.push([t, ps.map(p => plRow(p, p.kind.n, r(p)))]); R.push(['Most planets', X.systems.slice().sort((x, y) => y.n - x.n).slice(0, 5).map(s => sysRow(s, '', plural(s.n, 'planet')))]);
    one('Hottest', top(p => p.T && !p.estT && p.kind.k !== 'huge' ? p.T : null, 3), p => celsius(p.T)); one('Shortest year', top(p => p.kind.k !== 'huge' ? p.P : null, 4, 1), p => num(p.P * 24, 1) + ' hours'); one('Longest year', top(p => p.estP ? null : p.P, 4), p => big(+(p.P / 365.25).toPrecision(2)) + ' years'); one('Smallest', top(p => p.estR ? null : p.R, 4, 1), p => `${Math.round(p.R * 100)}% of Earth`); one('Most stretched orbit', top(p => p.e, 4), p => `${sig(p.a * (1 - p.e))} to ${sig(p.a * (1 + p.e))} AU`); one('First found', top(p => p.y, 5, 1), p => String(p.y)); one('Farthest away', top(p => p.sys.ly, 4), p => big(p.sys.ly) + ' ly'); return R;
  },
  newest: () => { const y = Math.max(...everyPlanet().map(p => p.y)); return [[`Announced in ${y}`, everyPlanet().filter(p => p.y === y).sort((x, z) => (x.sys.ly || 1e9) - (z.sys.ly || 1e9)).slice(0, 60).map(p => plRow(p))]]; },
  galaxies: () => [['', GALAXIES.map(galRow)], ['Where galaxies gather', [...CLUSTERS.map(c => ({ t: c.name, s: '', r: big(c.mly * 1e6) + ' ly', go: () => travel({ realm: 'map', mode: 'galaxies', cl: c }) })), { t: 'Cosmic web', s: '43,016 galaxies on one map', r: '', go: toWeb }]]],
};
function search(q) {
  const k = X.keyOf(q).replace(/^-|-$/g, ''); if (!k) return null; const hit = (n, w = 0) => { const t = X.keyOf(n), i = t.indexOf(k); return i < 0 ? null : (i ? 2 : 0) + t.length / 100 + w; }, out = [];
  const put = (n, row, w) => { const v = hit(n, w); if (v !== null) out.push([v, row]); };
  for (const b of [...world.bodies, HOLE]) put(b.name, () => ({ t: b.name, s: b.kind || 'Moon of ' + b.parent.name, r: 'solar system', go: () => far.toHome(o => a.visit(b.id, o)) }), -1);
  for (const g of GALAXIES) put(g.name + ' ' + (g.far || ''), () => galRow(g), -1); for (const c of CLUSTERS) put(c.name, () => ({ t: c.name, s: 'Gathering of galaxies', r: big(c.mly * 1e6) + ' ly', go: () => travel({ realm: 'map', mode: 'galaxies', cl: c }) }));
  const m = /^(.*\S)\s*([b-i])$/i.exec(q.trim()), pk = m && X.keyOf(m[1]); for (const s of X.systems) { put(s.name + (s.alt ? ' ' + s.alt : ''), () => sysRow(s), s.star ? -.5 : 0); if (pk && s.key === pk) { const p = X.planets(s).find(p => p.l === m[2].toLowerCase()); if (p) out.push([-2, () => plRow(p)]); } }
  return [['', out.sort((x, y) => x[0] - y[0]).slice(0, 40).map(o => o[1]())]];
}
function drawFind() {
  const q = $('q').value.trim(), box = $('found'); $('ftabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.f === ftab)); if (!X.loaded) { box.innerHTML = '<p class="sub">Getting the star catalogue…</p>'; X.load(VERSION).then(drawFind, () => box.innerHTML = '<p class="sub">Could not load the star catalogue. Check your connection and open this again.</p>'); return; }
  const L = q ? search(q) : LISTS[ftab](); found = []; const html = (L || []).map(([t, l]) => { const at = found.length; found.push(...l); return (t ? `<h2>${t}</h2>` : '') + list(l, 'f').replace(/data-i="(\d+)"/g, (_, n) => `data-i="${at + +n}"`); }).join(''); box.innerHTML = found.length ? html : `<p class="sub">Nothing found for “${q.replace(/[<>&]/g, '')}”. Try part of a name, such as Kepler or HD 189.</p>`;
}
$('q').oninput = drawFind; $('q').onkeydown = e => { if (e.key === 'Enter' && found[0]) { $('q').blur(); found[0].go(); a.shut(); } else if (e.key === 'Escape') { $('q').blur(); a.shut(); } };
$('ftabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; ftab = b.dataset.f; $('q').value = ''; drawFind(); $('find').scrollTop = 0; };
$('found').onclick = e => { const b = e.target.closest('button'); if (b) { const f = found[b.dataset.i]; a.shut(); f.go(); } };
function openFind(t) { if (t) { ftab = t; $('q').value = ''; } a.shut(); $('find').hidden = false; $('find-btn').setAttribute('aria-expanded', true); drawFind(); $('find').scrollTop = 0; if (matchMedia('(hover: hover)').matches) $('q').focus(); }
far.openFind = openFind;

// ---------- names ----------
const tags = new Map(), layer = $('names'); let tick_ = 0, hover = null;
function tag(o) { let t = tags.get(o.key); if (!t) { const el = document.createElement(o.go ? 'button' : 'em'); if (o.go) { el.type = 'button'; el.tabIndex = -1; el.innerHTML = '<i></i><span></span>'; } else el.innerHTML = '<span></span>'; t = { el, s: el.lastChild, cls: '', text: '' }; tags.set(o.key, t); layer.append(el); } if (t.text !== o.text) { t.s.textContent = t.text = o.text; t.w = o.text.length * 7.6 + 14; } if (o.c) t.el.style.setProperty('--lc', o.c); if (o.go) t.el.onclick = o.go; return t; }
const hide = t => { if (t.cls) t.el.className = t.cls = ''; };
function lay(L) {
  tick_++; const boxes = [], right = B.matches('.info:not(.wide)') && innerWidth > 620 ? innerWidth - $('info').offsetWidth * .86 : innerWidth, left = innerWidth > 940 ? 165 : -20, mid = innerHeight / 2, top = innerWidth < 1240 ? 116 : 62, low = innerWidth <= 620 ? 196 + (B.matches('.info:not(.bare):not(.tour)') ? innerHeight * .36 - 26 : 0) : innerWidth > 940 ? 96 : innerHeight < 500 ? 132 : 200; L.sort((x, y) => x.rank - y.rank); let shown = 0;
  for (const o of L) {
    if (shown > (innerWidth < 620 ? 14 : 34)) break; const s = screenOf(o.P); let on = state.labels && s && s[0] < right && (s[0] > left || Math.abs(s[1] - mid) > 235) && s[0] > -20 && s[1] > top && s[1] < innerHeight - low; if (!on) continue; const R = (o.r || 0) / s[2] / px(); if (R > innerHeight * (o.max || .13)) continue;
    const t = tag(o), x = s[0] + R * .75 + 5; if (x + t.w * .8 > right) continue; const y = s[1], box = [x, y - 10, x + t.w, y + 10]; if (boxes.some(k => k[0] < box[2] && k[2] > box[0] && k[1] < box[3] && k[3] > box[1])) continue; boxes.push(box); shown++; t.seen = tick_;
    const cls = `${o.cls || ''} on${R < 2 && !o.bare ? ' dot' : ''}${o.key === sel || o.sel ? ' sel' : ''}`; if (cls !== t.cls) t.el.className = t.cls = cls; t.el.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`; t.s.style.transform = `translateX(${(R * .75 + 5).toFixed(1)}px)`;
  }
  for (const t of tags.values()) if (t.seen !== tick_) hide(t);
}
function labels() {
  const L = [], O = rig.eye;
  if (far.realm === 'system') {
    const S = X.cur; if (rig.lens < 3) { L.push({ key: 'star', text: S.star2 ? 'Bigger sun' : S.s.name, P: V.sub(S.star.S, O), r: S.star.r, c: S.star.c, rank: 1, go: () => choose('star') }); if (S.star2) L.push({ key: 'star2', text: 'Smaller sun', P: V.sub(S.star2.S, O), r: S.star2.r, c: S.star2.c, rank: 2, go: () => choose('star2') });
      for (const b of S.planets) if (b.vis > .4 || b.fast) L.push({ key: b.id, text: 'Planet ' + b.id, P: V.sub(b.S, O), r: b.r, c: b.c, rank: b.id === sel ? 0 : 3, go: () => choose(b.id) });
      if (S.zone && world.show.life && S.zoneR && sel === 'all') { const f = rig.fwd, h = V.norm([-f[2], 0, f[0]]); L.push({ key: '_z', text: 'Water could be liquid here', cls: 'zone', bare: 1, P: V.sub(V.mul(h, S.zoneR), O), rank: 8 }); }
      if (S.earth && world.show.orbits && sel === 'all') { const f = rig.fwd, h = V.norm(V.add(V.mul(V.norm([-f[2], 0, f[0]]), -1), [-f[0] * .5, 0, -f[2] * .5])); L.push({ key: '_e', text: 'Earth would be here', cls: '', bare: 1, P: V.sub(V.mul(h, S.earthR), O), rank: 9 }); }
      if (S.s.ly) L.push({ key: '_s', text: 'Our Sun', cls: 'wind', bare: 1, P: V.mul(S.home, 1e4), rank: 5 }); }
  } else {
    const D = rig.d, near = D < 4e5; if (D < 3e5) L.push({ key: '_sun', text: D < 4000 ? 'The Sun' : 'You are here', c: '#ffb347', P: V.sub([0, 0, 0], O), rank: 0, go: () => far.toHome(o => a.home(o)) });
    if (near) { if (D < 3e4) for (const s of X.famous || (X.famous = X.systems.filter(s => s.star))) { const P = V.sub(s.at, O), d = V.len(P); if (d < D * 40 + 60 && !(target.s === s && far.busy)) L.push({ key: s.key, text: s.name, c: '#ffd9a0', P, rank: 3 + (PICKS.includes(s.name) ? 0 : 1) + Math.min(1, d / D / 40), go: () => travel({ realm: 'system', s }) }); }
      if (D < 200) for (let i = 0; i < 60; i++) { const s = X.systems[i]; if (!s.star) L.push({ key: s.key, text: s.name, c: '#ffd9a0', cls: 'moon', P: V.sub(s.at, O), rank: 6 + i / 60, go: () => travel({ realm: 'system', s }) }); }
      if (target.s) L.push({ key: '_t', text: target.name, c: '#fff', P: V.sub(target.at, O), rank: -1, go: () => travel({ realm: 'system', s: target.s }) });
      if (D < 420) STAR_NAMES.forEach((n, i) => { const P = V.sub(X.bright[i].at, O); if (V.len(P) < D * 5) L.push({ key: '*' + n, text: n, cls: 'moon wind', bare: 1, P, rank: 7 + i / 50 }); }); }
    if (D > 2e4) { for (const g of GALAXIES) if (!g.mw || D > 2.5e5) L.push({ key: g.id, text: g.name, c: g.c, P: V.sub(g.at3, O), r: g.R * .7, max: .22, sel: target.g === g, rank: target.g === g ? -1 : g.mw ? 0 : 2 + Math.abs(Math.log10(V.len(V.sub(g.at3, O)) / D)), go: () => toGalaxy(g.id) }); if (D < 2.5e5 && X.outside > .5) L.push({ key: '_gc', text: 'Centre of the galaxy', cls: 'moon', bare: 1, P: V.sub(X.GC, O), rank: 6 }); }
    if (D > 1.2e7) for (const c of CLUSTERS) { const P = V.sub(V.mul(X.lbVec(c.l, c.b), c.mly * 1e6), O); if (V.len(P) < D * 12) L.push({ key: c.id, text: c.name, c: '#c3a7ff', bare: 1, P, sel: target.cl === c, rank: target.cl === c ? -1 : 3, go: () => travel({ realm: 'map', mode: 'galaxies', cl: c }) }); }
    if (world.show.rings) for (const o of X.loops) { if (o.material.uniforms.uA.value < .12) continue; const f = rig.fwd, h = V.norm([-f[2] * .8 - f[0] * .6, 0, f[0] * .8 - f[2] * .6]); L.push({ key: '_r' + o.R, text: lyText(o.R) + ' from here', cls: 'ring', bare: 1, P: V.sub(V.mul(h, -o.R), O), rank: 12 }); }
    if (hover && hover.s && near) L.push({ key: '_h', text: `${hover.s.name}, ${plural(hover.s.n, 'planet')}`, c: '#fff', cls: 'hov', P: V.sub(hover.s.at, O), rank: -2, go: () => travel({ realm: 'system', s: hover.s }) });
  }
  lay(L);
}
far.pick = (x, y) => {
  let best = null, score = 1e9; const t = (h, P, r, min, w = 0) => { const s = screenOf(P); if (!s) return; const R = (r || 0) / s[2] / px(), d = Math.hypot(s[0] - x, s[1] - y); if (d < Math.max(R, min)) { const v = (d < R && r ? -100 + s[2] * 1e-9 : d) + w; if (v < score) { score = v; best = h; } } }, O = rig.eye, touch = matchMedia('(hover: none)').matches ? 1.7 : 1;
  if (far.realm === 'system') { const S = X.cur; if (rig.lens > 3) return null; t('star', V.sub(S.star.S, O), S.star.r, 14); if (S.star2) t('star2', V.sub(S.star2.S, O), S.star2.r, 12); for (const b of S.planets) if (b.vis > .4) t(b.id, V.sub(b.S, O), b.r, 15 * touch, -3); return best; }
  const D = rig.d; if (D < 4e5) { for (const s of X.systems) if (s.ly) t({ s }, V.sub(s.at, O), 0, 9 * touch, s.star ? -5 : 0); t('sun', V.sub([0, 0, 0], O), 0, 12 * touch, -6); } if (D > 2e4) for (const g of GALAXIES) if (!g.mw || D > 3e5) if (target.g !== g || g.R / D < .15) t({ g }, V.sub(g.at3, O), g.R * .5, 14 * touch); if (D > 1.2e7) for (const c of CLUSTERS) t({ cl: c }, V.sub(V.mul(X.lbVec(c.l, c.b), c.mly * 1e6), O), 0, 14 * touch, 3); return best;
};
far.hover = (x, y) => { hover = far.pick(x, y); if (hover && !hover.s) hover = hover.g || hover.cl || typeof hover === 'string' ? hover : null; return !!hover; };

// ---------- the ruler: how wide the view is ----------
const LO = Math.log10(5), HI = Math.log10(2.2e9), posR = D => clamp((Math.log10(D) - LO) / (HI - LO), 0, 1) * 1000, TICKS = [[45, 'Nearby stars'], [5000, 'Our corner', 'minor'], [1.5e5, 'Milky Way'], [7e6, 'Neighbours', 'minor'], [1.3e9, 'Cosmic web']];
$('reach').oninput = e => { const D = 10 ** (LO + e.target.value / 1000 * (HI - LO)); if (rig.fly && !far.busy) rig.fly = null; if (!far.busy) rig.gd = D; };
$('rticks').innerHTML = TICKS.map(([D, t, c], i) => `<button type="button" class="${c || ''}" data-i="${i}" style="left:${posR(D) / 10}%">${t}</button>`).join('');
$('rticks').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; i === 0 ? toStars() : i === 1 ? travel({ realm: 'map', mode: 'stars', id: 'sun', D: 5000 }) : i === 2 ? toGalaxy('milky-way') : i === 3 ? travel({ realm: 'map', mode: 'galaxies', id: 'sun', D: 7e6 }) : toWeb(); };
let lastD = 0;
function ruler() { const D = rig.d; if (Math.abs(D / lastD - 1) < .004) return; lastD = D; const w = 2 * D * Math.tan(W) * Math.min(1.5, innerWidth / innerHeight); $('span').textContent = w < 1 ? 'Less than a light-year' : big(+w.toPrecision(2)) + ' light-years'; if (document.activeElement !== $('reach') || !$('reach').matches(':active')) $('reach').value = posR(D); $('reach').setAttribute('aria-valuetext', $('span').textContent + ' across'); }

// ---------- every frame ----------
let turn = null;
far.move = (dt, rate) => {
  if (far.realm !== 'system') return; X.place(jdOf(clock.ms), dt, rate);
  // ride along with the planet being visited, so that its sunlit side stays in view
  const b = X.cur.byId[rig.id], f = rig.fly; if (!b || !b.p || b.fast) { turn = null; return; }
  if (turn && turn.b === b) { const d = angle(0, b.az - turn.az); rig.th += d; rig.gth += d; if (f && f.steer) { f.th0 += d; f.th1 += d; } } turn = { b, az: b.az };
};
far.draw = dt => {
  if (far.realm === 'system') { X.drawSystem(rig, dt); dot(); if (!far.busy) { const S = X.cur; say(far.force ? 'The view from Earth’s side, at true scale' : S.planets.some(b => b.p.t0 !== null) ? 'Real orbits, on this date' : 'Real orbits. Where the planets are along them is a guess'); } }
  else { X.drawMap(rig, dt, target && target.g); ruler(); if (!far.busy) say(target && target.g && rig.d < target.g.R * 12 ? target.g.mw ? 'Our galaxy, as it would look from outside' : 'At its real place, size and tilt' : rig.d < 4e5 ? 'Every star with known planets, in its real place' : rig.d < 2e7 ? 'Galaxies near us, in their real places' : '43,016 galaxies, in their real places'); }
  labels();
};
far.dates = () => { const S = X.cur, jd = jdOf(clock.ms), L = S ? S.planets.flatMap(b => { const t = X.nextCross(b.p, jd); return t ? [0, 1, 2, 3].map(i => ({ b, t: t + i * b.p.P })) : []; }).sort((x, y) => x.t - y.t).slice(0, 14) : []; $('events').innerHTML = L.length ? `<h2>Planets passing in front of ${S.s.name}</h2>${list(L.map(q => ({ t: 'Planet ' + q.b.id, s: 'As seen from Earth', r: when.format(new Date(msOf(q.t))) })), 'x')}` : '<p class="sub">None of these planets is known to pass in front of its star as seen from Earth.</p>'; $('events').querySelectorAll('button').forEach((k, i) => k.onclick = e => { e.stopPropagation(); const q = L[i]; a.shut(); goTo(msOf(q.t - .3), clock.rate); choose(q.b.id, { watch: true }); }); };
far.fit = () => { if (!rig.fly && far.realm === 'system' && sel === 'all') rig.gd = over(); };
far.caption = h => { const m = byPath(h); if (!m || typeof m === 'string') return null; if (m[1] === 'galaxy') { const g = GALAXIES.find(g => g.id === m[2]); return [g.name, g.b]; } const s = X.byKey.get(m[2]); return s ? [s.name, (X.planets(s), systemWords(s))] : null; };
far.sel = () => sel; far.target = () => target; far.travel = travel; far.choose = choose; far.X = X;
return far;
};
