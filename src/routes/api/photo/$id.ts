import { createFileRoute } from "@tanstack/react-router";
import { getSessionUser } from "@/lib/auth.server";
import { db } from "@/lib/db.server";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** An entry's photo, only for the person who added it. */
export const Route = createFileRoute("/api/photo/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const user = await getSessionUser();
        if (!user) return new Response("Unauthorized", { status: 401 });
        if (!UUID.test(params.id)) return new Response("Not found", { status: 404 });
        const [row] = await db()`
          SELECT encode(data, 'base64') AS data FROM photos
          WHERE entry_id = ${params.id} AND user_id = ${user.id}`;
        if (!row) return new Response("Not found", { status: 404 });
        return new Response(Buffer.from(row.data as string, "base64"), {
          headers: {
            "content-type": "image/jpeg",
            "x-content-type-options": "nosniff",
            // The URL carries the photo's version, and only this browser may keep it.
            "cache-control": "private, max-age=31536000, immutable",
          },
        });
      },
    },
  },
});
