import {
  pigeonGetJson,
  pigeonPutJson,
  jsonResponse,
  errorResponse,
} from "../../_lib/pigeon.js";
import { generateMemberCode } from "../../_lib/memberCode.js";
import { toPrivateAccountProfile } from "../../_lib/memberSchema.js";
import {
  MEMBERS_PREFIX,
  getPendingActivationByToken,
  deletePendingActivationByHash,
  findMemberByEmail,
  findMemberByPlate,
  saveEmailIndex,
  savePlateIndex,
} from "../../_lib/memberStore.js";
import { createMemberSession } from "../../_lib/session.js";

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => null);
    const token = String(body?.token || "").trim();
    if (!token) {
      return errorResponse("缺少激活令牌", 400, "TOKEN_REQUIRED");
    }

    const pending = await getPendingActivationByToken(env, token);
    if (!pending) {
      return errorResponse("激活链接无效或已被使用", 404, "INVALID_ACTIVATION_TOKEN");
    }

    const exp = Date.parse(pending.expiresAt || "");
    if (!Number.isFinite(exp) || Date.now() > exp) {
      await deletePendingActivationByHash(env, pending.tokenHash, pending.email, pending.plateNumber);
      return errorResponse("激活链接已超过 24 小时有效期，请重新提交注册", 410, "ACTIVATION_EXPIRED");
    }

    const dupEmail = await findMemberByEmail(env, pending.email);
    if (dupEmail) {
      await deletePendingActivationByHash(env, pending.tokenHash, pending.email, pending.plateNumber);
      return errorResponse("该邮箱已激活注册，请直接登录", 409, "ALREADY_ACTIVATED");
    }

    const dupPlate = await findMemberByPlate(env, pending.plateNumber);
    if (dupPlate) {
      await deletePendingActivationByHash(env, pending.tokenHash, pending.email, pending.plateNumber);
      return errorResponse("该车牌号已被其他会员绑定，无法完成激活", 409, "DUPLICATE_PLATE");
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

    const nowIso = new Date().toISOString();
    const member = {
      memberCode,
      displayName: pending.displayName,
      avatarUrl: pending.avatarUrl,
      avatarSource: pending.avatarSource,
      email: pending.email,
      plateNumber: pending.plateNumber,
      passwordHash: pending.passwordHash,
      passwordSalt: pending.passwordSalt,
      emailVerified: true,
      agreementAccepted: true,
      agreementVersion: pending.agreementVersion,
      createdAt: pending.createdAt || nowIso,
      activatedAt: nowIso,
    };

    // Sequential writes to avoid GitHub branch SHA conflicts in Meea Pigeon
    await pigeonPutJson(env, `${MEMBERS_PREFIX}${memberCode}.json`, member);
    await saveEmailIndex(env, member.email, memberCode);
    await savePlateIndex(env, member.plateNumber, memberCode);
    await deletePendingActivationByHash(env, pending.tokenHash, pending.email, pending.plateNumber);

    const { cookieHeader } = await createMemberSession(env, request, member);

    return jsonResponse(
      {
        activated: true,
        member: toPrivateAccountProfile(member),
      },
      200,
      { "Set-Cookie": cookieHeader }
    );
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "账号激活失败",
      500,
      "ACTIVATE_ERROR"
    );
  }
}
