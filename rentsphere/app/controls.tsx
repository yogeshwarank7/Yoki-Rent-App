import { GSAPFlairButton } from "./GSAPFlairButton";
import { useEffect, useRef, useState, useId, ReactNode } from "react";
import {
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  Camera,
  LayoutGrid,
  Laptop,
  Bike,
  TentTree,
  Drill,
  Gamepad2,
  Guitar,
  CarFront,
  Volleyball,
  PartyPopper,
  ChevronDown,
  Star,
} from "lucide-react";
import { Range, day, dates, emptyRange, dateKey } from "./model";

export const categories = {
  "All items": LayoutGrid,
  Cameras: Camera,
  Electronics: Laptop,
  Bikes: Bike,
  Outdoors: TentTree,
  Tools: Drill,
  Gaming: Gamepad2,
  Music: Guitar,
  Vehicles: CarFront,
  Sports: Volleyball,
  Events: PartyPopper,
};
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="panel">
        <div className="between panelTop">
          <h2>{title}</h2>
          <GSAPFlairButton
            variant="control"
            type="button"
            aria-label="Close"
            className="icon"
            onClick={close}
          >
            <X />
          </GSAPFlairButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Select({
  label,
  value,
  options,
  change,
  labels = options,
}: {
  label: string;
  value: string;
  options: string[];
  change: (v: string) => void;
  labels?: string[];
}) {
  const [open, toggle] = useState(false);
  const [above, flip] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const index = Math.max(0, options.indexOf(value));
  function reveal() {
    const rect = trigger.current!.getBoundingClientRect();
    flip(
      innerHeight - rect.bottom < Math.min(290, options.length * 42 + 16) &&
        rect.top > innerHeight - rect.bottom,
    );
    toggle(true);
  }
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) toggle(false);
    };
    document.addEventListener("pointerdown", close);
    root.current
      ?.querySelector<HTMLButtonElement>("[aria-selected=true]")
      ?.focus({ preventScroll: true });
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  return (
    <div
      className="choice"
      ref={root}
      onBlur={(e) => {
        if (
          e.relatedTarget &&
          !e.currentTarget.contains(e.relatedTarget as Node)
        )
          toggle(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          toggle(false);
          trigger.current?.focus();
          return;
        }
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        if (!open) {
          reveal();
          return;
        }
        const nodes = Array.from(
          root.current!.querySelectorAll<HTMLButtonElement>("[role=option]"),
        );
        const i = nodes.indexOf(document.activeElement as HTMLButtonElement);
        const next =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? nodes.length - 1
              : (i + (e.key === "ArrowDown" ? 1 : -1) + nodes.length) %
                nodes.length;
        nodes[next]?.focus();
      }}
    >
      <GSAPFlairButton
        variant="control"
        type="button"
        className="choiceTrigger"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        ref={trigger}
        onClick={() => (open ? toggle(false) : reveal())}
      >
        <span>{labels[index]}</span>
        <ChevronDown size={16} />
      </GSAPFlairButton>
      {open && (
        <div
          id={id}
          role="listbox"
          aria-label={label}
          className={"optionsList" + (above ? " up" : "")}
        >
          {options.map((v, j) => (
            <GSAPFlairButton
              variant="control"
              type="button"
              key={v}
              role="option"
              aria-selected={j === index}
              tabIndex={j === index ? 0 : -1}
              onClick={() => {
                toggle(false);
                trigger.current?.focus({ preventScroll: true });
                change(v);
              }}
            >
              {labels[j]}
              {j === index && <Check size={16} />}
            </GSAPFlairButton>
          ))}
        </div>
      )}
    </div>
  );
}
export function Rating({ value }: { value: number }) {
  return (
    <span className="rating">
      <Star size={16} fill="#ffb21a" stroke="#ffb21a" />
      {value ? value.toFixed(1) : "New"}
    </span>
  );
}
export function Calendar({
  range,
  set,
  blocked = () => false,
}: {
  range: Range;
  set: (r: Range) => void;
  blocked?: (r: Range) => boolean;
}) {
  const today = dateKey(new Date());
  const [month, move] = useState(day(range.start || today));
  const m = month.getMonth(),
    y = month.getFullYear();
  const first = new Date(y, m, 1),
    last = new Date(y, m + 1, 0);
  const [warning, warn] = useState(false);
  function pick(k: string) {
    warn(false);
    if (!range.start || range.end || k < range.start)
      return set({ start: k, end: "" });
    const next = { start: range.start, end: k };
    if (blocked(next)) {
      warn(true);
      return;
    }
    set(next);
  }
  return (
    <div className="calendar">
      <div className="between">
        <GSAPFlairButton
          variant="control"
          className="icon"
          aria-label="Previous month"
          disabled={dateKey(first) <= today}
          onClick={() => move(new Date(y, m - 1, 1))}
        >
          <ChevronLeft />
        </GSAPFlairButton>
        <strong>
          {month.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </strong>
        <GSAPFlairButton
          variant="control"
          className="icon"
          aria-label="Next month"
          onClick={() => move(new Date(y, m + 1, 1))}
        >
          <ChevronRight />
        </GSAPFlairButton>
      </div>
      <div className="days">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((w) => (
          <span key={w}>{w}</span>
        ))}
        {Array.from({ length: first.getDay() }, (_, i) => (
          <i key={i} />
        ))}
        {Array.from({ length: last.getDate() }, (_, i) => {
          const k = dateKey(new Date(y, m, i + 1));
          return (
            <GSAPFlairButton
              variant="control"
              key={k}
              aria-label={k}
              className={
                range.start === k || range.end === k
                  ? "picked"
                  : k > range.start && k < range.end
                    ? "inside"
                    : ""
              }
              disabled={k < today || blocked({ start: k, end: k })}
              onClick={() => pick(k)}
            >
              {i + 1}
            </GSAPFlairButton>
          );
        })}
      </div>
      <div className="between mt-3">
        <small>
          {warning
            ? "Range includes an unavailable day"
            : !range.start
              ? "Select a pickup day"
              : !range.end
                ? "Select return day or tap again for one day"
                : dates(range)}
        </small>
        <GSAPFlairButton
          variant="control"
          className="link"
          onClick={() => {
            set(emptyRange);
            warn(false);
          }}
        >
          Clear
        </GSAPFlairButton>
      </div>
    </div>
  );
}

export async function resizePhoto(file: File) {
  const pic = await createImageBitmap(file);
  const ratio = Math.min(1, 850 / Math.max(pic.width, pic.height));
  const canvas = document.createElement("canvas");
  canvas.width = pic.width * ratio;
  canvas.height = pic.height * ratio;
  canvas.getContext("2d")!.drawImage(pic, 0, 0, canvas.width, canvas.height);
  pic.close();
  return canvas.toDataURL("image/webp", 0.82);
}
