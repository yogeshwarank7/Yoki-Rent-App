"use client";
import dynamic from "next/dynamic";
import Explore from "./explore";
import { Basket, RentalPage, Orders, Wishlist } from "./rentals";
import { useScreen } from "./navigation";

const RouteFallback = () => (
  <main className="wrap page" style={{ minHeight: "65dvh" }} />
);
const Auth = dynamic(() => import("./auth").then((m) => m.Auth), {
  loading: RouteFallback,
});
const Messages = dynamic(() => import("./messages").then((m) => m.Messages), {
  loading: RouteFallback,
});
const Listing = dynamic(() => import("./listing").then((m) => m.Listing), {
  loading: RouteFallback,
});
const Dashboard = dynamic(
  () => import("./dashboard").then((m) => m.Dashboard),
  { loading: RouteFallback },
);
const Profile = dynamic(() => import("./profile").then((m) => m.Profile), {
  loading: RouteFallback,
});
const AdminPortal = dynamic(
  () => import("./operations").then((m) => m.AdminPortal),
  { loading: RouteFallback },
);
const Operations = dynamic(
  () => import("./operations").then((m) => m.Operations),
  { loading: RouteFallback },
);
const AdminUserDetailPage = dynamic(() => import("./admin/user/page"), {
  loading: RouteFallback,
});
const LiveChatPage = dynamic(() => import("./live-chat/page"), {
  loading: RouteFallback,
});
const HelpCenterPage = dynamic(() => import("./help-center/page"), {
  loading: RouteFallback,
});
const OrderDetailsPage = dynamic(() => import("./order-details/page"), {
  loading: RouteFallback,
});
import { useMarket } from "./shell";

const adminSections: Record<string, string> = {
  "/admin/listings": "Listings",
  "/admin/listings/edit": "Edit",
  "/admin/bookings": "Bookings",
  "/admin/users": "People",
  "/admin/reviews": "Reviews",
  "/admin/support": "Support",
  "/admin/settings": "Settings",
};
export default function Screens() {
  const path = useScreen();
  const { s, user } = useMarket();
  if (path === "/admin/user") {
    return s.admin ? <AdminUserDetailPage /> : <AdminPortal />;
  }
  if (path.startsWith("/admin")) {
    if (!s.admin || path === "/admin") return <AdminPortal />;
    return <Operations key={path} admin section={adminSections[path]} />;
  }
  if (/^\/(vendor\/)?(login|signup)$/.test(path)) {
    const signup = path.endsWith("/signup");
    return (
      <Auth
        key={signup ? "signup" : "login"}
        signup={signup}
        vendor={path.startsWith("/vendor/")}
      />
    );
  }
  if (path === "/vendor/dashboard" && user?.role !== "vendor")
    return <Auth vendor />;
  if (
    !user &&
    ["/dashboard", "/wishlist", "/profile", "/checkout"].includes(path)
  )
    return <Auth />;
  switch (path) {
    case "/vendor/dashboard":
      return <Operations />;
    case "/dashboard":
      return user?.role === "vendor" ? <Operations /> : <Dashboard />;
    case "/profile":
      return <Profile />;
    case "/cart":
      return <Basket />;
    case "/checkout":
      return <Basket checkout />;
    case "/rental":
      return <RentalPage />;
    case "/list-item":
      return <Listing />;
    case "/messages":
      return <Messages />;
    case "/my-bookings":
      return <Orders />;
    case "/order-details":
      return <OrderDetailsPage />;
    case "/help-center":
      return <HelpCenterPage />;
    case "/live-chat":
      return <LiveChatPage />;
    case "/wishlist":
      return <Wishlist />;
    default:
      return <Explore />;
  }
}
