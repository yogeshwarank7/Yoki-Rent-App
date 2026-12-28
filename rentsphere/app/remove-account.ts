import type { Item, State, Library } from "./model";

// Rental records shared with the other party keep their historical amounts.
export function removeAccount(state: State, userId: number, catalog: Item[]) {
  if (state.uid !== userId || !state.users.some((u) => u.id === userId))
    return null;
  const owned = new Set(
    [...catalog, ...state.own]
      .filter((i) => i.owner === userId)
      .map((i) => i.id),
  );
  const keep = (id: string) => !owned.has(id);
  const books: Record<number, Library> = {};
  for (const [key, book] of Object.entries(state.books)) {
    if (Number(key) === userId) continue;
    books[Number(key)] = {
      saved: book.saved.filter(keep),
      cart: book.cart.filter((r) => keep(r.item.id)),
      checkout: book.checkout.filter((r) => keep(r.item.id)),
    };
  }
  return {
    uid: null,
    users: state.users.filter((u) => u.id !== userId),
    books,
    own: state.own.filter((i) => i.owner !== userId),
    hidden: state.hidden.filter(keep),
    removed: state.removed.filter(keep),
    reviews: state.reviews.filter((r) => r.user !== userId && keep(r.id)),
    messages: state.messages.filter((m) => m.user !== userId && keep(m.id)),
    bookings: state.bookings.map((b) => {
      if (b.renter !== userId && b.item.owner !== userId) return b;
      const status =
        b.status === "Confirmed" || b.status === "Pending"
          ? "Cancelled"
          : b.status;
      return {
        ...b,
        status,
        renter: b.renter === userId ? -2 : b.renter,
        item:
          b.item.owner === userId
            ? {
                ...b.item,
                owner: -2,
                description: "",
                image: "/icon.svg",
                area: "",
              }
            : b.item,
      };
    }),
  } satisfies Partial<State>;
}
