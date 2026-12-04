import {
  pigeonList,
  pigeonGetJson,
  pigeonPutJson,
  jsonResponse,
  errorResponse,
} from "../../_lib/pigeon.js";
import { generateMemberCode, isValidMemberCode } from "../../_lib/memberCode.js";

const MEMBERS_PREFIX = "members/";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PLATE_REGEX = /^[\u4e00-\u9fa5A-Z0-9·-]{5,12}$/;

function normalizeEmail(raw) {
  return String(raw || "").trim().toLowerCase();
}

function normalizePlate(raw) {
  return String(raw || "")
    .trim()
    .replace(/\s+/g, "")
    .toUpperCase();
}

async function listAllMembers(env) {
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

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const codeParam = String(url.searchParams.get("code") || "").trim().toUpperCase();
    const q = String(url.searchParams.get("q") || "").trim();

    if (codeParam) {
      if (!isValidMemberCode(codeParam)) {
        return errorResponse("会员码格式不正确（需为 8 位大写字母与数字）", 400, "INVALID_CODE");
      }
      const member = await pigeonGetJson(env, `${MEMBERS_PREFIX}${codeParam}.json`);
      if (!member) {
        return errorResponse("未找到该会员码对应的会员记录", 404, "NOT_FOUND");
      }
      return jsonResponse({ member });
    }

    if (q) {
      const qUpper = q.replace(/\s+/g, "").toUpperCase();
      const qLower = q.toLowerCase();

      if (isValidMemberCode(qUpper)) {
        const exact = await pigeonGetJson(env, `${MEMBERS_PREFIX}${qUpper}.json`);
        if (exact) {
          return jsonResponse({ member: exact });
        }
      }

      const members = await listAllMembers(env);
      const matched = members.find(
        (m) =>
          (m.memberCode || "").toUpperCase() === qUpper ||
          (m.email || "").toLowerCase() === qLower ||
          (m.plateNumber || "").toUpperCase() === qUpper
      );

      if (!matched) {
        return errorResponse("未找到匹配的会员信息", 404, "NOT_FOUND");
      }

      return jsonResponse({ member: matched });
    }

    return errorResponse("请提供会员码、邮箱或车牌号进行查询", 400, "MISSING_QUERY");
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "查询会员失败",
      500,
      "MEMBERS_QUERY_ERROR"
    );
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("请求格式错误", 400, "INVALID_JSON");
    }

    const email = normalizeEmail(body.email);
    const plateNumber = normalizePlate(body.plateNumber);

    if (!EMAIL_REGEX.test(email)) {
      return errorResponse("请输入有效的电子邮箱地址", 400, "INVALID_EMAIL");
    }

    if (!PLATE_REGEX.test(plateNumber)) {
      return errorResponse("请输入有效的车牌号（例如 京A88888 或 沪AD12345）", 400, "INVALID_PLATE");
    }

    const existingMembers = await listAllMembers(env);
    const dupEmail = existingMembers.find((m) => (m.email || "").toLowerCase() === email);
    if (dupEmail) {
      return errorResponse("该邮箱已注册会员，请直接查询或先注销原会员", 409, "DUPLICATE_EMAIL");
    }

    const dupPlate = existingMembers.find(
      (m) => (m.plateNumber || "").toUpperCase() === plateNumber
    );
    if (dupPlate) {
      return errorResponse("该车牌号已注册会员，请直接查询或先注销原会员", 409, "DUPLICATE_PLATE");
    }

    let memberCode = "";
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateMemberCode();
      const collision = await pigeonGetJson(env, `${MEMBERS_PREFIX}${candidate}.json`);
      if (!collision) {
        memberCode = candidate;
        break;
      }
    }

    if (!memberCode) {
      return errorResponse("会员码生成冲突，请稍后重试", 503, "CODE_COLLISION");
    }

    const member = {
      memberCode,
      email,
      plateNumber,
      createdAt: new Date().toISOString(),
    };

    await pigeonPutJson(env, `${MEMBERS_PREFIX}${memberCode}.json`, member);
    return jsonResponse({ member }, 201);
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "会员注册失败",
      500,
      "MEMBERS_REGISTER_ERROR"
    );
  }
}
