# 梅花·易断：AI 解卦服务部署

App 通过 Cloudflare Worker 转发 AI 请求。密钥只保存在 Worker Secret，不写进网页、APK 或 GitHub 仓库。

## 方案 A：连接大肥鱼 / DeepSeek Harness（优先研究）

目前查到的 DSH 接入方式不是一个官方托管 API，而是给**正在运行的 DSH Web 服务**安装 OpenAI 兼容接口插件。社区有两种可研究的桥接实现：

- `huyang2024/dsh-openai-api`：提供 `/v1/chat/completions` 和 `/v1/responses`，MIT 许可。安装说明：`dsh plugin --profile web add github:huyang2024/dsh-openai-api`。
- `wattetheria/dsh-api-server`：提供 `/v1/chat/completions`，Apache-2.0 许可。它明确说明这是社区集成插件，不是 DeepSeek Harness 官方组件。

这两种方式都要求 DSH Web 服务实际运行。普通的 `127.0.0.1` / `localhost` 地址只在运行 DSH 的那台设备上有效，Cloudflare Worker 无法直接访问用户手机或电脑的本机地址。要让 App 云端调用，必须有可从公网安全访问的 HTTPS 地址，并启用 Bearer Token 认证；不要把 DSH 服务裸露到公网。

### Worker 配置

在 Cloudflare Worker 的 Settings → Variables and Secrets 中配置：

- Secret `APP_ACCESS_CODE`：App 自己的访问口令。
- Secret `DSH_API_KEY`：DSH API 桥接插件的 Bearer Token。
- 普通变量 `DSH_API_BASE_URL`：DSH API 地址，填写到 `/v1`，例如 `https://你的安全域名/v1`。
- 可选普通变量 `DSH_MODEL`：模型 ID；不填时使用桥接插件声明的默认模型。
- 可选普通变量 `DSH_AGENT_PRESET`：要使用的 DSH Agent preset。

只配置 DSH 时，不需要 OPENAI_API_KEY。Worker 检测到 DSH_API_BASE_URL 后会优先走 DSH。

## 方案 B：OpenAI API

如使用 OpenAI API，配置：

- Secret `OPENAI_API_KEY`
- 普通变量 `OPENAI_MODEL`：必须填写你账户实际有权限使用的模型 ID。

ChatGPT Free/Plus 订阅不包含 API 额度，API 单独计费。当前不要求用户充值；没有 API 额度时，继续使用本地排盘即可。

## 在 App 中启用

打开网页或 APK，在“AI 深度解卦”区域填写：

- AI 服务地址：Cloudflare Worker 的完整 HTTPS 地址。
- 服务访问口令：Worker 的 `APP_ACCESS_CODE`。

点击“AI 深度解卦”。App 只把问题、排盘与本地分析材料发送到 Worker。

## 安全与产品化注意事项

- 不要把 OpenAI Key 或 DSH Bearer Token 放进 App、网页或公开仓库。
- 给 Worker 配置访问频率限制和用量预算；单一共享口令不是完整的会员系统。
- 若未来提供 VIP，需另建账号、订单、权益、用量计量、退款和客服流程；不能仅靠隐藏按钮实现真正收费。
- 若面向公众发布，需要先确认模型服务、DSH 插件和相关内容的许可、数据处理规则及应用商店要求。
- 服务不可用时，App 原有本地排盘和规则分析仍可继续使用。
