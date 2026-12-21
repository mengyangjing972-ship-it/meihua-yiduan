const APP_ORIGIN = "https://mengyangjing972-ship-it.github.io";
function buildPrompt(question, chart, material) {
  return [
    "你是一名严谨的梅花易数研究与解读助手。请用中文直接分析用户提供的卦，不要只复述固定卦名释义。",
    "综合本卦、互卦、变卦、动爻、上下卦五行、体用生克与卦象取类。",
    "区分卦理依据、综合判断、过程可能性、其他解释，以及现实中无法由卦象确认的事实。",
    "给出有条件的结论，指出依据与限制。不要把象意说成已经证实的现实事实。",
    "不要伪造古籍原文、爻辞、日期或现实信息。应期规则未明确时，不要编造具体日期。",
    "不展示隐藏思维链，只提供可核查的简明推断依据。涉及健康、法律、财务、人身安全时，以现实证据和专业意见为准。",
    "",
    "用户问题：" + question,
    "排盘数据：" + JSON.stringify(chart),
    "本地规则引擎材料：" + material,
    "",
    "请按以下结构输出：一、问题理解；二、卦象逐层分析；三、体用与五行关系；四、综合判断；五、可能出现的过程或变化；六、其他可能解释；七、现实核实事项与不确定性。"
  ].join("\n");
}
function getText(data) {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) return content.map(part => typeof part === "string" ? part : (part?.text || "")).join("\n").trim();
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
      return Response.json({ error: "服务访问口令不正确" }, { status: 401, headers: cors });
    }
    if (!env.DEEPSEEK_API_KEY) {
      return Response.json({ error: "尚未配置 DeepSeek API。当地排盘和规则分析仍可免费使用；AI 深度解卦需要单独 API Key，和 DeepSeek 手机 App 的免费额度分开计算。" }, { status: 503, headers: cors });
    }
    try {
      const body = await request.json();
      const question = String(body.question || "").slice(0, 1200);
      const chart = body.chart || {};
      const material = String(body.material || "").slice(0, 12000);
      if (!question || !chart.base || !chart.mutual || !chart.changed) {
        return Response.json({ error: "缺少问题或完整卦象数据" }, { status: 400, headers: cors });
      }
      const response = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: { "Authorization": "Bearer " + env.DEEPSEEK_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: env.DEEPSEEK_MODEL || "deepseek-flash",
          messages: [
            { role: "system", content: "你是严谨的梅花易数分析助手。结合传统术数术语分析，但不要把占卜说成科学事实；不要输出隐藏思维链。" },
            { role: "user", content: buildPrompt(question, chart, material) }
          ],
          thinking: { type: "enabled" },
          reasoning_effort: "high",
          stream: false
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return Response.json({ error: data?.error?.message || data?.message || ("DeepSeek API 请求失败：" + response.status) }, { status: response.status, headers: cors });
      }
      const output = getText(data);
      if (!output) return Response.json({ error: "DeepSeek 没有返回可显示的文字" }, { status: 502, headers: cors });
      return Response.json({ text: output }, { headers: cors });
    } catch (error) {
      return Response.json({ error: error.message || "请求处理失败" }, { status: 500, headers: cors });
    }
  }
};
