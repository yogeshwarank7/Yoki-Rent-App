"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  MapPin,
  LocateFixed,
  LoaderCircle,
  Search,
} from "lucide-react";
import { useMarket } from "./shell";
import { findPlaces, nearbyPlace } from "./postal-client";
import { Modal } from "./controls";
import markets from "../public/markets.json";
import { distanceKm, type Point } from "./markets";
import { detectCity, serviceAreas, Place } from "./geo";

const marketNames = new Map(markets.map((m) => [m.city, m]));
export function CityField({
  value,
  onChange,
  label = "City",
}: {
  value: string;
  onChange?: (city: string) => void;
  label?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [visible, setVisible] = useState(false);
  const city = onChange ? value : draft;
  return (
    <div className="cityField">
      <span>{label}</span>
      <input type="hidden" name="city" value={city} />
      <GSAPFlairButton
        variant="control"
        type="button"
        onClick={() => setVisible(true)}
        aria-label={label + " · " + city}
      >
        <MapPin size={16} />
        <span>{city}</span>
        <ChevronDown size={16} />
      </GSAPFlairButton>
      {visible &&
        createPortal(
          <Modal title={label} close={() => setVisible(false)}>
            <LocationPicker
              value={city}
              onChoose={onChange || setDraft}
              close={() => setVisible(false)}
            />
          </Modal>,
          document.querySelector(".app")!,
        )}
    </div>
  );
}
export function LocationPicker({
  close,
  value,
  onChoose,
}: {
  close: () => void;
  value?: string;
  onChoose?: (place: string) => void;
}) {
  const { s, stock, update, notify, setPosition } = useMarket();
  const [query, search] = useState("");
  const [term, setTerm] = useState("");
  const [submitted, submit] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, fail] = useState("");
  const [approx, suggest] = useState("");
  const request = useRef(0);
  const estimate = useRef<Point | null>(null);
  const directory = useQuery({
    queryKey: ["india-postal", term],
    queryFn: () => findPlaces(term),
    enabled: term.length >= 2,
    staleTime: Infinity,
    retry: 1,
  });
  const current = value || s.city;
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  useEffect(() => {
    const t = setTimeout(() => setTerm(query.toLowerCase().trim()), 160);
    return () => clearTimeout(t);
  }, [query]);
  const postal = directory.data ?? [];
  function choose(city: string, point: Point | null = null) {
    if (!onChoose) setPosition(point ? { city, point } : null);
    request.current++;
    if (onChoose) onChoose(city);
    else {
      update({ city, pickupSelected: true });
      notify("Pickup location set to " + city);
    }
    close();
  }
  function locate() {
    if (!window.isSecureContext || !navigator.geolocation) {
      fail(
        "Location is unavailable here. Use HTTPS or search by city or PIN code.",
      );
      return;
    }
    const token = ++request.current;
    fail("");
    suggest("");
    setWaiting(true);
    function problem(text: string) {
      if (request.current !== token) return;
      fail(text);
      setWaiting(false);
    }
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude, longitude, accuracy } = coords;
        if (request.current !== token) return;
        const point = { lat: latitude, lon: longitude };
        estimate.current = point;
        const cityCentre = markets.reduce((best, m) =>
          distanceKm(m, point) < distanceKm(best, point) ? m : best,
        );
        const known =
          detectCity(latitude, longitude, accuracy) ??
          (accuracy <= 5000 &&
          distanceKm(cityCentre, point) + accuracy / 1000 <= 7
            ? cityCentre.city
            : null);
        if (known) {
          choose(known, point);
          return;
        }
        const city = await nearbyPlace({ latitude, longitude, accuracy }).catch(
          () => null,
        );
        if (request.current !== token) return;
        if (!city)
          return problem(
            "No nearby Indian postal area found. Search or enter your location below.",
          );
        setWaiting(false);
        suggest(city);
      },
      (e) =>
        problem(
          e.code === 1
            ? "Location permission is off. Allow it in browser settings or search below."
            : "Couldn’t get your location. Try again or enter a city or PIN code.",
        ),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }
  const cities = [
    ...new Set([
      current,
      ...serviceAreas.map((p) => p.city),
      "Coimbatore",
      "Hyderabad",
      "Pune",
      "Kolkata",
      "Jaipur",
      "Kochi",
      "Madurai",
      "Tiruppur",
      "Palakkad",
      "Mysuru",
      "Ahmedabad",
      "Lucknow",
      "Surat",
      "Noida",
      "Chandigarh",
      ...(term ? stock.keys() : []),
    ]),
  ];
  const choices: Place[] = cities.flatMap((city) => {
    const area = serviceAreas.find((p) => p.city === city);
    const market = marketNames.get(city);
    const local = stock.get(city) ?? [];
    const match =
      term && local.find((i) => i.area.toLowerCase().includes(term));
    if (
      term &&
      !city.toLowerCase().includes(term) &&
      !match &&
      !market?.alias.toLowerCase().includes(term) &&
      !market?.state.toLowerCase().includes(term) &&
      !(area && term.startsWith(area.pin))
    )
      return [];
    return [
      {
        city,
        detail: [
          match && city.toLowerCase() !== term
            ? match.area
            : (market?.state ?? city.split(", ").slice(1).join(", ")),
          local.length
            ? local.length + " " + (local.length === 1 ? "rental" : "rentals")
            : "Browse nearby",
        ]
          .filter(Boolean)
          .join(" · "),
      },
    ];
  });
  const score = (city: string) => {
    const n = city.toLowerCase();
    return n === term
      ? 5
      : !term
        ? 0
        : n.startsWith(term)
          ? 4
          : marketNames.get(city)?.alias.toLowerCase().includes(term)
            ? 3
            : n.includes(term)
              ? 2
              : 1;
  };
  const options = [
    ...choices
      .sort((a, b) => score(b.city) - score(a.city))
      .slice(0, term ? 15 : 20),
    ...postal.filter(
      (p) =>
        !choices.some(
          (v) =>
            v.city === p.city ||
            (v.city + ", " + marketNames.get(v.city)?.state).toLowerCase() ===
              p.city.toLowerCase(),
        ),
    ),
  ];
  const pending = term !== query.toLowerCase().trim();
  const manual = query.trim().replace(/\s+/g, " ");
  const canEnter =
    /^[\p{L}0-9][\p{L}\p{M}0-9 .,\u2019\u200c\u200d\x27()\/-]{1,65}$/u.test(
      manual,
    ) &&
    /\p{L}/u.test(manual) &&
    !options.some((p) => p.city.toLowerCase() === term);
  const resolving = pending || (term.length >= 2 && directory.isPending);
  useEffect(() => {
    if (!submitted || resolving) return;
    submit(false);
    const first = options[0];
    if (
      first &&
      (first.city.toLowerCase().split(",")[0] === term ||
        /^\d{6}$/.test(term) ||
        serviceAreas.some(
          (area) =>
            area.city === first.city && area.alias.toLowerCase() === term,
        ))
    )
      choose(first.city);
    else if (canEnter) choose(manual);
  }, [submitted, resolving, term]);
  return (
    <div className="pickup stack">
      <GSAPFlairButton
        variant="control"
        type="button"
        onClick={locate}
        disabled={waiting}
        className="line detect"
      >
        {waiting ? <LoaderCircle className="animate-spin" /> : <LocateFixed />}
        <span>
          {waiting ? "Finding your location…" : "Use my current location"}
          <small>Coordinates stay on this device.</small>
        </span>
      </GSAPFlairButton>
      {error && (
        <p role="alert" className="danger">
          {error}
        </p>
      )}
      {approx && (
        <GSAPFlairButton
          variant="control"
          type="button"
          className="option nearbyPlace"
          onClick={() => choose(approx, estimate.current)}
        >
          <MapPin size={18} />
          <span>
            Confirm approximate location<small>{approx}</small>
          </span>
        </GSAPFlairButton>
      )}
      <label className="placeSearch">
        <Search size={18} />
        <input
          type="search"
          placeholder="City, village or PIN code"
          aria-label="Search city, village or PIN code"
          value={query}
          maxLength={66}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit(true);
              setTerm(query.trim().toLowerCase());
            }
          }}
          onChange={(e) => {
            request.current++;
            setWaiting(false);
            fail("");
            suggest("");
            submit(false);
            search(e.target.value);
          }}
        />
      </label>
      <div className="placesList" key={term}>
        {!pending &&
          options.map(({ city, detail }) => (
            <GSAPFlairButton
              variant="control"
              type="button"
              key={city}
              className="option"
              aria-pressed={current === city}
              onClick={() => choose(city)}
            >
              <MapPin size={18} />
              <span>
                {city.split(", ")[0]}
                <small>{detail}</small>
              </span>
              {current === city && <Check className="ml-auto" />}
            </GSAPFlairButton>
          ))}
        {resolving ? (
          <small role="status">Searching India…</small>
        ) : (
          <>
            {directory.isError && (
              <small>
                Postal search is unavailable. You can still enter a place name.
              </small>
            )}
            {!options.length && !canEnter && (
              <p>Try a town name or a six-digit Indian PIN code.</p>
            )}
            {canEnter && (
              <GSAPFlairButton
                variant="control"
                type="button"
                className="option"
                onClick={() => choose(manual)}
              >
                <MapPin size={17} />
                <span>
                  Use “{manual}”<small>Enter manually · India</small>
                </span>
              </GSAPFlairButton>
            )}
          </>
        )}
      </div>
      <small className="attribution">
        India · Postal data from{" "}
        <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
          GeoNames
        </a>
      </small>
    </div>
  );
}
