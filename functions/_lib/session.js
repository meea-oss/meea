import { randomToken } from "./crypto.js";
import {
  SESSION_TTL_MS,
  saveSession,
  getSession,
  deleteSession,
  findMemberByCode,
} from "./memberStore.js";

export const SESSION_COOKIE_NAME = "meea_session";

export function parseCookies(request) {
  const header = request.headers.get("Cookie") || "";
  const out = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (name) {
      try {
        out[name] = decodeURIComponent(val);
      } catch {
        out[name] = val;
      }
    }
  }
  return out;
}

export function buildSessionCookie(request, rawToken, maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000)) {
  const isHttps = new URL(request.url).protocol === "https:";
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

export function buildClearSessionCookie(request) {
  const isHttps = new URL(request.url).protocol === "https:";
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

export async function createMemberSession(env, request, member) {
  const rawToken = randomToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();

  await saveSession(env, rawToken, {
    memberCode: member.memberCode,
    email: member.email,
    createdAt: now.toISOString(),
    expiresAt,
  });

  return {
    rawToken,
    cookieHeader: buildSessionCookie(request, rawToken),
  };
}

export async function getAuthenticatedMember(env, request) {
  const cookies = parseCookies(request);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const session = await getSession(env, rawToken);
  if (!session?.memberCode) return null;

  const member = await findMemberByCode(env, session.memberCode);
  if (!member) {
    await deleteSession(env, rawToken);
    return null;
  }

  return { rawToken, session, member };
}
