import { createServerFn } from "@tanstack/react-start";

import { assertAdmin } from "@/lib/people-shared";

export const adminSetCarPrice = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; vehicleId: string; price: number }) => data)
  .handler(async ({ data }) => {
    assertAdmin(data.adminPhone);
    const vehicleId = String(data.vehicleId ?? "").trim().slice(0, 60);
    const price = Math.max(0, Math.round(Number(data.price)));
    if (!vehicleId || !Number.isFinite(price)) throw new Error("Invalid price");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("car_prices")
      .upsert({ vehicle_id: vehicleId, price }, { onConflict: "vehicle_id" });
    if (error) throw new Error(error.message);

    return { ok: true, vehicleId, price };
  });
