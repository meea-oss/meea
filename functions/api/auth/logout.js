import { jsonResponse, errorResponse } from "../../_lib/pigeon.js";
import { deleteSession } from "../../_lib/memberStore.js";
import {
  SESSION_COOKIE_NAME,
  parseCookies,
  buildClearSessionCookie,
} from "../../_lib/session.js";

export async function onRequestPost({ request, env }) {
  try {
    const cookies = parseCookies(request);
    const rawToken = cookies[SESSION_COOKIE_NAME];
    if (rawToken) {
      await deleteSession(env, rawToken);
    }
    return jsonResponse(
      { loggedOut: true },
      200,
      { "Set-Cookie": buildClearSessionCookie(request) }
    );
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "退出登录失败",
      500,
      "LOGOUT_ERROR"
    );
  }
}
