import type { BookingPlan } from "@/lib/bookings-store";

export const GST_RATE = 0.18;
export const SECURITY_DEPOSIT = 3000;

export type RateOverrides = { perHour?: number | null; perKm?: number | null };

/** Internal rate card derived from the displayed base price (per day / per 100 kms). */
export function rates(basePrice: number, overrides?: RateOverrides) {
  return {
    perHour: overrides?.perHour ?? basePrice / 24,
    perKm: overrides?.perKm ?? basePrice / 100,
    perDay: basePrice,
  };
}

/** Hrs x fixed hour price + Kms x fixed km price. Unused unit is always 0. */
export function planBase(
  basePrice: number,
  plan: BookingPlan,
  hours: number,
  kms: number,
  days: number,
  overrides?: RateOverrides,
) {
  const r = rates(basePrice, overrides);
  if (plan === "hour") return Math.round(hours * r.perHour);
  if (plan === "km") return Math.round(kms * r.perKm);
  return Math.round(days * r.perDay);
}

export function receipt(base: number) {
  const gst = Math.round(base * GST_RATE);
  return { base, gst, deposit: SECURITY_DEPOSIT, total: base + gst + SECURITY_DEPOSIT };
}

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
