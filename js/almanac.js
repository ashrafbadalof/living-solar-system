// Works out what will happen in the sky, from the same orbits that move the planets.
// Everything here is a pure function of the day (Julian day number); nothing is looked up from a list of events.

const ALM = (() => {
  const D = 1 / DEG, wrap = x => ((x + 180) % 360 + 360) % 360 - 180, ang = (a, b) => Math.atan2(V.len(V.cross(a, b)), V.dot(a, b)) * D;
  const lonOf = v => Math.atan2(v[1], v[0]) * D, NAKED = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'], NAME = id => BODY[id].name;
  const LT = .00577551833;   // days for light to cross one AU

  // as seen from Earth: vector in AU, allowing for the time light takes
  function geo(id, jd) { const t = jd - V.len(V.sub(where(id, jd), where('earth', jd))) * LT; return V.sub(where(id, t), where('earth', t)); }
  const sunGeo = jd => V.mul(where('earth', jd - LT), -1);

  function root(f, a, b) { let fa = f(a); for (let i = 0; i < 40; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } if (b - a < 1e-5) break; } return (a + b) / 2; }
  // every zero of a wrapped angle between two days
  function zeros(f, a, b, step) { const o = []; let x0 = a, f0 = f(a); for (let x = a + step; x < b + step; x += step) { const f1 = f(x); if (f0 * f1 <= 0 && Math.abs(f0 - f1) < 120) o.push([root(f, x0, x), f1 > f0]); x0 = x; f0 = f1; } return o.filter(r => r[0] < b); }
  // every lowest point
  function dips(f, a, b, step) {
    const o = []; let p = f(a - step), q = f(a);
    for (let x = a; x < b; x += step) { const r = f(x + step); if (q <= p && q < r) { let lo = x - step, hi = x + step; for (let i = 0; i < 44 && hi - lo > 1e-5; i++) { const m = lo + (hi - lo) * .382, n = lo + (hi - lo) * .618; if (f(m) < f(n)) hi = n; else lo = m; } const t = (lo + hi) / 2; o.push([t, f(t)]); } p = q; q = r; }
    return o;
  }

  // ---------- Moon ----------
  const moonLag = jd => wrap(lonOf(moonGeo(jd)) - lonOf(sunGeo(jd)));   // 0 at new moon, ±180 at full
  function phaseTime(k, full) {   // k counts new moons since 2000
    let t = 2451550.09766 + 29.530588861 * (k + (full ? .5 : 0)); for (let i = 0; i < 6; i++) t -= (full ? wrap(moonLag(t) - 180) : moonLag(t)) / 12.19; return t;
  }
  const newMoon = jd => Math.floor((jd - 2451550.09766) / 29.530588861);
  const ER = AU_KM / 6378.137;   // Earth radii in an AU

  const PLACES = 'Alaska 64 -150|western Canada 58 -120|the Canadian Arctic 72 -95|Greenland 72 -40|Iceland 65 -19|the western United States 40 -115|the central United States 38 -97|the eastern United States 37 -80|Mexico 22 -102|Central America 13 -86|the Caribbean 18 -70|Colombia 4 -73|Brazil -10 -52|Peru -10 -76|Chile -30 -71|Argentina -36 -65|Patagonia -48 -70|the North Atlantic 45 -35|the central Atlantic 12 -40|the South Atlantic -30 -18|Spain 40 -4|Britain 53 -2|Scandinavia 64 17|central Europe 49 14|Italy 42 13|Türkiye 39 34|western Russia 56 42|Siberia 63 100|the Russian Far East 65 160|the Arctic Ocean 86 0|Morocco 31 -7|Algeria 28 3|Libya 27 17|Egypt 26 32|Sudan 15 30|West Africa 10 -5|Nigeria 9 8|central Africa -2 21|Ethiopia 9 40|East Africa -4 36|Angola -12 18|southern Africa -27 24|Madagascar -19 47|Saudi Arabia 24 45|Iran 32 54|Central Asia 45 67|Pakistan 30 70|India 21 79|Sri Lanka 7 81|Tibet 33 88|western China 40 95|eastern China 32 114|Mongolia 47 104|Japan 37 139|Southeast Asia 16 102|Indonesia -3 115|the Philippines 12 123|Papua New Guinea -6 146|western Australia -25 120|central Australia -24 134|eastern Australia -30 149|New Zealand -42 173|the North Pacific 45 -170|the central Pacific 8 -165|the western Pacific 15 155|the eastern Pacific 5 -115|the South Pacific -28 -140|the far South Pacific -55 -130|the Indian Ocean -15 78|the southern Indian Ocean -42 75|the Arabian Sea 15 64|Antarctica -80 60|West Antarctica -76 -110|the Southern Ocean -62 20|the southern Atlantic -50 -30'.split('|').map(s => { const m = /^(.*) (-?\d+) (-?\d+)$/.exec(s); return [m[1], lonlatE(+m[2], +m[3])]; });
  function lonlatE(la, lo) { la *= DEG; lo *= DEG; return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]; }
  const placeName = u => PLACES.reduce((a, p) => { const d = V.dot(p[1], u); return d > a[1] ? [p[0], d] : a; }, ['', -2])[0];

  // the Moon's shadow axis against Earth's centre, in Earth radii
  function axis(jd) {
    const m = V.mul(moonGeo(jd), ER), s = V.mul(sunGeo(jd), ER), u = V.norm(V.sub(m, s)), p = V.sub(m, V.mul(u, V.dot(m, u))); return { m, s, u, p, d: V.len(p) };
  }
  function solar(k) {
    const t0 = phaseTime(k); if (Math.abs(Math.asin(clampA(V.norm(moonGeo(t0))[2])) * D) > 1.75) return null;
    const [t, d] = dips(x => axis(x).d, t0 - .15, t0 + .15, .05).concat([[t0, axis(t0).d]]).sort((a, b) => a[1] - b[1])[0]; if (d > 1.52) return null;
    const A = axis(t), z = Math.sqrt(Math.max(0, 1 - d * d)), P = V.sub(A.p, V.mul(A.u, z)), ratio = P => Math.asin(.27246 / V.len(V.sub(A.m, P))) / Math.asin(109.1 / V.len(V.sub(A.s, P)));
    const dark = .27246 - Math.abs(V.dot(A.m, A.u)) * 108.85 / V.len(V.sub(A.s, A.m)), kind = d > .9972 + Math.abs(dark) ? 'partial' : ratio(P) > 1 ? (ratio(A.p) < 1 ? 'hybrid' : 'total') : 'annular'; let ll = null, near = '';
    if (kind !== 'partial') { const f = spinFrame(BODY.earth.rot), a = spinAngle(BODY.earth.rot, t), x = V.dot(P, f.node), y = V.dot(P, f.side), q = V.dot(P, f.pole); const lon = wrap(Math.atan2(y, x) * D - a * D), lat = Math.asin(clampA(q)) * D; ll = [lat, lon]; near = placeName(lonlatE(lat, lon)); }
    return { jd: t, kind, d, ll, near };
  }
  const clampA = x => Math.max(-1, Math.min(1, x));
  function lunar(k) {
    const t0 = phaseTime(k, true); if (Math.abs(Math.asin(clampA(V.norm(moonGeo(t0))[2])) * D) > 1.6) return null;
    const off = x => { const m = moonGeo(x), a = V.norm(V.mul(sunGeo(x), -1)), k = V.dot(m, a); return V.len(V.sub(m, V.mul(a, k))) * ER; };
    const [t, d] = dips(off, t0 - .15, t0 + .15, .05).concat([[t0, off(t0)]]).sort((a, b) => a[1] - b[1])[0];
    const dm = V.len(moonGeo(t)) * ER, ds = V.len(sunGeo(t)), ru = (1.01 / dm + (8.794 - 959.63) / 3600 * DEG / ds) * dm, mag = (ru + .2725 - d) / .545;
    return mag <= 0 ? null : { jd: t, kind: mag >= 1 ? 'total' : 'partial', mag };
  }

  // ---------- how a planet looks from Earth ----------
  function look(id, jd) {
    const g = id === 'moon' ? moonGeo(jd) : geo(id, jd), s = sunGeo(jd), h = id === 'moon' ? V.add(g, where('earth', jd)) : V.add(g, V.mul(s, -1));
    const r = V.len(h), d = V.len(g), ph = ang(h, g), el = ang(g, s), east = wrap(lonOf(g) - lonOf(s)) > 0, lit = (1 + Math.cos(ph * DEG)) / 2, b = 5 * Math.log10(r * d), a = ph;
    const M = { mercury: () => -.613 + .06328 * a - .0016336 * a * a + 3.3644e-5 * a ** 3 - 3.4265e-7 * a ** 4 + 1.6893e-9 * a ** 5 - 3.0334e-12 * a ** 6, venus: () => a < 163.7 ? -4.384 - .001044 * a + 3.687e-4 * a * a - 2.814e-6 * a ** 3 + 8.938e-9 * a ** 4 : -4, mars: () => a < 50 ? -1.601 + .02267 * a - .0001302 * a * a : -.4, jupiter: () => -9.395 - 3.7e-4 * a + 6.16e-4 * a * a, saturn: () => { const B = Math.abs(ringTilt(jd)[0]) * DEG; return -8.914 - 1.825 * Math.sin(B) + .026 * a - .378 * Math.sin(B) * Math.exp(-2.25 * a); }, uranus: () => -7.11, neptune: () => -7, pluto: () => -.9 };
    const lon = lonOf(g), lat = Math.asin(g[2] / d) * D, x = (lon + 360) % 360, sign = (ZODIAC.slice().reverse().find(z => x >= z[0]) || ZODIAC[ZODIAC.length - 1])[1];
    return { el, east, lit, lon, lat, d, mag: M[id] ? M[id]() + b : null, sign: Math.abs(lat) < 9 ? sign : null };
  }
  // tilt of a planet's equator toward Earth and toward the Sun, in degrees (positive = north side in view)
  function ringTilt(jd, id = 'saturn') { const n = skyDir(BODY[id].rot[0], BODY[id].rot[1]), p = where(id, jd), e = where('earth', jd); return [Math.asin(V.dot(n, V.norm(V.sub(e, p)))) * D, Math.asin(-V.dot(n, V.norm(p))) * D]; }

  // ---------- seasons: angle of the Sun along the planet's own year, 0 at the northern spring equinox ----------
  function seasonAngle(id, jd) {
    if (id === 'earth') return (lonOf(sunGeo(jd)) + 1.396971 * (jd - 2451545) / 36525 + 720) % 360;
    const p = where(id, jd), v = V.sub(where(id, jd + .01), p), n0 = V.norm(V.cross(p, v)); let n = skyDir(BODY[id].rot[0], BODY[id].rot[1]);
    // the pole that the planet actually turns around decides which side is north, except for the usual convention for Venus and Uranus
    const x = V.norm(V.cross(n, n0)), y = V.cross(n0, x), s = V.mul(p, -1); return ((Math.atan2(V.dot(s, y), V.dot(s, x)) * D) % 360 + 360) % 360;
  }
  const SEASON = ['Spring', 'Summer', 'Autumn', 'Winter'];

  // ---------- meteor showers: the day Earth reaches the thick of each dust trail ----------
  const SHOWERS = [[283.15, 'Quadrantid', 80, null, 'asteroid 2003 EH1'], [32.32, 'Lyrid', 18, null, 'Comet Thatcher'], [45.5, 'Eta Aquariid', 50, 'halley', 'Halley’s Comet'], [140, 'Perseid', 100, 'swifttuttle', 'Swift–Tuttle'], [208, 'Orionid', 20, 'halley', 'Halley’s Comet'], [235.27, 'Leonid', 15, null, 'Comet Tempel–Tuttle'], [262.2, 'Geminid', 150, null, 'the asteroid Phaethon']];

  const cap = s => s[0].toUpperCase() + s.slice(1);
  const ev = (jd, text, sub, go, kind, o) => Object.assign({ jd, text, sub, go, kind }, o);
  const degText = x => x < 1 / 6 ? (m => `${m} arcminute${m === 1 ? '' : 's'} apart`)(Math.max(1, Math.round(x * 60))) : `${x.toFixed(1)}° apart`;

  // days when Mercury or Venus passes between us and the Sun while near enough to our own plane to cross its face
  function crossings(id, a, b) {
    const p = BODY[id].el, e = BODY.earth.el, L = (q, x, k) => q[0][k] + q[1][k] * (x - 2451545) / 36525, rate = (p[1][3] - e[1][3]) / 36525, w = id === 'venus' ? 7 : 11, tol = id === 'venus' ? 9 : 18, o = [];
    for (let t = a - w - (((L(p, a - w, 3) - L(e, a - w, 3)) % 360 + 360) % 360) / rate; t < b + w; t += 360 / rate) { const n = Math.abs(wrap(L(e, t, 3) - L(p, t, 5))); if (Math.min(n, 180 - n) < tol) o.push(...zeros(x => wrap(lonOf(geo(id, x)) - lonOf(sunGeo(x))), t - w, t + w, w / 3)); }
    return o.filter(([t]) => t >= a && t < b);
  }

  const FIND = {
    solar(a, b) { const o = []; for (let k = newMoon(a); k <= newMoon(b) + 1; k++) { const e = solar(k); if (e && e.jd >= a && e.jd < b) o.push(ev(e.jd, e.kind === 'partial' ? 'Partial solar eclipse' : cap(e.kind) + ' solar eclipse', e.near ? `Best near ${e.near}` : 'The Moon clips the Sun’s edge', 'earth', 'eclipse', { lead: .09, rate: 600, sun: .22, big: e.kind === 'total' || e.kind === 'hybrid', type: e.kind, ll: e.ll })); } return o; },
    lunar(a, b) { const o = []; for (let k = newMoon(a) - 1; k <= newMoon(b) + 1; k++) { const e = lunar(k); if (e && e.jd >= a && e.jd < b) o.push(ev(e.jd, cap(e.kind) + ' lunar eclipse', e.kind === 'total' ? 'The whole Moon turns red' : `Earth’s shadow covers ${Math.round(e.mag * 100)}% of the Moon’s width`, 'moon', 'eclipse', { lead: .1, rate: 600, sun: .25, type: e.kind })); } return o; },
    phases(a, b) { const o = []; for (let k = newMoon(a) - 1; k <= newMoon(b) + 1; k++) for (const f of [0, 1]) { const t = phaseTime(k, f); if (t >= a && t < b) o.push(ev(t, f ? 'Full moon' : 'New moon', f && V.len(moonGeo(t)) * AU_KM < 361000 ? 'A supermoon, closer than usual' : f ? 'Up all night' : 'Lost in the Sun’s glare', 'moon', 'phase', { rate: 3600 })); } return o; },
    oppose(a, b, ids = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune']) { const o = []; for (const id of ids) for (const [t] of zeros(x => wrap(lonOf(geo(id, x)) - lonOf(sunGeo(x)) - 180), a, b, 12)) { const d = V.len(geo(id, t)); o.push(ev(t, `${NAME(id)} at its best`, id === 'mars' ? `Up all night, ${Math.round(d * AU_KM / 1e6)} million km away` : 'Opposite the Sun and up all night', id, 'planet', { rate: 86400 })); } return o; },
    elong(a, b, ids = ['venus']) { const o = []; for (const id of ids) for (const [t, v] of dips(x => -ang(geo(id, x), sunGeo(x)), a, b, 5)) { if (-v < 16) continue; const e = wrap(lonOf(geo(id, t)) - lonOf(sunGeo(t))) > 0; o.push(ev(t, `${NAME(id)} at its best`, `${Math.round(-v)}° from the Sun in the ${e ? 'evening' : 'morning'} sky`, id, 'planet', { rate: 86400 })); } return o; },
    transit(a, b, ids = ['mercury', 'venus']) { const o = []; for (const id of ids) for (const [t] of crossings(id, a, b)) { if (V.len(geo(id, t)) > 1) continue; const [u, v] = dips(x => ang(geo(id, x), sunGeo(x)), t - 1, t + 1, .25)[0] || [t, 9]; if (v < .2666) o.push(ev(u, `${NAME(id)} crosses the Sun`, 'A tiny black dot on the Sun’s face', id, 'rare', { rate: 3600, big: 1, lead: .1, sep: v })); } return o; },
    pairs(a, b, max = 1, only) {
      const o = [], P = NAKED, cache = new Map(), g = (id, x) => { const k = id + x; let v = cache.get(k); if (!v) { v = V.norm(geo(id, x)); if (cache.size > 400) cache.clear(); cache.set(k, v); } return v; };
      for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) if (!only || P[i] === only || P[j] === only) for (const [t, v] of dips(x => ang(g(P[i], x), g(P[j], x)), a, b, i === 3 ? 8 : i === 2 ? 4 : 2)) {
        const giants = i === 3; if (v > (giants ? 1.5 : max)) continue; const el = ang(geo(P[i], t), sunGeo(t)); if (el < 12) { if (v > .02) continue; }
        const e = wrap(lonOf(geo(P[i], t)) - lonOf(sunGeo(t))) > 0; o.push(ev(t, v * DEG < (BODY[P[i]].R / V.len(geo(P[i], t)) + BODY[P[j]].R / V.len(geo(P[j], t))) / AU_KM ? `${NAME(P[i])} covers ${NAME(P[j])}` : `${NAME(P[i])} meets ${NAME(P[j])}`, el < 12 ? 'Too close to the Sun to watch safely' : `${degText(v)} in the ${e ? 'evening' : 'morning'} sky`, 'earth', giants ? 'rare' : 'planet', { rate: 43200, sky: 1, ids: [P[i], P[j]], big: giants, sep: v })); }
      return o;
    },
    seasons(a, b) { const f = x => (lonOf(sunGeo(x)) + 1.396971 * (x - 2451545) / 36525 + 720) % 360, o = []; for (let q = 0; q < 4; q++) for (const [t] of zeros(x => wrap(f(x) - q * 90), a, b, 20)) o.push(ev(t, ['March equinox', 'June solstice', 'September equinox', 'December solstice'][q], ['Day and night are equal. Spring starts in the north', 'Longest day in the north, shortest in the south', 'Day and night are equal. Autumn starts in the north', 'Shortest day in the north, longest in the south'][q], 'earth', 'season', { rate: 3600 })); return o; },
    meteors(a, b) { const o = []; for (const [l, n, r, id, src] of SHOWERS) for (const [t] of zeros(x => wrap(lonOf(sunGeo(x)) - l), a, b, 20)) o.push(ev(t, `${n} meteors peak`, `Up to ${r} an hour. Dust from ${src}`, id || 'earth', 'meteor', { rate: 86400 })); return o; },
    comets(a, b, ids = ['halley', 'swifttuttle', 'comet67p', 'halebopp']) { const o = []; for (const id of ids) { const c = BODY[id].orb0, t = c.tps ? c.tps.slice() : [c.tp]; while (t[t.length - 1] < b) t.push(t[t.length - 1] + c.P); for (const x of t) if (x >= a && x < b) o.push(ev(x, `${BODY[id].short || NAME(id)} rounds the Sun`, id === 'comet67p' ? 'Closest to the Sun. Needs a telescope' : 'At its brightest around now', id, 'comet', { rate: 86400, big: id !== 'comet67p' })); } return o; },
    rings(a, b) { return zeros(x => ringTilt(x)[0], a, b, 10).map(([t]) => ev(t, 'Saturn’s rings vanish', 'Seen exactly edge-on from Earth', 'saturn', 'rare', { rate: 86400 })); },
    apophis(a, b) { const t = 2462240.40694; return t >= a && t < b ? [ev(t, 'Apophis skims past Earth', '31,600 km above the ground', 'earth', 'rare', { flyby: 'apophis', big: 1 })] : []; },
    craft(a, b) { const o = []; for (const c of CRAFT) if (c.path) for (const h of hitsOf(c)) if (h.jd >= a && h.jd < b) { const in_ = c.stay && c.stay[0] === h.id; o.push(ev(h.jd, `${c.name} ${in_ ? 'arrives at' : 'flies past'} ${NAME(h.id)}`, in_ ? 'After years of travel' : 'Borrowing speed from the planet', h.id, 'craft', { flyby: c.id, big: 1 })); } return o; },
    // round-number distances for spacecraft leaving the solar system
    far(a, b, id) { const o = [], c = BODY[id], day_ = 173.1446, add = (k, d, text, sub) => { const f = x => V.len(k ? V.sub(roam(c, x).p, where('earth', x)) : roam(c, x).p) - d; if (f(a) >= 0 || f(b) < 0) return; let x = a; while (f(x) < 0) x += 20; o.push(ev(root(f, x - 20, x), text, sub, id, 'craft', { rate: 86400 })); }; for (const n of [100, 150, 200, 300, 500, 1000]) add(0, n, `Passes ${n.toLocaleString('en')} AU`, `${n.toLocaleString('en')} times Earth’s distance from the Sun`); for (const n of [1, 2, 3, 5]) add(1, day_ * n, `${n} light-day${n > 1 ? 's' : ''} from Earth`, `A radio signal takes ${n * 24} hours one way`); return o; },
  };

  const sortE = o => o.sort((x, y) => x.jd - y.jd);
  // everything of note between two days
  const upcoming = (a, b) => sortE(['solar', 'lunar', 'oppose', 'elong', 'transit', 'pairs', 'seasons', 'meteors', 'comets', 'rings', 'apophis', 'craft'].flatMap(k => FIND[k](a, b)));

  // the next few events that matter for one body
  function nextFor(id, jd, n = 4) {
    const grow = (f, ...spans) => { for (const s of spans) { const r = sortE(f(jd, jd + s * 365.25)); if (r.length) return r; } return []; }; let o = [];
    if (id === 'mercury') o = [...FIND.elong(jd, jd + 260, ['mercury']).slice(0, 3), ...grow((a, b) => FIND.transit(a, b, ['mercury']), 15, 40).slice(0, 1)];
    else if (id === 'venus') o = [...FIND.elong(jd, jd + 900, ['venus']).slice(0, 2), ...FIND.pairs(jd, jd + 700, 1, 'venus').slice(0, 2), ...grow((a, b) => FIND.transit(a, b, ['venus']), 120, 260).slice(0, 1)];
    else if (id === 'earth') o = [...FIND.seasons(jd, jd + 200).slice(0, 2), ...FIND.solar(jd, jd + 1100).slice(0, 3)];
    else if (id === 'moon') o = [...FIND.phases(jd, jd + 34).slice(0, 2), ...grow(FIND.lunar, 3, 6).slice(0, 2), ...FIND.solar(jd, jd + 1100).filter(e => e.type !== 'partial').slice(0, 1)];
    else if (id === 'sun') o = FIND.solar(jd, jd + 1800).filter(e => e.type !== 'partial').slice(0, 5);
    else if (['mars', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(id)) {
      o = FIND.oppose(jd, jd + (id === 'mars' ? 2400 : 1200), [id]).slice(0, 3);
      if (id === 'saturn') o.push(...grow(FIND.rings, 16).slice(0, 1)); if (id === 'mars' || id === 'jupiter' || id === 'saturn') o.push(...FIND.craft(jd, jd + 2600).filter(e => e.go === id), ...FIND.pairs(jd, jd + 900, 1, id).slice(0, 2));
    }
    if (id === 'apophis') o = FIND.apophis(jd, jd + 1e5);
    const b = BODY[id];
    if (b && b.craft) o = [...FIND.craft(jd, jd + 5000).filter(e => e.flyby === id), ...(b.path && !b.stay ? FIND.far(jd, jd + 150000, id) : [])];
    else if (b && b.comet) o = grow((a, z) => FIND.comets(a, z, [id]), 10, 150, 5000).slice(0, 2);
    else if (b && b.orb0 && id !== 'apophis' || id === 'pluto') {
      const f = x => V.len(where(id, x)), P = id === 'pluto' ? 90560 : b.orb0.P, lo = dips(f, jd, jd + P * 1.02, P / 60)[0], hi = dips(x => -f(x), jd, jd + P * 1.02, P / 60)[0];
      if (lo) o.push(ev(lo[0], 'Closest to the Sun', kmA(lo[1]), id, 'planet', { rate: 2629746 })); if (hi) o.push(ev(hi[0], 'Farthest from the Sun', kmA(-hi[1]), id, 'planet', { rate: 2629746 }));
    }
    return sortE(o).slice(0, n + 1);
  }
  const kmA = au => `${au.toFixed(au < 10 ? 2 : 1)} times as far as Earth is`;

  return { geo, sunGeo, moonLag, look, ringTilt, seasonAngle, SEASON, upcoming, nextFor, FIND, solar, lunar, ang, lonOf, wrap, phaseTime, newMoon, zeros, dips, placeName };
})();
