// Where everything is at a given moment.
// Maths is done in J2000 ecliptic coordinates (x toward the March equinox, z north),
// then turned into scene axes (y up) by toScene().

const DEG = Math.PI / 180, AU_KM = 149597870.7, GM_SUN = 1.32712440018e11, OBLIQ = 23.43928 * DEG;

const jdOf = ms => ms / 864e5 + 2440587.5;
const msOf = jd => (jd - 2440587.5) * 864e5;

const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

const toScene = v => [v[0], v[2], -v[1]];

// Direction in the sky (right ascension and declination, degrees) in ecliptic coordinates
function skyDir(ra, dec) {
  const a = ra * DEG, d = dec * DEG, x = Math.cos(d) * Math.cos(a), y = Math.cos(d) * Math.sin(a), z = Math.sin(d);
  const c = Math.cos(OBLIQ), s = Math.sin(OBLIQ);
  return [x, c * y + s * z, -s * y + c * z];
}

function solveKepler(M, e) {
  M = ((M + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  let E = e < .8 ? M + e * Math.sin(M) : M + .85 * e * Math.sign(M || 1);
  for (let i = 0; i < 30; i++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return E;
}

// Orbit ellipse as two axis vectors: position = P (cos E − e) + Q sin E
function ellipse(a, e, i, node, peri) {
  const cw = Math.cos(peri), sw = Math.sin(peri), cn = Math.cos(node), sn = Math.sin(node), ci = Math.cos(i), si = Math.sin(i);
  const b = a * Math.sqrt(1 - e * e);
  return {
    a, e,
    P: V.mul([cw * cn - sw * sn * ci, cw * sn + sw * cn * ci, sw * si], a),
    Q: V.mul([-sw * cn - cw * sn * ci, -sw * sn + cw * cn * ci, cw * si], b),
  };
}

// The outer planets' slow tugs on one another, read from NASA positions (see ephemeris.js) and faded in at the ends of the table
function nudge(id, jd) {
  const n = NUDGE[id]; if (!n) return null;
  const [j0, dj, s] = n, x = (jd - j0) / dj, N = s.length / 6 - 1; if (x <= 1 || x >= N - 2) return null;
  const c = k => { const v = s.charCodeAt(k); return v > 96 ? v - 61 : v === 95 ? 63 : v > 64 ? v - 55 : v > 47 ? v - 48 : 62; };
  const at = (i, j) => c(i * 6 + j * 2) * 64 + c(i * 6 + j * 2 + 1) - 2048;
  const i = Math.floor(x), f = x - i, w = [-f * (f - 1) * (f - 2) / 6, (f + 1) * (f - 1) * (f - 2) / 2, -(f + 1) * f * (f - 2) / 2, (f + 1) * f * (f - 1) / 6];
  const edge = Math.min(1, (x - 1) * dj / 7300, (N - 2 - x) * dj / 7300);
  return [0, 1, 2].map(j => edge * (w[0] * at(i - 1, j) + w[1] * at(i, j) + w[2] * at(i + 1, j) + w[3] * at(i + 2, j)));
}

// Osculating orbit of a comet, asteroid or dwarf planet. `sets` holds orbits known at several dates; tps lists every known perihelion.
function smallOrbit(body, jd) {
  const c = body.orb0; let v = c.sets ? null : c, M;
  if (c.sets) {
    const s = c.sets; let k = 0; while (k < s.length - 2 && jd > s[k + 1].at) k++;
    const f = c.snap ? +(jd > s[1].at) : Math.min(1, Math.max(0, (jd - s[k].at) / (s[k + 1].at - s[k].at))); v = {};
    for (const q of ['a', 'e', 'i', 'node', 'w', 'tp', 'P']) v[q] = s[k][q] + (s[k + 1][q] - s[k][q]) * f;
  }
  const o = c.sets ? ellipse(v.a, v.e, v.i * DEG, v.node * DEG, v.w * DEG) : body._o || (body._o = ellipse(v.a, v.e, v.i * DEG, v.node * DEG, v.w * DEG));
  if (c.tps) {
    const t = c.tps, n = t.length; let k = 0; while (k < n - 1 && jd > t[k + 1]) k++;
    const t0 = t[k], P = k < n - 1 ? t[k + 1] - t0 : c.P; M = (jd - t0) / P;
  } else M = (jd - v.tp) / v.P;
  return [o, 2 * Math.PI * M];
}

function helio(body, jd) {
  let o, M;
  if (body.orb0) { [o, M] = smallOrbit(body, jd); }
  else {
    const T = (jd - 2451545) / 36525, [k, r, x] = body.el, v = k.map((q, i) => q + r[i] * T);
    o = ellipse(v[0], v[1], v[2] * DEG, v[5] * DEG, (v[4] - v[5]) * DEG);
    M = (v[3] - v[4] + (x ? x[0] * T * T + x[1] * Math.cos(x[3] * T * DEG) + x[2] * Math.sin(x[3] * T * DEG) : 0)) * DEG;
  }
  const E = solveKepler(M, o.e), x = Math.cos(E) - o.e, y = Math.sin(E);
  o.E = E;
  o.raw = o.pos = [o.P[0] * x + o.Q[0] * y, o.P[1] * x + o.Q[1] * y, o.P[2] * x + o.Q[2] * y];
  const n = nudge(body.id, jd);
  if (n) {
    const [X, Y, Z] = o.raw, k = 1 + n[2] * 2e-6, a = n[0] * DEG / 3600, c = Math.cos(a), s = Math.sin(a), h = Math.hypot(X, Y), b = n[1] * DEG / 3600, q = (1 - b * Z / h) * k;
    o.pos = [(X * c - Y * s) * q, (X * s + Y * c) * q, (Z + b * h) * k];
  }
  return o;
}

// Where a planet is, from the Sun, in AU (Earth itself, not the Earth–Moon balance point)
function where(id, jd) {
  const p = helio(BODY[id], jd).pos;
  return id === 'earth' ? V.sub(p, V.mul(moonGeo(jd), 1 / 82.3)) : p;
}

// The Moon from Earth's centre, in AU (largest terms of Meeus, Astronomical Algorithms, ch. 47)
function moonGeo(jd) {
  const T = (jd - 2451545) / 36525, T2 = T * T, T3 = T2 * T, T4 = T3 * T, r = x => (x % 360) * DEG, s = Math.sin, c = Math.cos;
  const L = 218.3164477 + 481267.88123421 * T - .0015786 * T2 + T3 / 538841 - T4 / 65194000, D = r(297.8501921 + 445267.1114034 * T - .0018819 * T2 + T3 / 545868 - T4 / 113065000), M = r(357.5291092 + 35999.0502909 * T - .0001536 * T2),
    N = r(134.9633964 + 477198.8675055 * T + .0087414 * T2 + T3 / 69699 - T4 / 14712000), F = r(93.272095 + 483202.0175233 * T - .0036539 * T2 - T3 / 3526000);
  const lon = L + 6.288774 * s(N) + 1.274027 * s(2 * D - N) + .658314 * s(2 * D) + .213618 * s(2 * N) - .185116 * s(M) - .114332 * s(2 * F)
    + .058793 * s(2 * D - 2 * N) + .057066 * s(2 * D - M - N) + .053322 * s(2 * D + N) + .045758 * s(2 * D - M) - .040923 * s(M - N)
    - .03472 * s(D) - .030383 * s(M + N) + .015327 * s(2 * D - 2 * F) - .012528 * s(N + 2 * F) + .01098 * s(N - 2 * F)
    + .010675 * s(4 * D - N) + .010034 * s(3 * N) + .008548 * s(4 * D - 2 * N) - .007888 * s(2 * D + M - N) - .006766 * s(2 * D + M) - .005163 * s(D - N)
    + .004987 * s(D + M) + .004036 * s(2 * D - M + N) + .003994 * s(2 * D + 2 * N) + .003861 * s(4 * D) + .003665 * s(2 * D - 3 * N) - .002689 * s(M - 2 * N)
    - .002602 * s(2 * D - N + 2 * F) + .00239 * s(2 * D - M - 2 * N) - .002348 * s(D + N) + .002236 * s(2 * D - 2 * M) - .00212 * s(M + 2 * N) - .002069 * s(2 * M)
    + .002048 * s(2 * D - 2 * M - N) - .001773 * s(2 * D + N - 2 * F) - .001595 * s(2 * D + 2 * F) + .001215 * s(4 * D - M - N) - .00111 * s(2 * N + 2 * F)
    + .003958 * s(r(119.75 + 131.849 * T)) + .001962 * s(r(L) - F) - 1.396971 * T - .0003086 * T2;
  const lat0 = 5.128122 * s(F) + .280602 * s(N + F) + .277693 * s(N - F) + .173237 * s(2 * D - F) + .055413 * s(2 * D - N + F)
    + .046271 * s(2 * D - N - F) + .032573 * s(2 * D + F) + .017198 * s(2 * N + F) + .009266 * s(2 * D + N - F) + .008822 * s(2 * N - F) + .008216 * s(2 * D - M - F) + .004324 * s(2 * D - 2 * N - F) + .0042 * s(2 * D + N + F)
    - .003359 * s(2 * D + M - F) + .002463 * s(2 * D - M - N + F) + .002211 * s(2 * D - M + F) + .002065 * s(2 * D - M - N - F) - .00187 * s(M - N - F) + .001828 * s(4 * D - N - F) - .001794 * s(M + F) - .001749 * s(3 * F)
    - .001565 * s(M - N + F) - .001491 * s(D + F) - .001475 * s(M + N + F) - .00141 * s(M + N - F) - .001344 * s(M - F) - .001335 * s(D - F) + .001107 * s(3 * N + F) + .001021 * s(4 * D - F) - .002235 * s(r(L));
  // the plane of Earth's orbit has drifted since 2000; measure from where it was then
  const lat = lat0 + .013056 * T * s(r(lon - 174.873 + .242 * T));
  const km = 385000.56 - 20905.355 * c(N) - 3699.111 * c(2 * D - N) - 2955.968 * c(2 * D) - 569.925 * c(2 * N) + 48.888 * c(M) + 246.158 * c(2 * D - 2 * N)
    - 152.138 * c(2 * D - M - N) - 170.733 * c(2 * D + N) - 204.586 * c(2 * D - M) - 129.62 * c(M - N) + 108.743 * c(D) + 104.755 * c(M + N) + 79.661 * c(N - 2 * F);
  const l = r(lon), b = lat * DEG, d = km / AU_KM;
  return [d * Math.cos(b) * Math.cos(l), d * Math.cos(b) * Math.sin(l), d * Math.sin(b)];
}

// Free fall around one mass from a known position and speed (universal variables, works for open and closed paths)
function coast(r0, v0, mu, dt) {
  if (!dt) return r0; const R = V.len(r0), al = 2 / R - V.dot(v0, v0) / mu, q = Math.sqrt(mu), rv = V.dot(r0, v0) / q, sg = Math.sign(dt);
  let x = al > 0 ? q * dt * al : sg * Math.sqrt(-1 / al) * Math.log(Math.max(1.0001, -2 * mu * al * dt / (rv * q + sg * Math.sqrt(-mu / al) * (1 - R * al)))), C, S, z;
  for (let i = 0; i < 60; i++) {
    z = al * x * x;
    if (z > 1e-6) { const s = Math.sqrt(z); C = (1 - Math.cos(s)) / z; S = (s - Math.sin(s)) / (s * z); } else if (z < -1e-6) { const s = Math.sqrt(-z); C = (Math.cosh(s) - 1) / -z; S = (Math.sinh(s) - s) / (s * -z); } else { C = .5; S = 1 / 6; }
    const r = x * x * C + rv * x * (1 - z * S) + R * (1 - z * C), d = (q * dt - x * x * x * S - rv * x * x * C - R * x * (1 - z * S)) / r;
    x += d; if (Math.abs(d) < 1e-9 * Math.abs(x) + 1e-12) break;
  }
  return V.add(V.mul(r0, 1 - x * x / R * C), V.mul(v0, dt - x * x * x / q * S));
}
const GM = { mercury: 22032, venus: 324859, earth: 398600, mars: 42828, jupiter: 126686534, saturn: 37931187, uranus: 5793939, neptune: 6836529, pluto: 870 };
// how many days either side of a flyby the planet is in charge
const SWAY = { venus: 3, earth: 6, mars: 3, jupiter: 30, saturn: 26, uranus: 16, neptune: 6, pluto: 16 };

// Flybys of a spacecraft or asteroid, unpacked once
function hitsOf(b) {
  return b._hits || (b._hits = ((b.path ? PATHS[b.path].hits : b.hits) || []).map(h => ({ id: h[0], jd: h[1] + 2440000, r: h.slice(2, 5), v: h.slice(5, 8), days: b.stay && h[0] === b.stay[0] ? 3 : SWAY[h[0]] })));
}
const relAt = (h, jd) => V.mul(coast(h.r, h.v, GM[h.id], (jd - h.jd) * 86400), 1 / AU_KM);

function pathOf(b) {
  if (b._path) return b._path; const a = PATHS[b.path].path.split(' ').map(r => r.split(',').map(Number)); a.forEach(r => { r[0] += 2440000; for (let i = 4; i < 7; i++) r[i] /= 100; }); return b._path = a;
}
function pathAt(b, jd) {
  const a = pathOf(b), n = a.length; if (jd <= a[0][0]) return a[0].slice(1, 4);
  if (jd >= a[n - 1][0]) { const l = a[n - 1]; return coast(l.slice(1, 4), l.slice(4, 7), 2.9591220828e-4, jd - l[0]); }   // coasting away from the Sun
  let i = 0, k = n - 1; while (k - i > 1) { const m = (i + k) >> 1; a[m][0] <= jd ? i = m : k = m; }
  const p = a[i], q = a[i + 1], h = q[0] - p[0], t = (jd - p[0]) / h, t2 = t * t, t3 = t2 * t, A = 2 * t3 - 3 * t2 + 1, B = (t3 - 2 * t2 + t) * h, C = 3 * t2 - 2 * t3, D = (t3 - t2) * h;
  return [1, 2, 3].map(j => A * p[j] + B * p[j + 3] + C * q[j] + D * q[j + 3]);
}

// Position from the Sun of anything that is not a planet or a moon, plus the flyby it is in (if any)
function roam(b, jd) {
  let p, hit = null;
  if (b.l2) { const e = where('earth', jd), a = jd / 178 * 2 * Math.PI; return { p: V.add(V.mul(e, 1 + .01003 / V.len(e)), [0, 0, .0022 * Math.sin(a)]), hit }; }
  if (b.stay) {   // arrived: circling its planet from where it came in
    const h = hitsOf(b).find(h => h.id === b.stay[0]);
    if (jd > h.jd) { const a = (jd - h.jd) / b.stay[1] * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), y = V.mul(V.cross(V.norm(V.cross(h.r, h.v)), h.r), 1); return { p: V.add(where(h.id, jd), V.mul(V.add(V.mul(h.r, c), V.mul(y, s)), 1 / AU_KM)), hit, home: h.id }; }
  }
  const o = b.orb0 ? helio(b, jd) : null; p = o ? o.pos : pathAt(b, jd);
  for (const h of hitsOf(b)) {
    const d = Math.abs(jd - h.jd) / h.days; if (d >= 1) continue;
    const w = 1 - Math.pow(Math.max(0, (d - .5) * 2), 2) * (3 - 2 * Math.max(0, (d - .5) * 2)); p = V.mix(p, V.add(where(h.id, jd), relAt(h, jd)), w); hit = h;
  }
  return { p, hit, o };
}

// Spin axis and prime meridian at a given day, as ecliptic vectors
function spinFrame(rot) {
  const pole = skyDir(rot[0], rot[1]);
  const node = skyDir(rot[0] + 90, 0);
  return { pole, node, side: V.cross(pole, node) };
}
const spinAngle = (rot, jd) => ((rot[2] + rot[3] * (jd - 2451545)) % 360) * DEG;

// Flat reference frame around a planet's equator, for its moons
function equatorFrame(rot, inc) {
  let n = skyDir(rot[0], rot[1]);
  let x = V.norm(V.sub([1, 0, 0], V.mul(n, n[0]))), y = V.cross(n, x);
  if (inc) {
    const c = Math.cos(inc * DEG), s = Math.sin(inc * DEG), y2 = V.add(V.mul(y, c), V.mul(n, s));
    n = V.add(V.mul(n, c), V.mul(y, -s)); y = y2;
  }
  return { n, x, y };
}
function moonPhase(m, jd) {
  if (m.L !== undefined) return ((m.L + 360 / m.P * (jd - 2443000.5)) % 360) * DEG;
  let h = 0; for (const ch of m.id) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return ((h + 360 / m.P * (jd - 2451545)) % 360) * DEG;
}
