import { jsonResponse, errorResponse } from "../../_lib/pigeon.js";
import { isValidMemberCode } from "../../_lib/memberCode.js";
import { PLATE_REGEX, normalizePlate, toPublicProfile } from "../../_lib/memberSchema.js";
import { findMemberByCode, findMemberByPlate } from "../../_lib/memberStore.js";

/**
 * Unified public lookup endpoint: supports 8-char memberCode OR license plate.
 * Query params:
 *   - q: memberCode or plateNumber (also accepts explicit `code` or `plate`)
 *   - type: "auto" (default) | "code" | "plate"
 */
export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const explicitPlate = url.searchParams.get("plate");
    const explicitCode = url.searchParams.get("code");
    const typeParam = String(url.searchParams.get("type") || "auto").trim().toLowerCase();
    const rawQuery = String(
      explicitPlate ?? explicitCode ?? url.searchParams.get("q") ?? ""
    ).trim();

    if (!rawQuery) {
      return errorResponse("请输入 8 位会员编码或车牌号", 400, "QUERY_REQUIRED");
    }

    let mode = typeParam;
    if (explicitPlate !== null) mode = "plate";
    else if (explicitCode !== null) mode = "code";

    const upperCode = rawQuery.toUpperCase();
    const normalizedPlate = normalizePlate(rawQuery);

    if (mode === "code") {
      if (!isValidMemberCode(upperCode)) {
        return errorResponse("会员编码格式不正确（需为 8 位大写字母与数字）", 400, "INVALID_CODE");
      }
      const member = await findMemberByCode(env, upperCode);
      if (!member) {
        return errorResponse("未查到该会员编码对应的公开档案", 404, "NOT_FOUND");
      }
      return jsonResponse({ profile: toPublicProfile(member), matchedBy: "code" });
    }

    if (mode === "plate") {
      if (!PLATE_REGEX.test(normalizedPlate)) {
        return errorResponse("车牌号格式不正确（例如 京A88888 或 沪AD12345）", 400, "INVALID_PLATE");
      }
      const member = await findMemberByPlate(env, normalizedPlate);
      if (!member) {
        return errorResponse("未查到该车牌号关联的联盟会员", 404, "NOT_FOUND");
      }
      return jsonResponse({ profile: toPublicProfile(member), matchedBy: "plate" });
    }

    // Auto detection:
    // If input contains Chinese characters or plate separators ('·', '-'), treat as plate.
    // Else if exact 8-char Base36 code, look up by memberCode first.
    // Else if it matches PLATE_REGEX, look up by plate.
    const looksLikeChinesePlate = /[\u4e00-\u9fa5·-]/.test(normalizedPlate);
    if (looksLikeChinesePlate) {
      if (!PLATE_REGEX.test(normalizedPlate)) {
        return errorResponse("车牌号格式不正确（例如 京A88888 或 沪AD12345）", 400, "INVALID_PLATE");
      }
      const member = await findMemberByPlate(env, normalizedPlate);
      if (!member) {
        return errorResponse("未查到该车牌号关联的联盟会员", 404, "NOT_FOUND");
      }
      return jsonResponse({ profile: toPublicProfile(member), matchedBy: "plate" });
    }

    if (isValidMemberCode(upperCode)) {
      const member = await findMemberByCode(env, upperCode);
      if (!member) {
        return errorResponse("未查到该会员编码对应的公开档案", 404, "NOT_FOUND");
      }
      return jsonResponse({ profile: toPublicProfile(member), matchedBy: "code" });
    }

    if (PLATE_REGEX.test(normalizedPlate)) {
      const member = await findMemberByPlate(env, normalizedPlate);
      if (!member) {
        return errorResponse("未查到该车牌号关联的联盟会员", 404, "NOT_FOUND");
      }
      return jsonResponse({ profile: toPublicProfile(member), matchedBy: "plate" });
    }

    return errorResponse("请输入正确的 8 位会员编码或完整车牌号", 400, "INVALID_QUERY");
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "公开查询失败",
      500,
      "PUBLIC_LOOKUP_ERROR"
    );
  }
}
