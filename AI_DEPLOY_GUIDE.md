# 梅花·易断：DeepSeek 深度解卦服务部署

## 当前功能

- 自动起卦、手动排盘、互卦/变卦计算和本地规则分析在网页及 APK 内完成，不需要账号、API Key 或付费服务。
- DeepSeek 深度解卦是可选增强功能。只有点击「AI 深度解卦」时，问题、排盘和本地分析材料才会发送到 Cloudflare Worker，再由 Worker 调用 DeepSeek 官方 API。
- DeepSeek 手机 App 的免费聊天额度与 API 额度相互独立。没有 API Key 或 API 额度时，本地功能照常使用。

## 官方接口

- API 地址：`https://api.deepseek.com/chat/completions`
- 默认模型：`deepseek-flash`
- 思考模式：开启，推理强度 high

官方文档：[首次调用 API](https://api-docs.deepseek.com/zh-cn/) · [Chat Completions API](https://api-docs.deepseek.com/zh-cn/api/create-chat-completion/)

## Cloudflare Worker 配置

在 Cloudflare Worker 的 Settings → Variables and Secrets 中设置：

- Secret `APP_ACCESS_CODE`：你自己设置的 App 服务访问口令。
- Secret `DEEPSEEK_API_KEY`：从 DeepSeek 开放平台创建的 API Key。
- 普通变量 `DEEPSEEK_MODEL`：可选；不填默认使用 `deepseek-flash`。

不要把 DeepSeek API Key 写进网页、APK、GitHub 仓库或发到聊天里。它必须只保存在 Worker Secret 中。

## 在 App 中使用

1. 部署此 Worker，并确认 Worker 地址可通过 HTTPS 访问。
2. 在 App 的「AI 深度解卦」区域填写 Worker 地址，例如 `https://你的服务名.你的账号.workers.dev`。
3. 填写与 Worker Secret `APP_ACCESS_CODE` 完全一致的服务访问口令。
4. 点击「AI 深度解卦」。

这里填写的是 Worker 地址和 App 访问口令，不是 DeepSeek API Key。

## 费用与隐私

- DeepSeek API 按官方 API 计费，和 DeepSeek 手机 App 的免费聊天不是同一额度。请先查看官方价格和账户余额；本项目不会自动替用户充值。
- 没有配置 API Key、余额不足或服务不可用时，用户仍可使用本地排盘和规则分析。
- Worker 只在用户主动点击 AI 深度解卦时接收问题和排盘材料。请勿输入不必要的个人敏感信息。
- 若以后面向公众提供 VIP，需要另行实现账号、订单、权益、用量限制、退款和隐私规则；仅隐藏按钮不能构成可靠的会员系统。
