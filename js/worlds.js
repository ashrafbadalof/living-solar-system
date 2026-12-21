// Smaller worlds, comets and spacecraft, plus constellations and the Sun's life story.
// orb0: orbit from JPL Horizons, 9 June 2026 [a in AU, angles in degrees, tp = day of perihelion, P in days]
// group: which list it belongs to in the side menu

const minor = (R, x) => Object.assign({ R, bump: .05, rock: 1 }, x);
const MINORS = [
  minor(469.7, {
    id: 'ceres', name: 'Ceres', kind: 'Dwarf planet', group: 'dwarf', c: '#b9b4ab', rot: [291.418, 66.764, 170.65, 952.1532], orb0: { a: 2.7655526, e: .0796923, i: 10.588028, node: 80.248627, w: 73.294215, tp: 2461599.8415, P: 1679.8531 },
    tex: { type: 'ROCK', c: ['#4b4845', '#6a6762', '#86827b', '#f5f5f0'], p: [2.2, .85, .9, 1], rays: [[19.9, -120.7, .13], [-22, 60, .16], [33, 160, .12]] },
    blurb: 'The largest thing in the asteroid belt and the only dwarf planet inside Neptune’s orbit. Bright salt spots shine from the floor of one of its craters.',
    facts: [['Diameter', '939 km'], ['Year', '4.6 Earth years'], ['Day', '9 h 4 min'], ['Temperature', '−105 °C on average'], ['Closest to the Sun', '2.55 AU'], ['Farthest from the Sun', '2.99 AU'], ['Moons', 'None']], g: .28, made: 'Rock mixed with about a quarter water ice',
  }),
  minor(1161, {
    id: 'haumea', name: 'Haumea', kind: 'Dwarf planet', group: 'dwarf', c: '#dfe5ee', rot: [282.6, -13, 0, 2206.6], f: .558, depth: .734, ring: 'haumea', bump: .02, orb0: { a: 43.102396, e: .195026, i: 28.204825, node: 121.946426, w: 239.947359, tp: 2500198.451, P: 103290.26 },
    tex: { type: 'ROCK', c: ['#8d5a48', '#c6cbd2', '#e2e6ec', '#f8fafc'], p: [1.6, .3, 0, 1], blobs: [[10, 40, .5, .9]] },
    blurb: 'An icy egg that turns end over end every four hours. It carries a thin ring and two small moons, probably left over from an ancient crash.',
    facts: [['Size', 'about 2,300 × 1,700 × 1,000 km'], ['Year', '283 Earth years'], ['Day', '3 h 55 min'], ['Closest to the Sun', '34.7 AU'], ['Farthest from the Sun', '51.5 AU'], ['Moons', '2']], g: .42, made: 'Rock with a bright skin of crystalline water ice',
  }),
  minor(715, {
    id: 'makemake', name: 'Makemake', kind: 'Dwarf planet', group: 'dwarf', c: '#e2a77f', rot: [240, 60, 0, 378.45], bump: .02, orb0: { a: 45.498633, e: .160388, i: 29.002083, node: 79.44145, w: 296.065342, tp: 2407946.44, P: 112022.37 },
    tex: { type: 'ROCK', c: ['#6e3a26', '#b87b59', '#dba888', '#f3dcc8'], p: [1.8, .3, 0, 1], blobs: [[-20, 30, .4, .7], [40, -90, .35, -.8]] },
    blurb: 'A reddish world of frozen methane out beyond Neptune, bright enough that it helped convince astronomers Pluto was not alone.',
    facts: [['Diameter', '1,430 km'], ['Year', '307 Earth years'], ['Day', '22 h 50 min'], ['Temperature', '−239 °C'], ['Closest to the Sun', '38.2 AU'], ['Farthest from the Sun', '52.8 AU'], ['Moons', '1']], g: .4, made: 'Rock and ice under frozen methane and ethane',
  }),
  minor(1163, {
    id: 'eris', name: 'Eris', kind: 'Dwarf planet', group: 'dwarf', c: '#e9ecf2', rot: [140, 28, 0, 22.8], bump: .02, orb0: { a: 67.83511, e: .438431, i: 43.992968, node: 35.976475, w: 151.221143, tp: 2545669.904, P: 203933.72 },
    tex: { type: 'ROCK', c: ['#9a968f', '#d0d0d0', '#e8e8ea', '#fbfbfc'], p: [2, .35, 0, 1] },
    blurb: 'The heaviest dwarf planet. Finding it in 2005 forced astronomers to decide what a planet is, and Pluto lost its place.',
    facts: [['Diameter', '2,326 km'], ['Year', '558 Earth years'], ['Day', '15.8 Earth days'], ['Temperature', 'about −240 °C'], ['Closest to the Sun', '38.1 AU'], ['Farthest from the Sun', '97.6 AU'], ['Moons', '1']], g: .82, made: 'Mostly rock beneath a frost of nitrogen and methane',
  }),
  minor(500, {
    id: 'sedna', name: 'Sedna', kind: 'Distant world', group: 'dwarf', c: '#e07a55', rot: [100, 50, 0, 841], bump: .03, orb0: { a: 506.44339, e: .8495557, i: 11.928524, node: 144.401582, w: 311.284764, tp: 2479347.79, P: 4160098.5 },
    tex: { type: 'ROCK', c: ['#4e1d12', '#93432b', '#b8603f', '#d99474'], p: [2, .5, 0, 1] },
    blurb: 'A deep red loner on one of the longest known orbits. It is nearing the Sun now, but its closest approach is still far beyond Pluto.',
    facts: [['Diameter', 'about 1,000 km'], ['Year', 'about 11,400 Earth years'], ['Day', 'about 10 h'], ['Closest to the Sun', '76 AU'], ['Farthest from the Sun', '937 AU']], g: null, made: 'Unknown. Probably ices darkened by radiation',
  }),
  minor(261.4, {
    id: 'vesta', name: 'Vesta', kind: 'Asteroid', group: 'rock', c: '#d6cab6', rot: [309.031, 42.235, 285.39, 1617.3329], lump: .1, bump: .07, orb0: { a: 2.361366, e: .0902037, i: 7.143926, node: 103.701293, w: 151.468648, tp: 2460901.5874, P: 1325.389 },
    tex: { type: 'ROCK', c: ['#57504a', '#8f877c', '#b5ab9c', '#e0d8ca'], p: [2.4, .95, .5, 1], blobs: [[15, 120, .4, .7]], rays: [[-12, 20, .25]] },
    blurb: 'The brightest asteroid, a small planet that never finished growing. It melted early on and separated into a core, mantle and crust like Earth.',
    facts: [['Diameter', '523 km'], ['Year', '3.6 Earth years'], ['Day', '5 h 21 min'], ['Closest to the Sun', '2.15 AU'], ['Farthest from the Sun', '2.57 AU']], g: .25, made: 'Basalt over rock and an iron core',
  }),
  minor(.245, {
    id: 'bennu', name: 'Bennu', kind: 'Near-Earth asteroid', group: 'rock', c: '#a4adbb', rot: [85.65, -60.17, 140.69, 2011.15], lump: .1, bump: .12, orb0: { a: 1.1259507, e: .2036821, i: 6.032966, node: 1.966574, w: 66.410555, tp: 2461112.6738, P: 436.3927 },
    tex: { type: 'ROCK', c: ['#2d2f33', '#474a50', '#5d6168', '#83888f'], p: [3.2, .9, 0, 1] },
    blurb: 'A spinning-top-shaped pile of rubble taller than the Empire State Building. A NASA spacecraft scooped up a piece and brought it home.',
    facts: [['Width', 'about 490 m'], ['Year', '1.2 Earth years'], ['Day', '4 h 18 min'], ['Closest to the Sun', '0.90 AU'], ['Farthest from the Sun', '1.36 AU'], ['Chance of hitting Earth', '1 in 2,700 on 24 Sept 2182']], g: .00006, made: 'Dark, carbon-rich clay and rock older than Earth',
  }),
  minor(.17, {
    id: 'apophis', name: 'Apophis', kind: 'Near-Earth asteroid', group: 'rock', c: '#e6c48f', rot: [200, -60, 0, 282.7], lump: .34, bump: .1, fly: 1,
    orb0: { snap: 1, P: 324, sets: [{ at: 2462200.5, a: .92233149, e: .1912153, i: 3.3420366, node: 203.8630735, w: 126.6982524, tp: 2462337.129726, P: 323.5407447 }, { at: 2462240.40694, a: 1.10314592, e: .18909324, i: 2.2211715, node: 203.5652659, w: 71.4304185, tp: 2462301.148399, P: 423.202156 }] },
    hits: [['earth', 22240.406944, -19187.22, 32258.71, 6007.96, 6.332193, 3.405197, 1.844468]],
    tex: { type: 'ROCK', c: ['#5e4a38', '#8d745a', '#ab9074', '#cdb698'], p: [2.2, .6, 0, 1] },
    blurb: 'A stony asteroid that will skim past Earth on Friday 13 April 2029, closer than many satellites. It cannot hit us for at least a century.',
    facts: [['Width', 'about 340 m'], ['Year', '324 days (423 after 2029)'], ['Day', 'about 30 h, tumbling'], ['Closest pass', '31,600 km above the ground'], ['Speed past Earth', '7.4 km/s']], g: null, made: 'Stone and nickel-iron',
  }),
  minor(30, {
    id: 'halebopp', name: 'Hale–Bopp', kind: 'Comet', group: 'comet', c: '#cfe2ff', comet: 1, orb0: { a: 178.69, e: .994858, i: 89.36413, node: 282.54882, w: 130.6613, tp: 2450539.68, P: 872217 }, tex: { same: 'halley' }, bump: .12,
    blurb: 'The Great Comet of 1997, seen by more people than any comet before it. It has two bright tails, one white and one blue.',
    facts: [['Nucleus', 'about 60 km wide'], ['Last visit', 'April 1997'], ['Next visit', 'around the year 4385'], ['Closest to the Sun', '0.92 AU'], ['Farthest from the Sun', 'about 356 AU']], g: null, made: 'Ice and dust',
  }),
  minor(1.7, {
    id: 'comet67p', name: 'Churyumov–Gerasimenko', short: '67P', kind: 'Comet', group: 'comet', c: '#b9d4e0', comet: 1, lump: .42, bump: .14, orb0: { a: 3.4588859, e: .6495619, i: 3.866423, node: 36.293625, w: 22.235426, P: 2349.65, tps: [2450100.7, 2452505.3, 2454891.4, 2457247.59, 2459520.5626, 2461870.9965] }, tex: { same: 'halley' },
    blurb: 'The first comet ever orbited and landed on. Europe’s Rosetta flew beside it for two years and watched it wake up as it neared the Sun.',
    facts: [['Size', 'two lobes, about 4 km long'], ['Year', '6.4 Earth years'], ['Last visit', 'November 2021'], ['Next visit', 'April 2028'], ['Closest to the Sun', '1.21 AU'], ['Farthest from the Sun', '5.70 AU']], g: null, made: 'Dust and ice, so fluffy that it would float',
  }),
  minor(13, {
    id: 'swifttuttle', name: 'Swift–Tuttle', kind: 'Comet', group: 'comet', c: '#a6e6d6', comet: 1, tex: { same: 'halley' }, bump: .12,
    orb0: { P: 49745, sets: [{ at: 2448968.5, a: 26.317616, e: .963591, i: 113.42663, node: 139.44434, w: 153.00147, tp: 0, P: 0 }, { at: 2497700.5, a: 26.470834, e: .963874, i: 113.40879, node: 139.60885, w: 153.11747, tp: 0, P: 0 }], tps: [2355650.5, 2401375.9, 2448968.824, 2497757.905] },
    blurb: 'The comet behind the Perseids, the meteor shower that lights up every August. It is larger than the object that ended the dinosaurs.',
    facts: [['Nucleus', '26 km wide'], ['Year', '133 Earth years'], ['Last visit', 'December 1992'], ['Next visit', 'July 2126'], ['Closest to the Sun', '0.96 AU'], ['Farthest from the Sun', '51.7 AU']], g: null, made: 'Ice and dust',
  }),
];

