"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import { useLayoutEffect, useRef } from "react";
import { CalendarX, LogOut, Trash2, X } from "lucide-react";
import { gsap } from "gsap";
import { motionAllowed } from "./motion";
import { dates, money, total, type Booking, type Rental } from "./model";

export type Prompt =
  | { kind: "logout" | "admin" }
  | { kind: "delete"; userId: number; email: string }
  | { kind: "remove"; rental: Rental }
  | { kind: "cancel"; booking: Booking };

export function ConfirmAction({
  prompt,
  close,
  accept,
}: {
  prompt: Prompt;
  close: () => void;
  accept: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const rental = prompt.kind === "remove" ? prompt.rental : null;
  const booking = prompt.kind === "cancel" ? prompt.booking : null;
  const admin = prompt.kind === "admin";
  const deleting = prompt.kind === "delete";
  const cancelling = !!booking;
  const destructive = !!rental || deleting || cancelling;
  const Icon = cancelling ? CalendarX : destructive ? Trash2 : LogOut;
  useLayoutEffect(() => {
    const el = modal.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    cancel.current?.focus({ preventScroll: true });
    const tl = motionAllowed()
      ? gsap
          .timeline()
          .fromTo(
            el,
            { y: 14, scale: 0.96, opacity: 0 },
            { y: 0, scale: 1, opacity: 1, duration: 0.3, ease: "power3.out" },
          )
          .fromTo(
            el.querySelector(".confirmSymbol svg"),
            {
              x: rental || booking ? 0 : -5,
              rotation: rental || booking ? -15 : 0,
            },
            { x: 0, rotation: 0, duration: 0.42, ease: "back.out(3)" },
            0.06,
          )
      : null;
    return () => {
      tl?.kill();
      el.close();
      document.body.style.overflow = previous;
    };
  }, []);
  const item = rental?.item ?? booking?.item;
  return (
    <dialog
      className="confirmation"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-note"
      ref={modal}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === modal.current) close();
      }}
    >
      <div className="confirmBody">
        <div className="between">
          <span className={"confirmSymbol" + (destructive ? " remove" : "")}>
            <Icon size={24} />
          </span>
          <GSAPFlairButton
            variant="control"
            type="button"
            className="icon"
            aria-label="Close"
            onClick={close}
          >
            <X size={19} />
          </GSAPFlairButton>
        </div>
        <h2 id="confirm-title">
          {deleting
            ? "Delete your account?"
            : cancelling
              ? "Cancel this booking?"
              : rental
                ? "Remove from cart?"
                : admin
                  ? "Log out of the console?"
                  : "Log out of RentHub?"}
        </h2>
        {item ? (
          <div className="confirmItem" id="confirm-note">
            <img alt="" src={item.image} />
            <div>
              <b>{item.title}</b>
              <small>
                {(rental ?? booking) &&
                  dates((rental ?? booking)!) +
                    " · " +
                    money(total((rental ?? booking)!))}
              </small>
            </div>
          </div>
        ) : (
          <p id="confirm-note">
            {deleting ? (
              <>
                This permanently deletes <strong>{prompt.email}</strong> from
                this browser, including listings, saved items, messages and
                reviews. Open bookings will be cancelled. Past bookings keep an
                anonymous record. This cannot be undone.
              </>
            ) : admin ? (
              "You’ll need to sign in again to manage the marketplace."
            ) : (
              "Your bookings, cart and wishlist will be here when you sign back in."
            )}
          </p>
        )}
        {cancelling && (
          <p className="confirmWarning">
            This releases the reserved dates immediately. You can always book
            the item again for a new window. This cannot be undone.
          </p>
        )}
        <div className="confirmActions">
          <GSAPFlairButton
            badge={false}
            type="button"
            className="btn outlineBtn"
            onClick={close}
            ref={cancel}
          >
            {cancelling ? "Keep booking" : "Cancel"}
          </GSAPFlairButton>
          <GSAPFlairButton
            badge={false}
            tone={destructive ? "danger" : "green"}
            type="button"
            className={"btn" + (destructive ? " remove" : "")}
            onClick={accept}
          >
            <Icon size={17} />
            {deleting
              ? "Delete account"
              : cancelling
                ? "Cancel booking"
                : rental
                  ? "Remove"
                  : "Log out"}
          </GSAPFlairButton>
        </div>
      </div>
    </dialog>
  );
}
