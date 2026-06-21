// AEGIS Copilot — turns natural language into a design "program" that the
// store applies atomically. The editor is free/offline-first: the default
// provider is a deterministic local procedural builder, with optional AI
// providers layered on top (Puter no-key browser AI or a self-hosted proxy).

import { ALL_TYPES } from "./nodes.js";
import { GRAPH_NODE_TYPES } from "./graph.js";

const EFFECTS = ["blur", "brightness", "contrast", "saturate", "hue", "invert", "scanlines", "crt", "chroma"];
const GRAPH_TYPES = Object.keys(GRAPH_NODE_TYPES);
const PROVIDER_KEY = "aegis.ai.provider";

export const AI_PROVIDERS = [
  { id: "offline", label: "Offline procedural", note: "free, no network, no account" },
  { id: "puter", label: "Puter AI add-on", note: "no app key; user/third-party quota" },
  { id: "proxy", label: "Self-hosted proxy", note: "Claude/OpenAI via your optional backend" },
];

export function getAIProvider() {
  return localStorage.getItem(PROVIDER_KEY) || import.meta.env.VITE_AEGIS_AI_PROVIDER || "offline";
}

export function setAIProvider(provider) {
  localStorage.setItem(PROVIDER_KEY, provider || "offline");
}

function systemPrompt(screen) {
  return `You are the design engine inside AEGIS Studio, a defense-grade HMI / UI-UX tool. You translate a designer's request into a single JSON "program" that builds real components, wires a procedural signal graph, sets expressions, and animates them.

OUTPUT RULES — CRITICAL:
- Respond with ONE JSON object and NOTHING else. No prose, no markdown, no backticks.
- Every coordinate is in pixels on a ${screen.w}×${screen.h} canvas (origin top-left). Keep components fully inside the canvas with sensible spacing; do not overlap instruments.
- Use short "ref" strings to connect things (e.g. "ref":"adi"). Refs are how components, graph nodes, edges, binds and animations reference each other.

COMPONENT TYPES (use the exact string):
${ALL_TYPES.join(", ")}.
Meaning: panel/frame = containers; text; image; button/toggle/slider = controls; warn = caution banner; gauge = round dial 0-100; attitude = artificial horizon (value=pitch deg); horizon = tape horizon; radar = sweeping PPI; compass = heading (value 0-359); readout = big number; bargraph = vertical bar 0-100; reticle = crosshair.

COMPONENT PROPS you may set: label (string), color (hex accent), fill (hex or "transparent"), stroke (hex), strokeW, radius, opacity (0-1), value (number), fontSize, glow (0-1).
Per-component effects: array of {kind, amount}. kinds: ${EFFECTS.join(", ")}.
Per-component expressions: object mapping a prop to a formula string, e.g. "expr":{"value":"sin(time*2)*50+50"}. Formula vars: time, and any data source as $name. Functions: sin cos noise tri pulse clamp lerp fit min max pow floor round atan2.

SIGNAL GRAPH node types: ${GRAPH_TYPES.join(", ")}.
- time {scale,offset}; const {value}; osc {freq,amp,offset,phase,wave:"sine|square|saw|tri"}; noise {speed,amp,offset,seed}; ramp {from,to,period}; math {op:"add|sub|mul|div|min|max|mod"} (inputs a,b); audio {band:"level|bass|mid|treble",gain}; expr {code} (inputs x,y); smooth {amount} (input in).
- Wire with graph.edges: {"from":"<graphRef>","to":"<graphRef>","toSlot":"a|b|in|x|y|t|sync"}.
- Drive a component property with binds: {"graph":"<graphRef>","target":"<componentRef>","prop":"value|x|y|rot|opacity|glow|scale"}.

ANIMATIONS (keyframes): {"target":"<ref>","prop":"opacity|x|y|rot|value|glow|scale","keys":[{"t":0,"v":0,"ease":"easeInOut"},{"t":2,"v":1}]}. Eases: linear,easeIn,easeOut,easeInOut,easeInCubic,easeOutCubic,spring,bounce.

JSON SHAPE:
{
  "screen": {"name":"...", "bg":"#0b1018"},
  "duration": 6,
  "sources": [{"var":"alt","kind":"sine","freq":0.4,"amp":4000,"offset":28000}],
  "components": [{"ref":"adi","type":"attitude","x":120,"y":120,"w":200,"h":200,"props":{"label":"ADI"}}],
  "graph": {"nodes":[{"ref":"o1","type":"osc","params":{"freq":0.5,"amp":40,"offset":50}}], "edges":[]},
  "binds": [{"graph":"o1","target":"adi","prop":"value"}],
  "animations": [{"target":"adi","prop":"opacity","keys":[{"t":0,"v":0},{"t":1,"v":1}]}]
}

DESIGN INTELLIGENCE:
- Build genuinely useful, correct HMI layouts for the domain requested (cockpit, vehicle cluster, C2 display, surgical console). Group related instruments, add labels, and use a coherent accent color.
- When the user mentions live or moving data, prefer wiring a signal graph or expression so the result is animated, not static.
- Be ambitious but clean: 5-12 components is usually right for one screen.`;
}

