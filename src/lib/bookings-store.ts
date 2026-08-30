import { useSyncExternalStore } from "react";

export type BookingPlan = "hour" | "day" | "km";

export type StoredBooking = {
  id: string;
  phone: string;
  name: string;
  carLabel: string;
  vehicleId: string;
  plan: BookingPlan;
  pickup: string;
  ret: string;
  hours: number;
  kms: number;
  days: number;
  base: number;
  gst: number;
  deposit: number;
  total: number;
  createdAt: string;
};

const KEY = "friendscar.bookings";

let cache: StoredBooking[] | null = null;
const listeners = new Set<() => void>();

function read(): StoredBooking[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StoredBooking[]) : [];
  } catch {
    return [];
  }
}

function emit() {
  listeners.forEach((l) => l());
}

export function saveBooking(b: Omit<StoredBooking, "id" | "createdAt">): StoredBooking {
  const entry: StoredBooking = {
    ...b,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...(cache ?? read())].slice(0, 50);
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  emit();
  return entry;
}

export function useBookings(phone: string | undefined): StoredBooking[] {
  const all = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      if (!cache) cache = read();
      return cache;
    },
    () => EMPTY,
  );
  return phone ? all.filter((b) => b.phone === phone) : all;
}

const EMPTY: StoredBooking[] = [];
