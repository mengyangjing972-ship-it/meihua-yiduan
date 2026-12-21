const APP_ORIGIN = "https://mengyangjing972-ship-it.github.io";

function buildPrompt(question, chart, material) {
  return [
    "你是一名严谨的梅花易数研究与解读助手。请用中文直接分析用户提供的卦，不要只复述固定卦名释义。",
    "先理解问题真正关心的结果，再综合本卦、互卦、变卦、动爻、上下卦五行、体用生克与卦象取类。",
    "明确区分卦理依据、综合判断、过程可能性、其他解释，以及现实中无法由卦象确认的事实。",
    "给出清晰但有条件的结论，指出支持结论的依据与限制。不要把象意说成已经证实的现实事实。",
    "不要伪造古籍原文、爻辞、日期或现实信息。应期规则未明确时，不要编造具体日期。",
    "不展示隐藏思维链，只提供可核查的简明推断依据。涉及健康、法律、财务、人身安全时，以现实证据和专业意见为准。",
    "",
    "用户问题：" + question,
    "排盘数据：" + JSON.stringify(chart),
    "本地规则引擎材料（可参考，也可纠正其中明显不一致之处）：" + material,
    "",
    "请按以下结构输出：",
    "一、问题理解",
    "二、卦象逐层分析（本卦、互卦、变卦、动爻）",
    "三、体用与五行关系",
    "四、综合判断（直接回答问题，并说明倾向和条件）",
    "五、可能出现的过程或变化",
    "六、其他可能解释",
    "七、现实核实事项与不确定性"
  ].join("\n");
}

function getTextFromChatCompletion(data) {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map(part => typeof part === "string" ? part : (part?.text || "")).join("\n").trim();
  }
  return "";
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": APP_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-App-Code",
      "Vary": "Origin"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (origin !== APP_ORIGIN) return new Response("Forbidden origin", { status: 403 });
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
    if (!env.APP_ACCESS_CODE || request.headers.get("X-App-Code") !== env.APP_ACCESS_CODE) {
      return Response.json({ error: "访问口令不正确" }, { status: 401, headers: cors });
    }

    try {
      const body = await request.json();
      const question = String(body.question || "").slice(0, 1200);
      const chart = body.chart || {};
      const material = String(body.material || "").slice(0, 12000);
      if (!question || !chart.base || !chart.mutual || !chart.changed) {
        return Response.json({ error: "缺少问题或完整卦象数据" }, { status: 400, headers: cors });
      }

      const prompt = buildPrompt(question, chart, material);
      let output = "";

      // 优先走 DSH / 大肥鱼兼容接口。DSH 服务必须由用户自己部署并通过 HTTPS 安全访问。
      if (env.DSH_API_BASE_URL) {
        if (!env.DSH_API_KEY) {
          return Response.json({ error: "已配置 DSH_API_BASE_URL，但缺少 DSH_API_KEY" }, { status: 503, headers: cors });
        }
        const base = new URL(env.DSH_API_BASE_URL);
        if (base.protocol !== "https:") {
          return Response.json({ error: "DSH_API_BASE_URL 必须使用 HTTPS 公网地址，不能填写 localhost 或 HTTP 地址" }, { status: 400, headers: cors });
        }
        const basePath = base.pathname.replace(/\/+$/, "");
        const apiRoot = basePath.endsWith("/v1") ? base.toString().replace(/\/+$/, "") : base.toString().replace(/\/+$/, "") + "/v1";
        const sessionId = "meihua-" + crypto.randomUUID();
        const headers = {
          "Authorization": "Bearer " + env.DSH_API_KEY,
          "Content-Type": "application/json",
          // 两种常见 DSH 社区桥接插件分别识别其中一个会话头。
          "X-Session-Id": sessionId,
          "X-DSH-Session-ID": sessionId
        };
        if (env.DSH_AGENT_PRESET) headers["X-Agent-Preset"] = env.DSH_AGENT_PRESET;
        const response = await fetch(apiRoot + "/chat/completions", {
          method: "POST",
          headers,
          body: JSON.stringify({
            model: env.DSH_MODEL || "default",
            messages: [
              { role: "system", content: "你是梅花易数分析助手。请结合用户提供的卦象资料作出有依据、有限度的中文解读，不要宣称占卜是科学事实。" },
              { role: "user", content: prompt }
            ],
            stream: false
          })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          return Response.json({ error: data.error?.message || data.message || ("DSH 服务请求失败：" + response.status) }, { status: response.status, headers: cors });
        }
        output = getTextFromChatCompletion(data);
        if (!output) return Response.json({ error: "DSH 服务没有返回可显示的文字" }, { status: 502, headers: cors });
      } else if (env.OPENAI_API_KEY) {
        if (!env.OPENAI_MODEL) {
          return Response.json({ error: "请在 Worker 中配置 OPENAI_MODEL；不要使用未经确认的默认模型名" }, { status: 503, headers: cors });
        }
        const response = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: { "Authorization": "Bearer " + env.OPENAI_API_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: env.OPENAI_MODEL,
            reasoning: { effort: "medium" },
            instructions: "请遵守梅花易数传统术语，但不要把占卜说成科学事实。不要输出隐藏思维链。",
            input: prompt,
            store: false
          })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          return Response.json({ error: data.error?.message || "模型请求失败" }, { status: response.status, headers: cors });
        }
        output = data.output_text || "";
        if (!output && Array.isArray(data.output)) {
          output = data.output.flatMap(x => x.content || []).filter(x => x.type === "output_text").map(x => x.text).join("\n");
        }
        if (!output) return Response.json({ error: "模型没有返回可显示的文字" }, { status: 502, headers: cors });
      } else {
        return Response.json({
          error: "尚未配置 AI 服务。使用大肥鱼/DSH 时，请配置 DSH_API_BASE_URL 与 DSH_API_KEY；使用 OpenAI 时请配置 OPENAI_API_KEY 与 OPENAI_MODEL。"
        }, { status: 503, headers: cors });
      }

      return Response.json({ text: output }, { headers: cors });
    } catch (error) {
      return Response.json({ error: error.message || "请求处理失败" }, { status: 500, headers: cors });
    }
  }
};
