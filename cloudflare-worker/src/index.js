const APP_ORIGIN = "https://mengyangjing972-ship-it.github.io";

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
    if (!env.APP_ACCESS_CODE || request.headers.get("X-App-Code") !== env.APP_ACCESS_CODE) return Response.json({ error: "访问口令不正确" }, { status: 401, headers: cors });
    if (!env.OPENAI_API_KEY) return Response.json({ error: "服务端尚未配置 OPENAI_API_KEY" }, { status: 503, headers: cors });
    try {
      const body = await request.json();
      const question = String(body.question || "").slice(0, 1200);
      const chart = body.chart || {};
      const material = String(body.material || "").slice(0, 12000);
      if (!question || !chart.base || !chart.mutual || !chart.changed) {
        return Response.json({ error: "缺少问题或完整卦象数据" }, { status: 400, headers: cors });
      }
      const prompt = [
        "你是一名严谨的梅花易数研究与解读助手。请用中文直接分析用户提供的卦，不要只复述固定卦名释义。",
        "先理解问题真正关心的结果，再综合本卦、互卦、变卦、动爻、上下卦五行、体用生克与卦象取类。",
        "明确区分：卦理依据、综合判断、过程可能性、其他解释、现实中无法由卦象确认的事实。",
        "给出清晰但有条件的结论，不要模糊堆砌吉凶词；指出哪些因素支持结论、哪些因素构成反证或限制。",
        "不要伪造古籍原文、爻辞、日期或现实信息。应期规则未明确时，不要编造具体日期。",
        "不展示隐藏思维链，只提供可核查的简明推断依据。涉及健康、法律、财务、人身安全时，提醒以现实证据和专业意见为准。",
        "",
        "用户问题：" + question,
        "排盘数据：" + JSON.stringify(chart),
        "本地规则引擎材料（可参考、也可纠正其中明显不一致之处）：" + material,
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
      const api = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { "Authorization": "Bearer " + env.OPENAI_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-6-luna",
          reasoning: { effort: "medium" },
          instructions: "请遵守梅花易数传统术语，但不要把占卜说成科学事实。不要输出隐藏思维链。",
          input: prompt,
          store: false
        })
      });
      const data = await api.json();
      if (!api.ok) return Response.json({ error: data.error?.message || "模型请求失败" }, { status: api.status, headers: cors });
      let output = data.output_text || "";
      if (!output && Array.isArray(data.output)) {
        output = data.output.flatMap(x => x.content || []).filter(x => x.type === "output_text").map(x => x.text).join("\n");
      }
      if (!output) return Response.json({ error: "模型没有返回可显示的文字" }, { status: 502, headers: cors });
      return Response.json({ text: output }, { headers: cors });
    } catch (error) {
      return Response.json({ error: error.message || "请求处理失败" }, { status: 500, headers: cors });
    }
  }
};