// path: real flight path (ephemeris.js). t0: first day it is drawn. stay: [planet where it stays, days per lap]
const day = s => Date.parse(s) / 864e5 + 2440587.5;
const CRAFT = [
  { id: 'voyager1', name: 'Voyager 1', model: 'voyager', path: 'voyager1', c: '#ffd48a', t0: day('1977-09-08'),
    blurb: 'The most distant thing humans have ever made. It left the Sun’s bubble in 2012 and passed one light-day from Earth in November 2026.',
    facts: [['Launched', '5 September 1977'], ['Weight', '722 kg at launch'], ['Radio power', '23 watts, like a fridge bulb'], ['Memory', 'about 68 kilobytes'], ['Heading for', 'Ophiuchus'], ['Carries', 'A golden record of Earth’s sounds']],
    wow: ['A command sent today arrives tomorrow. The answer comes back the day after.', 'In about 40,000 years it will drift within 1.6 light-years of the star Gliese 445.'],
    log: [['1977-09-05', 'Launches 16 days after Voyager 2 and soon overtakes it'], ['1979-03-05', 'Flies past Jupiter', 'jupiter'], ['1980-11-12', 'Flies past Saturn and is flung up out of the planets’ plane', 'saturn'], ['1990-02-14', 'Takes its last pictures: a family portrait with Earth as a pale blue dot'], ['2012-08-25', 'Becomes the first spacecraft in interstellar space'], ['2026-11-18', 'Reaches one light-day from Earth']] },
  { id: 'voyager2', name: 'Voyager 2', model: 'voyager', path: 'voyager2', c: '#ffe6b8', t0: day('1977-08-23'),
    blurb: 'The only spacecraft to visit all four giant planets. A line-up that happens once every 176 years let each one throw it on to the next.',
    facts: [['Launched', '20 August 1977'], ['Weight', '722 kg at launch'], ['Planets visited', '4'], ['Moons discovered', '16 or more'], ['Heading for', 'Pavo and Telescopium']],
    wow: ['Everything we know about Uranus and Neptune up close comes from two short visits by this one probe.', 'It will pass 1.7 light-years from the star Ross 248 in about 40,000 years.'],
    log: [['1977-08-20', 'Launches from Florida'], ['1979-07-09', 'Flies past Jupiter', 'jupiter'], ['1981-08-26', 'Flies past Saturn', 'saturn'], ['1986-01-24', 'Makes the first visit to Uranus', 'uranus'], ['1989-08-25', 'Skims 4,900 km above Neptune’s clouds', 'neptune'], ['2018-11-05', 'Follows Voyager 1 into interstellar space']] },
  { id: 'pioneer10', name: 'Pioneer 10', model: 'voyager', path: 'pioneer10', c: '#d8c8ff', t0: day('1972-03-06'),
    blurb: 'The first spacecraft to cross the asteroid belt and to see Jupiter up close. It is silent now, still coasting outward.',
    facts: [['Launched', '3 March 1972'], ['Weight', '258 kg'], ['Last signal', '23 January 2003'], ['Heading for', 'Aldebaran, in about 2 million years'], ['Carries', 'A plaque showing two people and where Earth is']],
    wow: ['Nobody knew whether it could survive the asteroid belt. It turned out to be almost empty.'],
    log: [['1972-03-03', 'Launches from Florida'], ['1973-12-04', 'Flies past Jupiter, the first visit ever', 'jupiter'], ['1983-06-13', 'Crosses the orbit of Neptune, then the outermost planet'], ['2003-01-23', 'Its last faint signal is heard']] },
  { id: 'horizons', name: 'New Horizons', model: 'horizons', path: 'horizons', c: '#ffcb5c', t0: day('2006-01-22'),
    blurb: 'A piano-sized probe that flew for nine years to give Pluto its first close-up, then kept going into the Kuiper belt.',
    facts: [['Launched', '19 January 2006'], ['Weight', '478 kg'], ['Speed leaving Earth', '16.3 km/s, the fastest launch ever'], ['Carries', 'Some of the ashes of Clyde Tombaugh, who found Pluto']],
    wow: ['It passed the Moon only nine hours after launch. Apollo took three days.', 'It was so fast that it had no way to stop at Pluto. The whole close visit lasted a few hours.'],
    log: [['2006-01-19', 'Launches from Florida'], ['2007-02-28', 'Swings past Jupiter to gain speed', 'jupiter'], ['2015-07-14', 'Flies past Pluto and Charon', 'pluto'], ['2019-01-01', 'Flies past Arrokoth, the most distant object ever visited']] },
  { id: 'parker', name: 'Parker Solar Probe', short: 'Parker', model: 'parker', c: '#ff9f6e', t0: day('2024-12-24'), fly: 0, orb0: { a: .3884311, e: .8820264, i: 3.391127, node: 76.482402, w: 68.639687, tp: 2461288.10608, P: 88.42386 },
    blurb: 'The fastest object ever built. Every 88 days it dives through the Sun’s outer air behind a shield of carbon foam.',
    facts: [['Launched', '12 August 2018'], ['Top speed', '692,000 km/h'], ['Closest to the Sun', '6.1 million km'], ['Shield', '11.4 cm thick, faces about 1,000 °C'], ['Behind the shield', 'about room temperature']],
    wow: ['At top speed it would cross the United States in about 25 seconds.', 'It is drawn here on its final orbit, which it reached in December 2024.'],
    log: [['2018-08-12', 'Launches from Florida'], ['2021-04-28', 'Enters the Sun’s outer air for the first time'], ['2024-12-24', 'Makes its closest pass, the first of many at this distance']] },
  { id: 'webb', name: 'James Webb telescope', short: 'Webb', model: 'webb', l2: 1, c: '#ffd64a', t0: day('2022-01-24'),
    blurb: 'The largest telescope in space. It hides behind a five-layer sunshield 1.5 million km from Earth and looks back to the first galaxies.',
    facts: [['Launched', '25 December 2021'], ['Mirror', '6.5 m wide, 18 gold-coated hexagons'], ['Sunshield', 'as big as a tennis court'], ['Working temperature', 'below −223 °C'], ['Fuel', 'enough for 20 years or more']],
    wow: ['It could spot the heat of a bumblebee at the distance of the Moon.', 'It circles a point where the pull of the Sun and Earth keep it in step with us all year.'],
    log: [['2021-12-25', 'Launches from French Guiana'], ['2022-01-24', 'Reaches its station'], ['2022-07-12', 'Releases its first full-colour pictures']] },
  { id: 'clipper', name: 'Europa Clipper', model: 'clipper', path: 'clipper', c: '#9fd2ff', t0: day('2024-10-17'), stay: ['jupiter', 21],
    blurb: 'On its way to find out whether Jupiter’s moon Europa could support life. It is due at Jupiter in April 2030.',
    facts: [['Launched', '14 October 2024'], ['Weight', '6,065 kg with fuel'], ['Solar panels', '30.5 m from tip to tip'], ['Due at Jupiter', '11 April 2030'], ['Planned Europa flybys', '49']],
    wow: ['It is the largest spacecraft NASA has built for another planet.', 'Its electronics sit in a vault of thick metal to survive Jupiter’s radiation.'],
    log: [['2024-10-14', 'Launches from Florida'], ['2025-03-01', 'Swings past Mars', 'mars'], ['2026-12-03', 'Swings past Earth', 'earth'], ['2030-04-11', 'Is due to arrive at Jupiter', 'jupiter']] },
  { id: 'juice', name: 'Juice', model: 'clipper', path: 'juice', c: '#9deac6', t0: day('2023-04-17'), stay: ['jupiter', 33],
    blurb: 'Europe’s Jupiter Icy Moons Explorer. It takes the long way round, borrowing speed from Earth and Venus, to study Ganymede, Callisto and Europa.',
    facts: [['Launched', '14 April 2023'], ['Weight', '6,070 kg with fuel'], ['Solar panels', '85 square metres'], ['Due at Jupiter', 'July 2031'], ['Due to orbit Ganymede', 'December 2034']],
    wow: ['In 2024 it made the first flyby of the Moon and Earth back to back.', 'It should become the first spacecraft to orbit a moon other than our own.'],
    log: [['2023-04-14', 'Launches from French Guiana'], ['2024-08-20', 'Swings past the Moon, then Earth', 'earth'], ['2025-08-31', 'Swings past Venus', 'venus'], ['2026-09-28', 'Swings past Earth again', 'earth'], ['2029-01-17', 'Is due to swing past Earth a last time', 'earth'], ['2031-07-21', 'Is due to arrive at Jupiter', 'jupiter']] },
].map(c => Object.assign({ kind: 'Spacecraft', group: 'craft', craft: 1, R: 30, fly: 1, g: null }, c));

