import { useEffect, useSyncExternalStore } from "react";

import { supabase } from "@/integrations/supabase/client";

type PriceMap = Record<string, number>;

let prices: PriceMap = {};
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function loadCarPrices(force = false): Promise<void> {
  if (loaded && !force) return Promise.resolve();
  if (loading && !force) return loading;
  loading = supabase
    .from("car_prices")
    .select("vehicle_id, price")
    .then(({ data }) => {
      const next: PriceMap = {};
      for (const row of data ?? []) next[row.vehicle_id as string] = Number(row.price);
      prices = next;
      loaded = true;
      emit();
    })
    .then(() => undefined);
  return loading;
}

export function setLocalPrice(vehicleId: string, price: number) {
  prices = { ...prices, [vehicleId]: price };
  emit();
}

/** Live overrides of car prices set by the admin. Falls back to the static price. */
export function useCarPrices(): PriceMap {
  useEffect(() => {
    void loadCarPrices();
  }, []);
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => prices,
    () => prices,
  );
}
