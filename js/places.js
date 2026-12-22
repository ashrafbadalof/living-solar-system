// What there is to say about places beyond the solar system. Numbers come from js/systems.js; this file adds the stories.

// name in the catalogue: blurb, worth knowing, extras
// p: words about single planets. disk: [inner AU, outer AU, colour, strength, rubble count]. look: overrides the painted surface
const FAMOUS = {
  'Proxima Centauri': { b: 'The closest star to the Sun, yet too faint to see without a telescope. Planet b weighs about as much as Earth and sits where water could be liquid.',
    w: ['Voyager 1 would need about 75,000 years to cover this distance, and it is not heading this way.', 'The star flares hard. In 2019 one flare made it 14,000 times brighter in ultraviolet light within seconds.', 'It belongs to the bright double star Alpha Centauri and circles it about once every 550,000 years.', 'Webb saw a possible giant planet beside Alpha Centauri A in 2024. It has not been confirmed.'],
    p: { b: 'The nearest known planet outside the solar system. It gets about two thirds of the sunlight Earth does, but also harsh flares. Nobody knows yet if it has air.' } },
  'Barnard’s Star': { b: 'The closest single star to the Sun. After decades of false alarms, four small planets were found here in 2024 and 2025. Each has about a third of Earth’s mass or less.',
    w: ['It crosses our sky faster than any other star: the width of the full Moon in about 175 years.', 'It is coming closer. Around the year 11,800 it will pass less than 4 light-years from us.', 'All four planets go round in less than a week, and all are too hot for liquid water.'] },
  'TRAPPIST-1': { b: 'A star hardly bigger than Jupiter with seven rocky planets, all about the size of Earth. The whole family would fit inside the orbit of Mercury several times over.',
    w: ['In the time planet h goes round twice, the others finish 3, 4, 6, 9, 15 and 24 laps. The match is almost perfect.', 'From one planet, the next one over can look bigger than the Moon does from Earth.', 'Webb found no thick air on planets b and c. For planet e the question is still open.', 'A star this small burns so slowly that it could shine for more than 10 trillion years.'],
    p: { e: 'The best match for Earth in this family: almost the same size, and just warm enough for water. Webb has ruled out a light, puffy atmosphere. Whether it has a thin one like ours is still being checked.', b: 'The innermost planet. Webb measured its day side at about 230 °C, which points to bare rock with no air to carry the heat away.' } },
  'Epsilon Eridani': { b: 'A young star that you can see with the naked eye, with a planet like Jupiter and wide belts of rubble.', disk: [35, 70, '#c9a37a', .55, 3000],
    w: ['In 1960 it was one of the first two stars ever searched for radio signals from someone else.', 'At well under a billion years old, it shows what our own system may have looked like when life began on Earth.'] },
  '55 Cancri': { b: 'Five planets around a star much like the Sun. The innermost is a lava world where a year lasts less than 18 hours.',
    w: ['A radio message was sent here from Earth in 2003. It arrives in 2044.', 'This was the first star found to have five planets.', 'You can just see the star with the naked eye on a very dark night.'],
    p: { e: 'A world of molten rock, about twice as wide as Earth. Webb found signs of a thick atmosphere, probably fed by gas bubbling out of the lava.' } },
  '51 Pegasi': { b: 'This is where it took off. In 1995 the first planet around a star like the Sun was found here.',
    w: ['Michel Mayor and Didier Queloz received the Nobel Prize in Physics for it in 2019.', 'Nobody expected a giant planet this close to its star. It showed that planets can move far from where they are born.'],
    p: { b: 'About half the mass of Jupiter, with a year of only four days. It was the first “hot Jupiter”.' } },
  'HD 189733': { b: 'Home of a deep blue giant with some of the wildest weather known.', look: { b: 'cobalt' },
    w: ['In 2013 it became the first planet outside the solar system to have its colour measured. It is a deep blue.', 'The blue does not come from water. It comes from hot, hazy air full of tiny glassy grains.'],
    p: { b: 'Winds blow at up to 8,700 km/h, and the rain may be molten glass flying sideways.' } },
  'HD 209458': { b: 'In 1999 a planet was seen crossing in front of its star for the first time, right here.',
    w: ['It was also the first planet beyond the solar system found to have air, in 2001.', 'The heat of the star blows at least 10,000 tonnes of gas off the planet every second.'],
    p: { b: 'Its nickname is Osiris. It is wider than Jupiter but lighter, because heat has puffed it up.' } },
  'Beta Pictoris': { b: 'Only about 23 million years old, and still wrapped in the dust its planets were made from. From Earth we see the disk edge-on.', disk: [16, 95, '#e8c79a', .95, 7000],
    w: ['The third planet was announced in July 2026, after hiding in old pictures for more than ten years.', 'Planet b was the first planet beyond our own whose spin was measured. It turns once in about 8 hours.', 'Comets fall toward this star so often that telescopes keep seeing their gas pass in front of it.'],
    p: { d: 'The newest member, found in 2026. It is about 100 times fainter than planet b.' } },
  'HR 8799': { b: 'Four giant planets that have been photographed directly. They are so young that they still glow from the heat of their birth.', disk: [110, 210, '#8fa6c9', .4, 3500],
    w: ['The first picture of several planets around another star was taken here in 2008.', 'Years of photographs have been joined into a short film in which you can watch the planets move.', 'Each of the four is several times heavier than Jupiter.'] },
  'PDS 70': { b: 'A star only a few million years old, with giant planets that are still growing inside a disk of gas and dust.', disk: [54, 130, '#ffb070', 1.7, 6000],
    w: ['Planet b was the first planet clearly pictured while still forming, in 2018.', 'Planet c has a dusty disk of its own. Moons may be forming in it.', 'A third planet, much closer in, turned up in data from the Gaia satellite in 2026.'] },
  'K2-18': { b: 'A red dwarf with one of the most argued-about planets of all: K2-18 b, in the zone where water could be liquid.',
    w: ['In 2023 and 2025 a team reported hints of a gas that on Earth is made by living things. Other teams checked the same data and found no solid evidence for it.', 'Webb did find methane in its air.'],
    p: { b: 'More than twice as wide as Earth. It could have an ocean under thick hydrogen air, or be a small cousin of Neptune with no surface at all.' } },
  'TOI-700': { b: 'A quiet red dwarf with two planets close to Earth’s size in or near the zone where water could be liquid.',
    w: ['Planet d was the first Earth-size planet in a life zone found by NASA’s TESS telescope.', 'The star is calm for a red dwarf, which gives any air on its planets a better chance.'] },
  'LHS 1140': { b: 'A small red star whose second planet may be covered by ice, with an open ocean on the side facing the star.', look: { b: 'eyeball' },
    p: { b: 'Its low density hints that a tenth or more of it could be water. For comparison, water makes up less than a thousandth of Earth.' }, w: ['Only 49 light-years away, it is one of the best places to look for air on a cool, small world.'] },
  'GJ 1214': { b: 'A dim red star with a planet that has been hiding under thick haze ever since we started looking.', look: { b: 'pale' },
    w: ['Worlds of this size, between Earth and Neptune, are the most common kind we know. The solar system has none.', 'Webb measured both its day side and its night side. It is about 280 °C by day and 165 °C by night.'] },
  'HD 110067': { b: 'Six planets that keep time like a clockwork. Each one is locked in step with the next.',
    w: ['While the outermost planet goes round once, the innermost goes round almost exactly six times.', 'The rhythm has probably not been disturbed since the planets formed, billions of years ago.', 'Two space telescopes worked together to solve this one. It was announced in 2023.'] },
  'Kepler-16': { b: 'A planet with two suns, like Tatooine in Star Wars. It was the first of its kind ever confirmed.',
    w: ['The two suns circle each other every 41 days, so every sunset looks different.', 'One sun is orange, the other small and red. You would have two shadows.'], p: { b: 'A cold giant the size of Saturn, circling both suns once every 229 days.' } },
  'Kepler-47': { b: 'Two suns with three planets. It was the first pair of stars found with a whole family around it.', w: ['The two suns eclipse each other every seven and a half days.', 'The middle planet was found last. Its path had to tilt a little before we could see it cross.'] },
  'Kepler-186': { b: 'Five small planets around a red dwarf. The outermost made headlines in 2014.', p: { f: 'The first planet about the size of Earth found in the life zone of another star. At noon it would be about as bright as an hour before sunset on Earth.' }, w: ['It is about 580 light-years away, too far to check its air with today’s telescopes.'] },
  'Kepler-90': { b: 'The only system we know with as many planets as ours: eight. Small ones are close in and giants farther out, just like at home.',
    w: ['Planet i was found in 2017 by a computer that had learned to spot planets in old data.', 'All eight are packed into about the distance between the Sun and Earth.'] },
  'Kepler-444': { b: 'Five small planets that are more than twice as old as Earth. They formed when the universe was young.', w: ['At about 11.2 billion years, these planets were already ancient when the Sun was born.', 'All five are smaller than Venus, and each goes round in less than ten days.'] },
  'Kepler-11': { b: 'Six planets packed so tightly that five of them are closer to their star than Mercury is to the Sun.', w: ['Their pull on each other shifts the timing of their crossings. That is how their weights were measured.'] },
  'WD 1856+534': { b: 'A giant planet that outlived its sun. The star is a white dwarf, the shrunken core of a star that died.', w: ['The planet is about seven times as wide as its star. When it passes in front, more than half of the light disappears.', 'The Sun will end as a white dwarf too, in about 8 billion years. This shows that a giant planet can survive that.'], p: { b: 'In 2025 the Webb telescope measured its warmth: about 87 °C below zero, the coldest light ever caught from a planet of another star.' } },
  'KELT-9': { b: 'A hot blue-white star with the hottest giant planet known.', w: ['Metals such as iron and titanium float in the planet’s air as gas.'], p: { b: 'Its day side reaches about 4,300 °C. That is hotter than most stars.' } },
  'WASP-12': { b: 'A star that is slowly eating its planet.', w: ['The planet is stretched into the shape of an egg by the star’s pull.', 'Its orbit is shrinking, and it could be gone in about 3 million years.', 'It is almost black: it swallows at least 94% of the light that hits it.'] },
  'WASP-76': { b: 'A star with a planet where it may rain iron.', w: ['On the day side, iron turns to vapour. Winds carry it to the cooler night side, where it may fall as drops of metal.'] },
  'TrES-2': { b: 'Home of the darkest planet known.', look: { b: 'coal' }, w: ['The planet reflects less than 1% of the light that hits it. That is blacker than coal.', 'It glows a very faint red, because it is so hot.'], p: { b: 'A gas giant blacker than coal. It turns less than 1% of its starlight back, and nobody is sure why.' } },
  'PSR B1257+12': { b: 'The first planets ever found outside the solar system, in 1992. They circle the remains of an exploded star.', w: ['The star is a pulsar: heavier than the Sun, only about 20 km wide, and spinning 161 times a second. It is slowed down here so that you can see it.', 'The planets probably formed from debris after the explosion.', 'They are named Draugr, Poltergeist and Phobetor, after spirits of the dead and of nightmares.'] },
  'HD 80606': { b: 'A giant planet on a path like a comet’s. It swings from almost as far out as Earth to closer than any planet we have.', w: ['As it races past the star, its air heats up from about 500 °C to 1,200 °C in six hours.', 'The shock sets off storms with winds faster than sound.'] },
  'Kepler-452': { b: 'A star much like the Sun, but older, with a planet whose year is 385 days long.', w: ['The signal is faint, and some astronomers are not certain that the planet is real.', 'The star is about 1.5 billion years older than the Sun.'], p: { b: 'About 60% wider than Earth. We do not know if it is rocky.' } },
  'SWEEPS-11': { b: 'One of the most distant planets known, deep in the crowded heart of our galaxy.', w: ['The light you see left it about 28,000 years ago, during the last ice age.', 'Hubble found it in 2006 by watching 180,000 stars for a week.'] },
  'AU Microscopii': { b: 'A red dwarf of about 20 million years, still surrounded by dust. It fires off strong flares almost every day.', disk: [28, 48, '#a9bfe6', .6, 3500], w: ['Ripples race outward through the dust at up to 10 km a second. Nobody is sure what makes them.'] },
};

