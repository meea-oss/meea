/**
 * Time-based 8-character Base-36 member code generator.
 * Alphabet: 0-9 + A-Z (10 digits + 26 uppercase letters).
 *
 * Layout inside 36^8 (2,821,109,907,456):
 * - High 6 Base-36 digits: elapsed seconds since 2020-01-01T00:00:00Z (~69 years capacity)
 * - Low 2 Base-36 digits: cryptographic random slot (0..1295 per second)
 */

const EPOCH_MS = Date.UTC(2020, 0, 1, 0, 0, 0);
const RANDOM_SLOTS = 36 * 36; // 1296 (2 base-36 digits)
const MAX_CODE_VALUE = 36 ** 8; // 2,821,109,907,456

export function generateMemberCode(nowMs = Date.now()) {
  const elapsedSeconds = Math.max(0, Math.floor((nowMs - EPOCH_MS) / 1000));
  const randBytes = new Uint16Array(1);
  crypto.getRandomValues(randBytes);
  const randomSlot = randBytes[0] % RANDOM_SLOTS;

  const combined = (elapsedSeconds * RANDOM_SLOTS + randomSlot) % MAX_CODE_VALUE;
  return combined.toString(36).toUpperCase().padStart(8, "0");
}

export function isValidMemberCode(code) {
  return typeof code === "string" && /^[0-9A-Z]{8}$/.test(code);
}
