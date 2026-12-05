const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const DICEBEAR_STYLES = ["shapes", "identicon", "bottts-neutral", "thumbs", "rings", "glass"];
const PROVINCES = [
  "京", "津", "沪", "渝", "冀", "晋",
  "蒙", "辽", "吉", "黑", "苏", "浙",
  "皖", "闽", "赣", "鲁", "豫", "鄂",
  "湘", "粤", "桂", "琼", "川", "贵",
  "云", "藏", "陕", "甘", "青", "宁",
  "新", "港", "澳",
];

const CODE_RE = /^[0-9A-Z]{8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PLATE_RE = /^[\u4e00-\u9fa5A-Z0-9·-]{5,12}$/;
const GH_USER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

const VIEW_TITLES = {
  lookup: "公开查询",
  join: "加入联盟",
  profile: "个人",
};

const JOIN_META = {
  1: { kicker: "第 1 步，共 3 步 · 公开档案", heading: "打造你的联盟名片", next: "继续" },
  2: { kicker: "第 2 步，共 3 步 · 核验信息", heading: "设置安全核验凭证", next: "下一步" },
  3: { kicker: "第 3 步，共 3 步 · 协议确认", heading: "确认并加入联盟", next: "同意协议并加入" },
};

const FALLBACK_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#E8F0FE"/><circle cx="32" cy="25" r="10" fill="#1A73E8"/><path d="M14 52c3-10 10-14 18-14s15 4 18 14" fill="#1A73E8"/></svg>'
  );

const esc = (str) =>
  String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));

const cleanCode = (val) =>
  String(val || "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .slice(0, 8);

const normalizeName = (val) => String(val || "").trim().replace(/\s+/g, " ");
const normalizePlate = (val) => String(val || "").trim().replace(/\s+/g, "").toUpperCase();
const cleanLookupQuery = (val) =>
  String(val || "")
    .trim()
    .replace(/\s+/g, "")
    .toUpperCase()
    .slice(0, 12);
const hasPlateChars = (val) => /[\u4e00-\u9fa5·-]/.test(String(val || ""));

/* ==================== STORAGE & API ==================== */
const storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // Ignore storage errors
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
};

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
    const err = new Error(body?.message || `请求失败 (${res.status})`);
    err.status = res.status;
    err.code = body?.code || "";
    throw err;
  }
  return body.data;
}

/* ==================== FEEDBACK, CLIPBOARD & SHARE ==================== */
let toastTimer = null;
function showToast(message) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-on"), 2200);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    showToast("复制失败，请长按文本手动复制");
  }
}

async function shareProfile(profile) {
  const shareUrl = `${window.location.origin}/?code=${encodeURIComponent(profile.memberCode)}`;
  if (navigator.share) {
    try {
      await navigator.share({
        title: `${profile.displayName} · 移动电子眼联盟`,
        text: `Meea 会员编码：${profile.memberCode}`,
        url: shareUrl,
      });
      return;
    } catch (err) {
      if (err?.name === "AbortError") return;
    }
  }
  copyText(shareUrl, "已复制公开查验链接");
}

function attachAvatarFallback(root) {
  $$("img", root).forEach((img) => {
    img.addEventListener(
      "error",
      () => {
        if (img.src !== FALLBACK_AVATAR) img.src = FALLBACK_AVATAR;
      },
      { once: true }
    );
  });
}

/* Backdrop tap to close dialogs smoothly */
$$("dialog.md-dialog").forEach((dlg) => {
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close("cancel");
  });
});

/* ==================== NAVIGATION ==================== */
function resolveTab(raw) {
  if (raw === "manage" || raw === "cancel") return "profile";
  return raw in VIEW_TITLES ? raw : "lookup";
}

