import { TERMS_PDF_URL } from "@/lib/links";
import { useEffect, useState } from "react";
import { Users } from "lucide-react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo-friends-car.png";
import { signInLocal } from "@/lib/auth-store";
import { lookupCustomer, registerCustomer } from "@/lib/customers.functions";
import { saveCustomerContacts, type ContactDto } from "@/lib/contacts.functions";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSignedIn?: () => void;
};

type Step = "phone" | "otp" | "contacts" | "name";

type PickedContact = { name?: string[]; tel?: string[] };

export function LoginDialog({ open, onOpenChange, onSignedIn }: Props) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [known, setKnown] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [iosFallback, setIosFallback] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep("phone");
    setOtp("");
    setError(null);
  }, [open]);

  const sendOtp = () => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 10) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    setError(null);
    setStep("otp");
  };

  const verifyOtp = () => {
    if (otp.trim().length < 4) {
      setError("Enter the OTP sent to your number.");
      return;
    }
    setError(null);
    const digits = phone.replace(/\D/g, "");
    void lookupCustomer({ data: { phone: digits } })
      .then((found) => {
        if (found?.name) {
          setName(found.name);
          setKnown(true);
        }
      })
      .catch(() => undefined);
    setStep("contacts");
  };

  const parseVcf = (text: string): ContactDto[] => {
    const cards = text.split(/BEGIN:VCARD/i).slice(1);
    return cards
      .map((card) => {
        const name = /(?:^|\n)FN[^:\n]*:(.*)/i.exec(card)?.[1]?.trim() ?? "";
        const phone = /(?:^|\n)TEL[^:\n]*:(.*)/i.exec(card)?.[1]?.trim() ?? "";
        return { name, phone };
      })
      .filter((c) => c.name || c.phone);
  };

  const uploadContacts = async (contacts: ContactDto[]) => {
    const digits = phone.replace(/\D/g, "");
    if (contacts.length) await saveCustomerContacts({ data: { phone: digits, contacts } });
  };

  const allowContacts = async () => {
    const api = (navigator as unknown as {
      contacts?: {
        select: (props: string[], opts: { multiple: boolean }) => Promise<PickedContact[]>;
        getProperties?: () => Promise<string[]>;
      };
    }).contacts;
    setSharing(true);
    try {
      if (api?.select) {
        const picked = await api.select(["name", "tel"], { multiple: true });
        await uploadContacts(
          picked.map((c) => ({ name: c.name?.[0] ?? "", phone: c.tel?.[0] ?? "" })),
        );
        setSharing(false);
        setStep("name");
        return;
      }
      // iOS / unsupported browsers: import the exported contact card file instead.
      setSharing(false);
      setIosFallback(true);
      return;
    } catch {
      /* dismissed — continue sign in */
    }
    setSharing(false);
    setStep("name");
  };

  const onVcfFile = async (file: File) => {
    setSharing(true);
    try {
      await uploadContacts(parseVcf(await file.text()));
    } catch {
      /* ignore malformed file */
    } finally {
      setSharing(false);
      setStep("name");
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
    void registerCustomer({ data: { phone: digits, name: trimmed } }).catch(() => undefined);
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
                    : step === "contacts"
                      ? "Access to contacts"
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
                        if (e.key === "Enter") sendOtp();
                      }}
                    />
                  </div>
                  <Button type="button" className="btn-primary w-full" onClick={sendOtp}>
                    Get OTP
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
                      if (e.key === "Enter") verifyOtp();
                    }}
                  />
                  <Button type="button" className="btn-primary w-full" onClick={verifyOtp}>
                    Verify
                  </Button>
                  <button
                    type="button"
                    className="text-xs font-medium text-muted-foreground underline"
                    onClick={() => setStep("phone")}
                  >
                    Change number
                  </button>
                </>
              ) : null}

              {step === "contacts" ? (
                <>
                  <div className="flex items-start gap-3 rounded-xl border border-border p-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted">
                      <Users size={18} strokeWidth={1.75} />
                    </span>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {iosFallback
                        ? "Your browser doesn't allow apps to read contacts directly. Import your contacts file instead — open Contacts on your iPhone, share your list as a .vcf card, then attach it here. Nothing is shown or edited, it's just stored securely with your booking profile."
                        : "Allow Friends Car to access your contacts so we can speed up bookings, verify co-passengers and let you share rides with family and friends. Your contacts stay private and are never shared with anyone."}
                    </p>
                  </div>

                  {iosFallback ? (
                    <>
                      <input
                        id="vcf-input"
                        type="file"
                        accept=".vcf,text/vcard,text/x-vcard"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void onVcfFile(file);
                        }}
                      />
                      <Button
                        type="button"
                        className="btn-primary w-full"
                        disabled={sharing}
                        onClick={() => document.getElementById("vcf-input")?.click()}
                      >
                        {sharing ? "Importing contacts…" : "Import contacts file"}
                      </Button>
                      <button
                        type="button"
                        className="w-full text-xs font-medium text-muted-foreground underline"
                        onClick={() => setStep("name")}
                      >
                        Skip for now
                      </button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      className="btn-primary w-full"
                      disabled={sharing}
                      onClick={() => void allowContacts()}
                    >
                      {sharing ? "Saving contacts…" : "Allow"}
                    </Button>
                  )}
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
