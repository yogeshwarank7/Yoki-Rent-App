"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";

import { useRouter } from "next/navigation";
import { LogOut, LayoutDashboard, Store, LogIn, Trash2 } from "lucide-react";
import Link from "./navigation";
import { Avatar, Title, useMarket, useLogout } from "./shell";
import { useValidation } from "./forms";
import { CityField } from "./location";
export function Profile() {
  const { s, user, update, notify, ask } = useMarket();
  const router = useRouter();

  const logout = useLogout();
  const { validate, field, message } = useValidation();
  if (!user) return null;
  return (
    <main className="wrap page">
      <Title title="My profile" />
      <div className="profileLayout">
        <aside className="box stack">
          <Avatar user={user} />
          <h2>{user.name}</h2>
          <small>{user.email}</small>
          <span className="tag">{user.role}</span>
          {user.role !== "vendor" ? (
            <Link className="line" href="/dashboard/">
              <LayoutDashboard />
              My dashboard
            </Link>
          ) : (
            <Link className="line" href="/vendor/dashboard/">
              <Store />
              Vendor dashboard
            </Link>
          )}
          <Link className="line" href="/login/">
            <LogIn />
            Switch account
          </Link>
          <GSAPFlairButton
            variant="control"
            tone="danger"
            className="danger line"
            onClick={logout}
          >
            <LogOut />
            Log out
          </GSAPFlairButton>
        </aside>
        <form
          noValidate
          className="box stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!validate(e))
              return notify("Check the highlighted profile details", true);
            const f = new FormData(e.currentTarget);
            const name = String(f.get("name")).trim(),
              phone = String(f.get("phone")),
              city = String(f.get("city"));
            if (!name) return notify("Enter your name");
            update({
              ...(city !== user.city ? { city, pickupSelected: true } : {}),
              users: s.users.map((u) =>
                u.id === user.id ? { ...u, name, phone, city } : u,
              ),
            });
            notify("Profile updated");
            const next =
              typeof window !== "undefined"
                ? new URLSearchParams(window.location.search).get("next")
                : null;
            if (next) {
              router.push(next);
            }
          }}
        >
          <h2>Personal details</h2>
          <label>
            Full name
            <input
              required
              {...field("name")}
              maxLength={50}
              defaultValue={user.name}
            />
            {message("name")}
          </label>
          <label>
            Account email
            <input disabled value={user.email} />
          </label>
          <label>
            Phone number
            <input
              {...field("phone")}
              type="tel"
              placeholder="+91"
              maxLength={18}
              defaultValue={user.phone}
            />
            {message("phone")}
          </label>
          <CityField key={user.city} value={user.city} label="Home city" />
          <GSAPFlairButton className="btn self-start">
            Save changes
          </GSAPFlairButton>
          <div className="deleteArea">
            <div>
              <h3>Delete account</h3>
              <p>Remove your account and saved data from this browser.</p>
            </div>
            <GSAPFlairButton
              badge={false}
              tone="danger"
              type="button"
              className="btn remove"
              onClick={() =>
                ask({ kind: "delete", userId: user.id, email: user.email })
              }
            >
              <Trash2 size={16} />
              Delete account
            </GSAPFlairButton>
          </div>
        </form>
      </div>
    </main>
  );
}
