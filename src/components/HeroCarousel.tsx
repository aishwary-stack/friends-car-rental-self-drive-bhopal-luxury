import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Facebook, Instagram, Twitter, Chrome, Bookmark } from "lucide-react";

import tharRoxx from "@/assets/hero-thar-roxx.png";
import scorpio from "@/assets/hero-scorpio.png";
import dzire from "@/assets/hero-dzire.png";

type Slide = {
  brand: string;
  model: string;
  image: string;
  alt: string;
};

const slides: Slide[] = [
  { brand: "Mahindra", model: "Thar Roxx", image: tharRoxx, alt: "Black Mahindra Thar Roxx SUV" },
  { brand: "Mahindra", model: "Scorpio S11", image: scorpio, alt: "Dark blue Mahindra Scorpio S11 SUV" },
  { brand: "Maruti", model: "Dzire", image: dzire, alt: "White Maruti Suzuki Dzire sedan" },
];

const socials = [
  { Icon: Facebook, label: "Facebook" },
  { Icon: Twitter, label: "X" },
  { Icon: Chrome, label: "Google Plus" },
  { Icon: Instagram, label: "Instagram" },
  { Icon: Bookmark, label: "Pinterest" },
];

export function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const go = useCallback((next: number) => {
    setIndex((next + slides.length) % slides.length);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(index - 1);
      if (e.key === "ArrowRight") go(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go]);

  const slide = slides[index] ?? slides[0]!;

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

      <div className="mx-auto max-w-3xl text-center">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.42em] text-muted-foreground sm:text-xs">
          {slide.brand}
        </p>
        <h1 className="hero-title mt-2 uppercase">{slide.model}</h1>

        <div className="relative -mt-[14%] sm:-mt-[11%]">
          <img
            key={slide.image}
            src={slide.image}
            alt={slide.alt}
            width={1536}
            height={1024}
            className="car-image mx-auto w-full max-w-[560px]"
          />
        </div>

        <div className="-mt-2 flex flex-wrap items-center justify-center gap-3 sm:-mt-4">
          <button type="button" className="btn-primary">
            Rent Now
          </button>
          <button type="button" className="btn-ghost">
            Details
          </button>
        </div>

        <div className="mt-7 flex items-center justify-center gap-2">
          {slides.map((s, i) => (
            <button
              key={s.model}
              type="button"
              aria-label={`Show ${s.model}`}
              aria-current={i === index}
              onClick={() => go(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? "w-5 bg-foreground" : "w-1.5 bg-border hover:bg-muted-foreground"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
