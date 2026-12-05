import { jsonResponse, errorResponse } from "../../../_lib/pigeon.js";
import { PLATE_REGEX, normalizePlate, toPublicProfile } from "../../../_lib/memberSchema.js";
import { findMemberByPlate } from "../../../_lib/memberStore.js";

/**
 * Public lookup by license plate number:
 * GET /api/public/members/by-plate?plate=京A88888
 * Returns public profile (including memberCode, displayName, avatarUrl). Never exposes email.
 */
export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const plate = normalizePlate(url.searchParams.get("plate"));

    if (!PLATE_REGEX.test(plate)) {
      return errorResponse("请输入有效的车牌号（例如 京A88888 或 沪AD12345）", 400, "INVALID_PLATE");
    }

    const member = await findMemberByPlate(env, plate);
    if (!member) {
      return errorResponse("未查到该车牌号关联的联盟会员", 404, "NOT_FOUND");
    }

    return jsonResponse({
      profile: toPublicProfile(member),
      matchedBy: "plate",
    });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "按车牌查询失败",
      500,
      "PUBLIC_PLATE_LOOKUP_ERROR"
    );
  }
}
