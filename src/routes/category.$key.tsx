import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { HeroCarousel } from "@/components/HeroCarousel";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { categoryByKey, vehiclesByIds } from "@/data/vehicles";
import { useCity } from "@/lib/city-store";

const SITE = "https://friendscarselfdrivecar.com";

export const Route = createFileRoute("/category/$key")({
  loader: ({ params }) => {
    const category = categoryByKey(params.key);
    if (!category) throw notFound();
    return { label: category.label, count: category.vehicleIds.length };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Category not found — Friends Car" }, { name: "robots", content: "noindex" }],
      };
    }
    const url = `${SITE}/category/${params.key}`;
    const title = `${loaderData.label} Self Drive Cars on Rent in Bhopal — Friends Car`;
    const description = `Rent ${loaderData.count} ${loaderData.label.toLowerCase()} self drive cars in Bhopal from Friends Car. Daily, weekly and monthly plans with doorstep delivery across Bhopal.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
              { "@type": "ListItem", position: 2, name: `${loaderData.label} cars`, item: url },
            ],
          }),
        },
      ],
    };
  },
  component: CategoryPage,
});


function CategoryPage() {
  const { key } = Route.useParams();
  const category = categoryByKey(key)!;
  const list = vehiclesByIds(category.vehicleIds);

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <div
        className="site-card w-full flex-1"
        style={{ ["--card-grad-end" as string]: "oklch(0.22 0.03 265)" }}
      >
        <SiteHeader />

        <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft size={14} strokeWidth={1.75} /> All categories
          </Link>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {category.label} · {list.length} cars
          </p>
        </div>

        <div className="px-5 pt-4 sm:px-10">
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
            {category.label} self drive cars on rent in {useCity()}
          </h1>
        </div>

        <HeroCarousel vehicles={list} onDark />

      </div>

      <SiteFooter />
    </main>
  );
}
