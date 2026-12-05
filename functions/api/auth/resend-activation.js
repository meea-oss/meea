import { jsonResponse, errorResponse } from "../../_lib/pigeon.js";
import { EMAIL_REGEX, normalizeEmail } from "../../_lib/memberSchema.js";
import {
  OTP_COOLDOWN_MS,
  findMemberByEmail,
  listActivePendingActivations,
  savePendingActivation,
  deletePendingActivationByHash,
} from "../../_lib/memberStore.js";
import { randomToken } from "../../_lib/crypto.js";
import { isMailerConfigured, sendMail, buildActivationEmailHtml } from "../../_lib/mailer.js";

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(body?.email);
    if (!EMAIL_REGEX.test(email)) {
      return errorResponse("请输入有效的电子邮箱地址", 400, "INVALID_EMAIL");
    }

    if (!isMailerConfigured(env)) {
      return errorResponse("邮件发信服务尚未配置", 503, "MAIL_NOT_CONFIGURED");
    }

    const activeMember = await findMemberByEmail(env, email);
    if (activeMember) {
      return errorResponse("该账号已完成激活，请直接登录", 409, "ALREADY_ACTIVATED");
    }

    const activePending = await listActivePendingActivations(env);
    const pending = activePending.find((p) => normalizeEmail(p.email) === email);
    if (!pending) {
      return errorResponse(
        "未找到待激活的注册记录（或已超过 24 小时有效期），请重新提交注册",
        404,
        "PENDING_NOT_FOUND"
      );
    }

    const lastSentMs = Date.parse(pending.lastSentAt || pending.createdAt || "");
    if (Number.isFinite(lastSentMs) && Date.now() - lastSentMs < OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - lastSentMs)) / 1000);
      return errorResponse(`发送过于频繁，请 ${waitSec} 秒后再试`, 429, "RATE_LIMITED");
    }

    const rawToken = randomToken(32);
    const nowIso = new Date().toISOString();
    const { tokenHash: oldTokenHash, ...rest } = pending;

    const newPending = await savePendingActivation(env, rawToken, {
      ...rest,
      lastSentAt: nowIso,
    });

    const origin = new URL(request.url).origin;
    const activateUrl = `${origin}/?activate=${encodeURIComponent(rawToken)}`;

    try {
      await sendMail(env, {
        to: email,
        subject: "请激活您的移动电子眼联盟（Meea）账号",
        html: buildActivationEmailHtml({ displayName: pending.displayName, activateUrl }),
      });
    } catch (mailErr) {
      await deletePendingActivationByHash(env, newPending.tokenHash);
      throw new Error(
        mailErr instanceof Error ? `激活邮件发送失败：${mailErr.message}` : "激活邮件发送失败"
      );
    }

    await deletePendingActivationByHash(env, oldTokenHash);

    return jsonResponse({
      sent: true,
      email,
      expiresAt: pending.expiresAt,
      cooldownSeconds: 60,
    });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "重发激活邮件失败",
      500,
      "RESEND_ACTIVATION_ERROR"
    );
  }
}
