import type { Item } from "./model";
export type Point = { lat: number; lon: number };
export type Market = Point & {
  city: string;
  state: string;
  alias: string;
  areas: string[];
};
export function distanceKm(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function marketFor(markets: Market[], label: string) {
  const key = label.toLowerCase().trim();
  return (
    markets.find(
      (m) =>
        m.city.toLowerCase() === key ||
        (m.city + ", " + m.state).toLowerCase() === key,
    ) ??
    markets.find(
      (m) =>
        m.alias &&
        (m.alias.toLowerCase() === key ||
          m.alias.toLowerCase().split(" ").includes(key)),
    )
  );
}
export function groupStock(items: Item[]) {
  const grouped = new Map<string, Item[]>();
  for (const i of items) {
    const list = grouped.get(i.city);
    if (list) list.push(i);
    else grouped.set(i.city, [i]);
  }
  return grouped;
}
// Each market has a deterministic selection of the shared product models.
// IDs are independent of the visitor's current location and pagination.
export function expandCatalog(models: Item[], markets: Market[]) {
  const original = groupStock(models);
  const output = models.slice();
  const categories = Array.from(new Set(models.map((i) => i.category)));
  for (const m of markets) {
    const home = original.get(m.city) ?? [];
    let seed = 137;
    for (const c of m.city)
      seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
    function rand(n: number) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return Math.floor((seed / 4294967296) * n);
    }
    const options = models.filter((i) => i.city !== m.city);
    for (let i = options.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [options[i], options[j]] = [options[j], options[i]];
    }
    const chosen = new Set<Item>();
    for (const cat of categories) {
      if (!home.some((i) => i.category === cat)) {
        const entry = options.find((i) => i.category === cat);
        if (entry) chosen.add(entry);
      }
    }
    for (const item of options) {
      if (chosen.size + home.length >= (home.length ? 36 : 24)) break;
      chosen.add(item);
    }
    const slug = m.city.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    for (const item of chosen) {
      output.push({
        ...item,
        id: "in-" + slug + "-" + item.id,
        city: m.city,
        area: m.areas[rand(m.areas.length)],
        owner: 1 + rand(3),
        price: Math.max(
          49,
          Math.round((item.price * (84 + rand(33))) / 1000) * 10 - 1,
        ),
        instant: rand(4) !== 0,
        rating: (42 + rand(9)) / 10,
        count: 5 + rand(117),
      });
    }
  }
  return output;
}
export function nearbyMarkets(
  markets: Market[],
  city: string,
  origin?: Point | null,
) {
  const home = marketFor(markets, city);
  const point = origin ?? home;
  if (!point) return [];
  return markets
    .filter((m) => m.city !== (home?.city ?? city))
    .map((m) => ({ city: m.city, km: distanceKm(point, m) }))
    .sort((a, b) => a.km - b.km);
}
export function regionalStock(
  stock: Map<string, Item[]>,
  nearby: { city: string; km: number }[],
  matches: (i: Item) => boolean,
  limit = 36,
  exclude: Item[] = [],
) {
  // Interleave close cities so the first page shows several pickup options.
  const choices: { city: string; km: number; items: Item[] }[] = [];
  for (const market of nearby) {
    if (choices.length && market.km > Math.max(100, choices[0].km + 35)) break;
    const items = stock.get(market.city)?.filter(matches);
    if (items?.length) choices.push({ ...market, items });
    if (choices.length >= 4) break;
  }
  const seen = new Set(exclude.map((i) => i.image));
  const rows: Item[] = [];
  const distances = new Map(choices.map((c) => [c.city, c.km]));
  const longest = Math.max(0, ...choices.map((c) => c.items.length));
  for (let index = 0; index < longest && rows.length < limit; index++) {
    for (const { items } of choices) {
      const i = items[index];
      if (!i || seen.has(i.image)) continue;
      rows.push(i);
      seen.add(i.image);
      if (rows.length >= limit) break;
    }
  }
  return { rows, distances };
}

export function acrossIndia(
  stock: Map<string, Item[]>,
  matches: (i: Item) => boolean,
  limit = 36,
) {
  const seen = new Set<string>();
  const rows: Item[] = [];
  for (const list of stock.values()) {
    const entry = list.find((i) => !seen.has(i.image) && matches(i));
    if (entry) {
      seen.add(entry.image);
      rows.push(entry);
    }
    if (rows.length >= limit) break;
  }
  return rows;
}
