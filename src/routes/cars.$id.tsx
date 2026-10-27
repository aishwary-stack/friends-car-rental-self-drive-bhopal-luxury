import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { HeroCarousel } from "@/components/HeroCarousel";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { vehicleById, vehicleSpec } from "@/data/vehicles";

const SITE = "https://friendscarselfdrivecar.com";

export const Route = createFileRoute("/cars/$id")({
  loader: ({ params }) => {
    const v = vehicleById(params.id);
    if (!v) throw notFound();
    return { name: `${v.brand} ${v.name}${v.note ? ` (${v.note})` : ""}`, price: v.price };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Car not found — Friends Car" }, { name: "robots", content: "noindex" }] };
    }
    const url = `${SITE}/cars/${params.id}`;
    const title = `${loaderData.name} Self Drive on Rent in Bhopal — Friends Car`;
    const description = `Rent the ${loaderData.name} self drive in Bhopal from ₹${loaderData.price} per day. Hourly, daily and per-km plans with doorstep delivery from Friends Car.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: CarPage,
});

function CarPage() {
  const { id } = Route.useParams();
  const v = vehicleById(id)!;
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <div className="site-card w-full flex-1" style={{ ["--card-grad-end" as string]: "oklch(0.22 0.03 265)" }}>
        <SiteHeader />
        <div className="px-5 pt-5 sm:px-10">
          <Link to="/" className="inline-flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground">
            <ArrowLeft size={14} strokeWidth={1.75} /> All cars
          </Link>
          <h1 className="mt-4 text-xl font-extrabold tracking-tight sm:text-2xl">
            {v.brand} {v.name} self drive on rent in Bhopal
          </h1>
          <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
            {vehicleSpec(v)}. Book by the hour, day or kilometre — pickup from Lalghati Square or doorstep delivery across Bhopal.
          </p>
        </div>
        <HeroCarousel vehicles={[v]} onDark />
      </div>
      <SiteFooter />
    </main>
  );
}
