"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "../navigation";
import { useMarket, Title, Empty } from "../shell";
import { money } from "../model";
import { CalendarDays, MapPin, MessageCircle, ArrowLeft } from "lucide-react";

export default function OrderDetailsPage() {
  const params = useSearchParams();
  const ref = params.get("ref") || "";
  const fromAdmin = params.get("from") === "admin";
  const { s, owner, ask } = useMarket();
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<
    { from: "support" | "user"; text: string }[]
  >([
    {
      from: "support",
      text: "Hi! Need help with your booking, pickup, or cancellation refund?",
    },
  ]);

  const booking = s.bookings.find((b) => b.ref === ref);

  if (!booking) {
    return (
      <main className="wrap page">
        <Title title="Order details" sub="Booking not found" />
        <Empty
          title="Order not found"
          sub="The booking you are looking for may have been removed."
        >
          <Link className="btn" href="/my-bookings/">
            Back to My bookings
          </Link>
        </Empty>
      </main>
    );
  }

  const vendor = owner(booking.item.owner);
  const totalDays = Math.max(
    1,
    Math.round(
      (new Date(booking.end).getTime() - new Date(booking.start).getTime()) /
        86400000,
    ) + 1,
  );
  const totalAmount = totalDays * booking.item.price;

  const steps =
    booking.status === "Cancelled"
      ? ["Requested", "Cancelled"]
      : ["Requested", "Confirmed", "Picked up", "Returned"];
  const activeStep =
    booking.status === "Cancelled"
      ? 1
      : booking.status === "Pending"
        ? 0
        : booking.status === "Confirmed"
          ? 1
          : booking.status === "Returned"
            ? 3
            : 1;
  const mapQuery = encodeURIComponent(
    `${booking.item.area}, ${booking.item.city}, India`,
  );

  return (
    <main className="wrap page">
      <div className="stack" style={{ gap: "18px" }}>
        <Link
          href={fromAdmin ? "/admin/bookings/" : "/my-bookings/"}
          className="link line"
          style={{ alignSelf: "flex-start", gap: "6px" }}
        >
          <ArrowLeft size={16} />
          {fromAdmin ? "Back to Admin bookings" : "Back to My bookings"}
        </Link>

        <div className="between" style={{ flexWrap: "wrap", gap: "10px" }}>
          <div>
            <small style={{ color: "var(--muted)" }}>
              Order #{booking.ref} · {booking.start} – {booking.end}
            </small>
            <h1 style={{ margin: "4px 0 0", fontSize: "clamp(22px, 4vw, 30px)" }}>
              {booking.item.title}
            </h1>
          </div>
          <span className={"tag " + booking.status}>{booking.status}</span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "18px",
            alignItems: "start",
          }}
        >
          <div className="stack" style={{ gap: "16px" }}>
            <div className="box stack" style={{ gap: "12px" }}>
              <small style={{ fontWeight: 700, color: "var(--muted)" }}>
                Rental progress
              </small>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${steps.length}, 1fr)`,
                  gap: "8px",
                }}
              >
                {steps.map((label, idx) => {
                  const done = idx <= activeStep;
                  return (
                    <div key={label} className="stack" style={{ gap: "6px" }}>
                      <div
                        style={{
                          height: "4px",
                          borderRadius: "999px",
                          background: done
                            ? booking.status === "Cancelled" && idx === 1
                              ? "#e33b55"
                              : "var(--accent)"
                            : "var(--stroke)",
                        }}
                      />
                      <small
                        style={{
                          fontWeight: done ? 700 : 500,
                          color: done ? "var(--ink)" : "var(--muted)",
                          fontSize: "12px",
                        }}
                      >
                        {label}
                      </small>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className="box"
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "16px",
                alignItems: "center",
              }}
            >
              <img
                src={booking.item.image}
                alt={booking.item.title}
                style={{
                  width: "88px",
                  height: "88px",
                  borderRadius: "14px",
                  objectFit: "cover",
                  flexShrink: 0,
                }}
              />
              <div className="stack" style={{ gap: "6px", flex: "1 1 200px" }}>
                <b style={{ fontSize: "17px" }}>{booking.item.title}</b>
                <div className="line" style={{ gap: "6px" }}>
                  <CalendarDays size={15} />
                  <small>
                    {booking.start} – {booking.end} · {totalDays}{" "}
                    {totalDays === 1 ? "day" : "days"} ·{" "}
                    <b>{money(totalAmount)}</b>
                  </small>
                </div>
              </div>
            </div>

            <div className="box stack" style={{ gap: "8px" }}>
              <h3 style={{ margin: 0 }}>Cancellation &amp; Refund Details</h3>
              <p style={{ margin: 0, color: "var(--muted)", lineHeight: 1.5 }}>
                {booking.status === "Cancelled"
                  ? `Booking cancelled. Since payment is due at pickup (${money(totalAmount)}), no amount was charged and any hold is released.`
                  : booking.status === "Returned"
                    ? "Rental completed and returned. No pending charges or refunds."
                    : `Free cancellation before pickup. Pay ${money(totalAmount)} at pickup — no upfront charge.`}
              </p>
              {["Confirmed", "Pending"].includes(booking.status) && (
                <button
                  type="button"
                  className="danger"
                  style={{ alignSelf: "flex-start", marginTop: "4px" }}
                  onClick={() => ask({ kind: "cancel", booking })}
                >
                  Cancel booking
                </button>
              )}
            </div>

            <div className="box stack" style={{ gap: "10px" }}>
              <div className="between" style={{ flexWrap: "wrap", gap: "8px" }}>
                <div className="line" style={{ gap: "8px" }}>
                  <MessageCircle size={18} />
                  <h3 style={{ margin: 0 }}>Help Center &amp; Live Chat</h3>
                </div>
                <Link
                  href={`/help-center/${fromAdmin ? "?from=admin" : ""}`}
                  className="link"
                >
                  Open Help Center
                </Link>
              </div>
              <p style={{ margin: 0, color: "var(--muted)" }}>
                24/7 support for pickup, vendor coordination, and cancellation
                refunds.
              </p>
            </div>
          </div>

          <div className="stack" style={{ gap: "16px" }}>
            <div className="box stack" style={{ gap: "6px" }}>
              <small style={{ fontWeight: 700, color: "var(--muted)" }}>
                Vendor
              </small>
              <b style={{ fontSize: "16px" }}>{vendor.name}</b>
              <small style={{ color: "var(--muted)" }}>
                {vendor.email || "Verified local vendor"}
              </small>
            </div>

            <div className="box stack" style={{ gap: "10px" }}>
              <div className="between">
                <small style={{ fontWeight: 700, color: "var(--muted)" }}>
                  Pickup location
                </small>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                  target="_blank"
                  rel="noreferrer"
                  className="link"
                  style={{ fontSize: "13px" }}
                >
                  View on Map
                </a>
              </div>
              <iframe
                title="Pickup map"
                src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                style={{
                  width: "100%",
                  height: "190px",
                  border: "1px solid var(--stroke)",
                  borderRadius: "12px",
                }}
                loading="lazy"
              />
              <div className="line" style={{ gap: "6px", color: "var(--muted)" }}>
                <MapPin size={15} />
                <small>
                  {booking.item.area}, {booking.item.city}
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
