"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import {
  CalendarDays,
  Heart,
  ShoppingCart,
  UserRound,
  Store,
} from "lucide-react";
import Link from "./navigation";
import { Title, Empty, useMarket } from "./shell";
import { OrderRows } from "./rentals";
import { Cards } from "./cards";
export function Dashboard() {
  const { user, s, lib, items } = useMarket();
  const recent = s.bookings.filter((b) => b.renter === user?.id);
  return (
    <main className="wrap page">
      <Title
        title={"Welcome, " + user?.name.split(" ")[0]}
        sub="Your rental dashboard"
      >
        <GSAPFlairButton
          badge={false}
          href="/profile/"
          className="btn outlineBtn"
        >
          <UserRound />
          My profile
        </GSAPFlairButton>
      </Title>
      <div className="stats">
        {[
          {
            label: "My bookings",
            href: "/my-bookings/",
            n: recent.length,
            Icon: CalendarDays,
          },
          {
            label: "Wishlist",
            href: "/wishlist/",
            n: lib.saved.length,
            Icon: Heart,
          },
          {
            label: "Cart",
            href: "/cart/",
            n: lib.cart.length,
            Icon: ShoppingCart,
          },
        ].map(({ label, href, n, Icon }) => (
          <Link className="box" href={href} key={label}>
            <div className="symbol">
              <Icon />
            </div>
            <div>
              <small>{label}</small>
              <strong>{n}</strong>
            </div>
          </Link>
        ))}
      </div>
      <section className="suggest">
        <h2>Recent bookings</h2>
        {recent.length ? (
          <OrderRows list={recent.slice(0, 3)} />
        ) : (
          <Empty
            title="Your next rental starts here"
            sub="Choose your gear and select dates to book it."
          />
        )}
      </section>
      <section className="suggest">
        <h2>Explore {s.city}</h2>
        <Cards items={items.filter((i) => i.city === s.city).slice(0, 4)} />
      </section>
    </main>
  );
}
