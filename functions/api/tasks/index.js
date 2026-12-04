import {
  pigeonList,
  pigeonGetJson,
  pigeonPutJson,
  jsonResponse,
  errorResponse,
  generateId,
} from "../../_lib/pigeon.js";

const TASKS_PREFIX = "tasks/";
const VALID_STATUSES = new Set(["todo", "doing", "done"]);
const VALID_PRIORITIES = new Set(["low", "medium", "high"]);

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const status = (url.searchParams.get("status") || "").trim().toLowerCase();
    const priority = (url.searchParams.get("priority") || "").trim().toLowerCase();

    const objects = await pigeonList(env, TASKS_PREFIX, 100);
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

    let tasks = items.filter(Boolean);

    if (status && VALID_STATUSES.has(status)) {
      tasks = tasks.filter((t) => t.status === status);
    }
    if (priority && VALID_PRIORITIES.has(priority)) {
      tasks = tasks.filter((t) => t.priority === priority);
    }

    const order = { doing: 0, todo: 1, done: 2 };
    tasks.sort((a, b) => {
      const diff = (order[a.status] ?? 1) - (order[b.status] ?? 1);
      if (diff !== 0) return diff;
      return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
    });

    return jsonResponse({ tasks, total: tasks.length });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Failed to load tasks",
      500,
      "TASKS_LIST_ERROR"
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
    const status = VALID_STATUSES.has(body.status) ? body.status : "todo";
    const priority = VALID_PRIORITIES.has(body.priority) ? body.priority : "medium";
    const dueDate = String(body.dueDate || "").trim().slice(0, 32);

    if (!title) {
      return errorResponse("Task title is required", 400, "VALIDATION_ERROR");
    }
    if (title.length > 140) {
      return errorResponse("Task title must be 140 characters or fewer", 400, "VALIDATION_ERROR");
    }

    const now = new Date().toISOString();
    const id = generateId("task");
    const task = {
      id,
      title,
      status,
      priority,
      dueDate,
      createdAt: now,
      updatedAt: now,
    };

    await pigeonPutJson(env, `${TASKS_PREFIX}${id}.json`, task);
    return jsonResponse({ task }, 201);
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Failed to create task",
      500,
      "TASKS_CREATE_ERROR"
    );
  }
}
