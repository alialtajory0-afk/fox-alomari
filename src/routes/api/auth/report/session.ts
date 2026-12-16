import { createFileRoute } from "@tanstack/react-router";

import { clearReportSessionCookie, readReportSession } from "@/lib/report-auth.server";

export const Route = createFileRoute("/api/auth/report/session")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const session = await readReportSession(request);
        return Response.json(
          session
            ? {
                authenticated: true,
                owner: session.owner,
                authorized: true,
                user: { username: session.username, name: session.name },
              }
            : { authenticated: false, owner: false, authorized: false, user: null },
          { headers: { "Cache-Control": "no-store" } },
        );
      },
      DELETE: async () => {
        return new Response(null, {
          status: 204,
          headers: { "Set-Cookie": clearReportSessionCookie() },
        });
      },
    },
  },
});
