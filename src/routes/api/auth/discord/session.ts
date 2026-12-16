import { createFileRoute } from "@tanstack/react-router";

import { clearSessionCookie, readSession } from "@/lib/discord-auth.server";
import { readPermissionUserIds } from "@/lib/sheet.server";

export const Route = createFileRoute("/api/auth/discord/session")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const session = await readSession(request);
        let authorized = false;
        const ownerId = process.env["DISCORD_OWNER_ID"] || "1468033420201431142";
        if (session) {
          try {
            const editorIds = await readPermissionUserIds(
              process.env["LOVABLE_API_KEY"],
              process.env["GOOGLE_SHEETS_API_KEY"],
            );
            authorized = session.sub === ownerId || editorIds.includes(session.sub);
          } catch {
            authorized = session.sub === ownerId;
          }
        }
        return Response.json(
          session
            ? {
                authenticated: true,
                authorized,
                owner: session.sub === ownerId,
                user: { id: session.sub, name: session.name },
              }
            : { authenticated: false, user: null },
          session ? {} : { headers: { "Cache-Control": "no-store" } },
        );
      },
      DELETE: async () => {
        return new Response(null, {
          status: 204,
          headers: { "Set-Cookie": clearSessionCookie() },
        });
      },
    },
  },
});