function switchView(tab, pushHistory = true) {
  const next = resolveTab(tab);

  $$(".view").forEach((v) => v.classList.toggle("is-hidden", v.dataset.view !== next));
  $$(".drawer-item, .bottom-nav-item").forEach((btn) => {
    const active = btn.dataset.tab === next;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-current", active ? "page" : "false");
  });

  $("#mobile-page-label").textContent = VIEW_TITLES[next];

  if (pushHistory) {
    const targetHash = `#${next}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, "", `${window.location.pathname}${window.location.search}${targetHash}`);
    }
  }

  if (next === "profile") {
    renderProfileView();
  }

  window.scrollTo({ top: 0 });
}

window.addEventListener("popstate", () => {
  switchView(window.location.hash.slice(1), false);
});

$$("[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    if (btn.id === "drawer-join-fab" && !$("#join-done").classList.contains("is-hidden")) {
      resetJoinFlow();
    }
    switchView(tab);
  });
});

$("#top-privacy-btn")?.addEventListener("click", () => {
  $("#privacy-dlg")?.showModal();
});

/* ==================== MEMBER PASS CARD COMPONENT ==================== */
function renderMemberPassHtml(profile, badgeLabel = "联盟认证成员") {
  const sourceLabel = profile.avatarSource === "github" ? "GitHub 头像" : "DiceBear 头像";
  const version = profile.agreementVersion || "2026-v2";
  return `
    <article class="member-pass">
      <div class="pass-header">
        <span class="pass-kicker">MEEA · PUBLIC PROFILE</span>
        <span class="pass-verified">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>
          <span>${esc(badgeLabel)}</span>
        </span>
      </div>
      <div class="pass-body">
        <div class="pass-identity">
          <div class="g1-ring g1-ring-lg">
            <div class="g1-ring-inner">
              <img src="${esc(profile.avatarUrl || FALLBACK_AVATAR)}" alt="${esc(profile.displayName)} 的公开头像" />
            </div>
          </div>
          <div class="pass-name-wrap">
            <span class="pass-label">会员名</span>
            <h3 class="pass-name">${esc(profile.displayName)}</h3>
            <span class="pass-meta-line">${esc(sourceLabel)} · 协议 ${esc(version)}</span>
          </div>
        </div>

        <div class="pass-code-well">
          <div>
            <span class="pass-label">8 位会员编码</span>
            <div class="pass-code-value">${esc(profile.memberCode)}</div>
          </div>
          <button type="button" class="pass-copy-mini" data-act="copy-code">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            <span>复制</span>
          </button>
        </div>

        <div class="pass-actions">
          <button type="button" class="btn btn-tonal" data-act="copy-link">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            <span>复制链接</span>
          </button>
          <button type="button" class="btn btn-filled" data-act="share">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>
            <span>分享名片</span>
          </button>
        </div>
      </div>
      <div class="pass-footer">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6.1c0 5 3.4 9.7 8 10.9 4.6-1.2 8-5.9 8-10.9V5l-8-3Z"/><path d="m9.5 12.2 1.8 1.8 3.7-3.8"/></svg>
        <span>当前公开字段：会员编码、会员名、公开头像 · 电子邮箱严格保密</span>
      </div>
    </article>
  `;
}

function bindMemberPassActions(container, profile) {
  attachAvatarFallback(container);
  $('[data-act="copy-code"]', container)?.addEventListener("click", () => {
    copyText(profile.memberCode, "会员编码已复制");
  });
  $('[data-act="copy-link"]', container)?.addEventListener("click", () => {
    const url = `${window.location.origin}/?code=${encodeURIComponent(profile.memberCode)}`;
    copyText(url, "查询直达链接已复制");
  });
  $('[data-act="share"]', container)?.addEventListener("click", () => {
    shareProfile(profile);
  });
}

/* ==================== LOCAL CARD & RECENT HISTORY ==================== */
function getMyCard() {
  return storage.get("meea_my_card", null);
}

function setMyCard(profile) {
  if (!profile?.memberCode) return;
  storage.set("meea_my_card", {
    memberCode: profile.memberCode,
    displayName: profile.displayName || "联盟成员",
    avatarUrl: profile.avatarUrl || "",
    avatarSource: profile.avatarSource || "dicebear",
  });
  renderMyCardBanner();
  renderProfileView();
}

function clearMyCardIfMatch(code) {
  const cur = getMyCard();
  if (cur && cur.memberCode === code) {
    storage.remove("meea_my_card");
  }
  renderMyCardBanner();
  renderProfileView();
}

function renderMyCardBanner() {
  const banner = $("#my-card-banner");
  const card = getMyCard();
  if (!banner) return;
  if (!card) {
    banner.classList.add("is-hidden");
    return;
  }
  $("#my-card-avatar").src = card.avatarUrl || FALLBACK_AVATAR;
  $("#my-card-name").textContent = card.displayName;
  $("#my-card-code").textContent = card.memberCode;
  banner.classList.remove("is-hidden");
  attachAvatarFallback(banner);
}

$("#my-card-open")?.addEventListener("click", () => {
  const card = getMyCard();
  if (card) performLookup(card.memberCode, "code");
});

function getRecentList() {
  return storage.get("meea_recent", []);
}

function pushRecent(profile) {
  const next = getRecentList().filter((item) => item.memberCode !== profile.memberCode);
  next.unshift({
    memberCode: profile.memberCode,
    displayName: profile.displayName || "联盟成员",
    avatarUrl: profile.avatarUrl || "",
  });
  storage.set("meea_recent", next.slice(0, 6));
  renderRecentList();
}

function removeRecent(code) {
  const next = getRecentList().filter((item) => item.memberCode !== code);
  storage.set("meea_recent", next);
  renderRecentList();
}

function renderRecentList() {
  const list = getRecentList();
  const section = $("#recent");
  const ul = $("#recent-list");
  if (!section || !ul) return;

  section.classList.toggle("is-hidden", list.length === 0);
  ul.innerHTML = list
    .map(
      (item) => `
      <li class="recent-chip">
        <button type="button" class="recent-chip-main" data-code="${esc(item.memberCode)}">
          <img src="${esc(item.avatarUrl || FALLBACK_AVATAR)}" alt="" />
          <span class="recent-chip-name">${esc(item.displayName || "成员")}</span>
          <span class="recent-chip-code">${esc(item.memberCode)}</span>
        </button>
        <button type="button" class="recent-chip-del" data-del-code="${esc(item.memberCode)}" aria-label="移除 ${esc(item.memberCode)}">
          <svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </li>`
    )
    .join("");
  attachAvatarFallback(ul);
}

$("#recent-list")?.addEventListener("click", (e) => {
  const delBtn = e.target.closest("[data-del-code]");
  if (delBtn) {
    removeRecent(delBtn.dataset.delCode);
    return;
  }
  const openBtn = e.target.closest("[data-code]");
  if (openBtn) {
    performLookup(openBtn.dataset.code, "code");
  }
});

$("#recent-clear")?.addEventListener("click", () => {
  storage.set("meea_recent", []);
  renderRecentList();
});

/* ==================== VIEW 1: PUBLIC LOOKUP (CODE & PLATE) ==================== */
const codeInput = $("#code-input");
const lookupMsg = $("#lookup-msg");
const searchPill = $("#search-pill");
const codeMeterInline = $("#code-meter-inline");
const plateModeBadge = $("#plate-mode-badge");
const codeSlots = $$("#code-slots span");
const codeSlotsWrap = $("#code-slots");
const codeCountEl = $("#code-count");
const clearCodeBtn = $("#clear-code-btn");
const lookupResult = $("#lookup-result");
const lookupIntro = $("#lookup-intro");

function syncLookupUi(value) {
  const len = value.length;
  const plateMode = hasPlateChars(value);

  clearCodeBtn?.classList.toggle("is-hidden", len === 0);
  codeMeterInline?.classList.toggle("is-hidden", plateMode);
  plateModeBadge?.classList.toggle("is-hidden", !plateMode);

  if (!plateMode) {
    const capped = Math.min(len, 8);
    codeSlots.forEach((slot, idx) => slot.classList.toggle("is-filled", idx < capped));
    codeSlotsWrap?.classList.toggle("is-complete", len === 8 && CODE_RE.test(value));
    if (codeCountEl) codeCountEl.textContent = `${capped}/8`;
  }
}

function defaultLookupHint(value) {
  if (hasPlateChars(value)) {
    return "已进入车牌查编码模式，输完后按回车或点击右侧查询";
  }
  return "支持 8 位编码（输满自动查）或完整车牌号（如 京A88888）";
}

function setLookupStatus(text, tone = "") {
  lookupMsg.textContent = text;
  lookupMsg.classList.remove("is-error", "is-success");
  searchPill.classList.remove("is-error");
  if (tone === "error") {
    lookupMsg.classList.add("is-error");
    searchPill.classList.add("is-error");
  } else if (tone === "success") {
    lookupMsg.classList.add("is-success");
  }
}

let lookupComposing = false;

function handleLookupInputChange() {
  const cleaned = cleanLookupQuery(codeInput.value);
  codeInput.value = cleaned;
  syncLookupUi(cleaned);
  setLookupStatus(defaultLookupHint(cleaned));
  if (!hasPlateChars(cleaned) && CODE_RE.test(cleaned)) {
    performLookup(cleaned, "code");
  }
}

codeInput?.addEventListener("compositionstart", () => {
  lookupComposing = true;
});

codeInput?.addEventListener("compositionend", () => {
  lookupComposing = false;
  handleLookupInputChange();
});

codeInput?.addEventListener("input", (e) => {
  if (e.isComposing || lookupComposing) return;
  handleLookupInputChange();
});

clearCodeBtn?.addEventListener("click", () => {
  codeInput.value = "";
  syncLookupUi("");
  lookupResult.innerHTML = "";
  lookupIntro?.classList.remove("is-hidden");
  setLookupStatus(defaultLookupHint(""));
  window.history.replaceState(null, "", `${window.location.pathname}${window.location.hash}`);
  codeInput.focus();
});

$("#paste-btn")?.addEventListener("click", async () => {
  try {
    const clip = await navigator.clipboard.readText();
    const cleaned = cleanLookupQuery(clip);
    if (!cleaned) {
      showToast("剪贴板中未检测到有效编码或车牌");
      return;
    }
    codeInput.value = cleaned;
    syncLookupUi(cleaned);
    if (!hasPlateChars(cleaned) && CODE_RE.test(cleaned)) {
      performLookup(cleaned, "code");
    } else if (hasPlateChars(cleaned) && PLATE_RE.test(cleaned)) {
      performLookup(cleaned, "plate");
    } else {
      setLookupStatus(defaultLookupHint(cleaned));
      codeInput.focus();
    }
  } catch {
    showToast("浏览器未允许读取剪贴板，请直接粘贴到输入框");
    codeInput.focus();
  }
});

$("#lookup-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  performLookup(codeInput.value, "auto");
});

let lookupSeq = 0;

async function performLookup(rawQuery, forcedMode = "auto") {
  const query = cleanLookupQuery(rawQuery);
  codeInput.value = query;
  syncLookupUi(query);

  if (!query) {
    setLookupStatus("请输入 8 位会员编码或车牌号", "error");
    lookupResult.innerHTML = "";
    lookupIntro?.classList.remove("is-hidden");
    return;
  }

  const plateInput = hasPlateChars(query) || forcedMode === "plate";
  if (plateInput) {
    if (!PLATE_RE.test(query)) {
      setLookupStatus("请输入完整的车牌号（5–12 位，如 京A88888 或 沪AD12345）", "error");
      lookupResult.innerHTML = "";
      lookupIntro?.classList.remove("is-hidden");
      return;
    }
  } else if (!CODE_RE.test(query) && !PLATE_RE.test(query)) {
    const need = Math.max(0, 8 - query.length);
    setLookupStatus(
      query.length < 8
        ? `还差 ${need} 位，请输入 8 位会员编码或完整车牌号`
        : "编码需为 8 位大写字母与数字，或输入有效车牌号",
      "error"
    );
    lookupResult.innerHTML = "";
    lookupIntro?.classList.remove("is-hidden");
    return;
  }

  const mode = forcedMode === "auto" ? (plateInput ? "plate" : "code") : forcedMode;
  const seq = ++lookupSeq;
  const btn = $("#lookup-btn");
  btn.disabled = true;
  setLookupStatus(mode === "plate" ? `正在通过车牌 ${query} 查询会员编码…` : "正在查询公开档案…");
  lookupIntro?.classList.add("is-hidden");
  lookupResult.innerHTML = '<div class="skeleton-card" aria-label="正在加载会员档案"></div>';
  codeInput.blur();

  try {
    const data = await apiRequest(
      `/api/public/lookup?q=${encodeURIComponent(query)}&type=${encodeURIComponent(mode)}`
    );
    if (seq !== lookupSeq) return;
    const profile = data.profile;
    const matchedByPlate = data.matchedBy === "plate";
    setLookupStatus(
      matchedByPlate
        ? `已查到车牌 ${query} 对应的会员编码：${profile.memberCode}`
        : "查询成功，已展示公开档案",
      "success"
    );
    lookupResult.innerHTML = renderMemberPassHtml(
      profile,
      matchedByPlate ? "车牌查得会员" : "联盟认证成员"
    );
    bindMemberPassActions(lookupResult, profile);
    pushRecent(profile);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}?code=${encodeURIComponent(profile.memberCode)}#lookup`
    );
  } catch (err) {
    if (seq !== lookupSeq) return;
    const isNotFound = err.status === 404;
    setLookupStatus(isNotFound ? (mode === "plate" ? "未找到该车牌关联的会员" : "未找到该会员编码") : err.message, "error");
    lookupResult.innerHTML = `
      <div class="empty-state-card">
        <div class="empty-state-icon ${isNotFound ? "" : "is-warn"}">
          <svg viewBox="0 0 24 24">${
            isNotFound
              ? '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'
              : '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>'
          }</svg>
        </div>
        <h3>${
          isNotFound
            ? mode === "plate"
              ? `未找到车牌 ${esc(query)} 的会员记录`
              : `未找到编码 ${esc(query)}`
            : "公开查询暂时不可用"
        }</h3>
        <p>${
          isNotFound
            ? "请核对输入是否正确，或该车辆尚未加入联盟 / 已主动注销。"
            : esc(err.message)
        }</p>
        <div class="empty-state-actions">
          <button type="button" class="btn btn-tonal btn-sm" data-empty-act="retry">${isNotFound ? "修改重试" : "重新查询"}</button>
          ${isNotFound ? '<button type="button" class="btn btn-filled btn-sm" data-empty-act="join">加入联盟获取编码</button>' : ""}
        </div>
      </div>
    `;
    $('[data-empty-act="retry"]', lookupResult)?.addEventListener("click", () => {
      if (isNotFound) {
        codeInput.focus();
        codeInput.select();
      } else {
        performLookup(query, mode);
      }
    });
    $('[data-empty-act="join"]', lookupResult)?.addEventListener("click", () => {
      switchView("join");
    });
  } finally {
    if (seq === lookupSeq) {
      btn.disabled = false;
    }
  }
}

