import { test } from "node:test";
import assert from "node:assert/strict";
import { removeAccount } from "../app/remove-account.ts";

const equipment = {
  owner: 11,
  id: "camera",
  title: "Camera",
  description: "kit",
  price: 250,
  area: "Central",
};
const another = { owner: 22, id: "bike" };
const data = {
  uid: 11,
  users: [{ id: 11, email: "test@example.test" }, { id: 22 }],
  books: {
    11: { saved: [], cart: [], checkout: [] },
    22: {
      saved: ["camera", "bike"],
      cart: [{ item: equipment }],
      checkout: [{ item: another }],
    },
  },
  own: [equipment, another],
  removed: [],
  hidden: ["camera"],
  messages: [
    { id: "bike", user: 11 },
    { id: "camera", user: 22 },
    { id: "bike", user: 22 },
  ],
  reviews: [{ user: 11, id: "bike" }],
  bookings: [
    { renter: 22, item: equipment, status: "Confirmed" },
    { renter: 11, item: another, status: "Returned" },
    { renter: 22, item: another, status: "Pending" },
  ],
};
test("Require the current account to match the confirmation", () => {
  assert.equal(removeAccount(data, 22, [equipment]), null);
  assert.equal(removeAccount({ ...data, uid: null }, 11, [equipment]), null);
});
test("Remove credentials and listings while keeping unrelated accounts intact", () => {
  const clean = removeAccount(data, 11, [equipment]);
  assert.equal(clean.uid, null);
  assert.deepEqual(clean.users, [{ id: 22 }]);
  assert.equal(clean.books[11], undefined);
  assert.deepEqual(clean.books[22], {
    saved: ["bike"],
    cart: [],
    checkout: [{ item: another }],
  });
  assert.deepEqual(clean.own, [another]);
  assert.deepEqual(clean.messages, [{ id: "bike", user: 22 }]);
  assert.equal(clean.reviews.length, 0);
  assert.equal(clean.bookings[0].status, "Cancelled");
  assert.equal(clean.bookings[0].item.owner, -2);
  assert.equal(clean.bookings[1].renter, -2);
  assert.equal(clean.bookings[1].status, "Returned");
  assert.deepEqual(clean.bookings[2], data.bookings[2]);
  assert.equal(data.users.length, 2);
});
