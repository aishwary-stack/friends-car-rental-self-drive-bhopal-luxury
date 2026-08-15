import { createServerFn } from "@tanstack/react-start";

export type DocKeyDto = "id" | "licence" | "live";
export type StatusDto = "pending" | "approved" | "rejected";

export type PersonDto = {
  id: string;
  name: string;
  isSelf: boolean;
  status: StatusDto;
  docs: Record<DocKeyDto, { file?: string | undefined; status: StatusDto }>;
};

const DOC_KEYS: DocKeyDto[] = ["id", "licence", "live"];

function normalizePhone(input: unknown): string {
  const digits = String(input ?? "").replace(/\D/g, "");
  const last10 = digits.slice(-10);
  if (last10.length !== 10) throw new Error("Invalid phone number");
  return last10;
}

export const registerCustomer = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string; name: string }) => data)
  .handler(async ({ data }) => {
    const phone = normalizePhone(data.phone);
    const name = String(data.name ?? "").trim().slice(0, 80);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: row, error } = await supabaseAdmin
      .from("customers")
      .upsert({ phone, name }, { onConflict: "phone" })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id as string };
  });

export const getCustomerPeople = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string }) => data)
  .handler(async ({ data }): Promise<PersonDto[]> => {
    const phone = normalizePhone(data.phone);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: customer } = await supabaseAdmin
      .from("customers")
      .select("id")
      .eq("phone", phone)
      .maybeSingle();
    if (!customer) return [];

    const { data: people, error } = await supabaseAdmin
      .from("people")
      .select("id, name, is_self, status, position, documents(doc_key, file, status)")
      .eq("customer_id", customer.id)
      .order("position", { ascending: true });
    if (error) throw new Error(error.message);

    return (people ?? []).map((p) => {
      const docs = {} as PersonDto["docs"];
      for (const key of DOC_KEYS) {
        const found = (p.documents as { doc_key: string; file: string | null; status: string }[] | null)?.find(
          (d) => d.doc_key === key,
        );
        docs[key] = { file: found?.file ?? undefined, status: (found?.status as StatusDto) ?? "pending" };
      }
      return {
        id: p.id as string,
        name: (p.name as string) ?? "",
        isSelf: Boolean(p.is_self),
        status: (p.status as StatusDto) ?? "pending",
        docs,
      };
    });
  });

export const saveCustomerPeople = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string; customerName?: string; people: PersonDto[] }) => data)
  .handler(async ({ data }) => {
    const phone = normalizePhone(data.phone);
    const people = Array.isArray(data.people) ? data.people.slice(0, 12) : [];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: customer, error: cErr } = await supabaseAdmin
      .from("customers")
      .upsert(
        { phone, ...(data.customerName ? { name: String(data.customerName).trim().slice(0, 80) } : {}) },
        { onConflict: "phone" },
      )
      .select("id")
      .single();
    if (cErr) throw new Error(cErr.message);

    const { data: existing } = await supabaseAdmin
      .from("people")
      .select("id")
      .eq("customer_id", customer.id);
    const existingIds = new Set((existing ?? []).map((p) => p.id as string));
    const keptIds: string[] = [];

    for (let i = 0; i < people.length; i++) {
      const p = people[i]!;
      const payload = {
        customer_id: customer.id,
        name: String(p.name ?? "").trim().slice(0, 80),
        is_self: Boolean(p.isSelf),
        position: i,
      };

      let personId: string;
      if (existingIds.has(p.id)) {
        const { error } = await supabaseAdmin.from("people").update(payload).eq("id", p.id);
        if (error) throw new Error(error.message);
        personId = p.id;
      } else {
        const { data: inserted, error } = await supabaseAdmin
          .from("people")
          .insert(payload)
          .select("id")
          .single();
        if (error) throw new Error(error.message);
        personId = inserted.id as string;
      }
      keptIds.push(personId);

      for (const key of DOC_KEYS) {
        const entry = p.docs?.[key];
        const file = entry?.file ?? null;
        const { error } = await supabaseAdmin.from("documents").upsert(
          { person_id: personId, doc_key: key, file, ...(file ? {} : { status: "pending" }) },
          { onConflict: "person_id,doc_key" },
        );
        if (error) throw new Error(error.message);
      }
    }

    const removed = [...existingIds].filter((id) => !keptIds.includes(id));
    if (removed.length) await supabaseAdmin.from("people").delete().in("id", removed);

    return { ok: true };
  });
