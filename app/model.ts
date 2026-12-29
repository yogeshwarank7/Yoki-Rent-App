import { serviceAreas } from "./geo";
import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";
export type Item = {
  id: string;
  title: string;
  image: string;
  category: string;
  price: number;
  city: string;
  area: string;
  rating: number;
  count: number;
  owner: number;
  instant: boolean;
  description: string;
};
export type Range = { start: string; end: string };
export type Rental = Range & { item: Item };
export type Booking = Rental & {
  ref: string;
  createdAt?: string;
  renter: number;
  status: "Confirmed" | "Pending" | "Cancelled" | "Returned";
};
export type Review = {
  user: number;
  muted?: boolean;
  id: string;
  stars: number;
  body: string;
};
export type Message = {
  user: number;
  id: string;
  body: string;
  mine: boolean;
  time: string;
};
export const names = ["Alex Morgan", "Mia Chen", "Jordan Brooks", "Priya Shah"];
export const cities = serviceAreas.map((area) => area.city);
export const emptyRange = { start: "", end: "" };
export const dateKey = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const day = (key: string) => new Date(key + "T12:00:00");
export const fmt = (key: string) =>
  day(key).toLocaleDateString("en-IN", { month: "short", day: "numeric" });
export const dates = (r: Range) =>
  r.start
    ? fmt(r.start) + (r.end && r.end !== r.start ? " – " + fmt(r.end) : "")
    : "Select dates";
export const days = (r: Range) =>
  r.start && r.end
    ? Math.round((Date.parse(r.end) - Date.parse(r.start)) / 86400000) + 1
    : 0;
export const total = (r: Rental) => days(r) * r.item.price;
export function available(id: string, r: Range, bookings: Booking[]) {
  return !bookings.some(
    (b) =>
      b.item.id === id &&
      ["Pending", "Confirmed"].includes(b.status) &&
      b.start <= r.end &&
      b.end >= r.start,
  );
}

export type User = {
  id: number;
  name: string;
  email: string;
  role: "customer" | "vendor";
  city: string;
  phone?: string;
  disabled?: boolean;
  salt?: string;
  verifier?: string;
};
export const people: User[] = names.map((name, id) => ({
  id,
  name,
  email: ["customer", "vendor", "jordan", "priya"][id] + "@yoki.test",
  role: id ? "vendor" : "customer",
  city: cities[0],
}));
export type Library = { cart: Rental[]; saved: string[]; checkout: Rental[] };
export const emptyLibrary: Library = { cart: [], saved: [], checkout: [] };
export const base = {
  dark: false,
  users: people,
  uid: null as number | null,
  admin: false,
  books: {} as Record<number, Library>,
  bookings: [] as Booking[],
  own: [] as Item[],
  hidden: [] as string[],
  removed: [] as string[],
  reviews: [] as Review[],
  messages: [
    {
      user: 0,
      id: "p2",
      body: "The bike comes with a helmet and lock. Does morning pickup work for you?",
      mine: false,
      time: "8:15 am",
    },
    {
      user: 0,
      id: "p1",
      body: "Yes, the kit includes three batteries and the controller.",
      mine: false,
      time: "9:20 am",
    },
    {
      user: 0,
      id: "p0",
      body: "Hi Alex! The lens and both batteries are included with the camera.",
      mine: false,
      time: "9:41 am",
    },
  ] as Message[],
  blockedCategories: [] as string[],
  allowBookings: true,
  allowListings: true,
  allowSignup: true,
  allowMessages: true,
  allowReviews: true,
  unread: true,
  pickupSelected: false,
  city: cities[0],
  range: emptyRange,
};
export type State = typeof base;
export function visibilityBlock(item: Item, s: State) {
  if (s.users.find((u) => u.id === item.owner)?.disabled)
    return "Vendor suspended";
  if (s.blockedCategories.includes(item.category)) return "Category disabled";
  return "";
}
const slice = createSlice({
  name: "market",
  initialState: base,
  reducers: {
    patch: (state, a: PayloadAction<Partial<State>>) => {
      Object.assign(state, a.payload);
    },
  },
});
export const { patch } = slice.actions;
export const createMarket = () => configureStore({ reducer: slice.reducer });
export const toggle = (arr: string[], id: string) =>
  arr.includes(id) ? arr.filter((x) => x !== id) : [id, ...arr];
export const money = (n: number) => "₹" + n.toLocaleString("en-IN");
export const amount = (list: Rental[]) =>
  list.reduce((n, r) => n + total(r), 0);
export const storageKey = "yoki-v2";
export function restore(): State {
  const saved = localStorage.getItem(storageKey);
  if (saved)
    return {
      ...base,
      ...JSON.parse(saved),
      uid: JSON.parse(sessionStorage.getItem("yoki-session") || "null"),
      admin: sessionStorage.getItem("yoki-console-v4") === "on",
    };
  const old = JSON.parse(localStorage.getItem("yoki-market-v1") || "null");
  if (!old) return base;
  return {
    ...base,
    dark: old.dark,
    hidden: old.hidden,
    own: old.own.map((i: Item) => ({ ...i, owner: 1 })),
    bookings: old.bookings.map((b: Booking) => ({
      ...b,
      renter: 0,
      item: { ...b.item, owner: b.item.owner || 1 },
    })),
    reviews: old.reviews.map((r: Review) => ({ ...r, user: 0 })),
    books: { 0: { ...emptyLibrary, cart: old.cart, saved: old.saved } },
    messages: old.messages.map((m: Message) => ({ ...m, user: 0 })),
  };
}
