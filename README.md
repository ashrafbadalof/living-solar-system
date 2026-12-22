# Living solar system

An interactive 3D map of space that runs in the browser, on computers and phones: https://ashrafbadalof.github.io/living-solar-system/

**Solar system**
- Real positions for any date from 1000 to 9999
- Planets, moons, dwarf planets, asteroids, comets and spacecraft, each with facts to read
- Coming eclipses, conjunctions and missions, ready to visit
- A black hole that bends the light behind it

**Other systems**
- 4,871 real planetary systems with 6,481 planets, on a 3D map of the stars
- Fly into any of them: two suns, pulsars, disks of dust, lava worlds, and seven Earth-size planets around one small star
- Watch a planet cross its star at the published time, as seen from Earth, with the dip in starlight
- Search by name, or browse the nearest, the most like Earth, the records and the newest

**Galaxies**
- The Milky Way from outside, with its arms where radio telescopes measured them
- Andromeda, the Whirlpool, the Sombrero and more, at their real size, place and tilt
- 43,016 real galaxies on one map

The surfaces of planets around other stars are painted from their size and warmth, because no telescope can see them yet.

## Running and publishing

No build step: open `index.html` through any web server. When publishing a change, set the same new version in `version.txt` and at the top of `js/app.js`, so open pages update themselves.

## Where the data comes from

- Solar system: NASA's JPL Horizons and published orbital elements
- Planetary systems: this project has made use of the [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/), which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program (copy of 22 December 2026)
- Bright stars: the Hipparcos catalogue, new reduction (van Leeuwen, 2007)
- Galaxies: the 2MASS Redshift Survey (Huchra and others, 2012) and its galaxy groups (Tully, 2015)
- Arms of the Milky Way: Reid and others, 2019

Built with [Three.js](https://threejs.org).
