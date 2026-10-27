import { useEffect, useState } from "react";
import { format } from "date-fns";
import { ArrowLeft, ChevronRight, CreditCard, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DocumentsDialog } from "@/components/DocumentsDialog";
import { TripPanel } from "@/components/TripPanel";
import { listMyBookings, type BookingDto } from "@/lib/bookings.functions";
import { createRazorpayOrder, verifyRazorpayPayment } from "@/lib/payments.functions";
import { inr } from "@/lib/pricing";

let checkoutPromise: Promise<void> | null = null;
function loadCheckout() {
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve();
  checkoutPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => {
      checkoutPromise = null;
      reject(new Error("Could not load payment window"));
    };
    document.body.appendChild(s);
  });
  return checkoutPromise;
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phone: string;
};

const planLabel = { hour: "Per Hour", day: "Per Day", km: "Per KMs" } as const;

const unit = (b: BookingDto) =>
  b.plan === "hour"
    ? `${b.hours} hrs`
    : b.plan === "day"
      ? `${b.days} day${b.days === 1 ? "" : "s"}`
      : `${b.kms} kms`;

function Pill({ tone, children }: { tone: "ok" | "wait"; children: React.ReactNode }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em] ${
        tone === "ok" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
      }`}
    >
      {children}
    </span>
  );
}

export function BookingsDialog({ open, onOpenChange, phone }: Props) {
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [docsVerified, setDocsVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<BookingDto | null>(null);
  const [docsOpen, setDocsOpen] = useState(false);

  useEffect(() => {
    if (!open || !phone) return;
    setLoading(true);
    setSelected(null);
    listMyBookings({ data: { phone } })
      .then((res) => {
        setBookings(res.bookings);
        setDocsVerified(res.docsVerified);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [open, phone]);

  const [paying, setPaying] = useState(false);

  const pay = async (b: BookingDto) => {
    setPaying(true);
    try {
      await loadCheckout();
      const o = await createRazorpayOrder({ data: { bookingId: b.id } });
      const Rzp = (window as unknown as { Razorpay: new (opts: object) => { open: () => void } })
        .Razorpay;
      new Rzp({
        key: o.keyId,
        order_id: o.orderId,
        amount: o.amount,
        currency: o.currency,
        name: "Friends Car",
        description: o.description,
        prefill: { name: o.name, contact: `+91${o.phone}` },
        theme: { color: "#111111" },
        handler: async (r: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await verifyRazorpayPayment({
              data: {
                bookingId: b.id,
                orderId: r.razorpay_order_id,
                paymentId: r.razorpay_payment_id,
                signature: r.razorpay_signature,
              },
            });
            const next = { ...b, paymentStatus: "paid" as const };
            setBookings((prev) => prev.map((x) => (x.id === b.id ? next : x)));
            setSelected(next);
            toast.success("Payment successful");
          } catch (e) {
            toast.error((e as Error).message);
          }
        },
        modal: { ondismiss: () => setPaying(false) },
      }).open();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPaying(false);
    }
  };

  const detail = selected ? (bookings.find((b) => b.id === selected.id) ?? selected) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto overscroll-contain">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold tracking-tight">
            {detail ? "Booking details" : "My bookings"}
          </DialogTitle>
        </DialogHeader>

        {detail ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground"
            >
              <ArrowLeft size={13} strokeWidth={2} /> All bookings
            </button>

            <div>
              <p className="text-lg font-extrabold tracking-tight">{detail.carLabel}</p>
              <p className="text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
                {planLabel[detail.plan]} · {unit(detail)} · booked{" "}
                {format(new Date(detail.createdAt), "dd MMM yyyy")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Doc verification
              </span>
              <Pill tone={docsVerified ? "ok" : "wait"}>
                {docsVerified ? "Verified" : "Pending"}
              </Pill>
              <span className="ml-2 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Payment
              </span>
              <Pill tone={detail.paymentStatus === "paid" ? "ok" : "wait"}>
                {detail.paymentStatus === "paid" ? "Paid" : "Unpaid"}
              </Pill>
            </div>

            <div className="rounded-xl border border-border p-4 text-sm">
              {detail.pickup ? (
                <div className="flex justify-between py-1.5">
                  <span className="text-muted-foreground">Pickup</span>
                  <span className="font-semibold">
                    {format(new Date(detail.pickup), "dd MMM yyyy, hh:mm a")}
                  </span>
                </div>
              ) : null}
              {detail.ret ? (
                <div className="flex justify-between py-1.5">
                  <span className="text-muted-foreground">Return</span>
                  <span className="font-semibold">
                    {format(new Date(detail.ret), "dd MMM yyyy, hh:mm a")}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between py-1.5">
                <span className="text-muted-foreground">Plan price ({unit(detail)})</span>
                <span className="font-semibold">{inr(detail.base)}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-muted-foreground">Refundable security deposit</span>
                <span className="font-semibold">{inr(detail.deposit)}</span>
              </div>
              {detail.charges
                .filter((c) => c.kind === "extra")
                .map((c) => (
                  <div key={c.id} className="flex justify-between py-1.5">
                    <span className="text-muted-foreground">Additional · {c.description}</span>
                    <span className="font-semibold">{inr(c.amount)}</span>
                  </div>
                ))}
              <div className="mt-2 flex justify-between border-t border-border pt-3 text-base font-extrabold">
                <span>Total</span>
                <span>{inr(detail.total)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-border pt-3 text-xs">
                <span className="text-muted-foreground">
                  Refund on return ({inr(detail.deposit)} − {inr(detail.additionalCost)})
                </span>
                <span className="font-extrabold">
                  {inr(Math.max(0, detail.deposit - detail.additionalCost))}
                </span>
              </div>
              {detail.depositNote ? (
                <p className="mt-1 text-[0.65rem] text-muted-foreground">{detail.depositNote}</p>
              ) : null}
            </div>

            {detail.paymentStatus === "paid" ? (
              <>
                <p className="text-xs font-semibold text-muted-foreground">
                  This booking is fully paid.
                </p>
                <TripPanel
                  booking={detail}
                  onUpdated={(b) => {
                    setBookings((prev) => prev.map((x) => (x.id === b.id ? b : x)));
                    setSelected(b);
                  }}
                />
              </>
            ) : docsVerified ? (
              <button
                type="button"
                disabled={paying}
                className="btn-primary flex w-full items-center justify-center gap-2 disabled:opacity-60"
                onClick={() => pay(detail)}
              >
                <CreditCard size={15} strokeWidth={2} />
                {paying ? "Opening payment…" : `Pay Now · ${inr(detail.total)}`}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled
                  className="btn-primary flex w-full cursor-not-allowed items-center justify-center gap-2 opacity-50"
                >
                  <Lock size={14} strokeWidth={2} /> Pay Now · {inr(detail.total)}
                </button>
                <button
                  type="button"
                  className="flex w-full items-center justify-center gap-2 rounded-md border border-foreground px-3 py-2 text-xs font-semibold"
                  onClick={() => setDocsOpen(true)}
                >
                  <ShieldCheck size={14} strokeWidth={2} /> Verify now
                </button>
              </>
            )}
          </div>
        ) : loading ? (
          <p className="py-6 text-sm text-muted-foreground">Loading…</p>
        ) : bookings.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">No bookings yet.</p>
        ) : (
          <ul className="space-y-3">
            {bookings.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => setSelected(b)}
                  className="w-full rounded-xl border border-border p-3 text-left hover:bg-muted/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{b.carLabel}</p>
                      <p className="text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
                        {planLabel[b.plan]} · {unit(b)}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 text-sm font-extrabold">
                      {inr(b.total)}
                      <ChevronRight size={16} strokeWidth={2} />
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-[0.68rem] text-muted-foreground">
                      {b.pickup
                        ? format(new Date(b.pickup), "dd MMM yyyy, hh:mm a")
                        : format(new Date(b.createdAt), "dd MMM yyyy")}
                    </span>
                    <Pill tone={b.paymentStatus === "paid" ? "ok" : "wait"}>
                      {b.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                    </Pill>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        <DocumentsDialog open={docsOpen} onOpenChange={setDocsOpen} />
      </DialogContent>
    </Dialog>
  );
}
