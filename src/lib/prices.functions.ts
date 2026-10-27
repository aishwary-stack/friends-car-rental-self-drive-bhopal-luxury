import { createServerFn } from "@tanstack/react-start";

export const adminSetCarPrice = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      adminPhone: string;
      vehicleId: string;
      price: number;
      perHour?: number | null;
      perKm?: number | null;
    }) => data,
  )
  .handler(async ({ data }) => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    await requireAdminPhone();
    const vehicleId = String(data.vehicleId ?? "").trim().slice(0, 60);
    const price = Math.max(0, Math.round(Number(data.price)));
    if (!vehicleId || !Number.isFinite(price)) throw new Error("Invalid price");

    const clean = (v: number | null | undefined) => {
      if (v === null || v === undefined || v === ("" as unknown as number)) return null;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
    };
    const perHour = clean(data.perHour);
    const perKm = clean(data.perKm);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("car_prices")
      .upsert({ vehicle_id: vehicleId, price, per_hour: perHour, per_km: perKm }, { onConflict: "vehicle_id" });
    if (error) throw new Error(error.message);

    return { ok: true, vehicleId, price, perHour, perKm };
  });
