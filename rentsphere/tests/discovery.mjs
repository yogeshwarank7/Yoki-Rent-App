import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { detectCity, lookup, resolvePostal, serviceAreas } from "../app/geo.ts";

const directory = JSON.parse(gunzipSync(readFileSync("public/india.bin")));
const items = JSON.parse(readFileSync("public/catalog.json", "utf8"));

test("Seed listings have distinct products, images and IDs in every city", () => {
  assert.equal(items.length, 120);
  for (const property of ["title", "id", "image"]) {
    assert.equal(new Set(items.map((i) => i[property])).size, items.length);
  }
  assert(items.every((i) => i.price > 0 && existsSync("public" + i.image)));
  for (const area of serviceAreas) {
    const city = items.filter((i) => i.city === area.city);
    assert(city.length > 12);
    assert.equal(new Set(city.map((i) => i.category)).size, 10);
  }
});
test("Location estimates resolve to the stocked cities or a nearby postal area", () => {
  for (const p of serviceAreas)
    assert.equal(detectCity(p.lat, p.lon, 75, directory), p.city);
  assert.equal(detectCity(10.6498, 77.0, 65, directory), "Pollachi");
  assert.match(detectCity(11.0168, 76.9558, 100, directory), /Tamil Nadu 641/);
});
test("Unsupported and inaccurate coordinates do not change the pickup city", () => {
  for (const args of [
    [0, 0, 50],
    [10.65, 77, 7200],
    [NaN, 77, 30],
    [11, 77, -1],
  ])
    assert.equal(detectCity(...args, directory), null);
});
test("PIN search and district prioritisation work across states", () => {
  const areas = lookup(directory, "642001");
  assert(areas.some((p) => p.city.startsWith("Pollachi")));
  assert(areas.every((p) => p.city.endsWith("642001")));
  for (const name of [
    "Coimbatore, Tamil Nadu",
    "Jaipur, Rajasthan",
    "Pune, Maharashtra",
    "Leh, Ladakh",
    "Kolkata, West Bengal",
  ]) {
    const query = name.split(",")[0].toLowerCase();
    assert.equal(lookup(directory, query)[0].city, name);
  }
});

test("Coarse positions are suggestions only, and extremely broad estimates are discarded", () => {
  assert.equal(detectCity(10.65, 77, 7200, directory, true), "Pollachi");
  assert.equal(detectCity(10.65, 77, 60000, directory, true), null);
});

import {
  expandCatalog,
  groupStock,
  nearbyMarkets,
  regionalStock,
  acrossIndia,
  marketFor,
} from "../app/markets.ts";
const markets = JSON.parse(readFileSync("public/markets.json", "utf8"));
const expanded = expandCatalog(items, markets);
const stock = groupStock(expanded);
test("Local inventory has stable IDs, a varied mix and all categories", () => {
  assert.equal(new Set(expanded.map((i) => i.id)).size, expanded.length);
  assert.equal(stock.size, markets.length);
  assert.deepEqual(
    expanded.map((i) => i.id),
    expandCatalog(items, markets).map((i) => i.id),
  );
  for (const [city, list] of stock) {
    assert(list.length >= 24, city);
    assert.equal(new Set(list.map((i) => i.category)).size, 10, city);
    assert.equal(new Set(list.map((i) => i.image)).size, list.length, city);
    assert(
      list.every((i) => i.area && i.price > 0),
      city,
    );
  }
  assert.notDeepEqual(
    stock.get("Coimbatore").map((i) => i.image),
    stock.get("Pollachi").map((i) => i.image),
  );
});
test("District labels resolve, nearby items use distance and respect filters", () => {
  const label = "Coimbatore, Tamil Nadu";
  assert.equal(marketFor(markets, label).city, "Coimbatore");
  const nearest = nearbyMarkets(markets, label);
  assert(!nearest.some((n) => n.city === "Coimbatore"));
  assert(nearest.every((n, i) => !i || nearest[i - 1].km <= n.km));
  const { rows } = regionalStock(
    stock,
    nearest,
    (i) => i.price < 700 && i.instant,
  );
  assert(
    rows.length > 0 &&
      rows.every((i) => i.city !== "Coimbatore" && i.price < 700 && i.instant),
  );
  assert.equal(new Set(rows.map((i) => i.image)).size, rows.length);
  const point = resolvePostal(directory, "641001");
  assert(point);
  assert.equal(nearbyMarkets(markets, "641001", point)[0].city, "Coimbatore");
  assert.equal(nearbyMarkets(markets, "unmapped place").length, 0);
  assert(acrossIndia(stock, (i) => i.instant).length > 0);
});
