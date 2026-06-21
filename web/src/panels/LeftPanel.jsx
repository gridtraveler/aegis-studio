import React, { useState, useRef } from "react";
import { useStore } from "../core/store.js";
import { T } from "../core/tokens.js";
import { Layers, Database, Component, Lock, Unlock, Eye, EyeOff, Trash2, Plus, Upload, Box, Image as ImageIcon, Radio } from "lucide-react";

export function LeftPanel() {
  const [tab, setTab] = useState("layers");
  const tabs = [["layers", Layers, "Layers"], ["assets", Database, "CMS"], ["components", Component, "Lib"], ["sources", Radio, "Data"]];
  return (
    <div style={{ width: 234, background: T.bg1, borderRight: `1px solid ${T.line}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
      <div style={{ display: "flex", borderBottom: `1px solid ${T.line}` }}>
        {tabs.map(([k, I, lbl]) => (
          <button key={k} onClick={() => setTab(k)} style={{ flex: 1, padding: "9px 0", display: "flex", alignItems: "center", justifyContent: "center", gap: 4, background: tab === k ? T.bg2 : "transparent", color: tab === k ? T.cyan : T.txtDim, border: "none", borderBottom: tab === k ? `2px solid ${T.cyan}` : "2px solid transparent", fontSize: 9, letterSpacing: 0.3, cursor: "pointer", fontFamily: "ui-monospace,monospace" }}><I size={12} /> {lbl}</button>
        ))}
      </div>
      {tab === "layers" && <LayersTab />}
      {tab === "assets" && <AssetsTab />}
      {tab === "components" && <ComponentsTab />}
      {tab === "sources" && <SourcesTab />}
    </div>
  );
}

function SourcesTab() {
  const s = useStore();
  const sources = s.project.sources;
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: 10 }}>
      <div style={{ fontSize: 9, letterSpacing: 1.5, color: T.txtDim, marginBottom: 8, textTransform: "uppercase", fontFamily: "ui-monospace,monospace" }}>Live Data Sources</div>
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        <button onClick={() => s.addSource({ name: "Sim", var: "sim" + (sources.length + 1), kind: "sine", freq: 0.5, amp: 50, offset: 50 })} style={{ ...mini, flex: 1, justifyContent: "center" }}><Plus size={12} /> Sim</button>
        <button onClick={() => s.addSource({ name: "Feed", var: "feed" + (sources.length + 1), kind: "ws", url: "" })} style={{ ...mini, flex: 1, justifyContent: "center" }}><Plus size={12} /> WS</button>
      </div>
      {sources.map((src) => (
        <div key={src.id} style={{ padding: 9, background: T.bg2, border: `1px solid ${T.line}`, borderRadius: 6, marginBottom: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <input value={src.var} onChange={(e) => s.updateSource(src.id, { var: e.target.value })} style={{ ...vin, flex: 1 }} />
            <span style={{ fontSize: 13, color: T.cyan, fontFamily: "ui-monospace,monospace", fontWeight: 700 }}>{Math.round(src.value)}</span>
            <button onClick={() => s.removeSource(src.id)} style={{ background: "none", border: "none", color: T.txtFaint, cursor: "pointer" }}><Trash2 size={12} /></button>
          </div>
          <div style={{ fontSize: 8.5, color: T.txtFaint, marginBottom: 5 }}>bind in expr as ${src.var} · kind: {src.kind}</div>
          {src.kind === "ws" && <input value={src.url} onChange={(e) => s.updateSource(src.id, { url: e.target.value })} placeholder="wss://your-telemetry-feed" style={{ ...vin, width: "100%" }} />}
          {src.kind === "sine" && <input type="range" min="0" max="100" value={src.value} onChange={(e) => s.updateSource(src.id, { value: +e.target.value })} style={{ width: "100%", accentColor: T.cyan }} />}
        </div>
      ))}
      {!sources.length && <Empty>Add a simulated signal or a WebSocket telemetry feed, then drive any property with an expression like fit($sim1,0,100,0,360).</Empty>}
    </div>
  );
}
const vin = { background: T.bg0, border: `1px solid ${T.line}`, color: T.txt, borderRadius: 4, padding: "4px 6px", fontSize: 10, fontFamily: "ui-monospace,monospace" };

function LayersTab() {
  const s = useStore();
  const nodes = s.nodes();
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: 6 }}>
      {[...nodes].reverse().map((n) => {
        const sel = s.selected.includes(n.id);
        return (
          <div key={n.id} onMouseDown={(e) => s.select([n.id], e.shiftKey)} style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 8px", borderRadius: 5, cursor: "pointer", background: sel ? T.bg3 : "transparent", marginBottom: 2 }}>
            <span style={{ flex: 1, fontSize: 11, color: sel ? T.txt : T.txtDim, fontFamily: "ui-monospace,monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.name}</span>
            <Icn onClick={(e) => { e.stopPropagation(); s.updateNode(n.id, { hidden: !n.hidden }); }}>{n.hidden ? <EyeOff size={12} /> : <Eye size={12} />}</Icn>
            <Icn onClick={(e) => { e.stopPropagation(); s.updateNode(n.id, { locked: !n.locked }); }}>{n.locked ? <Lock size={12} /> : <Unlock size={12} />}</Icn>
            <Icn onClick={(e) => { e.stopPropagation(); s.select([n.id]); s.deleteSelected(); }}><Trash2 size={12} /></Icn>
          </div>
        );
      })}
      {!nodes.length && <Empty>Empty screen. Drop components from the rail.</Empty>}
    </div>
  );
}

function AssetsTab() {
  const s = useStore();
  const fileRef = useRef();
  const onUpload = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((f) => {
      const r = new FileReader();
      r.onload = () => s.addAsset({ name: f.name, kind: f.type.startsWith("image") ? "image" : "file", tag: "uploaded", data: r.result });
      r.readAsDataURL(f);
    });
  };
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: 10 }}>
      <div style={{ fontSize: 9, letterSpacing: 1.5, color: T.txtDim, marginBottom: 8, textTransform: "uppercase", fontFamily: "ui-monospace,monospace" }}>Asset Library</div>
      <button onClick={() => fileRef.current.click()} style={{ ...mini, width: "100%", justifyContent: "center", marginBottom: 10 }}><Upload size={13} /> Upload images / assets</button>
      <input ref={fileRef} type="file" accept="image/*" multiple onChange={onUpload} style={{ display: "none" }} />
      {s.project.assets.map((a) => (
        <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: 8, borderRadius: 6, background: T.bg2, marginBottom: 6, border: `1px solid ${T.line}` }}>
          <div style={{ width: 32, height: 32, borderRadius: 4, background: T.bg0, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", color: T.cyan, flexShrink: 0 }}>
            {a.data && a.kind === "image" ? <img src={a.data} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <ImageIcon size={14} />}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 10.5, color: T.txt, fontFamily: "ui-monospace,monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name}</div>
            <div style={{ fontSize: 8.5, color: T.txtDim, letterSpacing: 1, textTransform: "uppercase" }}>{a.tag}</div>
          </div>
          {a.kind === "image" && a.data && (
            <Icn onClick={() => { const id = s.addNode("image", 120, 120); s.updateProps(id, { src: a.data }); }} title="Place on canvas"><Plus size={13} /></Icn>
          )}
          <Icn onClick={() => s.removeAsset(a.id)}><Trash2 size={12} /></Icn>
        </div>
      ))}
      {!s.project.assets.length && <Empty>No assets yet. Upload images to use as backgrounds, textures, or platform silhouettes.</Empty>}
    </div>
  );
}

function ComponentsTab() {
  const s = useStore();
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: 10 }}>
      <div style={{ fontSize: 9, letterSpacing: 1.5, color: T.txtDim, marginBottom: 8, textTransform: "uppercase", fontFamily: "ui-monospace,monospace" }}>Saved Components</div>
      <button onClick={s.saveAsComponent} style={{ ...mini, width: "100%", justifyContent: "center", marginBottom: 10 }}><Plus size={13} /> Save selection as component</button>
      {s.project.components.map((c) => (
        <div key={c.id} onClick={() => s.insertComponent(c.id)} style={{ display: "flex", alignItems: "center", gap: 8, padding: 9, borderRadius: 6, background: T.bg2, marginBottom: 6, border: `1px solid ${T.line}`, cursor: "pointer" }}>
          <Box size={14} color={T.cyan} />
          <span style={{ flex: 1, fontSize: 11, color: T.txt, fontFamily: "ui-monospace,monospace" }}>{c.name}</span>
          <span style={{ fontSize: 8, color: T.txtFaint }}>insert</span>
        </div>
      ))}
      {!s.project.components.length && <Empty>Select one component on the canvas and save it here to reuse across screens.</Empty>}
    </div>
  );
}

const mini = { display: "flex", alignItems: "center", gap: 6, padding: "7px 11px", borderRadius: 6, border: `1px solid ${T.line}`, background: T.bg2, color: T.txt, fontSize: 10.5, cursor: "pointer" };
function Icn({ children, onClick, title }) { return <button title={title} onClick={onClick} style={{ background: "none", border: "none", color: T.txtFaint, cursor: "pointer", padding: 0, display: "flex" }}>{children}</button>; }
function Empty({ children }) { return <div style={{ padding: 14, fontSize: 10, color: T.txtFaint, textAlign: "center", lineHeight: 1.7, letterSpacing: 0.3 }}>{children}</div>; }
