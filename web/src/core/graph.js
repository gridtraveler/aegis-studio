import { uid } from "./nodes.js";
import { evalExpr } from "./expr.js";

// Procedural data-flow graph (TouchDesigner / Houdini CHOP-style).
// Each graph node produces a scalar output. "Bind" nodes write a node's
// output into a component property, live, every frame.

export const GRAPH_NODE_TYPES = {
  time:    { label: "Time",       ins: [],            params: { scale: 1, offset: 0 }, color: "#9d7bff" },
  const:   { label: "Constant",   ins: [],            params: { value: 50 }, color: "#6b7a92" },
  osc:     { label: "Oscillator", ins: ["sync"],      params: { freq: 1, amp: 50, offset: 50, phase: 0, wave: "sine" }, color: "#3fe0d0" },
  noise:   { label: "Noise",      ins: ["t"],         params: { speed: 1, amp: 50, offset: 50, seed: 0 }, color: "#52e08a" },
  math:    { label: "Math",       ins: ["a", "b"],    params: { op: "add" }, color: "#f5a623" },
  ramp:    { label: "Ramp",       ins: ["t"],         params: { from: 0, to: 100, period: 4 }, color: "#3fe0d0" },
  audio:   { label: "Audio",      ins: [],            params: { band: "level", gain: 100 }, color: "#ff5560" },
  expr:    { label: "Expression", ins: ["x", "y"],    params: { code: "sin(time)*50+50" }, color: "#9d7bff" },
  smooth:  { label: "Smooth",     ins: ["in"],        params: { amount: 0.1 }, color: "#6b7a92" },
};

export function newGraphNode(type, x, y) {
  const def = GRAPH_NODE_TYPES[type];
  return { id: uid(), type, x, y, params: { ...def.params }, _state: 0 };
}

const WAVES = {
  sine: (p) => Math.sin(p * Math.PI * 2),
  square: (p) => (p % 1 < 0.5 ? 1 : -1),
  saw: (p) => (p % 1) * 2 - 1,
  tri: (p) => { const f = p % 1; return f < 0.5 ? f * 4 - 1 : 3 - f * 4; },
};

function vnoise(x, seed) {
  const r = (n) => { const s = Math.sin((n + seed) * 127.1) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return (r(i) * (1 - u) + r(i + 1) * u) * 2 - 1;
}

// Evaluate the whole graph -> { [nodeId]: scalar }
export function evalGraph(graph, time, audioData, exprVars = {}) {
  if (!graph?.nodes?.length) return {};
  const out = {};
  const byId = Object.fromEntries(graph.nodes.map((n) => [n.id, n]));
  const inputs = (nodeId, slot) => {
    const e = graph.edges.find((ed) => ed.to === nodeId && ed.toSlot === slot);
    return e ? compute(e.from) : undefined;
  };
  const seen = new Set();
  function compute(id) {
    if (id in out) return out[id];
    if (seen.has(id)) return 0; // cycle guard
    seen.add(id);
    const n = byId[id]; if (!n) return 0;
    const p = n.params; let v = 0;
    switch (n.type) {
      case "time": v = time * (p.scale ?? 1) + (p.offset ?? 0); break;
      case "const": v = p.value; break;
      case "osc": {
        const ph = time * p.freq + (p.phase ?? 0) / 360;
        v = (WAVES[p.wave] || WAVES.sine)(ph) * p.amp + p.offset; break;
      }
      case "noise": v = vnoise(time * p.speed, p.seed) * p.amp + p.offset; break;
      case "ramp": { const t = (time % p.period) / p.period; v = p.from + (p.to - p.from) * t; break; }
      case "math": {
        const a = inputs(id, "a") ?? 0, b = inputs(id, "b") ?? 0;
        v = p.op === "add" ? a + b : p.op === "sub" ? a - b : p.op === "mul" ? a * b :
            p.op === "div" ? a / (b || 1e-9) : p.op === "min" ? Math.min(a, b) :
            p.op === "max" ? Math.max(a, b) : p.op === "mod" ? a % b : a; break;
      }
      case "audio": v = (audioData?.[p.band] ?? 0) * (p.gain / 100); break;
      case "smooth": {
        const target = inputs(id, "in") ?? 0;
        n._state = (n._state ?? target) + (target - (n._state ?? target)) * (p.amount ?? 0.1);
        v = n._state; break;
      }
      case "expr": {
        const x = inputs(id, "x") ?? 0, y = inputs(id, "y") ?? 0;
        v = evalExpr(p.code, { time, x, y, ...exprVars }) ?? 0; break;
      }
      default: v = 0;
    }
    out[id] = v;
    return v;
  }
  graph.nodes.forEach((n) => compute(n.id));
  return out;
}

export function blankGraph() { return { nodes: [], edges: [], binds: [] }; }
// binds: [{ id, graphNodeId, target: {nodeId, prop} }]
