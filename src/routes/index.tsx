import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { HeroCarousel } from "@/components/HeroCarousel";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { categories, featuredVehicles, vehicleById } from "@/data/vehicles";

const SITE = "https://friendscarselfdrivecar.com";

const TITLE = "Friends Car Bhopal — Self Drive Car Rental in Bhopal";
const DESCRIPTION =
  "Friends Car is a self drive car rental service in Bhopal. Rent hatchbacks, sedans and SUVs — petrol, diesel, CNG, manual, automatic and sunroof cars — on daily, weekly and monthly plans with doorstep delivery.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE + "/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "geo.region", content: "IN-MP" },
      { name: "geo.placename", content: "Bhopal" },
    ],
    links: [{ rel: "canonical", href: SITE + "/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "AutoRental",
          "@id": SITE + "/#business",
          name: "Friends Car",
          legalName: "Friends Car Services (India) Private Limited",
          description: DESCRIPTION,
          url: SITE + "/",
          telephone: "+91-9111555325",
          email: "friendscarindia@gmail.com",
          priceRange: "₹₹",
          image: SITE + "/favicon.ico",
          address: {
            "@type": "PostalAddress",
            streetAddress: "Plot No. 9, Golf Link Colony, Lalghati Square",
            addressLocality: "Bhopal",
            addressRegion: "Madhya Pradesh",
            postalCode: "462030",
            addressCountry: "IN",
          },
          geo: { "@type": "GeoCoordinates", latitude: 23.1866894, longitude: 77.438736 },
          areaServed: [
            { "@type": "City", name: "Bhopal" },
            { "@type": "State", name: "Madhya Pradesh" },
          ],
          openingHoursSpecification: [
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
              ],
              opens: "07:00",
              closes: "23:00",
            },
          ],
          sameAs: [
            "https://www.instagram.com/friendscarindia",
            "https://wa.me/919111555325",
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Friends Car",
          url: SITE + "/",
        }),
      },
    ],
  }),
  component: Index,
});


function Index() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <div className="site-card w-full flex-1">
        <SiteHeader />

        <div className="px-5 pt-6 sm:px-10">
          <h1 className="max-w-3xl text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
            Self Drive Car Rental in Bhopal
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Friends Car gives you the keys — no driver, no hourly haggling. Hatchbacks, sedans and SUVs
            in petrol, diesel and CNG, manual or automatic, on daily, weekly and monthly plans across
            Bhopal with doorstep delivery on request.
          </p>
        </div>

        <HeroCarousel vehicles={featuredVehicles} />


        <section className="border-t border-border/70 px-5 py-9 sm:px-10 sm:py-12">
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
