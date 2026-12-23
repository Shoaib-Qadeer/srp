// Turns public-domain Natural Earth shapes into the small data file behind the planet.
import fs from "node:fs";
import { createRequire } from "node:module";
import { feature } from "topojson-client";
import { geoArea, geoCentroid, geoContains } from "d3-geo";

const require = createRequire(import.meta.url);
const land = require("world-atlas/land-110m.json");
const countries = require("world-atlas/countries-50m.json");
const r1 = (n) => Math.round(n * 10) / 10;

const shape = feature(land, land.objects.land);
const polygons = (shape.features ?? [shape]).flatMap((f) => (f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]));
const rings = polygons.map((p) => p.map((ring) => ring.flatMap(([x, y]) => [r1(x), r1(y)])));

const list = feature(countries, countries.objects.countries).features
  .filter((f) => f.properties.name !== "Antarctica" && f.id)
  .map((f) => {
    let main = f;
    if (f.geometry.type === "MultiPolygon") {
      main = f.geometry.coordinates.map((c) => ({ type: "Feature", geometry: { type: "Polygon", coordinates: c } })).sort((a, b) => geoArea(b) - geoArea(a))[0];
    }
    const [lon, lat] = geoCentroid(main);
    return { name: f.properties.name, lon: r1(lon), lat: r1(lat) };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

let s = 11;
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const decor = [];
for (let i = 0; i < 9000 && decor.length < 420; i++) {
  const lon = rnd() * 360 - 180;
  const lat = (Math.asin(rnd() * 2 - 1) * 180) / Math.PI;
  if (lat < -56 || !geoContains(shape, [lon, lat])) continue;
  const a = Math.abs(lat);
  const kind = a > 66 ? 2 : a > 15 && a < 32 && rnd() < 0.8 ? -1 : rnd() < 0.16 ? 1 : 0;
  if (kind >= 0) decor.push([r1(lon), r1(lat), kind]);
}
fs.writeFileSync("src/data/world.json", JSON.stringify({ rings, countries: list, decor }));
console.log(list.length, "countries,", decor.length, "details,", rings.length, "shapes");
