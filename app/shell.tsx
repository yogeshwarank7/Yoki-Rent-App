"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import { removeAccount } from "./remove-account";
import { expandCatalog, groupStock, type Point } from "./markets";
import markets from "../public/markets.json";
import { ConfirmAction, type Prompt } from "./confirm-action";
import { Feedback, motionAllowed, type Result } from "./motion";
import { gsap } from "gsap";
import previousCatalog from "./previous-catalog.json";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Provider, useSelector, useStore } from "react-redux";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { useRouter } from "./navigation";
import Link from "./navigation";
import {
  Moon,
  Sun,
  Plus,
  ChevronDown,
  ShoppingCart,
  Heart,
  UserRound,
  CalendarDays,
  Compass,
  LayoutDashboard,
  LogOut,
  Store,
  MessageCircle,
  Search,
  LogIn,
} from "lucide-react";
import {
  State,
  Item,
  createMarket,
  patch,
  restore,
  storageKey,
  visibilityBlock,
  Library,
  emptyLibrary,
  User,
  toggle,
  dateKey,
  emptyRange,
} from "./model";

export function useLogout() {
  const { ask } = useMarket();
  return () => ask({ kind: "logout" });
}
export function Logo() {
  return (
    <Link
      className="brand"
      href="/"
      onClick={(e) => {
        e.preventDefault();
        window.location.assign("/");
      }}
    >
      <img src="/icon.svg" width={35} height={38} alt="" />
      <b>YOKI</b>
      <span>RentHub</span>
    </Link>
  );
}
export function Avatar({ user }: { user: User }) {
  return user.id >= 0 && user.id < 4 ? (
    <img className="avatar" src={"/u" + user.id + ".webp"} alt={user.name} />
  ) : (
    <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
  );
}
export const product = (id: string) => "/rental/?id=" + encodeURIComponent(id);
export const conversation = (id: string) =>
  "/messages/?id=" + encodeURIComponent(id);
