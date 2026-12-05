import { jsonResponse, errorResponse } from "../../_lib/pigeon.js";
import {
  EMAIL_REGEX,
  OTP_REGEX,
  normalizeEmail,
  toPrivateAccountProfile,
} from "../../_lib/memberSchema.js";
import {
  findMemberByEmail,
  getLoginOtp,
  saveLoginOtp,
  deleteLoginOtp,
} from "../../_lib/memberStore.js";
import { sha256Hex, timingSafeEqualHex } from "../../_lib/crypto.js";
import { createMemberSession } from "../../_lib/session.js";

const MAX_OTP_ATTEMPTS = 5;

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(body?.email);
    const code = String(body?.code || "").trim();

    if (!EMAIL_REGEX.test(email)) {
      return errorResponse("请输入有效的电子邮箱地址", 400, "INVALID_EMAIL");
    }

    if (!OTP_REGEX.test(code)) {
      return errorResponse("请输入 6 位数字验证码", 400, "INVALID_OTP_FORMAT");
    }

    const otpRecord = await getLoginOtp(env, email);
    if (!otpRecord) {
      return errorResponse("验证码不存在或已失效，请重新获取", 401, "OTP_NOT_FOUND");
    }

    const exp = Date.parse(otpRecord.expiresAt || "");
    if (!Number.isFinite(exp) || Date.now() > exp) {
      await deleteLoginOtp(env, email);
      return errorResponse("验证码已过期，请重新获取", 401, "OTP_EXPIRED");
    }

    const candidateHash = await sha256Hex(`${email}:${code}`);
    if (!timingSafeEqualHex(candidateHash, otpRecord.codeHash)) {
      const nextAttempts = Number(otpRecord.attempts || 0) + 1;
      if (nextAttempts >= MAX_OTP_ATTEMPTS) {
        await deleteLoginOtp(env, email);
        return errorResponse("验证码连续错误次数过多，请重新获取", 401, "OTP_MAX_ATTEMPTS");
      }
      await saveLoginOtp(env, email, { ...otpRecord, attempts: nextAttempts });
      return errorResponse("验证码不正确，请检查后重试", 401, "INVALID_OTP");
    }

    await deleteLoginOtp(env, email);

    const member = await findMemberByEmail(env, email);
    if (!member) {
      return errorResponse("该邮箱尚未注册或尚未激活", 404, "NOT_FOUND");
    }

    const { cookieHeader } = await createMemberSession(env, request, member);

    return jsonResponse(
      { member: toPrivateAccountProfile(member) },
      200,
      { "Set-Cookie": cookieHeader }
    );
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "验证码登录失败",
      500,
      "LOGIN_CODE_ERROR"
    );
  }
}