/* ==================== VIEW 2: JOIN ALLIANCE ==================== */
const joinState = {
  step: 1,
  mode: "preset", // "preset" | "github"
  styleFilter: "all",
  avatarUrl: "",
  batch: 0,
};

function makeSeed() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return `meea_${joinState.batch}_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

function renderPresetGrid() {
  joinState.batch += 1;
  const grid = $("#avatar-grid");
  if (!grid) return;

  const stylesToUse =
    joinState.styleFilter === "all"
      ? DICEBEAR_STYLES
      : Array.from({ length: 6 }, () => joinState.styleFilter);

  const options = stylesToUse.map((style) => ({
    style,
    url: `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(makeSeed())}`,
  }));

  if (joinState.mode === "preset") {
    joinState.avatarUrl = options[0].url;
    syncLivePreview();
  }

  grid.innerHTML = options
    .map(
      (opt, idx) => `
      <button
        type="button"
        role="radio"
        class="avatar-option ${idx === 0 ? "is-selected" : ""}"
        aria-checked="${idx === 0 ? "true" : "false"}"
        data-avatar-url="${esc(opt.url)}"
        title="公开头像 (${esc(opt.style)})"
      >
        <img src="${esc(opt.url)}" alt="公开头像 ${idx + 1}" loading="lazy" />
      </button>`
    )
    .join("");
  attachAvatarFallback(grid);
}

function syncLivePreview() {
  const nameVal = normalizeName($("#f-name")?.value);
  $("#pv-name").textContent = nameVal || "你的会员名";
  $("#pv-avatar").src = joinState.avatarUrl || FALLBACK_AVATAR;
}

$("#avatar-grid")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".avatar-option");
  if (!btn) return;
  $$("#avatar-grid .avatar-option").forEach((item) => {
    const selected = item === btn;
    item.classList.toggle("is-selected", selected);
    item.setAttribute("aria-checked", String(selected));
  });
  joinState.avatarUrl = btn.dataset.avatarUrl || "";
  setFieldError("avatar", "");
  syncLivePreview();
});

$("#style-pills")?.addEventListener("click", (e) => {
  const chip = e.target.closest("[data-style]");
  if (!chip) return;
  $$("#style-pills .filter-chip").forEach((c) => c.classList.toggle("is-active", c === chip));
  joinState.styleFilter = chip.dataset.style || "all";
  renderPresetGrid();
});

$("#shuffle-btn")?.addEventListener("click", renderPresetGrid);

function switchAvatarMode(mode) {
  joinState.mode = mode;
  $("#mode-preset").classList.toggle("is-active", mode === "preset");
  $("#mode-preset").setAttribute("aria-selected", String(mode === "preset"));
  $("#mode-github").classList.toggle("is-active", mode === "github");
  $("#mode-github").setAttribute("aria-selected", String(mode === "github"));
  $("#box-preset").classList.toggle("is-hidden", mode !== "preset");
  $("#box-github").classList.toggle("is-hidden", mode !== "github");
  setFieldError("avatar", "");

  if (mode === "preset") {
    joinState.avatarUrl = $("#avatar-grid .avatar-option.is-selected")?.dataset.avatarUrl || "";
    syncLivePreview();
  } else {
    syncGithubAvatar(false);
  }
}

$("#mode-preset")?.addEventListener("click", () => switchAvatarMode("preset"));
$("#mode-github")?.addEventListener("click", () => switchAvatarMode("github"));

let ghCheckSeq = 0;
let ghTimer = null;

function syncGithubAvatar(showFormatError = false) {
  const username = ($("#f-gh")?.value || "").trim();
  const statusBox = $("#gh-status");
  const statusImg = $("#gh-preview-img");
  const statusText = $("#gh-status-text");

  if (!username) {
    joinState.avatarUrl = "";
    statusBox.classList.add("is-hidden");
    if (showFormatError) setFieldError("avatar", "请输入 GitHub 用户名");
    syncLivePreview();
    return false;
  }

  if (!GH_USER_RE.test(username)) {
    joinState.avatarUrl = "";
    statusBox.classList.add("is-hidden");
    if (showFormatError) setFieldError("avatar", "GitHub 用户名格式不正确（仅支持字母、数字及连字符）");
    syncLivePreview();
    return false;
  }

  const url = `https://github.com/${username}.png`;
  joinState.avatarUrl = url;
  setFieldError("avatar", "");
  syncLivePreview();

  const seq = ++ghCheckSeq;
  statusBox.classList.remove("is-hidden", "is-ok", "is-bad");
  statusImg.src = url;
  statusText.textContent = `正在加载 @${username} 的 GitHub 公开头像…`;

  const probe = new Image();
  probe.onload = () => {
    if (seq !== ghCheckSeq || joinState.mode !== "github") return;
    statusBox.classList.add("is-ok");
    statusText.textContent = `已加载 @${username} 的 GitHub 公开头像`;
  };
  probe.onerror = () => {
    if (seq !== ghCheckSeq || joinState.mode !== "github") return;
    statusBox.classList.add("is-bad");
    statusImg.src = FALLBACK_AVATAR;
    statusText.textContent = `暂未能预览 @${username}（请确认用户名存在，或切换系统头像）`;
  };
  probe.src = url;
  return true;
}

