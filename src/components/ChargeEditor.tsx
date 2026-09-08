import { useState } from "react";
import { format } from "date-fns";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  adminAddBookingCharge,
  adminDeleteBookingCharge,
  adminSetBookingDeposit,
  type BookingDto,
} from "@/lib/bookings.functions";
import { inr } from "@/lib/pricing";

type Props = {
  adminPhone: string;
  booking: BookingDto;
  onUpdated: (b: BookingDto) => void;
  /** Show the refundable security deposit editor too. */
  withDeposit?: boolean;
};

export const refundOf = (b: BookingDto) => Math.max(0, b.deposit - b.additionalCost);

/** Additional cost entries (with description + history) and the security deposit editor. */
export function ChargeEditor({ adminPhone, booking, onUpdated, withDeposit }: Props) {
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [deposit, setDeposit] = useState(String(booking.deposit));
  const [depositNote, setDepositNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<BookingDto>) => {
    setBusy(true);
    setError(null);
    try {
      onUpdated(await fn());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const extras = booking.charges.filter((c) => c.kind === "extra");
  const depositChanges = booking.charges.filter((c) => c.kind === "deposit");

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        {extras.map((c) => (
          <div
            key={c.id}
            className="flex items-start justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-2"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">{c.description}</p>
              <p className="text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground">
                {format(new Date(c.createdAt), "dd MMM yyyy, hh:mm a")}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <span className="text-xs font-extrabold">{inr(c.amount)}</span>
              <button
                type="button"
                aria-label="Remove charge"
                disabled={busy}
                className="rounded p-1 text-muted-foreground hover:text-destructive"
                onClick={() =>
                  run(() =>
                    adminDeleteBookingCharge({
                      data: { adminPhone, bookingId: booking.id, chargeId: c.id },
                    }),
                  )
                }
              >
                <Trash2 size={12} strokeWidth={2} />
              </button>
            </div>
          </div>
        ))}
        {!extras.length ? (
          <p className="text-[0.65rem] text-muted-foreground">No additional cost added yet.</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Input
          type="number"
          inputMode="numeric"
          placeholder="Amount"
          className="h-9 w-24"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input
          placeholder="Description (damage, extra hours…)"
          className="h-9 min-w-[10rem] flex-1"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-9 gap-1"
          disabled={busy || !amount || !desc.trim()}
          onClick={() =>
            run(async () => {
              const b = await adminAddBookingCharge({
                data: {
                  adminPhone,
                  bookingId: booking.id,
                  amount: Number(amount),
                  description: desc,
                },
              });
              setAmount("");
              setDesc("");
              return b;
            })
          }
        >
          <Plus size={13} strokeWidth={2} /> Add
        </Button>
      </div>

      {withDeposit ? (
        <div className="rounded-lg border border-border p-3">
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Refundable security deposit
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Input
              type="number"
              inputMode="numeric"
              className="h-9 w-28"
              value={deposit}
              onChange={(e) => setDeposit(e.target.value)}
            />
            <Input
              placeholder="Why is it changing?"
              className="h-9 min-w-[10rem] flex-1"
              value={depositNote}
              onChange={(e) => setDepositNote(e.target.value)}
            />
            <Button
              type="button"
              size="sm"
              className="btn-primary h-9"
              disabled={busy || !deposit || !depositNote.trim()}
              onClick={() =>
                run(async () => {
                  const b = await adminSetBookingDeposit({
                    data: {
                      adminPhone,
                      bookingId: booking.id,
                      deposit: Number(deposit),
                      description: depositNote,
                    },
                  });
                  setDepositNote("");
                  setDeposit(String(b.deposit));
                  return b;
                })
              }
            >
              Save
            </Button>
          </div>
          {booking.depositNote ? (
            <p className="mt-2 text-[0.65rem] text-muted-foreground">
              Latest note: {booking.depositNote}
            </p>
          ) : null}
          {depositChanges.length ? (
            <ul className="mt-2 space-y-1">
              {depositChanges.map((c) => (
                <li key={c.id} className="text-[0.6rem] text-muted-foreground">
                  {format(new Date(c.createdAt), "dd MMM yyyy")} · set to {inr(c.amount)} ·{" "}
                  {c.description}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <p className="text-[0.65rem] font-semibold">
        Refund: {inr(booking.deposit)} deposit − {inr(booking.additionalCost)} additional ={" "}
        <span className="font-extrabold">{inr(refundOf(booking))}</span>
      </p>
      {error ? <p className="text-[0.65rem] font-semibold text-destructive">{error}</p> : null}
    </div>
  );
}
