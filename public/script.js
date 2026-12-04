let activeMember = null;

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

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function showMemberCard(member) {
  activeMember = member;
  const card = document.getElementById("member-card");
  document.getElementById("card-member-code").textContent = member.memberCode;
  document.getElementById("card-email").textContent = member.email;
  document.getElementById("card-plate").textContent = member.plateNumber;
  document.getElementById("card-created").textContent = formatDate(member.createdAt);

  // Reset cancel confirmation UI
  document.getElementById("cancel-member-btn").classList.remove("is-hidden");
  document.getElementById("cancel-confirm-box").classList.add("is-hidden");
  setFeedback(document.getElementById("card-feedback"), "");

  card.classList.remove("is-hidden");
  localStorage.setItem("meea-last-member-code", member.memberCode);
}

function hideMemberCard() {
  activeMember = null;
  document.getElementById("member-card").classList.add("is-hidden");
  localStorage.removeItem("meea-last-member-code");
}

function initTabs() {
  const buttons = document.querySelectorAll(".tab-btn");
  const panels = {
    register: document.getElementById("panel-register"),
    manage: document.getElementById("panel-manage"),
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      Object.entries(panels).forEach(([key, panel]) => {
        panel.classList.toggle("is-hidden", key !== target);
      });
    });
  });
}

async function handleRegister(event) {
  event.preventDefault();
  const emailInput = document.getElementById("reg-email");
  const plateInput = document.getElementById("reg-plate");
  const submitBtn = document.getElementById("reg-submit");
  const feedback = document.getElementById("reg-feedback");

  const email = emailInput.value.trim();
  const plateNumber = plateInput.value.trim();

  if (!email || !plateNumber) {
    setFeedback(feedback, "请完整填写电子邮箱和车牌号", "error");
    return;
  }

  submitBtn.disabled = true;
  setFeedback(feedback, "正在注册并生成会员码…");

  try {
    const data = await apiRequest("/api/members", {
      method: "POST",
      body: JSON.stringify({ email, plateNumber }),
    });
    setFeedback(feedback, "注册成功，已生成专属会员码", "success");
    emailInput.value = "";
    plateInput.value = "";
    showMemberCard(data.member);
  } catch (err) {
    setFeedback(feedback, err.message, "error");
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleLookup(event) {
  event.preventDefault();
  const queryInput = document.getElementById("lookup-query");
  const submitBtn = document.getElementById("lookup-submit");
  const feedback = document.getElementById("lookup-feedback");

  const q = queryInput.value.trim();
  if (!q) {
    setFeedback(feedback, "请输入会员码、邮箱或车牌号", "error");
    return;
  }

  submitBtn.disabled = true;
  setFeedback(feedback, "正在查询…");

  try {
    const data = await apiRequest(`/api/members?q=${encodeURIComponent(q)}`);
    setFeedback(feedback, "已找到会员记录", "success");
    showMemberCard(data.member);
  } catch (err) {
    setFeedback(feedback, err.message, "error");
    hideMemberCard();
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleCancelMember() {
  if (!activeMember) return;
  const confirmBtn = document.getElementById("confirm-cancel-btn");
  const cardFeedback = document.getElementById("card-feedback");
  const regFeedback = document.getElementById("reg-feedback");
  const lookupFeedback = document.getElementById("lookup-feedback");

  confirmBtn.disabled = true;
  setFeedback(cardFeedback, "正在注销…");

  try {
    const code = activeMember.memberCode;
    await apiRequest(`/api/members/${encodeURIComponent(code)}`, {
      method: "DELETE",
    });
    hideMemberCard();
    const msg = `会员 ${code} 已成功注销`;
    setFeedback(regFeedback, msg, "success");
    setFeedback(lookupFeedback, msg, "success");
  } catch (err) {
    setFeedback(cardFeedback, err.message, "error");
  } finally {
    confirmBtn.disabled = false;
  }
}

async function handleCopyCode() {
  if (!activeMember) return;
  const btn = document.getElementById("copy-code-btn");
  const cardFeedback = document.getElementById("card-feedback");
  try {
    await navigator.clipboard.writeText(activeMember.memberCode);
    btn.textContent = "已复制";
    setFeedback(cardFeedback, "会员码已复制到剪贴板", "success");
    setTimeout(() => {
      btn.textContent = "复制";
    }, 1500);
  } catch {
    setFeedback(cardFeedback, "复制失败，请手动选中复制", "error");
  }
}

async function restoreLastMember() {
  const lastCode = localStorage.getItem("meea-last-member-code");
  if (!lastCode || !/^[0-9A-Z]{8}$/.test(lastCode)) return;
  try {
    const data = await apiRequest(`/api/members/${encodeURIComponent(lastCode)}`);
    showMemberCard(data.member);
  } catch {
    localStorage.removeItem("meea-last-member-code");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initTabs();

  document.getElementById("register-form")?.addEventListener("submit", handleRegister);
  document.getElementById("lookup-form")?.addEventListener("submit", handleLookup);
  document.getElementById("copy-code-btn")?.addEventListener("click", handleCopyCode);

  document.getElementById("cancel-member-btn")?.addEventListener("click", () => {
    document.getElementById("cancel-member-btn").classList.add("is-hidden");
    document.getElementById("cancel-confirm-box").classList.remove("is-hidden");
  });

  document.getElementById("abort-cancel-btn")?.addEventListener("click", () => {
    document.getElementById("cancel-confirm-box").classList.add("is-hidden");
    document.getElementById("cancel-member-btn").classList.remove("is-hidden");
  });

  document.getElementById("confirm-cancel-btn")?.addEventListener("click", handleCancelMember);

  restoreLastMember();
});
