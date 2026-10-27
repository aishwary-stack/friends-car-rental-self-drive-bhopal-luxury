import { createServerFn } from "@tanstack/react-start";

import {
  DOC_KEYS,
  toPerson,
  type PersonRow,
  type StatusDto,
} from "@/lib/people-shared";

export type AdminFilter = "all" | "registered" | "uploaded" | "verified";

export type AdminCustomerRow = {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
  city: string;
  people: number;
  docsUploaded: number;
  docsTotal: number;
  state: "registered" | "uploaded" | "verified";
};

export const adminListCustomers = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { adminPhone: string; filter?: AdminFilter; from?: string; to?: string }) => data,
  )
  .handler(async ({ data }): Promise<AdminCustomerRow[]> => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    await requireAdminPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let query = supabaseAdmin
      .from("customers")
      .select(
        "id, name, phone, created_at, city, people(id, name, is_self, status, position, documents(doc_key, file, status))",
      )
      .order("created_at", { ascending: false });

    if (data.from) query = query.gte("created_at", data.from);
    if (data.to) query = query.lte("created_at", data.to);

    // Cast: the `city` column is added by a pending migration and is not yet in generated types.
    const { data: rows, error } = (await query) as unknown as {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: any[] | null;
      error: { message: string } | null;
    };
    if (error) throw new Error(error.message);

    const mapped: AdminCustomerRow[] = (rows ?? []).map((c) => {
      const people = (c.people ?? []) as PersonRow[];
      let uploaded = 0;
      let approved = 0;
      for (const p of people) {
        for (const key of DOC_KEYS) {
          if (p.documents?.find((x) => x.doc_key === key)?.file) uploaded++;
        }
        if (p.status === "approved") approved++;
      }
      const state: AdminCustomerRow["state"] =
        people.length > 0 && approved === people.length
          ? "verified"
          : uploaded > 0
            ? "uploaded"
            : "registered";
      return {
        id: c.id as string,
        name: (c.name as string) || "—",
        phone: c.phone as string,
        createdAt: c.created_at as string,
        city: ((c as { city?: string | null }).city as string) || "—",
        people: people.length,
        docsUploaded: uploaded,
        docsTotal: people.length * DOC_KEYS.length,
        state,
      };
    });

    const filter = data.filter ?? "all";
    return filter === "all" ? mapped : mapped.filter((r) => r.state === filter);
  });

export const adminGetCustomer = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; customerId: string }) => data)
  .handler(async ({ data }) => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    await requireAdminPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: customer, error } = await supabaseAdmin
      .from("customers")
      .select(
        "id, name, phone, created_at, people(id, name, is_self, status, position, documents(doc_key, file, status))",
      )
      .eq("id", data.customerId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!customer) return null;

    const people = ((customer.people ?? []) as PersonRow[])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map(toPerson);

    return {
      id: customer.id as string,
      name: (customer.name as string) || "—",
      phone: customer.phone as string,
      createdAt: customer.created_at as string,
      people,
    };
  });

export const adminSetPersonStatus = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; personId: string; status: StatusDto }) => data)
  .handler(async ({ data }) => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    await requireAdminPhone();
    if (!["pending", "approved", "rejected"].includes(data.status))
      throw new Error("Invalid status");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("people")
      .update({ status: data.status })
      .eq("id", data.personId);
    if (error) throw new Error(error.message);

    const { error: docErr } = await supabaseAdmin
      .from("documents")
      .update({ status: data.status })
      .eq("person_id", data.personId);
    if (docErr) throw new Error(docErr.message);

    return { ok: true };
  });

export const adminSetDocStatus = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { adminPhone: string; personId: string; docKey: string; status: StatusDto }) => data,
  )
  .handler(async ({ data }) => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    await requireAdminPhone();
    if (!["pending", "approved", "rejected"].includes(data.status))
      throw new Error("Invalid status");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("documents")
      .update({ status: data.status })
      .eq("person_id", data.personId)
      .eq("doc_key", data.docKey);
    if (error) throw new Error(error.message);

    return { ok: true };
  });

export const adminDeletePerson = createServerFn({ method: "POST" })
  .inputValidator((data: { adminPhone: string; personId: string }) => data)
  .handler(async ({ data }) => {
    const { requireAdminPhone } = await import("@/lib/session.server");
    await requireAdminPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error: docErr } = await supabaseAdmin
      .from("documents")
      .delete()
      .eq("person_id", data.personId);
    if (docErr) throw new Error(docErr.message);

    const { error } = await supabaseAdmin.from("people").delete().eq("id", data.personId);
    if (error) throw new Error(error.message);

    return { ok: true };
  });
