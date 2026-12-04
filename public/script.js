const translations = {
  zh: {
    "nav.workspace": "工作台",
    "nav.philosophy": "理念",
    "nav.focus": "架构",
    "hero.eyebrow": "MEEA.TOP · FULL-STACK EDGE",
    "hero.title": "为长久而造，<br />让复杂回归清晰。",
    "hero.subtitle":
      "Meea 现已升级为基于 Cloudflare Pages Functions 与 Meea Pigeon 存储驱动的全栈边缘应用，全部运行于免费边缘资源之上。",
    "hero.ctaPrimary": "打开在线工作台",
    "hero.ctaSecondary": "了解理念",
    "specimen.label": "服务端状态",
    "specimen.runtimeKey": "服务端引擎",
    "specimen.storageKey": "数据存储",
    "specimen.statusKey": "连通状态",
    "specimen.checking": "检测中…",
    "specimen.deployKey": "持续部署",
    "specimen.note":
      "所有读写请求均经由 Cloudflare 边缘服务端代理至 Meea Pigeon，密钥仅存于加密环境变量，不暴露于前端与公开仓库。",
    "workspace.title": "服务端示例工作台",
    "workspace.tabNotes": "示例一 · 灵感笔记",
    "workspace.tabTasks": "示例二 · 任务清单",
    "workspace.intro":
      "以下两个模块均通过真实后端接口（/api/notes 与 /api/tasks）实时读写 Meea Pigeon 存储，刷新页面后数据依然持久保留。",
    "notes.createTitle": "新建笔记",
    "notes.editTitle": "编辑笔记",
    "notes.titleLabel": "标题",
    "notes.tagLabel": "标签",
    "notes.contentLabel": "正文",
    "notes.saveBtn": "保存到 Pigeon",
    "notes.updateBtn": "更新笔记",
    "tasks.createTitle": "新建任务",
    "tasks.editTitle": "编辑任务",
    "tasks.titleLabel": "任务名称",
    "tasks.priorityLabel": "优先级",
    "tasks.statusLabel": "状态",
    "tasks.dueLabel": "截止日期（可选）",
    "tasks.saveBtn": "创建任务",
    "tasks.updateBtn": "保存修改",
    "tasks.filterAll": "全部",
    "tasks.filterTodo": "待办",
    "tasks.filterDoing": "进行中",
    "tasks.filterDone": "已完成",
    "common.cancelEdit": "取消编辑",
    "common.refresh": "刷新",
    "common.loading": "正在从 Meea Pigeon 加载…",
    "philosophy.title": "设计原则",
    "philosophy.lead":
      "少即是多并非删减功能，而是把注意力留给真正重要的问题。我们相信克制的排版、即时的响应与透明的结构。",
    "philosophy.p1Title": "边缘服务端，零固定成本",
    "philosophy.p1Desc":
      "通过 Cloudflare Pages Functions 在全球边缘执行服务端逻辑，无需维护独立服务器。",
    "philosophy.p2Title": "Meea Pigeon 持久化",
    "philosophy.p2Desc":
      "业务数据经由统一服务端客户端写入 Meea Pigeon 分布式对象存储，接口清晰、易于扩展。",
    "philosophy.p3Title": "密钥与代码完全隔离",
    "philosophy.p3Desc":
      "公开仓库不含任何敏感凭证，所有 AppKey 与 Secret 均通过 Cloudflare 加密环境变量注入。",
    "focus.title": "服务端接口一览",
    "focus.c1Desc":
      "灵感笔记完整增删查改接口，支持关键词搜索与标签筛选，存储于 notes/*.json。",
    "focus.c2Desc":
      "任务清单完整增删查改接口，支持状态流转与优先级过滤，存储于 tasks/*.json。",
    "focus.c3Desc":
      "实时检测 Cloudflare Pages Functions 运行状态与 Meea Pigeon 存储延迟。",
    "footer.meta": "Cloudflare Pages Functions · Meea Pigeon Storage",
  },
  en: {
    "nav.workspace": "Workspace",
    "nav.philosophy": "Philosophy",
    "nav.focus": "API",
    "hero.eyebrow": "MEEA.TOP · FULL-STACK EDGE",
    "hero.title": "Built to last,<br />shaped by clarity.",
    "hero.subtitle":
      "Meea now runs as a full-stack edge app powered by Cloudflare Pages Functions and Meea Pigeon storage—entirely on free edge tiers.",
    "hero.ctaPrimary": "Open Workspace",
    "hero.ctaSecondary": "Read Principles",
    "specimen.label": "Server Status",
    "specimen.runtimeKey": "Runtime",
    "specimen.storageKey": "Storage",
    "specimen.statusKey": "Connectivity",
    "specimen.checking": "Checking…",
    "specimen.deployKey": "Deployment",
    "specimen.note":
      "All reads and writes go through Cloudflare edge functions to Meea Pigeon. Credentials live strictly in encrypted env vars.",
    "workspace.title": "Live Server-Side Workspace",
    "workspace.tabNotes": "Demo 1 · Notes CRUD",
    "workspace.tabTasks": "Demo 2 · Tasks CRUD",
    "workspace.intro":
      "Both modules below talk to live /api/notes and /api/tasks endpoints backed by Meea Pigeon storage. Data persists across reloads.",
    "notes.createTitle": "New Note",
    "notes.editTitle": "Edit Note",
    "notes.titleLabel": "Title",
    "notes.tagLabel": "Tag",
    "notes.contentLabel": "Content",
    "notes.saveBtn": "Save to Pigeon",
    "notes.updateBtn": "Update Note",
    "tasks.createTitle": "New Task",
    "tasks.editTitle": "Edit Task",
    "tasks.titleLabel": "Task Title",
    "tasks.priorityLabel": "Priority",
    "tasks.statusLabel": "Status",
    "tasks.dueLabel": "Due Date (Optional)",
    "tasks.saveBtn": "Create Task",
    "tasks.updateBtn": "Save Changes",
    "tasks.filterAll": "All",
    "tasks.filterTodo": "Todo",
    "tasks.filterDoing": "Doing",
    "tasks.filterDone": "Done",
    "common.cancelEdit": "Cancel",
    "common.refresh": "Refresh",
    "common.loading": "Loading from Meea Pigeon…",
    "philosophy.title": "Principles",
    "philosophy.lead":
      "Less is not about removing capability—it is about reserving attention for what truly matters. Calm typography, instant response, honest structure.",
    "philosophy.p1Title": "Zero-Cost Edge Backend",
    "philosophy.p1Desc":
      "Server logic executes globally on Cloudflare Pages Functions without managing servers.",
    "philosophy.p2Title": "Meea Pigeon Persistence",
    "philosophy.p2Desc":
      "Application objects persist cleanly to Meea Pigeon distributed storage via a unified server client.",
    "philosophy.p3Title": "Strict Secret Isolation",
    "philosophy.p3Desc":
      "Zero secrets in the public repository—credentials are injected solely via encrypted Cloudflare env vars.",
    "focus.title": "Server Endpoints",
    "focus.c1Desc":
      "Full CRUD for notes with keyword search and tag filtering, persisted under notes/*.json.",
    "focus.c2Desc":
      "Full CRUD for tasks with status transitions and priority filters, persisted under tasks/*.json.",
    "focus.c3Desc":
      "Live diagnostics for Cloudflare Pages Functions runtime and Meea Pigeon storage latency.",
    "footer.meta": "Cloudflare Pages Functions · Meea Pigeon Storage",
  },
};

