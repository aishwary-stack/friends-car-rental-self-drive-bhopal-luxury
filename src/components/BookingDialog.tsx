import { useEffect, useState } from "react";
import { Loader2, MessageCircle } from "lucide-react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { vehicles, type Vehicle } from "@/data/vehicles";
import { supabase } from "@/integrations/supabase/client";

const BUSINESS_WHATSAPP = "919111555325";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Car being booked. When omitted (plain login), the user picks nothing and we book generically. */
  vehicle?: Vehicle | undefined;
};

type Step = "phone" | "otp" | "details";

export function BookingDialog({ open, onOpenChange, vehicle }: Props) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const art = vehicle?.image ?? vehicles[0]?.image;
  const carLabel = vehicle ? `${vehicle.brand} ${vehicle.name}${vehicle.year ? ` ${vehicle.year}` : ""}` : "";

  useEffect(() => {
    if (!open) return;
    setStep("phone");
    setOtp("");
    setError(null);
  }, [open]);

  const e164 = `+91${phone.trim()}`;

  const sendOtp = async () => {
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithOtp({ phone: e164 });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setOtp("");
    setStep("otp");
  };

  const verifyOtp = async () => {
    if (otp.length !== 6) {
      setError("Enter the 6-digit code.");
      return;
    }
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.auth.verifyOtp({
      phone: e164,
      token: otp,
      type: "sms",
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setStep("details");
  };

  const bookNow = () => {
    const trimmed = name.trim();
    const ageNum = Number(age);
    if (trimmed.length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!Number.isFinite(ageNum) || ageNum < 18 || ageNum > 100) {
      setError("Please enter a valid age (18+).");
      return;
    }
    setError(null);
    const message = carLabel
      ? `Hi, I'm ${trimmed}. I'm interested in booking the ${carLabel} and would like to proceed with the booking.`
      : `Hi, I'm ${trimmed}. I'm interested in booking a car and would like to proceed with the booking.`;
    window.open(
      `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl overflow-hidden p-0 sm:max-w-3xl">
        <div className="grid md:grid-cols-2">
          <div className="hidden items-center justify-center bg-muted p-8 md:flex">
            {art ? (
              <img
                src={art}
                alt={carLabel || "Friends Car rental"}
                width={1536}
                height={1024}
                className="car-image w-full"
              />
            ) : null}
          </div>

          <div className="p-7">
            <DialogHeader>
              <DialogTitle className="text-2xl font-extrabold tracking-tight">
                {step === "details" ? "Almost there" : "Login / Sign Up"}
              </DialogTitle>
            </DialogHeader>

            {carLabel ? (
              <p className="mt-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Booking · {carLabel}
              </p>
            ) : null}

            <div className="mt-6 space-y-4">
              {step === "phone" ? (
                <>
                  <div className="flex gap-2">
                    <span className="inline-flex items-center rounded-md border border-input px-3 text-sm font-semibold">
                      +91
                    </span>
                    <Input
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="Enter your mobile number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-primary flex w-full items-center justify-center gap-2"
                    onClick={sendOtp}
                    disabled={busy}
                  >
                    {busy ? <Loader2 size={16} className="animate-spin" /> : null}
                    {busy ? "Sending OTP…" : "Get OTP"}
                  </button>
                </>
              ) : null}

              {step === "otp" ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Enter the 6-digit code sent to +91 {phone}.
                  </p>
                  <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                    <InputOTPGroup>
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <InputOTPSlot key={i} index={i} />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                  <button
                    type="button"
                    className="btn-primary flex w-full items-center justify-center gap-2"
                    onClick={verifyOtp}
                    disabled={busy}
                  >
                    {busy ? <Loader2 size={16} className="animate-spin" /> : null}
                    {busy ? "Verifying…" : "Verify OTP"}
                  </button>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      className="text-xs font-medium text-muted-foreground underline"
                      onClick={() => setStep("phone")}
                    >
                      Change number
                    </button>
                    <button
                      type="button"
                      className="text-xs font-medium text-muted-foreground underline disabled:opacity-50"
                      onClick={sendOtp}
                      disabled={busy}
                    >
                      Resend OTP
                    </button>
                  </div>
                </>
              ) : null}

              {step === "details" ? (
                <>
                  <Input
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={60}
                  />
                  <Input
                    placeholder="Your age"
                    inputMode="numeric"
                    value={age}
                    onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 3))}
                  />
                  <button
                    type="button"
                    className="btn-primary flex w-full items-center justify-center gap-2"
                    onClick={bookNow}
                  >
                    <MessageCircle size={16} strokeWidth={2} />
                    Book Now on WhatsApp
                  </button>
                </>
              ) : null}

              {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}

              <p className="pt-2 text-[0.65rem] leading-relaxed text-muted-foreground">
                By continuing, you agree to Friends Car's Privacy Policy &amp; Terms of Use.
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
