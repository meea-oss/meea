/**
 * Outbound SMTP over Implicit TLS (port 465) for Cloudflare Pages Functions
 * using native `cloudflare:sockets` TCP/TLS API.
 *
 * Required Cloudflare env vars:
 *   SMTP_HOST (e.g. smtp.zoho.com or smtppro.zoho.com)
 *   SMTP_PORT (default 465)
 *   SMTP_USER (e.g. noreply@meea.top)
 *   SMTP_PASS (Zoho App-Specific Password)
 * Optional:
 *   MAIL_FROM (defaults to SMTP_USER)
 *   MAIL_FROM_NAME (defaults to "移动电子眼联盟 Meea")
 */

const SMTP_TIMEOUT_MS = 15000;

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function wrapBase64(b64, width = 76) {
  const lines = [];
  for (let i = 0; i < b64.length; i += width) {
    lines.push(b64.slice(i, i + width));
  }
  return lines.join("\r\n");
}

function encodeMimeHeaderText(text) {
  return `=?UTF-8?B?${utf8ToBase64(text)}?=`;
}

function withTimeout(promise, ms, label) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`SMTP timeout (${label})`)), ms);
    }),
  ]);
}

export function isMailerConfigured(env) {
  return Boolean(
    String(env.SMTP_HOST || "").trim() &&
      String(env.SMTP_USER || "").trim() &&
      String(env.SMTP_PASS || "").trim()
  );
}

async function openImplicitTlsSocket(hostname, port) {
  const { connect } = await import("cloudflare:sockets");
  return connect({ hostname, port }, { secureTransport: "on" });
}

class SmtpLineReader {
  constructor(readable) {
    this.reader = readable.getReader();
    this.decoder = new TextDecoder();
    this.buffer = "";
  }

  async readResponse() {
    while (true) {
      const lines = this.buffer.split("\r\n");
      // All complete lines are lines[0 .. lines.length - 2]
      for (let i = 0; i < lines.length - 1; i++) {
        const line = lines[i];
        // Final line of SMTP reply has space after 3-digit code (e.g., "250 OK")
        if (/^\d{3} /.test(line)) {
          const consumed = lines.slice(0, i + 1).join("\r\n") + "\r\n";
          this.buffer = this.buffer.slice(consumed.length);
          const code = Number(line.slice(0, 3));
          const fullText = lines.slice(0, i + 1).join("\n");
          return { code, text: fullText };
        }
      }

      const { value, done } = await withTimeout(
        this.reader.read(),
        SMTP_TIMEOUT_MS,
        "read"
      );
      if (done) {
        throw new Error(`SMTP connection closed unexpectedly (${this.buffer.trim()})`);
      }
      this.buffer += this.decoder.decode(value, { stream: true });
    }
  }

  async close() {
    await this.reader.cancel().catch(() => null);
  }
}

export async function sendMail(env, { to, subject, html }, socketOpener = openImplicitTlsSocket) {
  const host = String(env.SMTP_HOST || "").trim();
  const port = Number(env.SMTP_PORT || 465);
  const user = String(env.SMTP_USER || "").trim();
  const pass = String(env.SMTP_PASS || "");
  const fromEmail = String(env.MAIL_FROM || user).trim();
  const fromName = String(env.MAIL_FROM_NAME || "移动电子眼联盟 Meea").trim();

  if (!host || !user || !pass || !fromEmail) {
    throw new Error(
      "邮件发信服务尚未配置，请联系管理员配置 SMTP_HOST、SMTP_USER 与 SMTP_PASS"
    );
  }

  const socket = await withTimeout(socketOpener(host, port), SMTP_TIMEOUT_MS, "connect");
  const reader = new SmtpLineReader(socket.readable);
  const writer = socket.writable.getWriter();
  const encoder = new TextEncoder();

  const sendLine = async (line) => {
    await withTimeout(writer.write(encoder.encode(`${line}\r\n`)), SMTP_TIMEOUT_MS, "write");
  };

  const expectCode = async (allowedCodes, step) => {
    const res = await reader.readResponse();
    if (!allowedCodes.includes(res.code)) {
      throw new Error(`SMTP ${step} failed (${res.code}): ${res.text.slice(0, 200)}`);
    }
    return res;
  };

  try {
    await expectCode([220], "greeting");

    const ehloHost = fromEmail.includes("@") ? fromEmail.split("@")[1] : "meea.top";
    await sendLine(`EHLO ${ehloHost}`);
    await expectCode([250], "EHLO");

    await sendLine("AUTH LOGIN");
    await expectCode([334], "AUTH LOGIN");

    await sendLine(utf8ToBase64(user));
    await expectCode([334], "AUTH username");

    await sendLine(utf8ToBase64(pass));
    await expectCode([235], "AUTH password");

    await sendLine(`MAIL FROM:<${fromEmail}>`);
    await expectCode([250], "MAIL FROM");

    await sendLine(`RCPT TO:<${to}>`);
    await expectCode([250, 251], "RCPT TO");

    await sendLine("DATA");
    await expectCode([354], "DATA");

    const messageId = `<${Date.now()}.${Math.random().toString(36).slice(2)}@${ehloHost}>`;
    const bodyBase64 = wrapBase64(utf8ToBase64(html));
    const mimePayload = [
      `Date: ${new Date().toUTCString()}`,
      `From: ${encodeMimeHeaderText(fromName)} <${fromEmail}>`,
      `To: <${to}>`,
      `Subject: ${encodeMimeHeaderText(subject)}`,
      `Message-ID: ${messageId}`,
      `MIME-Version: 1.0`,
      `Content-Type: text/html; charset=UTF-8`,
      `Content-Transfer-Encoding: base64`,
      ``,
      bodyBase64,
      `.`,
    ].join("\r\n");

    await withTimeout(
      writer.write(encoder.encode(`${mimePayload}\r\n`)),
      SMTP_TIMEOUT_MS,
      "DATA body"
    );
    await expectCode([250], "DATA end");

    await sendLine("QUIT").catch(() => null);
  } finally {
    await reader.close();
    await writer.close().catch(() => null);
    await socket.close?.().catch?.(() => null);
  }
}

