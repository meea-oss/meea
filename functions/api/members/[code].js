import {
  pigeonGetJson,
  pigeonDelete,
  jsonResponse,
  errorResponse,
} from "../../_lib/pigeon.js";
import { isValidMemberCode } from "../../_lib/memberCode.js";
import { normalizeEmail, normalizePlate } from "../../_lib/memberSchema.js";

const MEMBERS_PREFIX = "members/";

/**
 * Deregister a member by 8-char memberCode.
 * Requires matching email or plateNumber to prevent unauthorized cancellation
 * using a publicly visible memberCode.
 */
export async function onRequestDelete({ params, request, env }) {
  try {
    const code = String(params.code || "").trim().toUpperCase();
    if (!isValidMemberCode(code)) {
      return errorResponse("会员编码格式不正确（需为 8 位大写字母与数字）", 400, "INVALID_CODE");
    }

    const body = await request.json().catch(() => null);
    const credential = String(body?.credential || "").trim();
    if (!credential) {
      return errorResponse("注销需核验注册邮箱或车牌号", 400, "CREDENTIAL_REQUIRED");
    }

    const existing = await pigeonGetJson(env, `${MEMBERS_PREFIX}${code}.json`);
    if (!existing) {
      return errorResponse("会员不存在或已注销", 404, "NOT_FOUND");
    }

    const credEmail = normalizeEmail(credential);
    const credPlate = normalizePlate(credential);
    const emailMatches = (existing.email || "").toLowerCase() === credEmail;
    const plateMatches = (existing.plateNumber || "").toUpperCase() === credPlate;

    if (!emailMatches && !plateMatches) {
      return errorResponse("核验信息与该会员编码不匹配，无法注销", 403, "CREDENTIAL_MISMATCH");
    }

    await pigeonDelete(env, `${MEMBERS_PREFIX}${code}.json`);
    return jsonResponse({ memberCode: code, deleted: true });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "注销会员失败",
      500,
      "MEMBER_DELETE_ERROR"
    );
  }
}
