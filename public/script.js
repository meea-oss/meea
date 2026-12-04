const translations = {
  zh: {
    "nav.philosophy": "理念",
    "nav.focus": "方向",
    "nav.contact": "联系",
    "hero.eyebrow": "MEEA.TOP · 2026",
    "hero.title": "为长久而造，<br />让复杂回归清晰。",
    "hero.subtitle":
      "Meea 是一个独立运转的数字空间。我们专注打磨轻盈、可靠、经得起时间检验的网页体验与软件工具。",
    "hero.ctaPrimary": "探索方向",
    "hero.ctaSecondary": "保持联系",
    "specimen.label": "站点档案",
    "specimen.statusKey": "运行状态",
    "specimen.statusVal": "在线运行中",
    "specimen.edgeKey": "分发网络",
    "specimen.deployKey": "持续部署",
    "specimen.editionKey": "当前版本",
    "specimen.note":
      "每一次提交自动构建并发布至全球边缘节点，确保低延迟与稳定访问。",
    "philosophy.title": "设计原则",
    "philosophy.lead":
      "少即是多并非删减功能，而是把注意力留给真正重要的问题。我们相信克制的排版、即时的响应与透明的结构。",
    "philosophy.p1Title": "轻盈即尊重",
    "philosophy.p1Desc":
      "拒绝臃肿的依赖与多余的装饰。页面在毫秒间呈现，把时间归还给访问者。",
    "philosophy.p2Title": "边界清晰",
    "philosophy.p2Desc":
      "每一个交互都有明确意图，信息层级自然流畅，无论桌面还是移动端皆可舒适阅读。",
    "philosophy.p3Title": "持续演进",
    "philosophy.p3Desc":
      "从这第一页出发，随想法成熟逐步生长，依托自动化流程保持优雅迭代。",
    "focus.title": "正在构建",
    "focus.c1Title": "极简网页体验",
    "focus.c1Desc":
      "基于现代标准与全球边缘分发，打造加载迅速、细节考究的在线界面。",
    "focus.c2Title": "实用效率工具",
    "focus.c2Desc":
      "围绕日常工作流中的真实痛点，设计即开即用、无冗余干扰的小型工具。",
    "focus.c3Title": "想法与记录",
    "focus.c3Desc":
      "沉淀产品思考、技术实践与设计笔记，让每一次探索都留下清晰轨迹。",
    "contact.title": "保持联系",
    "contact.desc":
      "如果你对 Meea 正在做的事情感兴趣，或者希望交流合作想法，欢迎留下邮箱，我们会在新内容上线时通知你。",
    "contact.emailLabel": "电子邮箱",
    "contact.submit": "订阅更新",
    "footer.meta": "以清晰之心构建 · 由 Cloudflare 驱动",
    "feedback.invalid": "请输入有效的电子邮箱地址。",
    "feedback.success": "已记录你的邮箱，感谢关注 Meea。",
  },
  en: {
    "nav.philosophy": "Philosophy",
    "nav.focus": "Focus",
    "nav.contact": "Contact",
    "hero.eyebrow": "MEEA.TOP · 2026",
    "hero.title": "Built to last,<br />shaped by clarity.",
    "hero.subtitle":
      "Meea is an independent digital space dedicated to crafting lightweight, reliable web experiences and tools that stand the test of time.",
    "hero.ctaPrimary": "Explore Focus",
    "hero.ctaSecondary": "Get in Touch",
    "specimen.label": "Site Dossier",
    "specimen.statusKey": "Status",
    "specimen.statusVal": "Operational",
    "specimen.edgeKey": "Network",
    "specimen.deployKey": "Deployment",
    "specimen.editionKey": "Release",
    "specimen.note":
      "Every commit builds and deploys automatically to global edge nodes for consistently low latency.",
    "philosophy.title": "Principles",
    "philosophy.lead":
      "Less is not about removing capability—it is about reserving attention for what truly matters. We favor calm typography, instant response, and honest structure.",
    "philosophy.p1Title": "Speed as Respect",
    "philosophy.p1Desc":
      "No bloated dependencies or gratuitous ornament. Pages render in milliseconds, respecting every visitor's time.",
    "philosophy.p2Title": "Clear Hierarchy",
    "philosophy.p2Desc":
      "Every interaction has a deliberate purpose, with balanced typography that reads effortlessly on any screen.",
    "philosophy.p3Title": "Quiet Evolution",
    "philosophy.p3Desc":
      "Starting from this first page and growing thoughtfully over time through continuous automated delivery.",
    "focus.title": "What We Build",
    "focus.c1Title": "Refined Web Surfaces",
    "focus.c1Desc":
      "Fast, standards-based web interfaces served directly from the global edge.",
    "focus.c2Title": "Focused Utilities",
    "focus.c2Desc":
      "Small, purposeful tools designed around real workflow friction—without noise.",
    "focus.c3Title": "Notes & Research",
    "focus.c3Desc":
      "Documenting product thinking, engineering practice, and design craft along the way.",
    "contact.title": "Stay Connected",
    "contact.desc":
      "Interested in what we are building at Meea, or have an idea worth sharing? Leave your email and we will reach out when new editions launch.",
    "contact.emailLabel": "Email address",
    "contact.submit": "Notify Me",
    "footer.meta": "Crafted with clarity · Powered by Cloudflare",
    "feedback.invalid": "Please enter a valid email address.",
    "feedback.success": "Thank you — your email has been noted.",
  },
};

let currentLang = localStorage.getItem("meea-lang") === "en" ? "en" : "zh";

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
}

function initHeaderScroll() {
  const header = document.getElementById("site-header");
  if (!header) return;
  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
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
    { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
  );

  elements.forEach((el, index) => {
    el.style.transitionDelay = `${Math.min((index % 4) * 60, 180)}ms`;
    observer.observe(el);
  });
}

function initForm() {
  const form = document.getElementById("notify-form");
  const input = document.getElementById("email-input");
  const feedback = document.getElementById("form-feedback");
  if (!form || !input || !feedback) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value.trim();
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

    if (!isValid) {
      feedback.textContent = translations[currentLang]["feedback.invalid"];
      input.focus();
      return;
    }

    feedback.textContent = translations[currentLang]["feedback.success"];
    input.value = "";
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  applyLanguage(currentLang);

  const toggleBtn = document.getElementById("lang-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      applyLanguage(currentLang === "zh" ? "en" : "zh");
    });
  }

  initHeaderScroll();
  initReveals();
  initForm();
});
