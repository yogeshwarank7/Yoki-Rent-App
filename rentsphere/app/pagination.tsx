"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import { useState, useEffect } from "react";
import { scrollToSection } from "./navigation";
import { Select } from "./controls";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function usePages(
  length: number,
  defaultSize: number,
  scope: string,
  target: string,
) {
  const sizes = defaultSize === 12 ? [12, 24, 48] : [10, 20, 50, 100];
  const [size, setSize] = useState(() => {
    const limit =
      typeof window === "undefined"
        ? 0
        : Number(new URLSearchParams(window.location.search).get("limit"));
    return sizes.includes(limit) ? limit : defaultSize;
  });
  const count = Math.max(1, Math.ceil(length / size));
  const readPage = () =>
    Math.max(
      1,
      Math.trunc(
        Number(new URLSearchParams(window.location.search).get("page")) || 1,
      ),
    );
  const [cursor, setCursor] = useState(() => ({
    scope,
    page: typeof window === "undefined" ? 1 : readPage(),
  }));
  const page = cursor.scope === scope ? Math.min(count, cursor.page) : 1;
  const start = (page - 1) * size;
  useEffect(() => {
    if (!target) return;
    if (cursor.page !== page || cursor.scope !== scope)
      setCursor({ page, scope });
    const url = new URL(location.href);
    if (page > 1) url.searchParams.set("page", String(page));
    else url.searchParams.delete("page");
    if (size !== defaultSize) url.searchParams.set("limit", String(size));
    else url.searchParams.delete("limit");
    if (url.href !== location.href) history.replaceState(null, "", url);
  }, [page, scope, cursor, size, defaultSize, target]);
  function go(n: number, limit = size) {
    if ((n === page && limit === size) || n < 1 || n > count) return;
    setSize(limit);
    setCursor({ scope, page: n });
    requestAnimationFrame(() => {
      const el = document.getElementById(target);
      el?.focus({ preventScroll: true });
      scrollToSection(el);
    });
  }
  const pages = Array.from({ length: count }, (_, k) => k + 1).filter(
    (n) => count < 6 || n === 1 || n === count || Math.abs(n - page) <= 1,
  );
  const numbers =
    count > 1 ? (
      <div
        className={count > 5 ? "pager longPager" : "pager"}
        role="navigation"
        aria-label="Pagination"
      >
        <GSAPFlairButton
          variant="control"
          disabled={page === 1}
          onClick={() => go(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={18} />
        </GSAPFlairButton>
        <small className="mobilePage">
          {page} / {count}
        </small>
        {pages.map((n, k) => (
          <span key={n}>
            {k > 0 && n > pages[k - 1] + 1 && <i aria-hidden>…</i>}
            <GSAPFlairButton
              variant="control"
              aria-label={"Page " + n}
              aria-current={page === n ? "page" : undefined}
              onClick={() => go(n)}
            >
              {n}
            </GSAPFlairButton>
          </span>
        ))}
        <GSAPFlairButton
          variant="control"
          disabled={page === count}
          onClick={() => go(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={18} />
        </GSAPFlairButton>
      </div>
    ) : null;
  const range = length
    ? (start + 1).toLocaleString("en-IN") +
      "–" +
      Math.min(start + size, length).toLocaleString("en-IN") +
      " of " +
      length.toLocaleString("en-IN")
    : "0 results";
  const controls =
    length > 0 ? (
      <div className="pagesBottom">
        <small role="status">
          <b>{range}</b>
          {target === "products" ? (length === 1 ? " rental" : " rentals") : ""}
        </small>
        {numbers}
        <div className="perPage">
          Per page
          <Select
            label="Items per page"
            value={String(size)}
            options={sizes.map(String)}
            change={(v) => go(1, Number(v))}
          />
        </div>
      </div>
    ) : null;
  return {
    page,
    size,
    controls,
    range,
    slice: <T,>(rows: T[]) => rows.slice(start, start + size),
  };
}
export function inventoryReturn(params: URLSearchParams) {
  const from = Number(params.get("from")),
    limit = Number(params.get("limit"));
  const q = new URLSearchParams();
  if (Number.isSafeInteger(from) && from > 1) q.set("page", String(from));
  if ([20, 50, 100].includes(limit)) q.set("limit", String(limit));
  return "/admin/listings/" + (q.size ? "?" + q : "");
}
