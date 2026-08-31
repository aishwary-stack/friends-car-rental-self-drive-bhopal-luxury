import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Lock, MessageCircle, ShieldCheck } from "lucide-react";
import { format } from "date-fns";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DocumentsDialog } from "@/components/DocumentsDialog";
import { vehicles, type Vehicle } from "@/data/vehicles";
import { useLocalUser } from "@/lib/auth-store";
import { TERMS_PDF_URL } from "@/lib/links";
import { useCarPrices, useCarRates } from "@/lib/price-store";
import { inr, planBase, receipt } from "@/lib/pricing";
import { createBooking } from "@/lib/bookings.functions";
import { saveBooking, type BookingPlan } from "@/lib/bookings-store";


const BUSINESS_WHATSAPP = "919111555325";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Car being booked. When omitted (plain login), the user picks nothing and we book generically. */
  vehicle?: Vehicle | undefined;
};

type Step = "name" | "dates" | "receipt";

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

const KM_PRESETS = [100, 200, 300, 500];

function combine(date: Date | undefined, time: string): Date | null {
  if (!date || !time) return null;
  const m = /^(\d{2}):(\d{2}) (AM|PM)$/.exec(time);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3] === "PM") h += 12;
  const d = new Date(date);
  d.setHours(h, Number(m[2]), 0, 0);
  return d;
}

