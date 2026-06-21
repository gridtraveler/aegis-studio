import React, { useMemo } from "react";
import { T } from "../core/tokens.js";

// One renderer used everywhere: editor canvas, present mode, and export.
export function NodeView({ node, anim = {}, ambient = 0 }) {
  const p = node.props;
  const x = anim.x ?? node.x, y = anim.y ?? node.y;
  const w = anim.w ?? node.w, h = anim.h ?? node.h;
  const opacity = anim.opacity ?? p.opacity;
  const rot = anim.rot ?? node.rot;
  const scale = anim.scale ?? 1;
  const value = anim.value ?? p.value;
  const glow = anim.glow ?? p.glow ?? 0;

  if (node.hidden) return null;

  // Effects stack (After Effects-style) compiled to CSS filters + overlays.
  const fx = (p.effects || []).filter((e) => e.enabled);
  const filters = [];
  let scanline = false, crt = false, chroma = 0;
  fx.forEach((e) => {
    if (e.kind === "blur") filters.push(`blur(${e.amount * 6}px)`);
    if (e.kind === "brightness") filters.push(`brightness(${0.5 + e.amount * 1.5})`);
    if (e.kind === "contrast") filters.push(`contrast(${0.5 + e.amount * 2})`);
    if (e.kind === "saturate") filters.push(`saturate(${e.amount * 3})`);
    if (e.kind === "hue") filters.push(`hue-rotate(${e.amount * 360}deg)`);
    if (e.kind === "invert") filters.push(`invert(${e.amount})`);
    if (e.kind === "scanlines") scanline = true;
    if (e.kind === "crt") { crt = true; scanline = true; }
    if (e.kind === "chroma") chroma = e.amount * 4;
  });
  const baseGlow = glow > 0 ? `drop-shadow(0 0 ${glow * 14}px ${p.color})` : "";
  if (chroma) filters.push(`drop-shadow(${chroma}px 0 0 #ff003355) drop-shadow(${-chroma}px 0 0 #00ffee55)`);

  const style = {
    position: "absolute", left: x, top: y, width: w, height: h,
    opacity, transform: `rotate(${rot}deg) scale(${scale})`, transformOrigin: "center",
    filter: [baseGlow, ...filters].filter(Boolean).join(" ") || "none",
  };
  const wrap = (inner) => (
    <div style={style}>
      {inner}
      {scanline && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", borderRadius: p.radius || 0, background: "repeating-linear-gradient(0deg, #0000, #0000 2px, #0006 3px)", mixBlendMode: "multiply" }} />}
      {crt && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", borderRadius: 12, boxShadow: "inset 0 0 40px #000a", background: "radial-gradient(ellipse at center, #0000 60%, #0006 100%)" }} />}
    </div>
  );

  switch (node.type) {
    case "panel":
      return wrap(
        <div style={{ width: "100%", height: "100%", background: p.fill, border: `${p.strokeW}px solid ${p.stroke}`, borderRadius: p.radius, overflow: "hidden", position: "relative" }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 22, background: `linear-gradient(90deg, ${p.color}22, transparent)`, borderBottom: `1px solid ${T.line}`, display: "flex", alignItems: "center", paddingLeft: 8, fontSize: 10, letterSpacing: 2, color: p.color, fontFamily: "ui-monospace,monospace" }}>{p.label}</div>
        </div>
      );
    case "frame":
      return wrap(<div style={{ width: "100%", height: "100%", background: p.fill, border: `${p.strokeW}px dashed ${p.stroke}`, borderRadius: p.radius }} />);
    case "text":
      return wrap(<div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", color: p.color, fontSize: p.fontSize, fontFamily: "ui-monospace,monospace", letterSpacing: 1, whiteSpace: "pre-wrap" }}>{p.label}</div>);
    case "image":
      return wrap(p.src
        ? <img src={p.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: p.radius, border: `1px solid ${p.stroke}` }} />
        : <div style={{ width: "100%", height: "100%", background: p.fill, border: `1px dashed ${T.lineHot}`, borderRadius: p.radius, display: "flex", alignItems: "center", justifyContent: "center", color: T.txtFaint, fontSize: 10, letterSpacing: 1 }}>IMAGE</div>);
    case "button":
      return wrap(<div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: p.fill, border: `1px solid ${p.color}`, borderRadius: p.radius, color: p.color, fontSize: p.fontSize, fontFamily: "ui-monospace,monospace", letterSpacing: 2, boxShadow: `inset 0 0 16px ${p.color}22` }}>{p.label}</div>);
    case "toggle": {
      const on = value >= 0.5;
      return wrap(
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 8, padding: "0 8px", background: T.bg2, border: `1px solid ${T.line}`, borderRadius: p.radius }}>
          <div style={{ width: 34, height: 18, borderRadius: 9, background: on ? p.color : T.bg3, position: "relative", transition: "background .2s" }}>
            <div style={{ position: "absolute", top: 2, left: on ? 18 : 2, width: 14, height: 14, borderRadius: 7, background: "#0a0e14", transition: "left .2s" }} />
          </div>
          <span style={{ fontSize: 11, color: on ? p.color : T.txtDim, fontFamily: "ui-monospace,monospace", letterSpacing: 1 }}>{p.label}</span>
        </div>
      );
    }
    case "slider":
      return wrap(
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", gap: 5, padding: "0 8px", background: T.bg2, border: `1px solid ${T.line}`, borderRadius: p.radius }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: T.txtDim, fontFamily: "ui-monospace,monospace", letterSpacing: 1 }}><span>{p.label}</span><span style={{ color: p.color }}>{Math.round(value)}</span></div>
          <div style={{ height: 4, background: T.bg0, borderRadius: 2 }}><div style={{ width: `${value}%`, height: "100%", background: p.color, borderRadius: 2 }} /></div>
        </div>
      );
    case "readout":
      return wrap(
        <div style={{ width: "100%", height: "100%", background: p.fill, border: `1px solid ${p.stroke}`, borderRadius: p.radius, padding: "6px 10px", fontFamily: "ui-monospace,monospace" }}>
          <div style={{ fontSize: 9, letterSpacing: 2, color: T.txtDim }}>{p.label}</div>
          <div style={{ fontSize: p.fontSize, color: p.color, fontWeight: 700, marginTop: 2 }}>{Math.round(value).toLocaleString()}</div>
        </div>
      );
    case "warn":
      return wrap(<div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: p.fill, border: `1.5px solid ${p.stroke}`, borderRadius: p.radius, color: p.color, fontSize: p.fontSize, fontFamily: "ui-monospace,monospace", letterSpacing: 1, textShadow: `0 0 12px ${p.color}88` }}>⚠ {p.label}</div>);
    case "bargraph":
      return wrap(<BarGraph value={value} color={p.color} label={p.label} />);
    case "gauge":
      return wrap(<Gauge value={value} color={p.color} label={p.label} />);
    case "compass":
      return wrap(<Compass value={value} color={p.color} label={p.label} />);
    case "attitude":
      return wrap(<Attitude pitch={value} color={p.color} />);
    case "horizon":
      return wrap(<Horizon pitch={value} color={p.color} />);
    case "radar":
      return wrap(<Radar color={p.color} t={ambient} />);
    case "reticle":
      return wrap(<Reticle color={p.color} />);
    default:
      return wrap(<div />);
  }
}

