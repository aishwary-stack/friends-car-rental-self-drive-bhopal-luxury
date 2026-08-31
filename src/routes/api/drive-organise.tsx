import { createFileRoute } from "@tanstack/react-router";

/** One-off maintenance: move legacy root-level Drive files into per-customer folders. */
export const Route = createFileRoute("/api/drive-organise")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get("key") !== "fc-organise-2026") return new Response("no", { status: 403 });
        const { organiseLegacyDriveFiles } = await import("@/lib/drive.server");
        return Response.json(await organiseLegacyDriveFiles());
      },
    },
  },
});
