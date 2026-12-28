"use client";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useMarket } from "./shell";
import { marketFor, nearbyMarkets } from "./markets";
import { resolvePlace } from "./postal-client";
import markets from "../public/markets.json";

export function useNearby(city: string) {
  const { position, stock } = useMarket();
  const stored = position?.city === city ? position.point : null;
  const home = useMemo(() => marketFor(markets, city), [city]);
  const centre = stored ?? home;
  const lookup = useQuery({
    queryKey: ["market-origin", city],
    queryFn: () => resolvePlace(city),
    enabled: !centre,
    staleTime: Infinity,
    retry: false,
  });
  const origin = centre ?? lookup.data;
  const nearest = useMemo(
    () => nearbyMarkets(markets, city, origin),
    [city, origin],
  );
  const local = stock.get(city) ?? stock.get(home?.city ?? "") ?? [];
  return {
    local,
    stock,
    nearest,
    resolving: !centre && lookup.isPending,
    origin,
  };
}
