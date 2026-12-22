// Turns public-domain Natural Earth shapes into the small drawing used by the world map.
import fs from "node:fs";
import { createRequire } from "node:module";
import { feature } from "topojson-client";
import { geoEqualEarth, geoPath, geoContains, geoCentroid, geoArea } from "d3-geo";

const require = createRequire(import.meta.url);
const land = require("world-atlas/land-110m.json");
const countries = require("world-atlas/countries-50m.json");

const W = 1600;
const H = 800;
const landFeature = feature(land, land.objects.land);
const noAntarctica = {
  type: "FeatureCollection",
  features: (landFeature.features ?? [landFeature]).flatMap((f) =>
    f.geometry.type === "MultiPolygon"
      ? f.geometry.coordinates.map((c) => ({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: c } }))
      : [f],
  ).filter((f) => geoCentroid(f)[1] > -60),
};
const projection = geoEqualEarth().rotate([-11, 0]).fitExtent([[40, 40], [W - 40, H - 40]], noAntarctica);
const path = geoPath(projection).digits(1);

const list = feature(countries, countries.objects.countries).features
  .filter((f) => f.properties.name !== "Antarctica" && f.id)
  .map((f) => {
    let shape = f;
    if (f.geometry.type === "MultiPolygon") {
      const parts = f.geometry.coordinates.map((c) => ({ type: "Feature", geometry: { type: "Polygon", coordinates: c } }));
      shape = parts.sort((a, b) => geoArea(b) - geoArea(a))[0];
    }
    const [x, y] = projection(geoCentroid(shape));
    return { name: f.properties.name, x: Math.round(x), y: Math.round(y) };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

let s = 7;
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const decor = [];
for (let i = 0; i < 9000 && decor.length < 190; i++) {
  const x = 40 + rnd() * (W - 80);
  const y = 40 + rnd() * (H - 80);
  const ll = projection.invert([x, y]);
  if (!ll || !geoContains(noAntarctica, ll)) continue;
  const near = [[-7, 0], [7, 0], [0, -8]].every(([dx, dy]) => geoContains(noAntarctica, projection.invert([x + dx, y + dy])));
  if (!near || decor.some((d) => Math.hypot(d[0] - x, d[1] - y) < 24)) continue;
  const lat = Math.abs(ll[1]);
  const kind = lat > 62 ? (rnd() < 0.5 ? "s" : "p") : lat > 38 ? (rnd() < 0.25 ? "m" : "p") : lat > 16 && lat < 33 && rnd() < 0.6 ? "d" : rnd() < 0.2 ? "m" : "t";
  decor.push([Math.round(x), Math.round(y), kind]);
}
decor.sort((a, b) => a[1] - b[1]);

fs.writeFileSync("src/data/world.json", JSON.stringify({ width: W, height: H, land: path(noAntarctica), countries: list, decor }));
console.log(list.length, "countries,", decor.length, "details");
