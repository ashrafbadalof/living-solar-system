// Everything the simulation knows about each body.
// el: JPL approximate Keplerian elements at J2000 and their change per century, fitted from 3000 BC to 3000 AD
//     [a (AU), e, inclination, mean longitude, longitude of perihelion, ascending node], then extra terms for the outer planets
// rot: IAU pole and spin [pole RA, pole Dec, W0, W per day]
// tex: which surface painter (see shaders.js) and its settings

const PLANETS = [
  {
    id: 'sun', name: 'Sun', kind: 'Star', c: '#ffb347', R: 695700, rot: [286.13, 63.87, 84.176, 14.1844],
    blurb: 'A ball of hydrogen and helium holding 99.8% of all the mass in the solar system. Every second it turns about four million tonnes of matter into light.',
    facts: [['Diameter', '1,391,400 km'], ['Mass', '333,000 Earths'], ['Surface', '5,500 °C'], ['Core', '15 million °C'], ['Spin at equator', '25 days'], ['Age', '4.6 billion years']],
    g: 274, made: 'About 73% hydrogen and 25% helium by mass',
  },
  {
    id: 'mercury', name: 'Mercury', kind: 'Rocky planet', c: '#c9b8a4', R: 2439.7, rot: [281.0103, 61.4155, 329.5988, 6.1385108],
    el: [[0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819], [0, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182]],
    tex: { type: 'ROCK', c: ['#4f4842', '#85796c', '#b9ab9a', '#d8cdbd'], p: [2.2, 0.85, 0.55, 1], blobs: [[30, 160, .32, .5], [-20, -60, .4, .3]], rays: [[57.8, 16.7, .55], [-11.3, -31.2, .3], [-33.9, 12.5, .4], [34, -90, .3]] },
    bump: .055, rock: 1,
    blurb: 'The smallest planet and the fastest, lapping the Sun every 88 days. With no air to hold heat, noon would melt lead and midnight falls far below any winter on Earth.',
    facts: [['Diameter', '4,879 km'], ['Mass', '0.055 Earths'], ['Temperature', '−180 to 430 °C'], ['Day (sunrise to sunrise)', '176 Earth days'], ['Year', '88 days'], ['Axial tilt', '0.03°'], ['Moons', 'None']],
    g: 3.7, made: 'Iron core filling about 85% of its radius, under a thin rocky shell',
  },
  {
    id: 'venus', name: 'Venus', kind: 'Rocky planet', c: '#ecd29a', R: 6051.8, rot: [272.76, 67.16, 160.2, -1.4813688],
    el: [[0.72332102, 0.00676399, 3.39777545, 181.9797085, 131.76755713, 76.67261496], [-0.00000026, -0.00005107, 0.00043494, 58517.8156026, 0.05679648, -0.27274174]],
    tex: { type: 'HAZE', c: ['#b98a4e', '#e3c48c', '#f6e6c0'], p: [1.6, .9, 0, 0] },
    atm: ['#ffe3a6', .9, 1.03], bump: 0,
    blurb: 'Nearly Earth’s twin in size, and nothing like it otherwise. A crushing carbon dioxide sky traps so much heat that the ground is hotter than Mercury’s, day and night.',
    facts: [['Diameter', '12,104 km'], ['Mass', '0.815 Earths'], ['Temperature', '464 °C everywhere'], ['Day (sunrise to sunrise)', '117 Earth days'], ['Year', '225 days'], ['Axial tilt', '177.4° (spins backwards)'], ['Moons', 'None']],
    g: 8.87, made: '96.5% carbon dioxide air with sulfuric acid clouds',
  },
  {
    id: 'earth', name: 'Earth', kind: 'Rocky planet', c: '#7db8f0', R: 6371, rot: [0, 90, 190.147, 360.9856235],
    el: [[1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389], [-0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.3179526, -0.24123856]],
    tex: { type: 'EARTH' }, atm: ['#5f9dff', 1.15, 1.028], bump: .018,
    blurb: 'The only place known to be alive. Seen from space it is mostly ocean and weather, with city lights tracing the night side.',
    facts: [['Diameter', '12,742 km'], ['Mass', '5.97 × 10²⁴ kg'], ['Temperature', '15 °C on average'], ['Spin', '23 h 56 min'], ['Year', '365.26 days'], ['Axial tilt', '23.4°'], ['Moons', '1']],
    g: 9.81, made: '78% nitrogen and 21% oxygen over rock, iron and water',
  },
  {
    id: 'mars', name: 'Mars', kind: 'Rocky planet', c: '#e8875a', R: 3389.5, rot: [317.68143, 52.8865, 176.63, 350.89198226],
    el: [[1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984], [0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431]],
    tex: { type: 'MARS', blobs: [[9, 70, .17, 1.15], [47, -22, .27, 1], [-25, -40, .26, .9], [-36, -150, .3, .75], [-26, 140, .3, .9], [-22, 105, .24, .9], [-3, 0, .12, .9], [-13, 25, .16, .9], [-26, -86, .1, .9], [50, 100, .26, .8], [-43, 70, .24, -1.1], [-50, -42, .16, -.5], [20, -110, .5, -.35], [0, 135, .2, -.3]] },
    atm: ['#e6a27c', .45, 1.018], bump: .05,
    blurb: 'A cold desert stained with rust. It has the tallest volcano known, Olympus Mons, and a canyon as long as the United States is wide.',
    facts: [['Diameter', '6,779 km'], ['Mass', '0.107 Earths'], ['Temperature', '−63 °C on average'], ['Day', '24 h 40 min'], ['Year', '687 days'], ['Axial tilt', '25.2°'], ['Moons', '2']],
    g: 3.71, made: '95% carbon dioxide air, under 1% as dense as Earth’s',
  },
  {
    id: 'jupiter', name: 'Jupiter', kind: 'Gas giant', c: '#e3b58a', R: 69911, f: .0649, rot: [268.056595, 64.495303, 284.95, 870.536],
    el: [[5.20248019, 0.0485359, 1.29861416, 34.33479152, 14.27495244, 100.29282654], [-0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619], [-0.00012452, 0.0606406, -0.35635438, 38.35125]],
    tex: {
      type: 'GAS', g: [.13, 1, .62, 3.1],
      lut: [[-90, '#68625c'], [-66, '#7f766f'], [-54, '#988d81'], [-48, '#b5a99b'], [-42, '#9f8e7f'], [-37, '#c2b5a3'], [-32, '#d0c5b2'], [-29, '#9b8573'], [-26.5, '#c3b5a3'], [-23, '#e3dccd'], [-20.5, '#c6b59f'], [-18.5, '#866351'], [-14.5, '#a6876e'], [-11, '#805c4c'], [-8, '#a88d76'], [-6, '#dfd6c5'], [-1, '#ebe5d7'], [3, '#d7ccb9'], [6.5, '#dbd2bf'], [8, '#957560'], [11, '#785343'], [15.5, '#926d56'], [18, '#b8a189'], [20.5, '#e6dfd1'], [23.5, '#d5cbba'], [26, '#a0856e'], [29, '#bdac96'], [33, '#d5cbba'], [38, '#a79587'], [43, '#bbae9f'], [50, '#a09384'], [60, '#887f76'], [90, '#66615d']],
      spots: [[-22.4, -60, 9.2, 6.2, '#9f6452', 1], [-33, 20, 2.6, 1.9, '#eeeadf', .85], [-33.5, 47, 2.4, 1.7, '#eeeadf', .85], [-33, 75, 2.6, 1.8, '#eeeadf', .85], [-33.2, 104, 2.3, 1.7, '#eeeadf', .85], [-33, -150, 3.4, 2.3, '#c8a891', .8], [15, 120, 3.6, 1.6, '#5c3f33', .8], [14.5, -20, 3.2, 1.4, '#634538', .7], [40, 60, 2.4, 1.6, '#eae4d8', .7]],
    },
    atm: ['#ffd9ae', .35, 1.012], bump: 0,
    blurb: 'More than twice as massive as every other planet combined. Its Great Red Spot is a storm wider than Earth that has been watched since the 1800s.',
    facts: [['Diameter', '139,820 km'], ['Mass', '318 Earths'], ['Cloud-top temperature', '−108 °C'], ['Day', '9 h 56 min'], ['Year', '11.9 years'], ['Axial tilt', '3.1°'], ['Moons', '101 known']],
    g: 24.79, made: 'About 90% hydrogen and 10% helium by volume',
  },
  {
    id: 'saturn', name: 'Saturn', kind: 'Gas giant', c: '#ecd49b', R: 58232, f: .098, rot: [40.589, 83.537, 38.9, 810.7939024],
    el: [[9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702], [-0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002], [0.00025899, -0.13434469, 0.87320147, 38.35125]],
    tex: {
      type: 'GAS', g: [.014, 1, .12, 9.7], hex: 1,
      lut: [[-90, '#8d8061'], [-72, '#a99a72'], [-60, '#bba87a'], [-48, '#cdb886'], [-40, '#c2a873'], [-32, '#dcc794'], [-24, '#d0b57e'], [-16, '#e3cd9b'], [-9, '#e9d6a8'], [0, '#f3e6c3'], [7, '#eedcb0'], [13, '#dcc28c'], [20, '#e4cd9a'], [28, '#ccb27c'], [36, '#dac391'], [45, '#c3ad7c'], [54, '#cbb88a'], [64, '#a9a07d'], [74, '#8f8f7c'], [80, '#7f8a86'], [90, '#5c6c74']],
      spots: [[-41, 30, 2.6, 1.6, '#efe0b8', .5], [39, -70, 3, 1.5, '#f2e6c4', .4]],
    },
    atm: ['#ffe7b0', .32, 1.012], ring: 'saturn', bump: 0,
    blurb: 'Its rings are nearly pure water ice. They would reach almost three quarters of the way from Earth to the Moon, yet most are only about ten metres thick.',
    facts: [['Diameter', '116,460 km'], ['Mass', '95 Earths'], ['Cloud-top temperature', '−139 °C'], ['Day', '10 h 33 min'], ['Year', '29.5 years'], ['Axial tilt', '26.7°'], ['Moons', '285 known']],
    g: 10.44, made: 'About 96% hydrogen, light enough on average to float in water',
  },
  {
    id: 'uranus', name: 'Uranus', kind: 'Ice giant', c: '#a9e3e6', R: 25362, f: .0229, rot: [257.311, -15.175, 203.81, -501.1600928],
    el: [[19.18797948, 0.0468574, 0.77298127, 314.20276625, 172.43404441, 73.96250215], [-0.00020455, -0.0000155, -0.00180155, 428.49512595, 0.09266985, 0.05739699], [0.00058331, -0.97731848, 0.17689245, 7.67025]],
    tex: { type: 'GAS', g: [.006, 1, .035, 5.3], lut: [[-90, '#8fc6cd'], [-45, '#93ccd2'], [-20, '#9ad3d8'], [0, '#a2d8dc'], [25, '#a6dbde'], [45, '#b4e2e3'], [60, '#c6eaea'], [90, '#d6f1ef']], spots: [] },
    atm: ['#b9f2f5', .5, 1.015], ring: 'uranus', bump: 0,
    blurb: 'Knocked onto its side long ago, it rolls around the Sun with each pole getting 42 years of daylight and then 42 years of dark.',
    facts: [['Diameter', '50,724 km'], ['Mass', '14.5 Earths'], ['Cloud-top temperature', '−197 °C'], ['Day', '17 h 14 min'], ['Year', '84 years'], ['Axial tilt', '97.8°'], ['Moons', '28 confirmed']],
    g: 8.69, made: 'Hydrogen and helium over a deep mantle of water, ammonia and methane',
  },
  {
    id: 'neptune', name: 'Neptune', kind: 'Ice giant', c: '#7ba6ff', R: 24622, f: .0171, rot: [299.36, 43.46, 249.978, 541.1397757],
    el: [[30.06952752, 0.00895439, 1.7700552, 304.22289287, 46.68158724, 131.78635853], [0.00006447, 0.00000818, 0.000224, 218.46515314, 0.01009938, -0.00606302], [-0.00041348, 0.68346318, -0.10162547, 7.67025]],
    tex: { type: 'GAS', g: [.016, 1, .13, 14.2], lut: [[-90, '#3f68b0'], [-65, '#4a78c4'], [-45, '#5a8bd6'], [-25, '#6699df'], [0, '#6fa3e4'], [25, '#6597dc'], [50, '#5080cb'], [90, '#4470b8']], spots: [[-21, 40, 8, 4, '#2d4f9a', .75], [-27, 36, 6, 1, '#f1f7ff', .8], [-42, -80, 5, .9, '#eef5ff', .7], [27, 130, 6, .8, '#eef5ff', .55], [-55, 110, 2.6, 1.6, '#345aa8', .6]] },
    atm: ['#86b4ff', .6, 1.015], bump: 0,
    blurb: 'Found with mathematics before anyone saw it through a telescope. Winds here pass 2,000 km/h, the fastest measured on any planet.',
    facts: [['Diameter', '49,244 km'], ['Mass', '17 Earths'], ['Cloud-top temperature', '−201 °C'], ['Day', '16 h 7 min'], ['Year', '165 years'], ['Axial tilt', '28.3°'], ['Moons', '16 known']],
    g: 11.15, made: 'Hydrogen, helium and methane over hot, dense ices',
  },
  {
    id: 'pluto', name: 'Pluto', kind: 'Dwarf planet', c: '#e0c4a8', R: 1188.3, rot: [132.993, -6.163, 302.695, 56.3625225],
    el: [[39.48686035, 0.24885238, 17.1410426, 238.96535011, 224.09702598, 110.30167986], [0.00449751, 0.00006016, 0.00000501, 145.18042903, -0.00968827, -0.00809981], [-0.01262724, 0, 0, 0]],
    tex: { type: 'ROCK', c: ['#4a2a1f', '#a58468', '#d3bda2', '#f4ead9'], p: [1.7, .3, 0, 1], blobs: [[24, 172, .27, -1.5], [16, -166, .26, -1.4], [-2, 176, .26, -1.4], [-8, 95, .36, 1.3], [-12, 130, .22, 1.2], [-6, 60, .24, 1], [-14, -60, .2, .8], [80, 0, .4, -.4]] },
    atm: ['#8fb4e8', .22, 1.03], bump: .04, rock: 1,
    blurb: 'Smaller than our Moon, with mountains of water ice beside a heart-shaped glacier of frozen nitrogen. Its tilted orbit sometimes brings it closer than Neptune.',
    facts: [['Diameter', '2,377 km'], ['Mass', '0.002 Earths'], ['Temperature', '−229 °C on average'], ['Day', '6.4 Earth days'], ['Year', '248 years'], ['Axial tilt', '119.5°'], ['Moons', '5']],
    g: .62, made: 'Rock and water ice beneath frozen nitrogen and methane',
  },
  {
    id: 'halley', name: 'Halley’s Comet', kind: 'Comet', group: 'comet', c: '#bfe6ff', R: 5.5, comet: 1, orb0: { P: 27000,
      sets: [{ at: 2446470.5, a: 17.94284, e: .967279, i: 162.2422, node: 58.8599, w: 111.8655, tp: 0, P: 0 }, { at: 2474030.5, a: 17.73526, e: .966576, i: 161.9651, node: 59.3923, w: 112.0521, tp: 0, P: 0 }, { at: 2500580.5, a: 17.78377, e: .966643, i: 161.7485, node: 61.3078, w: 114.0067, tp: 0, P: 0 }],
      tps: ['0989-09-10', '1066-03-26', '1145-04-25', '1222-10-05', '1301-11-02', '1378-11-18', '1456-06-18', '1531-09-05', '1607-10-27', '1682-09-15', '1759-03-13', '1835-11-16', '1910-04-20'].map(t => Date.parse(t) / 864e5 + 2440587.5).concat(2446470.96, 2474034.22, 2500573.39) },
    tex: { type: 'ROCK', c: ['#1a1716', '#2b2725', '#3e3936', '#57514c'], p: [2.4, .6, 0, 1] }, bump: .12, rock: 1,
    blurb: 'A dark lump of ice and dust 11 km across that swings past the Sun about every 76 years. The ice boils off near the Sun and streams away as a tail.',
    facts: [['Nucleus', '15 × 8 km'], ['Last visit', 'February 1986'], ['Next visit', 'July 2061'], ['Farthest point', '35 AU'], ['Closest point', '0.59 AU'], ['Orbit direction', 'Backwards, against the planets']],
    g: null, made: 'Water, carbon dioxide and carbon monoxide ice mixed with dark dust',
  },
];

