import { Suspense } from "react";
import Screens from "../../../screens";

export default function Page() {
  return (
    <Suspense>
      <Screens />
    </Suspense>
  );
}
