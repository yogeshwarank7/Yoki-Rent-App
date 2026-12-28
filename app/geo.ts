// India postal directory adapted from GeoNames, CC BY. See README.md.
export const serviceAreas = [
  {
    city: "Bengaluru",
    alias: "Bangalore",
    state: "Karnataka",
    lat: 12.9716,
    lon: 77.5946,
    radius: 22,
    pin: "560",
  },
  {
    city: "Mumbai",
    alias: "Bombay",
    state: "Maharashtra",
    lat: 19.076,
    lon: 72.8777,
    radius: 22,
    pin: "400",
  },
  {
    city: "Delhi",
    alias: "New Delhi",
    state: "Delhi",
    lat: 28.6139,
    lon: 77.209,
    radius: 19,
    pin: "110",
  },
  {
    city: "Chennai",
    alias: "Madras",
    state: "Tamil Nadu",
    lat: 13.0827,
    lon: 80.2707,
    radius: 21,
    pin: "600",
  },
  {
    city: "Pollachi",
    alias: "Pollāchi பொள்ளாச்சி",
    state: "Tamil Nadu",
    lat: 10.658,
    lon: 77.008,
    radius: 8,
    pin: "642001",
  },
];
type PostalRow = [
  town: string,
  pin: string,
  region: number,
  lat: number,
  lon: number,
  sub: string,
];
export type Directory = { regions: string[]; places: PostalRow[] };
export type Place = { city: string; detail: string };
export async function loadDirectory(): Promise<Directory> {
  const r = await fetch("/india.bin");
  if (!r.ok || !r.body) throw Error("Missing directory");
  const stream = r.body.pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).json();
}
function postalPlace(data: Directory, [name, pin, index]: PostalRow): Place {
  const region = data.regions[index];
  return {
    city: name + ", " + region.split(", ").at(-1) + " " + pin,
    detail: region + " · " + pin,
  };
}
export function lookup(data: Directory, term: string): Place[] {
  const needle = term.toLowerCase().trim();
  if (needle.length < 2) return [];
  const digits = /^[0-9]+$/.test(needle);
  const matches: Place[][] = [[], [], [], [], []];
  const districts = data.regions.map((region) =>
    region.split(", ")[0].toLowerCase(),
  );
  if (!digits)
    data.regions.forEach((region, j) => {
      const name = districts[j];
      if (
        !name.startsWith(needle) ||
        serviceAreas.some((p) => p.city.toLowerCase() === name)
      )
        return;
      matches[name === needle ? 0 : 2].push({
        city: region,
        detail: region.split(", ").slice(1).join(", ") + " · District",
      });
    });
  const seen = new Set<string>(matches.flat().map((p) => p.city));
  for (const row of data.places) {
    const [town, pin, r, , , taluk] = row;
    if (digits && !pin.startsWith(needle)) continue;
    const name = town.toLowerCase().replace(/\s+(h\.?o\.?|g\.?p\.?o\.?)$/, "");
    const rank =
      digits || name === needle
        ? 1
        : name.startsWith(needle)
          ? 2
          : name.includes(needle)
            ? 3
            : taluk.toLowerCase() === needle || districts[r] === needle
              ? 4
              : -1;
    if (rank === -1 || matches[rank].length >= 35) continue;
    const p = postalPlace(data, row);
    if (!seen.has(p.city)) {
      matches[rank].push(p);
      seen.add(p.city);
    }
    if (digits && matches[1].length >= 35) break;
  }
  return matches.flat().slice(0, 35);
}
export function detectCity(
  lat: number,
  lon: number,
  accuracy: number,
  data?: Directory,
  suggestOnly = false,
) {
  if (
    !Number.isFinite(lat + lon + accuracy) ||
    accuracy < 0 ||
    accuracy > (suggestOnly ? 50000 : 5000)
  )
    return null;
  const km = (x: number, y: number) =>
    Math.hypot(
      (x - lat) * 111.2,
      (y - lon) * 111.2 * Math.cos((lat * Math.PI) / 180),
    );
  const known = serviceAreas.find(
    (p) => km(p.lat, p.lon) + (suggestOnly ? 0 : accuracy / 1000) <= p.radius,
  );
  if (known) return known.city;
  if (!data) return null;
  let best = 12,
    found: PostalRow | undefined;
  for (const row of data.places) {
    if (Math.abs(row[3] - lat) > 0.12 || Math.abs(row[4] - lon) > 0.15)
      continue;
    const distance = km(row[3], row[4]);
    if (distance < best) {
      best = distance;
      found = row;
    }
  }
  if (!found) return null;
  return (
    serviceAreas.find(
      (p) => found![1].startsWith(p.pin) && km(p.lat, p.lon) < 35,
    )?.city ?? postalPlace(data, found).city
  );
}

// Resolve the persisted public label without persisting a device position.
export function resolvePostal(data: Directory, label: string) {
  const name = label.split(",")[0].trim().toLowerCase();
  const pin = label.match(/\b\d{6}$/)?.[0];
  const region = data.regions.findIndex(
    (r) => r.toLowerCase() === label.toLowerCase(),
  );
  const matches: PostalRow[] = [];
  for (const row of data.places) {
    if (pin && pin !== row[1]) continue;
    if (region >= 0 && row[2] !== region) continue;
    const town = row[0].toLowerCase();
    if (
      town === name ||
      town === name + " h.o" ||
      (pin === name && row[1] === pin)
    )
      matches.push(row);
  }
  const row = matches[0];
  if (!row || matches.some((r) => r[2] !== row[2])) return null;
  // Count a repeated fallback coordinate only once when estimating a PIN centre.
  const unique = [
    ...new Map(matches.map((r) => [r[3] + "," + r[4], r])).values(),
  ];
  const median = (axis: 3 | 4) => {
    const values = unique.map((r) => r[axis]).sort((a, b) => a - b);
    return (
      (values[Math.floor(values.length / 2)] +
        values[Math.floor((values.length - 1) / 2)]) /
      2
    );
  };
  return { lat: median(3), lon: median(4) };
}
