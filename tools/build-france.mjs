// run with: node tools/build-france.mjs  (needs network, takes about a minute; the output is committed)
// Writes data/france-map.json: the French departments and regions, already projected, with the
// overseas departments moved next to the mainland and an enlarged copy of Paris and its neighbours.
import fs from "node:fs";
import vm from "node:vm";

const SOURCE = "https://raw.githubusercontent.com/gregoiredavid/france-geojson/5d34ee6d0140c29f785fdb047d9329f1aab58833/departements-avec-outre-mer.geojson";
const REGIONS_SOURCE = "https://cdn.jsdelivr.net/npm/@etalab/decoupage-administratif@6.1.0/data/departements.json";
// Plain scripts that set a global, like in index.html
const LIBRARIES = [
  "https://cdn.jsdelivr.net/npm/d3@7.9.2/dist/d3.min.js",
  "https://cdn.jsdelivr.net/npm/topojson@3.0.2/dist/topojson.min.js",
];

// Where each part goes: [[left, top], [right, bottom]]. Kept narrow, because phones crop the sides
const MAINLAND_BOX = [[80, 0], [480, 400]];
const OVERSEAS_BOXES = {
  971: [[0, 190], [70, 250]],   // Guadeloupe
  972: [[85, 190], [135, 250]], // Martinique
  973: [[0, 265], [80, 355]],   // French Guiana
  974: [[95, 270], [150, 325]], // Réunion
  976: [[95, 340], [140, 395]], // Mayotte
};
const PARIS_AREA = ["75", "92", "93", "94"]; // a few pixels wide on the mainland
const PARIS_BOX = [[60, 5], [150, 80]];
const MIN_AREA = 0.03; // in square pixels: smaller details are dropped

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

const [source, regionsSource, ...libraries] = await Promise.all([SOURCE, REGIONS_SOURCE, ...LIBRARIES].map(download));
for (const code of libraries) vm.runInThisContext(code);
const { d3, topojson } = globalThis;

const { features } = JSON.parse(source);
if (features.length !== 101) throw new Error(`Expected 101 departments, got ${features.length}`);
const regionOf = new Map(JSON.parse(regionsSource).map(d => [d.code, d.region]));

// Projects some departments together into a box
function place(codes, projection, box) {
  const collection = { type: "FeatureCollection", features: features.filter(f => codes.includes(f.properties.code)) };
  projection.fitExtent(box, collection);
  const project = coordinates => typeof coordinates[0] === "number" ? projection(coordinates) : coordinates.map(project);
  return {
    type: "FeatureCollection",
    features: collection.features.map(({ properties: { code }, geometry: { type, coordinates } }) =>
      ({ type: "Feature", id: code, geometry: { type, coordinates: project(coordinates) } })),
  };
}
const lambert = () => d3.geoConicConformal().rotate([-3, 0]).parallels([44, 49]); // the usual one for France

const mainland = features.map(f => f.properties.code).filter(code => !OVERSEAS_BOXES[code]);
const departments = place(mainland, lambert(), MAINLAND_BOX);
for (const [code, box] of Object.entries(OVERSEAS_BOXES)) {
  departments.features.push(...place([code], d3.geoMercator(), box).features);
}
const paris = place(PARIS_AREA, lambert(), PARIS_BOX);

// Neighbours share their borders in a topology, so that they are simplified the same way
let map = topojson.presimplify(topojson.topology({ departments, paris }, 1e5));
map = topojson.simplify(map, MIN_AREA);
map = topojson.filter(map, topojson.filterWeight(map, MIN_AREA));

const byRegion = d3.group(map.objects.departments.geometries, d => regionOf.get(d.id));
if (byRegion.size !== 18) throw new Error(`Expected 18 regions, got ${byRegion.size}`);
map.objects.regions = {
  type: "GeometryCollection",
  geometries: [...byRegion].map(([id, geometries]) => ({ ...topojson.mergeArcs(map, geometries), id })),
};
map = topojson.quantize(map, 1e4);

fs.writeFileSync(new URL("../data/france-map.json", import.meta.url), JSON.stringify(map) + "\n");