export function buildActivationEmailHtml({ displayName, activateUrl }) {
  const safeName = String(displayName || "联盟成员")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const safeUrl = String(activateUrl).replace(/"/g, "&quot;");

  return `<!doctype html>
<html lang="zh-CN">
<body style="margin:0;padding:24px;background:#F4F7FC;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#1F1F1F;">
  <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E4E9F2;border-radius:20px;padding:28px;">
    <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;color:#1A73E8;">MEEA · 移动电子眼联盟</p>
    <h1 style="margin:0 0 12px;font-size:22px;color:#1F1F1F;">请激活您的联盟会员账号</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#444746;">
      您好，<strong>${safeName}</strong>！点击下方按钮即可完成邮箱验证并生成您的专属 8 位会员编码（链接 <strong>24 小时</strong>内有效）：
    </p>
    <p style="margin:0 0 24px;">
      <a href="${safeUrl}" style="display:inline-block;padding:12px 26px;background:#1A73E8;color:#FFFFFF;text-decoration:none;border-radius:999px;font-size:15px;font-weight:600;">激活联盟账号</a>
    </p>
    <p style="margin:0 0 8px;font-size:12.5px;color:#6E7278;">如果按钮无法点击，请复制以下链接到浏览器打开：</p>
    <p style="margin:0 0 20px;font-size:12px;word-break:break-all;color:#1A73E8;">${safeUrl}</p>
    <hr style="border:0;border-top:1px solid #EEF2F7;margin:20px 0;" />
    <p style="margin:0;font-size:12px;color:#6E7278;">若非本人申请加入移动电子眼联盟，请直接忽略此邮件，未激活的申请将在 24 小时后自动失效。</p>
  </div>
</body>
</html>`;
}

export function buildLoginOtpEmailHtml({ displayName, code }) {
  const safeName = String(displayName || "联盟成员")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const safeCode = String(code || "").replace(/[^0-9]/g, "");

  return `<!doctype html>
<html lang="zh-CN">
<body style="margin:0;padding:24px;background:#F4F7FC;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#1F1F1F;">
  <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E4E9F2;border-radius:20px;padding:28px;">
    <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;color:#1A73E8;">MEEA · 登录验证码</p>
    <h1 style="margin:0 0 12px;font-size:21px;color:#1F1F1F;">您的登录验证码</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#444746;">
      您好，<strong>${safeName}</strong>！您正在登录移动电子眼联盟个人空间，本次验证码为（<strong>10 分钟</strong>内有效）：
    </p>
    <div style="margin:0 0 20px;padding:16px;border-radius:14px;background:#F4F7FC;text-align:center;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:0.22em;color:#1A73E8;">
      ${safeCode}
    </div>
    <p style="margin:0;font-size:12px;color:#6E7278;">切勿将验证码泄露给他人；若非本人操作，请忽略此邮件并检查账号密码安全。</p>
  </div>
</body>
</html>`;
}