function extractJSON(text) {
  if (!text) return null;
  let t = String(text).trim().replace(/^```(json)?/i, "").replace(/```$/i, "").trim();
  const start = t.indexOf("{");
  if (start < 0) return null;
  let depth = 0, end = -1, inStr = false, esc = false;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end < 0) return null;
  try { return JSON.parse(t.slice(start, end + 1)); } catch { return null; }
}

function hasAny(text, words) { return words.some((w) => text.includes(w)); }

function offlineProgram(userPrompt, screen) {
  const q = userPrompt.toLowerCase();
  const isCar = hasAny(q, ["car", "ev", "automotive", "dashboard", "cluster", "hmi"]);
  const isMedical = hasAny(q, ["surgical", "medical", "patient", "vitals"]);
  const isC2 = hasAny(q, ["c2", "battle", "command", "radar", "threat", "mission"]);
  const isAero = hasAny(q, ["cockpit", "aircraft", "f-35", "aerospace", "flight", "adi", "altitude"]);
  const W = screen?.w || 1100, H = screen?.h || 560;
  const accent = isMedical ? "#52e08a" : isCar ? "#3fe0d0" : isC2 ? "#52e08a" : "#3fe0d0";
  const amber = "#f5a623";
  const red = "#ff5560";
  const title = isMedical ? "SURGICAL NAV CONSOLE" : isCar ? "EV PERFORMANCE HMI" : isC2 ? "C2 MISSION DISPLAY" : isAero ? "GLASS COCKPIT" : "AEGIS INTERACTIVE HMI";
  const components = [
    { ref: "frame", type: "frame", x: 28, y: 24, w: W - 56, h: H - 48, props: { label: title, stroke: accent, glow: 0.25 } },
    { ref: "title", type: "text", x: 52, y: 44, w: 420, h: 34, props: { label: title, color: accent, fontSize: 20 } },
    { ref: "status", type: "warn", x: W - 300, y: 42, w: 240, h: 42, props: { label: isMedical ? "SYSTEM STERILE" : isCar ? "DRIVE READY" : "MASTER CAUTION", color: isCar || isMedical ? accent : amber, glow: 0.65 } },
    { ref: "main", type: isAero ? "attitude" : isCar ? "gauge" : "radar", x: 88, y: 118, w: 220, h: 220, props: { label: isAero ? "ADI" : isCar ? "SPEED" : "PPI", color: accent, value: isCar ? 64 : 12, glow: 0.35 }, effects: [{ kind: "scanlines", amount: 0.18 }] },
    { ref: "secondary", type: isCar ? "bargraph" : "compass", x: 356, y: 122, w: isCar ? 88 : 190, h: isCar ? 220 : 190, props: { label: isCar ? "BATTERY" : "HDG", color: accent, value: isCar ? 78 : 145 } },
    { ref: "read1", type: "readout", x: 592, y: 122, w: 160, h: 72, props: { label: isMedical ? "BPM" : isCar ? "RANGE" : "ALT", value: isMedical ? 72 : isCar ? 318 : 28500, color: amber } },
    { ref: "read2", type: "readout", x: 592, y: 216, w: 160, h: 72, props: { label: isMedical ? "SPO2" : isCar ? "TEMP" : "SPD", value: isMedical ? 98 : isCar ? 74 : 420, color: accent } },
    { ref: "trend", type: "horizon", x: 814, y: 122, w: 210, h: 110, props: { label: isMedical ? "FLOW" : isCar ? "TORQUE" : "PITCH", color: accent, value: 0 } },
    { ref: "ret", type: "reticle", x: 820, y: 274, w: 190, h: 150, props: { label: "TARGET", color: isC2 ? red : accent, glow: 0.45 } },
    { ref: "action", type: "button", x: 88, y: H - 112, w: 170, h: 46, props: { label: isMedical ? "CONFIRM PATH" : isCar ? "SIM DRIVE" : "ENGAGE SIM", color: accent, glow: 0.4 } },
    { ref: "toggle", type: "toggle", x: 286, y: H - 112, w: 140, h: 46, props: { label: isMedical ? "ASSIST" : "LIVE DATA", color: accent, value: 1 } },
    { ref: "slider", type: "slider", x: 462, y: H - 112, w: 260, h: 46, props: { label: isMedical ? "GAIN" : "SIGNAL MIX", color: accent, value: 58 } },
  ];
  return {
    screen: { name: title.slice(0, 32), bg: "#0b1018" },
    duration: 8,
    vertical: isMedical ? "Surgical" : isCar ? "Automotive" : isAero ? "Aerospace" : "Defense",
    sources: [
      { var: "alt", kind: "sine", freq: 0.35, amp: 4200, offset: 28000 },
      { var: "spd", kind: "sine", freq: 0.6, amp: 36, offset: isCar ? 64 : 420 },
    ],
    components,
    graph: {
      nodes: [
        { ref: "sweep", type: "osc", x: 42, y: 44, params: { freq: 0.28, amp: 42, offset: 50, wave: "sine" } },
        { ref: "blink", type: "osc", x: 42, y: 138, params: { freq: 1.6, amp: 0.5, offset: 0.5, wave: "square" } },
        { ref: "noise", type: "noise", x: 42, y: 232, params: { speed: 0.7, amp: 18, offset: 50, seed: 7 } },
      ], edges: []
    },
    binds: [
      { graph: "sweep", target: "main", prop: "value" },
      { graph: "blink", target: "status", prop: "glow" },
      { graph: "noise", target: "slider", prop: "value" },
    ],
    animations: [
      { target: "title", prop: "opacity", keys: [{ t: 0, v: 0 }, { t: 0.55, v: 1 }] },
      { target: "frame", prop: "glow", keys: [{ t: 0, v: 0 }, { t: 1.2, v: 0.4 }, { t: 8, v: 0.25 }] },
      { target: "ret", prop: "rot", keys: [{ t: 0, v: 0, ease: "linear" }, { t: 8, v: 360, ease: "linear" }] },
    ],
  };
}

