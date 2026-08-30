import { format } from "date-fns";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useBookings } from "@/lib/bookings-store";
import { inr } from "@/lib/pricing";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phone: string;
};

const planLabel = { hour: "Per Hour", day: "Per Day", km: "Per KMs" } as const;

export function BookingsDialog({ open, onOpenChange, phone }: Props) {
  const bookings = useBookings(phone);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto overscroll-contain">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold tracking-tight">My bookings</DialogTitle>
        </DialogHeader>

        {bookings.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">No bookings yet.</p>
        ) : (
          <ul className="space-y-3">
            {bookings.map((b) => (
              <li key={b.id} className="rounded-xl border border-border p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{b.carLabel}</p>
                    <p className="text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
                      {planLabel[b.plan]} ·{" "}
                      {b.plan === "hour" ? `${b.hours} hrs` : b.plan === "day" ? `${b.days} days` : `${b.kms} kms`}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-extrabold">{inr(b.total)}</span>
                </div>
                {b.pickup ? (
                  <p className="mt-2 text-[0.68rem] text-muted-foreground">
                    Pickup {format(new Date(b.pickup), "dd MMM yyyy, hh:mm a")}
                    {b.ret ? ` · Return ${format(new Date(b.ret), "dd MMM yyyy, hh:mm a")}` : ""}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
