"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import { FormEvent, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "./navigation";
import Link from "./navigation";
import {
  Check,
  Store,
  UserRound,
  ShieldCheck,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";
import { User, emptyLibrary } from "./model";
import { useValidation } from "./forms";
import { MessageError } from "./motion";
import { Logo, Theme, useMarket } from "./shell";

// Local demo adapter. Replace with a server session when integrating authentication.
async function verifier(password: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: enc.encode(salt),
      iterations: 600000,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
export function Auth({
  signup = false,
  vendor = false,
  admin = false,
}: {
  signup?: boolean;
  vendor?: boolean;
  admin?: boolean;
}) {
  const { s, items, update, feedback } = useMarket();
  const { validate, field, message, clear } = useValidation();
  const params = useSearchParams();
  const next = params.get("next") || "";
  const wanted =
    next === "wishlist"
      ? items.find((i) => i.id === params.get("save"))
      : undefined;
  const review =
    next === "review"
      ? items.find((i) => i.id === params.get("item"))
      : undefined;
  const resume = next
    ? "?next=" +
      encodeURIComponent(next) +
      (wanted
        ? "&save=" + encodeURIComponent(wanted.id)
        : review
          ? "&item=" + encodeURIComponent(review.id)
          : "")
    : "";
  const router = useRouter();
  const [error, setError] = useState("");
  function fail(text: string) {
    setError(text);
    if (text)
      feedback({
        title: signup ? "Couldn’t create account" : "Sign-in failed",
        note: text,
        failed: true,
      });
  }
  const [busy, wait] = useState(false);
  const [visible, reveal] = useState(false);
  const role = vendor ? "vendor" : "customer";
  const attempt = useRef(0);
  useLayoutEffect(() => {
    fail("");
    clear();
    reveal(false);
    wait(false);
    return () => {
      attempt.current++;
    };
  }, [vendor]);
  const intro = signup ? "Create an account" : "Sign in";
  const suffix = signup ? "signup/" : "login/";
  const adminEmail = "yoki@gmail.com";
  function enter(user?: User) {
    if (admin) {
      update({ admin: true });
      feedback({
        title: "Signed in",
        kind: "login",
        note: "Welcome to the admin console.",
      });
      router.replace("/admin/");
      return;
    }
    if (!user || user.disabled)
      return fail(
        "Account unavailable. Check the email, password and account type.",
      );
    const guest = s.books[-1],
      books = { ...s.books };
    if (guest && s.uid === null) {
      const old = books[user.id] || emptyLibrary;
      books[user.id] = {
        ...old,
        saved: Array.from(new Set([...old.saved, ...guest.saved])),
        cart: [
          ...old.cart.filter(
            (r) => !guest.cart.some((c) => c.item.id === r.item.id),
          ),
          ...guest.cart,
        ],
        checkout: guest.checkout,
      };
      delete books[-1];
    }
    if (wanted) {
      const previous = books[user.id] || emptyLibrary;
      books[user.id] = {
        ...previous,
        saved: [...new Set([wanted.id, ...previous.saved])],
      };
    }
    update({
      uid: user.id,
      books,
      users: signup ? [...s.users, user] : s.users,
    });
    feedback({
      title: signup ? "Account created" : "Signed in",
      kind: signup ? "created" : "login",
      note: wanted
        ? wanted.title + " added to wishlist."
        : "Welcome" +
          (signup ? "" : " back") +
          ", " +
          user.name.split(" ")[0] +
          ".",
    });
    const target = [
      "wishlist",
      "checkout",
      "my-bookings",
      "profile",
      "dashboard",
      "messages",
      "list-item",
    ].includes(next)
      ? "/" + next + "/"
      : vendor
        ? "/vendor/dashboard/"
        : "/dashboard/";
    router.replace(
      review
        ? "/rental/?id=" + encodeURIComponent(review.id) + "&review=1#reviews"
        : target,
    );
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validate(e)) {
      feedback({
        title: signup ? "Couldn’t create account" : "Sign-in failed",
        note: "Check the highlighted fields and try again.",
        failed: true,
      });
      return;
    }
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim().toLowerCase(),
      password = String(form.get("password")),
      name = String(form.get("name")).trim();
    fail("");
    const request = ++attempt.current;
    wait(true);
    try {
      if (admin) {
        if (
          email === adminEmail &&
          (await verifier(password, "renthub-console-v4")) ===
            "Q8lnko8Q+YDsFZ5gFmiQya6tsXoA9ONuGHCN6b7PMe4="
        ) {
          if (request === attempt.current) enter();
        } else fail("Invalid administrator credentials.");
        return;
      }
      const user = s.users.find((u) => u.email === email && u.role === role);
      if (signup) {
        if (user || email === adminEmail)
          return fail("That email is already in use for this role.");
        if (!name) return fail("Enter your full name.");
        if (password !== form.get("confirm"))
          return fail("Passwords must match.");
        const salt = crypto.randomUUID();
        const digest = await verifier(password, salt);
        if (request !== attempt.current) return;
        enter({
          id: Date.now(),
          email,
          name,
          city: s.city,
          role,
          salt,
          verifier: digest,
        });
      } else if (
        user &&
        (user.salt
          ? (await verifier(password, user.salt)) === user.verifier
          : password === "RentHub!26")
      ) {
        if (request === attempt.current) enter(user);
      } else if (request === attempt.current)
        fail("Check the email, password and account type.");
    } catch {
      if (request === attempt.current)
        fail("Local sign-in needs HTTPS or localhost.");
    } finally {
      if (request === attempt.current) wait(false);
    }
  }
  return (
    <main className={"auth" + (admin ? " staff" : "")}>
      <section className="authSide">
        <Logo />
        <div>
          {admin && <ShieldCheck size={50} />}
          <h1>
            {admin
              ? "Marketplace operations"
              : vendor
                ? "Put your gear to work."
                : "Get out there."}
          </h1>
          <p>
            {admin
              ? "Manage people, listings and rental requests."
              : vendor
                ? "Manage your listings and bookings in one place."
                : "Rent what you need for the next adventure."}
          </p>
        </div>
      </section>
      <section className="authMain">
        <div className="between">
          <Logo />
          <Theme />
        </div>
        <form
          noValidate
          onSubmit={submit}
          className="stack"
          onInput={() => {
            if (error) fail("");
          }}
        >
          {admin && (
            <span className="staffSeal">
              <ShieldCheck /> YOKI RentHub
            </span>
          )}
          {!admin && (
            <div
              className={"roleSwitch" + (vendor ? " isVendor" : "")}
              role="group"
              aria-label="Account type"
            >
              <Link
                aria-current={!vendor ? "page" : undefined}
                href={"/" + suffix + resume}
              >
                <UserRound size={18} /> Customer{" "}
                <Check size={15} className="picked" />
              </Link>
              <Link
                aria-current={vendor ? "page" : undefined}
                href={"/vendor/" + suffix + resume}
              >
                <Store size={18} /> Vendor{" "}
                <Check size={15} className="picked" />
              </Link>
            </div>
          )}
          <h2>
            {admin
              ? "Super admin login"
              : signup
                ? "Create your " + role + " account"
                : "Welcome back"}
          </h2>
          {!admin && (
            <p>
              {signup
                ? "Save your details for faster " +
                  (vendor ? "listing." : "bookings.")
                : vendor
                  ? "Manage your listings, bookings and earnings."
                  : "Access your bookings, messages and wishlist."}
            </p>
          )}
          {admin && (
            <p>Sign in with your administrator account to manage RentHub.</p>
          )}
          {!admin && next === "wishlist" && (
            <p>
              {wanted
                ? intro + " to save " + wanted.title + "."
                : intro + " to open your wishlist."}
            </p>
          )}
          {!admin && next === "checkout" && (
            <p>{intro} to finish your booking. Your dates are saved.</p>
          )}
          {signup && (
            <label>
              Full name
              <input
                {...field("name")}
                autoComplete="name"
                required
                maxLength={50}
                placeholder="Your name"
              />
              {message("name")}
            </label>
          )}
          <label>
            Email address
            <input
              {...field("email")}
              autoComplete="email"
              type="email"
              placeholder="name@example.com"
              required
            />
            {message("email")}
          </label>
          <label>
            Password
            <div className="password">
              <input
                {...field("password")}
                type={visible ? "text" : "password"}
                required
                autoComplete={signup ? "new-password" : "current-password"}
                minLength={8}
                placeholder="At least 8 characters"
              />
              <GSAPFlairButton
                variant="control"
                type="button"
                aria-label="Toggle password"
                className="icon"
                onClick={() => reveal(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </GSAPFlairButton>
            </div>
            {message("password")}
          </label>
          {signup && (
            <label>
              Confirm password
              <input
                {...field("confirm")}
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
              />
              {message("confirm")}
            </label>
          )}
          {error && <MessageError text={error} />}
          <GSAPFlairButton
            className="btn authSubmit"
            aria-busy={busy}
            disabled={busy || (signup && !s.allowSignup)}
          >
            {busy ? (
              <>
                <LoaderCircle className="animate-spin" />
                {signup ? "Creating account" : "Signing in"}
              </>
            ) : signup ? (
              s.allowSignup ? (
                "Create account"
              ) : (
                "Registration paused"
              )
            ) : admin ? (
              "Open admin console"
            ) : (
              "Log in"
            )}
          </GSAPFlairButton>
          {!admin && (
            <p>
              {signup ? "Already a member?" : "New to RentHub?"}{" "}
              <Link
                className="link"
                href={
                  (vendor ? "/vendor/" : "/") +
                  (signup ? "login/" : "signup/") +
                  resume
                }
              >
                {signup ? "Log in" : "Sign up"}
              </Link>
            </p>
          )}
          {!admin && (
            <GSAPFlairButton className="btn browseAction" href="/">
              Continue browsing
            </GSAPFlairButton>
          )}
        </form>
      </section>
    </main>
  );
}
