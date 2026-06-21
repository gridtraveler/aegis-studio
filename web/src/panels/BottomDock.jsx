import React, { useState } from "react";
import { T } from "../core/tokens.js";
import { Timeline } from "./Timeline.jsx";
import { GraphEditor } from "./GraphEditor.jsx";
import { Film, Workflow } from "lucide-react";

export function BottomDock({ ambient, audioRef }) {
  const [tab, setTab] = useState("timeline");
  return (
    <div style={{ height: 240, background: T.bg1, borderTop: `1px solid ${T.line}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
      <div style={{ display: "flex", borderBottom: `1px solid ${T.line}`, flexShrink: 0 }}>
        {[["timeline", Film, "Timeline"], ["graph", Workflow, "Signal Graph"]].map(([k, I, lbl]) => (
          <button key={k} onClick={() => setTab(k)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: tab === k ? T.bg2 : "transparent", color: tab === k ? T.cyan : T.txtDim, border: "none", borderRight: `1px solid ${T.line}`, borderBottom: tab === k ? `2px solid ${T.cyan}` : "2px solid transparent", fontSize: 10, letterSpacing: 1, cursor: "pointer", fontFamily: "ui-monospace,monospace" }}><I size={13} /> {lbl}</button>
        ))}
      </div>
      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        {tab === "timeline" ? <Timeline /> : <GraphEditor ambient={ambient} audioRef={audioRef} />}
      </div>
    </div>
  );
}