function BarGraph({ value, color, label }) {
  const segs = 12, lit = Math.round((value / 100) * segs);
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 6, background: T.bg0, border: `1px solid ${T.line}`, borderRadius: 4 }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column-reverse", gap: 2 }}>
        {Array.from({ length: segs }).map((_, i) => (
          <div key={i} style={{ flex: 1, background: i < lit ? color : T.bg3, opacity: i < lit ? (0.5 + 0.5 * (i / segs)) : 1, borderRadius: 1 }} />
        ))}
      </div>
      <div style={{ fontSize: 8, color: T.txtDim, textAlign: "center", marginTop: 4, fontFamily: "monospace", letterSpacing: 1 }}>{label}</div>
    </div>
  );
}
function Gauge({ value, color, label }) {
  const a = -120 + (value / 100) * 240;
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%">
      <circle cx="50" cy="50" r="44" fill={T.bg0} stroke={T.line} />
      {Array.from({ length: 11 }).map((_, i) => { const ang = (-120 + i * 24) * Math.PI / 180; return <line key={i} x1={50 + Math.cos(ang) * 38} y1={50 + Math.sin(ang) * 38} x2={50 + Math.cos(ang) * 44} y2={50 + Math.sin(ang) * 44} stroke={T.txtDim} strokeWidth="1" />; })}
      <path d={`M50 50 L${50 + Math.cos(a * Math.PI / 180) * 36} ${50 + Math.sin(a * Math.PI / 180) * 36}`} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="50" cy="50" r="4" fill={color} />
      <text x="50" y="74" textAnchor="middle" fontSize="7" fill={T.txtDim} fontFamily="monospace" letterSpacing="1">{label}</text>
      <text x="50" y="86" textAnchor="middle" fontSize="11" fill={color} fontFamily="monospace" fontWeight="700">{Math.round(value)}</text>
    </svg>
  );
}
function Compass({ value, color, label }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%">
      <circle cx="50" cy="50" r="44" fill={T.bg0} stroke={T.line} />
      <g transform={`rotate(${-value} 50 50)`}>
        {["N", "E", "S", "W"].map((d, i) => { const ang = (i * 90 - 90) * Math.PI / 180; return <text key={d} x={50 + Math.cos(ang) * 34} y={50 + Math.sin(ang) * 34 + 3} textAnchor="middle" fontSize="9" fill={i === 0 ? color : T.txtDim} fontFamily="monospace" fontWeight="700">{d}</text>; })}
      </g>
      <polygon points="50,16 46,28 54,28" fill={color} />
      <text x="50" y="54" textAnchor="middle" fontSize="13" fill={color} fontFamily="monospace" fontWeight="700">{Math.round(value)}°</text>
      <text x="50" y="68" textAnchor="middle" fontSize="6" fill={T.txtDim} fontFamily="monospace" letterSpacing="1">{label}</text>
    </svg>
  );
}
function Attitude({ pitch, color }) {
  const off = pitch * 1.5, cid = useMemo(() => "adi" + Math.random().toString(36).slice(2, 6), []);
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%">
      <defs><clipPath id={cid}><circle cx="50" cy="50" r="42" /></clipPath></defs>
      <g clipPath={`url(#${cid})`}>
        <rect x="0" y={-50 + off} width="100" height="120" fill="#1a3a5c" />
        <rect x="0" y={50 + off} width="100" height="120" fill="#5c3a1a" />
        <line x1="0" y1={50 + off} x2="100" y2={50 + off} stroke={color} strokeWidth="1.5" />
        {[-20, -10, 10, 20].map((d) => <line key={d} x1="38" y1={50 + off - d * 1.5} x2="62" y2={50 + off - d * 1.5} stroke="#fff8" strokeWidth="0.7" />)}
      </g>
      <circle cx="50" cy="50" r="42" fill="none" stroke={T.line} strokeWidth="2" />
      <line x1="32" y1="50" x2="44" y2="50" stroke={T.amber} strokeWidth="2.5" />
      <line x1="56" y1="50" x2="68" y2="50" stroke={T.amber} strokeWidth="2.5" />
      <circle cx="50" cy="50" r="2" fill={T.amber} />
    </svg>
  );
}
function Horizon({ pitch, color }) {
  const off = pitch * 2;
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%">
      <rect x="0" y="0" width="100" height="100" fill={T.bg0} />
      <rect x="0" y={50 + off} width="100" height="100" fill="#1a3a5c" opacity="0.5" />
      <line x1="0" y1={50 + off} x2="100" y2={50 + off} stroke={color} strokeWidth="1.5" />
      {[-30, -20, -10, 10, 20, 30].map((d) => (
        <g key={d}><line x1="40" y1={50 + off - d * 2} x2="60" y2={50 + off - d * 2} stroke="#fff6" strokeWidth="0.6" /><text x="34" y={50 + off - d * 2 + 2} fontSize="5" fill="#fff8" fontFamily="monospace">{Math.abs(d)}</text></g>
      ))}
      <line x1="42" y1="50" x2="58" y2="50" stroke={T.amber} strokeWidth="1.5" />
    </svg>
  );
}
function Radar({ color, t }) {
  const sweep = (t * 90) % 360;
  const blips = useMemo(() => Array.from({ length: 5 }).map(() => ({ a: Math.random() * 360, r: 10 + Math.random() * 30 })), []);
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%">
      <circle cx="50" cy="50" r="44" fill={T.bg0} stroke={T.line} />
      {[14, 28, 42].map((r) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke={color} strokeOpacity="0.18" />)}
      <line x1="50" y1="6" x2="50" y2="94" stroke={color} strokeOpacity="0.12" />
      <line x1="6" y1="50" x2="94" y2="50" stroke={color} strokeOpacity="0.12" />
      <g transform={`rotate(${sweep} 50 50)`}>
        <line x1="50" y1="50" x2="50" y2="8" stroke={color} strokeWidth="1.5" />
        <path d="M50 50 L50 8 A42 42 0 0 1 78 22 Z" fill={color} fillOpacity="0.14" />
      </g>
      {blips.map((b, i) => { const ang = b.a * Math.PI / 180; return <circle key={i} cx={50 + Math.cos(ang) * b.r} cy={50 + Math.sin(ang) * b.r} r="1.8" fill={color} opacity={0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))} />; })}
    </svg>
  );
}
function Reticle({ color }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%">
      <circle cx="50" cy="50" r="30" fill="none" stroke={color} strokeWidth="1" strokeOpacity="0.7" />
      {[[50,10,50,34],[50,66,50,90],[10,50,34,50],[66,50,90,50]].map((l,i)=><line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke={color} strokeWidth="1.5" />)}
      <circle cx="50" cy="50" r="2" fill={color} />
    </svg>
  );
}
