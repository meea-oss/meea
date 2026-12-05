import { jsonResponse, errorResponse } from "../../_lib/pigeon.js";
import { EMAIL_REGEX, normalizeEmail } from "../../_lib/memberSchema.js";
import {
  OTP_TTL_MS,
  OTP_COOLDOWN_MS,
  findMemberByEmail,
  listActivePendingActivations,
  getLoginOtp,
  saveLoginOtp,
  deleteLoginOtp,
} from "../../_lib/memberStore.js";
import { randomOtp6, sha256Hex } from "../../_lib/crypto.js";
import { isMailerConfigured, sendMail, buildLoginOtpEmailHtml } from "../../_lib/mailer.js";

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(body?.email);

    if (!EMAIL_REGEX.test(email)) {
      return errorResponse("请输入有效的电子邮箱地址", 400, "INVALID_EMAIL");
    }

    if (!isMailerConfigured(env)) {
      return errorResponse(
        "邮件发信服务尚未配置（请先设置 SMTP_HOST、SMTP_USER 与 SMTP_PASS）",
        503,
        "MAIL_NOT_CONFIGURED"
      );
    }

    const member = await findMemberByEmail(env, email);
    if (!member) {
      const pending = (await listActivePendingActivations(env)).find(
        (p) => normalizeEmail(p.email) === email
      );
      if (pending) {
        return errorResponse(
          "该账号尚未激活，请先前往邮箱点击激活链接完成激活",
          403,
          "EMAIL_NOT_ACTIVATED"
        );
      }
      return errorResponse("该邮箱尚未注册或尚未激活", 404, "NOT_FOUND");
    }

    const existingOtp = await getLoginOtp(env, email);
    if (existingOtp?.lastSentAt) {
      const elapsed = Date.now() - Date.parse(existingOtp.lastSentAt);
      if (Number.isFinite(elapsed) && elapsed < OTP_COOLDOWN_MS) {
        const waitSec = Math.ceil((OTP_COOLDOWN_MS - elapsed) / 1000);
        return errorResponse(`发送过于频繁，请 ${waitSec} 秒后再试`, 429, "RATE_LIMITED");
      }
    }

    const code = randomOtp6();
    const codeHash = await sha256Hex(`${email}:${code}`);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + OTP_TTL_MS).toISOString();

    await saveLoginOtp(env, email, {
      codeHash,
      email,
      expiresAt,
      attempts: 0,
      lastSentAt: now.toISOString(),
    });

    try {
      await sendMail(env, {
        to: email,
        subject: `您的 Meea 登录验证码：${code}`,
        html: buildLoginOtpEmailHtml({ displayName: member.displayName, code }),
      });
    } catch (mailErr) {
      await deleteLoginOtp(env, email);
      throw new Error(
        mailErr instanceof Error ? `验证码发送失败：${mailErr.message}` : "验证码发送失败"
      );
    }

    return jsonResponse({
      sent: true,
      email,
      cooldownSeconds: 60,
      expiresAt,
    });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "发送验证码失败",
      500,
      "SEND_CODE_ERROR"
    );
  }
}