const ice = (c, p, extra) => Object.assign({ type: 'ICE', c, p }, extra);
const rock = (c, p, extra) => Object.assign({ type: 'ROCK', c, p }, extra);

// a in km, P in days (negative = backwards). L: known mean longitude at JD 2443000.5; others start at an arbitrary phase.
const MOONS = [
  { id: 'moon', name: 'Moon', parent: 'earth', R: 1737.4, a: 384400, P: 27.321661, c: '#cfcac0', bump: .05,
    tex: rock(['#54524f', '#918d86', '#bab5ac', '#dcd7cc'], [2.1, .8, .8, 1], { blobs: [[33, -16, .34, 1.25], [28, 17, .2, 1.3], [8.5, 31, .24, 1.3], [17, 59, .12, 1.4], [-6, 51, .2, 1.1], [-15, 35, .1, 1.2], [22, -52, .32, 1.15], [2, -50, .3, 1.1], [-24, -39, .12, 1.3], [-20, -15, .2, 1.1], [-9, -23, .15, 1.1], [57, -20, .16, .8], [57, 15, .15, .8], [13, 4, .1, 1], [27, 147, .08, 1.2]], rays: [[-43.3, -11.4, .75], [9.6, -20.1, .3], [8.1, -38, .22], [23.7, -47.4, .2]] }),
    blurb: 'Earth’s only natural satellite, probably the debris of a collision with a Mars-sized world. It always keeps the same face toward us.',
    facts: [['Diameter', '3,475 km'], ['Distance from Earth', '384,400 km'], ['Orbit', '27.3 days'], ['Temperature', '−173 to 127 °C']], g: 1.62 },
  { id: 'phobos', name: 'Phobos', parent: 'mars', R: 11.27, a: 9376, P: .31891, c: '#a08d7e', lump: .32, bump: .12, tex: rock(['#4b4038', '#6f6156', '#8d7d70', '#a89888'], [1.6, .9, 0, 1]),
    blurb: 'Circles Mars three times a day and is spiralling slowly inward. In about 50 million years it will crash or break into a ring.', facts: [['Diameter', '22 km'], ['Orbit', '7.7 hours']], g: .0057 },
  { id: 'deimos', name: 'Deimos', parent: 'mars', R: 6.2, a: 23463, P: 1.26244, c: '#b3a08e', lump: .3, bump: .06, tex: rock(['#6a5c50', '#8d7d6e', '#a59584', '#bbab9a'], [1.4, .45, 0, 1]),
    blurb: 'A small, smooth moon that would look like a bright star from the surface of Mars.', facts: [['Diameter', '12 km'], ['Orbit', '30.3 hours']], g: .003 },
  { id: 'io', name: 'Io', parent: 'jupiter', R: 1821.6, a: 421800, P: 1.769138, L: 106.07719, c: '#f2dc6b', bump: .02, tex: { type: 'IO' },
    blurb: 'The most volcanic world known. Jupiter’s gravity kneads it until the inside melts, and hundreds of volcanoes repaint it with sulfur.', facts: [['Diameter', '3,643 km'], ['Orbit', '1.77 days'], ['Volcanoes', '400 or more active']], g: 1.8 },
  { id: 'europa', name: 'Europa', parent: 'jupiter', R: 1560.8, a: 671100, P: 3.551181, L: 175.73161, c: '#e9dcc6', bump: .012, tex: ice(['#8a5a3c', '#cdbba0', '#efe8da'], [1, 1, 0, 0]),
    blurb: 'A cracked shell of ice over an ocean that may hold twice as much water as all of Earth’s seas. A leading place to look for life.', facts: [['Diameter', '3,122 km'], ['Orbit', '3.55 days'], ['Ice shell', '15 to 25 km thick (estimated)']], g: 1.31 },
  { id: 'ganymede', name: 'Ganymede', parent: 'jupiter', R: 2634.1, a: 1070400, P: 7.154553, L: 120.55883, c: '#bfae99', bump: .035, tex: rock(['#54483d', '#8d8072', '#b3a797', '#e2dbce'], [1.8, .6, .7, 1], { blobs: [[25, -140, .55, 1], [-20, 150, .4, .9], [0, -10, .35, .7], [85, 0, .3, -.8], [-85, 0, .3, -.8]], rays: [[-38, -166, .5], [14, 40, .35], [-60, 60, .35]] }),
    blurb: 'The largest moon of all, bigger than Mercury, and the only one known to make its own magnetic field.', facts: [['Diameter', '5,268 km'], ['Orbit', '7.15 days']], g: 1.43 },
  { id: 'callisto', name: 'Callisto', parent: 'jupiter', R: 2410.3, a: 1882700, P: 16.689017, L: 84.44459, c: '#958676', bump: .05, tex: rock(['#3a322b', '#5b5147', '#796d60', '#c8bdac'], [2.6, .95, .6, 1], { rays: [[16, -56, .5], [30, -140, .35], [-20, 80, .25]] }),
    blurb: 'The most heavily cratered object known. Its surface has barely changed in four billion years.', facts: [['Diameter', '4,821 km'], ['Orbit', '16.7 days']], g: 1.24 },
  { id: 'mimas', name: 'Mimas', parent: 'saturn', R: 198.2, a: 185539, P: .942422, c: '#cfd0d2', bump: .08, tex: rock(['#7c7c7f', '#a3a3a6', '#bfbfc2', '#e2e2e4'], [2.4, 1, 0, 1], { blobs: [[-1, -112, .3, .5]] }),
    blurb: 'A small, battered ice moon with one crater so large that the impact almost broke it apart.', facts: [['Diameter', '396 km'], ['Orbit', '22.6 hours'], ['Herschel crater', '139 km across']], g: .064 },
  { id: 'enceladus', name: 'Enceladus', parent: 'saturn', R: 252.1, a: 238040, P: 1.370218, c: '#f1f6f8', bump: .02, tex: ice(['#9cc4d2', '#e3ecef', '#fbfdfd'], [1.5, .5, 0, 0]),
    blurb: 'Jets of salty water spray from cracks at its south pole, feeding one of Saturn’s rings from an ocean below.', facts: [['Diameter', '504 km'], ['Orbit', '1.37 days']], g: .113 },
  { id: 'tethys', name: 'Tethys', parent: 'saturn', R: 531.1, a: 294672, P: 1.887802, c: '#dcdcd8', bump: .05, tex: rock(['#a09f9b', '#c3c2be', '#dad9d5', '#f1f0ed'], [2.2, .85, .2, 1], { blobs: [[32, -128, .4, .35]] }),
    blurb: 'Almost pure water ice, split by a canyon four times as long as the Grand Canyon.', facts: [['Diameter', '1,062 km'], ['Orbit', '1.89 days']], g: .146 },
  { id: 'dione', name: 'Dione', parent: 'saturn', R: 561.4, a: 377396, P: 2.736915, c: '#d3d0ca', bump: .05, tex: rock(['#8f8c87', '#b1aea8', '#cbc8c2', '#eeece8'], [2.1, .8, .45, 1], { rays: [[-10, 90, .6], [30, 130, .4]] }),
    blurb: 'Bright ice cliffs streak across its darker side, and there may be an ocean deep below.', facts: [['Diameter', '1,123 km'], ['Orbit', '2.74 days']], g: .232 },
  { id: 'rhea', name: 'Rhea', parent: 'saturn', R: 763.8, a: 527108, P: 4.518212, c: '#cbc7c0', bump: .05, tex: rock(['#8a867f', '#ada9a2', '#c8c4bd', '#e9e6e0'], [2, .85, .3, 1], { rays: [[-15, -110, .4]] }),
    blurb: 'Saturn’s second-largest moon, a frozen and heavily cratered ball of ice.', facts: [['Diameter', '1,528 km'], ['Orbit', '4.52 days']], g: .264 },
  { id: 'titan', name: 'Titan', parent: 'saturn', R: 2574.7, a: 1221870, P: 15.945, c: '#e5a950', bump: 0, atm: ['#f0b46a', .6, 1.06], tex: { type: 'HAZE', c: ['#a4733a', '#bf8c4c', '#cfa163'], p: [1, .35, 0, 0] },
    blurb: 'Wrapped in orange haze thicker than Earth’s air. Beneath it, rivers of liquid methane run into lakes and seas.', facts: [['Diameter', '5,149 km'], ['Orbit', '15.9 days'], ['Surface', '−179 °C']], g: 1.35 },
  { id: 'iapetus', name: 'Iapetus', parent: 'saturn', R: 734.5, a: 3560820, P: 79.3215, inc: 15.5, c: '#b9a78f', bump: .05, tex: rock(['#2a1f17', '#b8ab98', '#d8cebd', '#efe8db'], [2, .8, 0, 1], { blobs: [[0, -90, .95, 1.9]] }),
    blurb: 'One half is as dark as coal and the other as bright as snow, with a ridge 20 km high running along its equator.', facts: [['Diameter', '1,469 km'], ['Orbit', '79.3 days']], g: .223 },
  { id: 'miranda', name: 'Miranda', parent: 'uranus', R: 235.8, a: 129390, P: -1.413479, c: '#bcbcbc', lump: .04, bump: .08, tex: rock(['#6d6d6e', '#97979a', '#b4b4b6', '#d8d8d8'], [3.2, .6, 0, 1]),
    blurb: 'A patchwork of mismatched terrain, with a cliff about 20 km high that may be the tallest in the solar system.', facts: [['Diameter', '472 km'], ['Orbit', '1.41 days']], g: .079 },
  { id: 'ariel', name: 'Ariel', parent: 'uranus', R: 578.9, a: 191020, P: -2.520379, c: '#cfcdca', bump: .04, tex: rock(['#87837f', '#aaa6a1', '#c4c0bb', '#e6e3de'], [2.4, .5, .4, 1], { rays: [[-23, 40, .35]] }),
    blurb: 'The brightest moon of Uranus, crossed by long valleys where the crust once pulled apart.', facts: [['Diameter', '1,158 km'], ['Orbit', '2.52 days']], g: .27 },
  { id: 'umbriel', name: 'Umbriel', parent: 'uranus', R: 584.7, a: 266300, P: -4.144177, c: '#8f8d8b', bump: .05, tex: rock(['#3f3e3d', '#5d5b5a', '#73716f', '#bdbbb8'], [2.3, .95, .5, 1], { rays: [[-8, 90, .13]] }),
    blurb: 'The darkest large moon of Uranus, covered in old craters.', facts: [['Diameter', '1,169 km'], ['Orbit', '4.14 days']], g: .2 },
  { id: 'titania', name: 'Titania', parent: 'uranus', R: 788.4, a: 435910, P: -8.705872, c: '#c2b3a6', bump: .045, tex: rock(['#776a61', '#9c8e84', '#b5a89d', '#d9cfc6'], [2.1, .75, .3, 1], { rays: [[-20, 10, .3]] }),
    blurb: 'The largest moon of Uranus, named like most of its siblings after a character from Shakespeare.', facts: [['Diameter', '1,577 km'], ['Orbit', '8.71 days']], g: .365 },
  { id: 'oberon', name: 'Oberon', parent: 'uranus', R: 761.4, a: 583520, P: -13.463239, c: '#a8968a', bump: .05, tex: rock(['#56483f', '#7f7067', '#978980', '#c9beb5'], [2.1, .9, .5, 1], { rays: [[-46, 45, .35], [10, -80, .25]] }),
    blurb: 'The outermost large moon of Uranus, old, reddish and pocked with bright-rayed craters.', facts: [['Diameter', '1,523 km'], ['Orbit', '13.5 days']], g: .354 },
  { id: 'proteus', name: 'Proteus', parent: 'neptune', R: 210, a: 117647, P: 1.122315, c: '#8b8784', lump: .12, bump: .1, tex: rock(['#3a3836', '#545150', '#696664', '#8c8987'], [2, .95, 0, 1]),
    blurb: 'A dark, boxy moon that nobody saw until Voyager 2 flew past.', facts: [['Diameter', '420 km'], ['Orbit', '1.12 days']], g: .07 },
  { id: 'triton', name: 'Triton', parent: 'neptune', R: 1353.4, a: 354759, P: -5.876854, inc: 23.1, c: '#eccfc4', bump: .015, tex: ice(['#a88274', '#d5bcb1', '#f3e4dc'], [1.2, .35, 0, 0]),
    blurb: 'Orbits Neptune backwards, a sign that it was captured. Nitrogen geysers erupt from its pink polar ice.', facts: [['Diameter', '2,707 km'], ['Orbit', '5.88 days, backwards'], ['Surface', '−235 °C']], g: .779 },
  { id: 'charon', name: 'Charon', parent: 'pluto', R: 606, a: 19591, P: 6.3872, c: '#bdb5ae', bump: .045, tex: rock(['#6b3f2d', '#8f8882', '#aaa39d', '#cbc5bf'], [2, .5, 0, 1], { blobs: [[88, 0, .42, 1.5]] }),
    blurb: 'Half as wide as Pluto itself. The two are locked face to face, each always showing the other the same side.', facts: [['Diameter', '1,212 km'], ['Orbit', '6.39 days']], g: .288 },
];

