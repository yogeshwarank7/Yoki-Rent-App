"use client";

import { useEffect, useRef, type ComponentProps, type MouseEvent } from "react";
import { ArrowRight } from "lucide-react";
import { gsap } from "gsap";
import Link from "./navigation";
import { motionAllowed } from "./motion";

type FlairProps = {
  variant?: "pill" | "control" | "icon";
  badge?: boolean;
  tone?: "green" | "danger";
} & (
  (ComponentProps<"button"> & { href?: never }) | ComponentProps<typeof Link>
);

export function GSAPFlairButton({
  variant = "pill",
  badge = variant === "pill",
  tone = "green",
  className = "",
  children,
  ...props
}: FlairProps) {
  const flair = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const reach = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const disabled = "disabled" in props && !!props.disabled;
  useEffect(() => {
    const circle = flair.current;
    if (disabled && circle) {
      gsap.set(circle, { scale: 0 });
      reach.current = 0;
      circle.removeAttribute("data-active");
    }
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      if (circle) gsap.killTweensOf(circle);
    };
  }, [disabled]);

  function enter(e: MouseEvent<HTMLElement>) {
    const circle = flair.current;
    if (
      !circle ||
      disabled ||
      !motionAllowed() ||
      !matchMedia("(any-hover: hover)").matches
    )
      return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    const maxRadius =
      Math.max(
        Math.hypot(x, y),
        Math.hypot(rect.width - x, y),
        Math.hypot(x, rect.height - y),
        Math.hypot(rect.width - x, rect.height - y),
      ) * 1.1;
    reach.current = maxRadius;
    circle.setAttribute("data-active", "");
    gsap.killTweensOf(circle);
    gsap.set(circle, { xPercent: -50, yPercent: -50, x, y, scale: 0 });
    gsap.to(circle, {
      scale: (maxRadius * 2) / 24,
      duration: 0.95,
      ease: "power2.out",
    });
  }
  function glide(e: MouseEvent<HTMLElement>) {
    const circle = flair.current;
    if (!circle || !reach.current || disabled) return;
    const button = e.currentTarget;
    pointer.current = { x: e.clientX, y: e.clientY };
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const rect = button.getBoundingClientRect();
      const x = pointer.current.x - rect.left,
        y = pointer.current.y - rect.top;
      // A centre entry can have half the radius needed at an edge. Enlarge
      // the destination only if the circle would uncover the opposite end.
      const radius =
        Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y)) *
        1.1;
      const grow = radius > reach.current;
      if (grow) reach.current = radius;
      gsap.to(circle, {
        x,
        y,
        ...(grow ? { scale: (radius * 2) / 24 } : {}),
        duration: 0.45,
        ease: "power2.out",
        overwrite: "auto",
      });
    });
  }
  function leave(e: MouseEvent<HTMLElement>) {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    const circle = flair.current;
    if (!circle || !reach.current) return;
    reach.current = 0;
    circle.removeAttribute("data-active");
    const rect = e.currentTarget.getBoundingClientRect();
    gsap.killTweensOf(circle);
    gsap.to(circle, {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      scale: 0,
      duration: 0.75,
      ease: "power2.out",
    });
  }
  const pill = variant === "pill";
  const styleName = [
    "flair",
    "flair-" + variant,
    tone === "danger" ? "flair-danger" : "",
    pill
      ? "btn relative rounded-full overflow-hidden inline-flex items-center gap-3 uppercase"
      : "",
    pill ? className.replace(/\bbtn\b/g, "") : className,
  ].join(" ");
  const content = (
    <>
      <span
        aria-hidden="true"
        className="flairClip pointer-events-none absolute inset-0 overflow-hidden"
      >
        <span
          ref={flair}
          className="flairDrop pointer-events-none absolute left-0 top-0 w-6 h-6 rounded-full"
        />
      </span>
      {pill ? (
        <span className="flairLabel relative z-10 inline-flex items-center">
          {children}
        </span>
      ) : (
        children
      )}
      {badge && (
        <span
          aria-hidden="true"
          className="flairBadge relative z-10 inline-flex shrink-0 items-center justify-center w-7 h-7 rounded-full"
        >
          <ArrowRight size={16} />
        </span>
      )}
    </>
  );
  if (props.href !== undefined)
    return (
      <Link
        {...props}
        className={styleName}
        onMouseEnter={(e) => {
          enter(e);
          props.onMouseEnter?.(e);
        }}
        onMouseMove={(e) => {
          glide(e);
          props.onMouseMove?.(e);
        }}
        onMouseLeave={(e) => {
          leave(e);
          props.onMouseLeave?.(e);
        }}
      >
        {content}
      </Link>
    );
  return (
    <button
      {...props}
      className={styleName}
      onMouseEnter={(e) => {
        enter(e);
        props.onMouseEnter?.(e);
      }}
      onMouseMove={(e) => {
        glide(e);
        props.onMouseMove?.(e);
      }}
      onMouseLeave={(e) => {
        leave(e);
        props.onMouseLeave?.(e);
      }}
    >
      {content}
    </button>
  );
}
