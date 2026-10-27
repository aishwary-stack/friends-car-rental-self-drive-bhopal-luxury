import { createServerFn } from "@tanstack/react-start";

import { normalizePhone, requirePhone } from "@/lib/people-shared";

export type ChargeDto = {
  id: string;
  kind: "extra" | "deposit";
  amount: number;
  description: string;
  createdAt: string;
};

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
  additionalCost: number;
  paymentStatus: "unpaid" | "paid";
  createdByAdmin: boolean;
  createdAt: string;
  startVideo: string | null;
  startOdoPhoto: string | null;
  startOdo: number | null;
  startedAt: string | null;
  endVideo: string | null;
  endOdoPhoto: string | null;
  endOdo: number | null;
  endedAt: string | null;
  depositNote: string;
  charges: ChargeDto[];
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
    additionalCost: Number(r["additional_cost"] ?? 0),
    paymentStatus: (r["payment_status"] as BookingDto["paymentStatus"]) ?? "unpaid",
    createdByAdmin: Boolean(r["created_by_admin"]),
    createdAt: String(r["created_at"] ?? new Date().toISOString()),
    startVideo: (r["start_video"] as string | null) ?? null,
    startOdoPhoto: (r["start_odo_photo"] as string | null) ?? null,
    startOdo:
      r["start_odo"] === null || r["start_odo"] === undefined ? null : Number(r["start_odo"]),
    startedAt: (r["started_at"] as string | null) ?? null,
    endVideo: (r["end_video"] as string | null) ?? null,
    endOdoPhoto: (r["end_odo_photo"] as string | null) ?? null,
    endOdo: r["end_odo"] === null || r["end_odo"] === undefined ? null : Number(r["end_odo"]),
    endedAt: (r["ended_at"] as string | null) ?? null,
    depositNote: String(r["deposit_note"] ?? ""),
    charges: (Array.isArray(r["booking_charges"]) ? (r["booking_charges"] as Row[]) : [])
      .map((c) => ({
        id: String(c["id"]),
        kind: (c["kind"] as ChargeDto["kind"]) ?? "extra",
        amount: Number(c["amount"] ?? 0),
        description: String(c["description"] ?? ""),
        createdAt: String(c["created_at"] ?? new Date().toISOString()),
      }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}

const SELECT =
  "id, phone, name, vehicle_id, car_label, plan, pickup, ret, hours, kms, days, base, gst, deposit, total, additional_cost, payment_status, created_by_admin, created_at, start_video, start_odo_photo, start_odo, started_at, end_video, end_odo_photo, end_odo, ended_at, deposit_note, booking_charges(id, kind, amount, description, created_at)";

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
    name: String(data.name ?? "")
      .trim()
      .slice(0, 80),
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

/**
 * Recompute every monetary field from the authoritative rate card so the
 * amounts a browser sends are never trusted.
 */
async function pricedPayload(data: BookingInput, phone: string, createdByAdmin: boolean) {
  const { vehicleById } = await import("@/data/vehicles");
  const { planBase, receipt } = await import("@/lib/pricing");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const vehicleId = String(data.vehicleId ?? "").slice(0, 60);
  const vehicle = vehicleById(vehicleId);
  if (!vehicle) throw new Error("Unknown car");

  const { data: override } = await supabaseAdmin
    .from("car_prices")
    .select("price, per_hour, per_km")
    .eq("vehicle_id", vehicleId)
    .maybeSingle();

  const basePrice = Number(override?.price ?? vehicle.price);
  const plan = data.plan === "hour" || data.plan === "km" ? data.plan : "day";
  const int = (v: unknown) => Math.max(0, Math.round(Number(v ?? 0) || 0));
  const hours = plan === "hour" ? int(data.hours) : 0;
  const kms = plan === "km" ? int(data.kms) : 0;
  const days = plan === "day" ? int(data.days) : 0;

  const base = planBase(basePrice, plan, hours, kms, days, {
    perHour: override?.per_hour ?? null,
    perKm: override?.per_km ?? null,
  });
  const bill = receipt(base);

  return {
    ...payload(data, phone, createdByAdmin),
    vehicle_id: vehicleId,
    plan,
    hours,
    kms,
    days,
    base: bill.base,
    gst: bill.gst,
    deposit: bill.deposit,
    total: bill.total,
  };
}

/** Customer-side: store a booking made from the booking dialog. */
export const createBooking = createServerFn({ method: "POST" })
  .inputValidator((data: BookingInput) => data)
  .handler(async ({ data }): Promise<BookingDto> => {
    const { requireCustomerPhone } = await import("@/lib/session.server");
    const phone = await requireCustomerPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("bookings")
      .insert(await pricedPayload(data, phone, false))
      .select(SELECT)
      .single();
    if (error) throw new Error(error.message);
    return toBooking(row as Row);
  });

/** Customer-side: bookings + whether their documents are verified. */
export const listMyBookings = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string }) => data)
  .handler(async (): Promise<{ bookings: BookingDto[]; docsVerified: boolean }> => {
    const { requireCustomerPhone } = await import("@/lib/session.server");
    const phone = await requireCustomerPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: rows }, { data: customer }] = await Promise.all([
      supabaseAdmin
        .from("bookings")
        .select(SELECT)
        .eq("phone", phone)
        .order("created_at", { ascending: false }),
      supabaseAdmin.from("customers").select("id").eq("phone", phone).maybeSingle(),
    ]);

    let docsVerified = false;
    if (customer) {
      const { data: people } = await supabaseAdmin
        .from("people")
        .select("status")
        .eq("customer_id", customer.id);
      docsVerified =
        Boolean(people?.length) && (people ?? []).every((p) => p.status === "approved");
    }

    return { bookings: ((rows ?? []) as Row[]).map(toBooking), docsVerified };
  });

