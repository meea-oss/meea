import {
  pigeonGetJson,
  jsonResponse,
  errorResponse,
} from "../../../_lib/pigeon.js";
import { isValidMemberCode } from "../../../_lib/memberCode.js";
import { toPublicProfile } from "../../../_lib/memberSchema.js";

const MEMBERS_PREFIX = "members/";

export async function onRequestGet({ params, env }) {
  try {
    const code = String(params.code || "").trim().toUpperCase();
    if (!isValidMemberCode(code)) {
      return errorResponse("会员编码格式不正确（需为 8 位大写字母与数字）", 400, "INVALID_CODE");
    }

    const member = await pigeonGetJson(env, `${MEMBERS_PREFIX}${code}.json`);
    if (!member) {
      return errorResponse("未查到该会员编码对应的公开档案", 404, "NOT_FOUND");
    }

    return jsonResponse({
      profile: toPublicProfile(member),
    });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "公开查询失败",
      500,
      "PUBLIC_LOOKUP_ERROR"
    );
  }
}