$("#f-gh")?.addEventListener("input", () => {
  clearTimeout(ghTimer);
  ghTimer = setTimeout(() => syncGithubAvatar(false), 320);
});

$("#gh-check-btn")?.addEventListener("click", () => syncGithubAvatar(true));

$("#f-name")?.addEventListener("input", () => {
  const val = $("#f-name").value;
  $("#name-counter").textContent = `${val.length}/32`;
  if (normalizeName(val)) setFieldError("name", "", $("#f-name"));
  syncLivePreview();
});

/* Step 2: Email Assists & Province Picker Sheet */
const fEmail = $("#f-email");
const emailAssists = $("#email-assists");

fEmail?.addEventListener("input", () => {
  const val = fEmail.value.trim();
  const showAssists = val.length > 0 && !val.includes("@");
  emailAssists.classList.toggle("is-hidden", !showAssists);
  if (EMAIL_RE.test(val)) {
    setFieldError("email", "", fEmail);
  }
});

emailAssists?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-domain]");
  if (!btn) return;
  const localPart = fEmail.value.trim().split("@")[0];
  if (!localPart) return;
  fEmail.value = `${localPart}${btn.dataset.domain}`;
  emailAssists.classList.add("is-hidden");
  setFieldError("email", "", fEmail);
  $("#f-plate")?.focus();
});

