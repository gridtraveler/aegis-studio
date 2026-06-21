import React, { useState } from "react";
import { useStore } from "../core/store.js";
import { evalTracks } from "../core/anim.js";
import { T } from "../core/tokens.js";
import { Clock, AlignHorizontalJustifyStart, AlignHorizontalJustifyEnd, AlignHorizontalJustifyCenter, AlignVerticalJustifyStart, AlignVerticalJustifyEnd, AlignVerticalJustifyCenter, BringToFront, SendToBack, ChevronUp, ChevronDown } from "lucide-react";

export function Inspector() {
  const s = useStore();
  const sel = s.selectedNodes();
  if (!sel.length) return <Shell><div style={{ padding: 20, fontSize: 10, color: T.txtFaint, lineHeight: 1.9, letterSpacing: 0.3 }}>No selection. Pick a component to edit look, feel, timing and animation. Drag a box to select many.</div></Shell>;
  if (sel.length > 1) return <Shell><MultiTools count={sel.length} /></Shell>;
  return <Shell><Single node={sel[0]} /></Shell>;
}
function Shell({ children }) {
  return <div style={{ width: 256, background: T.bg1, borderLeft: `1px solid ${T.line}`, display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" }}>{children}</div>;
}

function MultiTools({ count }) {
  const s = useStore();
  const A = ({ mode, children }) => <button onClick={() => s.align(mode)} style={ic}>{children}</button>;
  return (
    <div>
      <Sec title={`${count} selected`}>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          <A mode="left"><AlignHorizontalJustifyStart size={15} /></A>
          <A mode="hcenter"><AlignHorizontalJustifyCenter size={15} /></A>
          <A mode="right"><AlignHorizontalJustifyEnd size={15} /></A>
          <A mode="top"><AlignVerticalJustifyStart size={15} /></A>
          <A mode="vcenter"><AlignVerticalJustifyCenter size={15} /></A>
          <A mode="bottom"><AlignVerticalJustifyEnd size={15} /></A>
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
          <button onClick={s.duplicateSelected} style={{ ...mini, flex: 1 }}>Duplicate</button>
          <button onClick={s.deleteSelected} style={{ ...mini, flex: 1, color: T.red }}>Delete</button>
        </div>
      </Sec>
    </div>
  );
}

function Single({ node }) {
  const s = useStore();
  const p = node.props;
  const animated = evalTracks(s.project.tracks, s.time)[node.id] || {};
  const tracks = s.project.tracks.filter(t => t.nodeId === node.id);
  const hasVal = ["gauge","compass","attitude","horizon","readout","slider","bargraph","toggle"].includes(node.type);

  const KfBtn = ({ prop }) => {
    const active = tracks.some(t => t.prop === prop);
    const cur = animated[prop] ?? (prop === "x" ? node.x : prop === "y" ? node.y : prop === "rot" ? node.rot : prop === "opacity" ? p.opacity : prop === "scale" ? 1 : prop === "glow" ? p.glow : p.value);
    return <button title="Keyframe at playhead" onClick={() => s.addKeyframe(node.id, prop, cur)} style={{ width: 20, height: 20, borderRadius: 3, border: "none", background: active ? T.cyanDim : T.bg3, color: active ? "#fff" : T.txtDim, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Clock size={11} /></button>;
  };

  return (
    <div>
      <div style={{ padding: "12px 14px", borderBottom: `1px solid ${T.line}`, display: "flex", alignItems: "center", gap: 8 }}>
        <input value={node.name} onChange={(e) => s.updateNode(node.id, { name: e.target.value })} style={{ flex: 1, background: "none", border: "none", color: T.txt, fontSize: 13, fontWeight: 600, fontFamily: "ui-monospace,monospace" }} />
        <span style={{ fontSize: 8.5, padding: "2px 7px", borderRadius: 3, background: T.bg3, color: T.cyan, letterSpacing: 1, textTransform: "uppercase" }}>{node.type}</span>
      </div>

      <Sec title="Arrange">
        <div style={{ display: "flex", gap: 4 }}>
          <button onClick={() => s.reorder(node.id, "front")} style={ic} title="To front"><BringToFront size={14} /></button>
          <button onClick={() => s.reorder(node.id, "up")} style={ic} title="Forward"><ChevronUp size={14} /></button>
          <button onClick={() => s.reorder(node.id, "down")} style={ic} title="Backward"><ChevronDown size={14} /></button>
          <button onClick={() => s.reorder(node.id, "back")} style={ic} title="To back"><SendToBack size={14} /></button>
        </div>
      </Sec>

      <Sec title="Transform">
        <Row label="Pos"><Num v={animated.x ?? node.x} on={(v) => s.updateNode(node.id, { x: v })} /><KfBtn prop="x" /><Num v={animated.y ?? node.y} on={(v) => s.updateNode(node.id, { y: v })} /><KfBtn prop="y" /></Row>
        <Row label="Size"><Num v={node.w} on={(v) => s.updateNode(node.id, { w: v })} /><KfBtn prop="w" /><Num v={node.h} on={(v) => s.updateNode(node.id, { h: v })} /><KfBtn prop="h" /></Row>
        <Row label="Rotate"><Num v={animated.rot ?? node.rot} on={(v) => s.updateNode(node.id, { rot: v })} /><KfBtn prop="rot" /><span style={dim}>deg</span></Row>
        <Row label="Scale"><span style={{ ...dim, flex: 1 }}>keyframe only →</span><KfBtn prop="scale" /></Row>
      </Sec>

      <Sec title="Appearance">
        <Row label="Accent"><Color v={p.color} on={(v) => s.updateProps(node.id, { color: v })} /><span style={{ ...dim, fontFamily: "ui-monospace,monospace" }}>{p.color}</span></Row>
        <Row label="Fill"><Color v={p.fill} on={(v) => s.updateProps(node.id, { fill: v })} /><button onClick={() => s.updateProps(node.id, { fill: "transparent" })} style={chip}>none</button></Row>
        <Row label="Stroke"><Color v={p.stroke} on={(v) => s.updateProps(node.id, { stroke: v })} /><Num v={p.strokeW} on={(v) => s.updateProps(node.id, { strokeW: v })} w={42} /></Row>
        <Row label="Radius"><Num v={p.radius} on={(v) => s.updateProps(node.id, { radius: v })} /></Row>
        <Row label="Opacity"><input type="range" min="0" max="1" step="0.01" value={animated.opacity ?? p.opacity} onChange={(e) => s.updateProps(node.id, { opacity: +e.target.value })} style={{ flex: 1, accentColor: T.cyan }} /><KfBtn prop="opacity" /></Row>
        <Row label="Glow"><input type="range" min="0" max="1" step="0.01" value={animated.glow ?? p.glow} onChange={(e) => s.updateProps(node.id, { glow: +e.target.value })} style={{ flex: 1, accentColor: T.cyan }} /><KfBtn prop="glow" /></Row>
      </Sec>

      <Sec title="Content">
        <Row label="Label"><input value={p.label} onChange={(e) => s.updateProps(node.id, { label: e.target.value })} style={txtIn} /></Row>
        {!["radar","reticle"].includes(node.type) && <Row label="Font"><Num v={p.fontSize} on={(v) => s.updateProps(node.id, { fontSize: v })} /><span style={dim}>px</span></Row>}
        {hasVal && <Row label="Value"><Num v={animated.value ?? p.value} on={(v) => s.updateProps(node.id, { value: v })} w={68} /><KfBtn prop="value" /></Row>}
      </Sec>

      <Sec title="Effects">
        <EffectsStack node={node} />
      </Sec>

      <Sec title="Expressions">
        <ExprBind node={node} animated={animated} />
      </Sec>

      <Sec title="Workflow">
        <button onClick={s.saveAsComponent} style={{ ...mini, width: "100%", justifyContent: "center" }}>Save as component</button>
        <div style={{ fontSize: 9, color: T.txtFaint, lineHeight: 1.6, marginTop: 8 }}>Move the playhead, change a value, tap a ⏱ clock to keyframe it. Add a second keyframe later in time to animate.</div>
      </Sec>
    </div>
  );
}

const dim = { fontSize: 9, color: T.txtDim };
const txtIn = { flex: 1, background: T.bg0, border: `1px solid ${T.line}`, color: T.txt, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: "ui-monospace,monospace" };
const chip = { fontSize: 9, padding: "3px 7px", background: T.bg3, border: "none", borderRadius: 3, color: T.txtDim, cursor: "pointer" };
const ic = { width: 30, height: 28, borderRadius: 5, border: `1px solid ${T.line}`, background: T.bg2, color: T.txtDim, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };
const mini = { display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "7px 11px", borderRadius: 6, border: `1px solid ${T.line}`, background: T.bg2, color: T.txt, fontSize: 10.5, cursor: "pointer" };

function Sec({ title, children }) {
  return <div style={{ padding: "12px 14px", borderBottom: `1px solid ${T.line}` }}><div style={{ fontSize: 9.5, letterSpacing: 2, color: T.cyan, textTransform: "uppercase", marginBottom: 10, fontFamily: "ui-monospace,monospace" }}>{title}</div>{children}</div>;
}
function Row({ label, children }) {
  return <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8 }}><span style={{ width: 52, fontSize: 9.5, letterSpacing: 1, color: T.txtDim, textTransform: "uppercase", fontFamily: "ui-monospace,monospace" }}>{label}</span><div style={{ flex: 1, display: "flex", gap: 6, alignItems: "center" }}>{children}</div></div>;
}
function Num({ v, on, w }) {
  return <input type="number" value={Math.round((v ?? 0) * 100) / 100} onChange={(e) => on(parseFloat(e.target.value) || 0)} style={{ width: w || 54, background: T.bg0, border: `1px solid ${T.line}`, color: T.txt, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: "ui-monospace,monospace" }} />;
}
function Color({ v, on }) {
  return <input type="color" value={v?.startsWith("#") ? v : "#3fe0d0"} onChange={(e) => on(e.target.value)} style={{ width: 28, height: 24, border: `1px solid ${T.line}`, borderRadius: 4, background: "none", cursor: "pointer", padding: 0 }} />;
}

const EFFECT_KINDS = ["blur", "brightness", "contrast", "saturate", "hue", "invert", "scanlines", "crt", "chroma"];
function EffectsStack({ node }) {
  const s = useStore();
  const fx = node.props.effects || [];
  const [add, setAdd] = useState("blur");
  return (
    <div>
      {fx.map((e) => (
        <div key={e.id} style={{ marginBottom: 8, padding: 8, background: T.bg2, border: `1px solid ${T.line}`, borderRadius: 5 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <input type="checkbox" checked={e.enabled} onChange={(ev) => s.updateEffect(node.id, e.id, { enabled: ev.target.checked })} />
            <span style={{ flex: 1, fontSize: 10, color: T.txt, fontFamily: "ui-monospace,monospace", textTransform: "uppercase", letterSpacing: 1 }}>{e.kind}</span>
            <button onClick={() => s.removeEffect(node.id, e.id)} style={{ background: "none", border: "none", color: T.txtFaint, cursor: "pointer" }}>✕</button>
          </div>
          {!["scanlines", "crt"].includes(e.kind) && <input type="range" min="0" max="1" step="0.01" value={e.amount} onChange={(ev) => s.updateEffect(node.id, e.id, { amount: +ev.target.value })} style={{ width: "100%", accentColor: T.cyan }} />}
        </div>
      ))}
      <div style={{ display: "flex", gap: 6 }}>
        <select value={add} onChange={(e) => setAdd(e.target.value)} style={{ ...txtIn, flex: 1 }}>{EFFECT_KINDS.map(k => <option key={k}>{k}</option>)}</select>
        <button onClick={() => s.addEffect(node.id, add)} style={{ ...mini, width: 36, padding: 0, justifyContent: "center" }}>+</button>
      </div>
    </div>
  );
}

function ExprBind({ node, animated }) {
  const s = useStore();
  const ex = node.props.expr || {};
  const [prop, setProp] = useState("value");
  const [code, setCode] = useState("");
  const PROPS = ["value", "x", "y", "rot", "opacity", "scale", "glow"];
  return (
    <div>
      {Object.entries(ex).map(([pr, c]) => (
        <div key={pr} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
          <span style={{ fontSize: 9.5, color: T.cyan, width: 44, fontFamily: "ui-monospace,monospace" }}>{pr}</span>
          <input value={c} onChange={(e) => s.setExpr(node.id, pr, e.target.value)} style={{ ...txtIn, fontSize: 10 }} />
          <button onClick={() => s.setExpr(node.id, pr, "")} style={{ background: "none", border: "none", color: T.txtFaint, cursor: "pointer" }}>✕</button>
        </div>
      ))}
      <div style={{ display: "flex", gap: 5, marginTop: 4 }}>
        <select value={prop} onChange={(e) => setProp(e.target.value)} style={{ ...txtIn, flex: "0 0 70px", fontSize: 10 }}>{PROPS.map(p => <option key={p}>{p}</option>)}</select>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="sin(time*2)*50+50" style={{ ...txtIn, fontSize: 10 }} />
        <button onClick={() => { if (code) { s.setExpr(node.id, prop, code); setCode(""); } }} style={{ ...mini, width: 30, padding: 0, justifyContent: "center" }}>+</button>
      </div>
      <div style={{ fontSize: 8.5, color: T.txtFaint, marginTop: 6, lineHeight: 1.5 }}>vars: time, $sourceName · fns: sin cos noise tri pulse clamp lerp fit</div>
    </div>
  );
}
