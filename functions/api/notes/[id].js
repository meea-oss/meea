import {
  pigeonGetJson,
  pigeonPutJson,
  pigeonDelete,
  jsonResponse,
  errorResponse,
  isSafeId,
} from "../../_lib/pigeon.js";

const NOTES_PREFIX = "notes/";

export async function onRequestGet({ params, env }) {
  try {
    const { id } = params;
    if (!isSafeId(id)) {
      return errorResponse("Invalid note ID", 400, "INVALID_ID");
    }

    const note = await pigeonGetJson(env, `${NOTES_PREFIX}${id}.json`);
    if (!note) {
      return errorResponse("Note not found", 404, "NOT_FOUND");
    }

    return jsonResponse({ note });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Failed to fetch note",
      500,
      "NOTES_GET_ERROR"
    );
  }
}

export async function onRequestPut({ params, request, env }) {
  try {
    const { id } = params;
    if (!isSafeId(id)) {
      return errorResponse("Invalid note ID", 400, "INVALID_ID");
    }

    const existing = await pigeonGetJson(env, `${NOTES_PREFIX}${id}.json`);
    if (!existing) {
      return errorResponse("Note not found", 404, "NOT_FOUND");
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Invalid JSON body", 400, "INVALID_JSON");
    }

    const title = body.title !== undefined ? String(body.title).trim() : existing.title;
    const content = body.content !== undefined ? String(body.content).trim() : existing.content;
    const tag = body.tag !== undefined ? String(body.tag).trim().slice(0, 32) : existing.tag;

    if (!title) {
      return errorResponse("Title is required", 400, "VALIDATION_ERROR");
    }

    const updated = {
      ...existing,
      id,
      title,
      content,
      tag: tag || "随记",
      updatedAt: new Date().toISOString(),
    };

    await pigeonPutJson(env, `${NOTES_PREFIX}${id}.json`, updated);
    return jsonResponse({ note: updated });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Failed to update note",
      500,
      "NOTES_UPDATE_ERROR"
    );
  }
}

export async function onRequestDelete({ params, env }) {
  try {
    const { id } = params;
    if (!isSafeId(id)) {
      return errorResponse("Invalid note ID", 400, "INVALID_ID");
    }

    await pigeonDelete(env, `${NOTES_PREFIX}${id}.json`);
    return jsonResponse({ id, deleted: true });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Failed to delete note",
      500,
      "NOTES_DELETE_ERROR"
    );
  }
}
