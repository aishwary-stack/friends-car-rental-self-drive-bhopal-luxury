const SMS_ENDPOINT = "https://api.uniquedigitaloutreach.com/v1/sms";
const SENDER = "UDOPVL";

type SmsResponse = {
  id?: string;
  data?: Array<{ recipient?: string; messageId?: string }>;
  totalCount?: number;
  message?: string;
  error?: unknown;
};

export function normalizePhone(input: string): string {
  const digits = String(input ?? "").replace(/\D/g, "");
  const last10 = digits.slice(-10);
  if (last10.length !== 10) throw new Error("Enter a valid 10-digit mobile number.");
  return last10;
}

export async function deliverOtp(phone: string, code: string, apiKey: string) {
  const text = `Your OTP for mobile number verification on Velorent is ${code}. It is valid for 10 minutes. Do not share this OTP with anyone. - Velorent Private Limited`;
  const response = await fetch(SMS_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: apiKey.trim() },
    body: JSON.stringify({ sender: SENDER, to: `91${phone}`, text, type: "OTP" }),
  });
  const raw = await response.text();
  let result: SmsResponse = {};
  try {
    result = JSON.parse(raw) as SmsResponse;
  } catch {
    // The provider should always return JSON; handled by the validation below.
  }

  const messageId = result.data?.[0]?.messageId;
  if (!response.ok || result.error || !messageId || result.totalCount !== 1) {
    console.error("SMS send failed", response.status, raw.slice(0, 300));
    return { ok: false as const };
  }

  console.info("SMS accepted by provider", {
    requestId: result.id,
    messageId,
    recipient: result.data?.[0]?.recipient,
  });
  return { ok: true as const };
}