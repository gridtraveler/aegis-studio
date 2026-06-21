import React, { useRef, useState, useEffect } from "react";
import { useStore } from "../core/store.js";
import { T } from "../core/tokens.js";
import { GRAPH_NODE_TYPES } from "../core/graph.js";
import { resolveAll } from "../core/resolve.js";
import { Plus, Trash2, Zap, Link2 } from "lucide-react";

const NODE_W = 132, NODE_H = 64;

export function GraphEditor({ ambient, audioRef }) {
  const s = useStore();
  const g = s.project.graph;
  const ref = useRef();
  const drag = useRef(null);
  const [wire, setWire] = useState(null); // dragging a connection
  const [menu, setMenu] = useState(null);
  const [sel, setSel] = useState(null);

  const live = resolveAll(s.project, s.time, audioRef?.current).graphOut;

  const onNodeDown = (e, n) => {
    e.stopPropagation();
    setSel(n.id);
    const r = ref.current.getBoundingClientRect();
    drag.current = { id: n.id, ox: n.x, oy: n.y, sx: e.clientX, sy: e.clientY };
  };
  useEffect(() => {
    const mv = (e) => {
      if (drag.current) {
        const d = drag.current;
        s.updateGraphNode(d.id, { x: d.ox + (e.clientX - d.sx), y: d.oy + (e.clientY - d.sy) });
      }
      if (wire) {
        const r = ref.current.getBoundingClientRect();
        setWire((w) => ({ ...w, mx: e.clientX - r.left, my: e.clientY - r.top }));
      }
    };
    const up = () => { drag.current = null; };
    window.addEventListener("mousemove", mv);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); };
  }, [wire, s]);

  const startWire = (e, fromId) => { e.stopPropagation(); const r = ref.current.getBoundingClientRect(); setWire({ from: fromId, mx: e.clientX - r.left, my: e.clientY - r.top }); };
  const endWire = (e, toId, slot) => { e.stopPropagation(); if (wire) { s.addEdge(wire.from, toId, slot); setWire(null); } };

  const portOut = (n) => ({ x: n.x + NODE_W, y: n.y + NODE_H / 2 });
  const portIn = (n, i, total) => ({ x: n.x, y: n.y + 20 + (i + 0.5) * ((NODE_H - 20) / total) });

  const selNode = g.nodes.find((n) => n.id === sel);

  return (
    <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
      {/* graph canvas */}
      <div ref={ref} onMouseUp={() => setWire(null)} onContextMenu={(e) => { e.preventDefault(); const r = ref.current.getBoundingClientRect(); setMenu({ x: e.clientX - r.left, y: e.clientY - r.top }); }} onClick={() => setMenu(null)}
        style={{ flex: 1, position: "relative", overflow: "hidden", background: `${T.bg0}`, backgroundImage: `radial-gradient(${T.line} 1px, transparent 1px)`, backgroundSize: "18px 18px" }}>
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          {g.edges.map((e) => {
            const a = g.nodes.find(n => n.id === e.from), b = g.nodes.find(n => n.id === e.to);
            if (!a || !b) return null;
            const slot = GRAPH_NODE_TYPES[b.type].ins.indexOf(e.toSlot);
            const p1 = portOut(a), p2 = portIn(b, slot < 0 ? 0 : slot, GRAPH_NODE_TYPES[b.type].ins.length || 1);
            const mx = (p1.x + p2.x) / 2;
            return <path key={e.id} d={`M${p1.x} ${p1.y} C${mx} ${p1.y} ${mx} ${p2.y} ${p2.x} ${p2.y}`} stroke={T.cyanDim} strokeWidth="2" fill="none" />;
          })}
          {wire && (() => { const a = g.nodes.find(n => n.id === wire.from); if (!a) return null; const p1 = portOut(a); return <path d={`M${p1.x} ${p1.y} L${wire.mx} ${wire.my}`} stroke={T.cyan} strokeWidth="2" fill="none" strokeDasharray="4 3" />; })()}
        </svg>

        {g.nodes.map((n) => {
          const def = GRAPH_NODE_TYPES[n.type];
          const val = live[n.id];
          return (
            <div key={n.id} onMouseDown={(e) => onNodeDown(e, n)} style={{ position: "absolute", left: n.x, top: n.y, width: NODE_W, height: NODE_H, background: T.bg2, border: `1px solid ${sel === n.id ? T.cyan : T.line}`, borderRadius: 7, boxShadow: "0 4px 14px #0006", cursor: "grab" }}>
              <div style={{ height: 20, background: def.color + "22", borderBottom: `1px solid ${T.line}`, borderRadius: "6px 6px 0 0", display: "flex", alignItems: "center", padding: "0 8px", gap: 6 }}>
                <span style={{ width: 6, height: 6, borderRadius: 6, background: def.color }} />
                <span style={{ fontSize: 9.5, letterSpacing: 1, color: T.txt, fontFamily: "ui-monospace,monospace" }}>{def.label}</span>
              </div>
              <div style={{ padding: "6px 8px", fontSize: 18, fontWeight: 700, color: def.color, fontFamily: "ui-monospace,monospace" }}>{val !== undefined ? (Math.round(val * 10) / 10) : "—"}</div>
              {/* input ports */}
              {def.ins.map((slot, i) => { const pp = portIn(n, i, def.ins.length); return (
                <div key={slot} onMouseUp={(e) => endWire(e, n.id, slot)} title={slot} style={{ position: "absolute", left: -6, top: 20 + (i + 0.5) * ((NODE_H - 20) / def.ins.length) - 5, width: 11, height: 11, borderRadius: 6, background: T.bg3, border: `1px solid ${T.lineHot}`, cursor: "crosshair" }} />
              ); })}
              {/* output port */}
              <div onMouseDown={(e) => startWire(e, n.id)} title="drag to connect" style={{ position: "absolute", right: -6, top: NODE_H / 2 - 5, width: 11, height: 11, borderRadius: 6, background: def.color, cursor: "crosshair" }} />
            </div>
          );
        })}

        {menu && (
          <div style={{ position: "absolute", left: menu.x, top: menu.y, background: T.bg2, border: `1px solid ${T.lineHot}`, borderRadius: 6, padding: 4, zIndex: 50, boxShadow: "0 8px 24px #000a", width: 130 }}>
            <div style={{ fontSize: 8.5, color: T.txtDim, padding: "3px 8px", letterSpacing: 1 }}>ADD NODE</div>
            {Object.entries(GRAPH_NODE_TYPES).map(([k, def]) => (
              <button key={k} onClick={() => { s.addGraphNode(k, menu.x, menu.y); setMenu(null); }} style={{ display: "flex", alignItems: "center", gap: 7, width: "100%", textAlign: "left", padding: "5px 8px", background: "none", border: "none", color: T.txt, fontSize: 10.5, cursor: "pointer", borderRadius: 4 }}>
                <span style={{ width: 6, height: 6, borderRadius: 6, background: def.color }} /> {def.label}
              </button>
            ))}
          </div>
        )}
        <div style={{ position: "absolute", bottom: 10, left: 12, fontSize: 9, color: T.txtFaint, letterSpacing: 1, fontFamily: "ui-monospace,monospace" }}>RIGHT-CLICK to add · drag ● output → ○ input to wire</div>
      </div>

      {/* graph node inspector */}
      <div style={{ width: 230, background: T.bg1, borderLeft: `1px solid ${T.line}`, overflowY: "auto" }}>
        {!selNode ? <div style={{ padding: 16, fontSize: 10, color: T.txtFaint, lineHeight: 1.8 }}>Select a graph node to edit its parameters and bind its output to a component property.</div> : (
          <GraphNodeInspector node={selNode} />
        )}
      </div>
    </div>
  );
}

