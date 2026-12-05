/**
 * Member schema helpers, public avatar allowlist, and public projection.
 * To expose additional fields publicly in the future, extend `PUBLIC_FIELD_KEYS`
 * and `toPublicProfile()`.
 */

export const AGREEMENT_VERSION = "2026-v2";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PLATE_REGEX = /^[\u4e00-\u9fa5A-Z0-9·-]{5,12}$/;

const ALLOWED_DICEBEAR_STYLES = new Set([
  "shapes",
  "identicon",
  "bottts-neutral",
  "thumbs",
  "rings",
  "glass",
]);

export function normalizeEmail(raw) {
  return String(raw || "").trim().toLowerCase();
}

export function normalizePlate(raw) {
  return String(raw || "")
    .trim()
    .replace(/\s+/g, "")
    .toUpperCase();
}

export function normalizeDisplayName(raw) {
  return String(raw || "").trim().replace(/\s+/g, " ");
}

/**
 * Validates that an avatar URL comes strictly from an approved public avatar provider.
 * File uploads and arbitrary external image URLs are not permitted.
 */
export function validatePublicAvatarUrl(rawUrl) {
  const input = String(rawUrl || "").trim();
  if (!input) {
    return { valid: false, message: "请选择一个公开头像" };
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return { valid: false, message: "公开头像地址格式无效" };
  }

  if (parsed.protocol !== "https:") {
    return { valid: false, message: "公开头像必须使用 HTTPS 地址" };
  }

  // 1. DiceBear public SVG avatars: https://api.dicebear.com/9.x/<style>/svg?seed=<seed>
  if (parsed.hostname === "api.dicebear.com") {
    const match = parsed.pathname.match(/^\/9\.x\/([a-z-]+)\/svg$/);
    const seed = parsed.searchParams.get("seed") || "";
    if (
      match &&
      ALLOWED_DICEBEAR_STYLES.has(match[1]) &&
      /^[a-zA-Z0-9_-]{1,48}$/.test(seed)
    ) {
      return {
        valid: true,
        url: `https://api.dicebear.com/9.x/${match[1]}/svg?seed=${encodeURIComponent(seed)}`,
        source: "dicebear",
      };
    }
    return { valid: false, message: "不支持的 DiceBear 头像参数" };
  }

  // 2. GitHub public profile avatars: https://github.com/<username>.png
  if (parsed.hostname === "github.com") {
    const match = parsed.pathname.match(/^\/([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?)\.png$/);
    if (match) {
      return {
        valid: true,
        url: `https://github.com/${match[1]}.png`,
        source: "github",
      };
    }
    return { valid: false, message: "GitHub 公开头像格式无效" };
  }

  return {
    valid: false,
    message: "仅支持使用系统提供的公开头像或 GitHub 公开头像，不支持上传图片",
  };
}

/**
 * Projects a stored member record to its publicly visible subset.
 * Private fields (email, plateNumber) are intentionally excluded.
 */
export function toPublicProfile(member) {
  return {
    memberCode: member.memberCode,
    displayName: member.displayName || "联盟成员",
    avatarUrl: member.avatarUrl || "",
    avatarSource: member.avatarSource || "dicebear",
    agreementVersion: member.agreementVersion || AGREEMENT_VERSION,
    publicFields: ["memberCode", "displayName", "avatarUrl"],
  };
}
