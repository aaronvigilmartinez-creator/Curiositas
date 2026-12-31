const ROM = "https://www.nasa.gov/news-release/nasa-releases-first-images-from-nancy-grace-roman-space-telescope/";

// Real NASA photographs. Every visit opens under a different one.
export const SKIES = [
{src:'carina',dim:.5,at:'the Carina Nebula',by:'Nancy Grace Roman Space Telescope',d:'A stretch of the Carina complex around a glowing bubble of gas called Gum 31.',c:'Image: NASA, STScI, Caltech/IPAC. Image processing: Joseph DePasquale (STScI), Alyssa Pagan (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI), Maxime Rizzo (NASA Goddard)',u:ROM},
{src:'orion',dim:.42,at:'the Orion Nebula',by:'Nancy Grace Roman Space Telescope',d:'A cloud where stars and planets are still being born.',c:'Image: NASA, STScI, Caltech/IPAC. Image processing: Joseph DePasquale (STScI), Robert Hurt (Caltech/IPAC), Alyssa Pagan (STScI), Dario Fadda (STScI), Maxime Rizzo (NASA Goddard)',u:ROM},
{src:'milky-way-core',dim:.56,at:'the center of the Milky Way',by:'Nancy Grace Roman Space Telescope',d:'From a mosaic of about 300 million stars. The dark branches are dust.',c:'Image: NASA, STScI, Caltech/IPAC. Image processing: Alyssa Pagan (STScI), Joseph DePasquale (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI), Maxime Rizzo (NASA Goddard)',u:ROM},
{src:'large-magellanic-cloud',dim:.62,at:'the Large Magellanic Cloud',by:'Nancy Grace Roman Space Telescope',d:'The crowded heart of a small galaxy that keeps the Milky Way company.',c:'Image: NASA, STScI, Caltech/IPAC. Image processing: Alyssa Pagan (STScI), Joseph DePasquale (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI), Maxime Rizzo (NASA Goddard)',u:ROM},
{src:'abell-3128',dim:.12,at:'the galaxy cluster Abell 3128',by:'Nancy Grace Roman Space Telescope',d:'Most of these points are whole galaxies. The cluster is about 800 million light-years away.',c:'Image: NASA, Caltech/IPAC, STScI. Image processing: Robert Hurt (Caltech/IPAC), Alyssa Pagan (STScI), Joseph DePasquale (STScI), Dario Fadda (STScI), Vihang Mehta (Caltech/IPAC), Maxime Rizzo (NASA-GSFC)',u:ROM},
{src:'horsehead',dim:.4,at:'the Horsehead Nebula',by:'James Webb Space Telescope',d:'The lit edge at the top of a cloud of gas and dust, about 1,300 light-years away.',c:'Credit: NASA, ESA, CSA, K. Misselt (University of Arizona), A. Abergel (IAS/University Paris-Saclay, CNRS)',u:'https://www.nasa.gov/image-detail/stsci-01hv4cg0eacm1mc07e10x19knx/'}];

const KEY = "curiositas-sky";
export const skyUrl = (sky) => `/exhibits/mona-loser/skies/${sky.src}.jpg`;

let here = null;
export const currentSky = () => here ?? SKIES[0];

export function pickSky() {
  let last = null;
  try { last = localStorage.getItem(KEY); } catch { /* storage may be off */ }
  const others = SKIES.filter((s) => s.src !== last);
  const sky = others[Math.floor(Math.random() * others.length)];
  try { localStorage.setItem(KEY, sky.src); } catch { /* storage may be off */ }
  here = sky;
  return sky;
}
