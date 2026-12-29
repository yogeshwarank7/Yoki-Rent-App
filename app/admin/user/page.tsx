"use client";

import { useSearchParams } from "next/navigation";
import Link from "../../navigation";
import { useMarket, Avatar, Empty, Title } from "../../shell";
import { ArrowLeft, ShieldAlert, ShieldCheck } from "lucide-react";

export default function AdminUserDetailPage() {
  const params = useSearchParams();
  const id = Number(params.get("id"));
  const { s, update, notify } = useMarket();
  const person = s.users.find((u) => u.id === id);

  if (!person) {
    return (
      <main className="wrap page">
        <Title title="User details" sub="Account not found" />
        <Empty title="User not found" sub="This account may have been removed.">
          <Link className="btn" href="/admin/users/">
            Back to People
          </Link>
        </Empty>
      </main>
    );
  }

  const userBookings = s.bookings.filter((b) => b.renter === person.id);
  const userListings = s.own.filter((i) => i.owner === person.id);

  function toggleStatus() {
    if (!person) return;
    const nextDisabled = !person.disabled;
    update({
      users: s.users.map((u) =>
        u.id === person.id ? { ...u, disabled: nextDisabled } : u,
      ),
    });
    notify(nextDisabled ? "Account suspended" : "Account unblocked");
  }

  return (
    <main className="wrap page">
      <div className="stack" style={{ gap: "18px" }}>
        <Link
          href="/admin/users/"
          className="link line"
          style={{ alignSelf: "flex-start", gap: "6px" }}
        >
          <ArrowLeft size={16} />
          Back to People
        </Link>

        <div className="box between" style={{ flexWrap: "wrap", gap: "16px" }}>
          <div className="line" style={{ gap: "14px", alignItems: "center" }}>
            <Avatar user={person} />
            <div className="stack" style={{ gap: "4px" }}>
              <div className="line" style={{ gap: "8px", alignItems: "center" }}>
                <h1 style={{ margin: 0, fontSize: "24px" }}>{person.name}</h1>
                <span className={"tag " + (person.disabled ? "Cancelled" : "Confirmed")}>
                  {person.disabled ? "Suspended" : "Active"}
                </span>
              </div>
              <small style={{ color: "var(--muted)" }}>
                {person.email} · {person.phone || "No phone"} ·{" "}
                {person.city || "Bengaluru"} · {person.role}
              </small>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleStatus}
            style={{
              padding: "10px 18px",
              borderRadius: "10px",
              border: "none",
              background: person.disabled ? "#007652" : "#e33b55",
              color: "#ffffff",
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
            }}
          >
            {person.disabled ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
            {person.disabled ? "Unblock account" : "Suspend / Block"}
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "16px",
          }}
        >
          <div className="box stack" style={{ gap: "8px" }}>
            <h3 style={{ margin: 0 }}>Bookings ({userBookings.length})</h3>
            {userBookings.length ? (
              userBookings.slice(0, 5).map((b) => (
                <div
                  key={b.ref}
                  className="between"
                  style={{
                    paddingTop: "8px",
                    borderTop: "1px solid var(--stroke)",
                  }}
                >
                  <small>
                    <b>{b.item.title}</b> · {b.start}
                  </small>
                  <span className={"tag " + b.status}>{b.status}</span>
                </div>
              ))
            ) : (
              <small style={{ color: "var(--muted)" }}>No bookings yet.</small>
            )}
          </div>

          <div className="box stack" style={{ gap: "8px" }}>
            <h3 style={{ margin: 0 }}>Listings ({userListings.length})</h3>
            {userListings.length ? (
              userListings.slice(0, 5).map((i) => (
                <div
                  key={i.id}
                  className="between"
                  style={{
                    paddingTop: "8px",
                    borderTop: "1px solid var(--stroke)",
                  }}
                >
                  <small>
                    <b>{i.title}</b>
                  </small>
                  <small style={{ color: "var(--muted)" }}>{i.city}</small>
                </div>
              ))
            ) : (
              <small style={{ color: "var(--muted)" }}>No listings yet.</small>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
