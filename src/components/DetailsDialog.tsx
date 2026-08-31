import { useCarPrices } from "@/lib/price-store";
import { formatPrice, vehicleSpec, type Fuel, type Transmission, type Vehicle } from "@/data/vehicles";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle?: Vehicle | undefined;
  onRent?: () => void;
};

function blurb(v: Vehicle): string {
  const parts: string[] = [];
  if (v.fuel === "Diesel") parts.push("a punchy diesel engine built for long highway runs");
  if (v.fuel === "Petrol") parts.push("a smooth, refined petrol drive ideal for city and weekend trips");
  if (v.fuel === "CNG") parts.push("an economical CNG setup that keeps running costs minimal");
  if (v.transmission === "Automatic") parts.push("a fuss-free automatic gearbox for relaxed driving");
  if (v.transmission === "Manual") parts.push("a responsive manual gearbox for an engaged drive");
  if (v.sunroof) parts.push("an open sunroof to let the sky in on every journey");
  const body =
    v.brand === "Audi" || v.brand === "Skoda"
      ? "premium cabin"
      : v.brand === "Mahindra" || v.brand === "Ford" || v.brand === "Tata"
        ? "rugged, go-anywhere stance"
        : "spacious, family-friendly cabin";
  return parts.length
    ? `${v.brand} ${v.name} brings ${parts.join(", ")} and ${body}, available for daily self-drive rental.`
    : `${v.brand} ${v.name} — a dependable pick for your daily self-drive rental needs.`;
}

export function DetailsDialog({ open, onOpenChange, vehicle, onRent }: Props) {
  const priceMap = useCarPrices();
  if (!vehicle) return null;
  const v = vehicle;
  const price = priceMap[v.id] ?? v.price;
  const rows: { label: string; value: string }[] = [
    { label: "Brand", value: v.brand },
    { label: "Model", value: v.name },
    ...(v.year ? [{ label: "Year", value: v.year }] : []),
    { label: "Fuel", value: v.fuel },
    { label: "Transmission", value: v.transmission },
    { label: "Sunroof", value: v.sunroof ? "Yes" : "No" },
    { label: "Daily rate", value: `${formatPrice(price)} / day / 100 kms` },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto p-0 sm:max-w-2xl">
        <div className="grid gap-0 md:grid-cols-2">
          <div className="flex items-center justify-center bg-muted p-6">
            <img
              src={v.image}
              alt={`${v.brand} ${v.name} rental car`}
              width={1536}
              height={1024}
              className="car-image w-full"
            />
          </div>
          <div className="p-5 sm:p-6">
            <DialogHeader>
              <DialogTitle className="text-2xl font-extrabold tracking-tight">
                {v.brand} {v.name}
              </DialogTitle>
            </DialogHeader>
            <p className="mt-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {vehicleSpec(v)}
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              <Badge variant="secondary">{v.fuel}</Badge>
              <Badge variant="secondary">{v.transmission}</Badge>
              {v.sunroof ? <Badge variant="secondary">Sunroof</Badge> : null}
              {v.year ? <Badge variant="secondary">{v.year}</Badge> : null}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{blurb(v)}</p>

            <dl className="mt-5 grid grid-cols-1 gap-y-2.5 border-t pt-4 sm:grid-cols-2 sm:gap-x-6">
              {rows.map((r) => (
                <div key={r.label} className="flex flex-col gap-0.5">
                  <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {r.label}
                  </dt>
                  <dd className="text-sm font-semibold leading-snug text-foreground">{r.value}</dd>
                </div>
              ))}
            </dl>

            {onRent ? (
              <button type="button" onClick={onRent} className="btn-primary mt-5 w-full">
                Rent Now
              </button>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
