# meea — 移动电子眼联盟

**移动电子眼联盟（Meea）**会员系统（`https://meea.top`），基于 **Cloudflare Pages + Pages Functions**（免费边缘计算）与 **Meea Pigeon** 持久化存储构建，采用适配移动端与桌面端的清新 Google App / Google One iOS 风格交互界面。

## 核心功能

- **公开查询入口 (`GET /api/public/lookup` / `GET /api/public/members/:code` / `GET /api/public/members/by-plate`)**：支持通过 **8 位 36 进制会员编码** 或 **车牌号** 直接查询公开档案与会员编码，仅返回联盟协议约定公开的字段（`memberCode`、`displayName`、`avatarUrl`），绝不泄露电子邮箱与密码；支持 `https://meea.top/?code=XXXXXXXX` 与 `https://meea.top/?plate=京A88888` 直达。
- **加入联盟与 24 小时邮箱激活 (`POST /api/members`、`POST /api/auth/activate`、`POST /api/auth/resend-activation`)**：三步引导式注册，设置会员名、公开头像、车牌号、电子邮箱与登录密码（PBKDF2 加盐哈希），提交后将 24 小时内有效的激活链接发送至用户邮箱，待激活记录持久化存储于 Meea Pigeon（`activations/`），点击激活后正式分配 8 位会员编码并自动登录。
- **个人空间登录与会员注销 (`POST /api/auth/login`、`POST /api/auth/send-code`、`POST /api/auth/login-code`、`GET /api/auth/me`、`POST /api/auth/logout`、`DELETE /api/members/:code`)**：
  - 已移除不安全的按编号/车牌直接导入名片功能。
  - 支持 **邮箱 + 密码登录** 与 **邮箱 6 位验证码登录**（验证码 10 分钟有效、60 秒冷却、最多尝试 5 次），会话与验证码均存储于 Meea Pigeon，并以 `HttpOnly` Cookie 维持登录态。
  - 会员注销须先登录本人账号并核验登录密码，防止他人恶意注销。

## 环境变量（Cloudflare 加密 Secret，勿提交到公开仓库）

- `PIGEON_API_URL`（Pigeon 0.2.0 地址：`https://pigeon.meea.top/psp/v1/<space>/<bucket>`）
- `PIGEON_APP_KEY`
- `PIGEON_APP_SECRET`
- `PIGEON_E2EE_KEY`（Meea 服务端持有的零知识客户端主加密密钥，用于本地 PGEN v1 信封加解密，绝不上传至 Pigeon）
- `SMTP_HOST`（如 `smtp.zoho.com` 或 `smtppro.zoho.com`）
- `SMTP_PORT`（推荐 `465` SSL/TLS）
- `SMTP_USER`（发信邮箱账号）
- `SMTP_PASS`（Zoho 应用程序专用密码）
- `MAIL_FROM`（可选，默认与 `SMTP_USER` 相同）
- `MAIL_FROM_NAME`（可选，默认 `移动电子眼联盟 Meea`）
