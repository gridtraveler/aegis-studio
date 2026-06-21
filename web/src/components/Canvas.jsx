import React, { useRef, useEffect, useMemo, useState } from "react";
import { useStore } from "../core/store.js";
import { resolveAll } from "../core/resolve.js";
import { T, clamp } from "../core/tokens.js";
import { NodeView } from "../instruments/NodeView.jsx";
import { ALL_TYPES } from "../core/nodes.js";

export function Canvas({ ambient, audioRef }) {
  const s = useStore();
  const scr = s.activeScreen();
  const nodes = s.nodes();
  const animated = useMemo(
    () => resolveAll(s.project, s.time, audioRef?.current).values,
    [s.project, s.time, ambient, audioRef]
  );
  const ref = useRef();
  const drag = useRef(null);
  const [marquee, setMarquee] = useState(null);

  const toCanvas = (e) => {
    const r = ref.current.getBoundingClientRect();
    return { x: (e.clientX - r.left - s.pan.x) / s.zoom, y: (e.clientY - r.top - s.pan.y) / s.zoom };
  };

  const onDown = (e) => {
    if (s.tool !== "select" && ALL_TYPES.includes(s.tool)) {
      const { x, y } = toCanvas(e);
      s.addNode(s.tool, x - 70, y - 40);
      return;
    }
    if (e.target === ref.current || e.target.dataset.bg) {
      if (e.shiftKey) return;
      s.clearSelection();
      const { x, y } = toCanvas(e);
      if (e.altKey || e.button === 1) drag.current = { mode: "pan", sx: e.clientX, sy: e.clientY, px: s.pan.x, py: s.pan.y };
      else { setMarquee({ x0: x, y0: y, x1: x, y1: y }); drag.current = { mode: "marquee" }; }
    }
  };

  const onNodeDown = (e, n) => {
    e.stopPropagation();
    if (s.presenting || n.locked) { s.select([n.id]); return; }
    const already = s.selected.includes(n.id);
    if (e.shiftKey) s.select([n.id], true);
    else if (!already) s.select([n.id]);
    s.beginHistory();
    const sel = already || e.shiftKey ? s.selectedNodes() : [n];
    drag.current = { mode: "move", sx: e.clientX, sy: e.clientY, items: sel.map(x => ({ id: x.id, ox: x.x, oy: x.y })) };
  };

  const onResize = (e, n, dir) => {
    e.stopPropagation();
    s.beginHistory();
    drag.current = { mode: "resize", id: n.id, dir, sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y, ow: n.w, oh: n.h };
  };

  useEffect(() => {
    const mv = (e) => {
      const d = drag.current; if (!d) return;
      if (d.mode === "pan") { s.setPan({ x: d.px + (e.clientX - d.sx), y: d.py + (e.clientY - d.sy) }); return; }
      if (d.mode === "marquee") {
        const { x, y } = toCanvas(e);
        setMarquee((m) => ({ ...m, x1: x, y1: y }));
        return;
      }
      if (d.mode === "move") {
        let dx = (e.clientX - d.sx) / s.zoom, dy = (e.clientY - d.sy) / s.zoom;
        d.items.forEach((it) => {
          let nx = it.ox + dx, ny = it.oy + dy;
          if (s.snap) { nx = Math.round(nx / 8) * 8; ny = Math.round(ny / 8) * 8; }
          s.liveUpdate(it.id, { x: nx, y: ny });
        });
      }
      if (d.mode === "resize") {
        const dx = (e.clientX - d.sx) / s.zoom, dy = (e.clientY - d.sy) / s.zoom;
        let { ox, oy, ow, oh } = d, nx = ox, ny = oy, nw = ow, nh = oh;
        if (d.dir.includes("e")) nw = Math.max(20, ow + dx);
        if (d.dir.includes("s")) nh = Math.max(20, oh + dy);
        if (d.dir.includes("w")) { nw = Math.max(20, ow - dx); nx = ox + (ow - nw); }
        if (d.dir.includes("n")) { nh = Math.max(20, oh - dy); ny = oy + (oh - nh); }
        if (s.snap) { nw = Math.round(nw / 8) * 8; nh = Math.round(nh / 8) * 8; }
        s.liveUpdate(d.id, { x: nx, y: ny, w: nw, h: nh });
      }
    };
    const up = () => {
      const d = drag.current;
      if (d?.mode === "marquee" && marquee) {
        const x0 = Math.min(marquee.x0, marquee.x1), x1 = Math.max(marquee.x0, marquee.x1);
        const y0 = Math.min(marquee.y0, marquee.y1), y1 = Math.max(marquee.y0, marquee.y1);
        const hit = nodes.filter(n => n.x < x1 && n.x + n.w > x0 && n.y < y1 && n.y + n.h > y0).map(n => n.id);
        if (hit.length) s.select(hit);
        setMarquee(null);
      }
      drag.current = null;
    };
    window.addEventListener("mousemove", mv);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); };
  }, [s, marquee, nodes]);

  const onWheel = (e) => {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); s.setZoom(s.zoom * (e.deltaY > 0 ? 0.92 : 1.08)); }
    else s.setPan({ x: s.pan.x - e.deltaX, y: s.pan.y - e.deltaY });
  };

  const handles = ["nw","n","ne","e","se","s","sw","w"];
  const hpos = { nw:[0,0],n:[.5,0],ne:[1,0],e:[1,.5],se:[1,1],s:[.5,1],sw:[0,1],w:[0,.5] };
  const hcursor = { nw:"nwse-resize",se:"nwse-resize",ne:"nesw-resize",sw:"nesw-resize",n:"ns-resize",s:"ns-resize",e:"ew-resize",w:"ew-resize" };

  return (
    <div style={{ flex: 1, position: "relative", overflow: "hidden", background: T.bg0 }}>
      <div ref={ref} onMouseDown={onDown} onWheel={onWheel} data-bg
        style={{ position: "absolute", inset: 0, cursor: s.tool === "select" ? "default" : "crosshair",
          backgroundImage: s.grid ? `radial-gradient(${T.line} 1px, transparent 1px)` : "none",
          backgroundSize: `${20 * s.zoom}px ${20 * s.zoom}px`, backgroundPosition: `${s.pan.x}px ${s.pan.y}px` }}>
        <div style={{ position: "absolute", left: s.pan.x, top: s.pan.y, transform: `scale(${s.zoom})`, transformOrigin: "0 0" }}>
          <div data-bg style={{ position: "absolute", left: 0, top: 0, width: scr.w, height: scr.h, border: `1px solid ${T.lineHot}`, background: scr.bg, boxShadow: "0 0 60px #0008" }}>
            <div style={{ position: "absolute", top: -22, left: 0, fontSize: 10, letterSpacing: 1.5, color: T.txtFaint, fontFamily: "ui-monospace,monospace" }}>{scr.name} · {scr.w}×{scr.h}</div>
          </div>
          {nodes.map((n) => {
            const a = { ...(animated[n.id] || {}) };
            const isSel = s.selected.includes(n.id) && !s.presenting;
            const x = a.x ?? n.x, y = a.y ?? n.y, w = a.w ?? n.w, h = a.h ?? n.h;
            return (
              <div key={n.id} onMouseDown={(e) => onNodeDown(e, n)} style={{ position: "absolute", left: 0, top: 0 }}>
                <NodeView node={n} anim={a} ambient={ambient} />
                {isSel && (
                  <div style={{ position: "absolute", left: x - 1, top: y - 1, width: w + 2, height: h + 2, border: `1px solid ${T.cyan}`, pointerEvents: "none" }}>
                    {handles.map((d) => (
                      <div key={d} onMouseDown={(e) => onResize(e, n, d)} style={{ position: "absolute", left: `calc(${hpos[d][0] * 100}% - 4px)`, top: `calc(${hpos[d][1] * 100}% - 4px)`, width: 8, height: 8, background: T.bg0, border: `1px solid ${T.cyan}`, cursor: hcursor[d], pointerEvents: "auto" }} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {marquee && (
            <div style={{ position: "absolute", left: Math.min(marquee.x0, marquee.x1), top: Math.min(marquee.y0, marquee.y1), width: Math.abs(marquee.x1 - marquee.x0), height: Math.abs(marquee.y1 - marquee.y0), border: `1px solid ${T.cyan}`, background: `${T.cyan}11` }} />
          )}
        </div>
      </div>

      {/* zoom hud */}
      <div style={{ position: "absolute", bottom: 12, left: 12, display: "flex", gap: 6, alignItems: "center", background: T.bg1, border: `1px solid ${T.line}`, borderRadius: 8, padding: "5px 8px" }}>
        <Z onClick={() => s.setZoom(s.zoom - 0.1)}>−</Z>
        <span style={{ fontSize: 10, color: T.txtDim, width: 38, textAlign: "center", fontFamily: "ui-monospace,monospace" }}>{Math.round(s.zoom * 100)}%</span>
        <Z onClick={() => s.setZoom(s.zoom + 0.1)}>+</Z>
        <Z wide onClick={() => { s.setZoom(1); s.setPan({ x: 40, y: 30 }); }}>FIT</Z>
      </div>
    </div>
  );
}
function Z({ children, onClick, wide }) {
  return <button onClick={onClick} style={{ width: wide ? "auto" : 22, padding: wide ? "0 8px" : 0, height: 22, borderRadius: 4, border: "none", background: T.bg3, color: T.txt, cursor: "pointer", fontSize: wide ? 9 : 14, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</button>;
}
