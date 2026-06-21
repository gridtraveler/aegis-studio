import React, { useState, useEffect } from "react";
import { useStore } from "./core/store.js";
import { T } from "./core/tokens.js";
import { useKeyboard, useAmbient, usePlayback } from "./hooks/hooks.js";
import { useAudio, useSources } from "./hooks/signals.js";
import { TopBar } from "./panels/TopBar.jsx";
import { ToolRail } from "./panels/ToolRail.jsx";
import { LeftPanel } from "./panels/LeftPanel.jsx";
import { Inspector } from "./panels/Inspector.jsx";
import { BottomDock } from "./panels/BottomDock.jsx";
import { Present } from "./panels/Present.jsx";
import { Canvas } from "./components/Canvas.jsx";
import { CommandPalette } from "./panels/CommandPalette.jsx";
import { Copilot } from "./panels/Copilot.jsx";
import { Sparkles } from "lucide-react";

export default function App() {
  useKeyboard();
  usePlayback();
  useSources();
  const ambient = useAmbient();
  const [audioOn, setAudioOn] = useState(false);
  const audioRef = useAudio(audioOn);
  const presenting = useStore((s) => s.presenting);
  const [copilot, setCopilot] = useState(false);

  // ⌘J / Ctrl+J toggles the Copilot
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") { e.preventDefault(); setCopilot((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, background: T.bg0, color: T.txt, fontFamily: "Inter, ui-sans-serif, system-ui", display: "flex", flexDirection: "column", overflow: "hidden", userSelect: "none" }}>
      <TopBar audioOn={audioOn} setAudioOn={setAudioOn} onCopilot={() => setCopilot(true)} />
      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        <ToolRail />
        <LeftPanel />
        <Canvas ambient={ambient} audioRef={audioRef} />
        <Inspector />
      </div>
      <BottomDock ambient={ambient} audioRef={audioRef} />
      {presenting && <Present ambient={ambient} audioRef={audioRef} />}
      <CommandPalette />
      <Copilot open={copilot} onClose={() => setCopilot(false)} />

      {/* floating launcher (always visible, the showpiece entry point) */}
      {!presenting && !copilot && (
        <button onClick={() => setCopilot(true)} title="AEGIS Copilot (⌘J)"
          style={{ position: "fixed", right: 22, bottom: 258, zIndex: 200, display: "flex", alignItems: "center", gap: 9, padding: "12px 18px", borderRadius: 999, border: "none", cursor: "pointer",
            background: `linear-gradient(135deg, ${T.cyan}, ${T.violet})`, color: "#08121a", fontWeight: 700, fontSize: 13, letterSpacing: 0.5,
            boxShadow: `0 8px 30px ${T.cyan}55, 0 2px 10px #000a` }}>
          <Sparkles size={17} /> Copilot
        </button>
      )}
    </div>
  );
}