const fPlate = $("#f-plate");
const plateTrigger = $("#plate-prov-trigger");
const plateLabel = $("#plate-prov-label");
const plateCombo = fPlate?.closest(".plate-combo");

let provinceTarget = "join"; // "join" | "lookup"
let plateComposing = false;

function highlightProvinceGrid(firstChar) {
  const hasHan = /^[\u4e00-\u9fa5]$/.test(firstChar);
  $$("#province-grid .province-cell").forEach((b) => {
    b.classList.toggle("is-picked", hasHan && b.dataset.prov === firstChar);
  });
}

function syncPlateProvinceBadge() {
  const firstChar = normalizePlate(fPlate.value).slice(0, 1);
  const hasHan = /^[\u4e00-\u9fa5]$/.test(firstChar);
  plateLabel.textContent = hasHan ? firstChar : "省份";
  plateTrigger?.classList.toggle("is-picked", hasHan);
  if (provinceTarget === "join") {
    highlightProvinceGrid(firstChar);
  }
}

function renderProvinceGrid() {
  const grid = $("#province-grid");
  if (!grid) return;
  grid.innerHTML = PROVINCES.map(
    (p) => `<button type="button" class="province-cell" data-prov="${esc(p)}">${esc(p)}</button>`
  ).join("");
}

function handleJoinPlateChange() {
  const cleaned = normalizePlate(fPlate.value);
  fPlate.value = cleaned;
  syncPlateProvinceBadge();
  if (PLATE_RE.test(cleaned)) {
    setFieldError("plate", "", plateCombo);
  }
}

fPlate?.addEventListener("compositionstart", () => {
  plateComposing = true;
});

fPlate?.addEventListener("compositionend", () => {
  plateComposing = false;
  handleJoinPlateChange();
});

fPlate?.addEventListener("input", (e) => {
  if (e.isComposing || plateComposing) return;
  handleJoinPlateChange();
});

plateTrigger?.addEventListener("click", () => {
  provinceTarget = "join";
  syncPlateProvinceBadge();
  $("#province-dlg")?.showModal();
});

$("#lookup-prov-btn")?.addEventListener("click", () => {
  provinceTarget = "lookup";
  const firstChar = cleanLookupQuery(codeInput.value).slice(0, 1);
  highlightProvinceGrid(firstChar);
  $("#province-dlg")?.showModal();
});

$("#prov-close-btn")?.addEventListener("click", () => $("#province-dlg")?.close());

$("#province-grid")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-prov]");
  if (!btn) return;
  const prov = btn.dataset.prov;
  $("#province-dlg")?.close();

  if (provinceTarget === "lookup") {
    const cur = cleanLookupQuery(codeInput.value);
    let nextVal = prov;
    if (/^[\u4e00-\u9fa5]/.test(cur)) {
      nextVal = `${prov}${cur.slice(1)}`.slice(0, 12);
    } else if (cur.length > 0 && cur.length <= 7 && !CODE_RE.test(cur)) {
      nextVal = `${prov}${cur}`.slice(0, 12);
    }
    codeInput.value = nextVal;
    syncLookupUi(nextVal);
    setLookupStatus(defaultLookupHint(nextVal));
    codeInput.focus();
    const len = codeInput.value.length;
    codeInput.setSelectionRange(len, len);
    return;
  }

  const cur = normalizePlate(fPlate.value);
  const rest = /^[\u4e00-\u9fa5]/.test(cur) ? cur.slice(1) : cur;
  fPlate.value = `${prov}${rest}`.slice(0, 12);
  syncPlateProvinceBadge();
  setFieldError("plate", "", plateCombo);
  fPlate.focus();
  const len = fPlate.value.length;
  fPlate.setSelectionRange(len, len);
});