let currentLang = localStorage.getItem("meea-lang") === "en" ? "en" : "zh";
let notesCache = [];
let tasksCache = [];
let activeTaskFilter = "";

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTime(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString(currentLang === "zh" ? "zh-CN" : "en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

async function apiRequest(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    throw new Error(body?.message || `HTTP ${res.status}`);
  }
  return body.data;
}

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem("meea-lang", lang);
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";

  const dict = translations[lang];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (!dict[key]) return;
    if (key === "hero.title") {
      el.innerHTML = dict[key];
    } else {
      el.textContent = dict[key];
    }
  });

  const toggleBtn = document.getElementById("lang-toggle");
  if (toggleBtn) {
    toggleBtn.textContent = lang === "zh" ? "EN" : "中文";
  }

  renderNotes();
  renderTasks();
}

async function checkHealth() {
  const el = document.getElementById("health-status");
  if (!el) return;
  try {
    const data = await apiRequest("/api/health");
    el.className = "status-ok";
    el.textContent =
      currentLang === "zh"
        ? `已连接 (${data.latencyMs}ms)`
        : `Connected (${data.latencyMs}ms)`;
  } catch {
    el.className = "status-err";
    el.textContent = currentLang === "zh" ? "连接异常" : "Unavailable";
  }
}

/* ==================== Notes CRUD ==================== */

