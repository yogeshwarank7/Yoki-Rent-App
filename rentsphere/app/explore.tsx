"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import { useState, useRef, useMemo, useEffect } from "react";
import {
  CalendarDays,
  MapPin,
  Search,
  ChevronDown,
  SlidersHorizontal,
  X,
  Star,
  Check,
  ChevronRight,
} from "lucide-react";
import { categories, Calendar, Modal, Select } from "./controls";
import { LocationPicker } from "./location";
import { available, dates, emptyRange } from "./model";
import { useMarket, Empty, product } from "./shell";
import Link, { scrollToSection } from "./navigation";
import { useNearby } from "./nearby";
import { regionalStock, acrossIndia } from "./markets";
import { money, type Item } from "./model";
import { usePages } from "./pagination";
import { Cards } from "./cards";
const sorts = [
  "Recommended",
  "Nearest first",
  "Lowest price",
  "Highest price",
  "Top rated",
  "Newest",
];
const defaults = { min: "", max: "", rating: 0, instant: false };
export default function Explore() {
  const { s, items, update } = useMarket();
  const searchField = useRef<HTMLInputElement>(null);
  const [around, showAround] = useState("");
  const { local, nearest, stock, resolving } = useNearby(s.city);
  const [q, search] = useState("");
  const [cat, category] = useState("All items");
  const [sort, order] = useState(sorts[0]);
  const [filters, apply] = useState(defaults);
  const [temp, set] = useState(filters);
  const [filtersOpen, showFilters] = useState(false);
  const priceError =
    +temp.min < 0 || +temp.max < 0
      ? "Enter a non-negative price."
      : temp.max && +temp.max < +temp.min
        ? "Maximum price must be at least the minimum."
        : "";
  const [panel, open] = useState("");
  const [draft, pick] = useState(s.range);
  const results = useRef<HTMLElement>(null);

  const [slide, showSlide] = useState(0);
  const [topPicks, setPicks] = useState(false);
  const scenes = [
    {
      cover: "camp",
      label: "Camping",
      title: "Rent more. Own less.",
      sub: "Discover gear for your next adventure, right in your neighbourhood.",
    },
    {
      cover: "summit",
      label: "Adventure",
      title: "Ready for the outdoors?",
      sub: "Rent a bike, a tent or a camera for your weekend away.",
    },
    {
      cover: "hero",
      label: "Photography",
      title: "Capture the moment.",
      sub: "Find cameras, drones and accessories for your next shoot.",
    },
  ];
  const scene = scenes[slide];
  useEffect(() => {
    const id = setInterval(() => {
      showSlide((i) => (i + 1) % scenes.length);
    }, 5000);
    return () => clearInterval(id);
  }, [scenes.length]);
  const resultsScope = JSON.stringify([s.city, cat, q, s.range, filters]);
  const { nearby, localMatches, alternatives, km, unmapped, far } =
    useMemo(() => {
      const open = (i: Item) =>
        !s.range.start || available(i.id, s.range, s.bookings);
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const matches = (i: Item) =>
        (cat === "All items" || i.category === cat) &&
        i.price >= +filters.min &&
        (!filters.max || i.price <= +filters.max) &&
        (!filters.instant || i.instant) &&
        i.rating >= filters.rating &&
        (!words.length ||
          words.every((word) =>
            [
              i.title,
              i.description,
              i.category,
              i.area,
              i.category === "Outdoors" ? "camping" : "",
              i.title.includes("DJI") ? "drones" : "",
            ]
              .join(" ")
              .toLowerCase()
              .includes(word),
          ));
      const nearby = local.filter(open);
      const localMatches = nearby.filter(matches);
      const check = (i: Item) => matches(i) && open(i);
      const regional = regionalStock(stock, nearest, check);
      const unmapped = !nearest.length && !resolving;
      const alternatives = unmapped ? acrossIndia(stock, check) : regional.rows;
      const far =
        regional.rows.length > 0 &&
        [...regional.distances.values()].some((k) => k > 100);
      return {
        nearby,
        localMatches,
        alternatives,
        km: regional.distances,
        unmapped,
        far,
      };
    }, [
      local,
      nearest,
      stock,
      resolving,
      cat,
      q,
      s.range,
      s.bookings,
      filters,
    ]);
  const expanded =
    (!localMatches.length || around === resultsScope) && !!alternatives.length;
  const areaTitle = unmapped
    ? "Across India"
    : far
      ? "Closest available"
      : "Nearby";
  const picks = [...(nearby.length ? nearby : alternatives)]
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
  const groups = Object.entries(categories).filter(
    ([name]) => name !== "All items" && !s.blockedCategories.includes(name),
  );
  function browse(name: string) {
    category(name === cat ? "All items" : name);
    if (searchField.current) searchField.current.value = "";
    showAround("");
    search("");
    open("");
    requestAnimationFrame(() => scrollToSection(results.current));
  }
  const categoryButtons = groups.map(([name, Icon]) => {
    const count = nearby.filter((i) => i.category === name).length;
    return (
      <GSAPFlairButton
        variant="control"
        key={name}
        aria-pressed={cat === name}
        className={cat === name ? "selected" : ""}
        onClick={() => browse(name)}
      >
        <Icon />
        {name}
        <small>{count}</small>
      </GSAPFlairButton>
    );
  });
  const filtered = [...(expanded ? alternatives : localMatches)];
  switch (sort) {
    case "Nearest first":
      filtered.sort((a, b) => (km.get(a.city) ?? 0) - (km.get(b.city) ?? 0));
      break;
    case "Lowest price":
      filtered.sort((a, b) => a.price - b.price);
      break;
    case "Highest price":
      filtered.sort((a, b) => b.price - a.price);
      break;
    case "Top rated":
      filtered.sort((a, b) => b.rating - a.rating);
      break;
    case "Newest":
      filtered.sort(
        (a, b) =>
          (Number(b.id) || items.indexOf(b)) -
          (Number(a.id) || items.indexOf(a)),
      );
  }
  const page = usePages(
    filtered.length,
    12,
    JSON.stringify([resultsScope, sort, expanded]),
    "products",
  );
  const stocked = local.length > 0;
  const changed = JSON.stringify(filters) !== JSON.stringify(defaults);
  const active = changed || q || cat !== "All items" || s.range.start;
  function reset() {
    apply(defaults);
    set(defaults);
    showFilters(false);
    if (searchField.current) searchField.current.value = "";
    showAround("");
    search("");
    update({ range: emptyRange });
    category("All items");
    order(sorts[0]);
  }
  return (
    <main className="home">
      <div className="intro">
        <section className="hero">
          <div
            key={scene.cover}
            className="landscape"
            style={{ backgroundImage: "url(/" + scene.cover + ".webp)" }}
          />
          <div key={slide} className="heroText">
            <h1>{scene.title}</h1>
            <p>{scene.sub}</p>
          </div>
          <form
            className="dock"
            onSubmit={(e) => {
              e.preventDefault();
              search(searchField.current?.value.trim() ?? "");
              showAround("");
              category("All items");
              scrollToSection(results.current);
            }}
          >
            <label>
              <Search />
              <span>
                Search
                <input
                  type="search"
                  aria-label="Search rentals"
                  ref={searchField}
                  placeholder="What do you want to rent?"
                />
              </span>
            </label>
            <GSAPFlairButton
              variant="control"
              type="button"
              onClick={() => open("Pickup location")}
            >
              <MapPin />
              <span>
                Where<small>{s.city}</small>
              </span>
              <ChevronDown size={16} />
            </GSAPFlairButton>
            <GSAPFlairButton
              variant="control"
              type="button"
              onClick={() => {
                pick(s.range);
                open("Rental dates");
              }}
            >
              <CalendarDays />
              <span>
                When<small>{dates(s.range)}</small>
              </span>
              <ChevronDown size={16} />
            </GSAPFlairButton>
            <GSAPFlairButton
              variant="icon"
              className="btn"
              aria-label="Search"
              style={{ background: "#007652", color: "#ffffff" }}
            >
              <Search />
            </GSAPFlairButton>
          </form>

          <div className="scenes">
            {scenes.map((item, k) => (
              <button
                key={item.cover}
                onClick={() => showSlide(k)}
                aria-pressed={slide === k}
                aria-label={item.label + " banner"}
              >
                <span />
              </button>
            ))}
          </div>
        </section>
        <aside className="browse">
          <div className="between">
            <h2>Browse rentals</h2>
            <GSAPFlairButton
              variant="control"
              className="link"
              onClick={() => open("All categories")}
            >
              View all
            </GSAPFlairButton>
          </div>
          <div className="pickMode">
            <GSAPFlairButton
              variant="control"
              onClick={() => setPicks(false)}
              aria-pressed={!topPicks}
            >
              Categories
            </GSAPFlairButton>
            <GSAPFlairButton
              variant="control"
              onClick={() => setPicks(true)}
              aria-pressed={topPicks}
            >
              Top picks
            </GSAPFlairButton>
          </div>
          {topPicks ? (
            <div className="picks">
              {picks.map((i) => (
                <Link key={i.id} href={product(i.id)}>
                  <img src={i.image} alt="" />
                  <div>
                    <b>{i.title}</b>
                    <small>
                      {money(i.price)} / day
                      {!nearby.length ? " · " + i.city : ""}
                    </small>
                  </div>
                  <ChevronRight size={17} />
                </Link>
              ))}
              {!picks.length && (
                <p>
                  {stocked
                    ? "No rentals for these dates."
                    : "No listings in this location yet."}
                </p>
              )}
            </div>
          ) : (
            <div className="browseGrid">{categoryButtons}</div>
          )}
        </aside>
      </div>
      <section className="market" ref={results} id="products" tabIndex={-1}>
        <div className="between resultHeader">
          <div>
            <h2>
              {q
                ? "Results for “" + q + "”"
                : cat !== "All items"
                  ? cat
                  : active
                    ? "Available rentals"
                    : expanded
                      ? unmapped
                        ? "Rentals across India"
                        : areaTitle + " rentals"
                      : "Popular near you"}
            </h2>
            {!active && (
              <GSAPFlairButton
                variant="control"
                className="cityLink"
                onClick={() => open("Pickup location")}
              >
                <MapPin size={16} />
                <span>{s.city}</span>
                <ChevronDown size={14} />
              </GSAPFlairButton>
            )}
            {active && (
              <GSAPFlairButton
                variant="control"
                className="clear"
                onClick={reset}
              >
                <X size={14} />
                Clear all
              </GSAPFlairButton>
            )}
          </div>
          <div>
            <GSAPFlairButton
              badge={false}
              aria-expanded={filtersOpen}
              aria-controls={filtersOpen ? "filters" : undefined}
              className={
                "btn outlineBtn" + (changed || filtersOpen ? " selected" : "")
              }
              onClick={() => {
                set(filters);
                showFilters(!filtersOpen);
              }}
            >
              <SlidersHorizontal />
              Filters
            </GSAPFlairButton>
            <Select
              label="Sort by"
              value={sort}
              options={
                km.size ? sorts : sorts.filter((v) => v !== "Nearest first")
              }
              change={(v) => {
                if (v === "Nearest first" && alternatives.length)
                  showAround(resultsScope);
                order(v);
              }}
            />
          </div>
        </div>
        {filtersOpen && (
          <form
            className="inlineFilters"
            id="filters"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (priceError) return;
              apply(temp);
              showFilters(false);
            }}
          >
            <div>
              <h3>Daily price</h3>
              <div className="pair">
                {(["min", "max"] as const).map((k) => (
                  <label key={k}>
                    {k === "min" ? "Minimum" : "Maximum"} (₹)
                    <input
                      type="number"
                      min={k === "min" ? 0 : Number(temp.min)}
                      placeholder={k === "min" ? "0" : "Any"}
                      value={temp[k]}
                      onChange={(e) => set({ ...temp, [k]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              {priceError && (
                <small role="alert" className="danger">
                  {priceError}
                </small>
              )}
            </div>
            <div>
              <h3>Minimum rating</h3>
              <div className="tabs">
                {[0, 4, 4.5, 4.8].map((r) => (
                  <GSAPFlairButton
                    variant="control"
                    type="button"
                    className={temp.rating === r ? "selected" : ""}
                    key={r}
                    onClick={() => set({ ...temp, rating: r })}
                  >
                    {r ? (
                      <>
                        <Star size={15} />
                        {r}+
                      </>
                    ) : (
                      "Any"
                    )}
                  </GSAPFlairButton>
                ))}
              </div>
            </div>
            <label className="line instantToggle">
              <input
                type="checkbox"
                checked={temp.instant}
                onChange={() => set({ ...temp, instant: !temp.instant })}
              />
              Instant booking only
            </label>
            <div className="pair">
              <GSAPFlairButton
                badge={false}
                type="button"
                className="btn pale"
                onClick={() => {
                  set(defaults);
                  apply(defaults);
                }}
              >
                Reset
              </GSAPFlairButton>
              <GSAPFlairButton disabled={!!priceError} className="btn">
                Apply filters
              </GSAPFlairButton>
            </div>
          </form>
        )}
        {alternatives.length > 0 && (
          <div className="areaSwitch">
            {localMatches.length > 0 && (
              <div className="scopeTabs" role="group" aria-label="Pickup area">
                <GSAPFlairButton
                  variant="control"
                  aria-pressed={!expanded}
                  onClick={() => {
                    showAround("");
                    if (sort === "Nearest first") order(sorts[0]);
                  }}
                >
                  Local <span>{localMatches.length}</span>
                </GSAPFlairButton>
                <GSAPFlairButton
                  variant="control"
                  aria-pressed={expanded}
                  onClick={() => showAround(resultsScope)}
                >
                  {areaTitle} <span>{alternatives.length}</span>
                </GSAPFlairButton>
              </div>
            )}
            {expanded && (
              <small role="status">
                {!localMatches.length && "No exact matches in " + s.city + ". "}
                {unmapped
                  ? "Showing rentals across India."
                  : "Approximate distances to pickup areas from " +
                    s.city +
                    "."}
              </small>
            )}
          </div>
        )}
        {filtered.length ? (
          <>
            <Cards
              key={cat + sort + q + s.city + page.page}
              items={page.slice(filtered)}
              distances={expanded ? km : undefined}
              showTotal
            />
            {page.controls}
            {!expanded && alternatives.length > 0 && (
              <section className="neighbouring">
                <div className="between">
                  <h2>{areaTitle} rentals</h2>
                  <GSAPFlairButton
                    variant="control"
                    className="line link"
                    onClick={() => {
                      showAround(resultsScope);
                      requestAnimationFrame(() =>
                        scrollToSection(results.current),
                      );
                    }}
                  >
                    View all <ChevronRight size={16} />
                  </GSAPFlairButton>
                </div>
                <small>
                  {unmapped
                    ? "Browse rentals in other cities."
                    : "Approximate distances to pickup areas from " +
                      s.city +
                      "."}
                </small>
                <Cards
                  items={alternatives
                    .filter(
                      (i) => !localMatches.some((l) => l.image === i.image),
                    )
                    .concat(
                      alternatives.filter((i) =>
                        localMatches.some((l) => l.image === i.image),
                      ),
                    )
                    .slice(0, 4)}
                  distances={km}
                  showTotal
                />
              </section>
            )}
          </>
        ) : resolving ? (
          <p role="status">Finding nearby rentals…</p>
        ) : (
          <Empty
            title={
              stocked || active
                ? "No matching rentals"
                : "No rentals in " + s.city + " yet"
            }
            sub={
              stocked || active
                ? "Try other dates or a different category in " + s.city + "."
                : "Your pickup location is saved. Choose another city to browse available gear."
            }
          >
            {stocked || active ? (
              <GSAPFlairButton className="btn" onClick={reset}>
                Clear filters
              </GSAPFlairButton>
            ) : (
              <div className="line newTown">
                <GSAPFlairButton
                  className="btn"
                  onClick={() => open("Pickup location")}
                >
                  Change location
                </GSAPFlairButton>
                <Link className="link" href="/list-item/">
                  List an item
                </Link>
              </div>
            )}
          </Empty>
        )}
      </section>
      {panel && (
        <Modal title={panel} close={() => open("")}>
          {panel === "All categories" ? (
            <>
              <div className="categoryList">{categoryButtons}</div>
              <GSAPFlairButton
                className="btn allRentals"
                onClick={() => browse("All items")}
              >
                View all rentals
              </GSAPFlairButton>
            </>
          ) : panel === "Pickup location" ? (
            <LocationPicker close={() => open("")} />
          ) : (
            <div className="stack">
              <Calendar range={draft} set={pick} />
              <GSAPFlairButton
                className="btn"
                disabled={!!draft.start && !draft.end}
                onClick={() => {
                  update({ range: draft });
                  open("");
                }}
              >
                Apply dates
              </GSAPFlairButton>
            </div>
          )}
        </Modal>
      )}
    </main>
  );
}