/* Step 3: Agreement Modal & Consent Toggle */
$("#open-agreement-btn")?.addEventListener("click", () => {
  $("#agreement-dlg")?.showModal();
});

$("#agr-close-btn")?.addEventListener("click", () => {
  $("#agreement-dlg")?.close();
});

$("#f-agree")?.addEventListener("change", () => {
  const checked = $("#f-agree").checked;
  $("#agree-card")?.classList.toggle("is-checked", checked);
  if (checked) setFieldError("agree", "");
});

$$("[data-jump]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = Number(btn.dataset.jump);
    if (target >= 1 && target <= 3) showJoinStep(target);
  });
});

function setFieldError(key, msgText, inputEl) {
  const errEl = $(`[data-err="${key}"]`);
  if (errEl) errEl.textContent = msgText || "";
  inputEl?.classList.toggle("is-bad", Boolean(msgText));
  return !msgText;
}

function validateJoinStep(step) {
  if (step === 1) {
    const name = normalizeName($("#f-name").value);
    const nameOk = setFieldError(
      "name",
      name.length >= 1 && name.length <= 32 ? "" : "请输入 1–32 个字符的会员名",
      $("#f-name")
    );
    let avatarOk = true;
    if (joinState.mode === "github") {
      avatarOk = syncGithubAvatar(true);
    } else if (!joinState.avatarUrl) {
      avatarOk = setFieldError("avatar", "请选择一个公开头像");
    }
    return nameOk && avatarOk;
  }

  if (step === 2) {
    const email = fEmail.value.trim().toLowerCase();
    const plate = normalizePlate(fPlate.value);
    const emailOk = setFieldError("email", EMAIL_RE.test(email) ? "" : "请输入有效的电子邮箱地址", fEmail);
    const plateOk = setFieldError(
      "plate",
      PLATE_RE.test(plate) ? "" : "请输入有效的车牌号（5–12 位，如 京A88888）",
      plateCombo
    );
    return emailOk && plateOk;
  }

  return setFieldError("agree", $("#f-agree").checked ? "" : "请先阅读并勾选同意《移动电子眼联盟加入协议》");
}

