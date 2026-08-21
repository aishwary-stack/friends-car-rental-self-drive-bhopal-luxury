import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { useState } from "react";

import { BookingDialog } from "@/components/BookingDialog";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import {
  categories,
  formatPrice,
  vehicleById,
  vehicleSpec,
  vehicles,
  type Vehicle,
} from "@/data/vehicles";
import { useCarPrices } from "@/lib/price-store";

const SITE = "https://friendscarselfdrivecar.com";

const carLabel = (v: Vehicle) => `${v.brand} ${v.name}${v.year ? ` ${v.year}` : ""}`;

export const Route = createFileRoute("/cars/$id")({
  loader: ({ params }) => {
    const vehicle = vehicleById(params.id);
    if (!vehicle) throw notFound();
    return {
      label: carLabel(vehicle),
      price: vehicle.price,
      fuel: vehicle.fuel,
      transmission: vehicle.transmission,
    };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Car not found — Friends Car" }, { name: "robots", content: "noindex" }] };
    }
    const url = `${SITE}/cars/${params.id}`;
    const title = `${loaderData.label} on Rent in Bhopal — Self Drive from ₹${loaderData.price}/day`;
    const description = `Rent a ${loaderData.label} self drive car in Bhopal from Friends Car — ${loaderData.fuel}, ${loaderData.transmission}, ₹${loaderData.price} per day. Doorstep delivery, daily, weekly and monthly plans.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "geo.region", content: "IN-MP" },
        { name: "geo.placename", content: "Bhopal" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: `${loaderData.label} self drive car rental in Bhopal`,
            description,
            category: "Self drive car rental",
            brand: { "@type": "Brand", name: "Friends Car" },
            offers: {
              "@type": "Offer",
              price: loaderData.price,
              priceCurrency: "INR",
              availability: "https://schema.org/InStock",
              url,
              areaServed: { "@type": "City", name: "Bhopal" },
            },
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
              { "@type": "ListItem", position: 2, name: loaderData.label, item: url },
            ],
          }),
        },
      ],
    };
  },
  component: CarPage,
});

function CarPage() {
  const { id } = Route.useParams();
  const vehicle = vehicleById(id)!;
  const overrides = useCarPrices();
  const price = overrides[vehicle.id] ?? vehicle.price;
  const [bookingOpen, setBookingOpen] = useState(false);

  const label = carLabel(vehicle);
  const inCategories = categories.filter((c) => c.vehicleIds.includes(vehicle.id));
  const related = vehicles.filter((v) => v.id !== vehicle.id && v.fuel === vehicle.fuel).slice(0, 4);

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <div className="site-card w-full flex-1">
        <SiteHeader />

        <section className="px-5 py-8 sm:px-10 sm:py-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={13} strokeWidth={1.75} /> All cars
          </Link>

          <div className="mt-5 grid gap-8 md:grid-cols-2 md:items-center">
            <img
              src={vehicle.image}
              alt={`${label} self drive car on rent in Bhopal from Friends Car`}
              width={1536}
              height={1024}
              className="w-full"
            />

            <div>
              <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
                {label} on Rent in Bhopal
              </h1>
              <p className="mt-2 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {vehicleSpec(vehicle)}
              </p>
              <p className="mt-4 text-xl font-extrabold tracking-tight">
                {formatPrice(price)} <span className="text-xs font-semibold text-muted-foreground">/ day</span>
              </p>
              <p className="mt-3 max-w-prose text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Self drive the {label} anywhere in Bhopal — no driver, no hourly haggling. Pick up from
                our Lalghati Square office near Raja Bhoj Airport, or ask for doorstep delivery in MP
                Nagar, Arera Colony, Kolar Road, Hoshangabad Road, Bairagarh or Ayodhya Bypass. Daily,
                weekly and monthly plans available, with outstation trips across Madhya Pradesh allowed.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <Button type="button" className="btn-primary" onClick={() => setBookingOpen(true)}>
                  Rent now
                </Button>
                <a
                  href={`https://wa.me/919111555325?text=${encodeURIComponent(
                    `Hi, I'm interested in renting the ${label} self drive car in Bhopal.`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-xs font-semibold"
                >
                  <MessageCircle size={14} strokeWidth={1.75} /> Ask on WhatsApp
                </a>
              </div>

              {inCategories.length ? (
                <div className="mt-5 flex flex-wrap gap-2">
                  {inCategories.map((c) => (
                    <Link
                      key={c.key}
                      to="/category/$key"
                      params={{ key: c.key }}
                      className="rounded-full border border-border px-3 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
                    >
                      {c.label} cars in Bhopal
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div>
              <h2 className="text-sm font-bold tracking-tight">{label} rental details</h2>
              <ul className="mt-2 space-y-1 text-xs leading-relaxed text-muted-foreground">
                <li>Fuel type: {vehicle.fuel}</li>
                <li>Transmission: {vehicle.transmission}</li>
                {vehicle.year ? <li>Model year: {vehicle.year}</li> : null}
                <li>Sunroof: {vehicle.sunroof ? "Yes" : "No"}</li>
                <li>Base rate: {formatPrice(price)} per day</li>
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">What you need to book</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                A valid Indian driving licence, one government photo ID (Aadhaar, Voter ID or passport),
                a live photo and an occupation proof. Upload them once in your Friends Car account and
                get verified before pickup. A refundable security deposit is collected at pickup; fuel or
                CNG is on actuals.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">Where you can drive it</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Daily city running across Bhopal, airport and railway station runs, and weekend drives to
                Bhimbetka, Sanchi, Pachmarhi, Indore or Jabalpur. Share your route while booking so we can
                confirm the kilometre plan.
              </p>
            </div>
          </div>

          {related.length ? (
            <div className="mt-10">
              <h2 className="text-sm font-bold tracking-tight">
                Other {vehicle.fuel.toLowerCase()} self drive cars in Bhopal
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {related.map((v) => (
                  <Link
                    key={v.id}
                    to="/cars/$id"
                    params={{ id: v.id }}
                    className="rounded-full border border-border px-3 py-1.5 text-[0.65rem] font-semibold hover:bg-muted"
                  >
                    {carLabel(v)} on rent
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <BookingDialog open={bookingOpen} onOpenChange={setBookingOpen} vehicle={vehicle} />
      <SiteFooter />
    </main>
  );
}
