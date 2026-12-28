"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import { useState } from "react";
import Link from "./navigation";
import { useSearchParams } from "next/navigation";
import { useRouter } from "./navigation";
import {
  ChevronRight,
  MapPin,
  MessageCircle,
  ShoppingCart,
  CalendarDays,
  Star,
  Trash2,
  Wallet,
  Phone,
  Pencil,
} from "lucide-react";
import {
  useMarket,
  product,
  conversation,
  Avatar,
  Empty,
  Title,
} from "./shell";
import {
  Booking,
  Rental,
  available,
  dateKey,
  dates,
  days,
  amount,
  money,
  total,
  emptyRange,
} from "./model";
import { Calendar, Rating, Modal } from "./controls";
import { useNearby } from "./nearby";
import { regionalStock, acrossIndia } from "./markets";
import { MessageError } from "./motion";
import { LocationPicker } from "./location";
import { Cards, Favorite } from "./cards";
export function Wishlist() {
  const { lib, items, library } = useMarket();
  const list = lib.saved.flatMap((id) => items.filter((i) => i.id === id));
  return (
    <main className="wrap page">
      <Title title="Wishlist" sub={list.length + " saved rentals"} />
      {list.length < lib.saved.length && (
        <GSAPFlairButton
          variant="control"
          className="link mb-5"
          onClick={() => library({ saved: list.map((i) => i.id) })}
        >
          Remove unavailable items
        </GSAPFlairButton>
      )}
      {list.length ? (
        <Cards items={list} />
      ) : (
        <Empty
          title="Save gear for later"
          sub="Tap the heart on a rental to keep it here."
        />
      )}
      {list.length < 4 && <Suggestions />}
    </main>
  );
}
function Suggestions({ omit = "" }: { omit?: string }) {
  const { s, items, lib, update } = useMarket();
  const current = items.find((i) => i.id === omit);
  const [pick, setPick] = useState(false);
  const city = s.pickupSelected ? s.city : (current?.city ?? s.city);
  const { local, stock, nearest, resolving } = useNearby(city);
  const accepts = (i: (typeof items)[number]) =>
    (!current || i.category === current.category) &&
    i.id !== omit &&
    i.image !== current?.image &&
    (!s.range.start || available(i.id, s.range, s.bookings)) &&
    (!!current ||
      (!lib.saved.includes(i.id) && !lib.cart.some((c) => c.item.id === i.id)));
  const here = local
    .filter(accepts)
    .sort(
      (a, b) =>
        Number(b.area === current?.area) - Number(a.area === current?.area) ||
        b.rating - a.rating,
    )
    .slice(0, 4);
  const regional = here.length
    ? null
    : regionalStock(stock, nearest, accepts, 4);
  const list = here.length
    ? here
    : nearest.length
      ? regional!.rows
      : resolving
        ? []
        : acrossIndia(stock, accepts, 4);
  return list.length || current ? (
    <section className="suggest">
      <div className="between reviewHead">
        <h2>
          {current ? "Similar rentals" : "More rentals"}
          {here.length
            ? " in " + city
            : nearest.length
              ? " closest to " + city
              : " across India"}
        </h2>
        {current && (
          <GSAPFlairButton
            variant="control"
            className="link line"
            onClick={() => setPick(true)}
          >
            <MapPin size={17} />
            Change location
          </GSAPFlairButton>
        )}
      </div>
      {list.length ? (
        <Cards items={list} distances={regional?.distances} />
      ) : (
        <p>
          No other {current?.category.toLowerCase()} rentals in this location
          yet.
        </p>
      )}
      {pick && (
        <Modal title="Pickup location" close={() => setPick(false)}>
          <LocationPicker value={city} close={() => setPick(false)} />
        </Modal>
      )}
    </section>
  ) : null;
}
export function RentalPage() {
  const id = useSearchParams().get("id") || "";
  return <Details id={id} key={id} />;
}
function Details({ id }: { id: string }) {
  const { items, s, user, lib, library, owner, feedback } = useMarket();
  const router = useRouter();
  const [payMode, setPayMode] = useState<"pickup" | "upi" | "card">("pickup");
  const [paying, setPaying] = useState(false);
  const i = items.find((i) => i.id === id);
  const params = useSearchParams();
  const [writing, write] = useState(params.get("review") === "1");
  const editing = params.get("edit") === "checkout";
  const cart = (editing ? lib.checkout : lib.cart).find(
    (r) => r.item.id === id,
  );
  const [dateError, showDateError] = useState("");
  const [range, set] = useState(
    cart
      ? { start: cart.start, end: cart.end }
      : available(id, s.range, s.bookings)
        ? s.range
        : emptyRange,
  );
  if (!i) return <Empty title="This listing isn’t available" />;
  const r = { item: i, ...range };
  const blocked =
    !days(r) ||
    range.start < dateKey(new Date()) ||
    !available(id, range, s.bookings) ||
    !s.allowBookings;
  function validDates() {
    if (blocked) {
      feedback({
        title: "Choose your dates",
        note: "Select both pickup and return dates to continue.",
        failed: true,
      });
      showDateError(
        !range.start
          ? "Choose a pickup date."
          : !range.end
            ? "Choose a return date. Tap the same day for a one-day rental."
            : "These dates are unavailable. Choose new dates.",
      );
      return false;
    }
    return true;
  }
  const host = owner(i.owner);
  const ownReview = s.reviews.find((v) => v.id === id && v.user === user?.id);
  const canReview = s.allowReviews && user?.id !== i.owner && !ownReview?.muted;
  const reviews = s.reviews.filter((v) => v.id === id && !v.muted);
  return (
    <main className="wrap page">
      <div className="crumb">
        <Link href="/">Explore</Link>
        <ChevronRight />
        {i.category}
        <ChevronRight />
        <b>{i.title}</b>
      </div>
      <div className="split details">
        <section className="stack">
          <div className="detailPic">
            <img src={i.image} alt={i.title} />
            <Favorite id={id} />
          </div>
          <div>
            <h1>{i.title}</h1>
            <div className="line meta">
              <Rating value={i.rating} />
              <a href="#reviews">{i.count} reviews</a>
              <span>·</span>
              <MapPin size={17} />
              {i.area}, {i.city}
            </div>
          </div>
          <div className="between host">
            <div className="line">
              <Avatar user={host} />
              <div>
                <small>Listed by</small>
                <b>{host.name}</b>
              </div>
            </div>
            {s.allowMessages && (
              <GSAPFlairButton
                badge={false}
                className="btn outlineBtn"
                href={conversation(id)}
              >
                <MessageCircle />
                Message
              </GSAPFlairButton>
            )}
          </div>
          <h2>About this item</h2>
          <p>{i.description}</p>
        </section>
        <aside className="box stack reserve">
          <div className="between">
            <div className="price">
              <strong>{money(i.price)}</strong> / day
            </div>
            <span className="tag">
              {i.instant ? "Instant book" : "By request"}
            </span>
          </div>
          <h3>Choose rental dates</h3>
          {range.start && !range.end && (
            <small
              role="status"
              style={{
                padding: "8px 12px",
                borderRadius: "10px",
                background: "var(--mint)",
                color: "var(--accent)",
                fontWeight: 600,
              }}
            >
              Pickup date selected — now click your return (end) date.
            </small>
          )}
          <Calendar
            range={range}
            set={(r) => {
              showDateError("");
              set(r);
            }}
            blocked={(r) => !available(id, r, s.bookings)}
          />
          <div className="between">
            <span>
              {days(r)
                ? days(r) +
                  " day" +
                  (days(r) > 1 ? "s" : "") +
                  " × " +
                  money(i.price)
                : "Rental total"}
            </span>
            <h2>{days(r) ? money(total(r)) : "—"}</h2>
          </div>
          {dateError && <MessageError text={dateError} />}
          {user?.id === i.owner ? (
            <GSAPFlairButton className="btn" href={"/list-item/?id=" + id}>
              Edit your listing
            </GSAPFlairButton>
          ) : !s.allowBookings ? (
            <p>Booking is temporarily paused.</p>
          ) : (
            <div className="pair">
              <GSAPFlairButton
                badge={false}
                className="btn outlineBtn"
                onClick={() => {
                  if (!validDates()) return;
                  library({
                    cart: [...lib.cart.filter((c) => c.item.id !== id), r],
                  });
                  feedback({
                    title: cart ? "Cart updated" : "Added to cart",
                    note: i.title,
                    kind: "cart",
                  });
                  router.push("/cart/");
                }}
              >
                <ShoppingCart />
                {cart ? "Update cart" : "Add to cart"}
              </GSAPFlairButton>
              <GSAPFlairButton
                className="btn"
                onClick={() => {
                  if (!validDates()) return;
                  library({
                    checkout: editing
                      ? lib.checkout.map((o) => (o.item.id === id ? r : o))
                      : [r],
                  });
                  router.push("/checkout/");
                }}
              >
                {editing ? "Apply dates" : "Book now"}
              </GSAPFlairButton>
            </div>
          )}
          <small className="line">
            <Wallet />
            Pay at pickup · Both dates included
          </small>
        </aside>
      </div>
      <section className="suggest" id="reviews">
        <div className="between reviewHead">
          <h2>Rental reviews ({i.count})</h2>
          {canReview && (
            <GSAPFlairButton
              badge={false}
              className="btn outlineBtn"
              onClick={() =>
                user
                  ? write(true)
                  : router.push(
                      "/login/?next=review&item=" + encodeURIComponent(id),
                    )
              }
            >
              <Star size={18} />
              {ownReview ? "Edit my review" : "Write a review"}
            </GSAPFlairButton>
          )}
        </div>
        {canReview && writing && user && (
          <ReviewDialog
            id={id}
            close={() => {
              write(false);
              if (params.get("review"))
                history.replaceState(null, "", product(id) + "#reviews");
            }}
          />
        )}
        <div className="pair">
          {reviews.map((v) => (
            <div className="box stack" key={v.user}>
              <Rating value={v.stars} />
              <p>{v.body}</p>
              <b>{owner(v.user).name}</b>
            </div>
          ))}
          {i.count > reviews.length && (
            <>
              <div className="box stack">
                <Rating value={5} />
                <p>
                  Everything was ready when I arrived. {host.name.split(" ")[0]}{" "}
                  explained how to use it before I left.
                </p>
                <b>Aditi Rao</b>
              </div>
              <div className="box stack">
                <Rating value={i.rating === 5 ? 5 : 4} />
                <p>Great condition and a convenient pickup in {i.area}.</p>
                <b>Rohan Kumar</b>
              </div>
            </>
          )}
          {!i.count && <p>No reviews yet.</p>}
        </div>
      </section>
      <Suggestions omit={id} />
    </main>
  );
}
export function Basket({ checkout = false }: { checkout?: boolean }) {
  const { s, user, items, lib, library, update, owner, feedback, ask } =
    useMarket();
  const router = useRouter();
  const [payMode, setPayMode] = useState<"pickup" | "upi" | "card">("pickup");
  const [paying, setPaying] = useState(false);
  const list = checkout ? lib.checkout : lib.cart;
  const invalid = (r: Rental) =>
    r.start < dateKey(new Date()) ||
    !available(r.item.id, r, s.bookings) ||
    !items.some(
      (i) =>
        i.id === r.item.id && i.price === r.item.price && i.owner !== user?.id,
    );

  const problem = !s.allowBookings
    ? "Bookings are paused. Your items are still saved."
    : list.some(invalid)
      ? "An item or its dates changed. Review the highlighted rental before continuing."
      : "";
  function submit() {
    if (problem) {
      feedback({ title: "Booking unavailable", note: problem, failed: true });
      return;
    }
    if (!checkout) {
      library({ checkout: list });
      router.push("/checkout/");
      return;
    }
    if (!user || list.some(invalid) || !s.allowBookings) return;
    const finalize = () => {
      const added = list.map((r, index): Booking => ({
        ...r,
        ref: String(Date.now()) + index,
        createdAt: dateKey(new Date()),
        renter: user.id,
        status: r.item.instant ? "Confirmed" : "Pending",
      }));
      update({
        bookings: [...added, ...s.bookings],
        books: {
          ...s.books,
          [user.id]: {
            ...lib,
            checkout: [],
            cart: lib.cart.filter(
              (c) => !list.some((r) => r.item.id === c.item.id),
            ),
          },
        },
      });
      feedback({
        kind: "booking",
        title: "Booking successful",
        note: added.some((b) => b.status === "Pending")
          ? "Request sent — check My bookings for vendor approval."
          : "Confirmed — your pickup details are in My bookings.",
      });
      // Delay navigation so the success toast can be seen
      setTimeout(() => router.replace("/my-bookings/"), 1000);
    };
    if (payMode === "pickup") {
      finalize();
    } else {
      setPaying(true);
      setTimeout(() => {
        setPaying(false);
        finalize();
      }, 2200);
    }
  }
  return (
    <main className="wrap page">
      <Title
        title={checkout ? "Review booking" : "Your cart"}
        sub={
          checkout
            ? "Check your dates and pickup locations before confirming."
            : list.length + (list.length === 1 ? " item" : " items")
        }
      />
      {!list.length ? (
        <Empty
          title={checkout ? "Nothing to confirm" : "Your cart is empty"}
          sub="Choose an item and your rental dates to get started."
        >
          <GSAPFlairButton className="btn" href={checkout ? "/cart/" : "/"}>
            {checkout ? "View cart" : "Explore rentals"}
          </GSAPFlairButton>
        </Empty>
      ) : (
        <div className="split">
          <section className="stack">
            {list.map((r) => (
              <div className="box order" key={r.item.id}>
                <img src={r.item.image} alt="" />
                <div className="stack">
                  <div className="between">
                    <Link href={product(r.item.id)}>
                      <h3>{r.item.title}</h3>
                    </Link>
                    <b>{money(total(r))}</b>
                  </div>
                  <p>
                    {owner(r.item.owner).name} · {r.item.area}, {r.item.city}
                  </p>
                  <div className="line meta">
                    <CalendarDays />
                    {dates(r)} · {days(r)} × {money(r.item.price)}
                  </div>
                  {invalid(r) && (
                    <span className="danger">
                      Check the current listing and dates before continuing.
                    </span>
                  )}
                  <div className="line">
                    <Link
                      className="link"
                      href={
                        product(r.item.id) +
                        (checkout ? "&edit=checkout" : "&edit=cart")
                      }
                    >
                      Edit dates
                    </Link>
                    {!checkout && (
                      <GSAPFlairButton
                        variant="control"
                        tone="danger"
                        className="danger line"
                        onClick={() => ask({ kind: "remove", rental: r })}
                      >
                        <Trash2 size={16} />
                        Remove
                      </GSAPFlairButton>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {checkout && (
              <div
                className="box stack"
                style={{
                  gap: "14px",
                  border: "1px solid color-mix(in srgb, var(--accent) 35%, var(--stroke))",
                  background:
                    "linear-gradient(135deg, color-mix(in srgb, var(--accent) 10%, var(--surface)), var(--surface))",
                }}
              >
                <div className="line" style={{ gap: "12px", alignItems: "center" }}>
                  <span
                    style={{
                      width: "36px",
                      height: "36px",
                      borderRadius: "50%",
                      background: "var(--mint)",
                      color: "var(--accent)",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    <MapPin size={18} />
                  </span>
                  <div className="stack" style={{ gap: "2px" }}>
                    <h3 style={{ margin: 0 }}>Pickup contact</h3>
                    <small style={{ color: "var(--muted)" }}>
                      Your pickup point contact
                    </small>
                  </div>
                </div>
                <div
                  className="between"
                  style={{
                    padding: "12px 14px",
                    borderRadius: "16px",
                    background: "var(--wash)",
                    border: "1px solid var(--stroke)",
                    gap: "12px",
                  }}
                >
                  <div className="line" style={{ gap: "14px", alignItems: "center" }}>
                    <span
                      style={{
                        width: "46px",
                        height: "46px",
                        borderRadius: "50%",
                        background: "var(--mint)",
                        color: "var(--accent)",
                        border: "2px solid var(--accent)",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 800,
                        fontSize: "18px",
                        flexShrink: 0,
                      }}
                    >
                      {(user?.name || "Y").charAt(0).toUpperCase()}
                    </span>
                    <div
                      className="stack"
                      style={{
                        gap: "3px",
                        paddingLeft: "12px",
                        borderLeft: "1px solid var(--stroke)",
                      }}
                    >
                      <b style={{ fontSize: "16px" }}>{user?.name}</b>
                      <small
                        className="line"
                        style={{ gap: "6px", color: "var(--muted)" }}
                      >
                        <Phone size={13} />
                        {user?.phone || user?.email}
                      </small>
                    </div>
                  </div>
                  <Link
                    href="/profile/?next=/checkout/"
                    aria-label="Edit profile"
                    style={{
                      width: "36px",
                      height: "36px",
                      borderRadius: "10px",
                      border: "1px solid var(--stroke)",
                      background: "var(--surface)",
                      color: "var(--ink)",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Pencil size={15} />
                  </Link>
                </div>
              </div>
            )}
          </section>
          <aside className="box stack reserve">
            <h2>Order summary</h2>
            <div className="between">
              <p>Rental subtotal</p>
              {money(amount(list))}
            </div>
            <div className="between">
              <p>Due now</p>₹0
            </div>
            <div className="between rule">
              <b>Pay at pickup</b>
              <h2>{money(amount(list))}</h2>
            </div>
            {list.some((r) => !r.item.instant) && (
              <small>Some items require vendor approval.</small>
            )}
            {checkout && (
              <div className="stack" style={{ gap: "8px", marginTop: "4px" }}>
                <small style={{ fontWeight: 700, color: "var(--muted)" }}>
                  Payment method
                </small>
                <div className="line" style={{ gap: "8px", flexWrap: "wrap" }}>
                  {(
                    [
                      ["pickup", "Pay at pickup"],
                      ["upi", "UPI"],
                      ["card", "Card"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPayMode(id)}
                      style={{
                        padding: "7px 12px",
                        borderRadius: "10px",
                        border:
                          payMode === id
                            ? "1.5px solid var(--accent)"
                            : "1px solid var(--stroke)",
                        background:
                          payMode === id ? "var(--mint)" : "var(--wash)",
                        color:
                          payMode === id ? "var(--accent)" : "var(--ink)",
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {problem && <MessageError text={problem} />}
            <GSAPFlairButton className="btn" onClick={submit}>
              {!s.allowBookings
                ? "Bookings paused"
                : checkout
                  ? "Confirm booking"
                  : "Review booking"}
            </GSAPFlairButton>
            <Link className="link text-center" href={checkout ? "/cart/" : "/"}>
              {checkout ? "View cart" : "Continue exploring"}
            </Link>
          </aside>
        </div>
      )}
      {!checkout && <Suggestions />}
      {paying && (
        <div
          className="bookingModalBackdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirming payment"
        >
          <div className="bookingModalCard" style={{ gap: "14px" }}>
            <div
              style={{
                width: "68px",
                height: "68px",
                borderRadius: "50%",
                border: "3px solid var(--mint)",
                borderTopColor: "var(--accent)",
                display: "grid",
                placeItems: "center",
                animation: "spin 1s linear infinite",
              }}
            >
              <Wallet size={26} style={{ color: "var(--accent)" }} />
            </div>
            <h2 className="bookingModalTitle" style={{ margin: 0 }}>
              Confirming your payment...
            </h2>
            <p className="bookingModalSub" style={{ margin: 0 }}>
              This usually takes a few seconds. Please don&apos;t close this
              page.
            </p>
            <div
              className="between"
              style={{
                width: "100%",
                padding: "12px 14px",
                borderRadius: "14px",
                background: "var(--wash)",
                border: "1px solid var(--stroke)",
                fontSize: "13px",
              }}
            >
              <span>
                {payMode === "upi" ? "UPI App" : "Card"} → Bank →{" "}
                <b>YOKI RentHub</b>
              </span>
              <b>{money(amount(list))}</b>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
export function OrderRows({
  list,
  manage = false,
}: {
  list: Booking[];
  manage?: boolean;
}) {
  const { s, user, update, owner, notify, feedback, ask } = useMarket();
  const [review, choose] = useState("");
  const router = useRouter();
  const [payMode, setPayMode] = useState<"pickup" | "upi" | "card">("pickup");
  const [paying, setPaying] = useState(false);

  function change(b: Booking, status: Booking["status"]) {
    update({
      bookings: s.bookings.map((o) => (o.ref === b.ref ? { ...o, status } : o)),
    });
    if (status === "Cancelled")
      feedback({
        kind: "cancelled",
        title: "Booking cancelled",
        note: b.item.title,
      });
    else notify("Booking " + status.toLowerCase());
  }
  return (
    <div className="stack">
      {list.map((b) => (
        <div
          className="box order"
          key={b.ref}
          style={{ cursor: "pointer" }}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a, button")) return;
            router.push(
              `/order-details/?ref=${encodeURIComponent(b.ref)}${manage ? "&from=admin" : ""}`,
            );
          }}
        >
          <img alt="" src={b.item.image} />
          <div className="stack">
            <div className="between">
              <h3>{b.item.title}</h3>
              <span className={"tag " + b.status}>{b.status}</span>
            </div>
            <p>
              {manage ? owner(b.renter).name : owner(b.item.owner).name} ·{" "}
              {b.item.area}, {b.item.city}
            </p>
            <div className="line meta">
              <CalendarDays />
              {dates(b)} · {days(b)} {days(b) === 1 ? "day" : "days"} ·{" "}
              <b>{money(total(b))}</b>
            </div>
            <div className="line actions">
              <Link
                className="link"
                href={`/order-details/?ref=${encodeURIComponent(b.ref)}${manage ? "&from=admin" : ""}`}
              >
                Order details
              </Link>
              {!manage && b.item.owner !== -2 && s.allowMessages && (
                <Link className="link" href={conversation(b.item.id)}>
                  Message vendor
                </Link>
              )}
              {manage && b.status === "Pending" && (
                <GSAPFlairButton
                  variant="control"
                  className="link"
                  onClick={() => change(b, "Confirmed")}
                >
                  Approve
                </GSAPFlairButton>
              )}
              {b.status === "Confirmed" && b.start <= dateKey(new Date()) && (
                <GSAPFlairButton
                  variant="control"
                  className="link"
                  onClick={() => change(b, "Returned")}
                >
                  Mark returned
                </GSAPFlairButton>
              )}
              {["Confirmed", "Pending"].includes(b.status) && (
                <GSAPFlairButton
                  variant="control"
                  tone="danger"
                  className="danger"
                  onClick={() => ask({ kind: "cancel", booking: b })}
                >
                  Cancel booking
                </GSAPFlairButton>
              )}
              {b.status === "Returned" &&
                !manage &&
                s.allowReviews &&
                !s.reviews.some(
                  (v) => v.id === b.item.id && v.user === user?.id,
                ) && (
                  <GSAPFlairButton
                    variant="control"
                    className="link"
                    onClick={() => {
                      choose(b.item.id);
                    }}
                  >
                    Write a review
                  </GSAPFlairButton>
                )}
            </div>
          </div>
        </div>
      ))}
      {review && user && s.allowReviews && (
        <ReviewDialog id={review} close={() => choose("")} />
      )}
    </div>
  );
}
function ReviewDialog({ id, close }: { id: string; close: () => void }) {
  const { s, user, update, notify } = useMarket();
  const existing = s.reviews.find((r) => r.id === id && r.user === user?.id);
  const [stars, rate] = useState(existing?.stars ?? 5);
  const [body, setBody] = useState(existing?.body ?? "");
  const [removing, remove] = useState(false);
  if (!user || !s.allowReviews || existing?.muted) return null;
  return (
    <Modal
      title={existing ? "Edit your review" : "Review this rental"}
      close={close}
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!body.trim()) return;
          update({
            reviews: [
              { id, user: user.id, stars, body: body.trim() },
              ...s.reviews.filter((r) => r !== existing),
            ],
          });
          close();
          notify(existing ? "Review updated" : "Review posted");
        }}
      >
        <div className="line reviewStars" role="group" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <GSAPFlairButton
              variant="control"
              key={n}
              aria-label={n + (n === 1 ? " star" : " stars")}
              aria-pressed={stars === n}
              type="button"
              onClick={() => rate(n)}
            >
              <Star fill={n <= stars ? "currentColor" : "none"} />
            </GSAPFlairButton>
          ))}
          <b>{stars}/5</b>
        </div>
        <label>
          Your review
          <textarea
            required
            maxLength={600}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="How was your rental?"
          />
        </label>
        <GSAPFlairButton className="btn" disabled={!body.trim()}>
          {existing ? "Save changes" : "Publish review"}
        </GSAPFlairButton>
        {existing &&
          (removing ? (
            <div className="between">
              <GSAPFlairButton
                variant="control"
                tone="danger"
                type="button"
                className="link"
                onClick={() => remove(false)}
              >
                Keep review
              </GSAPFlairButton>
              <GSAPFlairButton
                variant="control"
                tone="danger"
                type="button"
                className="danger"
                onClick={() => {
                  update({ reviews: s.reviews.filter((r) => r !== existing) });
                  close();
                  notify("Review removed");
                }}
              >
                Confirm removal
              </GSAPFlairButton>
            </div>
          ) : (
            <GSAPFlairButton
              variant="control"
              tone="danger"
              type="button"
              className="danger"
              onClick={() => remove(true)}
            >
              Remove my review
            </GSAPFlairButton>
          ))}
      </form>
    </Modal>
  );
}
export function Orders() {
  const { s, user } = useMarket();
  const [tab, set] = useState("All");
  const activeUser = user ?? s.users.find((u) => u.id === s.uid);
  if (!activeUser)
    return (
      <main className="wrap page">
        <Title title="My bookings" />
        <Empty
          title="Sign in to view your bookings"
          sub="Track pickup dates, requests and returns in one place."
        >
          <GSAPFlairButton href="/login/?next=my-bookings" className="btn">
            Log in or sign up
          </GSAPFlairButton>
        </Empty>
        <Suggestions />
      </main>
    );
  const list = s.bookings.filter(
    (b) => b.renter === activeUser.id && (tab === "All" || b.status === tab),
  );
  return (
    <main className="wrap page">
      <Title
        title="My bookings"
        sub="Track requests, pickup dates and returns."
      />
      <div className="tabs mb-6">
        {["All", "Confirmed", "Pending", "Returned", "Cancelled"].map((v) => (
          <GSAPFlairButton
            variant="control"
            className={v === tab ? "selected" : ""}
            key={v}
            onClick={() => set(v)}
          >
            {v}
          </GSAPFlairButton>
        ))}
      </div>
      {list.length ? (
        <OrderRows list={list} />
      ) : (
        <Empty
          title={
            tab === "All"
              ? "No bookings yet"
              : "No " + tab.toLowerCase() + " bookings"
          }
          sub="Your rental history will appear here."
        />
      )}
      <Suggestions />
    </main>
  );
}
