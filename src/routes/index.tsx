import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { HeroCarousel } from "@/components/HeroCarousel";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { categories, featuredVehicles, vehicleById } from "@/data/vehicles";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Friends Car — Rent Petrol, Diesel, CNG & Sunroof Cars" },
      {
        name: "description",
        content:
          "Friends Car is a minimalist car rental service. Browse cars by petrol, diesel, manual, CNG, sunroof and automatic categories and book by the day.",
      },
      { property: "og:title", content: "Friends Car — Rent Petrol, Diesel, CNG & Sunroof Cars" },
      {
        property: "og:description",
        content: "Minimalist car rental. Browse by fuel, transmission and features with Friends Car.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <div className="w-full flex-1">
        <SiteHeader />

        <div className="hero-bhopal hero-scrim w-full">
          <HeroCarousel vehicles={featuredVehicles} titleLight onDark />
        </div>

        <section className="catalogue-band border-t border-border/70 px-5 py-9 sm:px-10 sm:py-12">
          <div className="mb-6 flex items-end justify-between gap-3">
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-foreground">
              Browse by category
            </h2>
            <p className="text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              {categories.length} categories
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {categories.map((c) => {
              const thumb = vehicleById(c.thumbnailId);
              return (
                <Link
                  key={c.key}
                  to="/category/$key"
                  params={{ key: c.key }}
                  className="category-card group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold tracking-tight text-foreground">{c.label}</p>
                      <p className="mt-0.5 text-[0.6rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                        {c.vehicleIds.length} cars
                      </p>
                    </div>
                    <ArrowUpRight
                      size={16}
                      strokeWidth={1.75}
                      className="text-muted-foreground transition-colors group-hover:text-foreground"
                    />
                  </div>

                  {thumb ? (
                    <img
                      src={thumb.image}
                      alt={`${c.label} rental cars — ${thumb.brand} ${thumb.name}`}
                      width={1536}
                      height={1024}
                      loading="lazy"
                      className="category-card-img mt-2 w-full"
                    />
                  ) : null}
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
