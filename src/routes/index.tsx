import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { HeroCarousel } from "@/components/HeroCarousel";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { categories, featuredVehicles, vehicleById, vehicles } from "@/data/vehicles";
import bhopalBg from "@/assets/bhopal-bg.jpg.asset.json";
import bhopalBgMobile from "@/assets/bhopal-bg-mobile.jpg.asset.json";
import indoreBg from "@/assets/indore-bg.png.asset.json";
import indoreBgMobile from "@/assets/indore-bg-mobile.png.asset.json";
import ujjainBg from "@/assets/ujjain-bg.png.asset.json";
import ujjainBgMobile from "@/assets/ujjain-bg-mobile.png.asset.json";
import { useCity, type City } from "@/lib/city-store";

const CITY_BACKGROUNDS: Record<City, { desktop: string; mobile: string }> = {
  Bhopal: { desktop: bhopalBg.url, mobile: bhopalBgMobile.url },
  Indore: { desktop: indoreBg.url, mobile: indoreBgMobile.url },
  Ujjain: { desktop: ujjainBg.url, mobile: ujjainBgMobile.url },
};

const CITY_AREAS: Record<City, string> = {
  Bhopal:
    "MP Nagar, Arera Colony, Kolar Road, Hoshangabad Road, Bairagarh and Ayodhya Bypass included",
  Indore: "Vijay Nagar, Palasia, Rau, AB Road, Rajwada and Airport Road included",
  Ujjain: "Mahakal Temple area, Nanakheda, Freeganj, Indore Road and Dewas Road included",
};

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
          sameAs: ["https://www.instagram.com/friendscarindia", "https://wa.me/919111555325"],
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
  const city = useCity();
  const bg = CITY_BACKGROUNDS[city];
  return (
    <main className="relative flex min-h-screen flex-col">
      {/* City background photo — fixed cover, sits behind all content.
          Mobile (portrait) image on small screens, desktop image from sm up. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-0 bg-cover bg-center bg-no-repeat sm:hidden"
        style={{ backgroundImage: `url(${bg.mobile})`, height: "100lvh" }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-0 hidden bg-cover bg-center bg-no-repeat sm:block"
        style={{ backgroundImage: `url(${bg.desktop})`, height: "100lvh" }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-0"
        style={{ background: "oklch(0.99 0 0 / 0.35)", height: "100lvh" }}
      />
      <div className="home-site-card site-card relative z-10 w-full flex-1">
        <SiteHeader />

        <div className="px-5 pt-6 sm:px-10">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
            Self Drive Car Rental in {city}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Friends Car gives you the keys — no driver, no hourly haggling. Hatchbacks, sedans and
            SUVs in petrol, diesel and CNG, manual or automatic, on daily, weekly and monthly plans
            across {city} with doorstep delivery on request.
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

        <section className="border-t border-border/70 px-5 py-9 sm:px-10 sm:py-12">
          <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
            Why people in {city} rent self drive cars from Friends Car
          </h2>
          <div className="mt-5 grid gap-6 md:grid-cols-3">
            <div>
              <h3 className="text-sm font-bold tracking-tight">
                Drive it yourself, on your own plan
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Book by the day, the week or the month. Pick up from our office, or ask for doorstep
                delivery anywhere in {city} — {CITY_AREAS[city]}.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">A car for every trip</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                CNG hatchbacks for daily city running, sedans for airport and railway station runs,
                and SUVs with sunroof for weekend drives to Bhimbetka, Sanchi, Pachmarhi, Indore and
                Jabalpur. Manual and automatic options across the fleet.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">Simple, verified booking</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Sign in with your mobile number, upload your driving licence and government ID once,
                and get verified. Choose your pickup and return time, and confirm on WhatsApp. A
                refundable security deposit is collected at pickup; fuel or CNG is on actuals.
              </p>
            </div>
          </div>

          <h2 className="mt-10 text-xl font-extrabold tracking-tight sm:text-2xl">
            Self drive car rental in {city} — common questions
          </h2>
          <dl className="mt-4 grid gap-5 md:grid-cols-2">
            <div>
              <dt className="text-sm font-bold tracking-tight">
                What documents do I need to rent a self drive car in {city}?
              </dt>
              <dd className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                A valid Indian driving licence, one government photo ID (Aadhaar, Voter ID or
                passport), a live photo and an occupation proof such as a student or work ID. You
                can upload all of these in your Friends Car account before pickup.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-bold tracking-tight">Where can I pick up the car?</dt>
              <dd className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                From our office at Plot No. 9, Golf Link Colony, Lalghati Square, Bhopal (M.P.)
                462030 — minutes from Raja Bhoj Airport. Doorstep delivery and pickup across {city}{" "}
                can be arranged on request.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-bold tracking-tight">
                Is there a minimum rental duration?
              </dt>
              <dd className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Bookings start from a single day, and weekly and monthly plans bring the per-day
                rate down. Choose your pickup and return date and time while booking.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-bold tracking-tight">
                Can I take the car outside {city}?
              </dt>
              <dd className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Yes — outstation trips across Madhya Pradesh are allowed. Tell us your route while
                booking so we can confirm the kilometre plan that suits the trip.
              </dd>
            </div>
          </dl>

          <h2 className="mt-10 text-sm font-bold tracking-tight">All self drive cars in {city}</h2>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {vehicles.map((v) => (
              <Link key={v.id} to="/cars/$id" params={{ id: v.id }} className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                {v.brand} {v.name}{v.note ? ` (${v.note})` : ""}
              </Link>
            ))}
          </div>
        </section>
      </div>

      <div className="relative z-10">
        <SiteFooter />
      </div>
    </main>
  );
}
