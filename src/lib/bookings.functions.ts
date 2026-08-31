import { createServerFn } from "@tanstack/react-start";

import { assertAdmin, normalizePhone, requirePhone } from "@/lib/people-shared";

export type BookingDto = {
  id: string;
  phone: string;
  name: string;
  vehicleId: string;
  carLabel: string;
  plan: "hour" | "day" | "km";
  pickup: string | null;
  ret: string | null;
  hours: number;
  kms: number;
  days: number;
  base: number;
  gst: number;
  deposit: number;
  total: number;
  paymentStatus: "unpaid" | "paid";
  createdByAdmin: boolean;
  createdAt: string;
};

type Row = Record<string, unknown>;

function toBooking(r: Row): BookingDto {
  return {
    id: String(r["id"]),
    phone: String(r["phone"] ?? ""),
    name: String(r["name"] ?? ""),
    vehicleId: String(r["vehicle_id"] ?? ""),
    carLabel: String(r["car_label"] ?? ""),
    plan: (r["plan"] as BookingDto["plan"]) ?? "day",
    pickup: (r["pickup"] as string | null) ?? null,
    ret: (r["ret"] as string | null) ?? null,
    hours: Number(r["hours"] ?? 0),
    kms: Number(r["kms"] ?? 0),
    days: Number(r["days"] ?? 0),
    base: Number(r["base"] ?? 0),
    gst: Number(r["gst"] ?? 0),
    deposit: Number(r["deposit"] ?? 0),
    total: Number(r["total"] ?? 0),
    paymentStatus: (r["payment_status"] as BookingDto["paymentStatus"]) ?? "unpaid",
    createdByAdmin: Boolean(r["created_by_admin"]),
    createdAt: String(r["created_at"] ?? new Date().toISOString()),
  };
}

const SELECT =
  "id, phone, name, vehicle_id, car_label, plan, pickup, ret, hours, kms, days, base, gst, deposit, total, payment_status, created_by_admin, created_at";

type BookingInput = {
  phone: string;
  name?: string;
  vehicleId?: string;
  carLabel?: string;
  plan: "hour" | "day" | "km";
  pickup?: string | null;
  ret?: string | null;
  hours?: number;
  kms?: number;
  days?: number;
  base?: number;
  gst?: number;
  deposit?: number;
  total?: number;
};

function payload(data: BookingInput, phone: string, createdByAdmin: boolean) {
  const int = (v: unknown) => Math.max(0, Math.round(Number(v ?? 0) || 0));
  return {
    phone,
    name: String(data.name ?? "").trim().slice(0, 80),
    vehicle_id: String(data.vehicleId ?? "").slice(0, 60),
    car_label: String(data.carLabel ?? "").slice(0, 120),
    plan: data.plan === "hour" || data.plan === "km" ? data.plan : "day",
    pickup: data.pickup || null,
    ret: data.ret || null,
    hours: int(data.hours),
    kms: int(data.kms),
    days: int(data.days),
    base: int(data.base),
    gst: int(data.gst),
    deposit: int(data.deposit),
    total: int(data.total),
    created_by_admin: createdByAdmin,
  };
}

/** Customer-side: store a booking made from the booking dialog. */
export const createBooking = createServerFn({ method: "POST" })
  .inputValidator((data: BookingInput) => data)
  .handler(async ({ data }): Promise<BookingDto> => {
    const phone = requirePhone(data.phone);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("bookings")
      .insert(payload(data, phone, false))
      .select(SELECT)
      .single();
    if (error) throw new Error(error.message);
    return toBooking(row as Row);
  });

/** Customer-side: bookings + whether their documents are verified. */
export const listMyBookings = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string }) => data)
  .handler(async ({ data }): Promise<{ bookings: BookingDto[]; docsVerified: boolean }> => {
    const phone = requirePhone(data.phone);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: rows }, { data: customer }] = await Promise.all([
      supabaseAdmin.from("bookings").select(SELECT).eq("phone", phone).order("created_at", { ascending: false }),
      supabaseAdmin.from("customers").select("id").eq("phone", phone).maybeSingle(),
    ]);

    let docsVerified = false;
    if (customer) {
      const { data: people } = await supabaseAdmin
        .from("people")
        .select("status")
        .eq("customer_id", customer.id);
      docsVerified = Boolean(people?.length) && (people ?? []).every((p) => p.status === "approved");
    }

    return { bookings: ((rows ?? []) as Row[]).map(toBooking), docsVerified };
  });

/** Admin: bookings for one customer phone. */
export const adminListBookings = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; phone: string }) => data)
  .handler(async ({ data }): Promise<BookingDto[]> => {
    assertAdmin(data.adminPhone);
    const phone = normalizePhone(data.phone);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("bookings")
      .select(SELECT)
      .eq("phone", phone)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return ((rows ?? []) as Row[]).map(toBooking);
  });

/** Admin: override the final payable amount of a booking. */
export const adminSetBookingTotal = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; bookingId: string; total: number }) => data)
  .handler(async ({ data }): Promise<BookingDto> => {
    assertAdmin(data.adminPhone);
    const total = Math.max(0, Math.round(Number(data.total)));
    if (!Number.isFinite(total)) throw new Error("Invalid amount");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("bookings")
      .update({ total })
      .eq("id", data.bookingId)
      .select(SELECT)
      .single();
    if (error) throw new Error(error.message);
    return toBooking(row as Row);
  });

/** Admin: mark a booking paid / unpaid. */
export const adminSetBookingPayment = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; bookingId: string; status: "paid" | "unpaid" }) => data)
  .handler(async ({ data }): Promise<BookingDto> => {
    assertAdmin(data.adminPhone);
    const status = data.status === "paid" ? "paid" : "unpaid";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("bookings")
      .update({ payment_status: status })
      .eq("id", data.bookingId)
      .select(SELECT)
      .single();
    if (error) throw new Error(error.message);
    return toBooking(row as Row);
  });

/** Admin: create a booking on behalf of a registered customer. */
export const adminCreateBooking = createServerFn({ method: "POST" })
  .inputValidator((data: BookingInput & { adminPhone: string }) => data)
  .handler(async ({ data }): Promise<BookingDto> => {
    assertAdmin(data.adminPhone);
    const phone = requirePhone(data.phone);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("bookings")
      .insert(payload(data, phone, true))
      .select(SELECT)
      .single();
    if (error) throw new Error(error.message);
    return toBooking(row as Row);
  });

/** Admin: remove a booking. */
export const adminDeleteBooking = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; bookingId: string }) => data)
  .handler(async ({ data }) => {
    assertAdmin(data.adminPhone);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("bookings").delete().eq("id", data.bookingId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