const HOLE = {
  id: 'blackhole', name: 'Black hole', kind: 'What if', c: '#ffb27a',
  wow: ['The real Sagittarius A* is 26,700 light-years away and weighs 4.3 million Suns.', 'A star called S2 whips around it every 16 years at up to 7,700 km a second.', 'The first picture of any black hole came out in April 2019, and one of Sagittarius A* followed in May 2022.', 'Time runs slower near it. Hovering just above the horizon, you would see the outside universe speed up.'],
  blurb: 'An imagined visitor, drawn at the true size of Sagittarius A*, the black hole at the centre of our galaxy. Each pixel follows a ray of light as it bends through curved space.',
};

// Brightest real stars: [RA hours, Dec degrees, magnitude, B−V colour]
const STARS = [[6.752,-16.716,-1.46,0],[6.399,-52.696,-.74,.15],[14.66,-60.834,-.27,.71],[14.261,19.182,-.05,1.23],[18.616,38.784,.03,0],[5.278,45.998,.08,.8],[5.242,-8.202,.13,-.03],[7.655,5.225,.34,.42],[5.919,7.407,.5,1.85],[1.629,-57.237,.46,-.16],[14.064,-60.373,.61,-.23],[19.846,8.868,.77,.22],[12.443,-63.099,.76,-.24],[4.599,16.509,.86,1.54],[16.49,-26.432,.96,1.83],[13.42,-11.161,.97,-.23],[7.755,28.026,1.14,1],[22.961,-29.622,1.16,.09],[20.69,45.28,1.25,.09],[12.795,-59.689,1.25,-.23],[10.139,11.967,1.35,-.11],[6.977,-28.972,1.5,-.21],[7.577,31.888,1.58,.03],[17.56,-37.104,1.62,-.22],[12.519,-57.113,1.63,1.59],[5.419,6.35,1.64,-.22],[5.438,28.608,1.65,-.13],[9.22,-69.717,1.68,0],[5.604,-1.202,1.69,-.18],[5.679,-1.943,1.77,-.2],[5.533,-.299,2.23,-.22],[5.796,-9.67,2.06,-.17],[22.137,-46.961,1.74,-.13],[12.9,55.96,1.77,-.02],[11.062,61.751,1.79,1.07],[3.405,49.861,1.79,.48],[7.14,-26.393,1.84,.68],[18.403,-34.385,1.85,-.03],[13.792,49.313,1.86,-.19],[17.622,-42.998,1.87,.4],[8.375,-59.51,1.86,1.2],[5.992,44.947,1.9,.08],[16.811,-69.028,1.92,1.44],[6.629,16.399,1.93,0],[20.427,-56.735,1.94,-.12],[6.378,-17.956,1.98,-.24],[9.46,-8.659,1.98,1.44],[2.53,89.264,1.98,.6],[2.12,23.462,2,1.15],[.727,-17.987,2.02,1.02],[13.399,54.925,2.04,.02],[18.921,-26.297,2.05,-.13],[14.111,-36.37,2.06,1.01],[.14,29.091,2.06,-.11],[1.162,35.621,2.05,1.58],[3.136,40.957,2.12,-.05],[11.818,14.572,2.13,.09],[14.845,74.156,2.08,1.47],[17.582,12.56,2.07,.15],[2.065,42.33,2.1,1.37],[17.943,51.489,2.23,1.52],[.675,56.537,2.24,1.17],[.153,59.15,2.28,.34],[.945,60.717,2.15,-.15],[1.43,60.235,2.68,.13],[1.907,63.67,3.35,-.15],[11.031,56.382,2.37,-.02],[11.897,53.695,2.44,0],[12.257,57.033,3.31,.08],[20.37,40.257,2.23,.67],[20.77,33.97,2.48,1.03],[19.75,45.131,2.87,-.03],[19.512,27.96,3.05,1.09],[16.006,-22.622,2.29,-.12],[16.091,-19.805,2.56,-.07],[16.836,-34.293,2.29,1.14],[17.513,-37.296,2.7,-.2],[23.079,15.205,2.49,0],[23.063,28.083,2.42,1.67],[.22,15.184,2.83,-.2],[21.736,9.875,2.39,1.52],[10.333,19.842,2.1,1.13],[11.235,20.524,2.56,.1],[15.578,26.715,2.22,0],[14.75,27.074,2.35,.97],[3.791,24.105,2.87,-.09],[3.75,24.113,3.7,-.1],[3.764,24.368,3.87,-.07],[3.819,24.053,3.62,-.08],[12.252,-58.749,2.79,-.2],[18.35,-29.828,2.7,1.38],[18.466,-25.422,2.8,1.04],[19.044,-29.88,2.6,.08],[18.097,-30.424,2.98,1],[18.761,-26.991,3.17,-.1],[19.116,-27.67,3.3,1.2]];

