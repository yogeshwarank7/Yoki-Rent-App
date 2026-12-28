"use client";
import type { ComponentProps } from "react";
import { useLayoutEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Static export: each URL is directly addressable. Client links use Next's
// native history integration and the already mounted application shell.
let destination: string | undefined;
const offsets = new Map<string, number>();
function navigate(href: string, replace = false) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin) {
    location.assign(url);
    return;
  }
  if (url.href === location.href) {
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  offsets.set(location.pathname + location.search, window.scrollY);
  if (offsets.size > 80) offsets.delete(offsets.keys().next().value!);
  destination = url.href;
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
}
const routing = {
  push: (href: string) => navigate(href),
  replace: (href: string) => navigate(href, true),
};
export function scrollToSection(element: HTMLElement | null) {
  if (!element) return;
  const short =
    Math.abs(element.getBoundingClientRect().top) < innerHeight * 1.5;
  const smooth =
    short && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({
    behavior: smooth ? "smooth" : "instant",
    block: "start",
  });
}
export function useRouter() {
  return routing;
}
export function useScreen() {
  const path = usePathname().replace(/\/$/, "") || "/";
  const params = useSearchParams();
  const id = params.get("id");
  useLayoutEffect(() => {
    const url = location.pathname + location.search;
    const anchor = location.hash.slice(1);
    const scrollTo =
      destination === location.href ? 0 : (offsets.get(url) ?? 0);
    destination = undefined;
    if (anchor && document.getElementById(anchor))
      document.getElementById(anchor)?.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: scrollTo, behavior: "instant" });
    const heading = document.querySelector("main h1,main.auth h2")?.textContent;
    document.title =
      path === "/"
        ? "YOKI RentHub | Local rentals"
        : (heading || "Rentals") + " | YOKI RentHub";
  }, [path, id]);
  return path;
}
export default function Link({
  href,
  onClick,
  prefetch: _,
  ...props
}: ComponentProps<"a"> & { href: string; prefetch?: boolean }) {
  return (
    <a
      {...props}
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (
          e.defaultPrevented ||
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          props.target ||
          props.download ||
          !href.startsWith("/")
        )
          return;
        e.preventDefault();
        navigate(href);
      }}
    />
  );
}
