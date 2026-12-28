"use client";
import { useEffect, useRef, useLayoutEffect } from "react";
import {
  CircleAlert,
  Check,
  Hand,
  Heart,
  HeartOff,
  Trash2,
  CalendarCheck,
  UserRoundCheck,
  ShoppingCart,
  X,
} from "lucide-react";
import { gsap } from "gsap";

export function motionAllowed() {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
export function heartMotion(button: HTMLButtonElement, saved: boolean) {
  if (!motionAllowed()) return;
  const icon = button.querySelector("svg");
  if (!icon) return;
  const dots = button.querySelectorAll(".heartBurst i");
  gsap.killTweensOf([icon, ...dots]);
  dots.forEach((dot, i) => {
    const angle = (i * Math.PI * 2) / dots.length;
    const x = Math.cos(angle),
      y = Math.sin(angle);
    gsap.fromTo(
      dot,
      {
        x: x * (saved ? 7 : 21),
        y: y * (saved ? 7 : 21),
        scale: 1,
        opacity: 1,
      },
      {
        x: x * (saved ? 25 : 7),
        y: y * (saved ? 25 : 7),
        scale: 0.3,
        opacity: 0,
        duration: saved ? 0.56 : 0.28,
        ease: "power2.out",
        delay: saved ? 0.04 : 0,
      },
    );
  });
  gsap.fromTo(
    icon,
    { scale: saved ? 0.66 : 1.18, rotation: saved ? -14 : 12 },
    {
      scale: 1,
      rotation: 0,
      duration: saved ? 0.54 : 0.34,
      ease: saved ? "back.out(3.6)" : "back.out(2)",
      clearProps: "transform",
    },
  );
}
export function MessageError({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!ref.current || !motionAllowed()) return;
    const tween = gsap.fromTo(
      ref.current,
      { x: 0 },
      {
        keyframes: [{ x: -5 }, { x: 5 }, { x: -3 }, { x: 2 }, { x: 0 }],
        duration: 0.32,
      },
    );
    return () => {
      tween.kill();
    };
  }, [text]);
  return (
    <span className="messageError" role="alert" ref={ref}>
      <CircleAlert size={19} />
      <span>{text}</span>
    </span>
  );
}
export type Result = {
  title: string;
  note?: string;
  failed?: boolean;
  kind?:
    | "saved"
    | "unsaved"
    | "login"
    | "logout"
    | "created"
    | "deleted"
    | "booking"
    | "cancelled"
    | "cart";
};
const icons = {
  saved: Heart,
  unsaved: HeartOff,
  created: UserRoundCheck,
  login: Check,
  logout: Hand,
  deleted: Trash2,
  cart: ShoppingCart,
  booking: CalendarCheck,
  cancelled: X,
};
const labels = {
  saved: "Wishlist",
  unsaved: "Wishlist",
  created: "Account",
  login: "Signed in",
  logout: "Signed out",
  deleted: "Account",
  cart: "Cart",
  booking: "Booking",
  cancelled: "Cancelled",
};
const titles = {
  saved: "Saved to wishlist",
  unsaved: "Removed from wishlist",
  created: "Account created",
  login: "Welcome back",
  logout: "Signed out",
  deleted: "Account deleted",
  cart: "Cart updated",
  booking: "Booking successful",
  cancelled: "Booking cancelled",
};
const messages = {
  saved: "Tap again to remove.",
  unsaved: "Removed from wishlist.",
  created: "Account is ready.",
  login: "Ready to rent.",
  logout: "See you next time.",
  deleted: "Account removed.",
  cart: "Ready for checkout.",
  booking: "Pickup details are in My bookings.",
  cancelled: "Dates are open again.",
};
export function Feedback({
  result,
  dismiss,
}: {
  result: Result;
  dismiss: () => void;
}) {
  const { kind, failed } = result;
  if (kind === "booking" && !failed) {
    return <BookingSuccessModal result={result} dismiss={dismiss} />;
  }
  return <ToastFeedback result={result} dismiss={dismiss} />;
}

