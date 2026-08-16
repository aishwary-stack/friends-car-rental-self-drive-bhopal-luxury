import { useEffect, useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";
import { format } from "date-fns";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { vehicles, type Vehicle } from "@/data/vehicles";
import { useLocalUser } from "@/lib/auth-store";
import { TERMS_PDF_URL } from "@/lib/links";


const BUSINESS_WHATSAPP = "919111555325";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Car being booked. When omitted (plain login), the user picks nothing and we book generically. */
  vehicle?: Vehicle | undefined;
};

type Step = "name" | "dates";

const TIMES = (() => {
  const out: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (const m of [0, 30]) {
      const dt = new Date();
      dt.setHours(h, m, 0, 0);
      out.push(format(dt, "hh:mm a"));
    }
  }
  return out;
})();

export function BookingDialog({ open, onOpenChange, vehicle }: Props) {
  const user = useLocalUser();
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [pickupDate, setPickupDate] = useState<Date | undefined>();
  const [pickupTime, setPickupTime] = useState<string>("");
  const [returnDate, setReturnDate] = useState<Date | undefined>();
  const [returnTime, setReturnTime] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const art = vehicle?.image ?? vehicles[0]?.image;
  const carLabel = vehicle ? `${vehicle.brand} ${vehicle.name}${vehicle.year ? ` ${vehicle.year}` : ""}` : "";

  useEffect(() => {
    if (!open) return;
    if (user) {
      setName(user.name);
      setStep("dates");
    } else {
      setStep("name");
    }
    setError(null);
  }, [open, user]);


  const today = useMemo(() => new Date(), []);

  const continueToDates = () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Please enter your name.");
      return;
    }
    setError(null);
    setStep("dates");
  };

  const bookNow = () => {
    if (!pickupDate || !pickupTime || !returnDate || !returnTime) {
      setError("Please select pickup and return date & time.");
      return;
    }
    if (returnDate.getTime() < pickupDate.getTime()) {
      setError("Return date cannot be before pickup date.");
      return;
    }
    const trimmed = name.trim();
    setError(null);
    const message = carLabel
      ? `Hi, I'm ${trimmed}. I'm interested in booking the ${carLabel} and would like to proceed with the booking.\n\nPickup: ${format(pickupDate, "dd MMM yyyy")} at ${pickupTime}\nReturn: ${format(returnDate, "dd MMM yyyy")} at ${returnTime}`
      : `Hi, I'm ${trimmed}. I'm interested in booking a car and would like to proceed with the booking.\n\nPickup: ${format(pickupDate, "dd MMM yyyy")} at ${pickupTime}\nReturn: ${format(returnDate, "dd MMM yyyy")} at ${returnTime}`;
    const url = `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(message)}`;
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto overscroll-contain p-0 sm:max-w-3xl">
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
                {step === "dates" ? "Select dates" : "Book this car"}
              </DialogTitle>
            </DialogHeader>

            {carLabel ? (
              <p className="mt-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Booking · {carLabel}
              </p>
            ) : null}

            <div className="mt-6 space-y-4">
              {step === "name" ? (
                <>
                  <Input
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={60}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") continueToDates();
                    }}
                  />
                  <Button type="button" className="btn-primary w-full" onClick={continueToDates}>
                    Continue
                  </Button>
                </>
              ) : null}

              {step === "dates" ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Pickup date
                      </label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start font-normal">
                            {pickupDate ? format(pickupDate, "dd MMM yyyy") : "Pick a date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={pickupDate}
                            onSelect={setPickupDate}
                            disabled={{ before: today }}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div>
                      <label className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Pickup time
                      </label>
                      <Select value={pickupTime} onValueChange={setPickupTime}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Pick time" />
                        </SelectTrigger>
                        <SelectContent>
                          {TIMES.map((t) => (
                            <SelectItem key={t} value={t}>
                              {t}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Return date
                      </label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start font-normal">
                            {returnDate ? format(returnDate, "dd MMM yyyy") : "Pick a date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={returnDate}
                            onSelect={setReturnDate}
                            disabled={{ before: pickupDate ?? today }}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div>
                      <label className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Return time
                      </label>
                      <Select value={returnTime} onValueChange={setReturnTime}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Pick time" />
                        </SelectTrigger>
                        <SelectContent>
                          {TIMES.map((t) => (
                            <SelectItem key={t} value={t}>
                              {t}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn-primary flex w-full items-center justify-center gap-2"
                    onClick={bookNow}
                  >
                    <MessageCircle size={16} strokeWidth={2} />
                    Book Now on WhatsApp
                  </button>
                  {user ? null : (
                    <button
                      type="button"
                      className="text-xs font-medium text-muted-foreground underline"
                      onClick={() => setStep("name")}
                    >
                      Back
                    </button>
                  )}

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
