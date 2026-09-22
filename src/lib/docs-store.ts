import { useSyncExternalStore } from "react";

export type DocKey = "id" | "id_back" | "licence" | "live" | "occupation";
export type DocStatus = "pending" | "approved" | "rejected";

export type DocEntry = { file?: string; status: DocStatus };

export type Person = {
  id: string;
  name: string;
  isSelf: boolean;
  phone: string;
  phoneVerified: boolean;
  status: DocStatus;
  docs: Record<DocKey, DocEntry>;
};

const KEY = "friendscar.docs";

const EMPTY: Person[] = [];

const listeners = new Set<() => void>();
let current: Person[] | null = null;
let hydrated = false;

export function emptyDocs(): Record<DocKey, DocEntry> {
  return {
    id: { status: "pending" },
    id_back: { status: "pending" },
    licence: { status: "pending" },
    live: { status: "pending" },
    occupation: { status: "pending" },
  };
}

export function newPerson(name: string, isSelf = false): Person {
  return {
    id: Math.random().toString(36).slice(2),
    name,
    isSelf,
    phone: "",
    phoneVerified: false,
    status: "pending",
    docs: emptyDocs(),
  };
}

function read(): Person[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Person[]) : [];
  } catch {
    return [];
  }
}

export function savePeople(people: Person[]) {
  current = people;
  hydrated = true;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(people));
  } catch {
    /* storage full or unavailable */
  }
  listeners.forEach((l) => l());
}

export function usePeople(): Person[] {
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
      return current ?? EMPTY;
    },
    () => EMPTY,
  );
}

/** Downscale an image file to a compact data URL for local storage. */
export function fileToDataUrl(file: File, max = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const src = String(reader.result);
      if (!file.type.startsWith("image/")) {
        resolve(src);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