const BODY = Object.fromEntries([...PLANETS, ...MINORS, ...CRAFT].map(b => [b.id, b]));

const GROUPS = [['dwarf', 'Dwarf planets'], ['rock', 'Asteroids'], ['comet', 'Comets'], ['craft', 'Spacecraft']];

// Constellations: [name, "RA hours,Dec" of each star, lines as chains of star numbers]
const FIGURES = [
  ['Aries', '2.833,27.26 2.12,23.46 1.911,20.81 1.892,19.29', '0-1-2-3'],
  ['Taurus', '5.627,21.14 4.599,16.51 4.478,15.87 4.33,15.63 4.382,17.54 4.477,19.18 5.438,28.61 4.011,12.49 3.413,9.03', '0-1-2-3-4-5-6 3-7-8'],
  ['Gemini', '7.577,31.89 7.186,30.25 6.732,25.13 6.383,22.51 6.248,22.51 7.755,28.03 7.599,26.9 7.335,21.98 7.068,20.57 6.629,16.4 7.301,16.54 6.755,12.9 7.741,24.4', '0-1-2-3-4 5-6-7-8-9 7-10-11 1-6-12'],
  ['Cancer', '8.778,28.76 8.721,21.47 8.745,18.15 8.975,11.86 8.275,9.19', '0-1-2-3 2-4'],
  ['Leo', '10.139,11.97 10.122,16.76 10.333,19.84 10.278,23.42 9.879,26.01 9.764,23.77 11.235,20.52 11.818,14.57 11.237,15.43', '0-1-2-3-4-5 2-6-7-8-0 6-8'],
  ['Virgo', '11.845,1.76 12.332,-.67 12.694,-1.45 12.927,3.4 13.036,10.96 13.166,-5.54 13.42,-11.16 13.578,-.6 14.028,1.54 14.771,1.89 14.267,-6 14.718,-5.66', '0-1-2-3-4 2-5-6-10-11 3-7-8-9 6-7'],
  ['Libra', '15.068,-25.28 14.848,-16.04 15.283,-9.38 15.592,-14.79 15.617,-28.14', '0-1-2-3-4 1-3'],
  ['Scorpius', '16.091,-19.81 16.006,-22.62 15.981,-26.11 16.353,-25.59 16.49,-26.43 16.598,-28.22 16.836,-34.29 16.865,-38.05 16.91,-42.36 17.203,-43.24 17.622,-43 17.793,-40.13 17.708,-39.03 17.56,-37.1 17.513,-37.3', '0-1-2 1-3-4-5-6-7-8-9-10-11-12-13-14'],
  ['Ophiuchus', '17.582,12.56 16.961,9.38 16.239,-3.69 16.305,-4.69 16.619,-10.57 17.173,-15.72 17.725,4.57 17.367,-25', '0-1-2-3-4-5-6-0 5-7'],
  ['Sagittarius', '18.097,-30.42 18.35,-29.83 18.466,-25.42 18.761,-26.99 18.921,-26.3 19.116,-27.67 19.044,-29.88 18.403,-34.38', '0-1-2-3-4-5-6-7-0 1-7 1-3-6'],
  ['Capricornus', '20.301,-12.54 20.35,-14.78 20.768,-25.27 20.864,-26.92 21.444,-22.41 21.784,-16.13 21.668,-16.66 21.371,-16.83 21.099,-17.23', '0-1-2-3-4-5-6-7-8-1'],
  ['Aquarius', '20.795,-9.5 21.526,-5.57 22.096,-.32 22.361,-1.39 22.48,-.02 22.589,-.12 22.877,-7.58 22.827,-13.59 22.911,-15.82 23.157,-21.17 22.281,-7.78', '0-1-2-3-4-5-6-7-8-9 2-10-6'],
  ['Pisces', '23.286,3.28 23.449,1.26 23.701,1.78 23.666,5.63 23.466,6.38 23.989,6.86 .811,7.59 1.049,7.89 1.229,7.58 1.503,6.14 1.691,5.49 2.034,2.76 1.757,9.16 1.525,15.35 1.324,27.26 1.194,30.09', '0-1-2-3-4-0 3-5-6-7-8-9-10-11-12-13-14-15'],
  ['Orion', '5.919,7.41 5.585,9.93 5.419,6.35 5.533,-.3 5.604,-1.2 5.679,-1.94 5.796,-9.67 5.242,-8.2', '0-1-2-3-4-5-0 5-6-7-3 0-2'],
  ['Great Bear', '11.062,61.75 11.031,56.38 11.897,53.69 12.257,57.03 12.9,55.96 13.399,54.93 13.792,49.31', '0-1-2-3-0 3-4-5-6'],
  ['Little Bear', '2.53,89.26 17.537,86.59 16.766,82.04 15.734,77.79 14.845,74.16 15.345,71.83 16.292,75.76', '0-1-2-3-4-5-6-3'],
  ['Cassiopeia', '.153,59.15 .675,56.54 .945,60.72 1.43,60.24 1.907,63.67', '0-1-2-3-4'],
  ['Cygnus', '20.69,45.28 20.37,40.26 19.938,35.08 19.512,27.96 20.77,33.97 19.75,45.13', '0-1-2-3 4-1-5'],
  ['Lyra', '18.616,38.78 18.746,37.61 18.835,33.36 18.982,32.69 18.908,36.9', '0-1-2-3-4-1'],
  ['Southern Cross', '12.443,-63.1 12.519,-57.11 12.795,-59.69 12.252,-58.75', '0-1 2-3'],
  ['Pegasus', '23.079,15.21 23.063,28.08 .14,29.09 .22,15.18 22.691,10.83 22.17,6.2 21.736,9.88', '0-1-2-3-0-4-5-6'],
  ['Andromeda', '.14,29.09 .655,30.86 1.162,35.62 2.065,42.33', '0-1-2-3'],
  ['Great Dog', '6.378,-17.96 6.752,-16.72 7.05,-23.83 7.14,-26.39 7.402,-29.3 6.977,-28.97', '0-1-2-3-4 3-5'],
];
// where the Sun's yearly path crosses from one constellation to the next, in degrees along the ecliptic
const ZODIAC = [[29.1, 'Aries'], [53.5, 'Taurus'], [90.4, 'Gemini'], [118.2, 'Cancer'], [138.1, 'Leo'], [173.9, 'Virgo'], [217.8, 'Libra'], [241.1, 'Scorpius'], [248, 'Ophiuchus'], [266.6, 'Sagittarius'], [299.7, 'Capricornus'], [327.9, 'Aquarius'], [351.6, 'Pisces']];