/** Admin: bookings for one customer phone. */
export const adminListBookings = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; phone: string }) => data)
  .handler(async ({ data }): Promise<BookingDto[]> => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    const adminPhone = await requireAdminPhone();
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
    const { requireAdminPhone } = await import("@/lib/session.server");
    const adminPhone = await requireAdminPhone();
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
  .inputValidator(
    (data: { adminPhone: string; bookingId: string; status: "paid" | "unpaid" }) => data,
  )
  .handler(async ({ data }): Promise<BookingDto> => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    const adminPhone = await requireAdminPhone();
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
    const { requireAdminPhone } = await import("@/lib/session.server");
    await requireAdminPhone();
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
    const { requireAdminPhone } = await import("@/lib/session.server");
    const adminPhone = await requireAdminPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("bookings").delete().eq("id", data.bookingId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Customer-side: start or end a trip with car video, odometer photo + reading. */
export const saveTripStage = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      phone: string;
      bookingId: string;
      stage: "start" | "end";
      video: string;
      odoPhoto: string;
      odo: number;
    }) => data,
  )
  .handler(async ({ data }): Promise<BookingDto> => {
    const { requireCustomerPhone } = await import("@/lib/session.server");
    const phone = await requireCustomerPhone();
    const stage = data.stage === "end" ? "end" : "start";
    const odo = Math.max(0, Math.round(Number(data.odo)));
    if (!Number.isFinite(odo)) throw new Error("Enter a valid odometer reading");
    if (!data.video?.startsWith("data:") || !data.odoPhoto?.startsWith("data:"))
      throw new Error("Video and odometer photo are required");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing, error: readErr } = await supabaseAdmin
      .from("bookings")
      .select(SELECT)
      .eq("id", data.bookingId)
      .eq("phone", phone)
      .single();
    if (readErr || !existing) throw new Error("Booking not found");
    const current = toBooking(existing as Row);
    if (current.paymentStatus !== "paid") throw new Error("Payment pending");
    if (stage === "start" && current.startedAt) throw new Error("Journey already started");
    if (stage === "end") {
      if (!current.startedAt) throw new Error("Start the journey first");
      if (current.endedAt) throw new Error("Journey already ended");
      if (odo < (current.startOdo ?? 0))
        throw new Error("Return reading is lower than start reading");
    }

    const { uploadDocumentToDrive, VIDEO_POLICY, PHOTO_POLICY } = await import("@/lib/drive.server");
    const stamp = Date.now();
    const folder = `${current.name || phone} (${phone})`;
    const [video, odoPhoto] = await Promise.all([
      uploadDocumentToDrive(data.video, `${data.bookingId}-${stage}-video-${stamp}`, folder, VIDEO_POLICY),
      uploadDocumentToDrive(data.odoPhoto, `${data.bookingId}-${stage}-odometer-${stamp}`, folder, PHOTO_POLICY),
    ]);

    const now = new Date().toISOString();
    const update =
      stage === "start"
        ? { start_video: video, start_odo_photo: odoPhoto, start_odo: odo, started_at: now }
        : { end_video: video, end_odo_photo: odoPhoto, end_odo: odo, ended_at: now };

    const { data: row, error } = await supabaseAdmin
      .from("bookings")
      .update(update)
      .eq("id", data.bookingId)
      .select(SELECT)
      .single();
    if (error) throw new Error(error.message);
    return toBooking(row as Row);
  });

