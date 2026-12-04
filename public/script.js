const DICEBEAR_STYLES = [
  "shapes",
  "identicon",
  "bottts-neutral",
  "thumbs",
  "rings",
  "glass",
];

let currentPublicProfile = null;
let avatarMode = "preset"; // "preset" | "github"
let selectedAvatarUrl = "";
let presetBatchCounter = 0;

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
    throw new Error(body?.message || `请求失败 (${res.status})`);
  }
  return body.data;
}

function setFeedback(el, message, type = "") {
  if (!el) return;
  el.textContent = message;
  el.classList.remove("is-success", "is-error");
  if (type === "success") el.classList.add("is-success");
  if (type === "error") el.classList.add("is-error");
}

function switchTab(target) {
  const buttons = document.querySelectorAll(".tab-btn");
  const panels = {
    public: document.getElementById("panel-public"),
    register: document.getElementById("panel-register"),
    cancel: document.getElementById("panel-cancel"),
  };

  buttons.forEach((btn) => {
    const active = btn.dataset.tab === target;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  Object.entries(panels).forEach(([key, panel]) => {
    panel.classList.toggle("is-hidden", key !== target);
  });

  const profileCard = document.getElementById("public-profile-card");
  if (target !== "public") {
    profileCard.classList.add("is-hidden");
  } else if (currentPublicProfile) {
    profileCard.classList.remove("is-hidden");
  }
}

function showPublicProfile(profile) {
  currentPublicProfile = profile;
  const card = document.getElementById("public-profile-card");
  const avatarImg = document.getElementById("public-avatar");
  avatarImg.src = profile.avatarUrl || "";
  avatarImg.alt = `${profile.displayName} 的公开头像`;
  document.getElementById("public-display-name").textContent = profile.displayName;
  document.getElementById("public-member-code").textContent = profile.memberCode;
  card.classList.remove("is-hidden");

  // Update URL query for easy sharing without reload
  const nextUrl = `${window.location.pathname}?code=${encodeURIComponent(profile.memberCode)}`;
  window.history.replaceState(null, "", nextUrl);
}

function hidePublicProfile() {
  currentPublicProfile = null;
  document.getElementById("public-profile-card").classList.add("is-hidden");
}

/* ==================== Public Avatar Picker ==================== */

function randomSeed() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return `meea_${presetBatchCounter}_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

function renderPresetAvatars() {
  presetBatchCounter += 1;
  const grid = document.getElementById("avatar-preset-grid");
  if (!grid) return;

  const options = DICEBEAR_STYLES.map((style) => {
    const seed = randomSeed();
    return {
      style,
      url: `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}`,
    };
  });

  selectedAvatarUrl = options[0].url;

  grid.innerHTML = options
    .map(
      (opt, idx) => `
      <button
        type="button"
        class="avatar-option ${idx === 0 ? "is-selected" : ""}"
        role="radio"
        aria-checked="${idx === 0 ? "true" : "false"}"
        data-avatar-url="${opt.url}"
        title="公开头像 (${opt.style})"
      >
        <img src="${opt.url}" alt="公开头像选项 ${idx + 1}" loading="lazy" />
      </button>
    `
    )
    .join("");
}

function setAvatarMode(mode) {
  avatarMode = mode;
  document.getElementById("avatar-mode-preset").classList.toggle("is-active", mode === "preset");
  document.getElementById("avatar-mode-github").classList.toggle("is-active", mode === "github");
  document.getElementById("avatar-preset-box").classList.toggle("is-hidden", mode !== "preset");
  document.getElementById("avatar-github-box").classList.toggle("is-hidden", mode !== "github");

  if (mode === "preset") {
    const selectedBtn = document.querySelector("#avatar-preset-grid .avatar-option.is-selected");
    selectedAvatarUrl = selectedBtn?.dataset.avatarUrl || "";
  } else {
    updateGithubPreview(false);
  }
}

function updateGithubPreview(showError) {
  const input = document.getElementById("github-username-input");
  const wrap = document.getElementById("github-preview-wrap");
  const img = document.getElementById("github-preview-img");
  const text = document.getElementById("github-preview-text");
  const feedback = document.getElementById("reg-feedback");

  const username = (input?.value || "").trim();
  if (!username) {
    selectedAvatarUrl = "";
    wrap.classList.add("is-hidden");
    if (showError) setFeedback(feedback, "请输入有效的 GitHub 用户名", "error");
    return false;
  }

  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(username)) {
    selectedAvatarUrl = "";
    wrap.classList.add("is-hidden");
    if (showError) setFeedback(feedback, "GitHub 用户名格式不正确", "error");
    return false;
  }

  const url = `https://github.com/${username}.png`;
  selectedAvatarUrl = url;
  img.src = url;
  text.textContent = `已引用 GitHub 公开头像：@${username}`;
  wrap.classList.remove("is-hidden");
  setFeedback(feedback, "");
  return true;
}

