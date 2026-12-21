(() => {
  const $ = id => document.getElementById(id);
  window.runAiInterpretation = async function (d) {
    const endpoint = ($("aiEndpoint")?.value || "").trim().replace(/\/$/, "");
    if (!endpoint) {
      alert("请先填写 AI 服务地址。服务端部署好后，把 Worker 地址粘贴到这里。");
      $("aiEndpoint")?.focus();
      return;
    }
    try { localStorage.setItem("meihua_ai_endpoint", endpoint); } catch (_) {}
    const accessCode = ($("aiAccessCode")?.value || "").trim();
    if (!accessCode) { alert("请填写你自己设置的 AI 服务访问口令。"); $("aiAccessCode")?.focus(); return; }
    try { localStorage.setItem("meihua_ai_access_code", accessCode); } catch (_) {}
    const button = $("aiAnalyzeButton");
    const output = $("aiReport");
    button.disabled = true;
    button.textContent = "AI 正在综合分析…";
    output.style.display = "block";
    output.textContent = "正在把问题和完整排盘发送到 AI 服务，请稍候。";
    const chart = {
      base: d.base, mutual: d.mut, changed: d.changed,
      upper: { name: d.up.n, element: d.up.el, direction: d.up.dir, image: d.up.nature },
      lower: { name: d.lo.n, element: d.lo.el, direction: d.lo.dir, image: d.lo.nature },
      mutualUpper: { name: d.mutUp.n, element: d.mutUp.el },
      mutualLower: { name: d.mutLo.n, element: d.mutLo.el },
      changedUpper: { name: d.chUp.n, element: d.chUp.el },
      changedLower: { name: d.chLo.n, element: d.chLo.el },
      movingLine: d.mov, body: d.body ? { name: d.body.n, element: d.body.el } : null,
      use: d.use ? { name: d.use.n, element: d.use.el } : null, bodyUseRelation: d.rel,
      time: d.time, source: d.source
    };
    try {
      const response = await fetch(endpoint + "/analyze", {
        method: "POST", headers: { "Content-Type": "application/json", "X-App-Code": accessCode },
        body: JSON.stringify({ question: d.q, chart, material: window.currentReport || "" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || ("服务请求失败：" + response.status));
      output.textContent = data.text;
      window.currentAiReport = data.text;
      const copy = $("copyAiButton");
      copy.style.display = "inline-block";
    } catch (error) {
      output.textContent = "AI 分析失败：" + error.message + "\n\n请检查服务地址、Worker 部署状态和服务端 API 密钥配置。";
    } finally {
      button.disabled = false;
      button.textContent = "AI 深度解卦";
    }
  };
  window.copyAiReport = function () {
    const text = window.currentAiReport || "";
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => alert("已复制 AI 解卦结果"));
  };
  window.addEventListener("DOMContentLoaded", () => {
    const input = $("aiEndpoint");
    if (input) {
      try { input.value = localStorage.getItem("meihua_ai_endpoint") || ""; } catch (_) {}
    }
    const code = $("aiAccessCode");
    if (code) { try { code.value = localStorage.getItem("meihua_ai_access_code") || ""; } catch (_) {} }
  });
})();