// Build compact demo pickup areas from the bundled GeoNames postal directory.
// The coordinates are approximate market centres, never customer addresses.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { serviceAreas } from "../app/geo.ts";
const data = JSON.parse(gunzipSync(readFileSync("public/india.bin")));
const clean = (s) => s.replace(/\s+(h\.?o\.?|g\.?p\.?o\.?)$/i, "").trim();
const median = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
const groups = data.regions.map(() => []);
for (const p of data.places)
  if (p[3] > 6 && p[3] < 38 && p[4] > 68 && p[4] < 98) groups[p[2]].push(p);
const markets = new Map();
function add(city, state, lat, lon, rows, alias = "") {
  const nearby = rows.filter((r) => Math.hypot(r[3] - lat, r[4] - lon) < 0.095);
  const areas = Array.from(
    new Set(
      nearby
        .map((r) => clean(r[0]))
        .filter((n) => n !== city && n.length < 23 && !n.includes("(")),
    ),
  ).slice(0, 6);
  markets.set(city, {
    city,
    state,
    lat,
    lon,
    alias,
    areas: areas.length ? areas : ["Central pickup"],
  });
}
for (const [j, region] of data.regions.entries()) {
  let [city, state] = region.split(", ");
  if (state === "Delhi" || !groups[j].length) continue;
  if (city === city.toUpperCase()) city = city[0] + city.slice(1).toLowerCase();
  const rows = groups[j];
  const mid = [median(rows.map((r) => r[3])), median(rows.map((r) => r[4]))];
  const center = rows.find(
    (r) =>
      clean(r[0]).toLowerCase() === city.toLowerCase() &&
      Math.hypot(r[3] - mid[0], r[4] - mid[1]) < 0.45,
  );
  add(city, state, center?.[3] ?? mid[0], center?.[4] ?? mid[1], rows);
}
for (const p of serviceAreas)
  add(p.city, p.state, p.lat, p.lon, data.places, p.alias);
// Major city centres and towns sharing a postal district.
const cities = `
Coimbatore|Tamil Nadu|11.017|76.956|Kovai கோயம்புத்தூர்
Tiruppur|Tamil Nadu|11.108|77.341|Tirupur
Udumalpet|Tamil Nadu|10.586|77.248|Udumalaipettai
Valparai|Tamil Nadu|10.327|76.955
Kinathukadavu|Tamil Nadu|10.821|77.018
Mettupalayam|Tamil Nadu|11.301|76.936
Ooty|Tamil Nadu|11.41|76.695|Udhagamandalam Udagamandalam
Coonoor|Tamil Nadu|11.353|76.795
Madurai|Tamil Nadu|9.925|78.12
Erode|Tamil Nadu|11.342|77.718
Salem|Tamil Nadu|11.665|78.146
Tiruchirappalli|Tamil Nadu|10.791|78.705|Trichy Tiruchi
Tirunelveli|Tamil Nadu|8.714|77.757
Hosur|Tamil Nadu|12.74|77.825
Kodaikanal|Tamil Nadu|10.239|77.49
Nagercoil|Tamil Nadu|8.18|77.43
Kanchipuram|Tamil Nadu|12.835|79.704
Vellore|Tamil Nadu|12.917|79.132
Thanjavur|Tamil Nadu|10.787|79.137
Palakkad|Kerala|10.786|76.655|Palghat
Kochi|Kerala|9.932|76.267|Cochin
Ernakulam|Kerala|9.981|76.3
Munnar|Kerala|10.089|77.06
Thrissur|Kerala|10.528|76.214
Thiruvananthapuram|Kerala|8.524|76.937|Trivandrum
Kozhikode|Kerala|11.258|75.78|Calicut
Mysuru|Karnataka|12.296|76.639|Mysore
Mangaluru|Karnataka|12.914|74.856|Mangalore
Hubballi|Karnataka|15.365|75.124|Hubli
Bengaluru|Karnataka|12.972|77.595|Bangalore
Hyderabad|Telangana|17.385|78.487|Secunderabad
Visakhapatnam|Andhra Pradesh|17.687|83.218|Vizag
Vijayawada|Andhra Pradesh|16.506|80.649
Tirupati|Andhra Pradesh|13.629|79.42
Pune|Maharashtra|18.52|73.857
Nagpur|Maharashtra|21.146|79.088
Thane|Maharashtra|19.218|72.978
Navi Mumbai|Maharashtra|19.033|73.03
Nashik|Maharashtra|19.998|73.79
Panaji|Goa|15.49|73.828|Panjim Goa
Margao|Goa|15.28|73.958|Madgaon
Pondicherry|Puducherry|11.941|79.808|Puducherry
Kolkata|West Bengal|22.573|88.364|Calcutta
Siliguri|West Bengal|26.727|88.428
Howrah|West Bengal|22.595|88.263
Guwahati|Assam|26.145|91.736
Bhubaneswar|Odisha|20.296|85.825
Patna|Bihar|25.594|85.138
Ranchi|Jharkhand|23.345|85.31
Ahmedabad|Gujarat|23.023|72.571|Amdavad
Surat|Gujarat|21.17|72.831
Vadodara|Gujarat|22.307|73.181|Baroda
Indore|Madhya Pradesh|22.72|75.858
Bhopal|Madhya Pradesh|23.26|77.412
Raipur|Chhattisgarh|21.252|81.63
Jaipur|Rajasthan|26.913|75.787
Udaipur|Rajasthan|24.585|73.71
Jodhpur|Rajasthan|26.239|73.024
Gurgaon|Haryana|28.459|77.027|Gurugram
Faridabad|Haryana|28.408|77.318
Noida|Uttar Pradesh|28.536|77.391
Ghaziabad|Uttar Pradesh|28.669|77.454
Lucknow|Uttar Pradesh|26.846|80.946
Varanasi|Uttar Pradesh|25.317|82.974|Banaras
Agra|Uttar Pradesh|27.177|78.008
Kanpur|Uttar Pradesh|26.45|80.332
Allahabad|Uttar Pradesh|25.435|81.846|Prayagraj
Chandigarh|Chandigarh|30.734|76.779
Amritsar|Punjab|31.634|74.873
Shimla|Himachal Pradesh|31.105|77.173
Manali|Himachal Pradesh|32.244|77.189
Dehradun|Uttarakhand|30.317|78.032
Rishikesh|Uttarakhand|30.087|78.268
Srinagar|Jammu & Kashmir|34.084|74.797
Leh|Ladakh|34.153|77.577
Shillong|Meghalaya|25.579|91.893
Gangtok|Sikkim|27.33|88.613
Imphal|Manipur|24.817|93.937
Itanagar|Arunachal Pradesh|27.085|93.606
Agartala|Tripura|23.832|91.287
Port Blair|Andaman & Nicobar Islands|11.624|92.726|Sri Vijaya Puram
`;
for (const row of cities.trim().split("\n")) {
  const [name, state, lat, lon, alias] = row.split("|");
  add(name, state, +lat, +lon, data.places, alias);
}
const list = [...markets.values()].sort((a, b) =>
  a.city.localeCompare(b.city, "en"),
);
writeFileSync("public/markets.json", JSON.stringify(list));
console.log(
  list.length,
  list.filter((x) => x.city === "Pollachi" || x.city === "Coimbatore"),
);
