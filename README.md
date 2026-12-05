# meea — 移动电子眼联盟

**移动电子眼联盟（Meea）**会员系统（`https://meea.top`），基于 **Cloudflare Pages + Pages Functions**（免费边缘计算）与 **Meea Pigeon** 持久化存储构建，采用适配移动端与桌面端的清新 Google App / Google One iOS 风格交互界面。

## 核心功能

- **公开查询入口 (`GET /api/public/lookup` / `GET /api/public/members/:code` / `GET /api/public/members/by-plate`)**：支持通过 **8 位 36 进制会员编码** 或 **车牌号** 直接查询公开档案与会员编码，仅返回联盟协议约定公开的字段（`memberCode`、`displayName`、`avatarUrl`），绝不泄露电子邮箱；支持 `https://meea.top/?code=XXXXXXXX` 与 `https://meea.top/?plate=京A88888` 直达。
- **加入联盟 / 会员注册 (`POST /api/members`)**：三步引导式注册，填写会员名、电子邮箱（严格保密，暂不验证）、车牌号，选择公开头像（仅支持 DiceBear 公开头像或 GitHub 公开头像，禁止上传图片），勾选同意《移动电子眼联盟加入协议》后生成基于时间的 8 位 36 进制大写会员编码（`0-9`、`A-Z`）。
- **个人页面与会员注销 (`DELETE /api/members/:code`)**：支持导入/查看本机保存的会员名片；由于车牌号已支持公开反查编码，注销会员严格要求核验**注册电子邮箱**，防止他人凭车牌或公开编码恶意注销。
- **会员编码排版**：前端使用 `JetBrains Mono` 等宽字体清晰呈现。

## 环境变量（Cloudflare 加密 Secret，勿提交到公开仓库）

- `PIGEON_API_URL`
- `PIGEON_APP_KEY`
- `PIGEON_APP_SECRET`
