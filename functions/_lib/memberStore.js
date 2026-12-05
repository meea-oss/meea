import { pigeonList, pigeonGetJson, pigeonPutJson, pigeonDelete } from "./pigeon.js";
import { isValidMemberCode } from "./memberCode.js";
import { normalizePlate } from "./memberSchema.js";

export const MEMBERS_PREFIX = "members/";
const PLATES_PREFIX = "plates/";

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function plateIndexKey(rawPlate) {
  const plate = normalizePlate(rawPlate);
  const hash = await sha256Hex(plate);
  return `${PLATES_PREFIX}${hash}.json`;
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
  if (!isValidMemberCode(code)) {
    return null;
  }
  return pigeonGetJson(env, `${MEMBERS_PREFIX}${code}.json`);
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

export async function findMemberByPlate(env, rawPlate) {
  const plate = normalizePlate(rawPlate);
  if (!plate) return null;

  // 1. O(1) lookup via SHA-256 plate index
  const idxKey = await plateIndexKey(plate);
  const idxRecord = await pigeonGetJson(env, idxKey).catch(() => null);
  if (idxRecord?.memberCode && isValidMemberCode(idxRecord.memberCode)) {
    const indexedMember = await findMemberByCode(env, idxRecord.memberCode);
    if (indexedMember && normalizePlate(indexedMember.plateNumber) === plate) {
      return indexedMember;
    }
  }

  // 2. Fallback scan for legacy members created prior to secondary index
  const allMembers = await listAllMembers(env);
  const matched = allMembers.find((m) => normalizePlate(m.plateNumber) === plate) || null;
  if (matched) {
    // Best-effort backfill of secondary index
    await savePlateIndex(env, plate, matched.memberCode).catch(() => null);
  }
  return matched;
}