function GraphNodeInspector({ node }) {
  const s = useStore();
  const def = GRAPH_NODE_TYPES[node.type];
  const sel = s.selectedNodes();
  const bindTarget = sel[0];
  const PROPS = ["value", "x", "y", "rot", "opacity", "scale", "glow", "w", "h"];

  return (
    <div>
      <div style={{ padding: "12px 14px", borderBottom: `1px solid ${T.line}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: def.color, fontFamily: "ui-monospace,monospace" }}>{def.label}</span>
        <button onClick={() => s.removeGraphNode(node.id)} style={{ background: "none", border: "none", color: T.txtFaint, cursor: "pointer" }}><Trash2 size={13} /></button>
      </div>
      <div style={{ padding: "12px 14px", borderBottom: `1px solid ${T.line}` }}>
        {Object.entries(def.params).map(([k, dv]) => (
          <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <span style={{ width: 56, fontSize: 9.5, color: T.txtDim, textTransform: "uppercase", letterSpacing: 1, fontFamily: "ui-monospace,monospace" }}>{k}</span>
            {typeof dv === "string" && k === "wave" ? (
              <select value={node.params[k]} onChange={(e) => s.updateGraphParams(node.id, { [k]: e.target.value })} style={inp}>{["sine", "square", "saw", "tri"].map(o => <option key={o}>{o}</option>)}</select>
            ) : typeof dv === "string" && k === "op" ? (
              <select value={node.params[k]} onChange={(e) => s.updateGraphParams(node.id, { [k]: e.target.value })} style={inp}>{["add", "sub", "mul", "div", "min", "max", "mod"].map(o => <option key={o}>{o}</option>)}</select>
            ) : typeof dv === "string" && k === "band" ? (
              <select value={node.params[k]} onChange={(e) => s.updateGraphParams(node.id, { [k]: e.target.value })} style={inp}>{["level", "bass", "mid", "treble"].map(o => <option key={o}>{o}</option>)}</select>
            ) : typeof dv === "string" ? (
              <input value={node.params[k]} onChange={(e) => s.updateGraphParams(node.id, { [k]: e.target.value })} style={inp} />
            ) : (
              <input type="number" value={node.params[k]} onChange={(e) => s.updateGraphParams(node.id, { [k]: parseFloat(e.target.value) || 0 })} style={inp} />
            )}
          </div>
        ))}
      </div>
      <div style={{ padding: "12px 14px" }}>
        <div style={{ fontSize: 9.5, letterSpacing: 2, color: T.cyan, textTransform: "uppercase", marginBottom: 8, fontFamily: "ui-monospace,monospace" }}>Bind output →</div>
        {!bindTarget ? <div style={{ fontSize: 9.5, color: T.txtFaint, lineHeight: 1.6 }}>Select a component on the canvas first, then bind this node's value to one of its properties.</div> : (
          <>
            <div style={{ fontSize: 10, color: T.txt, marginBottom: 8, fontFamily: "ui-monospace,monospace" }}>→ {bindTarget.name}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {PROPS.map((pr) => (
                <button key={pr} onClick={() => s.bindGraphTo(node.id, bindTarget.id, pr)} style={{ fontSize: 9.5, padding: "4px 8px", background: T.bg2, border: `1px solid ${T.line}`, borderRadius: 4, color: T.cyan, cursor: "pointer", fontFamily: "ui-monospace,monospace" }}>{pr}</button>
              ))}
            </div>
          </>
        )}
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 9.5, letterSpacing: 2, color: T.txtDim, textTransform: "uppercase", marginBottom: 8, fontFamily: "ui-monospace,monospace" }}>Active binds</div>
          {s.project.graph.binds.filter(b => b.graphNodeId === node.id).map((b) => {
            const tn = s.nodes().find(n => n.id === b.target.nodeId);
            return <div key={b.id} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
              <Link2 size={11} color={T.cyanDim} />
              <span style={{ flex: 1, fontSize: 9.5, color: T.txtDim, fontFamily: "ui-monospace,monospace" }}>{tn?.name || "?"}.{b.target.prop}</span>
              <button onClick={() => s.unbind(b.id)} style={{ background: "none", border: "none", color: T.txtFaint, cursor: "pointer" }}><Trash2 size={10} /></button>
            </div>;
          })}
        </div>
      </div>
    </div>
  );
}
const inp = { flex: 1, background: T.bg0, border: `1px solid ${T.line}`, color: T.txt, borderRadius: 4, padding: "5px 7px", fontSize: 11, fontFamily: "ui-monospace,monospace" };
