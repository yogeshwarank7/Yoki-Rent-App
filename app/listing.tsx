"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import { useState } from "react";
import Link from "./navigation";
import { useSearchParams } from "next/navigation";
import { useRouter } from "./navigation";
import { ImagePlus, MapPin, ArrowLeft, Check } from "lucide-react";
import { useMarket, Title, Empty } from "./shell";
import { inventoryReturn } from "./pagination";
import { useValidation } from "./forms";
import { CityField } from "./location";
import { Item, money, visibilityBlock } from "./model";
import { categories, resizePhoto, Select } from "./controls";
export function Listing({ admin = false }: { admin?: boolean }) {
  const { user, s, catalog, api, update, notify } = useMarket();
  const params = useSearchParams();
  const id = params.get("id");
  const { validate, field, message } = useValidation();
  const draftKey = "yoki-listing-draft";
  const draft = () => {
    try {
      return JSON.parse(sessionStorage.getItem(draftKey) || "null");
    } catch {
      return null;
    }
  };
  const original = catalog.find((i) => i.id === id);
  const router = useRouter();
  const [item, change] = useState<Item>(
    () =>
      original ||
      (!admin && draft()) || {
        id: "",
        title: "",
        price: 0,
        description: "",
        category: "Cameras",
        city: s.city,
        area: "",
        owner: admin
          ? (s.users.find((u) => u.role === "vendor")?.id ?? -1)
          : (user?.id ?? 0),
        instant: true,
        image: "",
        rating: 0,
        count: 0,
      },
  );
  const [choice, setChoice] = useState<boolean | null>(null);
  const block = visibilityBlock(item, s);
  const enabled = choice ?? !s.hidden.includes(item.id);
  const active = enabled && !block;
  const [busy, working] = useState(false);
  const fields = (p: Partial<Item>) => change((i) => ({ ...i, ...p }));
  if (id && (!original || (!admin && user?.id !== original.owner)))
    return <Empty title="Listing unavailable" />;
  if (admin && !s.users.some((u) => u.role === "vendor"))
    return (
      <Empty
        title="No vendor accounts available"
        sub="Create a vendor account before adding a listing."
      />
    );
  const options = Object.keys(categories)
    .slice(1)
    .filter((c) => admin || !s.blockedCategories.includes(c));
  const photo =
    item.image || api.data?.find((i) => i.category === item.category)?.image;
  const vendor = admin || user?.role === "vendor";
  function keep() {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(item));
    } catch {
      notify("Draft could not be stored", true);
    }
  }
  const Container = admin ? "section" : "main";
  return (
    <Container className={admin ? "adminEditor" : "wrap page"}>
      {!admin && vendor && (
        <Link href="/vendor/dashboard/" className="line backLink">
          <ArrowLeft size={18} />
          Back to dashboard
        </Link>
      )}
      <Title
        title={id ? "Edit listing" : "List an item"}
        sub="Set a daily rate and tell renters what’s included."
      >
        {vendor && (
          <div className="listingStatus">
            <span>Listing status</span>
            <div role="group" aria-label="Listing status">
              {[true, false].map((value) => (
                <GSAPFlairButton
                  variant="control"
                  key={String(value)}
                  type="button"
                  aria-pressed={active === value}
                  disabled={(value && !!block) || (!admin && !s.allowListings)}
                  onClick={() => setChoice(value)}
                >
                  {active === value && <Check size={16} />}
                  {value ? "Active" : "Inactive"}
                </GSAPFlairButton>
              ))}
            </div>
          </div>
        )}
      </Title>
      {vendor && block && (
        <p className="blockNotice">
          {block}. This item will stay hidden until the restriction is lifted.
        </p>
      )}
      <form
        noValidate
        className="split"
        onSubmit={(e) => {
          e.preventDefault();
          if (!validate(e))
            return notify("Check the highlighted listing details", true);
          if (!vendor) return;
          if (!admin && !id) sessionStorage.removeItem(draftKey);
          const entry = {
            ...item,
            owner: admin ? item.owner : user!.id,
            id: item.id || String(Date.now()),
            image: photo || "",
          };
          update({
            hidden: enabled
              ? s.hidden.filter((k) => k !== entry.id)
              : [...new Set([...s.hidden, entry.id])],
            own: [entry, ...s.own.filter((i) => i.id !== entry.id)],
          });
          notify(
            active
              ? id
                ? "Listing updated"
                : "Listing published"
              : "Listing saved as inactive",
          );
          router.push(admin ? inventoryReturn(params) : "/vendor/dashboard/");
        }}
      >
        <div className="box stack">
          <h2>Item details</h2>
          <label className="upload">
            {item.image ? (
              <img src={item.image} alt="Uploaded photo" />
            ) : (
              <ImagePlus />
            )}
            {busy
              ? "Processing…"
              : item.image
                ? "Change photo"
                : "Upload a product photo"}
            <input
              type="file"
              className="sr-only"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                working(true);
                try {
                  fields({ image: await resizePhoto(file) });
                } catch {
                  notify("Choose a valid photo", true);
                } finally {
                  working(false);
                }
              }}
            />
          </label>
          <label>
            Item name
            <input
              maxLength={60}
              required
              {...field("title")}
              value={item.title}
              placeholder="e.g. Canon EOS R6"
              onChange={(e) => fields({ title: e.target.value })}
            />
            {message("title")}
          </label>
          <div className="pair">
            <label>
              Category
              <Select
                label="Category"
                value={item.category}
                options={options}
                change={(category) => fields({ category })}
              />
            </label>
            <label>
              Daily rate (₹)
              <input
                type="number"
                {...field("price")}
                value={item.price || ""}
                min={1}
                max={1000000}
                required
                placeholder="500"
                onChange={(e) => fields({ price: +e.target.value })}
              />
              {message("price")}
            </label>
          </div>
          <label>
            Description
            <textarea
              rows={4}
              {...field("description")}
              value={item.description}
              maxLength={800}
              required
              placeholder="Condition, accessories and pickup instructions"
              onChange={(e) => fields({ description: e.target.value })}
            />
            {message("description")}
          </label>
          <div className="pair">
            <CityField
              value={item.city}
              onChange={(city) => fields({ city })}
            />
            <label>
              Neighbourhood
              <input
                maxLength={48}
                required
                {...field("area")}
                value={item.area}
                onChange={(e) => fields({ area: e.target.value })}
              />
              {message("area")}
            </label>
          </div>
          {admin && (
            <label>
              Vendor
              <Select
                label="Vendor"
                value={String(item.owner)}
                options={s.users
                  .filter((u) => u.role === "vendor")
                  .map((u) => String(u.id))}
                labels={s.users
                  .filter((u) => u.role === "vendor")
                  .map((u) => u.name)}
                change={(owner) => fields({ owner: +owner })}
              />
            </label>
          )}
          <label className="line">
            <input
              type="checkbox"
              checked={item.instant}
              onChange={() => fields({ instant: !item.instant })}
            />
            Allow instant bookings
          </label>
        </div>
        <aside className="box stack reserve">
          <div className="between">
            <h3>Listing preview</h3>
            {vendor && (
              <span
                className={"tag stateTag " + (active ? "enabled" : "disabled")}
              >
                {active ? "Active" : "Inactive"}
              </span>
            )}
          </div>
          <img src={photo} alt="Preview" className="previewPic" />
          <h2>{item.title || "Your item"}</h2>
          <p className="line">
            <MapPin />
            {item.area && item.area + ", "}
            {item.city}
          </p>
          <b>{money(item.price)} / day</b>
          {!item.image && <small>Using a sample category photo</small>}
          {!vendor ? (
            <>
              <p>Sign in as a vendor to publish. Your draft will follow you.</p>
              <GSAPFlairButton
                onClick={keep}
                href="/vendor/login/?next=list-item"
                className="btn"
              >
                Vendor login
              </GSAPFlairButton>
              <Link
                onClick={keep}
                href="/vendor/signup/?next=list-item"
                className="link"
              >
                Create vendor account
              </Link>
            </>
          ) : (
            <GSAPFlairButton
              disabled={
                busy ||
                (!admin &&
                  (!s.allowListings || !options.includes(item.category)))
              }
              className="btn"
            >
              {!admin && !s.allowListings
                ? "Listing paused"
                : id
                  ? "Save changes"
                  : active
                    ? "Publish listing"
                    : "Save as inactive"}
            </GSAPFlairButton>
          )}
        </aside>
      </form>
    </Container>
  );
}
