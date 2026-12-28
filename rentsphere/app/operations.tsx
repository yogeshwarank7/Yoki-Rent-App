"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

import Link from "./navigation";
import {
  LayoutDashboard,
  Boxes,
  CalendarDays,
  Users,
  Settings,
  Star,
  LogOut,
  Plus,
  ArrowLeft,
  ShieldCheck,
  MoreVertical,
  Store,
  MessageCircle,
} from "lucide-react";
import { useMarket, Logo, Theme, Title, Avatar } from "./shell";
import { OrderRows } from "./rentals";
import { money, toggle, visibilityBlock } from "./model";
import { categories, Select } from "./controls";
import { usePages, inventoryReturn } from "./pagination";
import { Analytics } from "./analytics";
import { Listing } from "./listing";
const sections = [
  ["Overview", "", LayoutDashboard],
  ["Listings", "listings/", Boxes],
  ["Bookings", "bookings/", CalendarDays],
  ["People", "users/", Users],
  ["Reviews", "reviews/", Star],
  ["Support", "support/", MessageCircle],
  ["Settings", "settings/", Settings],
] as const;
import { Auth } from "./auth";
export function AdminPortal() {
  const { s } = useMarket();
  return s.admin ? <Operations admin /> : <Auth admin />;
}
export function Operations({
  admin = false,
  section = "Overview",
}: {
  admin?: boolean;
  section?: string;
}) {
  const { user, s, items, catalog, api, owner, update, notify } = useMarket();
  const [q, search] = useState("");
  const { ask } = useMarket();
  const listingPath = inventoryReturn(useSearchParams());
  const [filter, setFilter] = useState("");
  const needInventory = !admin || section === "Listings";
  const activeIDs = new Set(needInventory ? items.map((i) => i.id) : []);
  const inventory = !needInventory
    ? []
    : catalog.filter((i) => admin || i.owner === user?.id);
  const orders = s.bookings.filter((b) => admin || b.item.owner === user?.id);
  const create = admin ? "/admin/listings/edit/" : "/list-item/";
  const match = (v: string) => v.toLowerCase().includes(q.toLowerCase());
  const removed =
    filter !== "Removed"
      ? []
      : [
          ...s.own,
          ...(api.data || []).filter((i) => !s.own.some((o) => o.id === i.id)),
        ].filter(
          (i) =>
            s.removed.includes(i.id) && s.users.some((u) => u.id === i.owner),
        );
  const listings = (admin && filter === "Removed" ? removed : inventory).filter(
    (i) =>
      (!filter ||
        filter === "Removed" ||
        (activeIDs.has(i.id) ? "Active" : "Inactive") === filter) &&
      (!q ||
        match(
          [i.title, i.city, i.area, owner(i.owner).name, i.category].join(" "),
        )),
  );
  const rentals = orders.filter(
    (b) =>
      (!filter || filter === b.status) &&
      match(
        [
          b.item.title,
          b.status,
          b.ref,
          b.item.city,
          owner(b.item.owner).name,
          owner(b.renter).name,
        ].join(" "),
      ),
  );
  const people = s.users.filter(
    (u) =>
      (!filter ||
        filter.toLowerCase() === u.role ||
        (filter === "Inactive" && u.disabled) ||
        (filter === "Active" && !u.disabled)) &&
      match([u.name, u.role, u.email].join(" ")),
  );
  const isInventory = !admin || section === "Listings";
  const length = isInventory
    ? listings.length
    : section === "People"
      ? people.length
      : section === "Reviews"
        ? s.reviews.length
        : section === "Bookings"
          ? rentals.length
          : 0;
  const page = usePages(
    length,
    10,
    JSON.stringify([section, q, filter]),
    isInventory
      ? "inventory"
      : ["People", "Reviews", "Bookings"].includes(section)
        ? "records"
        : "",
  );
  const [supportMsgs, setSupportMsgs] = useState<
    { from: "support" | "user"; text: string }[]
  >([
    {
      from: "support",
      text: "Hi! Welcome to YOKI RentHub Support. How can we help you today?",
    },
  ]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("yoki_help_tickets");
      if (saved) setSupportMsgs(JSON.parse(saved));
    } catch {}
  }, []);
  const [supportReply, setSupportReply] = useState("");
  const [supportChatOpen, setSupportChatOpen] = useState(false);
  const [supportSearch, setSupportSearch] = useState("");
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const supportBoxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (supportBoxRef.current) {
      supportBoxRef.current.scrollTop = supportBoxRef.current.scrollHeight;
    }
  }, [supportMsgs]);
  const overview = section === "Overview";
  const body =
    section === "Edit" ? (
      <Listing admin />
    ) : admin && overview ? (
      <Analytics />
    ) : (
      <>
        {overview ? (
          <Analytics vendor />
        ) : (
          <Title title={section} sub="Marketplace administration">
            {section === "Listings" && (
              <GSAPFlairButton badge={false} className="btn" href={create}>
                <Plus />
                List an item
              </GSAPFlairButton>
            )}
          </Title>
        )}
        {(!admin || ["Listings", "Bookings", "People"].includes(section)) && (
          <div className="manageSearch line">
            <input
              type="search"
              aria-label="Search records"
              placeholder={
                admin
                  ? "Search " + section.toLowerCase()
                  : "Search listings and orders"
              }
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            {admin && (
              <Select
                label="Filter records"
                value={filter || "All " + section.toLowerCase()}
                change={(v) => setFilter(v.startsWith("All ") ? "" : v)}
                options={[
                  "All " + section.toLowerCase(),
                  ...(section === "People"
                    ? ["Vendor", "Customer", "Active", "Inactive"]
                    : section === "Bookings"
                      ? ["Pending", "Confirmed", "Returned", "Cancelled"]
                      : ["Active", "Inactive", "Removed"]),
                ]}
              />
            )}
          </div>
        )}
        {admin && ["Listings", "Bookings", "People"].includes(section) && (
          <div
            className="line tabs"
            style={{ flexWrap: "wrap", gap: "8px", marginBottom: "14px" }}
          >
            {[
              "",
              ...(section === "People"
                ? ["Vendor", "Customer", "Active", "Inactive"]
                : section === "Bookings"
                  ? ["Pending", "Confirmed", "Returned", "Cancelled"]
                  : ["Active", "Inactive", "Removed"]),
            ].map((opt) => (
              <button
                key={opt || "All"}
                type="button"
                className={filter === opt ? "selected" : undefined}
                onClick={() => setFilter(opt)}
              >
                {opt || "All"}
              </button>
            ))}
          </div>
        )}
        {section === "Support" && (
          <section className="stack" style={{ gap: "14px" }}>
            <div
              className={`supportGrid ${supportChatOpen ? "supportChatOpen" : "supportListOpen"}`}
              style={{
                display: "grid",
                gridTemplateColumns:
                  "minmax(240px, 300px) minmax(280px, 1.5fr)",
                gap: "14px",
                minHeight: "calc(100vh - 230px)",
              }}
            >
              <div
                className="stack"
                style={{
                  gap: "10px",
                  padding: "10px",
                  borderRadius: "16px",
                  background: "var(--surface)",
                  border: "1px solid var(--stroke)",
                }}
              >
                <input
                  type="search"
                  placeholder="Search conversations"
                  value={supportSearch}
                  onChange={(e) => setSupportSearch(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "12px",
                    border: "1px solid var(--stroke)",
                    background: "var(--wash)",
                    color: "var(--ink)",
                    fontSize: "14px",
                  }}
                />
                {(!supportSearch.trim() ||
                  (user?.name || "Customer")
                    .toLowerCase()
                    .includes(supportSearch.toLowerCase()) ||
                  supportMsgs.some((m) =>
                    m.text.toLowerCase().includes(supportSearch.toLowerCase()),
                  )) && (
                  <button
                    type="button"
                    onClick={() => setSupportChatOpen(true)}
                    className="line"
                    style={{
                      gap: "12px",
                      padding: "12px",
                      borderRadius: "14px",
                      border: "none",
                      background: "var(--mint)",
                      color: "var(--ink)",
                      textAlign: "left",
                      cursor: "pointer",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        width: "40px",
                        height: "40px",
                        borderRadius: "50%",
                        background: "#007652",
                        color: "#ffffff",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 700,
                        fontSize: "15px",
                        flexShrink: 0,
                      }}
                    >
                      {(user?.name || "C")[0].toUpperCase()}
                    </span>
                    <div className="stack" style={{ gap: "2px", minWidth: 0, flex: 1 }}>
                      <div className="line" style={{ justifyContent: "space-between", alignItems: "center" }}>
                        <b style={{ fontSize: "14px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {user?.name || "Customer"} · #{user?.id ?? 1}
                        </b>
                        <small style={{ color: "var(--muted)", fontSize: "11px", flexShrink: 0 }}>
                          Support
                        </small>
                      </div>
                      <small style={{ color: "var(--muted)", fontSize: "12px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {supportMsgs[supportMsgs.length - 1]?.text}
                      </small>
                    </div>
                  </button>
                )}
              </div>
              <div className="stack" style={{ gap: "10px", minHeight: 0 }}>
                <div
                  className="line"
                  style={{
                    gap: "10px",
                    padding: "10px 12px",
                    borderRadius: "14px",
                    background: "var(--surface)",
                    border: "1px solid var(--stroke)",
                    alignItems: "center",
                  }}
                >
                  <button
                    type="button"
                    className="supportBackBtn"
                    aria-label="Back to conversations"
                    onClick={() => setSupportChatOpen(false)}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "var(--ink)",
                      fontSize: "18px",
                      fontWeight: 700,
                      cursor: "pointer",
                      padding: "4px 6px",
                    }}
                  >
                    ‹
                  </button>
                  <span
                    style={{
                      width: "36px",
                      height: "36px",
                      borderRadius: "50%",
                      background: "#007652",
                      color: "#ffffff",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 700,
                      fontSize: "14px",
                      flexShrink: 0,
                    }}
                  >
                    {(user?.name || "C")[0].toUpperCase()}
                  </span>
                  <div className="stack" style={{ gap: "1px" }}>
                    <b style={{ fontSize: "14px" }}>
                      {user?.name || "Customer"} · ID #{user?.id ?? 1}
                    </b>
                    <small style={{ color: "var(--muted)", fontSize: "12px" }}>
                      Customer · Support chat
                    </small>
                  </div>
                </div>
                <div
                  ref={supportBoxRef}
                  className="stack"
                  style={{
                    gap: "8px",
                    flex: 1,
                    maxHeight: "calc(100vh - 340px)",
                    overflowY: "auto",
                    padding: "12px",
                    borderRadius: "14px",
                    background: "var(--wash)",
                    border: "1px solid var(--stroke)",
                  }}
                >
                  {supportMsgs.map((m, idx) => (
                    <div
                      key={idx}
                      style={{
                        alignSelf:
                          m.from === "support" ? "flex-end" : "flex-start",
                        background:
                          m.from === "support" ? "#007652" : "var(--surface)",
                        color: m.from === "support" ? "#ffffff" : "var(--ink)",
                        padding: "8px 12px",
                        borderRadius: "12px",
                        fontSize: "14px",
                        maxWidth: "80%",
                      }}
                    >
                      <small
                        style={{
                          display: "block",
                          opacity: 0.78,
                          fontSize: "11px",
                        }}
                      >
                        {m.from === "support"
                          ? "Admin Support"
                          : `${user?.name || "Customer"} (#${user?.id ?? 1})`}
                      </small>
                      {m.text}
                    </div>
                  ))}
                </div>
                <form
                  className="line"
                  style={{ gap: "8px" }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const q = supportReply.trim();
                    if (!q) return;
                    setSupportMsgs((prev) => {
                      const next = [
                        ...prev,
                        { from: "support" as const, text: q },
                      ];
                      try {
                        localStorage.setItem(
                          "yoki_help_tickets",
                          JSON.stringify(next),
                        );
                      } catch {}
                      return next;
                    });
                    setSupportReply("");
                    notify("Reply sent to Help Center");
                  }}
                >
                  <input
                    type="text"
                    value={supportReply}
                    onChange={(e) => setSupportReply(e.target.value)}
                    placeholder="Write a message..."
                    style={{
                      flex: 1,
                      borderRadius: "999px",
                      padding: "10px 16px",
                    }}
                  />
                  <button
                    type="submit"
                    aria-label="Send reply"
                    style={{
                      width: "42px",
                      height: "42px",
                      minWidth: "42px",
                      padding: 0,
                      borderRadius: "50%",
                      border: "none",
                      background: "#007652",
                      color: "#ffffff",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                      cursor: "pointer",
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 2 11 13" />
                      <path d="m22 2-7 20-4-9-9-4 20-7z" />
                    </svg>
                  </button>
                </form>
              </div>
              <div className="stack" style={{ gap: "10px" }}>
                <div
                  ref={supportBoxRef}
                  className="stack"
                  style={{
                    gap: "6px",
                    padding: "12px",
                    borderRadius: "12px",
                    background: "var(--wash)",
                    border: "1px solid var(--stroke)",
                  }}
                >
                  <small style={{ fontWeight: 700, color: "var(--muted)" }}>
                    Customer Details
                  </small>
                  <b>{user?.name || "Customer"}</b>
                  <small style={{ color: "var(--muted)" }}>
                    ID #{user?.id ?? 1}
                  </small>
                  <small style={{ color: "var(--muted)" }}>
                    {user?.email || "customer@yoki.test"}
                  </small>
                  <small style={{ color: "var(--muted)" }}>
                    {user?.phone || "+91 —"} · {user?.city || "Bengaluru"}
                  </small>
                </div>
                <div
                  ref={supportBoxRef}
                  className="stack"
                  style={{
                    gap: "8px",
                    padding: "12px",
                    borderRadius: "12px",
                    background: "var(--wash)",
                    border: "1px solid var(--stroke)",
                  }}
                >
                  <small style={{ fontWeight: 700, color: "var(--muted)" }}>
                    Customer Orders ({s.bookings.length})
                  </small>
                  <div
                    className="stack"
                    style={{
                      gap: "6px",
                      maxHeight: "calc(100vh - 420px)",
                      overflowY: "auto",
                    }}
                  >
                    {s.bookings.map((b) => {
                      const open = expandedOrder === b.ref;
                      return (
                        <div
                          key={b.ref}
                          style={{
                            paddingTop: "6px",
                            borderTop: "1px solid var(--stroke)",
                          }}
                        >
                          <button
                            type="button"
                            className="between"
                            onClick={() =>
                              setExpandedOrder(open ? null : b.ref)
                            }
                            style={{
                              width: "100%",
                              background: "transparent",
                              border: "none",
                              padding: "4px 0",
                              color: "var(--ink)",
                              cursor: "pointer",
                              textAlign: "left",
                              gap: "6px",
                            }}
                          >
                            <small style={{ fontSize: "12px" }}>
                              <b>{b.item.title}</b> {open ? "▾" : "▸"}
                            </small>
                            <span className={"tag " + b.status}>
                              {b.status}
                            </span>
                          </button>
                          {open && (
                            <div
                              className="stack"
                              style={{
                                gap: "2px",
                                padding: "6px 8px",
                                marginTop: "4px",
                                borderRadius: "8px",
                                background: "var(--surface)",
                                fontSize: "11px",
                                color: "var(--muted)",
                              }}
                            >
                              <span>Order #{b.ref}</span>
                              <span>
                                {b.start} – {b.end} · {b.item.area},{" "}
                                {b.item.city}
                              </span>
                              <span>
                                Total: <b>{money(b.item.price)}/day</b>
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
        {(overview || section === "Bookings") && (
          <section
            className="stack"
            tabIndex={-1}
            id={overview ? "orders" : "records"}
          >
            <div className="between">
              <h2>{overview ? "Rental orders" : "All bookings"}</h2>
            </div>
            {rentals.length ? (
              <>
                <OrderRows
                  list={overview ? rentals : page.slice(rentals)}
                  manage
                />
                {!overview && page.controls}
              </>
            ) : (
              <div className="box">
                <p>No matching bookings.</p>
              </div>
            )}
          </section>
        )}
        {(!admin || section === "Listings") && (
          <section className="box inventory" id="inventory" tabIndex={-1}>
            <div className="between inventoryHead">
              <h2>{admin ? "Inventory" : "My listings"}</h2>
              <small>
                {listings.length} {listings.length === 1 ? "item" : "items"}
              </small>
            </div>
            {!listings.length && <p>No listings to display.</p>}
            {page.slice(listings).map((i) => (
              <div className="record" key={i.id}>
                <img src={i.image} alt="" loading="lazy" decoding="async" />
                <div className="grow">
                  <b>{i.title}</b>
                  <small>
                    {money(i.price)} / day · {i.city} · {owner(i.owner).name}
                    {visibilityBlock(i, s) && " · " + visibilityBlock(i, s)}
                  </small>
                </div>
                {filter === "Removed" ? (
                  <GSAPFlairButton
                    variant="control"
                    className="link"
                    onClick={() => {
                      update({ removed: toggle(s.removed, i.id) });
                      notify("Listing restored");
                    }}
                  >
                    Restore
                  </GSAPFlairButton>
                ) : (
                  <>
                    <span
                      className={
                        "tag stateTag " +
                        (activeIDs.has(i.id) ? "enabled" : "disabled")
                      }
                    >
                      {activeIDs.has(i.id) ? "Active" : "Inactive"}
                    </span>
                    <div className="actions line">
                      <Link
                        prefetch={false}
                        className="link"
                        href={
                          create +
                          "?id=" +
                          i.id +
                          (admin
                            ? "&from=" + page.page + "&limit=" + page.size
                            : "")
                        }
                      >
                        Edit
                      </Link>
                      <GSAPFlairButton
                        variant="control"
                        className="link"
                        disabled={
                          (!admin && !s.allowListings) ||
                          !!visibilityBlock(i, s)
                        }
                        onClick={() => {
                          update({ hidden: toggle(s.hidden, i.id) });
                          notify(
                            s.hidden.includes(i.id)
                              ? "Listing activated"
                              : "Listing deactivated",
                          );
                        }}
                      >
                        {s.hidden.includes(i.id) || visibilityBlock(i, s)
                          ? "Activate"
                          : "Deactivate"}
                      </GSAPFlairButton>
                      <GSAPFlairButton
                        variant="control"
                        tone="danger"
                        disabled={!admin && !s.allowListings}
                        className="danger"
                        onClick={() => {
                          if (
                            confirm(
                              "Remove this listing? Booking history will be preserved.",
                            )
                          )
                            update({ removed: [...s.removed, i.id] });
                        }}
                      >
                        Remove
                      </GSAPFlairButton>
                    </div>
                  </>
                )}
              </div>
            ))}
            {page.controls}
          </section>
        )}
        {section === "People" && (
          <section className="box inventory" id="records" tabIndex={-1}>
            {!people.length && <p>No matching users.</p>}
            {page.slice(people).map((u) => (
              <div className="record" key={u.id}>
                <Avatar user={u} />
                <Link
                  href={`/admin/user/?id=${u.id}`}
                  className="grow"
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <b>{u.name}</b>
                  <small>
                    {u.email} · {u.city}· {u.role}
                  </small>
                </Link>
                <span
                  className={
                    "tag stateTag " + (u.disabled ? "disabled" : "enabled")
                  }
                >
                  {u.disabled ? "Inactive" : "Active"}
                </span>
                <GSAPFlairButton
                  variant="control"
                  tone="danger"
                  className={u.disabled ? "link" : "danger"}
                  onClick={() => {
                    update({
                      users: s.users.map((v) =>
                        v.id === u.id ? { ...v, disabled: !u.disabled } : v,
                      ),
                      uid: u.id === s.uid ? null : s.uid,
                    });
                    notify(
                      u.disabled ? "Account enabled" : "Account suspended",
                    );
                  }}
                >
                  {u.disabled ? "Enable" : "Suspend"}
                </GSAPFlairButton>
              </div>
            ))}
            {page.controls}
          </section>
        )}
        {section === "Reviews" && (
          <section className="box inventory" id="records" tabIndex={-1}>
            <h2>Submitted reviews</h2>
            {!s.reviews.length && (
              <p>No customer reviews have been submitted yet.</p>
            )}
            {page.slice(s.reviews).map((r, k) => (
              <div className="record" key={k}>
                <div className="grow">
                  <b>
                    {owner(r.user).name} · {r.stars}/5 ·{" "}
                    {catalog.find((i) => i.id === r.id)?.title ||
                      "Removed item"}
                  </b>
                  <p>{r.body}</p>
                </div>
                <GSAPFlairButton
                  variant="control"
                  className="link"
                  onClick={() =>
                    update({
                      reviews: s.reviews.map((v) =>
                        v === r ? { ...v, muted: !v.muted } : v,
                      ),
                    })
                  }
                >
                  {r.muted ? "Restore" : "Hide"}
                </GSAPFlairButton>
              </div>
            ))}
            {page.controls}
          </section>
        )}
        {section === "Settings" && (
          <div className="pair switches">
            <section className="box stack">
              <h2>Marketplace access</h2>
              {(
                [
                  ["allowBookings", "Accept bookings"],
                  ["allowListings", "Allow listing changes"],
                  ["allowSignup", "Allow new accounts"],
                  ["allowMessages", "Allow messaging"],
                  ["allowReviews", "Allow new reviews"],
                ] as const
              ).map(([key, label]) => (
                <label className="between" key={key}>
                  {label}
                  <input
                    type="checkbox"
                    checked={s[key]}
                    onChange={() => update({ [key]: !s[key] })}
                  />
                </label>
              ))}
            </section>
            <section className="box stack">
              <h2>Active categories</h2>
              {Object.keys(categories)
                .slice(1)
                .map((c) => (
                  <label key={c} className="between">
                    <span className="line">
                      {(() => {
                        const Icon = categories[c as keyof typeof categories];
                        return <Icon size={17} />;
                      })()}
                      {c}
                    </span>
                    <input
                      type="checkbox"
                      checked={!s.blockedCategories.includes(c)}
                      onChange={() =>
                        update({
                          blockedCategories: toggle(s.blockedCategories, c),
                        })
                      }
                    />
                  </label>
                ))}
            </section>
          </div>
        )}
      </>
    );
  return admin ? (
    <div className="console">
      <aside>
        <Logo />

        <div>
          {sections.map(([label, url, Icon]) => (
            <Link
              key={label}
              href={"/admin/" + url}
              aria-current={
                (section === "Edit" ? "Listings" : section) === label
                  ? "page"
                  : undefined
              }
              className={
                (section === "Edit" ? "Listings" : section) === label
                  ? "selected"
                  : ""
              }
            >
              <Icon />
              {label}
            </Link>
          ))}
        </div>
        <GSAPFlairButton
          variant="control"
          onClick={() => ask({ kind: "admin" })}
        >
          <LogOut />
          Log out
        </GSAPFlairButton>
      </aside>
      <main>
        <div className="between consoleTop">
          <Link
            className="line backLink"
            href={section === "Edit" ? listingPath : "/"}
            aria-label={
              section === "Edit" ? "Back to listings" : "Back to marketplace"
            }
          >
            <Store size={20} />
          </Link>
          <div className="line">
            <Theme />
            <span className="staffSeal">
              <ShieldCheck size={18} />
              Super admin
            </span>
          </div>
        </div>
        {body}
      </main>
      <nav className="adminMobileDock lg:hidden" aria-label="Admin navigation">
        {sections.map(([label, url, Icon]) => {
          const active = (section === "Edit" ? "Listings" : section) === label;
          return (
            <Link
              key={label}
              href={"/admin/" + url}
              className={active ? "active" : undefined}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={18} />
              {active && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>
    </div>
  ) : (
    <main className="wrap page vendor">{body}</main>
  );
}
