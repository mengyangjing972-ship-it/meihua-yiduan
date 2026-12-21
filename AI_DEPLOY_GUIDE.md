# 梅花·易断：OpenAI AI 解卦服务部署

网页和 APK 已加入 AI 深度解卦入口。AI 请求通过 Cloudflare Worker 转发到 OpenAI Responses API，**OpenAI API Key 只保存在 Worker Secret，不会写进网页、APK 或 GitHub 仓库**。

## 需要准备
1. 一个 Cloudflare 账号，用于部署 Worker。
2. 一个 OpenAI API 平台账号和 API Key。ChatGPT 订阅不包含 API 额度，API 使用按量计费。
3. 自己设置一段较长的“服务访问口令”（不要使用 OpenAI API Key）。

## 部署 Worker
1. 登录 Cloudflare Dashboard，打开 Workers & Pages。
2. 选择 Create application / Create Worker，创建 Worker，名称可用 `meihua-yiduan-ai`。
3. 打开 Edit code，把本仓库 `cloudflare-worker/src/index.js` 的完整内容复制进去并部署。
4. 进入 Worker 的 Settings → Variables and Secrets，添加以下 Secret：
   - `OPENAI_API_KEY`：你的 OpenAI API Key。
   - `APP_ACCESS_CODE`：你自己设置的一段长口令。
5. 可选添加普通变量 `OPENAI_MODEL`，默认使用 `gpt-6-luna`。若你的 API 项目无此模型权限，可换成账户可用的模型名称。
6. 保存并重新部署。Worker 页面会显示服务地址，例如 `https://meihua-yiduan-ai.<你的账号>.workers.dev`。

## 在 App 中启用
打开网页或新版 APK，在“AI 深度解卦”区域填写：
- AI 服务地址：Worker 页面给出的完整 HTTPS 地址。
- 服务访问口令：上面设置的 `APP_ACCESS_CODE`。
点击“AI 深度解卦”。

## 安全与费用
- **不要把 OpenAI API Key 发给任何人，也不要填进 App。** 只放在 Cloudflare Worker 的 Secret 中。
- 不要把服务访问口令公开。GitHub Pages 是公开网页，任何人都能看到前端代码。
- 在 Cloudflare 为 Worker 配置请求频率限制，并在 OpenAI 平台设置预算/用量提醒。访问口令只是额外门槛，不等于完整的用户身份验证。
- API 费用由 OpenAI API 平台单独计费，和 ChatGPT Plus/Free 等订阅分开。
- 服务不可用时，App 原有的本地排盘和规则分析仍可继续使用。

本项目使用 OpenAI Responses API。官方文档：https://developers.openai.com/api/docs/guides/migrate-to-responses
