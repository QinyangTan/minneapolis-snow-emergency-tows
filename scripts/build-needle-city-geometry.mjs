// Builds static/3d/needle-city-geometry.json for the 3D needle view.
// Inputs are the simplified boundaries, water and label anchors already
// checked in for the standalone winter demo (demo/public/data). Counts are not
// copied: the page reads them at runtime from the verified data bundle.
// Usage: node scripts/build-needle-city-geometry.mjs
import fs from 'node:fs';

const read = (path) => JSON.parse(fs.readFileSync(new URL(`../${path}`, import.meta.url)));
const boundaries = read('demo/public/data/neighborhoods.geojson');
const water = read('demo/public/data/water.geojson');
const anchors = new Map(read('demo/public/data/snow-emergencies.json').events[0].neighborhoods.map((n) => [n.name, n.anchor]));
const names = new Set(read('static/data/neighborhoods.geojson').features.map((f) => f.properties.name));

// Local equirectangular projection centred on Minneapolis: 1 unit = 0.01° latitude (~1.1 km), north = +y.
const LON0 = -93.27, LAT0 = 44.98, K = 100, COS = Math.cos(LAT0 * Math.PI / 180);
const round = (v) => Math.round(v * 1000) / 1000;
const project = ([lon, lat]) => [round((lon - LON0) * COS * K), round((lat - LAT0) * K)];
const polygons = (g) => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates
  : g.type === 'GeometryCollection' ? g.geometries.flatMap(polygons) : [];
const shape = (g) => polygons(g).map((rings) => rings.map((ring) => ring.map(project)));

const neighborhoods = boundaries.features.map((f) => {
  const name = f.properties.name;
  if (!names.has(name)) throw new Error(`Boundary ${name} is not in static/data/neighborhoods.geojson`);
  if (!anchors.has(name)) throw new Error(`No label anchor for ${name}`);
  return { name, anchor: project(anchors.get(name)), polygons: shape(f.geometry) };
});
if (neighborhoods.length !== names.size) throw new Error(`Expected ${names.size} neighborhoods, got ${neighborhoods.length}`);

const output = {
  schemaVersion: 1,
  projection: { lon0: LON0, lat0: LAT0, unitsPerDegreeLat: K },
  source: 'demo/public/data (City of Minneapolis neighborhood and water boundaries, simplified)',
  neighborhoods,
  water: water.features.flatMap((f) => shape(f.geometry))
};
fs.mkdirSync(new URL('../static/3d/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../static/3d/needle-city-geometry.json', import.meta.url), JSON.stringify(output));
console.log(`Wrote ${neighborhoods.length} neighborhoods and ${output.water.length} water polygons.`);
