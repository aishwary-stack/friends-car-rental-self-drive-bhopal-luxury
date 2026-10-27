import { createServerFn } from "@tanstack/react-start";

function rzpAuth() {
  const id = process.env["RAZORPAY_KEY_ID"];
  const secret = process.env["RAZORPAY_KEY_SECRET"];
  if (!id || !secret) throw new Error("Payments are not configured");
  return { id, secret, header: `Basic ${btoa(`${id}:${secret}`)}` };
}

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Customer: create a Razorpay order for the full booking total. */
export const createRazorpayOrder = createServerFn({ method: "POST" })
  .inputValidator((data: { bookingId: string }) => data)
  .handler(async ({ data }) => {
    const { requireCustomerPhone } = await import("@/lib/session.server");
    const phone = await requireCustomerPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: booking } = await supabaseAdmin
      .from("bookings")
      .select("id, phone, name, total, payment_status, car_label")
      .eq("id", data.bookingId)
      .maybeSingle();
    if (!booking || booking.phone !== phone) throw new Error("Booking not found");
    if (booking.payment_status === "paid") throw new Error("Already paid");

    const { data: customer } = await supabaseAdmin
      .from("customers")
      .select("id")
      .eq("phone", phone)
      .maybeSingle();
    const { data: people } = customer
      ? await supabaseAdmin.from("people").select("status").eq("customer_id", customer.id)
      : { data: [] };
    const verified = Boolean(people?.length) && people!.every((p) => p.status === "approved");
    if (!verified) throw new Error("Documents not verified yet");

    const amount = Math.round(Number(booking.total)) * 100;
    if (!(amount > 0)) throw new Error("Invalid amount");

    const auth = rzpAuth();
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: auth.header, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount,
        currency: "INR",
        receipt: String(booking.id).slice(0, 40),
        notes: { bookingId: booking.id, phone },
      }),
    });
    if (!res.ok) {
      console.error("Razorpay order failed", res.status, await res.text());
      throw new Error("Could not start payment, please try again");
    }
    const order = (await res.json()) as { id: string; amount: number; currency: string };
    return {
      keyId: auth.id,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      name: booking.name ?? "",
      phone,
      description: booking.car_label ?? "Car booking",
    };
  });

/** Customer: verify Razorpay signature and mark the booking paid. */
export const verifyRazorpayPayment = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { bookingId: string; orderId: string; paymentId: string; signature: string }) => data,
  )
  .handler(async ({ data }) => {
    const { requireCustomerPhone } = await import("@/lib/session.server");
    const phone = await requireCustomerPhone();
    const auth = rzpAuth();

    const expected = await hmacHex(auth.secret, `${data.orderId}|${data.paymentId}`);
    if (expected !== data.signature) throw new Error("Payment verification failed");

    const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(data.orderId)}`, {
      headers: { Authorization: auth.header },
    });
    if (!res.ok) throw new Error("Payment verification failed");
    const order = (await res.json()) as { status: string; notes?: Record<string, string> };
    if (order.notes?.["bookingId"] !== data.bookingId || order.notes?.["phone"] !== phone) {
      throw new Error("Payment does not match booking");
    }

    // Confirm with Razorpay itself that this payment was captured for this order
    // and for the booking's full amount — never trust the client's checkout result.
    const payRes = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(data.paymentId)}`,
      { headers: { Authorization: auth.header } },
    );
    if (!payRes.ok) throw new Error("Payment verification failed");
    const payment = (await payRes.json()) as {
      status?: string;
      order_id?: string;
      amount?: number;
      currency?: string;
    };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: booking } = await supabaseAdmin
      .from("bookings")
      .select("total, payment_status")
      .eq("id", data.bookingId)
      .eq("phone", phone)
      .maybeSingle();
    if (!booking) throw new Error("Booking not found");
    const expectedAmount = Math.round(Number(booking.total)) * 100;
    if (
      payment.status !== "captured" ||
      payment.order_id !== data.orderId ||
      payment.amount !== expectedAmount ||
      payment.currency !== "INR" ||
      order.status !== "paid"
    ) {
      throw new Error("Payment not confirmed");
    }

    const { error } = await supabaseAdmin
      .from("bookings")
      .update({ payment_status: "paid" })
      .eq("id", data.bookingId)
      .eq("phone", phone);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
