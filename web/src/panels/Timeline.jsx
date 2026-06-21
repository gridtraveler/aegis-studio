import React, { useRef, useEffect, useState } from "react";
import { useStore } from "../core/store.js";
import { T, clamp, EASING_NAMES } from "../core/tokens.js";
import { Film, Play, Pause, SkipBack, Trash2 } from "lucide-react";

export function Timeline() {
  const s = useStore();
  const tracks = s.project.tracks;
  const duration = s.project.duration;
  const railRef = useRef();
  const scrubbing = useRef(false);
  const kdrag = useRef(null);
  const [menu, setMenu] = useState(null); // {trackId, idx, x, y}
  const PX = (t) => (t / duration) * 100;
  const fmt = (t) => `${Math.floor(t)}.${Math.floor((t % 1) * 100).toString().padStart(2, "0")}s`;

  const scrub = (e) => {
    const r = railRef.current.getBoundingClientRect();
    s.setTime(clamp((e.clientX - r.left) / r.width, 0, 1) * duration);
  };
  useEffect(() => {
    const mv = (e) => {
      if (scrubbing.current) scrub(e);
      if (kdrag.current) {
        const r = railRef.current.getBoundingClientRect();
        const t = clamp((e.clientX - r.left) / r.width, 0, 1) * duration;
        s.moveKeyframe(kdrag.current.trackId, kdrag.current.idx, t);
      }
    };
    const up = () => { scrubbing.current = false; kdrag.current = null; };
    window.addEventListener("mousemove", mv);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); };
  });

  const name = (id) => s.nodes().find(n => n.id === id)?.name || "—";

  return (
    <div style={{ flex: 1, background: T.bg1, display: "flex", flexDirection: "column", minHeight: 0, width: "100%" }} onClick={() => setMenu(null)}>
      <div style={{ height: 40, display: "flex", alignItems: "center", padding: "0 12px", gap: 10, borderBottom: `1px solid ${T.line}` }}>
        <Film size={14} color={T.cyan} />
        <span style={{ fontSize: 10, letterSpacing: 2, color: T.txtDim, fontFamily: "ui-monospace,monospace" }}>TIMELINE</span>
        <button onClick={() => s.setTime(0)} style={tb}><SkipBack size={14} /></button>
        <button onClick={() => s.setPlaying(!s.playing)} style={{ ...tb, background: s.playing ? T.cyanDim : T.bg3, color: s.playing ? "#fff" : T.txt }}>{s.playing ? <Pause size={14} /> : <Play size={14} />}</button>
        <span style={{ fontSize: 11, color: T.cyan, fontFamily: "ui-monospace,monospace", width: 66 }}>{fmt(s.time)}</span>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 9, color: T.txtDim, fontFamily: "ui-monospace,monospace" }}>DURATION</span>
        <input type="number" value={duration} min={1} max={120} onChange={(e) => s.setDuration(parseFloat(e.target.value) || 1)} style={{ width: 50, background: T.bg0, border: `1px solid ${T.line}`, color: T.txt, borderRadius: 4, padding: "4px 6px", fontSize: 11, fontFamily: "ui-monospace,monospace" }} />
        <span style={{ fontSize: 9, color: T.txtDim }}>s</span>
      </div>

      <div style={{ display: "flex", borderBottom: `1px solid ${T.line}` }}>
        <div style={{ width: 168, flexShrink: 0, borderRight: `1px solid ${T.line}` }} />
        <div ref={railRef} onMouseDown={(e) => { scrubbing.current = true; scrub(e); }} style={{ flex: 1, height: 24, position: "relative", cursor: "pointer" }}>
          {Array.from({ length: Math.floor(duration) + 1 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: `${PX(i)}%`, top: 0, bottom: 0, borderLeft: `1px solid ${T.line}`, paddingLeft: 4, fontSize: 8.5, color: T.txtFaint, fontFamily: "ui-monospace,monospace" }}>{i}s</div>
          ))}
          <div style={{ position: "absolute", left: `${PX(s.time)}%`, top: 0, bottom: -1000, width: 1, background: T.amber, zIndex: 5 }}>
            <div style={{ position: "absolute", top: 0, left: -5, width: 11, height: 11, background: T.amber, clipPath: "polygon(50% 100%, 0 0, 100% 0)" }} />
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto" }}>
        {!tracks.length && <div style={{ padding: 20, fontSize: 10, color: T.txtFaint, textAlign: "center", letterSpacing: 0.5, fontFamily: "ui-monospace,monospace" }}>No animation tracks. Select a component, move the playhead, tap a ⏱ clock in the inspector to set keyframes.</div>}
        {tracks.map((tr) => (
          <div key={tr.id} style={{ display: "flex", borderBottom: `1px solid ${T.bg2}`, background: s.selected.includes(tr.nodeId) ? T.bg2 : "transparent" }}>
            <div onClick={() => s.select([tr.nodeId])} style={{ width: 168, flexShrink: 0, borderRight: `1px solid ${T.line}`, padding: "8px 10px", display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <span style={{ flex: 1, fontSize: 10, color: T.txt, fontFamily: "ui-monospace,monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name(tr.nodeId)}</span>
              <span style={{ fontSize: 8.5, padding: "1px 5px", borderRadius: 3, background: T.bg3, color: T.cyan, letterSpacing: 0.5 }}>{tr.prop}</span>
              <button onClick={(e) => { e.stopPropagation(); s.removeTrack(tr.id); }} style={{ background: "none", border: "none", color: T.txtFaint, cursor: "pointer", padding: 0 }}><Trash2 size={11} /></button>
            </div>
            <div style={{ flex: 1, position: "relative", height: 34 }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 2, background: T.line }} />
              {[...tr.keys].sort((a, b) => a.t - b.t).map((k, i, arr) => {
                const realIdx = tr.keys.indexOf(k);
                return (
                  <React.Fragment key={i}>
                    {i < arr.length - 1 && <div style={{ position: "absolute", left: `${PX(k.t)}%`, width: `${PX(arr[i + 1].t) - PX(k.t)}%`, top: "50%", height: 2, background: T.cyanDim, transform: "translateY(-50%)" }} />}
                    <div
                      onMouseDown={(e) => { e.stopPropagation(); kdrag.current = { trackId: tr.id, idx: realIdx }; }}
                      onContextMenu={(e) => { e.preventDefault(); setMenu({ trackId: tr.id, idx: realIdx, x: e.clientX, y: e.clientY }); }}
                      style={{ position: "absolute", left: `${PX(k.t)}%`, top: "50%", transform: "translate(-50%,-50%) rotate(45deg)", width: 10, height: 10, background: T.cyan, border: `1px solid ${T.bg0}`, cursor: "ew-resize" }}
                      title={`${tr.prop}=${Math.round(k.v * 100) / 100} @ ${fmt(k.t)} · ${k.ease} · right-click for easing`}
                    />
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {menu && (
        <div style={{ position: "fixed", left: menu.x, top: menu.y, background: T.bg2, border: `1px solid ${T.lineHot}`, borderRadius: 6, padding: 4, zIndex: 200, boxShadow: "0 8px 24px #000a" }}>
          <div style={{ fontSize: 8.5, color: T.txtDim, padding: "4px 8px", letterSpacing: 1 }}>EASING</div>
          {EASING_NAMES.map((e) => (
            <button key={e} onClick={() => { s.setKeyframeEase(menu.trackId, menu.idx, e); setMenu(null); }} style={{ display: "block", width: 130, textAlign: "left", padding: "5px 8px", background: "none", border: "none", color: T.txt, fontSize: 10.5, cursor: "pointer", borderRadius: 4, fontFamily: "ui-monospace,monospace" }}>{e}</button>
          ))}
        </div>
      )}
    </div>
  );
}
const tb = { width: 30, height: 26, borderRadius: 5, border: "none", background: T.bg3, color: T.txt, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };
