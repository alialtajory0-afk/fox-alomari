import { createFileRoute } from "@tanstack/react-router";

import { randomState, stateCookie } from "@/lib/discord-auth.server";

export const Route = createFileRoute("/api/auth/discord/login")({
  server: {
    handlers: {
      GET: async () => {
        const clientId = process.env["DISCORD_CLIENT_ID"];
        if (!clientId) {
          return Response.json({ error: "DISCORD_CLIENT_ID is not configured" }, { status: 500 });
        }
        const state = randomState();
        const redirectUri =
          process.env["DISCORD_CALLBACK_URL"] ||
          "https://fox-alomari.lovable.app/api/auth/discord/callback";
        const params = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          response_type: "code",
          scope: "identify guilds.members.read",
          state,
          prompt: "consent",
        });
        return new Response(null, {
          status: 302,
          headers: {
            Location: `https://discord.com/oauth2/authorize?${params.toString()}`,
            "Set-Cookie": stateCookie(state),
          },
        });
      },
    },
  },
});
