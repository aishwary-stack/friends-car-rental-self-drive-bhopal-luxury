import { createFileRoute } from "@tanstack/react-router";
import { Menu } from "lucide-react";

import avatar from "@/assets/avatar.png";
import { HeroCarousel } from "@/components/HeroCarousel";
import { VehicleCatalog } from "@/components/VehicleCatalog";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Arcar — Rent Sports, Electric & SUV Cars" },
      {
        name: "description",
        content:
          "Arcar is a minimalist car rental service. Book the Ford Mustang, sports coupes, electric cars and SUVs in a few clicks.",
      },
      { property: "og:title", content: "Arcar — Rent Sports, Electric & SUV Cars" },
      {
        property: "og:description",
        content: "Minimalist car rental. Book sports cars, electric cars and SUVs with Arcar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const nav = ["Home", "Electric Cars", "Sports Cars", "SUV"];

function Index() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8 sm:px-8 sm:py-14">
      <div className="site-card w-full max-w-5xl">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border/70 px-5 py-4 sm:px-10 sm:py-6 md:grid-cols-3">
          <a href="#" className="min-w-0 truncate text-lg font-extrabold tracking-tight sm:text-xl">
            Arcar
          </a>

          <nav className="hidden justify-center md:flex">
            <ul className="flex items-center gap-7">
              {nav.map((item) => (
                <li key={item}>
                  <a href="#" className="nav-link">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center justify-end gap-2.5">
            <img
              src={avatar}
              alt=""
              width={512}
              height={512}
              loading="lazy"
              className="h-7 w-7 rounded-full object-cover ring-1 ring-border"
            />
            <span className="hidden text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-foreground sm:inline">
              My Account
            </span>
            <button type="button" aria-label="Open menu" className="md:hidden">
              <Menu size={18} strokeWidth={1.5} />
            </button>
          </div>
        </header>

        <HeroCarousel />
        <VehicleCatalog />
      </div>

      <p className="mt-8 text-center text-sm font-bold tracking-tight text-foreground">@pratapdesignn</p>
    </main>
  );
}
