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

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Issue the session cookie for a phone number that has just passed OTP. */
export async function issueSession(phone: string): Promise<void> {
  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  const { data, error } = await (await admin())
    .from("app_sessions")
    .insert({ phone, expires_at: new Date(expires).toISOString() })
    .select("id")
    .single();
  if (error || !data) throw new Error("Could not start session.");
  const payload = b64url(JSON.stringify({ p: phone, s: data.id, e: expires }));
  setCookie(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

function readCookie(): { phone: string; sid: string } | null {
  const raw = getCookie(COOKIE);
  if (!raw) return null;
  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return null;
  if (!safeEqual(signature, sign(payload))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      p?: string;
      s?: string;
      e?: number;
    };
    if (!parsed.p || !parsed.s || !parsed.e || parsed.e < Date.now()) return null;
    const phone = String(parsed.p).replace(/\D/g, "").slice(-10);
    return phone ? { phone, sid: String(parsed.s) } : null;
  } catch {
    return null;
  }
}

/** Revoke the current session server-side and drop the cookie. */
export async function clearSession(): Promise<void> {
  const current = readCookie();
  if (current) {
    await (await admin())
      .from("app_sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", current.sid);
  }
  setCookie(COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
}

/** The verified phone number of the caller, or null when not signed in / revoked. */
export async function sessionPhone(): Promise<string | null> {
  const current = readCookie();
  if (!current) return null;
  const { data } = await (await admin())
    .from("app_sessions")
    .select("phone, expires_at, revoked_at")
    .eq("id", current.sid)
    .maybeSingle();
  if (!data || data.revoked_at || data.phone !== current.phone) return null;
  if (new Date(data.expires_at).getTime() < Date.now()) return null;
  return current.phone;
}

/** Phone number of the signed-in customer; throws when there is no session. */
export async function requireCustomerPhone(): Promise<string> {
  const phone = await sessionPhone();
  if (!phone) throw new Error("Please sign in again to continue.");
  return phone;
}

/** Phone number of the signed-in admin; throws for everyone else. */
export async function requireAdminPhone(): Promise<string> {
  const phone = await sessionPhone();
  if (!phone || !ADMIN_PHONES.includes(phone)) throw new Error("Not authorised");
  return phone;
}

export async function isAdminSession(): Promise<boolean> {
  const phone = await sessionPhone();
  return Boolean(phone && ADMIN_PHONES.includes(phone));
}