function BookingSuccessModal({
  result,
  dismiss,
}: {
  result: Result;
  dismiss: () => void;
}) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { title, note } = result;
  const heading = title || "Booking successful";
  const sub = note ?? messages.booking;
  const isPending = sub.toLowerCase().includes("pending") || sub.toLowerCase().includes("approval");

  useLayoutEffect(() => {
    const backdrop = backdropRef.current!;
    const card = cardRef.current!;
    const animated = motionAllowed();
    let disposed = false;
    let clear: (() => void) | undefined;

    if (animated) {
      const tl = gsap.timeline();
      tl.fromTo(
        backdrop,
        { opacity: 0 },
        { opacity: 1, duration: 0.28, ease: "power2.out" },
      )
        .fromTo(
          card,
          { scale: 0.82, y: 28, opacity: 0 },
          { scale: 1, y: 0, opacity: 1, duration: 0.52, ease: "back.out(1.8)" },
          0.06,
        )
        .fromTo(
          card.querySelector(".bookingModalBadge"),
          { scale: 0.25, rotation: -24, opacity: 0 },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.58, ease: "back.out(2.6)" },
          0.16,
        )
        .fromTo(
          card.querySelectorAll(".bookingModalRing"),
          { scale: 0.72, opacity: 0.7 },
          {
            scale: 1.9,
            opacity: 0,
            duration: 1.6,
            stagger: 0.45,
            repeat: -1,
            repeatDelay: 0.35,
            ease: "power2.out",
          },
          0.22,
        )
        .fromTo(
          card.querySelectorAll(".bookingModalStagger"),
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.38, stagger: 0.06, ease: "power3.out" },
          0.22,
        );

      let intervalId: ReturnType<typeof setInterval> | undefined;
      if (canvasRef.current) {
        void import("./celebrate")
          .then((module) => {
            if (disposed || !canvasRef.current) return;
            clear = module.celebrate(canvasRef.current);
            intervalId = setInterval(() => {
              if (!disposed && canvasRef.current) {
                clear?.();
                clear = module.celebrate(canvasRef.current);
              }
            }, 2800);
          })
          .catch(() => {});
      }

      return () => {
        disposed = true;
        if (intervalId) clearInterval(intervalId);
        clear?.();
        tl.kill();
      };
    }
    return () => {
      disposed = true;
      clear?.();
    };
  }, [result]);

  return (
    <div
      ref={backdropRef}
      className="bookingModalBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={(e) => {
        if (e.target === backdropRef.current) dismiss();
      }}
    >
      <div ref={cardRef} className="bookingModalCard">
        <canvas
          width={620}
          height={360}
          ref={canvasRef}
          className="bookingModalCanvas"
          aria-hidden
        />
        <button
          type="button"
          className="bookingModalClose"
          aria-label="Close booking confirmation"
          onClick={dismiss}
        >
          <X size={18} />
        </button>

        <div className="bookingModalBadgeWrap" aria-hidden>
          <span className="bookingModalRing" />
          <span className="bookingModalRing" />
          <span className="bookingModalBadge">
            <CalendarCheck size={34} strokeWidth={2.2} />
          </span>
        </div>

        <span className="bookingModalEyebrow bookingModalStagger">
          {isPending ? "REQUEST SENT" : "BOOKING CONFIRMED"}
        </span>
        <h2 id="booking-modal-title" className="bookingModalTitle bookingModalStagger">
          {heading}
        </h2>
        <p className="bookingModalSub bookingModalStagger">{sub}</p>

        <div className="bookingModalPill bookingModalStagger">
          <strong>{isPending ? "PENDING APPROVAL" : "READY FOR PICKUP"}</strong>
          <span>View dates &amp; vendor details anytime</span>
        </div>

        <button
          type="button"
          className="bookingModalPrimary bookingModalStagger"
          onClick={dismiss}
        >
          View My Bookings
        </button>
        <button
          type="button"
          className="bookingModalSecondary bookingModalStagger"
          onClick={dismiss}
        >
          Continue browsing
        </button>
      </div>
    </div>
  );
}

