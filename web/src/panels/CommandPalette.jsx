import React, { useState, useEffect, useRef } from "react";
import { useStore } from "../core/store.js";
import { T } from "../core/tokens.js";
import { exportCode } from "../core/export.js";

export function CommandPalette() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef();

  const commands = [
    { label: "Add screen", run: () => s.addScreen() },
    { label: "Present (play)", run: () => { s.setPresenting(true); s.setTime(0); s.setPlaying(true); } },
    { label: "Undo", run: () => s.undo() },
    { label: "Redo", run: () => s.redo() },
    { label: "Duplicate selection", run: () => s.duplicateSelected() },
    { label: "Delete selection", run: () => s.deleteSelected() },
    { label: "Select all", run: () => s.select(s.nodes().map(n => n.id)) },
    { label: "Save selection as component", run: () => s.saveAsComponent() },
    { label: "Toggle grid", run: () => s.toggleGrid() },
    { label: "Toggle snap", run: () => s.toggleSnap() },
    { label: "Fit zoom", run: () => { s.setZoom(1); s.setPan({ x: 40, y: 30 }); } },
    { label: "Export project JSON", run: () => downloadJSON(s.project) },
    { label: "Export to React/HTML code", run: () => downloadCode(s.project) },
    { label: "New blank project", run: () => { if (confirm("New blank project?")) s.newProject(); } },
    ...["panel","text","button","gauge","attitude","radar","compass","readout","warn","reticle","bargraph","horizon","toggle","slider","image","frame"].map(t => ({ label: `Insert ${t}`, run: () => s.addNode(t, 120, 120) })),
  ];
  const filtered = commands.filter(c => c.label.toLowerCase().includes(q.toLowerCase()));

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); setOpen(o => !o); setQ(""); setIdx(0); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 30); }, [open]);

  if (!open) return null;
  return (
    <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "#0008", zIndex: 300, display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: "12vh" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: 480, background: T.bg1, border: `1px solid ${T.lineHot}`, borderRadius: 10, overflow: "hidden", boxShadow: "0 20px 60px #000a" }}>
        <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setIdx(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setIdx(i => Math.min(filtered.length - 1, i + 1));
            if (e.key === "ArrowUp") setIdx(i => Math.max(0, i - 1));
            if (e.key === "Enter" && filtered[idx]) { filtered[idx].run(); setOpen(false); }
          }}
          placeholder="Type a command…" style={{ width: "100%", padding: "14px 16px", background: "none", border: "none", borderBottom: `1px solid ${T.line}`, color: T.txt, fontSize: 14, fontFamily: "ui-monospace,monospace" }} />
        <div style={{ maxHeight: 320, overflowY: "auto" }}>
          {filtered.map((c, i) => (
            <div key={c.label} onMouseEnter={() => setIdx(i)} onClick={() => { c.run(); setOpen(false); }} style={{ padding: "9px 16px", fontSize: 12, color: i === idx ? T.cyan : T.txt, background: i === idx ? T.bg3 : "transparent", cursor: "pointer", fontFamily: "ui-monospace,monospace" }}>{c.label}</div>
          ))}
          {!filtered.length && <div style={{ padding: 16, color: T.txtFaint, fontSize: 12 }}>No matching command.</div>}
        </div>
      </div>
    </div>
  );
}

function downloadJSON(project) {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "project.aegis.json"; a.click();
}
function downloadCode(project) {
  const html = exportCode(project);
  const blob = new Blob([html], { type: "text/html" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "export.html"; a.click();
}
