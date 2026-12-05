import {
  deriveSubject,
  encryptJsonEnvelope,
  decryptJsonEnvelope,
} from "./pigeonEnvelope.js";

/**
 * Server-side Meea Pigeon 0.2.0 (Zero-Knowledge E2EE / PGEN v1) storage client
 * for Cloudflare Pages Functions.
 * Credentials are read exclusively from encrypted Cloudflare environment variables.
 */

const PGEN_CONTENT_TYPE = "application/vnd.pigeon.enc+octet-stream";

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify({ success: true, data }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export function errorResponse(message, status = 400, code = "BAD_REQUEST", extraHeaders = {}) {
  return new Response(
    JSON.stringify({ success: false, code, message }),
    {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        ...extraHeaders,
      },
    }
  );
}

export function isSafeId(id) {
  return typeof id === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(id);
}

export function generateId(prefix) {
  const ts = Date.now().toString(36);
  const randBytes = new Uint8Array(4);
  crypto.getRandomValues(randBytes);
  const rand = Array.from(randBytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}_${ts}_${rand}`;
}

function getConfig(env) {
  const rawBaseUrl = String(env.PIGEON_API_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const baseUrl = rawBaseUrl.replace(/\/objects$/i, "");
  const appKey = String(env.PIGEON_APP_KEY || "").trim();
  const appSecret = String(env.PIGEON_APP_SECRET || "").trim();
  const e2eeKey = String(env.PIGEON_E2EE_KEY || "").trim();

  if (!baseUrl || !appKey || !appSecret) {
    throw new Error("Server storage environment variables are not configured.");
  }

  if (!e2eeKey) {
    throw new Error("Missing PIGEON_E2EE_KEY for Pigeon 0.2.0 zero-knowledge encryption.");
  }

  return {
    baseUrl,
    e2eeKey,
    headers: {
      "X-Pigeon-App-Key": appKey,
      "X-Pigeon-App-Secret": appSecret,
    },
  };
}

async function parseSafeJson(res, label) {
  const text = await res.text().catch(() => "");
  const trimmed = text.trim();
  if (/^(?:<!doctype|<html)\b/i.test(trimmed)) {
    throw new Error(
      `${label} returned HTML instead of JSON (HTTP ${res.status}): check PIGEON_API_URL (/psp/v1/<space>/<bucket>)`
    );
  }
  if (!trimmed) {
    return null;
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    throw new Error(`${label} returned invalid JSON (HTTP ${res.status}): ${trimmed.slice(0, 160)}`);
  }
}

export async function pigeonProbe(env) {
  const { baseUrl, e2eeKey, headers } = getConfig(env);
  const subject = await deriveSubject(e2eeKey, "__meea_health_probe__");
  const url = `${baseUrl}/s/${subject}`;
  const res = await fetch(url, { method: "GET", headers });

  if (res.status === 404) {
    const body = await parseSafeJson(res, "Pigeon probe");
    if (body?.code === "ERR_OBJECT_NOT_FOUND") {
      return { ok: true };
    }
    throw new Error(body?.msg || `Pigeon probe failed (404): ${body?.code || "NOT_FOUND"}`);
  }

  if (res.status === 200) {
    const ct = String(res.headers.get("content-type") || "").toLowerCase();
    if (ct.includes("text/html") || ct.includes("application/json")) {
      await parseSafeJson(res, "Pigeon probe");
      throw new Error("Pigeon probe returned unexpected non-binary payload (HTTP 200)");
    }
    return { ok: true };
  }

  const body = await parseSafeJson(res, "Pigeon probe");
  throw new Error(
    `Pigeon probe failed (${res.status}): ${body?.msg || body?.code || "unexpected response"}`
  );
}

export async function pigeonGetJson(env, objectKey) {
  const { baseUrl, e2eeKey, headers } = getConfig(env);
  const subject = await deriveSubject(e2eeKey, objectKey);
  const url = `${baseUrl}/s/${subject}`;
  const res = await fetch(url, { method: "GET", headers });

  if (res.status === 404) {
    const body = await parseSafeJson(res, "Pigeon get");
    if (body?.code === "ERR_OBJECT_NOT_FOUND") {
      return null;
    }
    throw new Error(body?.msg || `Pigeon get failed (404): ${body?.code || "NOT_FOUND"}`);
  }

  if (!res.ok) {
    const body = await parseSafeJson(res, "Pigeon get");
    throw new Error(
      `Pigeon get failed (${res.status}): ${body?.msg || body?.code || "request failed"}`
    );
  }

  const contentType = String(res.headers.get("content-type") || "").toLowerCase();
  if (contentType.includes("text/html") || contentType.includes("application/json")) {
    const body = await parseSafeJson(res, "Pigeon get");
    throw new Error(
      `Pigeon get unexpected JSON (${res.status}): ${body?.msg || body?.code || "unexpected payload"}`
    );
  }

  const buf = await res.arrayBuffer();
  return decryptJsonEnvelope(buf, e2eeKey, subject);
}

export async function pigeonPutJson(env, objectKey, payload) {
  const { baseUrl, e2eeKey, headers } = getConfig(env);
  const subject = await deriveSubject(e2eeKey, objectKey);
  const url = `${baseUrl}/s/${subject}`;
  const cipherBytes = await encryptJsonEnvelope(payload, e2eeKey, subject);

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      ...headers,
      "Content-Type": PGEN_CONTENT_TYPE,
    },
    body: cipherBytes,
  });

  const body = await parseSafeJson(res, "Pigeon put");
  if (!res.ok || !body || body.success === false) {
    throw new Error(
      `Pigeon put failed (${res.status}): ${body?.msg || body?.code || "write rejected"}`
    );
  }

  return body.data;
}

export async function pigeonDelete(env, objectKey) {
  const { baseUrl, e2eeKey, headers } = getConfig(env);
  const subject = await deriveSubject(e2eeKey, objectKey);
  const url = `${baseUrl}/s/${subject}`;
  const res = await fetch(url, { method: "DELETE", headers });

  if (res.status === 404) {
    const body = await parseSafeJson(res, "Pigeon delete");
    if (body?.code === "ERR_OBJECT_NOT_FOUND") {
      return { deleted: false };
    }
    throw new Error(body?.msg || `Pigeon delete failed (404): ${body?.code || "NOT_FOUND"}`);
  }

  const body = await parseSafeJson(res, "Pigeon delete");
  if (!res.ok || !body || body.success === false) {
    throw new Error(
      `Pigeon delete failed (${res.status}): ${body?.msg || body?.code || "delete failed"}`
    );
  }

  return body.data;
}
