(() => {
  const script = document.currentScript;
  if (!(script instanceof HTMLScriptElement) || !script.src) return;

  const calculatorUrl = new URL("/calculator", script.src);
  const frame = document.createElement("iframe");
  frame.src = calculatorUrl.href;
  frame.title = "Calibarate LLM cost calculator";
  frame.loading = "lazy";
  frame.sandbox = "allow-scripts allow-same-origin allow-forms";
  frame.style.cssText = "display:block;width:100%;height:740px;border:1px solid #dce0d6;border-radius:12px";

  const link = document.createElement("a");
  link.href = calculatorUrl.href;
  link.textContent = "Open Calibarate in a new tab";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  script.after(frame, link);
})();
