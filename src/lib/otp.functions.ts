import { createServerFn } from "@tanstack/react-start";
import { deliverOtp, normalizePhone } from "@/lib/otp.server";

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

    const code = String(Math.floor(100000 + Math.random() * 900000));
    try {
      const delivery = await deliverOtp(phone, code, apiKey);
      if (!delivery.ok) return { ok: false, error: "The SMS provider did not accept this OTP. Please try again." };
    } catch {
      return { ok: false, error: "Could not reach the SMS service. Please try again." };
    }

    const { error } = await supabaseAdmin.from("otp_codes").insert({
      phone,
      code,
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

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("otp_codes")
      .select("id, code, expires_at, attempts, consumed_at")
      .eq("phone", phone)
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
      issueSession(phone);
    }

    return { ok: true };
  });

/** Drop the signed session cookie (used by the header sign-out button). */
export const signOutSession = createServerFn({ method: "POST" }).handler(async () => {
  const { clearSession } = await import("@/lib/session.server");
  clearSession();
  return { ok: true };
});
