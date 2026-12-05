import { pigeonProbe, jsonResponse, errorResponse } from "../_lib/pigeon.js";

export async function onRequestGet({ env }) {
  try {
    const started = Date.now();
    await pigeonProbe(env);
    return jsonResponse({
      status: "ok",
      runtime: "cloudflare-pages-functions",
      storage: "meea-pigeon-v2-e2ee",
      latencyMs: Date.now() - started,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Health check failed",
      502,
      "STORAGE_UNAVAILABLE"
    );
  }
}
