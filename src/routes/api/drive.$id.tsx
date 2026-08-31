import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/drive/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const id = params.id;
        if (!id || id.length > 200) return new Response("Bad request", { status: 400 });
        const { fetchDriveFile } = await import("@/lib/drive.server");
        const res = await fetchDriveFile(id);
        if (!res.ok) return new Response("Not found", { status: 404 });
        return new Response(res.body, {
          headers: {
            "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
            "Cache-Control": "private, max-age=86400",
          },
        });
      },
    },
  },
});
