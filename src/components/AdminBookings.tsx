import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Check, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChargeEditor } from "@/components/ChargeEditor";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { vehicles } from "@/data/vehicles";
import {
  adminCreateBooking,
  adminDeleteBooking,
  adminListBookings,
  adminSetBookingPayment,
  adminSetBookingTotal,
  type BookingDto,
} from "@/lib/bookings.functions";
import { inr, receipt } from "@/lib/pricing";
import { useCarPrices } from "@/lib/price-store";

type Props = { adminPhone: string; customerPhone: string; customerName: string };

const planLabel = { hour: "Per Hour", day: "Per Day", km: "Per KMs" } as const;

export function AdminBookings({ adminPhone, customerPhone, customerName }: Props) {
  const priceMap = useCarPrices();
  const [rows, setRows] = useState<BookingDto[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const [vehicleId, setVehicleId] = useState<string>(vehicles[0]?.id ?? "");
  const [plan, setPlan] = useState<"hour" | "day" | "km">("day");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");

  const load = () => {
    adminListBookings({ data: { adminPhone, phone: customerPhone } })
      .then(setRows)
      .catch((e: Error) => setError(e.message));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminPhone, customerPhone]);

  const saveTotal = async (b: BookingDto) => {
    const value = Number(drafts[b.id]);
    if (!Number.isFinite(value) || value < 0) return;
    setBusy(true);
    try {
      await adminSetBookingTotal({
        data: { adminPhone, bookingId: b.id, total: Math.round(value) },
      });
      setDrafts((d) => {
        const next = { ...d };
        delete next[b.id];
        return next;
      });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const togglePaid = async (b: BookingDto) => {
    setBusy(true);
    try {
      await adminSetBookingPayment({
        data: {
          adminPhone,
          bookingId: b.id,
          status: b.paymentStatus === "paid" ? "unpaid" : "paid",
        },
      });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (b: BookingDto) => {
    if (!window.confirm(`Delete the ${b.carLabel} booking?`)) return;
    setBusy(true);
    try {
      await adminDeleteBooking({ data: { adminPhone, bookingId: b.id } });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    const v = vehicles.find((x) => x.id === vehicleId);
    if (!v) return;
    const n = Math.max(0, Math.round(Number(qty) || 0));
    const base = Math.max(0, Math.round(Number(price) || 0));
    const bill = receipt(base);
    setBusy(true);
    try {
      await adminCreateBooking({
        data: {
          adminPhone,
          phone: customerPhone,
          name: customerName,
          vehicleId: v.id,
          carLabel: `${v.brand} ${v.name}${v.year ? ` ${v.year}` : ""}`,
          plan,
          hours: plan === "hour" ? n : 0,
          days: plan === "day" ? n : 0,
          kms: plan === "km" ? n : 0,
          base: bill.base,
          gst: bill.gst,
          deposit: bill.deposit,
          total: bill.total,
        },
      });
      setPrice("");
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-10">
      <h2 className="text-xl font-extrabold tracking-tight">Bookings</h2>
      {error ? <p className="mt-2 text-xs font-semibold text-destructive">{error}</p> : null}

      <div className="mt-4 space-y-3">
        {rows.map((b) => (
          <div key={b.id} className="rounded-xl border border-border p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold">{b.carLabel}</span>
              <span className="text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
                {planLabel[b.plan]} ·{" "}
                {b.plan === "hour"
                  ? `${b.hours} hrs`
                  : b.plan === "day"
                    ? `${b.days} days`
                    : `${b.kms} kms`}
                {b.createdByAdmin ? " · added by admin" : ""}
              </span>
              <span
                className={`rounded-full px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em] ${
                  b.paymentStatus === "paid"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {b.paymentStatus}
              </span>
              <span className="ml-auto text-sm font-extrabold">{inr(b.total)}</span>
            </div>
            <p className="mt-1 text-[0.68rem] text-muted-foreground">
              {b.pickup ? `Pickup ${format(new Date(b.pickup), "dd MMM yyyy, hh:mm a")} · ` : ""}
              Created {format(new Date(b.createdAt), "dd MMM yyyy, HH:mm")}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Final price
              </span>
              <Input
                type="number"
                className="h-8 w-32"
                value={drafts[b.id] ?? String(b.total)}
                onChange={(e) => setDrafts((d) => ({ ...d, [b.id]: e.target.value }))}
              />
              <Button
                type="button"
                size="sm"
                className="btn-primary h-8 gap-1"
                disabled={busy}
                onClick={() => saveTotal(b)}
              >
                <Check size={13} strokeWidth={2} /> Save
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8"
                disabled={busy}
                onClick={() => togglePaid(b)}
              >
                Mark {b.paymentStatus === "paid" ? "unpaid" : "paid"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label="Delete booking"
                className="h-8 w-8 p-0 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                disabled={busy}
                onClick={() => remove(b)}
              >
                <Trash2 size={13} strokeWidth={2} />
              </Button>
            </div>

            <div className="mt-3 border-t border-border pt-3">
              <ChargeEditor
                adminPhone={adminPhone}
                booking={b}
                withDeposit
                onUpdated={(next) =>
                  setRows((prev) => prev.map((r) => (r.id === next.id ? next : r)))
                }
              />
            </div>
          </div>
        ))}
        {!rows.length ? (
          <p className="text-sm text-muted-foreground">No bookings for this customer yet.</p>
        ) : null}
      </div>

      <div className="mt-6 rounded-xl border border-border p-4">
        <p className="text-sm font-semibold">Create a booking for this customer</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <Select value={vehicleId} onValueChange={setVehicleId}>
            <SelectTrigger>
              <SelectValue placeholder="Car" />
            </SelectTrigger>
            <SelectContent>
              {vehicles.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.brand} {v.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={plan} onValueChange={(v) => setPlan(v as "hour" | "day" | "km")}>
            <SelectTrigger>
              <SelectValue placeholder="Plan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hour">Per Hour</SelectItem>
              <SelectItem value="day">Per Day</SelectItem>
              <SelectItem value="km">Per KMs</SelectItem>
            </SelectContent>
          </Select>
          <Input
            type="number"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder={plan === "hour" ? "Hours" : plan === "day" ? "Days" : "Kms"}
          />
          <Input
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder={`Plan price (e.g. ${priceMap[vehicleId] ?? vehicles.find((v) => v.id === vehicleId)?.price ?? 0})`}
          />
        </div>
        <p className="mt-2 text-[0.68rem] text-muted-foreground">
          The ₹3,000 refundable deposit is added automatically to the total.
        </p>
        <Button
          type="button"
          className="btn-primary mt-3"
          disabled={busy || !price}
          onClick={create}
        >
          Add booking
        </Button>
      </div>
    </div>
  );
}
