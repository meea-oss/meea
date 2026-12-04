import {
  pigeonList,
  pigeonGetJson,
  pigeonPutJson,
  jsonResponse,
  errorResponse,
  generateId,
} from "../../_lib/pigeon.js";

const NOTES_PREFIX = "notes/";

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    const tag = (url.searchParams.get("tag") || "").trim().toLowerCase();

    const objects = await pigeonList(env, NOTES_PREFIX, 100);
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

    let notes = items.filter(Boolean);

    if (tag) {
      notes = notes.filter((n) => (n.tag || "").toLowerCase() === tag);
    }
    if (q) {
      notes = notes.filter(
        (n) =>
          (n.title || "").toLowerCase().includes(q) ||
          (n.content || "").toLowerCase().includes(q) ||
          (n.tag || "").toLowerCase().includes(q)
      );
    }

    notes.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

    return jsonResponse({ notes, total: notes.length });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Failed to load notes",
      500,
      "NOTES_LIST_ERROR"
    );
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Invalid JSON body", 400, "INVALID_JSON");
    }

    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();
    const tag = String(body.tag || "随记").trim().slice(0, 32);

    if (!title) {
      return errorResponse("Title is required", 400, "VALIDATION_ERROR");
    }
    if (title.length > 120) {
      return errorResponse("Title must be 120 characters or fewer", 400, "VALIDATION_ERROR");
    }
    if (content.length > 10000) {
      return errorResponse("Content is too long", 400, "VALIDATION_ERROR");
    }

    const now = new Date().toISOString();
    const id = generateId("note");
    const note = {
      id,
      title,
      content,
      tag: tag || "随记",
      createdAt: now,
      updatedAt: now,
    };

    await pigeonPutJson(env, `${NOTES_PREFIX}${id}.json`, note);
    return jsonResponse({ note }, 201);
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Failed to create note",
      500,
      "NOTES_CREATE_ERROR"
    );
  }
}