// the smaller partner in pairs of suns that planets circle: temperature K, width and mass (Suns), days per lap, distance AU, eccentricity
const SECOND = {
  'Kepler-16': [3310, .226, .203, 41.079, .2243, .159], 'Kepler-34': [5867, 1.093, 1.021, 27.796, .2288, .521], 'Kepler-35': [5202, .786, .809, 20.734, .1762, .142], 'Kepler-38': [3330, .272, .249, 18.795, .1469, .103],
  'Kepler-47': [3357, .338, .342, 7.448, .0836, .023], 'Kepler-1647': [5770, .966, .968, 11.259, .1276, .16], 'TOI-1338': [3317, .309, .313, 14.609, .1321, .156], 'Kepler-453': [3226, .215, .194, 27.322, .1854, .052], 'PH1': [3560, .378, .408, 20, .1744, .212], 'Kepler-1661': [3585, .276, .262, 28.163, .187, .112],
};
const STAR_NAMES = ['Sirius', 'Canopus', 'Alpha Centauri', 'Arcturus', 'Vega', 'Capella', 'Rigel', 'Procyon', 'Betelgeuse', 'Achernar', 'Hadar', 'Altair', 'Acrux', 'Aldebaran', 'Antares', 'Spica', 'Pollux', 'Fomalhaut', 'Deneb', 'Mimosa', 'Regulus', 'Castor', 'Bellatrix', 'Polaris', 'Alnilam', 'Algol', 'Pleiades', 'Mizar', 'Dubhe', 'Alpheratz'];   // the first stars in data/stars.bin
const CONST = { And: 'Andromeda', Ant: 'Antlia', Aps: 'Apus', Aqr: 'Aquarius', Aql: 'Aquila', Ara: 'Ara', Ari: 'Aries', Aur: 'Auriga', Boo: 'Boötes', Cae: 'Caelum', Cam: 'Camelopardalis', Cnc: 'Cancer', CVn: 'Canes Venatici', CMa: 'Canis Major', CMi: 'Canis Minor', Cap: 'Capricornus', Car: 'Carina', Cas: 'Cassiopeia', Cen: 'Centaurus', Cep: 'Cepheus', Cet: 'Cetus', Cha: 'Chamaeleon', Cir: 'Circinus', Col: 'Columba', Com: 'Coma Berenices', CrA: 'Corona Australis', CrB: 'Corona Borealis', Crv: 'Corvus', Crt: 'Crater', Cru: 'Crux', Cyg: 'Cygnus', Del: 'Delphinus', Dor: 'Dorado', Dra: 'Draco', Equ: 'Equuleus', Eri: 'Eridanus', For: 'Fornax', Gem: 'Gemini', Gru: 'Grus', Her: 'Hercules', Hor: 'Horologium', Hya: 'Hydra', Hyi: 'Hydrus', Ind: 'Indus', Lac: 'Lacerta', Leo: 'Leo', LMi: 'Leo Minor', Lep: 'Lepus', Lib: 'Libra', Lup: 'Lupus', Lyn: 'Lynx', Lyr: 'Lyra', Men: 'Mensa', Mic: 'Microscopium', Mon: 'Monoceros', Mus: 'Musca', Nor: 'Norma', Oct: 'Octans', Oph: 'Ophiuchus', Ori: 'Orion', Pav: 'Pavo', Peg: 'Pegasus', Per: 'Perseus', Phe: 'Phoenix', Pic: 'Pictor', Psc: 'Pisces', PsA: 'Piscis Austrinus', Pup: 'Puppis', Pyx: 'Pyxis', Ret: 'Reticulum', Sge: 'Sagitta', Sgr: 'Sagittarius', Sco: 'Scorpius', Scl: 'Sculptor', Sct: 'Scutum', Ser: 'Serpens', Sex: 'Sextans', Tau: 'Taurus', Tel: 'Telescopium', Tri: 'Triangulum', TrA: 'Triangulum Australe', Tuc: 'Tucana', UMa: 'Ursa Major', UMi: 'Ursa Minor', Vel: 'Vela', Vir: 'Virgo', Vol: 'Volans', Vul: 'Vulpecula' };
const FOUND_BY = { T: 'It dimmed its star when it passed in front', R: 'Its pull makes the star wobble', L: 'Its gravity bent the light of a star behind it', I: 'Photographed directly', V: 'It disturbs the timing of another planet', A: 'It makes the star sway in the sky', E: 'It shifts the timing of eclipses between two stars', B: 'The star’s brightness changes as it goes round', P: 'It shifts the timing of radio pulses', U: 'It shifts the timing of the star’s pulsing', K: 'It stirs the gas around the star' };

