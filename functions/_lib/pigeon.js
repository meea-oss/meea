/**
 * Server-side Meea Pigeon PSP v1 storage client for Cloudflare Pages Functions.
 * Credentials are read exclusively from encrypted Cloudflare environment variables.
 */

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
  const baseUrl = (env.PIGEON_API_URL || "").replace(/\/+$/, "");
  const appKey = env.PIGEON_APP_KEY || "";
  const appSecret = env.PIGEON_APP_SECRET || "";

  if (!baseUrl || !appKey || !appSecret) {
    throw new Error("Server storage environment variables are not configured.");
  }

  return {
    baseUrl,
    headers: {
      "X-Pigeon-App-Key": appKey,
      "X-Pigeon-App-Secret": appSecret,
    },
  };
}

export async function pigeonList(env, prefix, limit = 100) {
  const { baseUrl, headers } = getConfig(env);
  const url = `${baseUrl}?prefix=${encodeURIComponent(prefix)}&limit=${limit}`;
  const res = await fetch(url, { method: "GET", headers });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Pigeon list failed (${res.status}): ${text.slice(0, 200)}`);
  }

  const body = await res.json();
  if (!body || body.success === false) {
    throw new Error(body?.msg || "Pigeon list returned an error");
  }

  return body.data?.objects || [];
}

export async function pigeonGetJson(env, objectKey) {
  const { baseUrl, headers } = getConfig(env);
  const url = `${baseUrl}/${objectKey}`;
  const res = await fetch(url, { method: "GET", headers });

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Pigeon get failed (${res.status}): ${text.slice(0, 200)}`);
  }

  return res.json();
}

export async function pigeonPutJson(env, objectKey, payload) {
  const { baseUrl, headers } = getConfig(env);
  const url = `${baseUrl}/${objectKey}`;
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      ...headers,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Pigeon put failed (${res.status}): ${text.slice(0, 200)}`);
  }

  const body = await res.json();
  if (!body || body.success === false) {
    throw new Error(body?.msg || "Pigeon put returned an error");
  }

  return body.data;
}

export async function pigeonDelete(env, objectKey) {
  const { baseUrl, headers } = getConfig(env);
  const url = `${baseUrl}/${objectKey}`;
  const res = await fetch(url, { method: "DELETE", headers });

  if (res.status === 404) {
    return { deleted: false };
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Pigeon delete failed (${res.status}): ${text.slice(0, 200)}`);
  }

  const body = await res.json();
  if (!body || body.success === false) {
    throw new Error(body?.msg || "Pigeon delete returned an error");
  }

  return body.data;
}