async function loadNotes() {
  const listEl = document.getElementById("notes-list");
  const query = (document.getElementById("note-search")?.value || "").trim();
  const qs = query ? `?q=${encodeURIComponent(query)}` : "";
  try {
    const data = await apiRequest(`/api/notes${qs}`);
    notesCache = data.notes || [];
    renderNotes();
  } catch (err) {
    if (listEl) {
      listEl.innerHTML = `<p class="empty-state">${escapeHtml(err.message)}</p>`;
    }
  }
}

function renderNotes() {
  const listEl = document.getElementById("notes-list");
  if (!listEl) return;

  if (!notesCache.length) {
    listEl.innerHTML = `<p class="empty-state">${
      currentLang === "zh"
        ? "暂无笔记，在左侧创建第一条并写入 Meea Pigeon。"
        : "No notes yet. Create your first note on the left."
    }</p>`;
    return;
  }

  const editLabel = currentLang === "zh" ? "编辑" : "Edit";
  const delLabel = currentLang === "zh" ? "删除" : "Delete";

  listEl.innerHTML = notesCache
    .map(
      (n) => `
      <article class="item-card" data-note-id="${escapeHtml(n.id)}">
        <div class="item-head">
          <h4 class="item-title">${escapeHtml(n.title)}</h4>
          <div class="item-actions">
            <button type="button" class="text-btn" data-action="edit-note" data-id="${escapeHtml(n.id)}">${editLabel}</button>
            <button type="button" class="text-btn text-btn-danger" data-action="delete-note" data-id="${escapeHtml(n.id)}">${delLabel}</button>
          </div>
        </div>
        ${n.content ? `<p class="item-body">${escapeHtml(n.content)}</p>` : ""}
        <div class="item-meta">
          <div class="meta-tags">
            <span class="chip chip-accent">${escapeHtml(n.tag || "随记")}</span>
            <span>${escapeHtml(n.id)}</span>
          </div>
          <span>${escapeHtml(formatTime(n.updatedAt))}</span>
        </div>
      </article>
    `
    )
    .join("");
}

function resetNoteForm() {
  document.getElementById("note-edit-id").value = "";
  document.getElementById("note-title").value = "";
  document.getElementById("note-tag").value = "随记";
  document.getElementById("note-content").value = "";
  document.getElementById("note-form-title").textContent =
    translations[currentLang]["notes.createTitle"];
  document.getElementById("note-submit-btn").textContent =
    translations[currentLang]["notes.saveBtn"];
  document.getElementById("note-cancel-edit").classList.add("is-hidden");
}

function startEditNote(id) {
  const note = notesCache.find((n) => n.id === id);
  if (!note) return;
  document.getElementById("note-edit-id").value = note.id;
  document.getElementById("note-title").value = note.title || "";
  document.getElementById("note-tag").value = note.tag || "随记";
  document.getElementById("note-content").value = note.content || "";
  document.getElementById("note-form-title").textContent =
    translations[currentLang]["notes.editTitle"];
  document.getElementById("note-submit-btn").textContent =
    translations[currentLang]["notes.updateBtn"];
  document.getElementById("note-cancel-edit").classList.remove("is-hidden");
  document.getElementById("note-title").focus();
}

