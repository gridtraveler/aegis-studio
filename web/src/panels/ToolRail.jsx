import React from "react";
import { useStore } from "../core/store.js";
import { LIBRARY } from "../core/nodes.js";
import { T } from "../core/tokens.js";
import {
  MousePointer2, Square, Type, Image, Box, Activity, Gauge, Plane, Radar,
  Compass, Crosshair, Zap, ToggleLeft, SlidersHorizontal, Grid3x3, BarChart3, Frame, Magnet
} from "lucide-react";

const ICON = {
  panel: Square, frame: Frame, text: Type, image: Image, button: Box, toggle: ToggleLeft,
  slider: SlidersHorizontal, warn: Zap, gauge: Gauge, attitude: Plane, radar: Radar,
  compass: Compass, readout: Activity, reticle: Crosshair, bargraph: BarChart3, horizon: Activity,
};

export function ToolRail() {
  const s = useStore();
  const btn = (active) => ({ display: "flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: 6, border: `1px solid ${active ? T.cyanDim : "transparent"}`, background: active ? T.bg3 : "transparent", color: active ? T.cyan : T.txtDim, cursor: "pointer" });
  return (
    <div style={{ width: 46, background: T.bg1, borderRight: `1px solid ${T.line}`, display: "flex", flexDirection: "column", alignItems: "center", padding: "8px 0", gap: 3, flexShrink: 0, overflowY: "auto" }}>
      <button onClick={() => s.setTool("select")} style={btn(s.tool === "select")} title="Select (V)"><MousePointer2 size={16} /></button>
      {LIBRARY.map((g) => (
        <React.Fragment key={g.group}>
          <div style={{ height: 1, width: 24, background: T.line, margin: "3px 0" }} />
          {g.items.map((it) => { const I = ICON[it.type] || Square; return (
            <button key={it.type} onClick={() => s.setTool(it.type)} style={btn(s.tool === it.type)} title={it.label}><I size={16} /></button>
          ); })}
        </React.Fragment>
      ))}
      <div style={{ flex: 1 }} />
      <button onClick={s.toggleGrid} style={btn(s.grid)} title="Grid"><Grid3x3 size={16} /></button>
      <button onClick={s.toggleSnap} style={btn(s.snap)} title="Snap"><Magnet size={16} /></button>
    </div>
  );
}
