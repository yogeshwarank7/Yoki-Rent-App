import { Suspense } from "react";
import Screens from "../../screens";
export const metadata = { title: "Super Admin · Bookings | YOKI RentHub" };
export default function Page() {
  return (
    <Suspense>
      <Screens />
    </Suspense>
  );
}