async function handleNoteSubmit(event) {
  event.preventDefault();
  const statusEl = document.getElementById("note-status");
  const submitBtn = document.getElementById("note-submit-btn");
  const editId = document.getElementById("note-edit-id").value.trim();
  const payload = {
    title: document.getElementById("note-title").value.trim(),
    tag: document.getElementById("note-tag").value.trim(),
    content: document.getElementById("note-content").value.trim(),
  };

  if (!payload.title) {
    statusEl.textContent = currentLang === "zh" ? "请填写标题" : "Title is required";
    return;
  }

  submitBtn.disabled = true;
  statusEl.textContent = currentLang === "zh" ? "正在写入 Pigeon…" : "Saving…";

  try {
    if (editId) {
      await apiRequest(`/api/notes/${encodeURIComponent(editId)}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      statusEl.textContent = currentLang === "zh" ? "已更新" : "Updated";
    } else {
      await apiRequest("/api/notes", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      statusEl.textContent = currentLang === "zh" ? "已保存到 Pigeon" : "Saved";
    }
    resetNoteForm();
    await loadNotes();
  } catch (err) {
    statusEl.textContent = err.message;
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleDeleteNote(id) {
  const statusEl = document.getElementById("note-status");
  try {
    statusEl.textContent = currentLang === "zh" ? "正在删除…" : "Deleting…";
    await apiRequest(`/api/notes/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (document.getElementById("note-edit-id").value === id) {
      resetNoteForm();
    }
    statusEl.textContent = currentLang === "zh" ? "已删除" : "Deleted";
    await loadNotes();
  } catch (err) {
    statusEl.textContent = err.message;
  }
}

/* ==================== Tasks CRUD ==================== */

const STATUS_META = {
  todo: { zh: "待办", en: "Todo", next: "doing", cls: "" },
  doing: { zh: "进行中", en: "Doing", next: "done", cls: "chip-accent" },
  done: { zh: "已完成", en: "Done", next: "todo", cls: "chip-sage" },
};

const PRIORITY_META = {
  high: { zh: "高优先", en: "High" },
  medium: { zh: "中优先", en: "Medium" },
  low: { zh: "低优先", en: "Low" },
};

async function loadTasks() {
  const listEl = document.getElementById("tasks-list");
  const qs = activeTaskFilter ? `?status=${encodeURIComponent(activeTaskFilter)}` : "";
  try {
    const data = await apiRequest(`/api/tasks${qs}`);
    tasksCache = data.tasks || [];
    renderTasks();
  } catch (err) {
    if (listEl) {
      listEl.innerHTML = `<p class="empty-state">${escapeHtml(err.message)}</p>`;
    }
  }
}

function renderTasks() {
  const listEl = document.getElementById("tasks-list");
  if (!listEl) return;

  if (!tasksCache.length) {
    listEl.innerHTML = `<p class="empty-state">${
      currentLang === "zh"
        ? "暂无任务，在左侧创建一个任务测试 CRUD。"
        : "No tasks yet. Create one on the left."
    }</p>`;
    return;
  }

  const toggleLabel = currentLang === "zh" ? "切换状态" : "Next";
  const editLabel = currentLang === "zh" ? "编辑" : "Edit";
  const delLabel = currentLang === "zh" ? "删除" : "Delete";

  listEl.innerHTML = tasksCache
    .map((t) => {
      const st = STATUS_META[t.status] || STATUS_META.todo;
      const pr = PRIORITY_META[t.priority] || PRIORITY_META.medium;
      return `
      <article class="item-card" data-task-id="${escapeHtml(t.id)}">
        <div class="item-head">
          <h4 class="item-title ${t.status === "done" ? "is-done" : ""}">${escapeHtml(t.title)}</h4>
          <div class="item-actions">
            <button type="button" class="text-btn" data-action="cycle-task" data-id="${escapeHtml(t.id)}">${toggleLabel}</button>
            <button type="button" class="text-btn" data-action="edit-task" data-id="${escapeHtml(t.id)}">${editLabel}</button>
            <button type="button" class="text-btn text-btn-danger" data-action="delete-task" data-id="${escapeHtml(t.id)}">${delLabel}</button>
          </div>
        </div>
        <div class="item-meta">
          <div class="meta-tags">
            <span class="chip ${st.cls}">${escapeHtml(st[currentLang])}</span>
            <span class="chip">${escapeHtml(pr[currentLang])}</span>
            ${t.dueDate ? `<span>${escapeHtml(t.dueDate)}</span>` : ""}
          </div>
          <span>${escapeHtml(formatTime(t.updatedAt))}</span>
        </div>
      </article>
    `;
    })
    .join("");
}

function resetTaskForm() {
  document.getElementById("task-edit-id").value = "";
  document.getElementById("task-title").value = "";
  document.getElementById("task-priority").value = "medium";
  document.getElementById("task-status-select").value = "todo";
  document.getElementById("task-due").value = "";
  document.getElementById("task-form-title").textContent =
    translations[currentLang]["tasks.createTitle"];
  document.getElementById("task-submit-btn").textContent =
    translations[currentLang]["tasks.saveBtn"];
  document.getElementById("task-cancel-edit").classList.add("is-hidden");
}

function startEditTask(id) {
  const task = tasksCache.find((t) => t.id === id);
  if (!task) return;
  document.getElementById("task-edit-id").value = task.id;
  document.getElementById("task-title").value = task.title || "";
  document.getElementById("task-priority").value = task.priority || "medium";
  document.getElementById("task-status-select").value = task.status || "todo";
  document.getElementById("task-due").value = task.dueDate || "";
  document.getElementById("task-form-title").textContent =
    translations[currentLang]["tasks.editTitle"];
  document.getElementById("task-submit-btn").textContent =
    translations[currentLang]["tasks.updateBtn"];
  document.getElementById("task-cancel-edit").classList.remove("is-hidden");
  document.getElementById("task-title").focus();
}

async function handleTaskSubmit(event) {
  event.preventDefault();
  const statusEl = document.getElementById("task-status-msg");
  const submitBtn = document.getElementById("task-submit-btn");
  const editId = document.getElementById("task-edit-id").value.trim();
  const payload = {
    title: document.getElementById("task-title").value.trim(),
    priority: document.getElementById("task-priority").value,
    status: document.getElementById("task-status-select").value,
    dueDate: document.getElementById("task-due").value,
  };

  if (!payload.title) {
    statusEl.textContent = currentLang === "zh" ? "请填写任务名称" : "Task title is required";
    return;
  }

  submitBtn.disabled = true;
  statusEl.textContent = currentLang === "zh" ? "正在写入 Pigeon…" : "Saving…";

  try {
    if (editId) {
      await apiRequest(`/api/tasks/${encodeURIComponent(editId)}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      statusEl.textContent = currentLang === "zh" ? "已更新" : "Updated";
    } else {
      await apiRequest("/api/tasks", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      statusEl.textContent = currentLang === "zh" ? "已创建" : "Created";
    }
    resetTaskForm();
    await loadTasks();
  } catch (err) {
    statusEl.textContent = err.message;
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleCycleTask(id) {
  const task = tasksCache.find((t) => t.id === id);
  if (!task) return;
  const nextStatus = (STATUS_META[task.status] || STATUS_META.todo).next;
  const statusEl = document.getElementById("task-status-msg");
  try {
    await apiRequest(`/api/tasks/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadTasks();
  } catch (err) {
    statusEl.textContent = err.message;
  }
}

async function handleDeleteTask(id) {
  const statusEl = document.getElementById("task-status-msg");
  try {
    statusEl.textContent = currentLang === "zh" ? "正在删除…" : "Deleting…";
    await apiRequest(`/api/tasks/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (document.getElementById("task-edit-id").value === id) {
      resetTaskForm();
    }
    statusEl.textContent = currentLang === "zh" ? "已删除" : "Deleted";
    await loadTasks();
  } catch (err) {
    statusEl.textContent = err.message;
  }
}

/* ==================== UI Wiring ==================== */

function initTabs() {
  const buttons = document.querySelectorAll(".tab-btn");
  const panels = {
    notes: document.getElementById("panel-notes"),
    tasks: document.getElementById("panel-tasks"),
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      Object.entries(panels).forEach(([key, panel]) => {
        const active = key === target;
        panel.classList.toggle("is-active", active);
        panel.hidden = !active;
      });
    });
  });
}

function initHeaderScroll() {
  const header = document.getElementById("site-header");
  if (!header) return;
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function initReveals() {
  const elements = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    elements.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
  );

  elements.forEach((el, idx) => {
    el.style.transitionDelay = `${Math.min((idx % 4) * 50, 150)}ms`;
    observer.observe(el);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  applyLanguage(currentLang);
  initHeaderScroll();
  initReveals();
  initTabs();

  document.getElementById("lang-toggle")?.addEventListener("click", () => {
    applyLanguage(currentLang === "zh" ? "en" : "zh");
    checkHealth();
  });

  // Notes events
  document.getElementById("note-form")?.addEventListener("submit", handleNoteSubmit);
  document.getElementById("note-cancel-edit")?.addEventListener("click", resetNoteForm);
  document.getElementById("note-refresh")?.addEventListener("click", loadNotes);

  let searchTimer = null;
  document.getElementById("note-search")?.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadNotes, 250);
  });

  document.getElementById("notes-list")?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "edit-note") startEditNote(id);
    if (action === "delete-note") handleDeleteNote(id);
  });

  // Tasks events
  document.getElementById("task-form")?.addEventListener("submit", handleTaskSubmit);
  document.getElementById("task-cancel-edit")?.addEventListener("click", resetTaskForm);
  document.getElementById("task-refresh")?.addEventListener("click", loadTasks);

  document.getElementById("task-filters")?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-status]");
    if (!btn) return;
    activeTaskFilter = btn.dataset.status || "";
    document.querySelectorAll("#task-filters .filter-btn").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
    });
    loadTasks();
  });

  document.getElementById("tasks-list")?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "cycle-task") handleCycleTask(id);
    if (action === "edit-task") startEditTask(id);
    if (action === "delete-task") handleDeleteTask(id);
  });

  // Initial data load
  checkHealth();
  loadNotes();
  loadTasks();
});
