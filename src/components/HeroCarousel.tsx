import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Facebook, Instagram, Twitter, Chrome, Bookmark } from "lucide-react";

import { BookingDialog } from "@/components/BookingDialog";
import { DetailsDialog } from "@/components/DetailsDialog";
import { formatPrice, vehicleSpec, type Vehicle } from "@/data/vehicles";

const socials = [
  { Icon: Facebook, label: "Facebook" },
  { Icon: Twitter, label: "X" },
  { Icon: Chrome, label: "Google Plus" },
  { Icon: Instagram, label: "Instagram" },
  { Icon: Bookmark, label: "Pinterest" },
];

type Props = {
  vehicles: Vehicle[];
  /** Bottom of the section sits on a dark gradient — lighten the lower text. */
  onDark?: boolean;
};

export function HeroCarousel({ vehicles, onDark = false }: Props) {
  const [index, setIndex] = useState(0);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const count = vehicles.length;

  const go = useCallback(
    (next: number) => {
      if (count === 0) return;
      setIndex(((next % count) + count) % count);
    },
    [count],
  );

  useEffect(() => {
    setIndex(0);
  }, [vehicles]);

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

  return (
    <section className="relative px-5 pb-8 pt-6 sm:px-10 sm:pb-12 md:pt-10">
      {/* social rail */}
      <ul className="absolute left-2 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-5 sm:flex">
        {socials.map(({ Icon, label }) => (
          <li key={label}>
            <a
              href="#"
              aria-label={label}
              className="block text-muted-foreground transition-colors hover:text-foreground"
            >
              <Icon size={14} strokeWidth={1.75} />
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
        <h1 className="hero-title mt-2 uppercase">{slide.name}</h1>

        <div className="relative -mt-[10%] sm:-mt-[7%]">
          <img
            key={slide.id}
            src={slide.image}
            alt={`${slide.brand} ${slide.name} ${slide.fuel} ${slide.transmission} rental car`}
            width={1536}
            height={1024}
            className="car-image mx-auto w-full max-w-[720px]"
          />
        </div>

        <p
          className={`-mt-2 text-[0.62rem] font-medium uppercase tracking-[0.16em] sm:-mt-4 ${
            onDark ? "on-dark-muted" : "text-muted-foreground"
          }`}
        >
          {vehicleSpec(slide)}
        </p>
        <p
          className={`mt-1 text-sm font-bold tracking-tight ${
            onDark ? "on-dark" : "text-foreground"
          }`}
        >
          {formatPrice(slide.price)}
          <span
            className={`ml-1 text-[0.6rem] font-medium uppercase tracking-[0.14em] ${
              onDark ? "on-dark-muted" : "text-muted-foreground"
            }`}
          >
            / day
          </span>
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setBookingOpen(true)}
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

      <BookingDialog open={bookingOpen} onOpenChange={setBookingOpen} vehicle={slide} />
      <DetailsDialog open={detailsOpen} onOpenChange={setDetailsOpen} vehicle={slide} />
    </section>
  );
}
