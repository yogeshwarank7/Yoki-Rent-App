"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link, { useRouter } from "../navigation";
import { useMarket } from "../shell";
import { ArrowLeft, ChevronRight, MessageCircle, Headphones } from "lucide-react";

const FAQS = [
  {
    q: "How do I cancel a booking & get a refund?",
    a: "You can cancel any Confirmed or Pending booking from My bookings or Order details. Since payment is due at pickup, no upfront amount is charged and any hold is released immediately.",
  },
  {
    q: "Where do I find my pickup details?",
    a: "Open My bookings and tap any booking card to view the vendor name, pickup area, rental dates, and total amount.",
  },
  {
    q: "What if the vendor doesn't respond?",
    a: "Use Message vendor on your booking card to send a direct message, or reach out to our 24/7 live chat support below.",
  },
  {
    q: "Report a problem with a rental",
    a: "Start a live chat with our support team and share your Order # so we can assist you right away.",
  },
];

export default function HelpCenterPage() {
  const { s, user } = useMarket();
  const router = useRouter();
  const params = useSearchParams();
  const fromAdmin = params.get("from") === "admin";
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const myBookings = s.bookings.filter((b) => !user || b.renter === user.id);
  const [messages, setMessages] = useState<
    { from: "support" | "user"; text: string }[]
  >(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("yoki_help_tickets");
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return [
      {
        from: "support",
        text: "Hi! Welcome to YOKI RentHub Support. How can we help you today?",
      },
    ];
  });

  return (
    <main className="wrap page">
      <div className="stack" style={{ gap: "20px" }}>
        <div className="line" style={{ gap: "12px", alignItems: "center" }}>
          <button
            type="button"
            onClick={() =>
              window.location.assign(
                fromAdmin ? "/admin/bookings/" : "/my-bookings/",
              )
            }
            aria-label={fromAdmin ? "Back to Admin bookings" : "Back to My bookings"}
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "50%",
              background: "var(--surface)",
              border: "1px solid var(--stroke)",
              display: "grid",
              placeItems: "center",
              color: "var(--ink)",
              flexShrink: 0,
              cursor: "pointer",
            }}
          >
            <ArrowLeft size={16} />
          </button>
          <h1 style={{ margin: 0, fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 800 }}>
            How can we <span style={{ color: "var(--accent)" }}>help?</span>
          </h1>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            gap: "20px",
            alignItems: "start",
          }}
        >

        <div
          className="box stack"
          style={{
            alignItems: "center",
            textAlign: "center",
            gap: "10px",
            padding: "24px 20px",
          }}
        >
          <span
            style={{
              width: "54px",
              height: "54px",
              borderRadius: "50%",
              background: "var(--mint)",
              color: "var(--accent)",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Headphones size={26} />
          </span>
          <b style={{ fontSize: "18px" }}>We&apos;re here to help</b>
          <small style={{ color: "var(--accent)", fontWeight: 600 }}>
            ● Online now
          </small>
          <small style={{ color: "var(--muted)", maxWidth: "340px" }}>
            Ask about bookings, pickup details, cancellations, refunds, or
            vendor support.
          </small>
          <button
            type="button"
            onClick={() => {
              window.location.assign("/live-chat/");
            }}
            style={{
              width: "100%",
              marginTop: "6px",
              padding: "12px 18px",
              borderRadius: "12px",
              border: "none",
              background: "#007652",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "15px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              cursor: "pointer",
            }}
          >
            <MessageCircle size={18} />
            Chat with us
          </button>

          {chatOpen && (
            <div
              className="stack"
              style={{ width: "100%", gap: "8px", marginTop: "8px", textAlign: "left" }}
            >
              {myBookings.length > 0 && (
                <select
                  aria-label="Choose an order to ask about"
                  defaultValue=""
                  onChange={(e) => {
                    const ref = e.target.value;
                    if (!ref) return;
                    const b = myBookings.find((x) => x.ref === ref);
                    if (!b) return;
                    const msg = `Need help with Order #${b.ref} (${b.item.title}, ${b.start} – ${b.end}, Status: ${b.status})`;
                    setMessages((prev) => {
                      const next = [...prev, { from: "user" as const, text: msg }];
                      try {
                        localStorage.setItem("yoki_help_tickets", JSON.stringify(next));
                      } catch {}
                      return next;
                    });
                    e.target.value = "";
                  }}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "10px",
                    border: "1px solid var(--stroke)",
                    background: "var(--wash)",
                    color: "var(--ink)",
                    fontSize: "13px",
                  }}
                >
                  <option value="">Choose an order to ask about...</option>
                  {myBookings.map((b) => (
                    <option key={b.ref} value={b.ref}>
                      Order #{b.ref} · {b.item.title} ({b.status})
                    </option>
                  ))}
                </select>
              )}
              <div className="line" style={{ gap: "6px", flexWrap: "wrap" }}>
                {[
                  "Where's my pickup?",
                  "Payment & refund",
                  "Vendor not replying",
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setMessages((prev) => {
                        const next = [
                          ...prev,
                          { from: "user" as const, text: chip },
                        ];
                        try {
                          localStorage.setItem(
                            "yoki_help_tickets",
                            JSON.stringify(next),
                          );
                        } catch {}
                        return next;
                      });
                    }}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "999px",
                      border: "1px solid var(--accent)",
                      background: "var(--mint)",
                      color: "var(--accent)",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <div
                className="stack"
                style={{
                  gap: "6px",
                  maxHeight: "200px",
                  overflowY: "auto",
                  padding: "10px",
                  borderRadius: "12px",
                  background: "var(--wash)",
                }}
              >
                <small
                  style={{
                    textAlign: "center",
                    color: "var(--muted)",
                    fontSize: "11px",
                    marginBottom: "4px",
                  }}
                >
                  Today
                </small>
                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      alignSelf:
                        m.from === "user" ? "flex-end" : "flex-start",
                      background:
                        m.from === "user" ? "#007652" : "var(--surface)",
                      color: m.from === "user" ? "#ffffff" : "var(--ink)",
                      padding: "8px 12px",
                      borderRadius: "12px",
                      fontSize: "13px",
                      maxWidth: "85%",
                    }}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
              <form
                className="line"
                style={{ gap: "8px" }}
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = chatInput.trim();
                  if (!q) return;
                  setMessages((prev) => {
                    const next = [
                      ...prev,
                      { from: "user" as const, text: q },
                    ];
                    try {
                      localStorage.setItem(
                        "yoki_help_tickets",
                        JSON.stringify(next),
                      );
                    } catch {}
                    return next;
                  });
                  setChatInput("");
                }}
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type your message..."
                  style={{ flex: 1 }}
                />
                <button type="submit" className="btn" style={{ padding: "8px 14px" }}>
                  Send
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="stack" style={{ gap: "8px" }}>
          <small style={{ fontWeight: 700, color: "var(--muted)" }}>
            Quick answers
          </small>
          <div className="box stack" style={{ padding: "4px 0", gap: 0 }}>
            {FAQS.map((item, idx) => (
              <div
                key={item.q}
                style={{
                  borderBottom:
                    idx < FAQS.length - 1 ? "1px solid var(--stroke)" : "none",
                }}
              >
                <button
                  type="button"
                  className="between"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  style={{
                    width: "100%",
                    padding: "13px 16px",
                    background: "transparent",
                    border: "none",
                    color: "var(--ink)",
                    textAlign: "left",
                    fontWeight: 600,
                    fontSize: "14px",
                    cursor: "pointer",
                  }}
                >
                  <span>{item.q}</span>
                  <ChevronRight
                    size={16}
                    style={{
                      flexShrink: 0,
                      transform: openFaq === idx ? "rotate(90deg)" : "none",
                      transition: "transform 0.2s ease",
                    }}
                  />
                </button>
                {openFaq === idx && (
                  <p
                    style={{
                      margin: "0 16px 12px",
                      fontSize: "13px",
                      color: "var(--muted)",
                      lineHeight: 1.5,
                    }}
                  >
                    {item.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
        </div>

        <small style={{ textAlign: "center", color: "var(--muted)" }}>
          Still stuck?{" "}
          <Link href="/messages/" className="link">
            Message vendor
          </Link>{" "}
          or email support@yokirenthub.test
        </small>
      </div>
    </main>
  );
}
