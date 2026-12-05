import { pigeonList, pigeonGetJson, pigeonPutJson, pigeonDelete } from "./pigeon.js";
import { isValidMemberCode } from "./memberCode.js";
import { normalizeEmail, normalizePlate } from "./memberSchema.js";
import { sha256Hex } from "./crypto.js";

export const MEMBERS_PREFIX = "members/";
const EMAILS_PREFIX = "emails/";
const PLATES_PREFIX = "plates/";
const ACTIVATIONS_PREFIX = "activations/";
const OTPS_PREFIX = "otps/";
const SESSIONS_PREFIX = "sessions/";

export const ACTIVATION_TTL_MS = 24 * 60 * 60 * 1000;
export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_COOLDOWN_MS = 60 * 1000;
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

async function emailIndexKey(rawEmail) {
  return `${EMAILS_PREFIX}${await sha256Hex(normalizeEmail(rawEmail))}.json`;
}

async function plateIndexKey(rawPlate) {
  return `${PLATES_PREFIX}${await sha256Hex(normalizePlate(rawPlate))}.json`;
}

async function activationKeyByToken(rawToken) {
  return `${ACTIVATIONS_PREFIX}${await sha256Hex(rawToken)}.json`;
}

function activationKeyByHash(tokenHash) {
  return `${ACTIVATIONS_PREFIX}${tokenHash}.json`;
}

async function otpKeyByEmail(rawEmail) {
  return `${OTPS_PREFIX}${await sha256Hex(normalizeEmail(rawEmail))}.json`;
}

async function sessionKeyByToken(rawSessionToken) {
  return `${SESSIONS_PREFIX}${await sha256Hex(rawSessionToken)}.json`;
}

export async function listAllMembers(env) {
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

export async function findMemberByCode(env, rawCode) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!isValidMemberCode(code)) return null;
  return pigeonGetJson(env, `${MEMBERS_PREFIX}${code}.json`);
}

export async function saveEmailIndex(env, rawEmail, memberCode) {
  const email = normalizeEmail(rawEmail);
  if (!email || !memberCode) return;
  const key = await emailIndexKey(email);
  await pigeonPutJson(env, key, { memberCode, updatedAt: new Date().toISOString() });
}

export async function deleteEmailIndex(env, rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!email) return;
  const key = await emailIndexKey(email);
  await pigeonDelete(env, key).catch(() => null);
}

export async function savePlateIndex(env, rawPlate, memberCode) {
  const plate = normalizePlate(rawPlate);
  if (!plate || !memberCode) return;
  const key = await plateIndexKey(plate);
  await pigeonPutJson(env, key, { memberCode, updatedAt: new Date().toISOString() });
}

export async function deletePlateIndex(env, rawPlate) {
  const plate = normalizePlate(rawPlate);
  if (!plate) return;
  const key = await plateIndexKey(plate);
  await pigeonDelete(env, key).catch(() => null);
}

export async function findMemberByEmail(env, rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!email) return null;

  const idxKey = await emailIndexKey(email);
  const idxRecord = await pigeonGetJson(env, idxKey).catch(() => null);
  if (idxRecord?.memberCode && isValidMemberCode(idxRecord.memberCode)) {
    const member = await findMemberByCode(env, idxRecord.memberCode);
    if (member && normalizeEmail(member.email) === email) {
      return member;
    }
  }

  const allMembers = await listAllMembers(env);
  const matched = allMembers.find((m) => normalizeEmail(m.email) === email) || null;
  if (matched) {
    await saveEmailIndex(env, email, matched.memberCode).catch(() => null);
  }
  return matched;
}

export async function findMemberByPlate(env, rawPlate) {
  const plate = normalizePlate(rawPlate);
  if (!plate) return null;

  const idxKey = await plateIndexKey(plate);
  const idxRecord = await pigeonGetJson(env, idxKey).catch(() => null);
  if (idxRecord?.memberCode && isValidMemberCode(idxRecord.memberCode)) {
    const member = await findMemberByCode(env, idxRecord.memberCode);
    if (member && normalizePlate(member.plateNumber) === plate) {
      return member;
    }
  }

  const allMembers = await listAllMembers(env);
  const matched = allMembers.find((m) => normalizePlate(m.plateNumber) === plate) || null;
  if (matched) {
    await savePlateIndex(env, plate, matched.memberCode).catch(() => null);
  }
  return matched;
}

/* ==================== PENDING ACTIVATIONS (24H) ==================== */
export async function listActivePendingActivations(env) {
  const objects = await pigeonList(env, ACTIVATIONS_PREFIX, 100);
  const jsonObjects = objects.filter((obj) => obj.object_key?.endsWith(".json"));
  const now = Date.now();
  const active = [];

  for (const obj of jsonObjects) {
    try {
      const record = await pigeonGetJson(env, obj.object_key);
      if (!record) continue;
      const exp = Date.parse(record.expiresAt || "");
      if (!Number.isFinite(exp) || now > exp) {
        await pigeonDelete(env, obj.object_key).catch(() => null);
        continue;
      }
      active.push(record);
    } catch {
      // Ignore transient read failures
    }
  }

  return active;
}

export async function savePendingActivation(env, rawToken, record) {
  const tokenHash = await sha256Hex(rawToken);
  const key = activationKeyByHash(tokenHash);
  const payload = { ...record, tokenHash };
  await pigeonPutJson(env, key, payload);
  return payload;
}

export async function getPendingActivationByToken(env, rawToken) {
  const clean = String(rawToken || "").trim();
  if (!clean || clean.length < 16) return null;
  const key = await activationKeyByToken(clean);
  return pigeonGetJson(env, key);
}

export async function deletePendingActivationByHash(env, tokenHash) {
  if (!tokenHash) return;
  await pigeonDelete(env, activationKeyByHash(tokenHash)).catch(() => null);
}

/* ==================== LOGIN OTPS (10 MIN) ==================== */
export async function getLoginOtp(env, rawEmail) {
  const key = await otpKeyByEmail(rawEmail);
  return pigeonGetJson(env, key);
}

export async function saveLoginOtp(env, rawEmail, record) {
  const key = await otpKeyByEmail(rawEmail);
  await pigeonPutJson(env, key, record);
}

export async function deleteLoginOtp(env, rawEmail) {
  const key = await otpKeyByEmail(rawEmail);
  await pigeonDelete(env, key).catch(() => null);
}

/* ==================== SESSIONS (30 DAYS, STORED IN PIGEON) ==================== */
export async function saveSession(env, rawSessionToken, record) {
  const key = await sessionKeyByToken(rawSessionToken);
  await pigeonPutJson(env, key, record);
}

export async function getSession(env, rawSessionToken) {
  const clean = String(rawSessionToken || "").trim();
  if (!clean || clean.length < 16) return null;
  const key = await sessionKeyByToken(clean);
  const record = await pigeonGetJson(env, key);
  if (!record) return null;

  const exp = Date.parse(record.expiresAt || "");
  if (!Number.isFinite(exp) || Date.now() > exp) {
    await pigeonDelete(env, key).catch(() => null);
    return null;
  }
  return record;
}

export async function deleteSession(env, rawSessionToken) {
  const clean = String(rawSessionToken || "").trim();
  if (!clean) return;
  const key = await sessionKeyByToken(clean);
  await pigeonDelete(env, key).catch(() => null);
}
