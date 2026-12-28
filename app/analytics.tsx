"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import Link from "./navigation";
import { memo, useMemo, useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  Boxes,
  Users,
  Zap,
  CalendarDays,
  Wallet,
  Download,
  Plus,
  ChartNoAxesCombined,
} from "lucide-react";
import { useMarket } from "./shell";
import { amount, money, fmt, dateKey } from "./model";
import { categories, Select } from "./controls";

const palette = [
  "#108865",
  "#df9a43",
  "#8073d6",
  "#4aa8c7",
  "#db6986",
  "#97af42",
];
const status = ["Confirmed", "Pending", "Returned", "Cancelled"];

function Counter({
  value,
  currency = false,
}: {
  value: number;
  currency?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const label = currency ? money(value) : value.toLocaleString("en-IN");
  useEffect(() => {
    const el = ref.current;
    if (!el || !value || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const start = performance.now();
    let frame = 0;
    const format = new Intl.NumberFormat("en-IN");
    function tick(now: number) {
      const t = Math.min(Math.max(0, now - start) / 620, 1);
      if (el)
        el.textContent =
          t === 1
            ? label
            : (currency ? "₹" : "") +
              format.format(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [currency, value, label]);
  return (
    <strong aria-label={label} ref={ref}>
      {label}
    </strong>
  );
}
export const Analytics = memo(function Analytics({
  vendor = false,
}: {
  vendor?: boolean;
}) {
  const market = useMarket();
  const { s, user } = market;
  const items = useMemo(
    () =>
      vendor ? market.items.filter((i) => i.owner === user?.id) : market.items,
    [vendor, market.items, user?.id],
  );
  const catalog = useMemo(
    () =>
      vendor
        ? market.catalog.filter((i) => i.owner === user?.id)
        : market.catalog,
    [vendor, market.catalog, user?.id],
  );
  const [metric, setMetric] = useState("Listings");
  const [period, setPeriod] = useState(7);
  const [focus, highlight] = useState<number | null>(null);
  const [selected, selectCity] = useState<number | null>(null);
  const orders = useMemo(
    () =>
      vendor ? s.bookings.filter((b) => b.item.owner === user?.id) : s.bookings,
    [vendor, s.bookings, user?.id],
  );
  const booked = orders.filter(
    (o) => o.status === "Confirmed" || o.status === "Returned",
  );
  const instant = useMemo(
    () => (vendor ? items.filter((i) => i.instant).length : 0),
    [vendor, items],
  );
  const stats = [
    {
      name: "Booked value",
      value: amount(booked),
      note: "Confirmed and returned",
      Icon: Wallet,
      path: "bookings",
    },
    {
      name: "Bookings",
      value: orders.length,
      note:
        orders.filter((o) => o.status === "Pending").length +
        " pending approval",
      Icon: CalendarDays,
      path: "bookings",
    },
    {
      name: "Active listings",
      value: items.length,
      note: catalog.length - items.length + " inactive",
      Icon: Boxes,
      path: "listings",
    },
    vendor
      ? {
          name: "Instant book",
          value: instant,
          note: "Of your active listings",
          Icon: Zap,
          path: "listings",
        }
      : {
          name: "Accounts",
          value: s.users.length,
          note: s.users.filter((u) => u.role === "vendor").length + " vendors",
          Icon: Users,
          path: "users",
        },
  ];
  const cityRows = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of items) counts.set(i.city, (counts.get(i.city) ?? 0) + 1);
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [items]);
  const cities = cityRows.slice(0, 5).map((c) => c[0]);
  const byCity = cityRows.slice(0, 5).map((c) => c[1]);
  const totalShown = byCity.reduce((sum, v) => sum + v, 0);
  let offset = 0;
  const slices = byCity.map((count, j) => {
    const start = offset;
    offset += (100 * count) / (totalShown || 1);
    return palette[j % palette.length] + " " + start + "% " + offset + "%";
  });
  const rows = useMemo(
    () =>
      Object.keys(categories)
        .slice(1)
        .map((name) => {
          const list = items.filter((i) => i.category === name);
          const avg = list.length
            ? Math.round(
                list.reduce((sum, i) => sum + i.price, 0) / list.length,
              )
            : 0;
          const bookings = orders.filter(
            (o) => o.item.category === name,
          ).length;
          return {
            name,
            avg,
            count: list.length,
            bookings,
            value:
              metric === "Listings"
                ? list.length
                : metric === "Bookings"
                  ? bookings
                  : avg,
          };
        })
        .sort((a, b) => b.value - a.value),
    [items, orders, metric],
  );
  const daily = new Map<string, number>();
  for (const order of booked) {
    const key =
      order.createdAt ?? dateKey(new Date(Number(order.ref.slice(0, 13))));
    daily.set(key, (daily.get(key) ?? 0) + amount([order]));
  }
  const trend = Array.from({ length: period }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - period + 1 + i);
    const day = dateKey(d);
    return { day, value: daily.get(day) ?? 0 };
  });
  const max = Math.max(...trend.map((t) => t.value), 1);
  const point = (i: number) => [
    4 + (592 * i) / (trend.length - 1),
    142 - (129 * trend[i].value) / max,
  ];
  const line = trend.map((_, i) => point(i).join(",")).join(" ");
  const active = focus ?? period - 1;
  function download() {
    const csv = [
      [
        "Category",
        "Active listings",
        "Average daily price (INR)",
        "All bookings",
      ],
      ...rows.map((r) => [r.name, r.count, r.avg, r.bookings]),
      [],
      ["Pickup city", "Active listings"],
      ...cityRows,
      [],
      ["Booking status", "Count"],
      ...status.map((v) => [v, orders.filter((o) => o.status === v).length]),
      [],
      ["Booking date", "Confirmed and returned value (INR)"],
      ...trend.map((t) => [t.day, t.value]),
    ]
      .map((row) =>
        row
          .map((value) =>
            typeof value === "number"
              ? value
              : '"' + String(value).replaceAll('"', '""') + '"',
          )
          .join(","),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download =
      (vendor ? "RentHub-vendor-" : "RentHub-report-") +
      dateKey(new Date()) +
      ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <div className="insights">
      <div className="between reportHead">
        <div>
          <h1>{vendor ? "Vendor dashboard" : "Marketplace overview"}</h1>
          <p>
            {vendor ? user?.name : "All cities"} ·{" "}
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <div className="line">
          <GSAPFlairButton
            badge={false}
            className="btn outlineBtn"
            onClick={download}
          >
            <Download size={17} />
            Export CSV
          </GSAPFlairButton>
          <GSAPFlairButton
            badge={false}
            href={vendor ? "/list-item/" : "/admin/listings/edit/"}
            className="btn"
          >
            <Plus size={17} />
            List an item
          </GSAPFlairButton>
        </div>
      </div>
      <div className="kpis">
        {stats.map(({ name, value, Icon, note, path }, i) => (
          <Link
            key={name}
            className="box"
            href={
              vendor
                ? path === "listings"
                  ? "#inventory"
                  : "#orders"
                : "/admin/" + path + "/"
            }
            style={{ animationDelay: 70 * i + "ms" }}
          >
            <div className="between">
              <span className="line">
                <Icon size={19} />
                {name}
              </span>
              <ArrowUpRight size={17} />
            </div>
            <Counter value={value} currency={i === 0} />
            <small>{note}</small>
          </Link>
        ))}
      </div>
      <div className="plots">
        <section className="box">
          <div className="between chartHead">
            <h3>Top categories</h3>
            <Select
              label="Category metric"
              value={metric}
              options={["Listings", "Avg. daily price", "Bookings"]}
              change={setMetric}
            />
          </div>
          {rows[0].value ? (
            <div key={metric} className="ranking">
              {rows.slice(0, 6).map((r, j) => {
                const Icon = categories[r.name as keyof typeof categories];
                return (
                  <div key={r.name}>
                    <span className="line">
                      <Icon size={16} />
                      {r.name}
                    </span>
                    <div>
                      <i
                        style={{
                          width: (100 * r.value) / rows[0].value + "%",
                          animationDelay: 55 * j + "ms",
                        }}
                      />
                    </div>
                    <b>
                      {metric === "Avg. daily price" ? money(r.value) : r.value}
                    </b>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="blankPlot">
              <ChartNoAxesCombined />
              No data for this metric yet.
            </div>
          )}
        </section>
        <section className="box">
          <h3>Top pickup cities</h3>
          <div className="distribution">
            <div
              className="donut"
              style={{
                background: items.length
                  ? "conic-gradient(" + slices.join(",") + ")"
                  : "var(--stroke)",
              }}
            >
              <div key={selected}>
                <Counter
                  value={
                    selected === null ? totalShown : (byCity[selected] ?? 0)
                  }
                />
                <small>
                  {selected === null ? "Listings" : cities[selected]}
                </small>
              </div>
            </div>
            <div>
              {!cities.length && (
                <p>
                  List your first item to see where your rentals are available.
                </p>
              )}
              {cities.map((c, j) => (
                <GSAPFlairButton
                  variant="control"
                  className="legend"
                  key={c}
                  aria-pressed={selected === j}
                  title={c}
                  onClick={() => selectCity(selected === j ? null : j)}
                >
                  <i style={{ background: palette[j % palette.length] }} />
                  <span>{c}</span>
                  <b>{byCity[j]}</b>
                  <small>
                    {Math.round((100 * byCity[j]) / (totalShown || 1))}%
                  </small>
                </GSAPFlairButton>
              ))}
            </div>
          </div>
        </section>
        <section className="box">
          <div className="between chartHead">
            <h3>Booking value</h3>
            <Select
              label="Report period"
              value={String(period)}
              options={["7", "30", "90"]}
              labels={["Last 7 days", "Last 30 days", "Last 90 days"]}
              change={(v) => {
                highlight(null);
                setPeriod(+v);
              }}
            />
          </div>
          <div className="between">
            <b>{money(trend.reduce((sum, t) => sum + t.value, 0))}</b>
            <small>
              {fmt(trend[active].day)} · {money(trend[active].value)}
            </small>
          </div>
          <div
            className="trend"
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              highlight(
                Math.max(
                  0,
                  Math.min(
                    period - 1,
                    Math.round(
                      ((e.clientX - rect.left) / rect.width) * (period - 1),
                    ),
                  ),
                ),
              );
            }}
            onPointerLeave={() => highlight(null)}
          >
            <svg
              key={period}
              viewBox="0 0 600 150"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="volume" x2="0" y2="1">
                  <stop stopColor="#19af88" stopOpacity=".34" />
                  <stop offset="1" stopColor="#19af88" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon
                fill="url(#volume)"
                points={"4,149 " + line + " 596,149"}
              />
              <polyline
                fill="none"
                stroke="currentColor"
                pathLength={1}
                strokeWidth="3"
                points={line}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <i
              style={{
                left: point(active)[0] / 6 + "%",
                top: point(active)[1] / 1.5 + "%",
              }}
            />
            {trend.every((t) => !t.value) && (
              <small>No confirmed or returned bookings in this period</small>
            )}
            <input
              type="range"
              min="0"
              max={period - 1}
              value={active}
              aria-label="Booking date"
              aria-valuetext={
                fmt(trend[active].day) + " " + money(trend[active].value)
              }
              onChange={(e) => highlight(+e.target.value)}
            />
          </div>
          <div className="between">
            {[0, 0.33, 0.66, 1].map((n) => (
              <small key={n}>
                {fmt(trend[Math.round(n * (period - 1))].day)}
              </small>
            ))}
          </div>
        </section>
        <section className="box">
          <div className="between chartHead">
            <h3>Booking status</h3>
            <Link
              href={vendor ? "#orders" : "/admin/bookings/"}
              className="link"
            >
              Manage
            </Link>
          </div>
          {status.map((v, j) => (
            <div className="between statusRow" key={v}>
              <span className={"tag " + v}>{v}</span>
              <div className="statusTrack" aria-hidden>
                <i
                  style={{
                    background: palette[j],
                    width:
                      (100 * orders.filter((o) => o.status === v).length) /
                        Math.max(1, orders.length) +
                      "%",
                    animationDelay: j * 50 + "ms",
                  }}
                />
              </div>
              <b>{orders.filter((o) => o.status === v).length}</b>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
});
