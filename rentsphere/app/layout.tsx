import "@fontsource-variable/inter/index.css";
import "./style.css";
import "./marketplace.css";
import "./studio.css";
import "./discovery.css";
import "./refinements.css";
import "./flair.css";
import { Root } from "./shell";
export const metadata = {
  title: "YOKI RentHub | Local rentals",
  description: "Find gear near you or earn by renting out your own items.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <Root>{children}</Root>
      </body>
    </html>
  );
}
