# Living solar system

An interactive 3D solar system that runs in the browser, on computers and phones.

- Real positions for any date from 1000 to 9999
- Planets, moons, dwarf planets, asteroids, comets and spacecraft, each with facts to read
- Coming eclipses, conjunctions and missions, ready to visit
- A black hole that bends the light behind it

No build step: open `index.html` through any web server. When publishing a change, set the same new version in `version.txt` and at the top of `js/app.js`, so open pages update themselves.

Positions come from NASA's JPL Horizons and published orbital elements. Built with [Three.js](https://threejs.org).
