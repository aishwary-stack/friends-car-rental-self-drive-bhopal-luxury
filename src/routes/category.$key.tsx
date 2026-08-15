import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { HeroCarousel } from "@/components/HeroCarousel";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { categoryByKey, vehiclesByIds } from "@/data/vehicles";

export const Route = createFileRoute("/category/$key")({
  loader: ({ params }) => {
    const category = categoryByKey(params.key);
    if (!category) throw notFound();
    return { label: category.label, count: category.vehicleIds.length };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Category not found — Friends Car" }, { name: "robots", content: "noindex" }],
      };
    }
    const title = `${loaderData.label} Cars for Rent — Friends Car`;
    const description = `Browse ${loaderData.count} ${loaderData.label.toLowerCase()} cars available for daily rental with Friends Car.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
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

        <HeroCarousel vehicles={list} onDark />
      </div>

      <SiteFooter />
    </main>
  );
}
