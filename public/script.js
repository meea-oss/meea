const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const STYLES = ["shapes", "identicon", "bottts-neutral", "thumbs", "rings", "glass"];
const CODE_RE = /^[0-9A-Z]{8}$/;
const TITLES = { lookup: "公开查询", join: "加入联盟", manage: "会员管理" };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- utils ---------- */
async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", ...(opts.headers || {}) } });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const e = new Error(body?.message || `请求失败 (${res.status})`);
    e.status = res.status;
    throw e;
  }
  return body.data;
}
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-on"), 1800);
}
async function copy(text, okMsg) {
  try { await navigator.clipboard.writeText(text); toast(okMsg); } catch { toast("复制失败，请手动复制"); }
}
async function share(code, name) {
  const url = `${location.origin}/?code=${code}`;
  if (navigator.share) {
    try { await navigator.share({ title: `${name} · 移动电子眼联盟`, text: `会员编码 ${code}`, url }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  copy(url, "查询链接已复制");
}
const store = {
  get: () => { try { return JSON.parse(localStorage.getItem("meea_recent") || "[]"); } catch { return []; } },
  set: (v) => { try { localStorage.setItem("meea_recent", JSON.stringify(v)); } catch {} },
};

/* ---------- navigation ---------- */
function go(tab, push = true) {
  $$(".view").forEach((v) => v.classList.toggle("is-hidden", v.dataset.view !== tab));
  $$("[data-tab]").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === tab));
  $("#topbar-title").textContent = TITLES[tab];
  if (push && location.hash !== `#${tab}`) history.pushState(null, "", `#${tab}`);
  window.scrollTo({ top: 0 });
}
addEventListener("popstate", () => go(location.hash.slice(1) in TITLES ? location.hash.slice(1) : "lookup", false));
$$("[data-tab]").forEach((b) => b.addEventListener("click", () => go(b.dataset.tab)));

/* ---------- member card ---------- */
function memberCard(p, badge = "联盟认证成员") {
  return `<article class="member-card">
    <div class="mc-top"><span>MEEA · MEMBER</span><span class="mc-badge">✓ ${esc(badge)}</span></div>
    <div class="mc-id"><img src="${esc(p.avatarUrl || "")}" alt="${esc(p.displayName)} 的头像" /><div><small>会员名</small><h3>${esc(p.displayName)}</h3></div></div>
    <small style="opacity:.75">会员编码</small>
    <div class="mc-code">${esc(p.memberCode)}</div>
  </article>
  <div class="result-actions">
    <button class="btn btn-ghost" data-act="copy">复制编码</button>
    <button class="btn btn-primary" data-act="share">分享</button>
  </div>`;
}
function bindCardActions(root, p) {
  $('[data-act="copy"]', root)?.addEventListener("click", () => copy(p.memberCode, "编码已复制"));
  $('[data-act="share"]', root)?.addEventListener("click", () => share(p.memberCode, p.displayName));
}

/* ---------- lookup ---------- */
const codeInput = $("#code-input");
const msg = $("#lookup-msg");
function setLookupMsg(text, bad) {
  msg.textContent = text;
  msg.classList.toggle("is-error", !!bad);
  codeInput.classList.toggle("is-bad", !!bad);
}
function clean(v) { return String(v).toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 8); }
codeInput.addEventListener("input", () => {
  codeInput.value = clean(codeInput.value);
  $("#code-bar").style.width = `${(codeInput.value.length / 8) * 100}%`;
  setLookupMsg("由 0–9 与 A–Z 组成，共 8 位");
  if (codeInput.value.length === 8) lookup(codeInput.value);
});
$("#paste-btn").addEventListener("click", async () => {
  try {
    codeInput.value = clean(await navigator.clipboard.readText());
    codeInput.dispatchEvent(new Event("input"));
  } catch { toast("无法读取剪贴板，请手动粘贴"); codeInput.focus(); }
});
$("#lookup-form").addEventListener("submit", (e) => { e.preventDefault(); lookup(codeInput.value); });