// City lights: [lat, lon, strength]
const CITIES = [[40.7,-74,1],[42.3,-71,.6],[39,-77,.7],[41.9,-87.6,.9],[42.3,-83,.6],[43.7,-79.4,.7],[45.5,-73.6,.5],[33.7,-84.4,.6],[25.8,-80.2,.6],[29.8,-95.4,.7],[32.8,-96.8,.7],[34,-118.2,1],[37.7,-122.3,.8],[47.6,-122.3,.5],[39.7,-105,.4],[33.4,-112,.5],[19.4,-99.1,1],[20.7,-103.3,.5],[25.7,-100.3,.5],[23.1,-82.4,.3],[4.7,-74.1,.6],[10.5,-66.9,.5],[-12,-77,.6],[-33.4,-70.7,.6],[-34.6,-58.4,.9],[-23.5,-46.6,1],[-22.9,-43.2,.8],[-19.9,-43.9,.5],[-15.8,-47.9,.4],[-8,-34.9,.4],[-13,-38.5,.4],[51.5,-.1,1],[53.4,-2.3,.7],[48.9,2.3,1],[50.8,4.4,.8],[52.3,4.9,.8],[51.4,7,1],[50.1,8.7,.6],[52.5,13.4,.6],[48.1,11.6,.6],[45.5,9.2,.9],[41.9,12.5,.6],[40.9,14.3,.5],[40.4,-3.7,.7],[41.4,2.2,.6],[38.7,-9.1,.5],[59.3,18,.4],[55.7,12.6,.4],[52.2,21,.6],[50.1,19,.5],[47.5,19,.5],[44.4,26.1,.5],[50.4,30.5,.5],[55.7,37.6,1],[59.9,30.3,.6],[56.8,60.6,.4],[55,82.9,.3],[41,29,.9],[39.9,32.9,.4],[38,23.7,.5],[30,31.2,1],[31.2,30,.6],[27,31.5,.5],[24.7,46.7,.7],[21.5,39.2,.5],[25.2,55.3,.8],[29.4,48,.6],[33.3,44.4,.6],[35.7,51.4,.8],[32.1,34.8,.6],[33.6,-7.6,.4],[36.8,3,.4],[6.5,3.4,.7],[5.6,-.2,.4],[9,38.7,.3],[-1.3,36.8,.4],[-26.2,28,.9],[-33.9,18.4,.4],[-29.9,31,.4],[-4.3,15.3,.4],[24.9,67,.8],[31.5,74.3,.8],[28.6,77.2,1],[26.8,80.9,.6],[25.6,85.1,.5],[22.6,88.4,.8],[23.8,90.4,.8],[19.1,72.9,1],[18.5,73.9,.6],[23,72.6,.7],[17.4,78.5,.7],[13,77.6,.7],[13.1,80.3,.7],[6.9,79.9,.4],[16.8,96.2,.3],[13.8,100.5,.9],[10.8,106.7,.7],[21,105.8,.6],[3.1,101.7,.7],[1.35,103.8,.7],[-6.2,106.8,1],[-7.3,112.7,.7],[14.6,121,.9],[22.5,114,1],[23.1,113.3,1],[25,121.5,.8],[31.2,121.5,1],[32,118.8,.8],[30.3,120.2,.7],[30.6,114.3,.6],[29.6,106.5,.6],[30.7,104,.7],[34.3,108.9,.5],[34.7,113.6,.7],[36.7,117,.7],[39.9,116.4,1],[39.1,117.2,.8],[41.8,123.4,.6],[45.8,126.5,.5],[37.6,127,1],[35.2,129,.7],[35.7,139.7,1],[34.7,135.5,1],[35.2,136.9,.8],[33.6,130.4,.6],[43,141.3,.5],[-33.9,151.2,.6],[-37.8,145,.6],[-27.5,153,.5],[-32,115.9,.4],[-34.9,138.6,.3],[-36.8,174.8,.3]];
