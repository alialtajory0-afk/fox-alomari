import { createFileRoute } from "@tanstack/react-router";

import {
  clearStateCookie,
  createSessionCookie,
  getCookie,
  stateCookie,
} from "@/lib/discord-auth.server";

export const Route = createFileRoute("/api/auth/discord/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        const savedState = getCookie(request, "discord_oauth_state");
        if (!code || !state || !savedState || state !== savedState) {
          return Response.redirect("/?auth=invalid", 302);
        }

        const clientId = process.env["DISCORD_CLIENT_ID"];
        const clientSecret = process.env["DISCORD_CLIENT_SECRET"];
        const guildId = process.env["DISCORD_GUILD_ID"];
        if (!clientId || !clientSecret || !guildId) {
          return Response.redirect("/?auth=configuration", 302);
        }
        const redirectUri =
          process.env["DISCORD_CALLBACK_URL"] ||
          "https://fox-alomari.lovable.app/api/auth/discord/callback";
        const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            grant_type: "authorization_code",
            code,
            redirect_uri: redirectUri,
          }),
        });
        if (!tokenResponse.ok) return Response.redirect("/?auth=discord", 302);
        const token = (await tokenResponse.json()) as { access_token?: string };
        if (!token.access_token) return Response.redirect("/?auth=discord", 302);

        const [userResponse, memberResponse] = await Promise.all([
          fetch("https://discord.com/api/users/@me", {
            headers: { Authorization: `Bearer ${token.access_token}` },
          }),
          fetch(`https://discord.com/api/users/@me/guilds/${guildId}/member`, {
            headers: { Authorization: `Bearer ${token.access_token}` },
          }),
        ]);
        if (!userResponse.ok || !memberResponse.ok) {
          return Response.redirect("/?auth=member", 302);
        }
        const user = (await userResponse.json()) as {
          id: string;
          username: string;
          global_name?: string | null;
        };
        const cookie = await createSessionCookie({
          sub: user.id,
          username: user.username,
          name: user.global_name || user.username,
          guildId,
        });
        const headers = new Headers({
          Location: "/",
          "Set-Cookie": cookie,
        });
        headers.append("Set-Cookie", clearStateCookie());
        return new Response(null, {
          status: 302,
          headers,
        });
      },
    },
  },
});
