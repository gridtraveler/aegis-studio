import React, { useState, useRef, useEffect } from "react";
import { useStore } from "../core/store.js";
import { T } from "../core/tokens.js";
import { generateProgram, COPILOT_EXAMPLES, AI_PROVIDERS, getAIProvider, setAIProvider } from "../core/copilot.js";
import { Sparkles, X, CornerDownLeft, Undo2, Loader2, Wand2, AlertTriangle } from "lucide-react";

export function Copilot({ open, onClose }) {
  const s = useStore();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]); // {role, text, report?}
  const [replace, setReplace] = useState(false);
  const [provider, setProviderState] = useState(getAIProvider());
  const scrollRef = useRef();
  const inputRef = useRef();

  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 250); }, [open]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 1e6, behavior: "smooth" }); }, [log, busy]);

  const run = async (prompt) => {
    const text = (prompt ?? input).trim();
    if (!text || busy) return;
    setInput("");
    setLog((l) => [...l, { role: "user", text }]);
    setBusy(true);
    try {
      const screen = s.activeScreen();
      // build a short history for multi-turn edits
      const history = log.filter(m => m.role === "user").slice(-3).map(m => ({ role: "user", content: m.text }));
      const { program, provider: usedProvider } = await generateProgram(text, screen, history);
      const report = s.applyProgram(program, { replace });
      const summary = `${usedProvider === "offline" ? "Offline builder" : "AI add-on"}: built ${report.added} component${report.added !== 1 ? "s" : ""}` +
        (report.graph ? `, ${report.graph} signal node${report.graph !== 1 ? "s" : ""}` : "") +
        (report.binds ? `, ${report.binds} bind${report.binds !== 1 ? "s" : ""}` : "") +
        (report.keys ? `, ${report.keys} keyframe${report.keys !== 1 ? "s" : ""}` : "") + ".";
      setLog((l) => [...l, { role: "ai", text: summary, report }]);
    } catch (e) {
      setLog((l) => [...l, { role: "error", text: e.message || "Generation failed. Try rephrasing." }]);
    } finally {
      setBusy(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  return (
    <>
      {/* scrim */}
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: open ? "#0006" : "transparent", backdropFilter: open ? "blur(2px)" : "none", zIndex: 250, pointerEvents: open ? "auto" : "none", transition: "background .3s" }} />
      {/* panel */}
      <div style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: 420, maxWidth: "92vw", background: T.bg1, borderLeft: `1px solid ${T.lineHot}`, zIndex: 251, display: "flex", flexDirection: "column", transform: open ? "translateX(0)" : "translateX(100%)", transition: "transform .32s cubic-bezier(.22,1,.36,1)", boxShadow: open ? "-30px 0 80px #000a" : "none" }}>
        {/* header */}
        <div style={{ padding: "16px 18px", borderBottom: `1px solid ${T.line}`, display: "flex", alignItems: "center", gap: 11, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, background: `radial-gradient(120px 60px at 30px 50%, ${T.cyan}22, transparent)` }} />
          <div style={{ width: 30, height: 30, borderRadius: 8, background: `linear-gradient(135deg, ${T.cyan}, ${T.violet})`, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
            <Sparkles size={16} color="#0a0e14" />
          </div>
          <div style={{ flex: 1, position: "relative" }}>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, color: T.txt }}>AEGIS COPILOT</div>
            <div style={{ fontSize: 9, letterSpacing: 1.5, color: T.txtDim, marginTop: 1 }}>DESCRIBE IT · IT BUILDS IT</div>
          </div>
          <button onClick={onClose} style={iconBtn}><X size={16} /></button>
        </div>

        {/* conversation */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          {!log.length && (
            <div style={{ marginTop: 6 }}>
              <div style={{ fontSize: 12, color: T.txtDim, lineHeight: 1.7, marginBottom: 14 }}>
                Describe an interface in plain language. The default offline builder creates real components, wires the signal graph, sets expressions, and animates them — all undoable in one step. Optional AI providers can be enabled without making the editor depend on them.
              </div>
              <div style={{ fontSize: 9, letterSpacing: 1.5, color: T.txtFaint, textTransform: "uppercase", marginBottom: 8 }}>Try</div>
              {COPILOT_EXAMPLES.map((ex) => (
                <button key={ex} onClick={() => run(ex)} style={chip}><Wand2 size={12} style={{ flexShrink: 0, marginTop: 1 }} /> <span>{ex}</span></button>
              ))}
            </div>
          )}
          {log.map((m, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: m.role === "user" ? "flex-end" : "flex-start" }}>
              <div style={{
                maxWidth: "88%", padding: "10px 13px", borderRadius: 12, fontSize: 12.5, lineHeight: 1.55,
                background: m.role === "user" ? T.cyanDim : m.role === "error" ? "rgba(255,85,96,0.12)" : T.bg2,
                color: m.role === "user" ? "#eafffd" : m.role === "error" ? T.red : T.txt,
                border: m.role === "ai" ? `1px solid ${T.line}` : m.role === "error" ? `1px solid ${T.red}44` : "none",
                fontFamily: m.role === "ai" ? "ui-monospace,monospace" : "inherit",
              }}>
                {m.role === "error" && <AlertTriangle size={13} style={{ display: "inline", marginRight: 6, verticalAlign: "-2px" }} />}
                {m.text}
                {m.report?.warnings?.length > 0 && (
                  <div style={{ marginTop: 6, fontSize: 10, color: T.amber }}>{m.report.warnings.length} item(s) skipped.</div>
                )}
              </div>
              {m.role === "ai" && (
                <button onClick={() => s.undo()} style={{ ...miniGhost, marginTop: 5 }}><Undo2 size={11} /> Undo this</button>
              )}
            </div>
          ))}
          {busy && (
            <div style={{ display: "flex", alignItems: "center", gap: 9, color: T.cyan, fontSize: 12, fontFamily: "ui-monospace,monospace" }}>
              <Loader2 size={14} className="aegis-spin" /> Designing…
            </div>
          )}
        </div>

        {/* composer */}
        <div style={{ padding: 14, borderTop: `1px solid ${T.line}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: T.txtDim, cursor: "pointer", userSelect: "none" }}>
              <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} /> Replace current screen
            </label>
            <select value={provider} onChange={(e) => { setProviderState(e.target.value); setAIProvider(e.target.value); }} title="AI provider" style={{ marginLeft: "auto", background: T.bg0, color: T.txtDim, border: `1px solid ${T.line}`, borderRadius: 6, fontSize: 10, padding: "4px 6px" }}>
              {AI_PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-end", background: T.bg0, border: `1px solid ${T.lineHot}`, borderRadius: 10, padding: 8 }}>
            <textarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); run(); } }}
              placeholder="Describe the interface to build or change…" rows={2}
              style={{ flex: 1, background: "none", border: "none", color: T.txt, fontSize: 13, resize: "none", outline: "none", fontFamily: "inherit", lineHeight: 1.5 }} />
            <button onClick={() => run()} disabled={busy || !input.trim()} style={{ ...sendBtn, opacity: busy || !input.trim() ? 0.4 : 1 }}>
              {busy ? <Loader2 size={16} className="aegis-spin" /> : <CornerDownLeft size={16} />}
            </button>
          </div>
          <div style={{ fontSize: 9, color: T.txtFaint, marginTop: 7, textAlign: "center" }}>Enter to build · Shift+Enter for newline · core is offline-free · AI is optional add-on</div>
        </div>
      </div>
    </>
  );
}

const iconBtn = { width: 30, height: 30, borderRadius: 7, border: "none", background: T.bg2, color: T.txtDim, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };
const sendBtn = { width: 38, height: 38, borderRadius: 8, border: "none", background: `linear-gradient(135deg, ${T.cyan}, ${T.violet})`, color: "#0a0e14", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
const chip = { display: "flex", gap: 9, alignItems: "flex-start", textAlign: "left", width: "100%", padding: "10px 12px", marginBottom: 7, background: T.bg2, border: `1px solid ${T.line}`, borderRadius: 9, color: T.txt, fontSize: 11.5, lineHeight: 1.45, cursor: "pointer" };
const miniGhost = { display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 9px", background: "transparent", border: `1px solid ${T.line}`, borderRadius: 6, color: T.txtDim, fontSize: 10, cursor: "pointer" };
