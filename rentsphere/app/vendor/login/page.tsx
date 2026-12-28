import { Suspense } from "react";
import Screens from "../../screens";
export const metadata = { title: "Vendor · Login | YOKI RentHub" };
export default function Page() {
  return (
    <Suspense>
      <Screens />
    </Suspense>
  );
}
