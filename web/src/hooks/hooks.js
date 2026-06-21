import { useEffect, useState } from "react";
import { useStore } from "../core/store.js";

export function useKeyboard() {
  const s = useStore();
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const meta = e.metaKey || e.ctrlKey;

      if (meta && e.key === "z" && !e.shiftKey) { e.preventDefault(); s.undo(); return; }
      if (meta && (e.key === "z" && e.shiftKey || e.key === "y")) { e.preventDefault(); s.redo(); return; }
      if (meta && e.key === "c") { e.preventDefault(); s.copySelected(); return; }
      if (meta && e.key === "v") { e.preventDefault(); s.paste(); return; }
      if (meta && e.key === "d") { e.preventDefault(); s.duplicateSelected(); return; }
      if (meta && e.key === "a") { e.preventDefault(); s.select(s.nodes().map(n => n.id)); return; }

      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); s.deleteSelected(); return; }
      if (e.key === "Escape") { s.clearSelection(); s.setTool("select"); return; }
      if (e.key === "v") s.setTool("select");
      if (e.key === " ") { e.preventDefault(); s.setPlaying(!s.playing); }

      // nudge
      const sel = s.selectedNodes();
      if (sel.length && ["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) {
        e.preventDefault();
        const d = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -d : e.key === "ArrowRight" ? d : 0;
        const dy = e.key === "ArrowUp" ? -d : e.key === "ArrowDown" ? d : 0;
        s.beginHistory();
        sel.forEach(n => s.liveUpdate(n.id, { x: n.x + dx, y: n.y + dy }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s]);
}

// Drives instruments that animate independent of the timeline (radar sweep).
export function useAmbient() {
  const [t, setT] = useState(0);
  useEffect(() => {
    let raf; const tick = () => { setT((x) => x + 0.016); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, []);
  return t;
}

// Timeline playback clock.
export function usePlayback() {
  const { playing, setTime, project } = useStore();
  useEffect(() => {
    if (!playing) return;
    let raf, last;
    const loop = (now) => {
      if (last == null) last = now;
      const dt = (now - last) / 1000; last = now;
      const cur = useStore.getState().time;
      let nt = cur + dt;
      if (nt >= project.duration) nt = 0;
      setTime(nt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, project.duration]);
}