export function BookingDialog({ open, onOpenChange, vehicle }: Props) {
  const user = useLocalUser();
  const rateMap = useCarRates();
  const priceMap = useCarPrices();
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [plan, setPlan] = useState<BookingPlan>("hour");
  const [openPlan, setOpenPlan] = useState<BookingPlan | null>(null);
  const [pickupDate, setPickupDate] = useState<Date | undefined>();
  const [pickupTime, setPickupTime] = useState<string>("");
  const [returnDate, setReturnDate] = useState<Date | undefined>();
  const [returnTime, setReturnTime] = useState<string>("");
  const [kms, setKms] = useState<number>(100);
  const [customKm, setCustomKm] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [kmHint, setKmHint] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);


  const art = vehicle?.image ?? vehicles[0]?.image;
  const carLabel = vehicle ? `${vehicle.brand} ${vehicle.name}${vehicle.year ? ` ${vehicle.year}` : ""}` : "";
  const basePrice = vehicle ? (priceMap[vehicle.id] ?? vehicle.price) : (vehicles[0]?.price ?? 0);
  const overrides = vehicle ? rateMap[vehicle.id] : undefined;


  useEffect(() => {
    if (!open) return;
    if (user) {
      setName(user.name);
      setStep("dates");
    } else {
      setStep("name");
    }
    setOpenPlan(null);
    setError(null);

  }, [open, user]);

  const today = useMemo(() => new Date(), []);

  const pickupAt = combine(pickupDate, pickupTime);
  const returnAt = plan === "day" ? combine(returnDate, pickupTime) : combine(returnDate, returnTime);

  const hours = useMemo(() => {
    if (plan !== "hour" || !pickupAt || !returnAt) return 0;
    const diff = (returnAt.getTime() - pickupAt.getTime()) / 3_600_000;
    return diff > 0 ? Math.ceil(diff) : 0;
  }, [plan, pickupAt, returnAt]);

  const days = useMemo(() => {
    if (plan !== "day" || !pickupAt || !returnAt) return 0;
    const diff = (returnAt.getTime() - pickupAt.getTime()) / 86_400_000;
    return diff >= 0 ? Math.max(1, Math.ceil(diff)) : 0;
  }, [plan, pickupAt, returnAt]);

  const base = planBase(basePrice, plan, hours, plan === "km" ? kms : 0, days, overrides);
  const bill = receipt(base);

  const continueToDates = () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Please enter your name.");
      return;
    }
    setError(null);
    setStep("dates");
  };

  const validate = (): string | null => {
    if (!pickupDate || !pickupTime) return "Please select pickup date & time.";
    if (plan === "hour") {
      if (!returnDate || !returnTime) return "Please select return date & time.";
      if (hours < 5) return "Minimum booking is 5 hours.";
    }
    if (plan === "day" && !returnDate) return "Please select the return date.";
    if (plan === "km" && kms < 100) return "Minimum 100 kms.";
    return null;
  };

  const openReceipt = () => {
    const v = validate();
    if (v) {
      setError(v);
      return;
    }
    setError(null);
    const record = {
      phone: user?.phone ?? "",
      name: name.trim(),
      carLabel: carLabel || "Friends Car",
      vehicleId: vehicle?.id ?? "",
      plan,
      pickup: pickupAt ? pickupAt.toISOString() : "",
      ret: returnAt ? returnAt.toISOString() : "",
      hours,
      kms: plan === "km" ? kms : 0,
      days,
      base: bill.base,
      gst: bill.gst,
      deposit: bill.deposit,
      total: bill.total,
    };
    saveBooking(record);
    if (user?.phone) {
      void createBooking({ data: { ...record, pickup: record.pickup || null, ret: record.ret || null } }).catch(
        () => undefined,
      );
    }
    setStep("receipt");
  };


  const planSummary =
    plan === "hour"
      ? `${hours || 0} hrs`
      : plan === "day"
        ? `${days || 0} day${days === 1 ? "" : "s"}`
        : `${kms} kms`;

  const whatsapp = () => {
    const lines = [
      `Hi, I'm ${name.trim()}. I'd like to book${carLabel ? ` the ${carLabel}` : " a car"}.`,
      "",
      `Plan: ${plan === "hour" ? "Per Hour" : plan === "day" ? "Per Day" : "Per KMs"} (${planSummary})`,
      pickupAt ? `Pickup: ${format(pickupAt, "dd MMM yyyy, hh:mm a")}` : "",
      returnAt ? `Return: ${format(returnAt, "dd MMM yyyy, hh:mm a")}` : "",
      `Total payable: ${inr(bill.total)}`,
    ].filter(Boolean);
    const url = `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`;
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const planRow = (key: BookingPlan, label: string, children: React.ReactNode) => (
    <div key={key} className="rounded-xl border border-border">
      <button
        type="button"
        onClick={() => {
          setOpenPlan((cur) => (cur === key ? null : key));
          setPlan(key);
          setError(null);
        }}
        className="flex w-full items-center justify-between px-3 py-2.5 text-xs font-semibold"
      >
        {label}
        <ChevronDown
          size={15}
          strokeWidth={2}
          className={`transition-transform ${openPlan === key ? "rotate-180" : ""}`}
        />
      </button>
      {openPlan === key ? <div className="space-y-3 border-t border-border px-3 py-3">{children}</div> : null}
    </div>
  );


  const dateField = (
    label: string,
    value: Date | undefined,
    onChange: (d: Date | undefined) => void,
    min: Date,
  ) => (
    <div>
      <label className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </label>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-start font-normal">
            {value ? format(value, "dd MMM yyyy") : "Pick a date"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={value}
            onSelect={onChange}
            disabled={{ before: min }}
            className="pointer-events-auto p-3"
          />
        </PopoverContent>
      </Popover>
    </div>
  );

  const timeField = (label: string, value: string, onChange: (t: string) => void) => (
    <div>
      <label className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </label>
      <Select value={value} onValueChange={onChange}>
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
  );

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
                {step === "receipt" ? "Payment details" : step === "dates" ? "Select dates" : "Book this car"}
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
                  <div className="space-y-2">
                    {planRow(
                      "hour",
                      "Per Hour",
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          {dateField("Pickup date", pickupDate, setPickupDate, today)}
                          {timeField("Pickup time", pickupTime, setPickupTime)}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          {dateField("Return date", returnDate, setReturnDate, pickupDate ?? today)}
                          {timeField("Return time", returnTime, setReturnTime)}
                        </div>
                        <p className="text-[0.65rem] text-muted-foreground">Minimum booking duration is 5 hours.</p>
                      </>,
                    )}

                    {planRow(
                      "day",
                      "Per Day",
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          {dateField("Pickup date", pickupDate, setPickupDate, today)}
                          {timeField("Pickup time", pickupTime, setPickupTime)}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          {dateField("Return date", returnDate, setReturnDate, pickupDate ?? today)}
                          <div>
                            <label className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                              Return time
                            </label>
                            <div className="flex h-9 items-center rounded-md border border-border px-3 text-sm text-muted-foreground">
                              {pickupTime || "Same as pickup"}
                            </div>
                          </div>
                        </div>
                        <p className="text-[0.65rem] text-muted-foreground">
                          Day plan runs on 24-hour cycles, so return time matches your pickup time.
                        </p>
                      </>,
                    )}

                    {planRow(
                      "km",
                      "Per KMs",
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          {dateField("Pickup date", pickupDate, setPickupDate, today)}
                          {timeField("Pickup time", pickupTime, setPickupTime)}
                        </div>
                        <div>
                          <label className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                            Return time
                          </label>
                          <button
                            type="button"
                            onClick={() => setKmHint(true)}
                            className="flex h-9 w-full items-center rounded-md border border-border px-3 text-left text-sm text-muted-foreground"
                          >
                            Not needed for KM plan
                          </button>
                          {kmHint ? (
                            <p className="mt-1 text-[0.65rem] font-semibold text-destructive">Try Hourly</p>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {KM_PRESETS.map((k) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => {
                                setKms(k);
                                setCustomKm("");
                              }}
                              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                                kms === k && !customKm ? "border-foreground" : "border-border text-muted-foreground"
                              }`}
                            >
                              {k} km
                            </button>
                          ))}
                        </div>
                        <div>
                          <label className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                            Custom kms (min 100, steps of 50)
                          </label>
                          <Input
                            type="number"
                            min={100}
                            step={50}
                            value={customKm}
                            placeholder="e.g. 250"
                            onChange={(e) => {
                              setCustomKm(e.target.value);
                              const n = Number(e.target.value);
                              if (Number.isFinite(n) && n >= 100) setKms(Math.round(n / 50) * 50);
                            }}
                          />
                        </div>
                      </>,
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={openReceipt}
                    className="flex w-full items-center justify-between rounded-xl bg-foreground px-4 py-3 text-background"
                  >
                    <span className="text-left">
                      <span className="block text-lg font-extrabold tracking-tight">{inr(bill.base)}</span>
                      <span className="block text-[0.6rem] uppercase tracking-[0.14em] opacity-75">
                        {planSummary}
                      </span>
                    </span>
                    <ChevronRight size={20} strokeWidth={2.25} />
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

              {step === "receipt" ? (
                <>
                  <div className="rounded-xl border border-border p-4 text-sm">
                    <div className="flex justify-between py-1.5">
                      <span className="text-muted-foreground">
                        Plan price ({plan === "hour" ? "Per Hour" : plan === "day" ? "Per Day" : "Per KMs"} ·{" "}
                        {planSummary})
                      </span>
                      <span className="font-semibold">{inr(bill.base)}</span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-muted-foreground">GST (18%)</span>
                      <span className="font-semibold">{inr(bill.gst)}</span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-muted-foreground">Refundable security deposit</span>
                      <span className="font-semibold">{inr(bill.deposit)}</span>
                    </div>
                    <div className="mt-2 flex justify-between border-t border-border pt-3 text-base font-extrabold">
                      <span>Total</span>
                      <span>{inr(bill.total)}</span>
                    </div>
                  </div>

                  {pickupAt ? (
                    <p className="text-[0.65rem] text-muted-foreground">
                      Pickup {format(pickupAt, "dd MMM yyyy, hh:mm a")}
                      {returnAt ? ` · Return ${format(returnAt, "dd MMM yyyy, hh:mm a")}` : ""}
                    </p>
                  ) : null}

                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="Unlocks after your documents are verified"
                    className="btn-primary flex w-full cursor-not-allowed items-center justify-center gap-2 opacity-50"
                  >
                    <Lock size={14} strokeWidth={2} />
                    Pay Now
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-foreground px-3 py-2 text-xs font-semibold"
                    onClick={() => setDocsOpen(true)}
                  >
                    <ShieldCheck size={14} strokeWidth={2} />
                    Verify now
                  </button>
                  <p className="text-[0.65rem] text-muted-foreground">
                    Payment unlocks once your documents are verified by our team.
                  </p>

                  <button
                    type="button"
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold"
                    onClick={whatsapp}
                  >
                    <MessageCircle size={14} strokeWidth={2} />
                    Confirm on WhatsApp
                  </button>
                  <button
                    type="button"
                    className="text-xs font-medium text-muted-foreground underline"
                    onClick={() => setStep("dates")}
                  >
                    Back
                  </button>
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
        <DocumentsDialog open={docsOpen} onOpenChange={setDocsOpen} />
      </DialogContent>
    </Dialog>

  );
}
