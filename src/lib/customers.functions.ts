import { createServerFn } from "@tanstack/react-start";

import { DOC_KEYS, toPerson, type PersonDto, type PersonRow } from "@/lib/people-shared";

export const registerCustomer = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string; name: string; city?: string }) => data)
  .handler(async ({ data }) => {
    const { requireCustomerPhone } = await import("@/lib/session.server");
    const phone = await requireCustomerPhone();
    const name = String(data.name ?? "")
      .trim()
      .slice(0, 80);
    const city = ["Bhopal", "Indore", "Ujjain"].includes(String(data.city))
      ? String(data.city)
      : "Bhopal";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: row, error } = await supabaseAdmin
      .from("customers")
      .upsert({ phone, name, city } as never, { onConflict: "phone" })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id as string };
  });

export const lookupCustomer = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string }) => data)
  .handler(async (): Promise<{ name: string } | null> => {
    const { requireCustomerPhone } = await import("@/lib/session.server");
    const phone = await requireCustomerPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("customers")
      .select("name")
      .eq("phone", phone)
      .maybeSingle();
    if (!row) return null;
    return { name: (row.name as string) ?? "" };
  });

export const getCustomerPeople = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string }) => data)
  .handler(async (): Promise<PersonDto[]> => {
    const { requireCustomerPhone } = await import("@/lib/session.server");
    const phone = await requireCustomerPhone();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: customer } = await supabaseAdmin
      .from("customers")
      .select("id")
      .eq("phone", phone)
      .maybeSingle();
    if (!customer) return [];

    const { data: people, error } = await supabaseAdmin
      .from("people")
      .select(
        "id, name, is_self, phone, phone_verified, status, position, documents(doc_key, file, status)",
      )
      .eq("customer_id", customer.id)
      .order("position", { ascending: true });
    if (error) throw new Error(error.message);

    return ((people ?? []) as PersonRow[]).map(toPerson);
  });

export const saveCustomerPeople = createServerFn({ method: "POST" })
  .inputValidator((data: { phone: string; customerName?: string; people: PersonDto[] }) => data)
  .handler(async ({ data }) => {
    const { requireCustomerPhone } = await import("@/lib/session.server");
    const phone = await requireCustomerPhone();
    const people = Array.isArray(data.people) ? data.people.slice(0, 12) : [];

    // No two travellers on the same booking may share a mobile number.
    const seen = new Set<string>([phone]);
    for (const p of people) {
      if (p.isSelf) continue;
      const num = String(p.phone ?? "")
        .replace(/\D/g, "")
        .slice(-10);
      if (!num) continue;
      if (seen.has(num)) throw new Error("Each traveller must have a different mobile number.");
      seen.add(num);
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: customer, error: cErr } = await supabaseAdmin
      .from("customers")
      .upsert(
        {
          phone,
          ...(data.customerName ? { name: String(data.customerName).trim().slice(0, 80) } : {}),
        },
        { onConflict: "phone" },
      )
      .select("id")
      .single();
    if (cErr) throw new Error(cErr.message);

    const { data: existing } = await supabaseAdmin
      .from("people")
      .select("id, status")
      .eq("customer_id", customer.id);
    const existingIds = new Set((existing ?? []).map((p) => p.id as string));
    // Approved people are locked: the customer can no longer edit or remove them.
    const lockedIds = new Set(
      (existing ?? []).filter((p) => p.status === "approved").map((p) => p.id as string),
    );
    const { uploadDocumentToDrive, DOCUMENT_POLICY } = await import("@/lib/drive.server");

    // Save every traveller at the same time instead of one after another.
    const keptIds: string[] = await Promise.all(
      people.map(async (p, i) => {
        if (lockedIds.has(p.id)) return p.id;
        const payload = {
          customer_id: customer.id,
          name: String(p.name ?? "")
            .trim()
            .slice(0, 80),
          is_self: Boolean(p.isSelf),
          phone: String(p.phone ?? "")
            .replace(/\D/g, "")
            .slice(-10),
          phone_verified: Boolean(p.phoneVerified),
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
        // Approved documents are locked — only pending/rejected ones can be changed.
        const { data: existingDocs } = await supabaseAdmin
          .from("documents")
          .select("doc_key, status, file")
          .eq("person_id", personId);
        const approvedDocs = new Set(
          (existingDocs ?? [])
            .filter((d) => d.status === "approved")
            .map((d) => d.doc_key as string),
        );
        const storedFiles = new Map(
          (existingDocs ?? []).map((d) => [d.doc_key as string, (d.file as string | null) ?? null]),
        );

        // Upload every changed document in parallel, then write them in one batch.
        const rows = await Promise.all(
          DOC_KEYS.filter((key) => !approvedDocs.has(key)).map(async (key) => {
            const incoming = p.docs?.[key]?.file ?? null;
            const stored = storedFiles.get(key) ?? null;
            let file: string | null = stored;
            if (incoming?.startsWith("data:")) {
              // Store the actual document in Google Drive; keep only a pointer in the database.
              file = await uploadDocumentToDrive(
                incoming,
                `${payload.name || "customer"}-${key}-${Date.now()}`,
                `${(data.customerName || phone).toString().trim()} (${phone})`,
                DOCUMENT_POLICY,
              );
            } else if (!incoming) {
              // The customer removed the document.
              file = null;
            }
            // Any other client-supplied value (a drive:/http pointer) is ignored:
            // only what this server uploaded for this exact row may be referenced.
            return { person_id: personId, doc_key: key, file, status: "pending" };
          }),
        );

        if (rows.length) {
          const { error } = await supabaseAdmin
            .from("documents")
            .upsert(rows, { onConflict: "person_id,doc_key" });
          if (error) throw new Error(error.message);
        }
        return personId;
      }),
    );

    const removed = [...existingIds].filter((id) => !keptIds.includes(id) && !lockedIds.has(id));
    if (removed.length) await supabaseAdmin.from("people").delete().in("id", removed);

    // Return the fresh list so the client does not need a second round trip.
    const { data: fresh } = await supabaseAdmin
      .from("people")
      .select(
        "id, name, is_self, phone, phone_verified, status, position, documents(doc_key, file, status)",
      )
      .eq("customer_id", customer.id)
      .order("position", { ascending: true });

    return { ok: true, people: ((fresh ?? []) as PersonRow[]).map(toPerson) };
  });
