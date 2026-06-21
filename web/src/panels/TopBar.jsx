import React, { useRef } from "react";
import { useStore } from "../core/store.js";
import { T, VOCAB } from "../core/tokens.js";
import { Undo2, Redo2, Save, FolderOpen, Maximize2, Plus, X, FilePlus2, Mic, Command, Sparkles } from "lucide-react";

export function TopBar({ audioOn, setAudioOn, onCopilot }) {
  const s = useStore();
  const fileRef = useRef();
  const p = s.project;

  const save = () => {
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${p.name.replace(/\s+/g, "-").toLowerCase()}.aegis.json`;
    a.click();
  };
  const open = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { s.loadProjectData(JSON.parse(r.result)); } catch { alert("Couldn't read that project file."); } };
    r.readAsText(f);
    e.target.value = "";
  };

  return (
    <div style={{ height: 48, display: "flex", alignItems: "center", padding: "0 12px", borderBottom: `1px solid ${T.line}`, background: T.bg1, gap: 12, flexShrink: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <div style={{ width: 22, height: 22, position: "relative" }}>
          <div style={{ position: "absolute", inset: 0, border: `1.5px solid ${T.cyan}`, transform: "rotate(45deg)" }} />
          <div style={{ position: "absolute", inset: 6, background: T.cyan, transform: "rotate(45deg)" }} />
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 3, color: T.txt }}>AEGIS STUDIO</div>
          <input value={p.name} onChange={(e) => s.renameProject(e.target.value)} style={{ fontSize: 8, letterSpacing: 1, color: T.txtDim, background: "none", border: "none", marginTop: -2, width: 130 }} />
        </div>
      </div>

      <select value={p.vertical} onChange={(e) => s.setVertical(e.target.value)} style={{ background: T.bg2, color: T.cyan, border: `1px solid ${T.line}`, borderRadius: 5, padding: "5px 8px", fontSize: 10, letterSpacing: 1, fontFamily: "ui-monospace,monospace" }}>
        {Object.keys(VOCAB).map((v) => <option key={v} value={v}>{v.toUpperCase()}</option>)}
      </select>

      <div style={{ width: 1, height: 24, background: T.line }} />

      <div style={{ display: "flex", gap: 4, alignItems: "center", overflowX: "auto", maxWidth: 360 }}>
        {p.screens.map((sc) => (
          <div key={sc.id} style={{ display: "flex", alignItems: "center", gap: 2 }}>
            <button onClick={() => s.setActiveScreen(sc.id)} onDoubleClick={() => { const n = prompt("Screen name", sc.name); if (n) s.renameScreen(sc.id, n); }} style={{ padding: "5px 11px", borderRadius: 5, border: `1px solid ${sc.id === p.activeScreen ? T.cyanDim : T.line}`, background: sc.id === p.activeScreen ? T.bg3 : "transparent", color: sc.id === p.activeScreen ? T.cyan : T.txtDim, fontSize: 10, letterSpacing: 0.5, cursor: "pointer", fontFamily: "ui-monospace,monospace", whiteSpace: "nowrap" }}>{sc.name}</button>
            {p.screens.length > 1 && <button onClick={() => s.deleteScreen(sc.id)} style={{ background: "none", border: "none", color: T.txtFaint, cursor: "pointer", padding: 0 }}><X size={11} /></button>}
          </div>
        ))}
        <button onClick={s.addScreen} style={{ ...ic, width: 26, height: 26 }}><Plus size={14} /></button>
      </div>

      <div style={{ flex: 1 }} />

      <button onClick={() => setAudioOn(!audioOn)} style={{ ...ic, color: audioOn ? T.red : T.txt, borderColor: audioOn ? T.red : T.line }} title="Audio-reactive (mic)"><Mic size={15} /></button>
      <button onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }))} style={mini} title="Command palette (⌘K)"><Command size={13} /> ⌘K</button>
      <button onClick={s.undo} disabled={!s.past.length} style={{ ...ic, opacity: s.past.length ? 1 : 0.4 }} title="Undo (⌘Z)"><Undo2 size={15} /></button>
      <button onClick={s.redo} disabled={!s.future.length} style={{ ...ic, opacity: s.future.length ? 1 : 0.4 }} title="Redo (⌘⇧Z)"><Redo2 size={15} /></button>
      <button onClick={() => { if (confirm("Start a new blank project? Unsaved work is kept in browser until overwritten.")) s.newProject(); }} style={mini} title="New"><FilePlus2 size={13} /> New</button>
      <button onClick={() => fileRef.current.click()} style={mini}><FolderOpen size={13} /> Open</button>
      <input ref={fileRef} type="file" accept=".json" onChange={open} style={{ display: "none" }} />
      <button onClick={save} style={mini}><Save size={13} /> Save</button>
      <button onClick={onCopilot} style={{ ...mini, background: `linear-gradient(135deg, ${T.cyan}22, ${T.violet}22)`, borderColor: T.cyanDim, color: T.cyan }} title="AI Copilot (⌘J)"><Sparkles size={13} /> Copilot</button>
      <button onClick={() => { s.setPresenting(true); s.setTime(0); s.setPlaying(true); }} style={{ ...mini, background: T.cyanDim, color: "#fff", border: "none" }}><Maximize2 size={13} /> Present</button>
    </div>
  );
}
const ic = { width: 30, height: 28, borderRadius: 6, border: `1px solid ${T.line}`, background: T.bg2, color: T.txt, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };
const mini = { display: "flex", alignItems: "center", gap: 6, padding: "6px 11px", borderRadius: 6, border: `1px solid ${T.line}`, background: T.bg2, color: T.txt, fontSize: 11, cursor: "pointer" };
