import { useEffect, useSyncExternalStore } from "react";

import { supabase } from "@/integrations/supabase/client";

export type CarRate = { price: number; perHour: number | null; perKm: number | null };

type PriceMap = Record<string, number>;
type RateMap = Record<string, CarRate>;

let rates: RateMap = {};
let prices: PriceMap = {};
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function syncPrices() {
  const next: PriceMap = {};
  for (const [id, r] of Object.entries(rates)) next[id] = r.price;
  prices = next;
}

export function loadCarPrices(force = false): Promise<void> {
  if (loaded && !force) return Promise.resolve();
  if (loading && !force) return loading;
  const run = (async () => {
    const { data } = await supabase.from("car_prices").select("vehicle_id, price, per_hour, per_km");
    const next: RateMap = {};
    for (const row of data ?? []) {
      const r = row as { vehicle_id: string; price: number; per_hour: number | null; per_km: number | null };
      next[r.vehicle_id] = {
        price: Number(r.price),
        perHour: r.per_hour === null || r.per_hour === undefined ? null : Number(r.per_hour),
        perKm: r.per_km === null || r.per_km === undefined ? null : Number(r.per_km),
      };
    }
    rates = next;
    syncPrices();
    loaded = true;
    emit();
  })();
  loading = run;
  return run;
}

export function setLocalRate(vehicleId: string, rate: CarRate) {
  rates = { ...rates, [vehicleId]: rate };
  syncPrices();
  emit();
}

export function setLocalPrice(vehicleId: string, price: number) {
  const prev = rates[vehicleId];
  setLocalRate(vehicleId, { price, perHour: prev?.perHour ?? null, perKm: prev?.perKm ?? null });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Live overrides of car prices set by the admin. Falls back to the static price. */
export function useCarPrices(): PriceMap {
  useEffect(() => {
    void loadCarPrices();
  }, []);
  return useSyncExternalStore(subscribe, () => prices, () => prices);
}

/** Full rate card (base price + optional fixed hour/km prices) per vehicle. */
export function useCarRates(): RateMap {
  useEffect(() => {
    void loadCarPrices();
  }, []);
  return useSyncExternalStore(subscribe, () => rates, () => rates);
}