/* ==================== Handlers ==================== */

async function performPublicLookup(rawCode) {
  const input = document.getElementById("public-code-input");
  const btn = document.getElementById("public-lookup-btn");
  const feedback = document.getElementById("public-feedback");

  const code = String(rawCode || "").trim().toUpperCase();
  if (input) input.value = code;

  if (!/^[0-9A-Z]{8}$/.test(code)) {
    setFeedback(feedback, "请输入 8 位大写字母与数字组成的会员编码", "error");
    hidePublicProfile();
    return;
  }

  btn.disabled = true;
  setFeedback(feedback, "正在查询公开档案…");

  try {
    const data = await apiRequest(`/api/public/members/${encodeURIComponent(code)}`);
    setFeedback(feedback, "查询成功", "success");
    showPublicProfile(data.profile);
  } catch (err) {
    setFeedback(feedback, err.message, "error");
    hidePublicProfile();
  } finally {
    btn.disabled = false;
  }
}

async function handleRegister(event) {
  event.preventDefault();
  const nameInput = document.getElementById("reg-name");
  const emailInput = document.getElementById("reg-email");
  const plateInput = document.getElementById("reg-plate");
  const agreementInput = document.getElementById("reg-agreement");
  const submitBtn = document.getElementById("reg-submit");
  const feedback = document.getElementById("reg-feedback");

  const displayName = nameInput.value.trim();
  const email = emailInput.value.trim();
  const plateNumber = plateInput.value.trim();

  if (avatarMode === "github" && !updateGithubPreview(true)) {
    return;
  }

  if (!displayName || !email || !plateNumber) {
    setFeedback(feedback, "请完整填写会员名、电子邮箱与车牌号", "error");
    return;
  }

  if (!selectedAvatarUrl) {
    setFeedback(feedback, "请选择一个公开头像", "error");
    return;
  }

  if (!agreementInput.checked) {
    setFeedback(feedback, "请先勾选同意《移动电子眼联盟加入协议》", "error");
    return;
  }

  submitBtn.disabled = true;
  setFeedback(feedback, "正在提交注册并生成 8 位会员编码…");

  try {
    const data = await apiRequest("/api/members", {
      method: "POST",
      body: JSON.stringify({
        displayName,
        email,
        plateNumber,
        avatarUrl: selectedAvatarUrl,
        agreementAccepted: true,
      }),
    });

    nameInput.value = "";
    emailInput.value = "";
    plateInput.value = "";
    agreementInput.checked = false;
    setFeedback(feedback, `注册成功，您的会员编码为 ${data.member.memberCode}`, "success");

    // Switch to public profile card so the new member immediately sees their public badge
    switchTab("public");
    document.getElementById("public-code-input").value = data.member.memberCode;
    setFeedback(
      document.getElementById("public-feedback"),
      `欢迎加入移动电子眼联盟！请妥善保存您的会员编码 ${data.member.memberCode}`,
      "success"
    );
    showPublicProfile(data.member);
  } catch (err) {
    setFeedback(feedback, err.message, "error");
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleCancelSubmit(event) {
  event.preventDefault();
  const codeInput = document.getElementById("cancel-code");
  const credInput = document.getElementById("cancel-credential");
  const confirmBtn = document.getElementById("cancel-confirm-btn");
  const feedback = document.getElementById("cancel-feedback");

  const code = codeInput.value.trim().toUpperCase();
  const credential = credInput.value.trim();

  if (!/^[0-9A-Z]{8}$/.test(code)) {
    setFeedback(feedback, "请输入正确的 8 位会员编码", "error");
    return;
  }

  if (!credential) {
    setFeedback(feedback, "请输入注册邮箱或车牌号进行身份核验", "error");
    return;
  }

  confirmBtn.disabled = true;
  setFeedback(feedback, "正在核验并注销会员…");

  try {
    await apiRequest(`/api/members/${encodeURIComponent(code)}`, {
      method: "DELETE",
      body: JSON.stringify({ credential }),
    });

    codeInput.value = "";
    credInput.value = "";
    document.getElementById("cancel-confirm-box").classList.add("is-hidden");
    document.getElementById("cancel-step1-btn").classList.remove("is-hidden");

    if (currentPublicProfile?.memberCode === code) {
      hidePublicProfile();
    }

    setFeedback(feedback, `会员 ${code} 已成功注销，公开查询已失效`, "success");
  } catch (err) {
    setFeedback(feedback, err.message, "error");
  } finally {
    confirmBtn.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Auto-uppercase mono inputs
  document.querySelectorAll(".mono-input").forEach((el) => {
    el.addEventListener("input", () => {
      el.value = el.value.toUpperCase().replace(/[^0-9A-Z]/g, "");
    });
  });

  // Public lookup
  document.getElementById("public-lookup-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    performPublicLookup(document.getElementById("public-code-input").value);
  });

  // Copy buttons on public card
  document.getElementById("copy-public-code-btn")?.addEventListener("click", async () => {
    if (!currentPublicProfile) return;
    const btn = document.getElementById("copy-public-code-btn");
    try {
      await navigator.clipboard.writeText(currentPublicProfile.memberCode);
      btn.textContent = "已复制";
      setTimeout(() => {
        btn.textContent = "复制编码";
      }, 1500);
    } catch {
      // Ignore clipboard failure
    }
  });

  document.getElementById("copy-public-link-btn")?.addEventListener("click", async () => {
    if (!currentPublicProfile) return;
    const btn = document.getElementById("copy-public-link-btn");
    const shareUrl = `${window.location.origin}/?code=${encodeURIComponent(currentPublicProfile.memberCode)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      btn.textContent = "已复制链接";
      setTimeout(() => {
        btn.textContent = "复制查询链接";
      }, 1500);
    } catch {
      // Ignore clipboard failure
    }
  });

  // Public Avatar Picker
  renderPresetAvatars();

  document.getElementById("avatar-preset-grid")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".avatar-option");
    if (!btn) return;
    document.querySelectorAll("#avatar-preset-grid .avatar-option").forEach((b) => {
      const selected = b === btn;
      b.classList.toggle("is-selected", selected);
      b.setAttribute("aria-checked", String(selected));
    });
    selectedAvatarUrl = btn.dataset.avatarUrl || "";
  });

  document.getElementById("avatar-shuffle-btn")?.addEventListener("click", renderPresetAvatars);
  document.getElementById("avatar-mode-preset")?.addEventListener("click", () => setAvatarMode("preset"));
  document.getElementById("avatar-mode-github")?.addEventListener("click", () => setAvatarMode("github"));
  document.getElementById("github-preview-btn")?.addEventListener("click", () => updateGithubPreview(true));

  // Register form
  document.getElementById("register-form")?.addEventListener("submit", handleRegister);

  // Cancel form (two-step confirmation)
  document.getElementById("cancel-step1-btn")?.addEventListener("click", () => {
    const code = document.getElementById("cancel-code").value.trim().toUpperCase();
    const cred = document.getElementById("cancel-credential").value.trim();
    const feedback = document.getElementById("cancel-feedback");
    if (!/^[0-9A-Z]{8}$/.test(code) || !cred) {
      setFeedback(feedback, "请先填写 8 位会员编码以及注册邮箱或车牌号", "error");
      return;
    }
    setFeedback(feedback, "");
    document.getElementById("cancel-step1-btn").classList.add("is-hidden");
    document.getElementById("cancel-confirm-box").classList.remove("is-hidden");
  });

  document.getElementById("cancel-abort-btn")?.addEventListener("click", () => {
    document.getElementById("cancel-confirm-box").classList.add("is-hidden");
    document.getElementById("cancel-step1-btn").classList.remove("is-hidden");
  });

  document.getElementById("cancel-form")?.addEventListener("submit", handleCancelSubmit);

  // Support direct public share links: https://meea.top/?code=XXXXXXXX
  const urlCode = new URLSearchParams(window.location.search).get("code");
  if (urlCode) {
    switchTab("public");
    performPublicLookup(urlCode);
  }
});
