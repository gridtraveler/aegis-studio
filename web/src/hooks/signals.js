import { useEffect, useRef, useState } from "react";
import { useStore } from "../core/store.js";

// Mic -> FFT -> { level, bass, mid, treble } for audio-reactive graph nodes.
export function useAudio(enabled) {
  const dataRef = useRef({ level: 0, bass: 0, mid: 0, treble: 0 });
  const ctxRef = useRef(null);
  useEffect(() => {
    if (!enabled) return;
    let raf, analyser, stream;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        ctxRef.current = ac;
        const src = ac.createMediaStreamSource(stream);
        analyser = ac.createAnalyser(); analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(buf);
          const avg = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += buf[i]; return (s / (b - a)) / 255 * 100; };
          dataRef.current = { level: avg(0, buf.length), bass: avg(0, 8), mid: avg(8, 40), treble: avg(40, buf.length) };
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {}
    })();
    return () => { cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); ctxRef.current?.close(); };
  }, [enabled]);
  return dataRef;
}

// Drives live data sources (sine demo + websocket). Writes into source.value.
export function useSources() {
  const sources = useStore((s) => s.project.sources);
  const updateSource = useStore((s) => s.updateSource);
  const wsRef = useRef({});
  useEffect(() => {
    // websocket connections
    sources.filter(s => s.kind === "ws" && s.url).forEach((s) => {
      if (wsRef.current[s.id]) return;
      try {
        const ws = new WebSocket(s.url);
        ws.onmessage = (e) => { const v = parseFloat(e.data); if (!isNaN(v)) updateSource(s.id, { value: v }); };
        wsRef.current[s.id] = ws;
      } catch {}
    });
    // cleanup removed
    Object.keys(wsRef.current).forEach((id) => { if (!sources.find(s => s.id === id)) { wsRef.current[id]?.close(); delete wsRef.current[id]; } });
  }, [sources]);

  // sine demo sources tick (don't pollute history — write directly)
  useEffect(() => {
    let raf, t0 = performance.now();
    const tick = (now) => {
      const t = (now - t0) / 1000;
      useStore.getState().project.sources.forEach((s) => {
        if (s.kind === "sine") {
          const v = Math.sin(t * (s.freq || 0.5)) * (s.amp || 50) + (s.offset || 50);
          // write directly to avoid history spam
          const proj = useStore.getState().project;
          const src = proj.sources.find(x => x.id === s.id);
          if (src) src.value = v;
        }
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
}
