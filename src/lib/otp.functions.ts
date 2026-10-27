import { createServerFn } from "@tanstack/react-start";
import { deliverOtp, normalizePhone } from "@/lib/otp.server";

const NONCE_COOKIE = "fc_otp";

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0]! % 900000));
}

export const sendOtp = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const phone = normalizePhone(data.phone);
    const apiKey = process.env["SMS_API_KEY"];
    if (!apiKey) return { ok: false, error: "SMS service is not configured." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Simple rate limit: max 5 codes per number per 10 minutes.
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count } = await supabaseAdmin
      .from("otp_codes")
      .select("id", { count: "exact", head: true })
      .eq("phone", phone)
      .gte("created_at", since);
    if ((count ?? 0) >= 5) return { ok: false, error: "Too many OTP requests. Please try again later." };

    const code = randomCode();
    try {
      const delivery = await deliverOtp(phone, code, apiKey);
      if (!delivery.ok) return { ok: false, error: "The SMS provider did not accept this OTP. Please try again." };
    } catch {
      return { ok: false, error: "Could not reach the SMS service. Please try again." };
    }

    // Bind this code to the requesting browser so strangers can't burn its attempts.
    const nonce = crypto.randomUUID();
    const { setCookie } = await import("@tanstack/react-start/server");
    setCookie(NONCE_COOKIE, nonce, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 10 * 60,
    });
    const { error } = await supabaseAdmin.from("otp_codes").insert({
      phone,
      code,
      client_nonce: await sha256(nonce),
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    if (error) return { ok: false, error: "Could not start verification. Please try again." };

    return { ok: true };
  });

export const verifyOtp = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string; code: string; purpose?: "login" | "passenger" }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const phone = normalizePhone(data.phone);
    const code = String(data.code ?? "").replace(/\D/g, "").slice(0, 6);
    if (code.length < 4) return { ok: false, error: "Enter the OTP sent to your number." };

    const { getCookie } = await import("@tanstack/react-start/server");
    const nonce = getCookie(NONCE_COOKIE);
    if (!nonce) return { ok: false, error: "Please request a new OTP." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("otp_codes")
      .select("id, code, expires_at, attempts, consumed_at")
      .eq("phone", phone)
      .eq("client_nonce", await sha256(nonce))
      .is("consumed_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!row) return { ok: false, error: "Please request a new OTP." };
    if (new Date(row.expires_at as string).getTime() < Date.now())
      return { ok: false, error: "This OTP has expired. Please request a new one." };
    if ((row.attempts as number) >= 5)
      return { ok: false, error: "Too many attempts. Please request a new OTP." };

    if ((row.code as string) !== code) {
      await supabaseAdmin
        .from("otp_codes")
        .update({ attempts: (row.attempts as number) + 1 })
        .eq("id", row.id);
      return { ok: false, error: "Incorrect OTP. Please try again." };
    }

    await supabaseAdmin
      .from("otp_codes")
      .update({ consumed_at: new Date().toISOString() })
      .eq("id", row.id);

    // Only a login verifies the caller's own number; verifying a co-traveller's
    // number must never hand the browser a session for that number.
    if ((data.purpose ?? "login") === "login") {
      const { issueSession } = await import("@/lib/session.server");
      await issueSession(phone);
    }

    return { ok: true };
  });

/** Drop the signed session cookie (used by the header sign-out button). */
export const signOutSession = createServerFn({ method: "POST" }).handler(async () => {
  const { clearSession } = await import("@/lib/session.server");
  await clearSession();
  return { ok: true };
});