let lookupSeq = 0;
async function lookup(raw) {
  const code = clean(raw);
  codeInput.value = code;
  $("#code-bar").style.width = `${(code.length / 8) * 100}%`;
  const out = $("#lookup-result");
  if (!CODE_RE.test(code)) { setLookupMsg(`还差 ${8 - code.length} 位，请输入完整的 8 位会员编码`, true); out.innerHTML = ""; return; }
  const seq = ++lookupSeq;
  const btn = $("#lookup-btn");
  btn.disabled = true;
  btn.textContent = "查询中…";
  out.innerHTML = '<div class="skeleton" aria-label="加载中"></div>';
  codeInput.blur();
  try {
    const data = await api(`/api/public/members/${encodeURIComponent(code)}`);
    if (seq !== lookupSeq) return;
    const p = data.profile;
    setLookupMsg("查询成功");
    out.innerHTML = memberCard(p) + '<p class="scope">公开范围：会员名、会员编码、公开头像（依据联盟加入协议）</p>';
    bindCardActions(out, p);
    history.replaceState(null, "", `?code=${code}#lookup`);
    pushRecent(p);
  } catch (err) {
    if (seq !== lookupSeq) return;
    const nf = err.status === 404;
    setLookupMsg(nf ? "未找到该会员" : err.message, true);
    out.innerHTML = `<div class="card state"><div class="emoji">${nf ? "🔍" : "⚠️"}</div><h3>${nf ? "未找到该会员" : "查询失败"}</h3><p>${nf ? "请核对编码是否正确，或该会员已注销。" : esc(err.message)}</p></div>`;
  } finally {
    if (seq === lookupSeq) { btn.disabled = false; btn.textContent = "查询"; }
  }
}
function pushRecent(p) {
  const list = store.get().filter((x) => x.memberCode !== p.memberCode);
  list.unshift({ memberCode: p.memberCode, avatarUrl: p.avatarUrl });
  store.set(list.slice(0, 6));
  renderRecent();
}
function renderRecent() {
  const list = store.get();
  $("#recent").classList.toggle("is-hidden", !list.length);
  $("#recent-list").innerHTML = list
    .map((x) => `<li><button type="button" data-code="${esc(x.memberCode)}"><img src="${esc(x.avatarUrl || "")}" alt="" />${esc(x.memberCode)}</button></li>`)
    .join("");
}
$("#recent-list").addEventListener("click", (e) => {
  const b = e.target.closest("[data-code]");
  if (b) lookup(b.dataset.code);
});
$("#recent-clear").addEventListener("click", () => { store.set([]); renderRecent(); });

/* ---------- join wizard ---------- */
const J = { step: 1, mode: "preset", avatar: "", batch: 0 };
const NAME_OK = (v) => v.length >= 1 && v.length <= 32;
const EMAIL_OK = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const PLATE_OK = (v) => /^[\u4e00-\u9fa5A-Z0-9·-]{5,12}$/.test(v.replace(/\s+/g, "").toUpperCase());
const GH_OK = (v) => /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(v);

function seed() {
  const b = new Uint8Array(4);
  crypto.getRandomValues(b);
  return `meea_${J.batch}_${[...b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}
function renderAvatars() {
  J.batch++;
  const opts = STYLES.map((s) => `https://api.dicebear.com/9.x/${s}/svg?seed=${encodeURIComponent(seed())}`);
  J.avatar = opts[0];
  $("#avatar-grid").innerHTML = opts
    .map((u, i) => `<button type="button" role="radio" class="avatar-option ${i ? "" : "is-selected"}" aria-checked="${!i}" data-url="${u}"><img src="${u}" alt="头像 ${i + 1}" loading="lazy" /></button>`)
    .join("");
  syncPreview();
}
function syncPreview() {
  $("#pv-avatar").src = J.avatar || "";
  $("#pv-name").textContent = $("#f-name").value.trim() || "你的会员名";
}
$("#avatar-grid").addEventListener("click", (e) => {
  const b = e.target.closest(".avatar-option");
  if (!b) return;
  $$(".avatar-option").forEach((x) => { x.classList.toggle("is-selected", x === b); x.setAttribute("aria-checked", x === b); });
  J.avatar = b.dataset.url;
  syncPreview();
});
$("#shuffle-btn").addEventListener("click", renderAvatars);
function setMode(m) {
  J.mode = m;
  $("#mode-preset").classList.toggle("is-active", m === "preset");
  $("#mode-github").classList.toggle("is-active", m === "github");
  $("#box-preset").classList.toggle("is-hidden", m !== "preset");
  $("#box-github").classList.toggle("is-hidden", m !== "github");
  if (m === "preset") J.avatar = $(".avatar-option.is-selected")?.dataset.url || "";
  else ghSync();
  syncPreview();
}
$("#mode-preset").addEventListener("click", () => setMode("preset"));
$("#mode-github").addEventListener("click", () => setMode("github"));
function ghSync() {
  const v = $("#f-gh").value.trim();
  J.avatar = GH_OK(v) ? `https://github.com/${v}.png` : "";
  syncPreview();
}
$("#f-gh").addEventListener("input", ghSync);
$("#f-name").addEventListener("input", syncPreview);

