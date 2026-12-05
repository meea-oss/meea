import {
  pigeonDelete,
  jsonResponse,
  errorResponse,
} from "../../_lib/pigeon.js";
import { isValidMemberCode } from "../../_lib/memberCode.js";
import { normalizeEmail } from "../../_lib/memberSchema.js";
import {
  MEMBERS_PREFIX,
  deleteEmailIndex,
  deletePlateIndex,
  deleteSession,
} from "../../_lib/memberStore.js";
import { verifyPassword } from "../../_lib/crypto.js";
import { getAuthenticatedMember, buildClearSessionCookie } from "../../_lib/session.js";

/**
 * Deregister a member by 8-char memberCode.
 * Requires an active authenticated session belonging to `:code` AND password verification
 * (or email verification for legacy accounts created before passwords existed).
 */
export async function onRequestDelete({ params, request, env }) {
  try {
    const code = String(params.code || "").trim().toUpperCase();
    if (!isValidMemberCode(code)) {
      return errorResponse("会员编码格式不正确（需为 8 位大写字母与数字）", 400, "INVALID_CODE");
    }

    const auth = await getAuthenticatedMember(env, request);
    if (!auth || auth.member.memberCode !== code) {
      return errorResponse("请先在「个人」页面登录本人账号后再执行注销", 401, "AUTH_REQUIRED");
    }

    const body = await request.json().catch(() => null);
    const existing = auth.member;

    if (existing.passwordHash && existing.passwordSalt) {
      const password = typeof body?.password === "string" ? body.password : "";
      if (!password) {
        return errorResponse("请输入登录密码以确认永久注销", 400, "PASSWORD_REQUIRED");
      }
      const ok = await verifyPassword(password, existing.passwordSalt, existing.passwordHash);
      if (!ok) {
        return errorResponse("登录密码不正确，无法注销", 403, "PASSWORD_MISMATCH");
      }
    } else {
      const email = normalizeEmail(body?.email ?? body?.credential ?? "");
      if (!email || normalizeEmail(existing.email) !== email) {
        return errorResponse("注册邮箱核验不匹配，无法注销", 403, "EMAIL_MISMATCH");
      }
    }

    await pigeonDelete(env, `${MEMBERS_PREFIX}${code}.json`);
    if (existing.email) {
      await deleteEmailIndex(env, existing.email);
    }
    if (existing.plateNumber) {
      await deletePlateIndex(env, existing.plateNumber);
    }
    await deleteSession(env, auth.rawToken);

    return jsonResponse(
      { memberCode: code, deleted: true },
      200,
      { "Set-Cookie": buildClearSessionCookie(request) }
    );
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "注销会员失败",
      500,
      "MEMBER_DELETE_ERROR"
    );
  }
}
