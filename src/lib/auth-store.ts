import { useSyncExternalStore } from "react";

export type LocalUser = { name: string; phone: string };

const KEY = "friendscar.user";

let current: LocalUser | null = null;
let hydrated = false;
const listeners = new Set<() => void>();

function read(): LocalUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as LocalUser) : null;
  } catch {
    return null;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

export function signInLocal(user: LocalUser) {
  current = user;
  hydrated = true;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(user));
  } catch {
    /* ignore */
  }
  emit();
}

export function signOutLocal() {
  current = null;
  hydrated = true;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  emit();
}

export function useLocalUser(): LocalUser | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      if (!hydrated) {
        current = read();
        hydrated = true;
      }
      return current;
    },
    () => null,
  );
}
