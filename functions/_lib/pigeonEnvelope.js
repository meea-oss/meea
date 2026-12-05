/**
 * Client-side PGEN v1 zero-knowledge E2EE envelope implementation
 * compatible with Meea Pigeon 0.2.0 (/psp/v1/<space>/<bucket>/s/<subject>).
 *
 * Binary layout (minimum 36 bytes):
 *   Bytes 0..3   : ASCII "PGEN" (4 bytes)
 *   Byte  4      : Envelope version = 1 (1 byte)
 *   Byte  5      : Cipher suite = 1 (AES-256-GCM, 1 byte)
 *   Bytes 6..7   : Reserved / unencrypted AAD length = 0x0000 (2 bytes, big-endian)
 *   Bytes 8..19  : AES-GCM random IV (12 bytes)
 *   Bytes 20..N  : AES-GCM ciphertext + 16-byte authentication tag (bound to subject AAD)
 */

const MAGIC = new Uint8Array([0x50, 0x47, 0x45, 0x4e]); // "PGEN"
const ENVELOPE_VERSION = 1;
const CIPHER_AES_256_GCM = 1;
const HEADER_LEN = 8;
const IV_LEN = 12;
const MIN_TAG_LEN = 16;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256Raw(secretText, messageText) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(String(secretText || "")),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(String(messageText || "")));
  return new Uint8Array(sig);
}

async function deriveAesKey(clientKey) {
  const rawKey = await hmacSha256Raw(clientKey, "pigeon:pgen:v1:aes-256-gcm");
  return crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function deriveSubject(clientKey, objectKey) {
  if (!clientKey) {
    throw new Error("缺少 PIGEON_E2EE_KEY 加密主密钥");
  }
  const digest = await hmacSha256Raw(clientKey, `pigeon:subject:v1:${objectKey}`);
  return bytesToHex(digest);
}

export async function encryptEnvelope(plaintext, clientKey, subjectAad = "") {
  if (!clientKey) {
    throw new Error("缺少 PIGEON_E2EE_KEY 加密主密钥");
  }

  const plainBytes =
    typeof plaintext === "string"
      ? encoder.encode(plaintext)
      : plaintext instanceof Uint8Array
      ? plaintext
      : new Uint8Array(plaintext);

  const aesKey = await deriveAesKey(clientKey);
  const iv = new Uint8Array(IV_LEN);
  crypto.getRandomValues(iv);

  const params = { name: "AES-GCM", iv };
  if (subjectAad) {
    params.additionalData = encoder.encode(subjectAad);
  }

  const encrypted = new Uint8Array(await crypto.subtle.encrypt(params, aesKey, plainBytes));

  const out = new Uint8Array(HEADER_LEN + IV_LEN + encrypted.length);
  out.set(MAGIC, 0);
  out[4] = ENVELOPE_VERSION;
  out[5] = CIPHER_AES_256_GCM;
  out[6] = 0;
  out[7] = 0;
  out.set(iv, HEADER_LEN);
  out.set(encrypted, HEADER_LEN + IV_LEN);
  return out;
}

export async function decryptEnvelope(envelopeBuffer, clientKey, subjectAad = "") {
  if (!clientKey) {
    throw new Error("缺少 PIGEON_E2EE_KEY 加密主密钥");
  }

  const bytes =
    envelopeBuffer instanceof Uint8Array ? envelopeBuffer : new Uint8Array(envelopeBuffer);

  if (bytes.length < HEADER_LEN + IV_LEN + MIN_TAG_LEN) {
    throw new Error(`Invalid PGEN envelope length: ${bytes.length}`);
  }

  for (let i = 0; i < MAGIC.length; i++) {
    if (bytes[i] !== MAGIC[i]) {
      throw new Error("Invalid PGEN envelope magic bytes");
    }
  }

  if (bytes[4] !== ENVELOPE_VERSION) {
    throw new Error(`Unsupported PGEN envelope version: ${bytes[4]}`);
  }

  if (bytes[5] !== CIPHER_AES_256_GCM) {
    throw new Error(`Unsupported PGEN cipher suite: ${bytes[5]}`);
  }

  const iv = bytes.subarray(HEADER_LEN, HEADER_LEN + IV_LEN);
  const ciphertext = bytes.subarray(HEADER_LEN + IV_LEN);
  const aesKey = await deriveAesKey(clientKey);

  const params = { name: "AES-GCM", iv };
  if (subjectAad) {
    params.additionalData = encoder.encode(subjectAad);
  }

  const decrypted = await crypto.subtle.decrypt(params, aesKey, ciphertext);
  return new Uint8Array(decrypted);
}

export async function encryptJsonEnvelope(payload, clientKey, subjectAad = "") {
  return encryptEnvelope(JSON.stringify(payload), clientKey, subjectAad);
}

export async function decryptJsonEnvelope(envelopeBuffer, clientKey, subjectAad = "") {
  const plainBytes = await decryptEnvelope(envelopeBuffer, clientKey, subjectAad);
  return JSON.parse(decoder.decode(plainBytes));
}
