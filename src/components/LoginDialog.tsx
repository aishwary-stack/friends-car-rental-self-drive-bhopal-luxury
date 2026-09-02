import { TERMS_PDF_URL } from "@/lib/links";
import { useEffect, useState } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo-friends-car.png";
import { signInLocal } from "@/lib/auth-store";
import { lookupCustomer, registerCustomer } from "@/lib/customers.functions";
import { getCity } from "@/lib/city-store";
import { sendOtp, verifyOtp } from "@/lib/otp.functions";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSignedIn?: () => void;
};

type Step = "phone" | "otp" | "name";

export function LoginDialog({ open, onOpenChange, onSignedIn }: Props) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [known, setKnown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep("phone");
    setOtp("");
    setError(null);
    setInfo(null);
    setBusy(false);
  }, [open]);

  const requestOtp = async (resend = false) => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 10) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const res = await sendOtp({ data: { phone: digits } });
      if (!res.ok) {
        setError(res.error ?? "Could not send OTP. Please try again.");
        return;
      }
      setInfo(resend ? "A new OTP has been sent." : `OTP sent to +91 ${digits}.`);
      setOtp("");
      setStep("otp");
    } catch {
      setError("Could not send OTP. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async () => {
    if (otp.trim().length < 4) {
      setError("Enter the OTP sent to your number.");
      return;
    }
    setError(null);
    setInfo(null);
    setBusy(true);
    const digits = phone.replace(/\D/g, "");
    try {
      const res = await verifyOtp({ data: { phone: digits, code: otp.trim() } });
      if (!res.ok) {
        setError(res.error ?? "Incorrect OTP. Please try again.");
        return;
      }
      const found = await lookupCustomer({ data: { phone: digits } }).catch(() => null);
      if (found?.name) {
        setName(found.name);
        setKnown(true);
      }
      setStep("name");
    } catch {
      setError("Could not verify the OTP. Please try again.");
    } finally {
      setBusy(false);
    }
  };


  const finish = () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    setError(null);
    const digits = phone.replace(/\D/g, "");
    void registerCustomer({ data: { phone: digits, name: trimmed, city: getCity() } }).catch(() => undefined);
    signInLocal({ name: trimmed, phone: `+91 ${digits}` });
    onOpenChange(false);
    onSignedIn?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto overscroll-contain p-0 sm:max-w-3xl">
        <div className="grid md:grid-cols-2">
          <div className="hidden flex-col items-center justify-center gap-3 bg-muted p-8 md:flex">
            <img src={logo} alt="Friends Car logo" width={512} height={512} className="w-40 object-contain" />
            <span className="text-lg font-extrabold tracking-tight">Friends Car</span>
          </div>

          <div className="p-7">
            <DialogHeader>
              <DialogTitle className="text-2xl font-extrabold tracking-tight">
                {step === "phone"
                  ? "Sign in"
                  : step === "otp"
                    ? "Verify OTP"
                    : known
                      ? "Confirm your name"
                      : "Your details"}
              </DialogTitle>
            </DialogHeader>

            <div className="mt-6 space-y-4">
              {step === "phone" ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-input px-3 py-2 text-sm font-semibold">+91</span>
                    <Input
                      inputMode="numeric"
                      placeholder="Mobile number"
                      value={phone}
                      maxLength={10}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void requestOtp();
                      }}
                    />
                  </div>
                  <Button type="button" className="btn-primary w-full" disabled={busy} onClick={() => void requestOtp()}>
                    {busy ? "Sending…" : "Get OTP"}
                  </Button>
                </>
              ) : null}

              {step === "otp" ? (
                <>
                  <Input
                    inputMode="numeric"
                    placeholder="Enter OTP"
                    value={otp}
                    maxLength={6}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void submitOtp();
                    }}
                  />
                  <Button type="button" className="btn-primary w-full" disabled={busy} onClick={() => void submitOtp()}>
                    {busy ? "Verifying…" : "Verify"}
                  </Button>
                  <div className="flex items-center justify-between gap-3">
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
                      disabled={busy}
                      onClick={() => void requestOtp(true)}
                    >
                      Resend OTP
                    </button>
                  </div>
                </>
              ) : null}


              {step === "name" ? (
                <>
                  <Input
                    placeholder="Full name"
                    value={name}
                    maxLength={60}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") finish();
                    }}
                  />
                  <p className="text-[0.65rem] leading-relaxed text-muted-foreground">
                    {known
                      ? "This is the name we have on record. You can edit it if needed."
                      : "Please enter your name exactly as mentioned on your Government ID."}
                  </p>
                  <Button type="button" className="btn-primary w-full" onClick={finish}>
                    {known ? "Next" : "Continue"}
                  </Button>
                </>
              ) : null}

              {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
              {!error && info ? <p className="text-xs font-medium text-muted-foreground">{info}</p> : null}


              <p className="pt-2 text-[0.65rem] leading-relaxed text-muted-foreground">
                By continuing, you agree to Friends Car's{" "}
                <a href={TERMS_PDF_URL} target="_blank" rel="noreferrer" className="link-blue">
                  Privacy Policy &amp; Terms of Use
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
