type DiscordSession = {
  sub: string;
  username: string;
  name: string;
  guildId: string;
  exp: number;
};

const SESSION_COOKIE = "discord_session";
const STATE_COOKIE = "discord_oauth_state";
const encoder = new TextEncoder();

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function base64UrlToBytes(value: string) {
  const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function bytesToString(bytes: Uint8Array) {
  return new TextDecoder().decode(bytes);
}

async function hmacSecret(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function sign(value: string) {
  const secret =
    process.env["DISCORD_SESSION_SECRET"] || process.env["DISCORD_CLIENT_SECRET"] || "";
  if (!secret) throw new Error("Discord session secret is not configured");
  const key = await hmacSecret(secret);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return bytesToBase64Url(new Uint8Array(signature));
}

async function verify(value: string, signature: string) {
  const secret =
    process.env["DISCORD_SESSION_SECRET"] || process.env["DISCORD_CLIENT_SECRET"] || "";
  if (!secret) return false;
  const key = await hmacSecret(secret);
  try {
    return await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlToBytes(signature),
      encoder.encode(value),
    );
  } catch {
    return false;
  }
}

export function getCookie(request: Request, name: string) {
  const cookies = request.headers.get("cookie") ?? "";
  const match = cookies
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}

export function sessionCookie(value: string, maxAge = 60 * 60 * 24 * 7) {
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}; Secure`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure`;
}

export function stateCookie(value: string) {
  return `${STATE_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600; Secure`;
}

export function clearStateCookie() {
  return `${STATE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure`;
}

export async function createSessionCookie(session: Omit<DiscordSession, "exp">) {
  const payload: DiscordSession = {
    ...session,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
  };
  const value = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await sign(value);
  return sessionCookie(`${value}.${signature}`);
}

export async function readSession(request: Request): Promise<DiscordSession | null> {
  const cookie = getCookie(request, SESSION_COOKIE);
  if (!cookie) return null;
  const separator = cookie.lastIndexOf(".");
  if (separator < 0) return null;
  const value = cookie.slice(0, separator);
  const signature = cookie.slice(separator + 1);
  if (!(await verify(value, signature))) return null;
  try {
    const session = JSON.parse(bytesToString(base64UrlToBytes(value))) as DiscordSession;
    if (!session.exp || session.exp < Math.floor(Date.now() / 1000)) return null;
    return session;
  } catch {
    return null;
  }
}

export function randomState() {
  return bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}
