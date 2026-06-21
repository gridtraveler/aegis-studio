import React, { useRef, useState, useEffect } from "react";
import { useStore } from "../core/store.js";
import { resolveAll } from "../core/resolve.js";
import { T } from "../core/tokens.js";
import { NodeView } from "../instruments/NodeView.jsx";
import { Play, Pause, SkipBack, Circle, X, Download, Monitor } from "lucide-react";

export function Present({ ambient, audioRef }) {
  const s = useStore();
  const scr = s.activeScreen();
  const nodes = s.nodes();
  const animated = resolveAll(s.project, s.time, audioRef?.current).values;
  const stageRef = useRef();
  const [recording, setRecording] = useState(false);
  const [clip, setClip] = useState(null);
  const recRef = useRef(null);
  const fmt = (t) => `${Math.floor(t)}.${Math.floor((t % 1) * 100).toString().padStart(2, "0")}s`;

  // Real video capture: prompts for the tab/window, records to WebM.
  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60 }, audio: false });
      const rec = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp9" });
      const chunks = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        setClip(URL.createObjectURL(new Blob(chunks, { type: "video/webm" })));
        setRecording(false);
      };
      recRef.current = rec;
      rec.start();
      setRecording(true);
      setClip(null);
      // auto-restart playback from 0 for a clean take
      s.setTime(0); s.setPlaying(true);
    } catch {
      setRecording(false);
    }
  };
  const stopRec = () => { recRef.current?.stop(); s.setPlaying(false); };

  useEffect(() => () => { try { recRef.current?.stop(); } catch {} }, []);

  const scale = Math.min((window.innerWidth - 80) / scr.w, (window.innerHeight - 160) / scr.h, 1);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000", zIndex: 100, display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div ref={stageRef} style={{ position: "relative", width: scr.w, height: scr.h, background: scr.bg, boxShadow: "0 0 120px #000", transform: `scale(${scale})` }}>
          {nodes.map((n) => {
            const inter = s.project.interactions.find(i => i.fromNode === n.id);
            return (
              <div key={n.id} onClick={() => inter && s.setActiveScreen(inter.toScreen)} style={{ position: "absolute", inset: 0, cursor: inter ? "pointer" : "default" }}>
                <NodeView node={n} anim={animated[n.id] || {}} ambient={ambient} />
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", top: 16, left: 20, fontSize: 10, letterSpacing: 1.5, color: T.cyanDim, fontFamily: "ui-monospace,monospace" }}>● LIVE · {scr.name}</div>
        <div style={{ position: "absolute", top: 16, right: 20, fontSize: 10, letterSpacing: 1.5, color: T.txtFaint, fontFamily: "ui-monospace,monospace" }}>{fmt(s.time)} / {fmt(s.project.duration)}</div>
        {recording && <div style={{ position: "absolute", top: 14, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 8, alignItems: "center", color: T.red, fontSize: 11, letterSpacing: 2, fontFamily: "ui-monospace,monospace" }}><span style={{ width: 8, height: 8, borderRadius: 8, background: T.red, boxShadow: `0 0 10px ${T.red}` }} /> RECORDING</div>}
      </div>

      <div style={{ height: 60, background: "#0008", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", gap: 14, borderTop: `1px solid ${T.line}` }}>
        <button onClick={() => s.setTime(0)} style={pb}><SkipBack size={16} /></button>
        <button onClick={() => s.setPlaying(!s.playing)} style={{ ...pb, background: T.cyanDim, color: "#fff" }}>{s.playing ? <Pause size={18} /> : <Play size={18} />}</button>
        <div style={{ width: 340, height: 4, background: T.bg3, borderRadius: 2, overflow: "hidden" }}><div style={{ width: `${(s.time / s.project.duration) * 100}%`, height: "100%", background: T.cyan }} /></div>
        {!recording
          ? <button onClick={startRec} style={{ ...pb, color: T.red }}><Circle size={14} /> Record video</button>
          : <button onClick={stopRec} style={{ ...pb, background: T.red, color: "#fff" }}><Circle size={14} fill="#fff" /> Stop</button>}
        {clip && <a href={clip} download="aegis-review.webm" style={{ ...pb, color: T.green, textDecoration: "none" }}><Download size={15} /> Save .webm</a>}
        <button onClick={() => { s.setPresenting(false); s.setPlaying(false); }} style={pb}><X size={16} /></button>
      </div>
      {!recording && !clip && (
        <div style={{ position: "absolute", bottom: 70, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 7, alignItems: "center", color: T.txtFaint, fontSize: 10, letterSpacing: 1 }}>
          <Monitor size={12} /> Record exports a real .webm for design reviews — or use OBS Window Capture on this fullscreen window.
        </div>
      )}
    </div>
  );
}
const pb = { display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: "none", background: T.bg2, color: T.txt, cursor: "pointer", fontSize: 11 };
