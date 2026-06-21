// Export the active screen to a standalone HTML file (dev handoff).
// Static visual export — instruments become positioned divs with inline styles.
export function exportCode(project) {
  const scr = project.screens.find((s) => s.id === project.activeScreen);
  const esc = (s) => String(s ?? "").replace(/"/g, "&quot;");
  const divs = (scr.nodes || []).filter(n => !n.hidden).map((n) => {
    const p = n.props;
    const base = `position:absolute;left:${n.x}px;top:${n.y}px;width:${n.w}px;height:${n.h}px;transform:rotate(${n.rot}deg);opacity:${p.opacity};`;
    let inner = "", box = "";
    if (n.type === "text") { box = `display:flex;align-items:center;color:${p.color};font:${p.fontSize}px ui-monospace,monospace;letter-spacing:1px;`; inner = esc(p.label); }
    else if (n.type === "readout") { box = `background:${p.fill};border:1px solid ${p.stroke};border-radius:${p.radius}px;padding:6px 10px;font-family:ui-monospace,monospace;`; inner = `<div style="font-size:9px;letter-spacing:2px;color:#6b7a92">${esc(p.label)}</div><div style="font-size:${p.fontSize}px;color:${p.color};font-weight:700">${Math.round(p.value).toLocaleString()}</div>`; }
    else if (n.type === "button") { box = `display:flex;align-items:center;justify-content:center;background:${p.fill};border:1px solid ${p.color};border-radius:${p.radius}px;color:${p.color};font:${p.fontSize}px ui-monospace,monospace;letter-spacing:2px;`; inner = esc(p.label); }
    else { box = `background:${p.fill};border:${p.strokeW}px solid ${p.stroke};border-radius:${p.radius}px;`; inner = `<div style="position:absolute;top:0;left:8px;font:10px ui-monospace,monospace;letter-spacing:2px;color:${p.color}">${esc(p.label)}</div>`; }
    return `    <div data-name="${esc(n.name)}" style="${base}${box}">${inner}</div>`;
  }).join("\n");

  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${esc(scr.name)} — AEGIS export</title>
<style>body{margin:0;background:#0a0e14;display:grid;place-items:center;min-height:100vh}
.stage{position:relative;width:${scr.w}px;height:${scr.h}px;background:${scr.bg};box-shadow:0 0 80px #000}</style></head>
<body>
  <div class="stage">
${divs}
  </div>
  <!-- Exported from AEGIS Studio. Static layout snapshot of "${esc(scr.name)}". -->
</body></html>`;
}
