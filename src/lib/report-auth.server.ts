type ReportSession = {
  username: string;
  name: string;
  owner: boolean;
  exp: number;
};

export type ReportEditor = {
  username: string;
  name: string;
  salt: string;
  hash: string;
  permission: "تعديل تقاريره فقط";
};

const SESSION_COOKIE = "report_editor_session";
const encoder = new TextEncoder();

export const BOOTSTRAP_ADMIN: ReportEditor = {
  username: "admin",
  name: "مسؤول التقارير",
  salt: "uPgapzs_92rmEyusFhtB1Q",
  hash: "LM0cqPhFACYfGs0sZxDsNDOXxawbLdpIYBEN90m_CRk",
  permission: "تعديل تقاريره فقط",
};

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

async function sign(value: string) {
  const secret =
    process.env["REPORT_SESSION_SECRET"] ||
    process.env["GOOGLE_SHEETS_API_KEY"] ||
    process.env["LOVABLE_API_KEY"];
  if (!secret) throw new Error("REPORT_SESSION_SECRET is not configured");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return bytesToBase64Url(new Uint8Array(signature));
}

async function verify(value: string, signature: string) {
  const secret =
    process.env["REPORT_SESSION_SECRET"] ||
    process.env["GOOGLE_SHEETS_API_KEY"] ||
    process.env["LOVABLE_API_KEY"];
  if (!secret) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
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
  const match = (request.headers.get("cookie") ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}

export async function createReportSessionCookie(session: Omit<ReportSession, "exp">) {
  const payload: ReportSession = {
    ...session,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
  };
  const value = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await sign(value);
  return `${SESSION_COOKIE}=${encodeURIComponent(`${value}.${signature}`)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 12}; Secure`;
}

export function clearReportSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure`;
}

export async function readReportSession(request: Request): Promise<ReportSession | null> {
  const cookie = getCookie(request, SESSION_COOKIE);
  if (!cookie) return null;
  const separator = cookie.lastIndexOf(".");
  if (separator < 0) return null;
  const value = cookie.slice(0, separator);
  const signature = cookie.slice(separator + 1);
  if (!(await verify(value, signature))) return null;
  try {
    const session = JSON.parse(new TextDecoder().decode(base64UrlToBytes(value))) as ReportSession;
    return session.exp >= Math.floor(Date.now() / 1000) ? session : null;
  } catch {
    return null;
  }
}

export function randomSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return bytesToBase64Url(bytes);
}

export async function hashPassword(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const saltBytes = base64UrlToBytes(salt);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: 100_000, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToBase64Url(new Uint8Array(bits));
}
