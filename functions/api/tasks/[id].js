import {
  pigeonGetJson,
  pigeonPutJson,
  pigeonDelete,
  jsonResponse,
  errorResponse,
  isSafeId,
} from "../../_lib/pigeon.js";

const TASKS_PREFIX = "tasks/";
const VALID_STATUSES = new Set(["todo", "doing", "done"]);
const VALID_PRIORITIES = new Set(["low", "medium", "high"]);

export async function onRequestGet({ params, env }) {
  try {
    const { id } = params;
    if (!isSafeId(id)) {
      return errorResponse("Invalid task ID", 400, "INVALID_ID");
    }

    const task = await pigeonGetJson(env, `${TASKS_PREFIX}${id}.json`);
    if (!task) {
      return errorResponse("Task not found", 404, "NOT_FOUND");
    }

    return jsonResponse({ task });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Failed to fetch task",
      500,
      "TASKS_GET_ERROR"
    );
  }
}

export async function onRequestPut({ params, request, env }) {
  try {
    const { id } = params;
    if (!isSafeId(id)) {
      return errorResponse("Invalid task ID", 400, "INVALID_ID");
    }

    const existing = await pigeonGetJson(env, `${TASKS_PREFIX}${id}.json`);
    if (!existing) {
      return errorResponse("Task not found", 404, "NOT_FOUND");
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Invalid JSON body", 400, "INVALID_JSON");
    }

    const title = body.title !== undefined ? String(body.title).trim() : existing.title;
    const status =
      body.status !== undefined && VALID_STATUSES.has(body.status)
        ? body.status
        : existing.status;
    const priority =
      body.priority !== undefined && VALID_PRIORITIES.has(body.priority)
        ? body.priority
        : existing.priority;
    const dueDate =
      body.dueDate !== undefined ? String(body.dueDate).trim().slice(0, 32) : existing.dueDate;

    if (!title) {
      return errorResponse("Task title is required", 400, "VALIDATION_ERROR");
    }

    const updated = {
      ...existing,
      id,
      title,
      status,
      priority,
      dueDate,
      updatedAt: new Date().toISOString(),
    };

    await pigeonPutJson(env, `${TASKS_PREFIX}${id}.json`, updated);
    return jsonResponse({ task: updated });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Failed to update task",
      500,
      "TASKS_UPDATE_ERROR"
    );
  }
}

export async function onRequestDelete({ params, env }) {
  try {
    const { id } = params;
    if (!isSafeId(id)) {
      return errorResponse("Invalid task ID", 400, "INVALID_ID");
    }

    await pigeonDelete(env, `${TASKS_PREFIX}${id}.json`);
    return jsonResponse({ id, deleted: true });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Failed to delete task",
      500,
      "TASKS_DELETE_ERROR"
    );
  }
}