function showJoinStep(step) {
  joinState.step = step;
  $$(".step-panel").forEach((p) => p.classList.toggle("is-hidden", Number(p.dataset.panel) !== step));

  const meta = JOIN_META[step];
  $("#join-step-kicker").textContent = meta.kicker;
  $("#join-step-heading").textContent = meta.heading;
  $("#join-top-back").classList.toggle("is-hidden", step === 1);

  $$(".g1-progress-segments span").forEach((seg) => {
    const num = Number(seg.dataset.seg);
    seg.classList.toggle("is-active", num === step);
    seg.classList.toggle("is-done", num < step);
  });

  $("#join-back").classList.toggle("is-hidden", step === 1);
  $("#join-next").textContent = meta.next;

  const banner = $("#join-msg");
  banner.textContent = "";
  banner.classList.add("is-hidden");

  if (step === 3) {
    $("#sm-avatar").src = joinState.avatarUrl || FALLBACK_AVATAR;
    $("#sm-name").textContent = normalizeName($("#f-name").value);
    $("#sm-email").textContent = fEmail.value.trim().toLowerCase();
    $("#sm-plate").textContent = normalizePlate(fPlate.value);
    attachAvatarFallback($(".g1-confirm-hero"));
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

$("#join-back")?.addEventListener("click", () => {
  if (joinState.step > 1) showJoinStep(joinState.step - 1);
});

$("#join-top-back")?.addEventListener("click", () => {
  if (joinState.step > 1) showJoinStep(joinState.step - 1);
});

$("#join-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validateJoinStep(joinState.step)) return;

  if (joinState.step < 3) {
    showJoinStep(joinState.step + 1);
    return;
  }

  const nextBtn = $("#join-next");
  const banner = $("#join-msg");
  nextBtn.disabled = true;
  nextBtn.textContent = "正在生成会员编码…";
  banner.classList.add("is-hidden");

  try {
    const data = await apiRequest("/api/members", {
      method: "POST",
      body: JSON.stringify({
        displayName: normalizeName($("#f-name").value),
        email: fEmail.value.trim(),
        plateNumber: normalizePlate(fPlate.value),
        avatarUrl: joinState.avatarUrl,
        agreementAccepted: true,
      }),
    });

    const profile = {
      memberCode: data.member.memberCode,
      displayName: data.member.displayName,
      avatarUrl: data.member.avatarUrl,
      avatarSource: data.member.avatarSource,
      agreementVersion: data.member.agreementVersion,
    };

    setMyCard(profile);
    pushRecent(profile);
    renderJoinSuccess(profile);
  } catch (err) {
    banner.textContent = err.message;
    banner.classList.remove("is-hidden");
    nextBtn.disabled = false;
    nextBtn.textContent = JOIN_META[3].next;
  }
});

function renderJoinSuccess(profile) {
  $("#join-flow").classList.add("is-hidden");
  const done = $("#join-done");
  done.classList.remove("is-hidden");
  done.innerHTML = `
    <div class="done-hero">
      <div class="done-check" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>
      </div>
      <h3>欢迎加入移动电子眼联盟</h3>
      <p>您的公开身份卡已生成并保存至「个人」主页</p>
    </div>
    ${renderMemberPassHtml(profile, "新加入成员")}
    <div class="done-extra-actions">
      <button type="button" class="btn btn-tonal" id="done-open-profile">进入个人主页</button>
      <button type="button" class="btn btn-tonal" id="done-register-another">再注册一位</button>
    </div>
  `;

  bindMemberPassActions(done, profile);

  $("#done-open-profile")?.addEventListener("click", () => {
    switchView("profile");
  });

  $("#done-register-another")?.addEventListener("click", () => {
    resetJoinFlow();
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetJoinFlow() {
  $("#f-name").value = "";
  $("#name-counter").textContent = "0/32";
  fEmail.value = "";
  emailAssists.classList.add("is-hidden");
  fPlate.value = "";
  syncPlateProvinceBadge();
  $("#f-gh").value = "";
  $("#gh-status").classList.add("is-hidden");
  $("#f-agree").checked = false;
  $("#agree-card")?.classList.remove("is-checked");
  $$(".field-error").forEach((el) => (el.textContent = ""));
  $$(".m-input").forEach((el) => el.classList.remove("is-bad"));
  plateCombo?.classList.remove("is-bad");
  $("#join-next").disabled = false;

  joinState.mode = "preset";
  joinState.styleFilter = "all";
  $$("#style-pills .filter-chip").forEach((c) => c.classList.toggle("is-active", c.dataset.style === "all"));
  switchAvatarMode("preset");
  renderPresetGrid();

  $("#join-done").classList.add("is-hidden");
  $("#join-done").innerHTML = "";
  $("#join-flow").classList.remove("is-hidden");
  showJoinStep(1);
}

/* ==================== VIEW 3: PERSONAL PAGE (GOOGLE ONE iOS) ==================== */
function renderProfileView() {
  const card = getMyCard();
  const hasWrap = $("#profile-has-card");
  const noWrap = $("#profile-no-card");
  const rowPublic = $("#row-view-public");
  const rowForget = $("#row-forget-card");
  const bindTitle = $("#row-bind-title");
  const bindDesc = $("#row-bind-desc");

  if (!hasWrap || !noWrap) return;

  if (card) {
    noWrap.classList.add("is-hidden");
    hasWrap.classList.remove("is-hidden");
    rowPublic?.classList.remove("is-hidden");
    rowForget?.classList.remove("is-hidden");
    if (bindTitle) bindTitle.textContent = "切换本机保存的名片";
    if (bindDesc) bindDesc.textContent = `当前已绑定 ${card.memberCode}，可随时更换`;

    $("#prof-avatar").src = card.avatarUrl || FALLBACK_AVATAR;
    $("#prof-name").textContent = card.displayName;
    $("#prof-code").textContent = card.memberCode;
    attachAvatarFallback(hasWrap);
  } else {
    hasWrap.classList.add("is-hidden");
    noWrap.classList.remove("is-hidden");
    rowPublic?.classList.add("is-hidden");
    rowForget?.classList.add("is-hidden");
    if (bindTitle) bindTitle.textContent = "导入已有会员名片";
    if (bindDesc) bindDesc.textContent = "输入 8 位编码或车牌号保存至本机";
  }
}

$("#prof-copy-code-pill")?.addEventListener("click", () => {
  const card = getMyCard();
  if (card) copyText(card.memberCode, "会员编码已复制");
});

$("#prof-act-public")?.addEventListener("click", () => {
  const card = getMyCard();
  if (card) {
    switchView("lookup");
    performLookup(card.memberCode, "code");
  }
});

$("#prof-act-link")?.addEventListener("click", () => {
  const card = getMyCard();
  if (card) {
    copyText(`${window.location.origin}/?code=${encodeURIComponent(card.memberCode)}`, "查询直达链接已复制");
  }
});

$("#prof-act-share")?.addEventListener("click", () => {
  const card = getMyCard();
  if (card) shareProfile(card);
});

$("#row-view-public")?.addEventListener("click", () => {
  const card = getMyCard();
  if (card) {
    switchView("lookup");
    performLookup(card.memberCode, "code");
  }
});

$("#row-privacy")?.addEventListener("click", () => $("#privacy-dlg")?.showModal());
$("#row-agreement")?.addEventListener("click", () => $("#agreement-dlg")?.showModal());

$("#row-forget-card")?.addEventListener("click", () => {
  storage.remove("meea_my_card");
  renderMyCardBanner();
  renderProfileView();
  showToast("已移除本机名片（不影响云端档案）");
});

/* Bind / Import Existing Member by Code or Plate */
let bindComposing = false;

function openBindSheet() {
  const dlg = $("#bind-dlg");
  $("#bind-code-input").value = "";
  $("#bind-err").textContent = "";
  $("#bind-code-input").classList.remove("is-bad");
  dlg?.showModal();
  $("#bind-code-input")?.focus();
}

$("#open-bind-btn")?.addEventListener("click", openBindSheet);
$("#row-bind-code")?.addEventListener("click", openBindSheet);
$("#bind-close-btn")?.addEventListener("click", () => $("#bind-dlg")?.close());
$("#bind-cancel-btn")?.addEventListener("click", () => $("#bind-dlg")?.close());

$("#bind-code-input")?.addEventListener("compositionstart", () => {
  bindComposing = true;
});

$("#bind-code-input")?.addEventListener("compositionend", () => {
  bindComposing = false;
  $("#bind-code-input").value = cleanLookupQuery($("#bind-code-input").value);
});

$("#bind-code-input")?.addEventListener("input", (e) => {
  if (!e.isComposing && !bindComposing) {
    $("#bind-code-input").value = cleanLookupQuery($("#bind-code-input").value);
  }
  $("#bind-err").textContent = "";
  $("#bind-code-input").classList.remove("is-bad");
});

$("#bind-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = $("#bind-code-input");
  const errEl = $("#bind-err");
  const submitBtn = $("#bind-submit-btn");
  const query = cleanLookupQuery(input.value);
  input.value = query;

  const isPlate = hasPlateChars(query);
  const valid = isPlate ? PLATE_RE.test(query) : CODE_RE.test(query) || PLATE_RE.test(query);
  if (!valid) {
    errEl.textContent = "请输入正确的 8 位会员编码或车牌号（如 京A88888）";
    input.classList.add("is-bad");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "正在查验…";
  errEl.textContent = "";

  try {
    const mode = isPlate ? "plate" : "auto";
    const data = await apiRequest(
      `/api/public/lookup?q=${encodeURIComponent(query)}&type=${encodeURIComponent(mode)}`
    );
    setMyCard(data.profile);
    pushRecent(data.profile);
    $("#bind-dlg")?.close();
    showToast(`已保存 ${data.profile.displayName} (${data.profile.memberCode}) 的名片`);
  } catch (err) {
    errEl.textContent =
      err.status === 404
        ? isPlate
          ? "未找到该车牌号关联的联盟会员"
          : "未找到该会员编码对应的公开档案"
        : err.message;
    input.classList.add("is-bad");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "查找并保存";
  }
});

/* Cancel Membership Sheet (Email-Only Verification) */
function openCancelSheet() {
  const dlg = $("#cancel-dlg");
  const card = getMyCard();
  $("#c-code").value = card ? card.memberCode : "";
  $("#c-cred").value = "";
  $("#cancel-msg").classList.add("is-hidden");
  $("#cancel-confirm-err").classList.add("is-hidden");
  $("#cancel-step-form").classList.remove("is-hidden");
  $("#cancel-step-confirm").classList.add("is-hidden");
  $("#profile-cancel-ok")?.classList.add("is-hidden");
  dlg?.showModal();
  if (card) {
    $("#c-cred")?.focus();
  } else {
    $("#c-code")?.focus();
  }
}

$("#row-cancel-member")?.addEventListener("click", openCancelSheet);
$("#cancel-close-btn")?.addEventListener("click", () => $("#cancel-dlg")?.close());
$("#cancel-abort-btn")?.addEventListener("click", () => $("#cancel-dlg")?.close());

$("#c-code")?.addEventListener("input", () => {
  $("#c-code").value = cleanCode($("#c-code").value);
});

$("#cancel-next-btn")?.addEventListener("click", () => {
  const errBanner = $("#cancel-msg");
  errBanner.classList.add("is-hidden");

  const code = cleanCode($("#c-code").value);
  const email = $("#c-cred").value.trim().toLowerCase();
  $("#c-code").value = code;

  if (!CODE_RE.test(code)) {
    errBanner.textContent = "请输入正确的 8 位大写字母与数字会员编码";
    errBanner.classList.remove("is-hidden");
    $("#c-code").focus();
    return;
  }

  if (!EMAIL_RE.test(email)) {
    errBanner.textContent = "请输入注册时填写的有效电子邮箱（不支持仅凭车牌注销）";
    errBanner.classList.remove("is-hidden");
    $("#c-cred").focus();
    return;
  }

  $("#dlg-code").textContent = code;
  $("#cancel-confirm-err").classList.add("is-hidden");
  $("#cancel-step-form").classList.add("is-hidden");
  $("#cancel-step-confirm").classList.remove("is-hidden");
});

$("#cancel-back-btn")?.addEventListener("click", () => {
  $("#cancel-step-confirm").classList.add("is-hidden");
  $("#cancel-step-form").classList.remove("is-hidden");
});

$("#cancel-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = cleanCode($("#c-code").value);
  const email = $("#c-cred").value.trim().toLowerCase();
  const confirmErr = $("#cancel-confirm-err");
  const submitBtn = $("#cancel-submit-btn");

  confirmErr.classList.add("is-hidden");
  submitBtn.disabled = true;
  submitBtn.textContent = "正在注销…";

  try {
    await apiRequest(`/api/members/${encodeURIComponent(code)}`, {
      method: "DELETE",
      body: JSON.stringify({ email }),
    });

    removeRecent(code);
    clearMyCardIfMatch(code);

    if (cleanCode(codeInput.value) === code) {
      lookupResult.innerHTML = "";
      lookupIntro?.classList.remove("is-hidden");
    }

    $("#cancel-dlg")?.close();
    const okBanner = $("#profile-cancel-ok");
    if (okBanner) {
      okBanner.textContent = `会员 ${code} 已永久注销，公开查询入口已即刻失效。`;
      okBanner.classList.remove("is-hidden");
    }
    showToast(`会员 ${code} 已注销`);
  } catch (err) {
    confirmErr.textContent = err.message;
    confirmErr.classList.remove("is-hidden");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "确认永久注销";
  }
});

/* ==================== INIT ==================== */
renderProvinceGrid();
renderPresetGrid();
showJoinStep(1);
syncPlateProvinceBadge();
syncLookupUi("");
renderMyCardBanner();
renderRecentList();
renderProfileView();

const urlParams = new URLSearchParams(window.location.search);
const initialCode = cleanCode(urlParams.get("code"));
const initialPlate = normalizePlate(urlParams.get("plate"));
const initialHash = window.location.hash.slice(1);

if (initialPlate) {
  switchView("lookup", false);
  performLookup(initialPlate, "plate");
} else if (initialCode) {
  switchView("lookup", false);
  performLookup(initialCode, "code");
} else {
  switchView(initialHash || "lookup", false);
}