// ---------- galaxies ----------
// ly: distance. at: RA, Dec. R: radius in light-years. tilt: inclination, position angle, which side is near
// tex: the painted face (see GAL_PAINT). vol: disk light, disk half-thickness, heart light, heart size, heart flattening, heart fall-off, heart reach, dust, graininess
const GALAXIES = [
  { id: 'milky-way', name: 'Milky Way', c: '#ffdfae', ly: 26700, at: [266.405, -28.936], R: 52000, mw: 1, kind: 'Barred spiral galaxy, our home', con: 'Sgr',
    b: 'Our home galaxy: a barred spiral about 100,000 light-years wide with 100 to 400 billion stars. The Sun lies about halfway out from the centre.',
    f: [['Width', 'about 100,000 light-years'], ['Stars', '100 to 400 billion'], ['Age', 'about 13 billion years'], ['Black hole at the centre', '4.3 million Suns'], ['From the Sun to the centre', '26,700 light-years']],
    w: ['One lap around the centre takes the Sun about 230 million years. The last time we were here, the first dinosaurs were appearing.', 'Nobody has ever seen it from outside. Its shape was worked out from where we stand, by measuring distances to thousands of stars and gas clouds.', 'Almost all the planets we know of lie in our own small corner. The rest of the disk is waiting to be explored.'],
    tex: { seed: 2, n: 1, pitch: 12, rd: .30, in: .1, yg: 1.9, hi: 1.5, du: 1.5, bar: .29, barA: 207, w: .06 }, vol: { disk: .46, h: .010, bulge: 1.5, rc: .042, q: .62, sl: 1.35, cut: .62, dust: 1.25, grain: .9 } },
  { id: 'lmc', name: 'Large Magellanic Cloud', c: '#a9c6ff', ly: 163000, at: [80.894, -69.756], R: 16000, inc: 34, pa: 130, near: 1, kind: 'Small irregular galaxy', con: 'Dor',
    b: 'A small galaxy that keeps the Milky Way company. From the southern half of the Earth you can see it with the naked eye, like a torn-off piece of the Milky Way.',
    f: [['Width', 'about 32,000 light-years'], ['Stars', 'about 20 billion'], ['Moves around', 'the Milky Way']],
    w: ['Its Tarantula Nebula makes stars faster than any other place nearby. If it were as close as the Orion Nebula, it would cast shadows on Earth.', 'In 1987 a star exploded here. It was the brightest supernova in almost 400 years.'],
    tex: { seed: 11, n: 1, pitch: 26, rd: .42, in: .05, yg: 1.5, hi: 3, du: .55, bar: .42, barA: 20, w: .2, mess: .82 }, vol: { disk: .34, h: .05, bulge: .10, rc: .16, q: .5, sl: 1.5, cut: .8, dust: .5, grain: 1 } },
  { id: 'smc', name: 'Small Magellanic Cloud', c: '#9fbcff', ly: 200000, at: [13.158, -72.8], R: 9500, inc: 60, pa: 45, near: 1, kind: 'Dwarf irregular galaxy', con: 'Tuc',
    b: 'A dwarf galaxy that is being pulled out of shape by its bigger neighbours.', f: [['Width', 'about 19,000 light-years'], ['Stars', 'about 3 billion']],
    w: ['Henrietta Leavitt studied pulsing stars here and published in 1912 how to use them to measure distances in space. That is how we learned how big the universe is.'],
    tex: { seed: 23, n: 0, pitch: 20, rd: .4, in: .05, yg: 1.5, hi: 2, du: .4, w: .2, mess: 1 }, vol: { disk: .3, h: .12, bulge: .14, rc: .22, q: .7, sl: 1.5, cut: .85, dust: .4, grain: 1 } },
  { id: 'andromeda', name: 'Andromeda', c: '#ffd9a8', ly: 2500000, at: [10.685, 41.269], R: 76000, inc: 77, pa: 38, near: 1, kind: 'Spiral galaxy', con: 'And', far: 'M31',
    b: 'The nearest big galaxy, and the most distant thing most people can see with the naked eye. The light you see left it 2.5 million years ago.',
    f: [['Width', 'over 150,000 light-years'], ['Stars', 'about 1 trillion'], ['Black hole at the centre', 'about 100 million Suns'], ['Coming toward us at', 'about 110 km/s']],
    w: ['Will it hit us? A study in 2025 put the chance that it merges with the Milky Way in the next 10 billion years at about one in two.', 'In our sky it is six times as wide as the full Moon. Most of it is too faint to notice.', 'In the 1920s Edwin Hubble measured its distance and showed that there are galaxies beyond our own.'],
    tex: { seed: 5, n: 2, pitch: 8, rd: .27, in: .22, yg: 1.25, hi: 1.2, du: 1.9, w: .055, fl: .35, ring: [[.46, .055, .95, .8], [.68, .05, .45, .4]] }, vol: { disk: .42, h: .010, bulge: 1.25, rc: .055, q: .72, sl: 1.3, cut: .7, dust: 1.35, grain: .8 } },
  { id: 'triangulum', name: 'Triangulum', c: '#b8ccff', ly: 2730000, at: [23.462, 30.66], R: 30000, inc: 54, pa: 23, near: -1, kind: 'Spiral galaxy', con: 'Tri', far: 'M33',
    b: 'The third-biggest galaxy in our neighbourhood, after Andromeda and the Milky Way. Its loose arms are full of newborn stars.', f: [['Width', 'about 60,000 light-years'], ['Stars', 'about 40 billion']],
    w: ['One cloud of glowing gas here, NGC 604, is nearly 1,500 light-years across.', 'It has no big black hole at its centre, as far as anyone can tell.'],
    tex: { seed: 8, n: 2, pitch: 24, rd: .34, in: .05, yg: 1.9, hi: 2.6, du: .7, w: .1, fl: .62 }, vol: { disk: .36, h: .016, bulge: .22, rc: .03, q: .8, sl: 1.4, cut: .4, dust: .7, grain: 1 } },
  { id: 'bode', name: 'Bode’s Galaxy', c: '#ffe2b8', ly: 12000000, at: [148.888, 69.065], R: 46000, inc: 59, pa: 157, near: 1, kind: 'Spiral galaxy', con: 'UMa', far: 'M81',
    b: 'A textbook spiral, bright enough for a small telescope or good binoculars.', f: [['Width', 'about 90,000 light-years'], ['Stars', 'about 250 billion'], ['Black hole at the centre', '70 million Suns']],
    w: ['Close meetings with its neighbours have squeezed its gas into two clean arms full of young stars.', 'It was found in 1774 by the German astronomer Johann Bode.'],
    tex: { seed: 14, n: 2, pitch: 14, rd: .27, in: .3, yg: 2.2, hi: 1.7, du: 1.1, w: .05, fl: .12 }, vol: { disk: .4, h: .010, bulge: 1.35, rc: .06, q: .75, sl: 1.3, cut: .7, dust: 1, grain: .8 } },
  { id: 'centaurus-a', name: 'Centaurus A', c: '#ffcf9a', ly: 12000000, at: [201.365, -43.019], R: 40000, inc: 78, pa: 122, near: 1, kind: 'Galaxy with a swallowed neighbour', con: 'Cen', far: 'NGC 5128', jet: [.75, .05, .22],
    b: 'A big round galaxy with a dark belt of dust across its middle. The belt is what remains of a spiral galaxy it swallowed.', f: [['Width', 'about 60,000 light-years'], ['Black hole at the centre', '55 million Suns']],
    w: ['Its black hole shoots out jets that have blown up huge clouds of radio glow. In our sky those clouds are about 16 times as wide as the full Moon.', 'The jets are drawn here in visible colours. Your eyes would not see them.'],
    tex: { seed: 17, n: 0, rd: .3, in: .02, yg: .5, hi: 1.3, du: 3, w: .2, ring: [[.30, .17, .6, 1.6]] }, vol: { disk: .16, h: .022, bulge: 1.05, rc: .11, q: .92, sl: 1.12, cut: 1, dust: 2.4, grain: 1 } },
  { id: 'pinwheel', name: 'Pinwheel Galaxy', c: '#c3d3ff', ly: 21000000, at: [210.802, 54.349], R: 85000, inc: 18, pa: 39, near: 1, kind: 'Spiral galaxy, seen from above', con: 'UMa', far: 'M101',
    b: 'A giant spiral that happens to face us. It is almost twice as wide as the Milky Way.', f: [['Width', 'about 170,000 light-years'], ['Stars', 'about 1 trillion']],
    w: ['In May 2023 a Japanese amateur astronomer spotted a star exploding here. For weeks it could be seen with a small telescope.', 'It is lopsided, because smaller galaxies tugged at it as they passed.'],
    tex: { seed: 31, n: 4, pitch: 21, rd: .30, in: .07, yg: 2.1, hi: 2.6, du: .8, w: .055, fl: .42 }, vol: { disk: .36, h: .010, bulge: .5, rc: .03, q: .8, sl: 1.35, cut: .45, dust: .8, grain: 1 } },
  { id: 'sombrero', name: 'Sombrero Galaxy', c: '#ffe6c2', ly: 28000000, at: [189.998, -11.623], R: 25000, inc: 84, pa: 90, near: 1, kind: 'Spiral galaxy, seen from the side', con: 'Vir', far: 'M104',
    b: 'Seen almost from the side, with a glowing heart and a sharp ring of dust. It looks like a wide-brimmed hat.', f: [['Width', 'about 50,000 light-years'], ['Black hole at the centre', 'about 1 billion Suns']],
    w: ['About 2,000 ball-shaped star clusters swarm around it. The Milky Way has about 150.', 'In 1912 its light showed that it was racing away from us. That was an early clue that the universe is growing.'],
    tex: { seed: 19, n: 0, rd: .42, in: .5, yg: .35, hi: .4, du: 3.0, w: .2, ring: [[.80, .055, .5, 2.2], [.62, .06, .3, .3]] }, vol: { disk: .34, h: .009, bulge: 1.25, rc: .11, q: .62, sl: 1.12, cut: 1, dust: 1.9, grain: .5 } },
  { id: 'whirlpool', name: 'Whirlpool Galaxy', c: '#ffc7d2', ly: 31000000, at: [202.47, 47.195], R: 38000, inc: 21, pa: 173, near: 1, kind: 'Spiral galaxy with a small companion', con: 'CVn', far: 'M51', mate: [-.98, -.06, -.22, .24],
    b: 'Two grand arms winding out from the centre, with a small galaxy passing by at the end of one of them.', f: [['Width', 'about 77,000 light-years'], ['Stars', 'more than 100 billion'], ['Companion', 'NGC 5195']],
    w: ['In 1845 Lord Rosse saw its spiral shape through his giant telescope in Ireland. It was the first galaxy known to have arms.', 'The pull of the companion keeps the arms sharp and full of newborn stars.'],
    tex: { seed: 41, n: 2, pitch: 19, ph: .2, rd: .36, in: .07, yg: 2.3, hi: 3.1, du: 1.5, w: .058, fl: .08 }, vol: { disk: .38, h: .010, bulge: .8, rc: .035, q: .8, sl: 1.35, cut: .5, dust: 1.2, grain: 1 } },
  { id: 'm87', name: 'M87', c: '#ffd7a3', ly: 53500000, at: [187.706, 12.391], R: 120000, inc: 20, pa: 0, near: 1, kind: 'Giant elliptical galaxy', con: 'Vir', far: 'Virgo A', jet: [.30, .012, 1.5],
    b: 'A giant ball of trillions of old stars at the centre of the Virgo Cluster. Its black hole was the first ever to be photographed.', f: [['Stars', 'several trillion'], ['Black hole at the centre', '6.5 billion Suns'], ['Star clusters around it', 'about 12,000']],
    w: ['The picture of its black hole was published in April 2019. Eight observatories around the world had worked together as one telescope the size of Earth.', 'The black hole is wider than our whole solar system out to Pluto.', 'A jet of glowing gas shoots thousands of light-years out of its centre, at almost the speed of light. It is drawn larger here.'],
    vol: { disk: 0, h: .05, bulge: .95, rc: .055, q: .93, sl: 1.02, cut: 1, dust: 0, grain: 0 } },
  { id: 'ngc-1300', name: 'NGC 1300', c: '#cfdcff', ly: 69000000, at: [49.921, -19.411], R: 55000, inc: 38, pa: 106, near: 1, kind: 'Barred spiral galaxy', con: 'Eri',
    b: 'A straight bar of stars with an arm trailing from each end. Seen from outside, the Milky Way may look a little like this.', f: [['Width', 'about 110,000 light-years'], ['Bar', 'about half as long as the galaxy is wide']],
    w: ['Bars work like funnels: they carry gas toward the centre, where it makes new stars.', 'About two thirds of all spiral galaxies have a bar.'],
    tex: { seed: 47, n: 2, pitch: 15, ph: 2.9, rd: .36, in: .44, yg: 2.1, hi: 1.8, du: 1.1, bar: .46, barA: 0, w: .05, fl: .12 }, vol: { disk: .4, h: .010, bulge: .85, rc: .035, q: .8, sl: 1.35, cut: .5, dust: 1, grain: .9 } },
  { id: 'cartwheel', name: 'Cartwheel Galaxy', c: '#ffb9a8', ly: 500000000, at: [9.42, -33.71], R: 75000, inc: 41, pa: 130, near: 1, kind: 'Ring galaxy', con: 'Scl',
    b: 'A smaller galaxy crashed straight through the middle of this one. The ring is a wave of newborn stars that is still spreading, like a ripple in a pond.', f: [['Width', 'about 150,000 light-years'], ['The crash happened', 'about 400 million years ago']],
    w: ['It was probably a normal spiral, like the Milky Way, before the crash. The spokes are new arms that are starting to grow.', 'Webb photographed it in 2022 and saw through the dust to single star-forming regions.'],
    tex: { seed: 53, n: 7, pitch: 38, rd: .5, in: .24, yg: 1.0, hi: 3.2, du: .7, w: .022, fl: .2, ring: [[.84, .050, 1.9, .5], [.21, .05, 1.0, .8]] }, vol: { disk: .4, h: .012, bulge: .55, rc: .045, q: .7, sl: 1.35, cut: .4, dust: .8, grain: 1 } },
  { id: 'hoag', name: 'Hoag’s Object', c: '#bcd0ff', ly: 600000000, at: [229.306, 21.585], R: 62000, inc: 16, pa: 40, near: 1, kind: 'Ring galaxy', con: 'Ser',
    b: 'An almost perfect ring of young blue stars around a ball of old yellow ones, with nearly nothing in between. Nobody knows for sure how it came to be.', f: [['Width', 'about 120,000 light-years'], ['Gap', 'nearly empty']],
    w: ['Look through the gap in the real photograph and you can see another ring galaxy, far behind it.', 'It was found in 1950 by Arthur Hoag. At first he thought it might be a glowing shell of gas around a star.'],
    tex: { seed: 61, n: 1, pitch: 9, rd: .55, in: .58, yg: 2.0, hi: .9, du: .35, w: .03, fl: .3, gap: [.17, .70], ring: [[.78, .085, 1.5, .2]] }, vol: { disk: .40, h: .012, bulge: 1.25, rc: .055, q: .95, sl: 1.5, cut: .42, dust: .5, grain: 1 } },
  { id: 'ic-1101', name: 'IC 1101', c: '#ffcf94', ly: 1045000000, at: [227.733, 5.745], R: 850000, inc: 40, pa: 25, near: 1, kind: 'Supergiant elliptical galaxy', con: 'Vir',
    b: 'The largest galaxy known. Measured in 2026, it reaches about 1.7 million light-years across, some 17 times as wide as the Milky Way.', f: [['Width', 'about 1.7 million light-years'], ['Home', 'the galaxy cluster Abell 2029']],
    w: ['If it stood in place of the Milky Way, its outer stars would reach a good part of the way to Andromeda.', 'It grew by swallowing other galaxies, and it has not stopped.', 'Sizes given for it differ a lot, because its glow fades so slowly that it is hard to say where it ends.'],
    vol: { disk: 0, h: .05, bulge: .9, rc: .05, q: .58, sl: .95, cut: 1, dust: 0, grain: 0 } },
];
// where galaxies gather: galactic longitude and latitude, distance in millions of light-years, how far back to stand
const CLUSTERS = [
  { id: 'virgo-cluster', name: 'Virgo Cluster', l: 283.8, b: 74.3, mly: 53.5, d: 26, t: 'The nearest big city of galaxies, with more than 1,000 members. Its pull slows us down as space grows.', w: ['The Milky Way belongs to a small group on the outskirts of this cluster.'] },
  { id: 'coma-cluster', name: 'Coma Cluster', l: 58.1, b: 88, mly: 327, d: 60, t: 'More than 1,000 galaxies packed together, most of them old and yellow.', w: ['In 1933 Fritz Zwicky saw that these galaxies move too fast to stay together. Something unseen had to be holding them. That was the first hint of dark matter.'] },
  { id: 'perseus-cluster', name: 'Perseus Cluster', l: 150.4, b: -13.4, mly: 236, d: 60, t: 'One of the heaviest things in our part of the universe, filled with gas at tens of millions of degrees.', w: ['Its central black hole sends sound waves through the gas. The note is a B flat, 57 octaves below middle C.'] },
  { id: 'great-attractor', name: 'Great Attractor', l: 325.1, b: -7.3, mly: 229, d: 80, t: 'The Milky Way and all its neighbours are falling this way, pulled by a huge gathering of galaxies.', w: ['It is hard to study, because it hides behind the dust of our own galaxy.'] },
  { id: 'shapley', name: 'Shapley Supercluster', l: 312.2, b: 30.4, mly: 680, d: 150, t: 'The biggest crowd of galaxies in the nearby universe.', w: ['More than 25 clusters are gathering here.'] },
];

