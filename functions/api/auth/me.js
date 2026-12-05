import { jsonResponse, errorResponse } from "../../_lib/pigeon.js";
import { toPrivateAccountProfile } from "../../_lib/memberSchema.js";
import {
  SESSION_COOKIE_NAME,
  parseCookies,
  getAuthenticatedMember,
  buildClearSessionCookie,
} from "../../_lib/session.js";

export async function onRequestGet({ request, env }) {
  try {
    const auth = await getAuthenticatedMember(env, request);
    if (!auth) {
      const hasCookie = Boolean(parseCookies(request)[SESSION_COOKIE_NAME]);
      const extraHeaders = hasCookie ? { "Set-Cookie": buildClearSessionCookie(request) } : {};
      return jsonResponse({ authenticated: false, member: null }, 200, extraHeaders);
    }

    return jsonResponse({
      authenticated: true,
      member: toPrivateAccountProfile(auth.member),
    });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "获取登录状态失败",
      500,
      "AUTH_ME_ERROR"
    );
  }
}