// The Sun's life: [age in billion years, radius and light compared with today, surface °C, name, what happens]
// Sizes and ages from Schröder & Smith (2008), Monthly Notices of the Royal Astronomical Society
const SUN_LIFE = [
  [0, .89, .7, 5320, 'A new star', 'The young Sun lights up about 30% fainter than today. The planets are still growing out of dust and rock.'],
  [4.57, 1, 1, 5500, 'Today', 'About halfway through its steady middle age.'],
  [5.6, 1.05, 1.1, 5520, 'The oceans boil away', 'Only 10% more sunlight is enough. Earth’s seas evaporate and the water is slowly lost to space.'],
  [10, 1.37, 1.84, 5480, 'The core runs out of hydrogen', 'The Sun starts burning fuel in a shell around the core and begins to swell.'],
  [11.9, 10, 40, 4300, 'Becoming a red giant', 'It grows cooler, redder and much brighter. Mercury and Venus are scorched.'],
  [12.167, 256, 2730, 2330, 'Red giant', 'At its largest it swallows Mercury and Venus, and very probably Earth. For a while it is warm enough for liquid water at Pluto.'],
  [12.168, 11.2, 54, 4390, 'Burning helium', 'Helium ignites in the core and the Sun suddenly shrinks for about 100 million years.'],
  [12.3, 149, 2090, 3190, 'The last swelling', 'With the helium gone it swells once more and puffs its outer layers into space.'],
  [12.35, .013, .05, 25000, 'White dwarf', 'Only the bare core is left: as heavy as half a Sun, as small as Earth, cooling for trillions of years.'],
];
