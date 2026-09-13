import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Instagram, MapPin, MessageCircle, Pencil } from "lucide-react";

import { BookingDialog } from "@/components/BookingDialog";
import { DetailsDialog } from "@/components/DetailsDialog";
import { LoginDialog } from "@/components/LoginDialog";
import { formatPrice, vehicleSpec, type Vehicle } from "@/data/vehicles";
import { INSTAGRAM_URL, MAPS_URL, WHATSAPP_URL } from "@/lib/links";
import { useLocalUser } from "@/lib/auth-store";
import { isAdminPhone } from "@/lib/admin-phones";
import { setLocalRate, useCarPrices, useCarRates } from "@/lib/price-store";
import { adminSetCarPrice } from "@/lib/prices.functions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const socials = [
  { Icon: Instagram, label: "Instagram", href: INSTAGRAM_URL },
  { Icon: MessageCircle, label: "WhatsApp", href: WHATSAPP_URL },
  { Icon: MapPin, label: "Find us on Google Maps", href: MAPS_URL },
];

type Props = {
  vehicles: Vehicle[];
  /** Bottom of the section sits on a dark gradient — lighten the lower text. */
  onDark?: boolean;
};

export function HeroCarousel({ vehicles, onDark = false }: Props) {
  const [index, setIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [transitionDirection, setTransitionDirection] = useState<"next" | "previous">("next");
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [draftHour, setDraftHour] = useState("");
  const [draftKm, setDraftKm] = useState("");
  const [savingPrice, setSavingPrice] = useState(false);
  const count = vehicles.length;
  const user = useLocalUser();
  const isAdmin = !!user && isAdminPhone(user.phone);
  const priceMap = useCarPrices();
  const rateMap = useCarRates();


  const go = useCallback(
    (next: number) => {
      if (count === 0) return;
      const normalized = ((next % count) + count) % count;
      if (normalized === index) return;
      setPreviousIndex(index);
      setTransitionDirection(next > index ? "next" : "previous");
      setIndex(normalized);
    },
    [count, index],
  );

  useEffect(() => {
    setIndex(0);
  }, [vehicles]);

  useEffect(() => {
    setEditing(false);
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(index - 1);
      if (e.key === "ArrowRight") go(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go]);

  const slide = vehicles[index] ?? vehicles[0];
  if (!slide) return null;

  const price = priceMap[slide.id] ?? slide.price;

  const savePrice = async () => {
    const value = Math.round(Number(draft));
    if (!user || !Number.isFinite(value) || value < 0) return;
    const num = (s: string) => (s.trim() === "" ? null : Number.isFinite(Number(s)) ? Number(s) : null);
    const perHour = num(draftHour);
    const perKm = num(draftKm);
    setSavingPrice(true);
    try {
      await adminSetCarPrice({
        data: { adminPhone: user.phone, vehicleId: slide.id, price: value, perHour, perKm },
      });
      setLocalRate(slide.id, { price: value, perHour, perKm });
      setEditing(false);
    } catch {
      /* keep the editor open so the admin can retry */
    } finally {
      setSavingPrice(false);
    }
  };


  return (
    <section
      className="relative touch-pan-y select-none px-5 pb-8 pt-6 sm:px-10 sm:pb-12 md:pt-10"
      onTouchStart={(e) => {
        const t = e.touches[0];
        touchRef.current = t ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const start = touchRef.current;
        const t = e.changedTouches[0];
        touchRef.current = null;
        if (!start || !t || count < 2) return;
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
        go(dx < 0 ? index + 1 : index - 1);
      }}
    >

      {/* social rail */}
      <ul className="absolute left-2 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-5 sm:flex">
        {socials.map(({ Icon, label, href }) => (
          <li key={label}>
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              className="block text-muted-foreground transition-colors hover:text-foreground"
            >
              <Icon size={15} strokeWidth={1.75} />
            </a>
          </li>
        ))}
      </ul>

      {count > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous car"
            onClick={() => go(index - 1)}
            className="carousel-arrow left-1 sm:left-8"
          >
            <ChevronLeft size={18} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label="Next car"
            onClick={() => go(index + 1)}
            className="carousel-arrow right-1 sm:right-8"
          >
            <ChevronRight size={18} strokeWidth={1.5} />
          </button>
        </>
      ) : null}

      <div className="mx-auto max-w-6xl text-center">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.42em] text-muted-foreground sm:text-xs">
          {slide.brand}
        </p>
        <p className="hero-title mt-2 uppercase">{slide.name}</p>

        <div className="car-cube-stage relative -mt-[10%] sm:-mt-[7%]">
          {previousIndex !== null && vehicles[previousIndex] ? (
            <img
              src={vehicles[previousIndex].image}
              alt=""
              aria-hidden
              width={1536}
              height={1024}
              className={`car-cube-face car-cube-out-${transitionDirection} absolute inset-0 mx-auto w-full max-w-[720px]`}
            />
          ) : null}
          <img
            key={`${slide.id}-${transitionDirection}`}
            src={slide.image}
            alt={`${slide.brand} ${slide.name} ${slide.fuel} ${slide.transmission} rental car`}
            width={1536}
            height={1024}
            onAnimationEnd={() => setPreviousIndex(null)}
            className={`car-cube-face mx-auto w-full max-w-[720px] ${
              previousIndex === null ? "" : `car-cube-in-${transitionDirection}`
            }`}
          />
        </div>

        <p
          className={`-mt-2 text-[0.62rem] font-medium uppercase tracking-[0.16em] sm:-mt-4 ${
            onDark ? "on-dark-muted" : "text-muted-foreground"
          }`}
        >
          {vehicleSpec(slide)}
        </p>

        {editing ? (
          <div className="mx-auto mt-3 max-w-md rounded-xl border border-border bg-background p-4 text-left">
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Pricing formula · {slide.brand} {slide.name}
            </p>
            <p className="mt-1 text-xs font-semibold text-foreground">
              Total = Hrs × ₹{draftHour || 0} + Kms × ₹{draftKm || 0} + Days × ₹{draft || 0}
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Base / day
                <Input
                  value={draft}
                  inputMode="numeric"
                  autoFocus
                  className="mt-1 h-9"
                  onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 7))}
                />
              </label>
              <label className="block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Fixed price / hr
                <Input
                  value={draftHour}
                  inputMode="decimal"
                  className="mt-1 h-9"
                  onChange={(e) => setDraftHour(e.target.value.replace(/[^\d.]/g, "").slice(0, 8))}
                />
              </label>
              <label className="block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Fixed price / km
                <Input
                  value={draftKm}
                  inputMode="decimal"
                  className="mt-1 h-9"
                  onChange={(e) => setDraftKm(e.target.value.replace(/[^\d.]/g, "").slice(0, 8))}
                />
              </label>
            </div>
            <p className="mt-2 text-[0.65rem] text-muted-foreground">
              Leave hourly/km blank to auto-derive them (base ÷ 24 and base ÷ 100).
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Button type="button" size="sm" disabled={savingPrice} onClick={() => void savePrice()}>
                {savingPrice ? "Saving…" : "Save"}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (

          <p
            className={`mt-1 flex items-center justify-center gap-1.5 text-sm font-bold tracking-tight ${
              onDark ? "on-dark" : "text-foreground"
            }`}
          >
            {formatPrice(price)}
            <span
              className={`text-[0.6rem] font-medium uppercase tracking-[0.14em] ${
                onDark ? "on-dark-muted" : "text-muted-foreground"
              }`}
            >
              / day / 100 kms
            </span>
            {isAdmin ? (
              <button
                type="button"
                aria-label="Edit price"
                title="Edit price"
                onClick={() => {
                  const r = rateMap[slide.id];
                  setDraft(String(price));
                  setDraftHour(r?.perHour != null ? String(r.perHour) : String(Math.round((price / 24) * 100) / 100));
                  setDraftKm(r?.perKm != null ? String(r.perKm) : String(Math.round((price / 100) * 100) / 100));
                  setEditing(true);
                }}

                className={`ml-1 rounded-full border p-1 transition-opacity hover:opacity-100 ${
                  onDark ? "border-white/40 on-dark opacity-80" : "border-border text-muted-foreground"
                }`}
              >
                <Pencil size={12} strokeWidth={1.75} />
              </button>
            ) : null}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => (user ? setBookingOpen(true) : setLoginOpen(true))}
            className={`btn-primary ${onDark ? "btn-primary-on-dark" : ""}`}
          >
            Rent Now
          </button>
          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className={`btn-ghost ${onDark ? "btn-ghost-on-dark" : ""}`}
          >
            Details
          </button>
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 sm:hidden">
          {socials.map(({ Icon, label, href }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              className={onDark ? "on-dark-muted" : "text-muted-foreground"}
            >
              <Icon size={16} strokeWidth={1.75} />
            </a>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          {vehicles.map((v, i) => (
            <button
              key={v.id}
              type="button"
              aria-label={`Show ${v.name}`}
              aria-current={i === index}
              onClick={() => go(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === index
                  ? `w-5 ${onDark ? "dot-on-dark-active" : "bg-foreground"}`
                  : `w-1.5 ${onDark ? "dot-on-dark" : "bg-border hover:bg-muted-foreground"}`
              }`}
            />
          ))}
        </div>
      </div>

      <LoginDialog
        open={loginOpen}
        onOpenChange={setLoginOpen}
        onSignedIn={() => setBookingOpen(true)}
      />
      <BookingDialog open={bookingOpen} onOpenChange={setBookingOpen} vehicle={slide} />
      <DetailsDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        vehicle={slide}
        onRent={() => {
          setDetailsOpen(false);
          if (user) setBookingOpen(true);
          else setLoginOpen(true);
        }}
      />
    </section>
  );
}
