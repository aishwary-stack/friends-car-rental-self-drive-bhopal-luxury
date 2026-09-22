/**
 * Server-side signed session for the phone/OTP login.
 *
 * The browser never tells the server who it is: after a successful OTP the
 * server issues an HMAC-signed, http-only cookie holding the verified phone
 * number. Every server function derives the caller's identity from that
 * cookie, so a client-supplied `phone` / `adminPhone` field can no longer be
 * used to impersonate another customer or an admin.
 */
import { getCookie, setCookie } from "@tanstack/react-start/server";
import { createHmac, timingSafeEqual } from "node:crypto";

import { ADMIN_PHONES } from "@/lib/admin-phones";

const COOKIE = "fc_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function secret(): string {
  const value = process.env["SESSION_SECRET"];
  if (!value) throw new Error("Session signing is not configured.");
  return value;
}

function b64url(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/** Issue the session cookie for a phone number that has just passed OTP. */
export function issueSession(phone: string): void {
  const payload = b64url(JSON.stringify({ p: phone, e: Date.now() + MAX_AGE_SECONDS * 1000 }));
  setCookie(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export function clearSession(): void {
  setCookie(COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
}

/** The verified phone number of the caller, or null when not signed in. */
export function sessionPhone(): string | null {
  const raw = getCookie(COOKIE);
  if (!raw) return null;
  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return null;
  if (!safeEqual(signature, sign(payload))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      p?: string;
      e?: number;
    };
    if (!parsed.p || !parsed.e || parsed.e < Date.now()) return null;
    return String(parsed.p).replace(/\D/g, "").slice(-10) || null;
  } catch {
    return null;
  }
}

/** Phone number of the signed-in customer; throws when there is no session. */
export function requireCustomerPhone(): string {
  const phone = sessionPhone();
  if (!phone) throw new Error("Please sign in again to continue.");
  return phone;
}

/** Phone number of the signed-in admin; throws for everyone else. */
export function requireAdminPhone(): string {
  const phone = sessionPhone();
  if (!phone || !ADMIN_PHONES.includes(phone)) throw new Error("Not authorised");
  return phone;
}

export function isAdminSession(): boolean {
  const phone = sessionPhone();
  return Boolean(phone && ADMIN_PHONES.includes(phone));
}
