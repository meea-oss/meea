import {
  jsonResponse,
  errorResponse,
} from "../../_lib/pigeon.js";
import {
  AGREEMENT_VERSION,
  EMAIL_REGEX,
  PLATE_REGEX,
  normalizeEmail,
  normalizePlate,
  normalizeDisplayName,
  validatePassword,
  validatePublicAvatarUrl,
} from "../../_lib/memberSchema.js";
import {
  ACTIVATION_TTL_MS,
  findMemberByEmail,
  findMemberByPlate,
  listActivePendingActivations,
  savePendingActivation,
  deletePendingActivationByHash,
} from "../../_lib/memberStore.js";
import { hashPassword, randomToken } from "../../_lib/crypto.js";
import { isMailerConfigured, sendMail, buildActivationEmailHtml } from "../../_lib/mailer.js";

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

    const pwCheck = validatePassword(body.password);
    if (!pwCheck.valid) {
      return errorResponse(pwCheck.message, 400, "INVALID_PASSWORD");
    }

    if (!PLATE_REGEX.test(plateNumber)) {
      return errorResponse("请输入有效的车牌号（例如 京A88888 或 沪AD12345）", 400, "INVALID_PLATE");
    }

    const avatarCheck = validatePublicAvatarUrl(body.avatarUrl);
    if (!avatarCheck.valid) {
      return errorResponse(avatarCheck.message, 400, "INVALID_AVATAR");
    }

    if (!isMailerConfigured(env)) {
      return errorResponse(
        "邮件发信服务尚未配置（请先设置 SMTP_HOST、SMTP_USER 与 SMTP_PASS）",
        503,
        "MAIL_NOT_CONFIGURED"
      );
    }

    // 1. Check active members
    const existingByEmail = await findMemberByEmail(env, email);
    if (existingByEmail) {
      return errorResponse("该邮箱已激活注册会员，请直接登录或先注销原账号", 409, "DUPLICATE_EMAIL");
    }

    const existingByPlate = await findMemberByPlate(env, plateNumber);
    if (existingByPlate) {
      return errorResponse("该车牌号已注册会员，如需重新注册请先注销原会员", 409, "DUPLICATE_PLATE");
    }

    // 2. Check non-expired pending activations
    const activePending = await listActivePendingActivations(env);
    const pendingByEmail = activePending.find((p) => normalizeEmail(p.email) === email);
    if (pendingByEmail) {
      return errorResponse(
        "该邮箱已提交注册待激活，请前往邮箱点击激活链接（24 小时内有效）",
        409,
        "PENDING_EMAIL_EXISTS"
      );
    }

    const pendingByPlate = activePending.find((p) => normalizePlate(p.plateNumber) === plateNumber);
    if (pendingByPlate) {
      return errorResponse(
        "该车牌号当前已有待激活的注册申请，请等待激活或 24 小时过期后再试",
        409,
        "PENDING_PLATE_EXISTS"
      );
    }

    // 3. Persist pending registration (24-hour TTL) in Pigeon
    const { salt, hash } = await hashPassword(pwCheck.password);
    const rawToken = randomToken(32);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ACTIVATION_TTL_MS).toISOString();

    const savedPending = await savePendingActivation(env, rawToken, {
      displayName,
      avatarUrl: avatarCheck.url,
      avatarSource: avatarCheck.source,
      email,
      plateNumber,
      passwordHash: hash,
      passwordSalt: salt,
      agreementAccepted: true,
      agreementVersion: AGREEMENT_VERSION,
      createdAt: now.toISOString(),
      expiresAt,
      lastSentAt: now.toISOString(),
    });

    // 4. Send 24-hour activation link email
    const origin = new URL(request.url).origin;
    const activateUrl = `${origin}/?activate=${encodeURIComponent(rawToken)}`;

    try {
      await sendMail(env, {
        to: email,
        subject: "请激活您的移动电子眼联盟（Meea）账号",
        html: buildActivationEmailHtml({ displayName, activateUrl }),
      });
    } catch (mailErr) {
      // Roll back pending entry so user isn't blocked from retrying if SMTP fails
      await deletePendingActivationByHash(env, savedPending.tokenHash);
      throw new Error(
        mailErr instanceof Error ? `激活邮件发送失败：${mailErr.message}` : "激活邮件发送失败"
      );
    }

    return jsonResponse(
      {
        pending: true,
        email,
        expiresAt,
        message: "注册申请已提交，激活链接已发送至您的邮箱，请在 24 小时内点击激活",
      },
      201
    );
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "提交注册失败",
      500,
      "MEMBERS_REGISTER_ERROR"
    );
  }
}