function ToastFeedback({
  result,
  dismiss,
}: {
  result: Result;
  dismiss: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const timer = useRef<gsap.core.Timeline | null>(null);
  const { kind, failed, title, note } = result;
  const Icon = failed ? CircleAlert : kind ? icons[kind] : Check;
  const celebrate = !failed && (kind === "created" || kind === "booking");
  const tone = failed ? "failed" : (kind ?? "success");
  const tag = failed ? "Alert" : kind ? labels[kind] : "Success";
  const heading = failed ? title : kind ? titles[kind] : title;
  const sub = note ?? (failed || !kind ? undefined : messages[kind]);
  const hide = useRef(dismiss);
  useLayoutEffect(() => {
    const card = ref.current!;
    const icon = card.querySelector(".resultIcon")!;
    const life = failed ? 5.2 : 4.6;
    const animated = motionAllowed();
    const tl = gsap.timeline({ onComplete: () => hide.current() });
    timer.current = tl;
    if (animated) {
      tl.fromTo(
        card,
        { y: 22, x: 12, scale: 0.94, opacity: 0 },
        {
          y: 0,
          x: 0,
          scale: 1,
          opacity: 1,
          duration: 0.62,
          ease: "power3.out",
        },
      )
        .fromTo(
          card.querySelector(".resultShine"),
          { x: "-120%" },
          { x: "220%", duration: 1.1, ease: "power2.inOut" },
          0.2,
        )
        .fromTo(
          icon,
          { scale: 0.3, rotation: -18 },
          { scale: 1, rotation: 0, duration: 0.62, ease: "back.out(2.9)" },
          0.1,
        )
        .fromTo(
          card.querySelector(".resultOrbit"),
          { scale: 0.62, opacity: 0.75 },
          { scale: 1.62, opacity: 0, duration: 0.8, ease: "power2.out" },
          0.16,
        )
        .fromTo(
          card.querySelector(".resultOrbit.delay"),
          { scale: 0.62, opacity: 0.55 },
          { scale: 2.05, opacity: 0, duration: 0.9, ease: "power2.out" },
          0.26,
        )
        .fromTo(
          card.querySelector(".resultCopy"),
          { x: 10, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.4, ease: "power3.out" },
          0.14,
        )
        .fromTo(
          card.querySelectorAll(".resultFloat"),
          { y: 8, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.36,
            stagger: 0.06,
            ease: "power2.out",
          },
          0.28,
        );
      const svg = icon.querySelector("svg")!;
      if (failed)
        tl.to(
          icon,
          {
            keyframes: [{ x: -5 }, { x: 5 }, { x: -3 }, { x: 2 }, { x: 0 }],
            duration: 0.36,
          },
          0.26,
        );
      else if (kind === "logout")
        tl.to(
          svg,
          {
            keyframes: [
              { rotation: 18 },
              { rotation: -17 },
              { rotation: 13 },
              { rotation: -7 },
              { rotation: 0 },
            ],
            transformOrigin: "60% 85%",
            duration: 0.72,
          },
          0.3,
        );
      else if (kind === "saved")
        tl.to(
          svg,
          { scale: 1.26, duration: 0.16, repeat: 1, yoyo: true },
          0.38,
        );
      else if (kind === "cancelled" || kind === "deleted" || kind === "unsaved")
        tl.fromTo(
          svg,
          { y: -5, rotation: -16 },
          { y: 0, rotation: 0, duration: 0.48, ease: "back.out(3)" },
          0.2,
        );
      else {
        const path = svg.querySelector("path,polyline");
        if (path)
          tl.fromTo(
            path,
            { strokeDasharray: 34, strokeDashoffset: 34 },
            { strokeDashoffset: 0, duration: 0.46, ease: "power2.out" },
            0.2,
          );
      }
      tl.to(
        card.querySelector(".resultProgress"),
        { scaleX: 0, duration: life - 0.4, ease: "none" },
        0.2,
      ).to(
        card,
        {
          y: 14,
          x: 10,
          scale: 0.97,
          opacity: 0,
          duration: 0.26,
          ease: "power2.in",
        },
        life - 0.24,
      );
    } else tl.to({}, { duration: life });
    let disposed = false,
      clear: (() => void) | undefined;
    if (animated && celebrate && canvas.current)
      void import("./celebrate")
        .then((module) => {
          if (!disposed && canvas.current)
            clear = module.celebrate(canvas.current);
        })
        .catch(() => {});
    return () => {
      disposed = true;
      clear?.();
      tl.kill();
      timer.current = null;
    };
  }, [result, celebrate, failed, kind]);
  return (
    <div
      className={"feedback " + tone}
      ref={ref}
      onMouseEnter={() => timer.current?.pause()}
      onMouseLeave={() => timer.current?.resume()}
      onFocus={() => timer.current?.pause()}
      onBlur={() => timer.current?.resume()}
    >
      <div
        className="resultHead"
        role={failed ? "alert" : "status"}
        aria-live="polite"
        aria-atomic="true"
      >
        <span className="resultIcon" aria-hidden>
          <span className="resultOrbit" />
          <span className="resultOrbit delay" />
          <Icon size={22} fill={kind === "saved" ? "currentColor" : "none"} />
        </span>
        <div className="resultCopy">
          <span className="resultTag">{tag}</span>
          <b>{heading}</b>
        </div>
        <button
          className="dismissToast"
          type="button"
          aria-label="Dismiss notification"
          onClick={dismiss}
        >
          <X size={16} />
        </button>
      </div>
      {sub && <small className="resultNote resultFloat">{sub}</small>}
      <span aria-hidden className="resultShine" />
      <span aria-hidden className="resultProgress" />
      {celebrate && (
        <canvas width={620} height={300} ref={canvas} aria-hidden />
      )}
    </div>
  );
}