async function loadPuter() {
  if (window.puter?.ai?.chat) return window.puter;
  await new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-aegis-puter="1"]');
    if (existing) { existing.addEventListener("load", resolve, { once: true }); existing.addEventListener("error", reject, { once: true }); return; }
    const s = document.createElement("script");
    s.src = "https://js.puter.com/v2/";
    s.async = true;
    s.dataset.aegisPuter = "1";
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load Puter.js. Use Offline procedural or a self-hosted proxy."));
    document.head.appendChild(s);
  });
  if (!window.puter?.ai?.chat) throw new Error("Puter AI is unavailable in this browser/session.");
  return window.puter;
}

async function callPuter(userPrompt, screen, history) {
  const puter = await loadPuter();
  const prompt = `${systemPrompt(screen)}\n\nRecent user requests:\n${history.map((m) => `- ${m.content}`).join("\n")}\n\nCurrent request:\n${userPrompt}`;
  const response = await puter.ai.chat(prompt, { model: import.meta.env.VITE_AEGIS_PUTER_MODEL || "gpt-5.5" });
  const text = typeof response === "string" ? response : response?.message?.content || response?.text || JSON.stringify(response);
  return text;
}

async function callProxy(userPrompt, screen, history) {
  const body = { model: import.meta.env.VITE_AEGIS_PROXY_MODEL || "claude-sonnet-4-6", max_tokens: 4000, system: systemPrompt(screen), messages: [...history, { role: "user", content: userPrompt }] };
  const base = import.meta.env.VITE_AEGIS_API || "";
  if (!base) throw new Error("Self-hosted proxy selected, but VITE_AEGIS_API is not set. Switch to Offline procedural or Puter AI.");
  const res = await fetch(`${base}/api/ai`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `AI proxy failed (${res.status}).`);
  return (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n") || data.output_text || data.text || "";
}

export async function generateProgram(userPrompt, screen, history = []) {
  const provider = getAIProvider();
  if (provider === "offline") return { program: offlineProgram(userPrompt, screen), raw: "offline", provider };
  let raw = "";
  if (provider === "puter") raw = await callPuter(userPrompt, screen, history);
  else if (provider === "proxy") raw = await callProxy(userPrompt, screen, history);
  else throw new Error(`Unknown AI provider: ${provider}`);
  const program = extractJSON(raw);
  if (!program) throw new Error("Could not parse a design JSON program. Switch to Offline procedural or retry with a stricter prompt.");
  return { program, raw, provider };
}

export const COPILOT_EXAMPLES = [
  "Build an F-35 glass cockpit: ADI, heading, threat radar, altitude and speed readouts, master caution.",
  "Make an EV instrument cluster with a speed dial, battery bar, and a range readout, amber accent.",
  "Create a C2 battle-management display with a sweeping radar wired to audio, and three target readouts.",
  "Design a surgical navigation console, green accent, with two gauges and a live vitals readout.",
  "Animate the master caution to blink and the radar to pulse with a noise signal.",
];
