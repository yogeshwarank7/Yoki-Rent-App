"use client";
import Link from "./navigation";
import { Heart, MapPin, Zap } from "lucide-react";
import { heartMotion } from "./motion";
import { Rating } from "./controls";
import { Item, money, total } from "./model";
import { product, useMarket } from "./shell";
export function Favorite({ id }: { id: string }) {
  const { lib, save, user } = useMarket();
  const loved = lib.saved.includes(id);
  return (
    <button
      className={"favorite" + (loved ? " loved" : "")}
      aria-pressed={loved}
      aria-label={loved ? "Remove from wishlist" : "Add to wishlist"}
      onClick={(e) => {
        if (user) heartMotion(e.currentTarget, !loved);
        save(id);
      }}
    >
      {user && (
        <span className="heartBurst" aria-hidden>
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      )}
      <Heart fill={loved ? "currentColor" : "none"} />
    </button>
  );
}
export function Cards({
  items,
  showTotal = false,
  distances,
}: {
  items: Item[];
  showTotal?: boolean;
  distances?: Map<string, number>;
}) {
  const { s } = useMarket();
  return (
    <div className="cards">
      {items.map((i, index) => (
        <article className="product" key={i.id}>
          <Link href={product(i.id)} prefetch={false}>
            <div className="photo">
              <img
                decoding="async"
                loading={index < 4 ? "eager" : "lazy"}
                src={i.image}
                alt={i.title}
              />
              {i.instant && (
                <span className="instant">
                  <Zap size={14} fill="currentColor" />
                  Instant book
                </span>
              )}
            </div>
            <div className="between">
              <h3>{i.title}</h3>
              <Rating value={i.rating} />
            </div>
            <p className="line">
              <MapPin size={15} />
              {distances?.has(i.city) ? (
                <span>
                  {i.city} ·{" "}
                  {distances.get(i.city)! < 1
                    ? "<1"
                    : Math.round(distances.get(i.city)!)}{" "}
                  km
                </span>
              ) : (
                <span>
                  {i.area}, {i.city}
                </span>
              )}
            </p>
            <div className="price">
              <strong>{money(i.price)}</strong> / day{" "}
              {showTotal && s.range.start && (
                <span> · {money(total({ item: i, ...s.range }))} total</span>
              )}
            </div>
          </Link>
          <Favorite id={i.id} />
        </article>
      ))}
    </div>
  );
}
