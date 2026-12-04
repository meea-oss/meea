import {
  pigeonList,
  pigeonGetJson,
  pigeonPutJson,
  jsonResponse,
  errorResponse,
} from "../../_lib/pigeon.js";
import { generateMemberCode } from "../../_lib/memberCode.js";
import {
  AGREEMENT_VERSION,
  EMAIL_REGEX,
  PLATE_REGEX,
  normalizeEmail,
  normalizePlate,
  normalizeDisplayName,
  validatePublicAvatarUrl,
  toPublicProfile,
} from "../../_lib/memberSchema.js";

const MEMBERS_PREFIX = "members/";

async function listAllMembers(env) {
  const objects = await pigeonList(env, MEMBERS_PREFIX, 100);
  const jsonObjects = objects.filter((obj) => obj.object_key?.endsWith(".json"));
  const items = await Promise.all(
    jsonObjects.map(async (obj) => {
      try {
        return await pigeonGetJson(env, obj.object_key);
      } catch {
        return null;
      }
    })
  );
  return items.filter(Boolean);
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("请求格式错误", 400, "INVALID_JSON");
    }

    if (body.agreementAccepted !== true) {
      return errorResponse("请先阅读并同意《移动电子眼联盟加入协议》", 400, "AGREEMENT_REQUIRED");
    }

    const displayName = normalizeDisplayName(body.displayName);
    const email = normalizeEmail(body.email);
    const plateNumber = normalizePlate(body.plateNumber);

    if (!displayName || displayName.length > 32) {
      return errorResponse("请输入 1–32 个字符的会员名", 400, "INVALID_DISPLAY_NAME");
    }

    if (!EMAIL_REGEX.test(email)) {
      return errorResponse("请输入有效的电子邮箱地址", 400, "INVALID_EMAIL");
    }

    if (!PLATE_REGEX.test(plateNumber)) {
      return errorResponse("请输入有效的车牌号（例如 京A88888 或 沪AD12345）", 400, "INVALID_PLATE");
    }

    const avatarCheck = validatePublicAvatarUrl(body.avatarUrl);
    if (!avatarCheck.valid) {
      return errorResponse(avatarCheck.message, 400, "INVALID_AVATAR");
    }

    const existingMembers = await listAllMembers(env);
    const dupEmail = existingMembers.find((m) => (m.email || "").toLowerCase() === email);
    if (dupEmail) {
      return errorResponse("该邮箱已注册会员，如需重新注册请先注销原会员", 409, "DUPLICATE_EMAIL");
    }

    const dupPlate = existingMembers.find(
      (m) => (m.plateNumber || "").toUpperCase() === plateNumber
    );
    if (dupPlate) {
      return errorResponse("该车牌号已注册会员，如需重新注册请先注销原会员", 409, "DUPLICATE_PLATE");
    }

    let memberCode = "";
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateMemberCode();
      const collision = await pigeonGetJson(env, `${MEMBERS_PREFIX}${candidate}.json`);
      if (!collision) {
        memberCode = candidate;
        break;
      }
    }

    if (!memberCode) {
      return errorResponse("会员编码生成冲突，请稍后重试", 503, "CODE_COLLISION");
    }

    const now = new Date().toISOString();
    const member = {
      memberCode,
      displayName,
      avatarUrl: avatarCheck.url,
      avatarSource: avatarCheck.source,
      email,
      plateNumber,
      agreementAccepted: true,
      agreementVersion: AGREEMENT_VERSION,
      createdAt: now,
    };

    await pigeonPutJson(env, `${MEMBERS_PREFIX}${memberCode}.json`, member);

    return jsonResponse(
      {
        member: {
          ...toPublicProfile(member),
          email: member.email,
          plateNumber: member.plateNumber,
          createdAt: member.createdAt,
        },
      },
      201
    );
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "会员注册失败",
      500,
      "MEMBERS_REGISTER_ERROR"
    );
  }
}
