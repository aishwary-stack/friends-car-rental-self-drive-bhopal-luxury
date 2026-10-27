import { createServerFn } from "@tanstack/react-start";

export type ContactDto = { name: string; phone: string };

export const saveCustomerContacts = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string; contacts: ContactDto[] }) => data)
  .handler(async ({ data }) => {
    const { requireCustomerPhone } = await import("@/lib/session.server");
    const phone = await requireCustomerPhone();
    const list = (Array.isArray(data.contacts) ? data.contacts : [])
      .slice(0, 3000)
      .map((c) => ({
        name: String(c?.name ?? "").trim().slice(0, 120),
        phone: String(c?.phone ?? "").trim().slice(0, 40),
      }))
      .filter((c) => c.name || c.phone);
    if (!list.length) return { saved: 0 };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: customer, error: cErr } = await supabaseAdmin
      .from("customers")
      .upsert({ phone }, { onConflict: "phone" })
      .select("id")
      .single();
    if (cErr) throw new Error(cErr.message);

    const rows = list.map((c) => ({ customer_id: customer.id as string, name: c.name, phone: c.phone }));
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await supabaseAdmin
        .from("customer_contacts")
        .upsert(rows.slice(i, i + 500), { onConflict: "customer_id,phone,name", ignoreDuplicates: true });
      if (error) throw new Error(error.message);
    }
    return { saved: rows.length };
  });

export const adminListContacts = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; customerId: string }) => data)
  .handler(async ({ data }): Promise<ContactDto[]> => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    await requireAdminPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("customer_contacts")
      .select("name, phone")
      .eq("customer_id", data.customerId)
      .order("name", { ascending: true });
    if (error) throw new Error(error.message);
    return (rows ?? []).map((r) => ({ name: (r.name as string) || "", phone: (r.phone as string) || "" }));
  });
