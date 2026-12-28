"use client";

import { useEffect, useRef, useState } from "react";
import Link from "../navigation";
import { useMarket } from "../shell";
import { ArrowLeft, Headphones } from "lucide-react";

export default function LiveChatPage() {
  const { s, user } = useMarket();
  const [chatInput, setChatInput] = useState("");
  const chatBoxRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [messages]);

  function send(text: string) {
    const q = text.trim();
    if (!q) return;
    setMessages((prev) => {
      const next = [...prev, { from: "user" as const, text: q }];
      try {
        localStorage.setItem("yoki_help_tickets", JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  return (
    <main className="wrap page" style={{ paddingTop: "96px" }}>
      <div
        className="stack"
        style={{
          gap: "14px",
          minHeight: "calc(100vh - 140px)",
          justifyContent: "space-between",
        }}
      >
        <div className="between" style={{ paddingBottom: "10px", borderBottom: "1px solid var(--stroke)" }}>
          <div className="line" style={{ gap: "12px", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => window.location.assign("/help-center/")}
              aria-label="Back to Help Center"
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                background: "var(--wash)",
                border: "1px solid var(--stroke)",
                display: "grid",
                placeItems: "center",
                color: "var(--ink)",
                cursor: "pointer",
              }}
            >
              <ArrowLeft size={16} />
            </button>
            <span
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "50%",
                background: "var(--mint)",
                color: "var(--accent)",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Headphones size={18} />
            </span>
            <div className="stack" style={{ gap: "1px" }}>
              <b>YOKI RentHub Live Support</b>
              <small style={{ color: "var(--accent)", fontWeight: 600 }}>
                ● Online now
              </small>
            </div>
          </div>
        </div>

        <div className="stack" style={{ gap: "10px", flex: 1 }}>
          {myBookings.length > 0 && (
            <select
              aria-label="Choose an order to ask about"
              defaultValue=""
              onChange={(e) => {
                const ref = e.target.value;
                if (!ref) return;
                const b = myBookings.find((x) => x.ref === ref);
                if (!b) return;
                send(
                  `Need help with Order #${b.ref} (${b.item.title}, ${b.start} – ${b.end}, Status: ${b.status})`,
                );
                e.target.value = "";
              }}
              style={{
                width: "100%",
                padding: "9px 12px",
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
            {["Where's my pickup?", "Payment & refund", "Vendor not replying"].map(
              (chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => send(chip)}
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
              ),
            )}
          </div>

          <div
            ref={chatBoxRef}
            className="stack"
            style={{
              gap: "8px",
              flex: 1,
              maxHeight: "calc(100vh - 340px)",
              overflowY: "auto",
              padding: "12px",
              borderRadius: "12px",
              background: "var(--wash)",
            }}
          >
            <small
              style={{
                textAlign: "center",
                color: "var(--muted)",
                fontSize: "11px",
              }}
            >
              Today
            </small>
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.from === "user" ? "flex-end" : "flex-start",
                  background: m.from === "user" ? "#007652" : "var(--surface)",
                  color: m.from === "user" ? "#ffffff" : "var(--ink)",
                  padding: "9px 13px",
                  borderRadius: "12px",
                  fontSize: "14px",
                  maxWidth: "80%",
                }}
              >
                {m.text}
              </div>
            ))}
          </div>
        </div>

        <form
          className="line"
          style={{ gap: "8px" }}
          onSubmit={(e) => {
            e.preventDefault();
            send(chatInput);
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
          <button
            type="submit"
            style={{
              padding: "10px 18px",
              borderRadius: "10px",
              border: "none",
              background: "#007652",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Send
          </button>
        </form>
      </div>
    </main>
  );
}
