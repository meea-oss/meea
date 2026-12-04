import {
  pigeonGetJson,
  pigeonDelete,
  jsonResponse,
  errorResponse,
} from "../../_lib/pigeon.js";
import { isValidMemberCode } from "../../_lib/memberCode.js";

const MEMBERS_PREFIX = "members/";

export async function onRequestGet({ params, env }) {
  try {
    const code = String(params.code || "").trim().toUpperCase();
    if (!isValidMemberCode(code)) {
      return errorResponse("会员码格式不正确（需为 8 位大写字母与数字）", 400, "INVALID_CODE");
    }

    const member = await pigeonGetJson(env, `${MEMBERS_PREFIX}${code}.json`);
    if (!member) {
      return errorResponse("未找到该会员记录", 404, "NOT_FOUND");
    }

    return jsonResponse({ member });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "查询会员失败",
      500,
      "MEMBER_GET_ERROR"
    );
  }
}

export async function onRequestDelete({ params, env }) {
  try {
    const code = String(params.code || "").trim().toUpperCase();
    if (!isValidMemberCode(code)) {
      return errorResponse("会员码格式不正确（需为 8 位大写字母与数字）", 400, "INVALID_CODE");
    }

    const existing = await pigeonGetJson(env, `${MEMBERS_PREFIX}${code}.json`);
    if (!existing) {
      return errorResponse("会员不存在或已注销", 404, "NOT_FOUND");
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