function SplashLoader({
  dark,
  onDone,
}: {
  dark: boolean;
  onDone?: () => void;
}) {
  const [done, setDone] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const [isDark, setIsDark] = useState(dark);
  const wrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setIsDark(dark);
  }, [dark]);
  useLayoutEffect(() => {
    const finish = () => {
      setDone(true);
      onDone?.();
    };
    const el = wrapRef.current;
    if (!el || !motionAllowed()) {
      finish();
      return;
    }
    const tl = gsap.timeline({ onComplete: finish });
    tl.fromTo(
      el.firstElementChild,
      { opacity: 0 },
      { opacity: 1, duration: 0.25, ease: "power2.out" },
      0,
    )
      .fromTo(
        el.querySelector(".splashCube"),
      { scale: 0.3, rotationY: -180, rotation: -25, opacity: 0 },
      {
        scale: 1,
        rotationY: 0,
        rotation: 0,
        opacity: 1,
        duration: 0.65,
        ease: "back.out(2.2)",
      },
    )
      .fromTo(
        el.querySelectorAll(".splashRing"),
        { scale: 0.65, opacity: 0.85 },
        { scale: 2.3, opacity: 0, duration: 1.0, stagger: 0.14, ease: "power2.out" },
        0.15,
      )
      .fromTo(
        el.querySelector(".splashOrbit"),
        { scale: 0.85, opacity: 0 },
        { scale: 1.04, opacity: 1, duration: 0.55, ease: "power2.out" },
        0,
      )
      .fromTo(
        el.querySelector(".splashText"),
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" },
        0.25,
      )
      .fromTo(
        el.querySelector(".splashBar"),
        { scaleX: 0 },
        { scaleX: 1, duration: 0.75, ease: "power2.inOut" },
        0.2,
      )
      .to(
        el,
        {
          clipPath: "inset(0 0 100% 0)",
          duration: 0.45,
          ease: "power2.inOut",
        },
        0.65,
      );
    const guard = setTimeout(finish, 1150);
    return () => {
      clearTimeout(guard);
      tl.kill();
    };
  }, [mounted]);
  if (done) return null;
  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        display: "grid",
        placeItems: "center",
        background: "#0b1f17",
        pointerEvents: "none",
      }}
    >
      <div className="stack" style={{ alignItems: "center", gap: "20px", opacity: 0 }}>
        <div
          style={{
            position: "relative",
            width: "96px",
            height: "96px",
            display: "grid",
            placeItems: "center",
          }}
        >
          <svg
            className="splashOrbit"
            viewBox="0 0 96 96"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              opacity: 0,
            }}
          >
            <rect
              x="6"
              y="6"
              width="84"
              height="84"
              rx="22"
              fill="none"
              stroke="#10b981"
              strokeWidth="2"
              style={{ filter: "drop-shadow(0 0 10px rgba(16, 185, 129, 0.75))" }}
            />
          </svg>
          <span
            className="splashRing"
            style={{
              position: "absolute",
              inset: "6px",
              borderRadius: "22px",
              border: "1.5px solid #34d399",
              pointerEvents: "none",
            }}
          />
          <span
            className="splashCube"
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              transform: "rotate(45deg)",
              opacity: 0,
              background: "linear-gradient(145deg, rgba(16,185,129,0.28), rgba(0,118,82,0.52))",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(52, 211, 153, 0.55)",
              display: "grid",
              placeItems: "center",
              boxShadow:
                "0 0 44px rgba(16, 185, 129, 0.48), inset 0 1px 1px rgba(255,255,255,0.4)",
            }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" style={{ transform: "rotate(-45deg)" }}>
              <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#34d399" strokeWidth="2" strokeLinejoin="round" />
              <path d="M12 22V12M12 12L21 7M12 12L3 7" stroke="#ffffff" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <div
          className="stack splashText"
          style={{ alignItems: "center", gap: "6px", textAlign: "center", opacity: 0 }}
        >
          <span
            style={{
              fontSize: "24px",
              fontWeight: 800,
              color: "#ffffff",
              letterSpacing: "-0.02em",
            }}
          >
            YOKI <span style={{ color: "#34d399" }}>RentHub</span>
          </span>
          <small
            style={{
              color: "rgba(255, 255, 255, 0.65)",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
            }}
          >
            Local Rentals · Elevated
          </small>
        </div>
        <div
          style={{
            width: "140px",
            height: "3px",
            borderRadius: "999px",
            background: "rgba(255, 255, 255, 0.14)",
            overflow: "hidden",
          }}
        >
          <div
            className="splashBar"
            style={{
              width: "100%",
              height: "100%",
              background: "linear-gradient(90deg, #007652, #34d399)",
              transformOrigin: "left",
              transform: "scaleX(0)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
function AuthSplash({ onDone }: { onDone?: () => void }) {
  const dark = useSelector((s: State) => s.dark);
  const isDark =
    dark ||
    (typeof document !== "undefined" &&
      Boolean(document.querySelector(".app.dark")));
  return <SplashLoader dark={isDark} onDone={onDone} />;
}
export function Root({ children }: { children: ReactNode }) {
  const [store] = useState(createMarket);
  const [client] = useState(() => new QueryClient());
  const [splashDone, setSplashDone] = useState(false);
  return (
    <Provider store={store}>
      <QueryClientProvider client={client}>
        <Frame>
          {!splashDone && <AuthSplash onDone={() => setSplashDone(true)} />}
          {splashDone ? children : null}
        </Frame>
      </QueryClientProvider>
    </Provider>
  );
}

function useData() {
  const router = useRouter();
  const store = useStore<State>();
  const s = useSelector((s: State) => s);
  const [prompt, ask] = useState<Prompt | null>(null);
  const [result, setResult] = useState<(Result & { id: number }) | null>(null);
  const toastId = useRef(0);
  function feedback(next: Result) {
    setResult({ ...next, id: ++toastId.current });
  }
  function notify(title: string, failed = false) {
    feedback({ title, failed });
  }
  const [position, setPosition] = useState<{
    city: string;
    point: Point;
  } | null>(null);
  const api = useQuery<Item[]>({
    queryKey: ["inventory"],
    queryFn: async () => {
      const response = await fetch("/catalog.json");
      if (!response.ok) throw Error();
      return expandCatalog(await response.json(), markets);
    },
    staleTime: Infinity,
    retry: 1,
  });
  const update = (p: Partial<State>) => store.dispatch(patch(p));
  const user = s.users.find((u) => u.id === s.uid && !u.disabled);
  const owner = (id: number): User =>
    s.users.find((u) => u.id === id) ?? {
      id: -2,
      name: "Deleted account",
      email: "",
      role: "customer",
      city: "",
      disabled: true,
    };
  const key = user?.id ?? -1;
  const lib = s.books[key] || emptyLibrary;
  const library = (p: Partial<Library>) =>
    update({ books: { ...s.books, [key]: { ...lib, ...p } } });
  // Retain retired sample listings only when a previous customer still references them.
  const catalog = useMemo(() => {
    const owners = new Set(s.users.map((u) => u.id));
    const ownIDs = new Set(s.own.map((i) => i.id));
    const removed = new Set(s.removed);
    const referenced = new Set([
      ...Object.values(s.books).flatMap((b) => [
        ...b.saved,
        ...b.cart.map((r) => r.item.id),
        ...b.checkout.map((r) => r.item.id),
      ]),
      ...s.bookings.map((b) => b.item.id),
      ...s.messages.map((m) => m.id),
      ...s.reviews.map((r) => r.id),
    ]);
    return [
      ...previousCatalog.filter(
        (i) => referenced.has(i.id) && !ownIDs.has(i.id),
      ),
      ...s.own,
      ...(api.data || []).filter((i) => !ownIDs.has(i.id)),
    ].filter((i) => !removed.has(i.id) && owners.has(i.owner));
  }, [
    api.data,
    s.users,
    s.own,
    s.removed,
    s.reviews,
    s.messages,
    s.books,
    s.bookings,
  ]);
  const items = useMemo(() => {
    const hidden = new Set(s.hidden);
    const reviewsByItem = new Map<string, typeof s.reviews>();
    for (const r of s.reviews) {
      if (r.muted) continue;
      const group = reviewsByItem.get(r.id) ?? [];
      group.push(r);
      reviewsByItem.set(r.id, group);
    }
    return catalog
      .filter((i) => !hidden.has(i.id) && !visibilityBlock(i, s))
      .map((i) => {
        const added = reviewsByItem.get(i.id);
        if (!added) return i;
        return added.length
          ? {
              ...i,
              count: i.count + added.length,
              rating:
                (i.rating * i.count + added.reduce((n, r) => n + r.stars, 0)) /
                (i.count + added.length),
            }
          : i;
      });
  }, [catalog, s.hidden, s.users, s.blockedCategories, s.reviews]);
  const stock = useMemo(() => groupStock(items), [items]);
  function acceptPrompt() {
    if (!prompt) return;
    ask(null);
    if (prompt.kind === "cancel") {
      const b = prompt.booking;
      update({
        bookings: s.bookings.map((o) =>
          o.ref === b.ref ? { ...o, status: "Cancelled" } : o,
        ),
      });
      feedback({
        kind: "cancelled",
        title: "Booking cancelled",
        note: b.item.title,
      });
      return;
    }
    if (prompt.kind === "remove") {
      const id = prompt.rental.item.id;
      const keep = (r: Library["cart"][number]) => r.item.id !== id;
      library({
        cart: lib.cart.filter(keep),
        checkout: lib.checkout.filter(keep),
      });
      feedback({
        title: "Removed from cart",
        note: prompt.rental.item.title,
        kind: "cart",
      });
      return;
    }
    if (prompt.kind === "delete") {
      const next = removeAccount(s, prompt.userId, [
        ...previousCatalog,
        ...(api.data ?? []),
      ]);
      if (!next)
        return feedback({
          failed: true,
          title: "Account not deleted",
          note: "Please sign in again.",
        });
      try {
        const { admin, uid, ...persisted } = { ...s, ...next };
        sessionStorage.removeItem("yoki-listing-draft");
        localStorage.setItem(storageKey, JSON.stringify(persisted));
      } catch {
        return feedback({
          failed: true,
          title: "Account not deleted",
          note: "Check browser storage and try again.",
        });
      }
      update(next);
      feedback({
        title: "Account deleted",
        note: "Your local account has been removed.",
        kind: "deleted",
      });
      router.replace("/");
      return;
    }
    const admin = prompt.kind === "admin";
    if (!admin) sessionStorage.removeItem("yoki-listing-draft");
    update(admin ? { admin: false } : { uid: null });
    feedback({
      title: "Signed out",
      note: admin ? "Your admin session has ended." : "See you next time.",
      kind: "logout",
    });
    router.replace(admin ? "/admin/" : "/");
  }
  const save = (id: string) => {
    if (!user) {
      router.push("/login/?next=wishlist&save=" + encodeURIComponent(id));
      return;
    }
    library({ saved: toggle(lib.saved, id) });
    const removed = lib.saved.includes(id);
    feedback({
      title: removed ? "Removed from wishlist" : "Added to wishlist",
      note: items.find((i) => i.id === id)?.title,
      kind: removed ? "unsaved" : "saved",
    });
  };
  return {
    s,
    store,
    user,
    owner,
    lib,
    library,
    items,
    catalog,
    position,
    setPosition,
    stock,
    api,
    update,
    setResult,
    prompt,
    ask,
    acceptPrompt,
    result,
    feedback,
    notify,
    save,
  };
}
const Context = createContext<ReturnType<typeof useData> | null>(null);
export const useMarket = () => useContext(Context)!;
function Frame({ children }: { children: ReactNode }) {
  const value = useData();
  const { s, store, user, api, notify, update } = value;
  const path = usePathname().replace(/\/$/, "") || "/";
  const router = useRouter();
  const [ready, start] = useState(false);
  useEffect(() => {
    try {
      const state = restore();
      update(
        state.range.start < dateKey(new Date())
          ? { ...state, range: emptyRange }
          : state,
      );
    } catch {
      notify("Could not load saved changes", true);
    }
    let syncing = false;
    const stop = store.subscribe(() => {
      if (syncing) return;
      try {
        const { admin, uid, ...rest } = store.getState();
        sessionStorage.setItem("yoki-session", JSON.stringify(uid));
        localStorage.setItem(storageKey, JSON.stringify(rest));
        sessionStorage.setItem("yoki-console-v4", admin ? "on" : "off");
      } catch {
        notify("Browser storage is full. Changes are temporary.", true);
      }
    });
    // Share marketplace changes across tabs without transferring admin sessions.
    function sync(e: StorageEvent) {
      if (e.storageArea !== localStorage || e.key !== storageKey || !e.newValue)
        return;
      try {
        syncing = true;
        const state = restore();
        if (
          state.uid !== null &&
          !state.users.some((u) => u.id === state.uid && !u.disabled)
        ) {
          state.uid = null;
          sessionStorage.removeItem("yoki-session");
        }
        update(state);
      } catch {
        notify("Could not sync browser changes", true);
      } finally {
        syncing = false;
      }
    }
    window.addEventListener("storage", sync);
    start(true);
    return () => {
      window.removeEventListener("storage", sync);
      stop();
    };
  }, []);

  const admin = path.startsWith("/admin");
  const authPage = /\/(login|signup)$/.test(path);
  const guard =
    path === "/dashboard" && user?.role === "vendor"
      ? "/vendor/dashboard/"
      : admin && path !== "/admin" && !s.admin
        ? "/admin/"
        : path.startsWith("/vendor") && !authPage && user?.role !== "vendor"
          ? "/vendor/login/"
          : !user &&
              ["/profile", "/dashboard", "/wishlist", "/checkout"].includes(
                path,
              )
            ? "/login/?next=" + path.slice(1)
            : "";
  const auth = authPage || guard.includes("/login/");
  useEffect(() => {
    if (
      ready &&
      guard &&
      (location.pathname.replace(/\/$/, "") || "/") === path
    )
      router.replace(guard);
  }, [guard, ready, router, path]);
  useEffect(() => {
    value.ask(null);
  }, [path]);
  return (
    <Context.Provider value={value}>
      <div className={"app" + (s.dark ? " dark" : "")}>
        {api.isError ? (
          <div className="empty">
            <h2>Couldn’t load the catalog</h2>
            <GSAPFlairButton className="btn" onClick={() => api.refetch()}>
              Retry
            </GSAPFlairButton>
          </div>
        ) : (
          <>
            {!auth && !admin && <Header path={path} />}
            <div className="route">{children}</div>
            {!auth && !admin && path !== "/messages" && <Footer />}
          </>
        )}
        {value.prompt && (
          <ConfirmAction
            prompt={value.prompt}
            close={() => value.ask(null)}
            accept={value.acceptPrompt}
          />
        )}
        {value.result && (
          <Feedback
            key={value.result.id}
            result={value.result}
            dismiss={() => value.setResult(null)}
          />
        )}
      </div>
    </Context.Provider>
  );
}
export function Theme() {
  const { s, update } = useMarket();
  const activeVt = useRef<{ skipTransition?: () => void } | null>(null);
  function pour() {
    const next = { dark: !s.dark };
    if (activeVt.current) {
      activeVt.current.skipTransition?.();
      activeVt.current = null;
      update(next);
      return;
    }
    const root = document.querySelector<HTMLElement>(".app");
    if (!root || !motionAllowed()) {
      update(next);
      return;
    }
    const colour = next.dark ? "#161817" : "#fffbf1";
    const veil = document.createElement("div");
    veil.className = "themeVeil";
    veil.setAttribute("aria-hidden", "true");
    veil.style.setProperty("--veil", colour);
    const hi = next.dark ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.92)";
    const mid = next.dark ? "#222624" : "#fffbf1";
    const deep = next.dark ? "#111312" : "#ede4d0";
    veil.innerHTML = `<svg class="themeDrip" viewBox="0 0 1440 200" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="cream3d" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${mid}" />
          <stop offset="68%" stop-color="${mid}" />
          <stop offset="100%" stop-color="${deep}" />
        </linearGradient>
        <linearGradient id="creamSpec" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${hi}" stop-opacity="0.2" />
          <stop offset="30%" stop-color="${hi}" stop-opacity="0.95" />
          <stop offset="65%" stop-color="${hi}" stop-opacity="0.35" />
          <stop offset="100%" stop-color="${hi}" stop-opacity="0.85" />
        </linearGradient>
      </defs>
      <path fill="url(#cream3d)" d="M0,0 L1440,0 L1440,56 C1390,56 1370,168 1332,168 C1292,168 1272,38 1218,38 C1162,38 1140,144 1090,144 C1040,144 1018,62 965,62 C912,62 892,178 842,178 C792,178 772,44 716,44 C660,44 640,156 588,156 C536,156 516,58 462,58 C408,58 388,166 336,166 C284,166 264,42 210,42 C156,42 136,138 86,138 C42,138 24,68 0,68 Z" />
      <path stroke="url(#creamSpec)" stroke-width="6" stroke-linecap="round" fill="none" d="M0,64 C24,64 42,134 86,134 C136,134 156,38 210,38 C264,38 284,162 336,162 C388,162 408,54 462,54 C516,54 536,152 588,152 C640,152 660,40 716,40 C772,40 792,174 842,174 C892,174 912,58 965,58 C1018,58 1040,140 1090,140 C1140,140 1162,34 1218,34 C1272,34 1292,164 1332,164 C1370,164 1390,52 1440,52" />
    </svg>`;
    const finish = () => {
      if (veil.parentNode) veil.parentNode.removeChild(veil);
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
        skipTransition?: () => void;
      };
    };

    if (doc.startViewTransition) {
      const vt = doc.startViewTransition(() => {
        update(next);
      });
      activeVt.current = vt;
      vt.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                "inset(0 0 100% 0)",
                "inset(0 0 0% 0)",
              ],
              opacity: [0.25, 1],
            },
            {
              duration: 1800,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "forwards",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {});
      vt.finished
        .then(() => {
          if (activeVt.current === vt) activeVt.current = null;
        })
        .catch(() => {
          if (activeVt.current === vt) activeVt.current = null;
        });
      return;
    }

    root.appendChild(veil);

    // Fallback when View Transitions API is unavailable
    const g = gsap.timeline({ onComplete: finish });
    g.set(veil, { yPercent: -105 })
      .to(veil, {
        yPercent: 0,
        duration: 1.35,
        ease: "power2.inOut",
      })
      .add(() => update(next), 0.65)
      .to(veil, {
        yPercent: 115,
        duration: 1.25,
        ease: "power2.inOut",
      });
  }
  return (
    <GSAPFlairButton
      variant="control"
      className="icon"
      aria-label={s.dark ? "Light mode" : "Dark mode"}
      onClick={pour}
    >
      {s.dark ? <Sun /> : <Moon />}
    </GSAPFlairButton>
  );
}
function Header({ path }: { path: string }) {
  const { s, user, lib } = useMarket();
  const logout = useLogout();
  const [menu, set] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    set(false);
  }, [path]);
  useEffect(() => {
    const dismiss = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) set(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") set(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", key);
    };
  }, []);
  const links = [
    { href: "/", label: "Explore", Icon: Compass },
    { href: "/my-bookings", label: "My bookings", Icon: CalendarDays },
    { href: "/messages", label: "Messages", Icon: MessageCircle },
  ];
  const nav = links.map(({ href, label, Icon }) => (
    <Link
      key={href}
      href={href === "/" ? href : href + "/"}
      aria-current={path === href ? "page" : undefined}
      className={path === href ? "active" : ""}
    >
      <Icon />
      {label}
      {label === "Messages" && user?.id === 0 && s.unread && <i />}
    </Link>
  ));
  return (
    <>
      <header
        className={path === "/" ? "coverHeader" : "coverHeader solidHeader"}
      >
        <div className="wrap top">
          <Logo />
          <nav aria-label="Marketplace">{nav}</nav>
          <div className="tools">
            <GSAPFlairButton
              badge={false}
              className="btn listBtn"
              href="/list-item/"
            >
              <Plus />
              List an item
            </GSAPFlairButton>
          </div>
          <div className="utilities">
            <Theme />
            {[
              { title: "Wishlist", Icon: Heart, n: lib.saved.length },
              { title: "Cart", Icon: ShoppingCart, n: lib.cart.length },
            ].map(({ title, Icon, n }) => (
              <Link
                key={title}
                aria-label={title}
                className={
                  "icon" + (path === "/" + title.toLowerCase() ? " active" : "")
                }
                href={"/" + title.toLowerCase() + "/"}
              >
                <Icon />
                {n > 0 && <em>{n}</em>}
              </Link>
            ))}
            <div className="accountSlot" ref={ref}>
              {user ? (
                <GSAPFlairButton
                  variant="control"
                  className="flex items-center gap-1.5 account"
                  aria-label="Account menu"
                  onClick={() => set(!menu)}
                  aria-expanded={menu}
                  aria-controls={menu ? "profile-links" : undefined}
                >
                  <Avatar user={user} />
                  <ChevronDown size={16} />
                </GSAPFlairButton>
              ) : (
                <GSAPFlairButton
                  badge={false}
                  className="btn pale access"
                  href="/login/"
                >
                  <UserRound size={17} /> Log in
                </GSAPFlairButton>
              )}
              {menu && user && (
                <div
                  id="profile-links"
                  className="dropdown"
                  onClick={() => set(false)}
                >
                  <div className="line">
                    <Avatar user={user} />
                    <div>
                      <b>{user.name}</b>
                      <small>{user.role} account</small>
                    </div>
                  </div>
                  <Link href="/profile/">
                    <UserRound />
                    My profile
                  </Link>
                  {user.role !== "vendor" && (
                    <Link href="/dashboard/">
                      <LayoutDashboard />
                      My dashboard
                    </Link>
                  )}
                  <Link
                    href={
                      user.role === "vendor"
                        ? "/vendor/dashboard/"
                        : "/vendor/login/"
                    }
                  >
                    <Store />
                    {user.role === "vendor"
                      ? "Vendor dashboard"
                      : "Vendor login"}
                  </Link>
                  <Link href="/login/">
                    <LogIn />
                    Switch account
                  </Link>
                  <GSAPFlairButton variant="control" onClick={logout}>
                    <LogOut />
                    Log out
                  </GSAPFlairButton>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      <div className="mobileNav">
        {nav.slice(0, 2)}
        <Link
          href="/list-item/"
          className={path === "/list-item" ? "active" : ""}
        >
          <Plus />
          List item
        </Link>
        {nav[2]}
        <Link
          href={user ? "/profile/" : "/login/"}
          className={path === "/profile" ? "active" : ""}
        >
          <UserRound />
          {user ? "Profile" : "Log in"}
        </Link>
      </div>
    </>
  );
}
function Footer() {
  const { s, user } = useMarket();
  return (
    <footer>
      <div className="wrap">
        <div className="footgrid">
          <div>
            <Logo />
            <p>Rent the gear you need. Earn from what you own.</p>
          </div>
          <div>
            <b>Marketplace</b>
            <Link href="/">Explore rentals</Link>
            <Link href="/wishlist/">Wishlist</Link>
            <Link href="/my-bookings/">My bookings</Link>
          </div>
          <div>
            <b>For vendors</b>
            <Link href="/list-item/">List an item</Link>
            <Link href="/vendor/signup/">Become a vendor</Link>
            <Link href="/vendor/dashboard/">Vendor dashboard</Link>
          </div>
          <div>
            <b>Your account</b>
            {user ? (
              <>
                <Link href="/profile/">My profile</Link>
                <Link href="/my-bookings/">My bookings</Link>
                <Link href="/messages/">Messages</Link>
              </>
            ) : (
              <>
                <Link href="/login/">Log in</Link>
                <Link href="/signup/">Create account</Link>
                <Link href="/messages/">Messages</Link>
              </>
            )}
          </div>
        </div>
        <div className="between copyright">
          <span>© {new Date().getFullYear()} YOKI RentHub</span>
          <span>{s.city ? `${s.city}, India` : "India"}</span>
        </div>
      </div>
    </footer>
  );
}
export function Title({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children?: ReactNode;
}) {
  return (
    <div className="title between">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  );
}
export function Empty({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="symbol">
        <Search />
      </div>
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
      {children || (
        <GSAPFlairButton href="/" className="btn">
          Explore rentals
        </GSAPFlairButton>
      )}
    </div>
  );
}
