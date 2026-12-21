// The longer read on each body.
// in:   layers from the centre outward [name, outer edge as a fraction of the radius, colour, what it is]
// air:  what the air is made of [gas, percent, colour]; airNote says how thick it is
// log:  exploration history [ISO date, what happened, optional spacecraft id to fly to]
// wow:  things worth telling a friend
// day:  length of one day in hours (sunrise to sunrise), yr: length of a year in Earth years

const GAS = { H2: '#e9b48a', He: '#f3dfa8', N2: '#6f9be0', O2: '#8fd0e8', CO2: '#d98a5a', CH4: '#6fc3b4', Ar: '#b79be0', other: '#8d8a84' };

const DEPTH = {
  sun: {
    in: [['Core', .25, '#fff3cf', 'Hydrogen fuses into helium at 15 million °C'], ['Radiative zone', .7, '#ffc861', 'Light takes tens of thousands of years or more to work its way through'], ['Convective zone', 1, '#f28a2e', 'Hot gas boils upward and sinks again']],
    air: [['Hydrogen', 73, GAS.H2], ['Helium', 25, GAS.He], ['Everything else', 2, GAS.other]], airNote: 'What the Sun is made of, by mass.', airTitle: 'Made of',
    log: [['1610-12-08', 'Thomas Harriot draws sunspots seen through a telescope'], ['1859-09-01', 'Richard Carrington sees the first recorded solar flare. The storm that follows makes telegraph lines spark'], ['1868-08-18', 'A strange yellow line in sunlight leads to the discovery of helium, before anyone finds it on Earth'], ['1995-12-02', 'SOHO launches and starts watching the Sun around the clock'], ['2018-08-12', 'Parker Solar Probe launches'], ['2021-04-28', 'Parker flies through the Sun’s outer air for the first time'], ['2024-12-24', 'Parker passes 6.1 million km above the surface, the closest ever', 'parker']],
    wow: ['A million Earths would fit inside.', 'The corona, its thin outer air, is over a million degrees, hundreds of times hotter than the surface below. Nobody is fully sure why.', 'The sunlight on your skin left the surface eight minutes ago, but its energy was made in the core many thousands of years earlier.'],
  },
  mercury: {
    in: [['Solid inner core', .41, '#f2d6a2', 'Iron and nickel'], ['Liquid outer core', .83, '#d99b55', 'Molten iron that drives a weak magnetic field'], ['Mantle and crust', 1, '#8b7a69', 'Rock only about 400 km thick']],
    airNote: 'No real air. A few atoms of oxygen, sodium and hydrogen are knocked loose by sunlight and drift away.',
    log: [['1974-03-29', 'Mariner 10 makes the first flyby'], ['2011-03-18', 'MESSENGER becomes the first spacecraft to orbit Mercury'], ['2012-11-29', 'MESSENGER’s team confirms water ice in craters that never see the Sun'], ['2015-04-30', 'MESSENGER runs out of fuel and crashes'], ['2018-10-20', 'BepiColombo launches from French Guiana'], ['2026-11-21', 'BepiColombo enters orbit. Science work is due to begin in April 2027']],
    wow: ['It turns three times for every two trips around the Sun, so one day lasts two of its years.', 'Ice survives in polar craters even though the equator reaches 430 °C.', 'The planet is shrinking as its core cools. It has lost several kilometres of radius.'],
    day: 4222.6, yr: .2408,
  },
  venus: {
    in: [['Iron core', .53, '#efb25e', 'Size is an estimate. No probe has measured it directly'], ['Rocky mantle', .99, '#b5683d', 'Hot rock, probably still feeding volcanoes'], ['Crust', 1, '#e8cf9c', 'Basalt, mostly younger than 700 million years']],
    air: [['Carbon dioxide', 96.5, GAS.CO2], ['Nitrogen', 3.5, GAS.N2]], airNote: 'Pressure at the ground is 92 times Earth’s, like being 900 m under the sea.',
    log: [['1962-12-14', 'Mariner 2 flies past: the first successful visit to another planet'], ['1970-12-15', 'Venera 7 lands and sends data for 23 minutes'], ['1975-10-22', 'Venera 9 returns the first picture from the surface of another planet'], ['1990-08-10', 'Magellan arrives and maps the ground by radar'], ['2015-12-07', 'Japan’s Akatsuki enters orbit, five years after its first try failed'], ['2023-03-15', 'Old Magellan images show a volcanic vent changing shape in 1991']],
    wow: ['It spins backwards, so the Sun rises in the west.', 'Its clouds circle the planet in about four days, far faster than the ground turns.', 'About 50 km up, the pressure and temperature are close to a warm day on Earth.'],
    day: 2802, yr: .6152,
  },
  earth: {
    in: [['Solid inner core', .19, '#fff0c4', 'Iron at about 5,200 °C, hot as the Sun’s surface'], ['Liquid outer core', .55, '#f4b04c', 'Flowing iron that makes the magnetic field'], ['Mantle', .995, '#b4512c', 'Rock that creeps a few centimetres a year'], ['Crust', 1, '#7db8f0', '5 to 70 km thick. Everything we know lives here']],
    air: [['Nitrogen', 78.1, GAS.N2], ['Oxygen', 20.9, GAS.O2], ['Argon and the rest', 1, GAS.Ar]], airNote: 'Carbon dioxide is only about 0.04%, but it helps keep the planet from freezing.',
    log: [['1957-10-04', 'Sputnik 1 becomes the first artificial satellite'], ['1961-04-12', 'Yuri Gagarin is the first person in space'], ['1968-12-24', 'Apollo 8 photographs Earthrise from the Moon'], ['1972-12-07', 'Apollo 17 takes the “Blue Marble” picture'], ['1990-02-14', 'Voyager 1 photographs Earth as a pale blue dot'], ['2000-11-02', 'The first crew moves into the International Space Station'], ['2021-12-25', 'The James Webb telescope launches', 'webb']],
    wow: ['You are moving around the Sun at about 30 km every second right now.', 'The Moon’s tides slow the planet’s spin. A day grows about two thousandths of a second longer each century.', 'It is the densest planet in the solar system.'],
    day: 24, yr: 1,
  },
  mars: {
    in: [['Liquid iron core', .5, '#e9a552', 'Measured by feeling marsquakes with the InSight lander'], ['Mantle', .985, '#a24a2a', 'Rock, much of it still warm'], ['Crust', 1, '#e8875a', 'About 24 to 72 km thick']],
    air: [['Carbon dioxide', 95, GAS.CO2], ['Nitrogen', 2.8, GAS.N2], ['Argon', 2, GAS.Ar], ['Other', .2, GAS.other]], airNote: 'So thin that liquid water quickly boils or freezes away.',
    log: [['1965-07-15', 'Mariner 4 sends back the first close pictures'], ['1971-11-14', 'Mariner 9 is the first spacecraft to orbit another planet'], ['1976-07-20', 'Viking 1 lands and looks for life'], ['1997-07-04', 'Pathfinder lands with Sojourner, the first Mars rover'], ['2004-01-25', 'Opportunity lands for a 90-day mission that lasts 14 years'], ['2012-08-06', 'Curiosity is lowered into Gale crater by a rocket crane'], ['2021-02-18', 'Perseverance lands in Jezero crater'], ['2021-04-19', 'Ingenuity makes the first powered flight on another planet'], ['2025-03-01', 'Europa Clipper swings past on its way to Jupiter', 'clipper']],
    wow: ['Olympus Mons is about 22 km high, two and a half times Everest.', 'Sunsets there are blue.', 'Ancient river valleys and lake beds show it once had running water.'],
    day: 24.66, yr: 1.8808,
  },
  jupiter: {
    in: [['Fuzzy core', .45, '#f5dfb4', 'Rock and ice dissolved into hydrogen, with no clear edge'], ['Metallic hydrogen', .82, '#b98256', 'Hydrogen squeezed until it conducts electricity like a metal'], ['Liquid and gas hydrogen', .99, '#d7a77c', 'No surface to land on. The gas just gets thicker'], ['Clouds', 1, '#efe4d0', 'Ammonia ice, only about 50 km deep']],
    air: [['Hydrogen', 90, GAS.H2], ['Helium', 10, GAS.He]], airNote: 'By volume. Traces of methane, ammonia and water colour the clouds.',
    log: [['1610-01-07', 'Galileo sees “stars” beside Jupiter that turn out to be its four big moons'], ['1973-12-04', 'Pioneer 10 makes the first flyby', 'pioneer10'], ['1979-03-05', 'Voyager 1 flies past and finds volcanoes on Io', 'voyager1'], ['1979-07-09', 'Voyager 2 follows', 'voyager2'], ['1994-07-16', 'Pieces of comet Shoemaker–Levy 9 start hitting the planet'], ['1995-12-07', 'Galileo enters orbit and drops a probe into the clouds'], ['2007-02-28', 'New Horizons picks up speed on its way to Pluto', 'horizons'], ['2016-07-05', 'Juno arrives to look under the clouds'], ['2030-04-11', 'Europa Clipper is due to arrive', 'clipper'], ['2031-07-21', 'Europe’s Juice is due to arrive', 'juice']],
    wow: ['It has the shortest day of any planet, under ten hours, so it bulges at the middle.', 'The Great Red Spot is shrinking. In the 1800s three Earths could fit across it. Today just over one can.', 'Its magnetic field is the largest thing in the solar system after the Sun’s own bubble. If it glowed, it would look bigger than the full Moon from here.'],
    day: 9.93, yr: 11.862,
  },
  saturn: {
    in: [['Fuzzy core', .6, '#f3e2b0', 'Rock, ice and hydrogen mixed together, found by watching ripples in the rings'], ['Metallic hydrogen', .75, '#b5925a', 'With helium raining down through it'], ['Liquid and gas hydrogen', .99, '#dcc288', 'Thins upward into the sky'], ['Clouds', 1, '#f7ebc8', 'Ammonia haze that softens the stripes']],
    air: [['Hydrogen', 96.3, GAS.H2], ['Helium', 3.3, GAS.He], ['Methane and the rest', .4, GAS.CH4]], airNote: 'By volume.',
    log: [['1610-07-25', 'Galileo sees the rings but takes them for two companions'], ['1655-03-25', 'Christiaan Huygens discovers Titan'], ['1979-09-01', 'Pioneer 11 makes the first flyby'], ['1980-11-12', 'Voyager 1 flies past and studies Titan', 'voyager1'], ['1981-08-26', 'Voyager 2 follows', 'voyager2'], ['2004-07-01', 'Cassini enters orbit for a 13-year stay'], ['2005-01-14', 'Huygens lands on Titan, the farthest landing ever made'], ['2017-09-15', 'Cassini dives into the planet to protect its moons from contamination']],
    wow: ['A six-sided jet stream twice as wide as Earth circles the north pole.', 'The rings are 280,000 km across but mostly about 10 m thick. A sheet of paper with the same proportions would be about 3 km across.', 'The rings may be only a few hundred million years old, though scientists still argue about it.'],
    day: 10.56, yr: 29.457,
  },
  uranus: {
    in: [['Rocky core', .2, '#d3a373', 'Probably smaller than Earth'], ['Hot, dense ices', .75, '#5f9fb0', 'Water, ammonia and methane in a hot slush'], ['Hydrogen and helium', 1, '#a9e3e6', 'Methane soaks up red light, leaving blue-green']],
    air: [['Hydrogen', 82.5, GAS.H2], ['Helium', 15.2, GAS.He], ['Methane', 2.3, GAS.CH4]], airNote: 'By volume.',
    log: [['1781-03-13', 'William Herschel discovers it, the first planet found with a telescope'], ['1977-03-10', 'The rings are found when they block a star’s light'], ['1986-01-24', 'Voyager 2 makes the only visit so far', 'voyager2'], ['2025-02-02', 'The James Webb telescope photographs a new moon about 10 km wide']],
    wow: ['It is tipped over so far that it rolls around the Sun like a ball.', 'It gives off far less heat of its own than the other giants. Nobody is sure why.', 'Its clouds contain hydrogen sulfide, the gas that makes rotten eggs smell.'],
    day: 17.24, yr: 84.02,
  },
  neptune: {
    in: [['Rocky core', .25, '#d3a373', 'About as heavy as Earth'], ['Hot, dense ices', .8, '#3f6fc0', 'Water, ammonia and methane under huge pressure'], ['Hydrogen and helium', 1, '#7ba6ff', 'Windy and cold, with methane clouds']],
    air: [['Hydrogen', 80, GAS.H2], ['Helium', 19, GAS.He], ['Methane', 1.5, GAS.CH4]], airNote: 'By volume.',
    log: [['1612-12-28', 'Galileo draws it but thinks it is a star'], ['1846-09-23', 'Johann Galle finds it within one degree of where Urbain Le Verrier’s sums said to look'], ['1989-08-25', 'Voyager 2 makes the only visit so far', 'voyager2'], ['2011-07-12', 'Neptune finishes its first full orbit since being discovered']],
    wow: ['It has finished only one trip around the Sun since we found it.', 'Deep inside, carbon may be squeezed into diamonds that fall like rain.', 'Sunlight there is 900 times dimmer than on Earth, about like a living room in the evening.'],
    day: 16.11, yr: 164.79,
  },
  pluto: {
    in: [['Rocky core', .7, '#9a7c62', 'About two thirds of its mass'], ['Water, perhaps liquid', .85, '#4f86b0', 'An ocean may still survive under the ice'], ['Ice shell', 1, '#e0c4a8', 'Water ice as hard as rock, dusted with frozen nitrogen']],
    air: [['Nitrogen', 99, GAS.N2], ['Methane', .5, GAS.CH4], ['Carbon monoxide', .5, GAS.other]], airNote: 'A hundred thousand times thinner than ours. It freezes and falls as frost when Pluto drifts far from the Sun.',
    log: [['1930-02-18', 'Clyde Tombaugh finds it by comparing photographs'], ['1978-06-22', 'Its big moon Charon is discovered'], ['2006-08-24', 'Astronomers reclassify it as a dwarf planet'], ['2015-07-14', 'New Horizons makes the first visit', 'horizons']],
    wow: ['An eleven-year-old girl, Venetia Burney, suggested the name.', 'It has not finished one orbit since it was discovered. That happens in 2178.', 'Its heart-shaped glacier is churning slowly and renews its surface every half million years or so.'],
    day: 153.3, yr: 247.94,
  },
  ceres: {
    in: [['Rocky interior', .9, '#8b7a69', 'Clay-like rock mixed with ice'], ['Salty, icy crust', 1, '#b9b3aa', 'About 40 km thick, with pockets of brine']],
    airNote: 'No lasting air, though a little water vapour has been seen leaking out.',
    log: [['1801-01-01', 'Giuseppe Piazzi discovers it on the first night of the century'], ['2006-08-24', 'It is promoted from asteroid to dwarf planet'], ['2015-03-06', 'Dawn becomes the first spacecraft to orbit a dwarf planet'], ['2018-11-01', 'Dawn runs out of fuel. It is still circling Ceres silently']],
    wow: ['It holds about a third of all the mass in the asteroid belt.', 'The bright spots in Occator crater are salt left behind by brine that seeped up from below.', 'It was called a planet for about half a century.'], day: 9.07, yr: 4.6,
  },
  haumea: {
    log: [['2004-12-28', 'It is spotted in pictures taken at Palomar and later claimed by two teams'], ['2008-09-17', 'It becomes the fifth named dwarf planet'], ['2017-01-21', 'It passes in front of a star, revealing a ring']],
    wow: ['It spins once every four hours, so fast that it is stretched into an egg shape.', 'It was the first object beyond Neptune found to have a ring.', 'Its two moons, Hiʻiaka and Namaka, are named after daughters of the Hawaiian goddess Haumea.'], day: 3.92, yr: 283,
  },
  makemake: {
    log: [['2005-03-31', 'A team led by Mike Brown discovers it, a few days after Easter'], ['2016-04-26', 'Hubble pictures reveal a small dark moon']],
    wow: ['It is named after the creator god of Rapa Nui, Easter Island.', 'Its surface is coated in frozen methane and tinted reddish-brown by sunlight.', 'It is the brightest object beyond Neptune after Pluto.'], day: 22.83, yr: 306,
  },
  eris: {
    log: [['2005-01-05', 'Mike Brown’s team finds it in pictures taken in 2003'], ['2005-09-10', 'Its moon Dysnomia is discovered'], ['2006-08-24', 'The argument it caused ends with Pluto losing its planet status'], ['2010-11-06', 'It passes in front of a star, which lets astronomers measure its size']],
    wow: ['It is slightly smaller than Pluto but about a quarter heavier.', 'It is named after the Greek goddess of strife, for good reason.', 'It is one of the most reflective objects in the solar system. Its air has frozen and fallen as frost.'], day: 379, yr: 559,
  },
  sedna: {
    log: [['2003-11-14', 'It is discovered from Palomar, the most distant object known at the time'], ['2076-07-15', 'It comes as close to the Sun as it ever gets']],
    wow: ['One trip around the Sun takes roughly 11,000 years. Last time it was this close, the ice age was ending.', 'It never comes near Neptune, so something else must have pulled it into this orbit. A passing star or an unseen planet are the main suspects.', 'It is one of the reddest objects known.'], day: 10.3, yr: 11400,
  },
  vesta: {
    in: [['Iron core', .42, '#d99b55', 'About 220 km across'], ['Mantle', .93, '#8a6f58', 'Rock that was once molten'], ['Crust', 1, '#cbbfae', 'Old lava flows']],
    airNote: 'No air.',
    log: [['1807-03-29', 'Heinrich Olbers discovers it'], ['2011-07-16', 'Dawn arrives and orbits for 14 months']],
    wow: ['A crater near its south pole is almost as wide as Vesta itself, with a central peak over 20 km high.', 'About one in twenty meteorites found on Earth are pieces of Vesta.', 'It is the only asteroid that can be seen without a telescope, just barely.'], day: 5.34, yr: 3.63,
  },
  bennu: {
    airNote: 'No air. Bits of gravel sometimes jump off its surface.',
    log: [['2018-12-03', 'OSIRIS-REx arrives'], ['2020-10-20', 'It touches the surface for a few seconds and grabs a sample'], ['2023-09-24', '122 grams of Bennu land in the Utah desert'], ['2025-01-29', 'Scientists report amino acids and salts from an ancient brine in the sample']],
    wow: ['It is a loose heap of rubble. The spacecraft’s arm sank in as if into a ball pit.', 'There is about a 1 in 2,700 chance that it hits Earth on 24 September 2182.', 'A schoolboy named it after an Egyptian bird god.'], day: 4.3, yr: 1.196,
  },
  apophis: {
    airNote: 'No air.',
    log: [['2004-06-19', 'It is discovered from Kitt Peak'], ['2004-12-27', 'Early sums give it a 2.7% chance of hitting Earth in 2029, the highest ever for a rock this size. New data soon rules that out'], ['2021-03-26', 'Radar rules out any impact for at least 100 years'], ['2029-04-13', 'It passes closer than our TV satellites', 'apophis']],
    wow: ['In April 2029 people in Europe, Africa and western Asia should be able to see it with the naked eye.', 'Something this big passes this close only about once in thousands of years.', 'Earth’s gravity will bend its path so much that its year grows from 324 to about 420 days.'], day: 30.6, yr: .886,
  },
  halley: {
    log: [['1066-03-26', 'It rounds the Sun and is later stitched into the Bayeux Tapestry'], ['1531-09-05', 'Peter Apian notices that its tail points away from the Sun'], ['1682-09-15', 'Edmond Halley sees it and works out that it returns'], ['1758-12-25', 'It comes back as Halley predicted, 16 years after his death'], ['1910-04-20', 'Earth passes through its tail a month later, and people buy “comet pills”'], ['1986-03-14', 'Europe’s Giotto flies within 600 km of the nucleus'], ['2023-12-09', 'It turns around at its farthest point and starts back'], ['2061-07-28', 'It returns'], ['2134-03-27', 'It returns again, and passes very close to Earth six weeks later']],
    wow: ['Two meteor showers each year, in May and October, are dust from this comet.', 'It has been recorded at every return since 240 BC.', 'Mark Twain was born when it came in 1835 and died when it came back in 1910.'], yr: 75.5,
  },
  halebopp: {
    log: [['1995-07-23', 'Alan Hale and Thomas Bopp find it on the same night'], ['1997-04-01', 'It rounds the Sun, bright enough to see from city centres']],
    wow: ['It was visible to the naked eye for 18 months, a record.', 'Its nucleus is about 60 km across, five times Halley’s.', 'It comes back around the year 4385.'], yr: 2388,
  },
  comet67p: {
    log: [['1969-09-11', 'Svetlana Gerasimenko photographs it, and Klim Churyumov spots it on the plate'], ['2014-08-06', 'Rosetta arrives and becomes the first spacecraft to orbit a comet'], ['2014-11-12', 'Philae bounces twice and makes the first landing on a comet'], ['2016-09-30', 'Rosetta ends its mission by landing too']],
    wow: ['It is two lumps stuck together, shaped like a rubber duck.', 'Rosetta found glycine there, one of the building blocks of proteins.', 'Its gravity is so weak that a jump would launch you into space.'], day: 12.4, yr: 6.43,
  },
  swifttuttle: {
    log: [['1862-07-16', 'Lewis Swift finds it, and Horace Tuttle three days later'], ['1992-09-26', 'It is found again, ten years later than expected'], ['2126-07-12', 'It rounds the Sun and may be as bright as Hale–Bopp was']],
    wow: ['The Perseid meteors each August are its dust hitting our air.', 'At 26 km across it is the largest object that comes back close to Earth again and again.', 'It passes Earth about three weeks after rounding the Sun in 2126, at a safe 23 million km.'], yr: 133.3,
  },
  moon: {
    in: [['Solid core', .14, '#f2d6a2', 'Iron'], ['Molten layers', .28, '#d98a45', 'Liquid iron, then partly melted rock'], ['Mantle', .975, '#7c756c', 'Cold rock'], ['Crust', 1, '#cfcac0', 'About 40 km thick, thicker on the far side']],
    airNote: 'No real air, so footprints can last for millions of years.',
    log: [['1959-09-13', 'Luna 2 is the first object from Earth to hit it'], ['1959-10-07', 'Luna 3 takes the first pictures of the far side'], ['1969-07-20', 'Apollo 11 lands with Neil Armstrong and Buzz Aldrin'], ['1972-12-14', 'Apollo 17 leaves. Nobody has walked there since'], ['2019-01-03', 'Chang’e 4 makes the first landing on the far side'], ['2023-08-23', 'India’s Chandrayaan-3 lands near the south pole'], ['2024-06-25', 'Chang’e 6 brings back the first rocks from the far side'], ['2026-04-06', 'Artemis II carries four people around it, the first since 1972 and the farthest anyone has been from Earth']],
    wow: ['It drifts 3.8 cm farther from us every year.', 'Because it is slowly leaving, total solar eclipses will end in about 600 million years.', 'Only twelve people have walked on it.'], day: 708.7,
  },
  phobos: { wow: ['From the ground on Mars it rises in the west and sets in the east, twice a day.', 'Its biggest crater, Stickney, is almost half as wide as the moon itself.'], log: [['1877-08-18', 'Asaph Hall discovers it, six days after Deimos']] },
  deimos: { wow: ['You could jump off it with a good run-up.', 'Its name means dread. Its brother Phobos is fear.'], log: [['1877-08-12', 'Asaph Hall discovers it']] },
  io: { in: [['Iron core', .5, '#e9a552', 'Iron and iron sulfide'], ['Hot mantle', .98, '#b5532a', 'Partly molten rock'], ['Crust', 1, '#f2dc6b', 'Sulfur and frozen lava']], wow: ['Its plumes rise up to 400 km high.', 'The solid ground rises and falls by up to 100 m with every orbit.'], log: [['1610-01-07', 'Galileo discovers it'], ['1979-03-08', 'Linda Morabito spots a volcanic plume in a Voyager 1 picture'], ['2023-12-30', 'Juno passes just 1,500 km above it']] },
  europa: { in: [['Iron core', .38, '#e9a552', 'Size estimated from gravity'], ['Rock', .93, '#94765d', 'A sea floor that may have hot springs'], ['Salty ocean', .985, '#3f78b8', '60 to 150 km deep'], ['Ice shell', 1, '#f2ece0', '15 to 25 km thick']], wow: ['It is the smoothest solid object known, with few hills over a few hundred metres.', 'If its ocean were gathered into a ball, the ball would be about 1,750 km wide.'], log: [['1610-01-08', 'Galileo tells it apart from Io'], ['1995-12-07', 'The Galileo spacecraft arrives and later finds signs of the ocean'], ['2030-04-11', 'Europa Clipper is due to arrive for about 50 flybys', 'clipper']] },
  ganymede: { in: [['Iron core', .27, '#e9a552', 'Molten, driving its own magnetic field'], ['Rock', .68, '#94765d', 'A rocky mantle'], ['Ice and ocean', .96, '#4f86b0', 'A salty sea trapped between layers of ice'], ['Ice crust', 1, '#cdbfae', 'About 100 km or more']], wow: ['It has its own auroras. Hubble used them to find its hidden ocean.', 'It is heavier than any other moon and wider than the planet Mercury.'], log: [['1610-01-07', 'Galileo discovers it'], ['1996-06-27', 'The Galileo spacecraft finds its magnetic field'], ['2034-12-15', 'Juice is due to enter orbit, the first ever around a moon other than ours', 'juice']] },
  callisto: { wow: ['It sits outside Jupiter’s worst radiation, so it has been suggested as a base for future crews.', 'Its Valhalla crater has rings that spread 1,900 km out from the centre.'], log: [['1610-01-07', 'Galileo discovers it']] },
  mimas: { wow: ['Its giant crater Herschel makes it look like the Death Star. The film came out three years before anyone saw it.', 'A young ocean may be hiding under its battered ice.'], log: [['1789-09-17', 'William Herschel discovers it'], ['1980-11-12', 'Voyager 1 reveals the giant crater', 'voyager1']] },
  enceladus: { in: [['Rocky core', .75, '#94765d', 'Porous and warm'], ['Ocean', .91, '#3f78b8', 'About 30 km deep all the way round'], ['Ice shell', 1, '#f1f6f8', 'About 20 km thick, thinner at the south pole']], wow: ['It reflects almost all the light that hits it, more than any other world.', 'Phosphorus was found in its spray in 2023, so every main ingredient for life has now been seen there.'], log: [['1789-08-28', 'William Herschel discovers it'], ['2005-07-14', 'Cassini finds the jets'], ['2015-10-28', 'Cassini flies through the spray 49 km up']] },
  tethys: { wow: ['A canyon called Ithaca Chasma runs three quarters of the way around it.', 'It is so light that it must be almost pure ice.'], log: [['1684-03-21', 'Giovanni Cassini discovers it']] },
  dione: { wow: ['The bright streaks on one side are ice cliffs hundreds of metres high.', 'It may have an ocean about 100 km down.'], log: [['1684-03-21', 'Giovanni Cassini discovers it on the same night as Tethys']] },
  rhea: { log: [['1672-12-23', 'Giovanni Cassini discovers it']], wow: ['It is about three quarters ice and one quarter rock.'] },
  titan: { in: [['Rocky core', .81, '#94765d', 'Rock and minerals soaked with water'], ['Ocean', .97, '#3f78b8', 'Salty water, though recent work suggests it could be more like slush'], ['Ice shell', 1, '#e5a950', 'Coated with sand made of frozen tar-like grains']], air: [['Nitrogen', 95, GAS.N2], ['Methane', 5, GAS.CH4]], airNote: 'One and a half times Earth’s pressure at the ground.', wow: ['The air is so thick and the gravity so weak that you could fly by flapping strapped-on wings.', 'It is the only other place known with rain, rivers and seas, though they are liquid methane.'], log: [['1655-03-25', 'Christiaan Huygens discovers it'], ['2005-01-14', 'The Huygens probe lands and works for over an hour'], ['2028-07-05', 'NASA’s Dragonfly is due to launch'], ['2034-12-01', 'Dragonfly, a car-sized drone, is due to land some time in 2034']] },
  iapetus: { log: [['1671-10-25', 'Giovanni Cassini discovers it, then finds that it vanishes on one side of Saturn']], wow: ['Dark dust from another moon, Phoebe, landed on one side and warmed it, driving the ice to the other.'] },
  miranda: { log: [['1948-02-16', 'Gerard Kuiper discovers it'], ['1986-01-24', 'Voyager 2 takes the only close pictures', 'voyager2']], wow: ['A stone dropped from the top of its tallest cliff would fall for about twelve minutes.'] },
  ariel: { log: [['1851-10-24', 'William Lassell discovers it']], wow: ['It may have had an ocean over 150 km deep in the past.'] },
  umbriel: { log: [['1851-10-24', 'William Lassell discovers it with Ariel']], wow: ['A bright ring near its top, inside a crater called Wunda, is still unexplained.'] },
  titania: { log: [['1787-01-11', 'William Herschel discovers it']], wow: ['It is named after the queen of the fairies in A Midsummer Night’s Dream.'] },
  oberon: { log: [['1787-01-11', 'William Herschel discovers it']], wow: ['It has at least one mountain about 11 km high, taller than Everest.'] },
  proteus: { log: [['1989-06-16', 'Voyager 2 discovers it', 'voyager2']], wow: ['It is about as big as a body can be before its own gravity pulls it into a ball.'] },
  triton: { in: [['Rock and metal', .7, '#94765d', 'About two thirds of its mass'], ['Ocean, perhaps', .85, '#3f78b8', 'Kept liquid by the pull of Neptune'], ['Ice crust', 1, '#eccfc4', 'Frozen nitrogen over water ice']], air: [['Nitrogen', 99.9, GAS.N2], ['Methane', .1, GAS.CH4]], airNote: 'About 70,000 times thinner than ours.', log: [['1846-10-10', 'William Lassell discovers it 17 days after Neptune'], ['1989-08-25', 'Voyager 2 sees its geysers', 'voyager2']], wow: ['It is slowly falling inward. In about 3.6 billion years Neptune will tear it into rings.', 'It was probably a dwarf planet like Pluto before Neptune caught it.'] },
  charon: { log: [['1978-06-22', 'James Christy spots it as a bump on pictures of Pluto'], ['2015-07-14', 'New Horizons maps it', 'horizons']], wow: ['The red cap at its north pole is made from gas that leaked from Pluto.', 'Seen from Pluto, it never rises or sets.'] },
};
