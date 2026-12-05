import { jsonResponse, errorResponse } from "../../_lib/pigeon.js";
import { EMAIL_REGEX, normalizeEmail, toPrivateAccountProfile } from "../../_lib/memberSchema.js";
import {
  findMemberByEmail,
  listActivePendingActivations,
} from "../../_lib/memberStore.js";
import { verifyPassword } from "../../_lib/crypto.js";
import { createMemberSession } from "../../_lib/session.js";

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(body?.email);
    const password = typeof body?.password === "string" ? body.password : "";

    if (!EMAIL_REGEX.test(email)) {
      return errorResponse("请输入有效的电子邮箱地址", 400, "INVALID_EMAIL");
    }

    if (!password) {
      return errorResponse("请输入登录密码", 400, "PASSWORD_REQUIRED");
    }

    const member = await findMemberByEmail(env, email);
    if (!member) {
      const pending = (await listActivePendingActivations(env)).find(
        (p) => normalizeEmail(p.email) === email
      );
      if (pending) {
        return errorResponse(
          "该账号尚未激活，请先前往邮箱点击 24 小时内有效的激活链接",
          403,
          "EMAIL_NOT_ACTIVATED"
        );
      }
      return errorResponse("邮箱或登录密码错误", 401, "INVALID_CREDENTIALS");
    }

    if (!member.passwordHash || !member.passwordSalt) {
      return errorResponse(
        "该历史账号尚未设置密码，请使用「邮箱验证码登录」",
        400,
        "PASSWORD_NOT_SET"
      );
    }

    const ok = await verifyPassword(password, member.passwordSalt, member.passwordHash);
    if (!ok) {
      return errorResponse("邮箱或登录密码错误", 401, "INVALID_CREDENTIALS");
    }

    const { cookieHeader } = await createMemberSession(env, request, member);

    return jsonResponse(
      { member: toPrivateAccountProfile(member) },
      200,
      { "Set-Cookie": cookieHeader }
    );
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "登录失败",
      500,
      "LOGIN_ERROR"
    );
  }
}
