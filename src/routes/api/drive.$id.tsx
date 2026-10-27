import { createFileRoute } from "@tanstack/react-router";

/**
 * Streams one stored document/trip file. Identity documents are private, so the
 * caller must either be an admin or the customer the file belongs to.
 */
async function mayRead(id: string): Promise<boolean> {
  const { isAdminSession, sessionPhone } = await import("@/lib/session.server");
  if (await isAdminSession()) return true;
  const phone = await sessionPhone();
  if (!phone) return false;

  const pointer = `drive:${id}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const { data: customer } = await supabaseAdmin
    .from("customers")
    .select("id")
    .eq("phone", phone)
    .maybeSingle();

  if (customer) {
    const { data: people } = await supabaseAdmin
      .from("people")
      .select("id")
      .eq("customer_id", customer.id);
    const ids = (people ?? []).map((p) => p.id as string);
    if (ids.length) {
      const { count } = await supabaseAdmin
        .from("documents")
        .select("id", { count: "exact", head: true })
        .in("person_id", ids)
        .eq("file", pointer);
      if ((count ?? 0) > 0) return true;
    }
  }

  // Trip media (car video / odometer photo) stored on the caller's bookings.
  const { data: trips } = await supabaseAdmin
    .from("bookings")
    .select("id")
    .eq("phone", phone)
    .or(
      `start_video.eq.${pointer},start_odo_photo.eq.${pointer},end_video.eq.${pointer},end_odo_photo.eq.${pointer}`,
    )
    .limit(1);
  return Boolean(trips?.length);
}

export const Route = createFileRoute("/api/drive/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const id = params.id;
        if (!id || id.length > 200) return new Response("Bad request", { status: 400 });
        if (!(await mayRead(id))) return new Response("Not found", { status: 404 });

        const { fetchDriveFile } = await import("@/lib/drive.server");
        const res = await fetchDriveFile(id);
        if (!res.ok) return new Response("Not found", { status: 404 });
        return new Response(res.body, {
          headers: {
            "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
            // Drive file ids are immutable, so the browser can keep them for a year.
            "Cache-Control": "private, max-age=31536000, immutable",
            ETag: `"${id}"`,
          },
        });
      },
    },
  },
});
