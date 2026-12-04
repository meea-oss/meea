# meea — 移动电子眼联盟

**移动电子眼联盟（Meea）**会员系统（`https://meea.top`），基于 **Cloudflare Pages + Pages Functions**（免费边缘计算）与 **Meea Pigeon** 持久化存储构建。

## 核心功能

- **公开查询入口 (`GET /api/public/members/:code`)**：通过 8 位 36 进制会员编码查询公开档案，仅返回联盟协议约定公开的字段（`memberCode`、`displayName`、`avatarUrl`），绝不泄露邮箱与车牌号；支持 `https://meea.top/?code=XXXXXXXX` 直达。
- **加入联盟 / 会员注册 (`POST /api/members`)**：填写会员名、电子邮箱（暂不验证）、车牌号，选择公开头像（仅支持 DiceBear 公开头像或 GitHub 公开头像，禁止上传图片），勾选同意《移动电子眼联盟加入协议》后生成基于时间的 8 位 36 进制大写会员编码（`0-9`、`A-Z`）。
- **会员注销 (`DELETE /api/members/:code`)**：需核验注册邮箱或车牌号，防止他人仅凭公开会员编码恶意注销。
- **会员编码排版**：前端使用 `JetBrains Mono` 等宽字体清晰呈现。

## 环境变量（Cloudflare 加密 Secret，勿提交到公开仓库）

- `PIGEON_API_URL`
- `PIGEON_APP_KEY`
- `PIGEON_APP_SECRET`