// ---------- sorting planets into kinds, from size and warmth ----------
const EARTH_M = 317.83;   // Earths in a Jupiter
const zoneOf = (T, L) => { if (!L) return null; const t = clamp(T || 5780, 2600, 7200) - 5780, a = 1.107 + 1.332e-4 * t + 1.58e-8 * t * t - 8.308e-12 * t ** 3 - 1.931e-15 * t ** 4, b = .356 + 6.171e-5 * t + 1.698e-9 * t * t - 3.198e-12 * t ** 3 - 5.575e-16 * t ** 4; return [Math.sqrt(L / a), Math.sqrt(L / b)]; };   // Kopparapu and others, 2013 and 2014
function starKind(s) {
  if (/^PSR|^M62H/.test(s.name)) return 'Pulsar'; const T = s.T, R = s.R; if (/^D[A-Z]/.test(s.type) || R && R < .05) return 'White dwarf';
  if (!T) return 'Star'; if (R > 10) return T < 4900 ? 'Red giant star' : 'Giant star'; if (R > 2.6 && T < 6000) return 'Swollen, ageing star'; if (T > 20000) return 'Very hot, stripped star';
  if (T < 2400 && s.M < .08) return 'Brown dwarf'; return T < 3900 ? 'Red dwarf star' : T < 5250 ? 'Orange star' : T < 6050 ? 'Yellow star, like the Sun' : T < 7400 ? 'White-yellow star' : 'Hot white star';
}
function kindOf(p) {
  const R = p.R, T = p.T, m = p.M || 0;
  if (m > 13 * EARTH_M) return { k: 'huge', n: 'Between a giant planet and a star' };
  if (R < 1.7 || R < 2 && T > 1400) { const w = p.zone || !T ? '' : T > 330 ? 'hot ' : T > 200 ? 'cool ' : 'frozen '; return T > 1000 ? { k: 'lava', n: 'Lava world' } : { k: 'rock', n: cap1st((R < .8 ? `small ${w}world` : R < 1.25 ? `${w}world the size of Earth` : `${w}super-Earth`) + (p.zone ? ' in the life zone' : '')) }; }
  if (R < 3.6) return { k: 'mini', n: p.zone ? 'Sub-Neptune in the life zone' : T > 700 ? 'Hot sub-Neptune' : 'Sub-Neptune' };
  if (R < 7) return { k: 'nep', n: T > 700 ? 'Hot Neptune' : 'Neptune-size world' };
  if (p.glow) return { k: 'young', n: 'Young giant, still glowing' };
  return { k: 'giant', n: T > 1000 ? 'Hot Jupiter' : T > 450 ? 'Warm giant' : p.zone ? 'Giant in the life zone' : T && T < 170 ? 'Cold giant' : 'Giant planet' };
}
const aboutKind = { lava: 'Close enough to its star for rock to melt. It probably always turns the same side to the star, where a sea of lava glows.', mini: 'Bigger than Earth and smaller than Neptune. This is the most common kind of planet we know, and the solar system has none. It probably has a deep, thick atmosphere.', nep: 'A world about the size of Neptune, with a thick atmosphere of hydrogen and helium over ice and rock.', huge: 'So heavy that it is hard to say whether it is a planet or a star that never lit up.', young: 'A newborn giant. It still glows from the heat of its birth, and that is why telescopes can photograph it.' };
function planetWords(s, p) {
  const f = (FAMOUS[s.name] || {}).p; if (f && f[p.l]) return f[p.l]; const k = p.kind.k, T = p.T; if (aboutKind[k]) return aboutKind[k];
  if (k === 'giant') return T > 1000 ? 'A gas giant that nearly touches its star. One side always faces the heat. Its winds carry that heat around to the night side.' : p.zone ? 'A gas giant at a distance where water could be liquid. It has no ground to stand on, but a large moon of such a planet might.' : T > 450 ? 'A gas giant on a warm orbit, with clouds that may be made of salts instead of water.' : 'A gas giant far from its star, perhaps with cloud bands like Jupiter’s.';
  return p.zone ? 'Small enough to be rocky, and at the right distance for liquid water if it has air. Nobody knows yet whether it does.' : T > 330 ? 'Probably rocky, and too hot for liquid water.' : T > 200 ? 'Probably rocky, and on the chilly side. Water would be liquid only under a thick blanket of air.' : 'Probably rocky and deeply frozen.';
}
const wordNum = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] || n;
function systemWords(s) {
  const f = FAMOUS[s.name]; if (f) return f.b; const n = s.planets.length, k = starKind(s), w = s.R ? s.R >= .95 && s.R <= 1.05 ? ', about as wide as the Sun' : s.R > 1 ? `, ${s.R < 10 ? s.R.toFixed(1) : Math.round(s.R)} times as wide as the Sun` : s.R < .05 ? '' : `, ${Math.round(s.R * 100)}% as wide as the Sun` : '';
  const z = s.planets.filter(p => p.zone), a = /^[AEIOU]/.test(k) ? 'An' : 'A'; return `${a} ${k[0].toLowerCase() + k.slice(1)}${w}, with ${wordNum(n)} known planet${n > 1 ? 's' : ''}.${z.length ? ` ${z.length === n && n > 1 ? 'All of them lie' : z.length > 1 ? cap1st(wordNum(z.length)) + ' of them lie' : n > 1 ? 'One of them lies' : 'It lies'} where water could be liquid.` : ''}`;
}
const cap1st = s => s[0].toUpperCase() + s.slice(1);