function fieldErr(key, text, input) {
  const el = $(`[data-err="${key}"]`);
  if (el) el.textContent = text || "";
  input?.classList.toggle("is-bad", !!text);
  return !text;
}
function validate(step) {
  if (step === 1) {
    const name = $("#f-name").value.trim().replace(/\s+/g, " ");
    let ok = fieldErr("name", NAME_OK(name) ? "" : "请输入 1–32 个字符的会员名", $("#f-name"));
    ok = fieldErr("avatar", J.avatar ? "" : J.mode === "github" ? "请输入有效的 GitHub 用户名" : "请选择一个头像") && ok;
    return ok;
  }
  if (step === 2) {
    let ok = fieldErr("email", EMAIL_OK($("#f-email").value.trim()) ? "" : "邮箱格式不正确", $("#f-email"));
    ok = fieldErr("plate", PLATE_OK($("#f-plate").value.trim()) ? "" : "车牌号格式不正确（5–12 位）", $("#f-plate")) && ok;
    return ok;
  }
  return fieldErr("agree", $("#f-agree").checked ? "" : "请先同意加入协议");
}
function showStep(n) {
  J.step = n;
  $$(".step-panel").forEach((p) => p.classList.toggle("is-hidden", +p.dataset.panel !== n));
  $$(".step").forEach((s) => {
    const i = +s.dataset.step;
    s.classList.toggle("is-active", i === n);
    s.classList.toggle("is-done", i < n);
    s.firstElementChild.textContent = i < n ? "✓" : i;
  });
  $("#join-back").style.visibility = n === 1 ? "hidden" : "visible";
  $("#join-next").textContent = n === 3 ? "同意并加入" : "下一步";
  $("#join-msg").textContent = "";
  if (n === 3) {
    $("#sm-avatar").src = J.avatar;
    $("#sm-name").textContent = $("#f-name").value.trim();
    $("#sm-email").textContent = $("#f-email").value.trim();
    $("#sm-plate").textContent = $("#f-plate").value.trim().replace(/\s+/g, "").toUpperCase();
  }
  scrollTo({ top: 0, behavior: "smooth" });
}
$("#join-back").addEventListener("click", () => J.step > 1 && showStep(J.step - 1));
$("#join-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validate(J.step)) return;
  if (J.step < 3) return showStep(J.step + 1);
  const btn = $("#join-next");
  btn.disabled = true;
  btn.textContent = "提交中…";
  try {
    const data = await api("/api/members", {
      method: "POST",
      body: JSON.stringify({
        displayName: $("#f-name").value.trim().replace(/\s+/g, " "),
        email: $("#f-email").value.trim(),
        plateNumber: $("#f-plate").value.trim(),
        avatarUrl: J.avatar,
        agreementAccepted: true,
      }),
    });
    finishJoin(data.member);
  } catch (err) {
    $("#join-msg").textContent = err.message;
    btn.disabled = false;
    btn.textContent = "同意并加入";
  }
});
function finishJoin(m) {
  const p = { memberCode: m.memberCode, displayName: m.displayName || $("#f-name").value.trim(), avatarUrl: m.avatarUrl || J.avatar };
  $("#join-flow").classList.add("is-hidden");
  const done = $("#join-done");
  done.classList.remove("is-hidden");
  done.innerHTML = `<div class="done"><div class="check-ring"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></div>
    <h2>欢迎加入联盟</h2><p>请妥善保存你的会员编码</p>${memberCard(p, "新会员")}
    <div class="result-actions"><button class="btn btn-ghost" id="done-lookup">查看公开档案</button></div></div>`;
  bindCardActions(done, p);
  $("#done-lookup").addEventListener("click", () => { go("lookup"); lookup(p.memberCode); });
  pushRecent(p);
  scrollTo({ top: 0 });
}

/* ---------- cancel ---------- */
$("#c-code").addEventListener("input", (e) => (e.target.value = clean(e.target.value)));
$("#cancel-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const out = $("#cancel-msg");
  const code = $("#c-code").value;
  const credential = $("#c-cred").value.trim();
  out.style.color = "";
  if (!CODE_RE.test(code)) { out.textContent = "请输入正确的 8 位会员编码"; return; }
  if (!credential) { out.textContent = "请输入注册邮箱或车牌号"; return; }
  out.textContent = "";
  const dlg = $("#confirm-dlg");
  dlg.returnValue = "";
  dlg.showModal();
  dlg.addEventListener("close", async () => {
    if (dlg.returnValue !== "ok") return;
    try {
      await api(`/api/members/${encodeURIComponent(code)}`, { method: "DELETE", body: JSON.stringify({ credential }) });
      $("#c-code").value = $("#c-cred").value = "";
      store.set(store.get().filter((x) => x.memberCode !== code));
      renderRecent();
      toast(`会员 ${code} 已注销`);
    } catch (err) { out.textContent = err.message; }
  }, { once: true });
});

/* ---------- init ---------- */
renderAvatars();
showStep(1);
renderRecent();
const q = new URLSearchParams(location.search).get("code");
const h = location.hash.slice(1);
go(q ? "lookup" : h in TITLES ? h : "lookup", false);
if (q) lookup(q);
