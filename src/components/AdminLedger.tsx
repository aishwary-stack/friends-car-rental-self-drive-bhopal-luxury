import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { CalendarDays, Check, Download, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  adminPaymentLedger,
  adminSetBookingExtra,
  type BookingDto,
} from "@/lib/bookings.functions";
import { inr, SECURITY_DEPOSIT } from "@/lib/pricing";

const planLabel = { hour: "Per hour", day: "Per day", km: "Per km" } as const;

function DatePick({
  value,
  onChange,
  label,
}: {
  value: Date | undefined;
  onChange: (d: Date | undefined) => void;
  label: string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold"
        >
          <CalendarDays size={14} strokeWidth={1.75} />
          {value ? format(value, "dd MMM yyyy") : label}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar mode="single" selected={value} onSelect={onChange} initialFocus />
      </PopoverContent>
    </Popover>
  );
}

const monthOptions = () => {
  const out: { value: string; label: string }[] = [];
  const now = new Date();
  for (let i = 0; i < 18; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: format(d, "MMM yyyy"),
    });
  }
  return out;
};

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

export function AdminLedger({ adminPhone }: { adminPhone: string }) {
  const [rows, setRows] = useState<BookingDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<"range" | "month">("range");
  const [from, setFrom] = useState<Date | undefined>(undefined);
  const [to, setTo] = useState<Date | undefined>(undefined);
  const [month, setMonth] = useState<string>("");

  const months = useMemo(monthOptions, []);

  const range = useMemo(() => {
    if (mode === "month" && month) {
      const [yearValue, monthValue] = month.split("-").map(Number);
      const year =
        typeof yearValue === "number" && Number.isFinite(yearValue)
          ? yearValue
          : new Date().getFullYear();
      const monthNumber =
        typeof monthValue === "number" && Number.isFinite(monthValue) ? monthValue : 1;
      const start = new Date(year, monthNumber - 1, 1, 0, 0, 0, 0);
      const end = new Date(year, monthNumber, 0, 23, 59, 59, 999);
      return { start, end };
    }
    const start = from ? new Date(from) : undefined;
    if (start) start.setHours(0, 0, 0, 0);
    const end = to ? new Date(to) : undefined;
    if (end) end.setHours(23, 59, 59, 999);
    return { start, end };
  }, [mode, month, from, to]);

  const load = () => {
    setLoading(true);
    setError(null);
    adminPaymentLedger({
      data: {
        adminPhone,
        ...(range.start ? { from: range.start.toISOString() } : {}),
        ...(range.end ? { to: range.end.toISOString() } : {}),
      },
    })
      .then(setRows)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminPhone, range.start?.getTime(), range.end?.getTime()]);

  const saveExtra = async (b: BookingDto) => {
    const value = Number(drafts[b.id]);
    if (!Number.isFinite(value) || value < 0) return;
    setBusy(true);
    try {
      await adminSetBookingExtra({
        data: { adminPhone, bookingId: b.id, additionalCost: Math.round(value) },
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

  const refund = (b: BookingDto) => Math.max(0, SECURITY_DEPOSIT - b.additionalCost);

  const exportCsv = () => {
    const head = [
      "Name",
      "Contact",
      "Pickup date & time",
      "Car",
      "Plan",
      "Quantity",
      "Total amount paid",
      "Additional cost",
      "Refunded security amount",
    ];
    const lines = [head.map(csvCell).join(",")];
    for (const b of rows) {
      lines.push(
        [
          b.name || "—",
          `+91 ${b.phone}`,
          b.pickup ? format(new Date(b.pickup), "dd MMM yyyy, hh:mm a") : "—",
          b.carLabel,
          planLabel[b.plan],
          b.plan === "hour"
            ? `${b.hours} hrs`
            : b.plan === "day"
              ? `${b.days} days`
              : `${b.kms} kms`,
          b.total,
          b.additionalCost,
          refund(b),
        ]
          .map(csvCell)
          .join(","),
      );
    }
    const blob = new Blob([`\ufeff${lines.join("\n")}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `friends-car-payment-ledger-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totals = rows.reduce(
    (acc, b) => ({
      paid: acc.paid + b.total,
      extra: acc.extra + b.additionalCost,
      refund: acc.refund + refund(b),
    }),
    { paid: 0, extra: 0, refund: 0 },
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full border border-border p-0.5">
          {(["range", "month"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-full px-3 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em] ${
                mode === m ? "bg-foreground text-background" : "text-muted-foreground"
              }`}
            >
              {m === "range" ? "Date wise" : "Month wise"}
            </button>
          ))}
        </div>

        {mode === "range" ? (
          <>
            <DatePick value={from} onChange={setFrom} label="From date" />
            <DatePick value={to} onChange={setTo} label="To date" />
            {from || to ? (
              <button
                type="button"
                className="text-[0.65rem] font-semibold text-muted-foreground underline"
                onClick={() => {
                  setFrom(undefined);
                  setTo(undefined);
                }}
              >
                Clear
              </button>
            ) : null}
          </>
        ) : (
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label="Select month"
            className="rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold outline-none"
          >
            <option value="">All months</option>
            {months.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1 text-[0.65rem] font-semibold text-muted-foreground hover:text-foreground"
        >
          <RefreshCw size={13} strokeWidth={1.75} /> Refresh
        </button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          className="ml-auto h-8 gap-1"
          onClick={exportCsv}
          disabled={!rows.length}
        >
          <Download size={13} strokeWidth={1.75} /> Export CSV
        </Button>
      </div>

      {error ? <p className="mt-4 text-xs font-semibold text-destructive">{error}</p> : null}

      {/* Mobile card list */}
      <div className="mt-5 space-y-3 md:hidden">
        {rows.map((b) => (
          <div key={b.id} className="rounded-xl border border-border p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">{b.name || "—"}</p>
                <p className="text-sm text-muted-foreground">+91 {b.phone}</p>
              </div>
              <p className="shrink-0 text-base font-extrabold">{inr(b.total)}</p>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-muted-foreground">Pickup</dt>
                <dd className="font-medium">
                  {b.pickup ? format(new Date(b.pickup), "dd MMM yyyy, hh:mm a") : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Car</dt>
                <dd className="font-medium">{b.carLabel}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Plan</dt>
                <dd className="font-medium">
                  {planLabel[b.plan]} ·{" "}
                  {b.plan === "hour"
                    ? `${b.hours} hrs`
                    : b.plan === "day"
                      ? `${b.days} days`
                      : `${b.kms} kms`}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Refunded security</dt>
                <dd className="font-semibold">{inr(refund(b))}</dd>
              </div>
            </dl>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Additional cost</span>
              <Input
                type="number"
                inputMode="numeric"
                className="h-9 flex-1"
                value={drafts[b.id] ?? String(b.additionalCost)}
                onChange={(e) => setDrafts((d) => ({ ...d, [b.id]: e.target.value }))}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label="Save additional cost"
                className="h-9 w-9 shrink-0 p-0"
                disabled={busy}
                onClick={() => saveExtra(b)}
              >
                <Check size={14} strokeWidth={2} />
              </Button>
            </div>
          </div>
        ))}
        {!rows.length && !loading ? (
          <p className="rounded-xl border border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No paid bookings for this period.
          </p>
        ) : null}
        {rows.length ? (
          <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs font-semibold">
            <p className="uppercase tracking-[0.14em] text-muted-foreground">
              Totals ({rows.length} paid)
            </p>
            <p className="mt-2">Paid {inr(totals.paid)}</p>
            <p>Additional {inr(totals.extra)}</p>
            <p>Refunds {inr(totals.refund)}</p>
          </div>
        ) : null}
      </div>

      <div className="mt-5 hidden overflow-x-auto rounded-xl border border-border md:block">
        <table className="w-full min-w-[980px] text-left">

          <thead>
            <tr className="border-b border-border">
              {[
                "Name",
                "Contact",
                "Pickup date & time",
                "Car",
                "Per what",
                "Total paid",
                "Additional cost",
                "Refunded security",
              ].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-b border-border/70 last:border-0">
                <td className="px-4 py-3 text-sm font-semibold">{b.name || "—"}</td>
                <td className="px-4 py-3 text-sm">+91 {b.phone}</td>
                <td className="px-4 py-3 text-sm">
                  {b.pickup ? format(new Date(b.pickup), "dd MMM yyyy, hh:mm a") : "—"}
                </td>
                <td className="px-4 py-3 text-sm">{b.carLabel}</td>
                <td className="px-4 py-3 text-sm">
                  {planLabel[b.plan]} ·{" "}
                  {b.plan === "hour"
                    ? `${b.hours} hrs`
                    : b.plan === "day"
                      ? `${b.days} days`
                      : `${b.kms} kms`}
                </td>
                <td className="px-4 py-3 text-sm font-extrabold">{inr(b.total)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      className="h-8 w-24"
                      value={drafts[b.id] ?? String(b.additionalCost)}
                      onChange={(e) => setDrafts((d) => ({ ...d, [b.id]: e.target.value }))}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label="Save additional cost"
                      className="h-8 w-8 p-0"
                      disabled={busy}
                      onClick={() => saveExtra(b)}
                    >
                      <Check size={13} strokeWidth={2} />
                    </Button>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm font-semibold">{inr(refund(b))}</td>
              </tr>
            ))}
            {!rows.length && !loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No paid bookings for this period.
                </td>
              </tr>
            ) : null}
          </tbody>
          {rows.length ? (
            <tfoot>
              <tr className="border-t border-border bg-muted/40">
                <td
                  className="px-4 py-3 text-[0.6rem] font-semibold uppercase tracking-[0.14em]"
                  colSpan={5}
                >
                  Totals ({rows.length} paid bookings)
                </td>
                <td className="px-4 py-3 text-sm font-extrabold">{inr(totals.paid)}</td>
                <td className="px-4 py-3 text-sm font-semibold">{inr(totals.extra)}</td>
                <td className="px-4 py-3 text-sm font-semibold">{inr(totals.refund)}</td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
      {loading ? <p className="mt-3 text-xs text-muted-foreground">Loading…</p> : null}
    </div>
  );
}