type Db = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

/** Recalculate additional_cost from the charge history and return the fresh booking. */
async function syncExtras(db: Db, bookingId: string): Promise<BookingDto> {
  const { data: charges } = await db
    .from("booking_charges" as never)
    .select("amount, kind")
    .eq("booking_id", bookingId);
  const total = ((charges ?? []) as Row[])
    .filter((c) => c["kind"] !== "deposit")
    .reduce((sum, c) => sum + Number(c["amount"] ?? 0), 0);
  const { data: row, error } = await db
    .from("bookings")
    .update({ additional_cost: Math.max(0, Math.round(total)) } as never)
    .eq("id", bookingId)
    .select(SELECT)
    .single();
  if (error) throw new Error(error.message);
  return toBooking(row as Row);
}

/** Admin: add one additional cost entry (damage / extra time) with a description. */
export const adminAddBookingCharge = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { adminPhone: string; bookingId: string; amount: number; description: string }) => data,
  )
  .handler(async ({ data }): Promise<BookingDto> => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    const adminPhone = await requireAdminPhone();
    const amount = Math.round(Number(data.amount));
    if (!Number.isFinite(amount) || amount === 0) throw new Error("Enter an amount");
    const description = String(data.description ?? "")
      .trim()
      .slice(0, 200);
    if (!description) throw new Error("Add a short description for this charge");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("booking_charges" as never).insert({
      booking_id: data.bookingId,
      kind: "extra",
      amount,
      description,
      created_by: adminPhone,
    } as never);
    if (error) throw new Error(error.message);
    return syncExtras(supabaseAdmin, data.bookingId);
  });

/** Admin: remove one additional cost entry. */
export const adminDeleteBookingCharge = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; bookingId: string; chargeId: string }) => data)
  .handler(async ({ data }): Promise<BookingDto> => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    const adminPhone = await requireAdminPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("booking_charges" as never)
      .delete()
      .eq("id", data.chargeId);
    if (error) throw new Error(error.message);
    return syncExtras(supabaseAdmin, data.bookingId);
  });

/** Admin: change the refundable security deposit with a reason, keeping the total in sync. */
export const adminSetBookingDeposit = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { adminPhone: string; bookingId: string; deposit: number; description: string }) => data,
  )
  .handler(async ({ data }): Promise<BookingDto> => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    const adminPhone = await requireAdminPhone();
    const deposit = Math.max(0, Math.round(Number(data.deposit)));
    if (!Number.isFinite(deposit)) throw new Error("Invalid deposit amount");
    const description = String(data.description ?? "")
      .trim()
      .slice(0, 200);
    if (!description) throw new Error("Add a short description for this change");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: existing, error: readErr } = await supabaseAdmin
      .from("bookings")
      .select(SELECT)
      .eq("id", data.bookingId)
      .single();
    if (readErr || !existing) throw new Error("Booking not found");
    const current = toBooking(existing as Row);

    const { error } = await supabaseAdmin
      .from("bookings")
      .update({
        deposit,
        deposit_note: description,
        total: current.base + deposit,
      } as never)
      .eq("id", data.bookingId);
    if (error) throw new Error(error.message);

    await supabaseAdmin.from("booking_charges" as never).insert({
      booking_id: data.bookingId,
      kind: "deposit",
      amount: deposit,
      description,
      created_by: adminPhone,
    } as never);

    return syncExtras(supabaseAdmin, data.bookingId);
  });

/** Admin: payment ledger — only bookings that are paid. */
export const adminPaymentLedger = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; from?: string; to?: string }) => data)
  .handler(async ({ data }): Promise<BookingDto[]> => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    const adminPhone = await requireAdminPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let q = supabaseAdmin
      .from("bookings")
      .select(SELECT)
      .eq("payment_status", "paid")
      .order("created_at", { ascending: false });
    if (data.from) q = q.gte("pickup", data.from);
    if (data.to) q = q.lte("pickup", data.to);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return ((rows ?? []) as Row[]).map(toBooking);
  });
