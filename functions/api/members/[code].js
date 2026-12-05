import {
  pigeonGetJson,
  pigeonDelete,
  jsonResponse,
  errorResponse,
} from "../../_lib/pigeon.js";
import { isValidMemberCode } from "../../_lib/memberCode.js";
import { EMAIL_REGEX, normalizeEmail } from "../../_lib/memberSchema.js";
import { MEMBERS_PREFIX, deletePlateIndex } from "../../_lib/memberStore.js";

/**
 * Deregister a member by 8-char memberCode.
 * Because license plates can now be queried publicly to resolve memberCode,
 * cancellation strictly requires matching the registered email address.
 */
export async function onRequestDelete({ params, request, env }) {
  try {
    const code = String(params.code || "").trim().toUpperCase();
    if (!isValidMemberCode(code)) {
      return errorResponse("会员编码格式不正确（需为 8 位大写字母与数字）", 400, "INVALID_CODE");
    }

    const body = await request.json().catch(() => null);
    const rawEmail = String(body?.email ?? body?.credential ?? "").trim();
    if (!rawEmail) {
      return errorResponse("注销需核验注册电子邮箱", 400, "EMAIL_REQUIRED");
    }

    const email = normalizeEmail(rawEmail);
    if (!EMAIL_REGEX.test(email)) {
      return errorResponse(
        "请输入注册时填写的电子邮箱进行核验（不支持仅凭车牌号注销）",
        400,
        "INVALID_EMAIL"
      );
    }

    const existing = await pigeonGetJson(env, `${MEMBERS_PREFIX}${code}.json`);
    if (!existing) {
      return errorResponse("会员不存在或已注销", 404, "NOT_FOUND");
    }

    if ((existing.email || "").toLowerCase() !== email) {
      return errorResponse("注册邮箱与该会员编码不匹配，无法注销", 403, "EMAIL_MISMATCH");
    }

    await pigeonDelete(env, `${MEMBERS_PREFIX}${code}.json`);
    if (existing.plateNumber) {
      await deletePlateIndex(env, existing.plateNumber);
    }

    return jsonResponse({ memberCode: code, deleted: true });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "注销会员失败",
      500,
      "MEMBER_DELETE_ERROR"
    );
  }
}
