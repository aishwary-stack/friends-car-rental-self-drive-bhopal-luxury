import { createServerFn } from "@tanstack/react-start";

const SMS_ENDPOINT = "https://api.uniquedigitaloutreach.com/v1/sms";
const SENDER = "UDOPVL";

function normalizePhone(input: string): string {
  const digits = String(input ?? "").replace(/\D/g, "");
  const last10 = digits.slice(-10);
  if (last10.length !== 10) throw new Error("Enter a valid 10-digit mobile number.");
  return last10;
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

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const text = `Your OTP for mobile number verification on Velorent is ${code}. It is valid for 10 minutes. Do not share this OTP with anyone. - Velorent Private Limited`;

    let res: Response;
    try {
      res = await fetch(SMS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: apiKey },
        body: JSON.stringify({ sender: SENDER, to: `91${phone}`, text, type: "OTP" }),
      });
    } catch {
      return { ok: false, error: "Could not reach the SMS service. Please try again." };
    }

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("SMS send failed", res.status, body.slice(0, 300));
      return { ok: false, error: "Could not send OTP. Please try again." };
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
  .inputValidator((data: { phone: string; code: string }) => data)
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

    return { ok: true };
  });
