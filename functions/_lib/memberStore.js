import { pigeonGetJson, pigeonPutJson, pigeonDelete } from "./pigeon.js";
import { isValidMemberCode } from "./memberCode.js";
import { normalizeEmail, normalizePlate } from "./memberSchema.js";
import { sha256Hex } from "./crypto.js";

export const MEMBERS_PREFIX = "members/";
const EMAILS_PREFIX = "emails/";
const PLATES_PREFIX = "plates/";
const ACTIVATIONS_PREFIX = "activations/";
const PENDING_EMAILS_PREFIX = "pending-emails/";
const PENDING_PLATES_PREFIX = "pending-plates/";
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

async function pendingEmailIndexKey(rawEmail) {
  return `${PENDING_EMAILS_PREFIX}${await sha256Hex(normalizeEmail(rawEmail))}.json`;
}

async function pendingPlateIndexKey(rawPlate) {
  return `${PENDING_PLATES_PREFIX}${await sha256Hex(normalizePlate(rawPlate))}.json`;
}

async function otpKeyByEmail(rawEmail) {
  return `${OTPS_PREFIX}${await sha256Hex(normalizeEmail(rawEmail))}.json`;
}

async function sessionKeyByToken(rawSessionToken) {
  return `${SESSIONS_PREFIX}${await sha256Hex(rawSessionToken)}.json`;
}

function isExpiredIso(isoString) {
  const exp = Date.parse(isoString || "");
  return !Number.isFinite(exp) || Date.now() > exp;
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
  const idxRecord = await pigeonGetJson(env, idxKey);
  if (!idxRecord?.memberCode || !isValidMemberCode(idxRecord.memberCode)) {
    return null;
  }

  const member = await findMemberByCode(env, idxRecord.memberCode);
  if (member && normalizeEmail(member.email) === email) {
    return member;
  }
  return null;
}

export async function findMemberByPlate(env, rawPlate) {
  const plate = normalizePlate(rawPlate);
  if (!plate) return null;

  const idxKey = await plateIndexKey(plate);
  const idxRecord = await pigeonGetJson(env, idxKey);
  if (!idxRecord?.memberCode || !isValidMemberCode(idxRecord.memberCode)) {
    return null;
  }

  const member = await findMemberByCode(env, idxRecord.memberCode);
  if (member && normalizePlate(member.plateNumber) === plate) {
    return member;
  }
  return null;
}

/* ==================== PENDING ACTIVATIONS (24H, O(1) E2EE INDEXES) ==================== */
export async function saveActivationRecordOnly(env, rawToken, record) {
  const tokenHash = await sha256Hex(rawToken);
  const key = activationKeyByHash(tokenHash);
  const payload = { ...record, tokenHash };
  await pigeonPutJson(env, key, payload);
  return payload;
}

export async function savePendingIndexes(env, { tokenHash, email, plateNumber, expiresAt }) {
  const normEmail = normalizeEmail(email);
  const normPlate = normalizePlate(plateNumber);
  const indexBody = {
    tokenHash,
    email: normEmail,
    plateNumber: normPlate,
    expiresAt,
  };
  await pigeonPutJson(env, await pendingEmailIndexKey(normEmail), indexBody);
  await pigeonPutJson(env, await pendingPlateIndexKey(normPlate), indexBody);
}

export async function savePendingActivation(env, rawToken, record) {
  const payload = await saveActivationRecordOnly(env, rawToken, record);
  try {
    await savePendingIndexes(env, payload);
  } catch (err) {
    await deletePendingActivation(env, payload).catch(() => null);
    throw err;
  }
  return payload;
}

export async function getPendingActivationByToken(env, rawToken) {
  const clean = String(rawToken || "").trim();
  if (!clean || clean.length < 16) return null;
  const key = await activationKeyByToken(clean);
  return pigeonGetJson(env, key);
}

export async function deleteActivationRecordOnly(env, tokenHash) {
  if (!tokenHash) return;
  await pigeonDelete(env, activationKeyByHash(tokenHash)).catch(() => null);
}

export async function deletePendingActivation(env, targetOrHash) {
  const target =
    typeof targetOrHash === "string" ? { tokenHash: targetOrHash } : targetOrHash || {};
  const tokenHash = String(target.tokenHash || "").trim();
  if (!tokenHash) return;

  let email = normalizeEmail(target.email);
  let plateNumber = normalizePlate(target.plateNumber);

  if (!email || !plateNumber) {
    const record = await pigeonGetJson(env, activationKeyByHash(tokenHash)).catch(() => null);
    if (record) {
      email = email || normalizeEmail(record.email);
      plateNumber = plateNumber || normalizePlate(record.plateNumber);
    }
  }

  await pigeonDelete(env, activationKeyByHash(tokenHash)).catch(() => null);

  if (email) {
    const eKey = await pendingEmailIndexKey(email);
    const eIdx = await pigeonGetJson(env, eKey).catch(() => null);
    if (eIdx && (eIdx.tokenHash === tokenHash || isExpiredIso(eIdx.expiresAt))) {
      await pigeonDelete(env, eKey).catch(() => null);
    }
  }

  if (plateNumber) {
    const pKey = await pendingPlateIndexKey(plateNumber);
    const pIdx = await pigeonGetJson(env, pKey).catch(() => null);
    if (pIdx && (pIdx.tokenHash === tokenHash || isExpiredIso(pIdx.expiresAt))) {
      await pigeonDelete(env, pKey).catch(() => null);
    }
  }
}

export async function deletePendingActivationByHash(env, tokenHash, email, plateNumber) {
  await deletePendingActivation(env, { tokenHash, email, plateNumber });
}

export async function findPendingActivationByEmail(env, rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!email) return null;

  const idxKey = await pendingEmailIndexKey(email);
  const idx = await pigeonGetJson(env, idxKey);
  if (!idx?.tokenHash) return null;

  if (isExpiredIso(idx.expiresAt)) {
    await deletePendingActivation(env, idx);
    return null;
  }

  const record = await pigeonGetJson(env, activationKeyByHash(idx.tokenHash));
  if (!record || isExpiredIso(record.expiresAt)) {
    await deletePendingActivation(env, idx);
    return null;
  }

  return record;
}

export async function findPendingActivationByPlate(env, rawPlate) {
  const plate = normalizePlate(rawPlate);
  if (!plate) return null;

  const idxKey = await pendingPlateIndexKey(plate);
  const idx = await pigeonGetJson(env, idxKey);
  if (!idx?.tokenHash) return null;

  if (isExpiredIso(idx.expiresAt)) {
    await deletePendingActivation(env, idx);
    return null;
  }

  const record = await pigeonGetJson(env, activationKeyByHash(idx.tokenHash));
  if (!record || isExpiredIso(record.expiresAt)) {
    await deletePendingActivation(env, idx);
    return null;
  }

  return record;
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

  if (isExpiredIso(record.expiresAt)) {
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
