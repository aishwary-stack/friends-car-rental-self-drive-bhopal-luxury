import { useSyncExternalStore } from "react";

export type City = "Bhopal" | "Indore" | "Ujjain";

export const CITIES: City[] = ["Bhopal", "Indore", "Ujjain"];

const KEY = "friendscar.city";

let current: City = "Bhopal";
let hydrated = false;
const listeners = new Set<() => void>();

function read(): City {
  if (typeof window === "undefined") return "Bhopal";
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw === "Indore" || raw === "Ujjain" ? raw : "Bhopal";
  } catch {
    return "Bhopal";
  }
}

export function setCity(city: City) {
  current = city;
  hydrated = true;
  try {
    window.localStorage.setItem(KEY, city);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function getCity(): City {
  if (!hydrated) {
    current = read();
    hydrated = true;
  }
  return current;
}

export function useCity(): City {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => getCity(),
    () => "Bhopal" as City,
  );
}
