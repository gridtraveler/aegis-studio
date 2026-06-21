import { create } from "zustand";
import { uid, newNode, defaultProps, ALL_TYPES } from "./nodes.js";
import { clamp } from "./tokens.js";
import { newGraphNode, GRAPH_NODE_TYPES } from "./graph.js";

const STORAGE_KEY = "aegis.project.v2";

function blankProject() {
  const scr = { id: uid(), name: "MAIN HMI", w: 1100, h: 560, bg: "#0b1018", nodes: [] };
  return {
    name: "Untitled Mission",
    vertical: "Defense",
    screens: [scr],
    activeScreen: scr.id,
    tracks: [],
    duration: 6,
    assets: [],
    components: [],
    graph: { nodes: [], edges: [], binds: [] }, // procedural data-flow
    sources: [],     // live data sources: { id, name, var, kind:'sine'|'ws'|'manual', value, url }
    interactions: [], // prototype hotspots: { id, fromNode, toScreen, trigger }
  };
}

function loadProject() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("aegis.project.v1");
    if (raw) return migrate(JSON.parse(raw));
  } catch {}
  return demoProject();
}

// Forward-migrate older projects so new fields always exist.
function migrate(p) {
  p.graph ||= { nodes: [], edges: [], binds: [] };
  p.graph.binds ||= [];
  p.sources ||= [];
  p.interactions ||= [];
  p.components ||= [];
  p.assets ||= [];
  (p.screens || []).forEach((s) => (s.nodes || []).forEach((n) => { n.props.effects ||= []; }));
  return p;
}

function persist(project) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(project)); } catch {}
}

// ---- history: snapshot-based, capped ----
const HISTORY_CAP = 80;
const EFFECT_KINDS_SAFE = new Set(["blur", "brightness", "contrast", "saturate", "hue", "invert", "scanlines", "crt", "chroma"]);

export const useStore = create((set, get) => ({
  project: loadProject(),
  past: [],
  future: [],

  // ui-only state (not in history)
  selected: [],        // node ids
  tool: "select",
  time: 0,
  playing: false,
  zoom: 1,
  pan: { x: 40, y: 30 },
  grid: true,
  snap: true,
  presenting: false,

  // ---------- history helpers ----------
  commit(mutator, label) {
    const { project, past } = get();
    const prev = project;
    const next = mutator(structuredClone(project));
    persist(next);
    set({
      project: next,
      past: [...past.slice(-HISTORY_CAP + 1), prev],
      future: [],
    });
  },
  undo() {
    const { past, future, project } = get();
    if (!past.length) return;
    const prev = past[past.length - 1];
    persist(prev);
    set({ project: prev, past: past.slice(0, -1), future: [project, ...future] });
  },
  redo() {
    const { past, future, project } = get();
    if (!future.length) return;
    const next = future[0];
    persist(next);
    set({ project: next, past: [...past, project], future: future.slice(1) });
  },

  // ---------- selectors ----------
  activeScreen() {
    const p = get().project;
    return p.screens.find((s) => s.id === p.activeScreen);
  },
  nodes() { return get().activeScreen()?.nodes || []; },
  selectedNodes() {
    const ids = new Set(get().selected);
    return get().nodes().filter((n) => ids.has(n.id));
  },

  // ---------- ui setters ----------
  setTool: (tool) => set({ tool }),
  setTime: (time) => set({ time }),
  setPlaying: (playing) => set({ playing }),
  setZoom: (zoom) => set({ zoom: clamp(zoom, 0.2, 3) }),
  setPan: (pan) => set({ pan }),
  toggleGrid: () => set((s) => ({ grid: !s.grid })),
  toggleSnap: () => set((s) => ({ snap: !s.snap })),
  setPresenting: (presenting) => set({ presenting }),
  select: (ids, additive = false) =>
    set((s) => ({ selected: additive ? Array.from(new Set([...s.selected, ...ids])) : ids })),
  clearSelection: () => set({ selected: [] }),

  // ---------- screen ops ----------
  setActiveScreen: (id) => { get().commit((p) => { p.activeScreen = id; return p; }, "screen"); set({ selected: [] }); },
  addScreen() {
    const id = uid();
    get().commit((p) => {
      p.screens.push({ id, name: `${vlabel(p.vertical)} ${p.screens.length + 1}`, w: 1100, h: 560, bg: "#0b1018", nodes: [] });
      p.activeScreen = id; return p;
    }, "add screen");
    set({ selected: [] });
  },
  renameScreen: (id, name) => get().commit((p) => { const s = p.screens.find(x => x.id === id); if (s) s.name = name; return p; }, "rename"),
  deleteScreen(id) {
    get().commit((p) => {
      if (p.screens.length <= 1) return p;
      p.screens = p.screens.filter((s) => s.id !== id);
      p.tracks = p.tracks.filter((t) => p.screens.some(s => s.nodes.some(n => n.id === t.nodeId)));
      if (p.activeScreen === id) p.activeScreen = p.screens[0].id;
      return p;
    }, "delete screen");
  },
  setScreenSize: (w, h) => get().commit((p) => { const s = p.screens.find(x => x.id === p.activeScreen); if (s) { s.w = w; s.h = h; } return p; }, "resize screen"),

  // ---------- node ops ----------
  addNode(type, x, y) {
    const n = newNode(type, x, y);
    get().commit((p) => { p.screens.find(s => s.id === p.activeScreen).nodes.push(n); return p; }, "add");
    set({ selected: [n.id], tool: "select" });
    return n.id;
  },
  updateNode: (id, patch) => get().commit((p) => {
    const s = p.screens.find(x => x.id === p.activeScreen);
    const n = s.nodes.find(x => x.id === id); if (n) Object.assign(n, patch); return p;
  }, "edit"),
  updateProps: (id, patch) => get().commit((p) => {
    const s = p.screens.find(x => x.id === p.activeScreen);
    const n = s.nodes.find(x => x.id === id); if (n) Object.assign(n.props, patch); return p;
  }, "props"),
  // live drag without flooding history: mutate in place, commit on release
  liveUpdate(id, patch) {
    set((s) => {
      const proj = structuredClone(s.project);
      const scr = proj.screens.find(x => x.id === proj.activeScreen);
      const n = scr.nodes.find(x => x.id === id); if (n) Object.assign(n, patch);
      persist(proj);
      return { project: proj };
    });
  },
  beginHistory() { set((s) => ({ past: [...s.past.slice(-79), structuredClone(s.project)], future: [] })); },

  deleteSelected() {
    const ids = new Set(get().selected);
    get().commit((p) => {
      const s = p.screens.find(x => x.id === p.activeScreen);
      s.nodes = s.nodes.filter((n) => !ids.has(n.id));
      p.tracks = p.tracks.filter((t) => !ids.has(t.nodeId));
      return p;
    }, "delete");
    set({ selected: [] });
  },
  duplicateSelected() {
    const nodes = get().selectedNodes();
    if (!nodes.length) return;
    const newIds = [];
    get().commit((p) => {
      const s = p.screens.find(x => x.id === p.activeScreen);
      nodes.forEach((n) => {
        const copy = structuredClone(n);
        copy.id = uid(); copy.x += 16; copy.y += 16; copy.name = n.name + "-copy";
        s.nodes.push(copy); newIds.push(copy.id);
      });
      return p;
    }, "duplicate");
    set({ selected: newIds });
  },
  copySelected() {
    const nodes = get().selectedNodes();
    if (nodes.length) localStorage.setItem("aegis.clipboard", JSON.stringify(nodes));
  },
  paste() {
    let nodes = [];
    try { nodes = JSON.parse(localStorage.getItem("aegis.clipboard") || "[]"); } catch {}
    if (!nodes.length) return;
    const newIds = [];
    get().commit((p) => {
      const s = p.screens.find(x => x.id === p.activeScreen);
      nodes.forEach((n) => {
        const copy = structuredClone(n);
        copy.id = uid(); copy.x += 20; copy.y += 20; s.nodes.push(copy); newIds.push(copy.id);
      });
      return p;
    }, "paste");
    set({ selected: newIds });
  },
  reorder(id, dir) {
    get().commit((p) => {
      const s = p.screens.find(x => x.id === p.activeScreen);
      const i = s.nodes.findIndex(n => n.id === id); if (i < 0) return p;
      const j = dir === "front" ? s.nodes.length - 1 : dir === "back" ? 0 :
        dir === "up" ? Math.min(s.nodes.length - 1, i + 1) : Math.max(0, i - 1);
      const [n] = s.nodes.splice(i, 1); s.nodes.splice(j, 0, n); return p;
    }, "reorder");
  },
  align(mode) {
    const sel = get().selectedNodes(); if (sel.length < 2) return;
    const minX = Math.min(...sel.map(n => n.x)), maxX = Math.max(...sel.map(n => n.x + n.w));
    const minY = Math.min(...sel.map(n => n.y)), maxY = Math.max(...sel.map(n => n.y + n.h));
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    get().commit((p) => {
      const s = p.screens.find(x => x.id === p.activeScreen);
      sel.forEach(({ id }) => {
        const n = s.nodes.find(x => x.id === id);
        if (mode === "left") n.x = minX;
        if (mode === "right") n.x = maxX - n.w;
        if (mode === "hcenter") n.x = cx - n.w / 2;
        if (mode === "top") n.y = minY;
        if (mode === "bottom") n.y = maxY - n.h;
        if (mode === "vcenter") n.y = cy - n.h / 2;
      });
      return p;
    }, "align");
  },

  // ---------- components / variants ----------
  saveAsComponent() {
    const sel = get().selectedNodes(); if (sel.length !== 1) return;
    const node = sel[0];
    get().commit((p) => {
      p.components.push({ id: uid(), name: node.name, base: structuredClone({ ...node, x: 0, y: 0 }) });
      return p;
    }, "create component");
  },
  insertComponent(compId) {
    const comp = get().project.components.find(c => c.id === compId); if (!comp) return;
    const copy = structuredClone(comp.base);
    copy.id = uid(); copy.x = 80; copy.y = 80; copy.name = comp.name;
    get().commit((p) => { p.screens.find(s => s.id === p.activeScreen).nodes.push(copy); return p; }, "insert component");
    set({ selected: [copy.id] });
  },

  // ---------- timeline ----------
  setDuration: (d) => get().commit((p) => { p.duration = clamp(d, 1, 120); return p; }, "duration"),
  addKeyframe(nodeId, prop, value) {
    const time = get().time;
    get().commit((p) => {
      let tr = p.tracks.find(t => t.nodeId === nodeId && t.prop === prop);
      if (!tr) { tr = { id: uid(), nodeId, prop, keys: [] }; p.tracks.push(tr); }
      tr.keys = tr.keys.filter(k => Math.abs(k.t - time) > 0.02);
      tr.keys.push({ t: time, v: value, ease: "easeInOut" });
      return p;
    }, "keyframe");
  },
  moveKeyframe: (trackId, idx, t) => get().commit((p) => {
    const tr = p.tracks.find(x => x.id === trackId); if (tr?.keys[idx]) tr.keys[idx].t = clamp(t, 0, p.duration); return p;
  }, "move key"),
  setKeyframeEase: (trackId, idx, ease) => get().commit((p) => {
    const tr = p.tracks.find(x => x.id === trackId); if (tr?.keys[idx]) tr.keys[idx].ease = ease; return p;
  }, "ease"),
  removeTrack: (id) => get().commit((p) => { p.tracks = p.tracks.filter(t => t.id !== id); return p; }, "rm track"),

  // ---------- assets / CMS ----------
  addAsset(asset) { get().commit((p) => { p.assets.push({ id: uid(), ...asset }); return p; }, "asset"); },
  removeAsset: (id) => get().commit((p) => { p.assets = p.assets.filter(a => a.id !== id); return p; }, "rm asset"),

  // ---------- procedural graph ----------
  addGraphNode(type, x, y) {
    const n = newGraphNode(type, x, y);
    get().commit((p) => { p.graph.nodes.push(n); return p; }, "graph node");
    return n.id;
  },
  updateGraphNode: (id, patch) => get().commit((p) => { const n = p.graph.nodes.find(x => x.id === id); if (n) Object.assign(n, patch); return p; }, "graph edit"),
  updateGraphParams: (id, patch) => get().commit((p) => { const n = p.graph.nodes.find(x => x.id === id); if (n) Object.assign(n.params, patch); return p; }, "graph param"),
  removeGraphNode: (id) => get().commit((p) => {
    p.graph.nodes = p.graph.nodes.filter(n => n.id !== id);
    p.graph.edges = p.graph.edges.filter(e => e.from !== id && e.to !== id);
    p.graph.binds = p.graph.binds.filter(b => b.graphNodeId !== id);
    return p;
  }, "rm graph node"),
  addEdge: (from, to, toSlot) => get().commit((p) => {
    p.graph.edges = p.graph.edges.filter(e => !(e.to === to && e.toSlot === toSlot));
    if (from !== to) p.graph.edges.push({ id: uid(), from, to, toSlot });
    return p;
  }, "connect"),
  removeEdge: (id) => get().commit((p) => { p.graph.edges = p.graph.edges.filter(e => e.id !== id); return p; }, "disconnect"),
  bindGraphTo: (graphNodeId, nodeId, prop) => get().commit((p) => {
    p.graph.binds = p.graph.binds.filter(b => !(b.target.nodeId === nodeId && b.target.prop === prop));
    p.graph.binds.push({ id: uid(), graphNodeId, target: { nodeId, prop } });
    return p;
  }, "bind"),
  unbind: (id) => get().commit((p) => { p.graph.binds = p.graph.binds.filter(b => b.id !== id); return p; }, "unbind"),

  // ---------- live data sources ----------
  addSource: (src) => get().commit((p) => { p.sources.push({ id: uid(), value: 0, ...src }); return p; }, "source"),
  updateSource: (id, patch) => get().commit((p) => { const s = p.sources.find(x => x.id === id); if (s) Object.assign(s, patch); return p; }, "source edit"),
  removeSource: (id) => get().commit((p) => { p.sources = p.sources.filter(s => s.id !== id); return p; }, "rm source"),

  // ---------- per-node effects (After Effects style) ----------
  addEffect: (nodeId, kind) => get().commit((p) => {
    const s = p.screens.find(x => x.id === p.activeScreen); const n = s.nodes.find(x => x.id === nodeId);
    if (n) { n.props.effects ||= []; n.props.effects.push({ id: uid(), kind, amount: 0.5, enabled: true }); }
    return p;
  }, "effect"),
  updateEffect: (nodeId, effId, patch) => get().commit((p) => {
    const s = p.screens.find(x => x.id === p.activeScreen); const n = s.nodes.find(x => x.id === nodeId);
    const e = n?.props.effects?.find(x => x.id === effId); if (e) Object.assign(e, patch); return p;
  }, "effect edit"),
  removeEffect: (nodeId, effId) => get().commit((p) => {
    const s = p.screens.find(x => x.id === p.activeScreen); const n = s.nodes.find(x => x.id === nodeId);
    if (n?.props.effects) n.props.effects = n.props.effects.filter(x => x.id !== effId); return p;
  }, "rm effect"),

  // ---------- expression binding on a property ----------
  setExpr: (nodeId, prop, code) => get().commit((p) => {
    const s = p.screens.find(x => x.id === p.activeScreen); const n = s.nodes.find(x => x.id === nodeId);
    if (n) { n.props.expr ||= {}; if (code) n.props.expr[prop] = code; else delete n.props.expr[prop]; }
    return p;
  }, "expression"),

  // ---------- interactions / prototype ----------
  addInteraction: (fromNode, toScreen, trigger = "click") => get().commit((p) => {
    p.interactions = p.interactions.filter(i => i.fromNode !== fromNode);
    p.interactions.push({ id: uid(), fromNode, toScreen, trigger }); return p;
  }, "interaction"),
  removeInteraction: (id) => get().commit((p) => { p.interactions = p.interactions.filter(i => i.id !== id); return p; }, "rm interaction"),

  // ---------- AI design program (atomic, undoable in one step) ----------
  // A "program" is a declarative spec the Copilot emits. It is validated and
  // applied in a single history commit so it can be undone with one ⌘Z.
  applyProgram(program, { replace = false } = {}) {
    const report = { added: 0, graph: 0, binds: 0, keys: 0, warnings: [] };
    get().commit((p) => {
      const screen = p.screens.find((s) => s.id === p.activeScreen);
      if (replace) {
        const oldNodeIds = new Set(screen.nodes.map((n) => n.id));
        screen.nodes = [];
        p.tracks = p.tracks.filter((t) => !oldNodeIds.has(t.nodeId));
        p.graph = { nodes: [], edges: [], binds: [] };
        p.interactions = p.interactions.filter((i) => !oldNodeIds.has(i.fromNode));
      }
      // screen meta
      if (program.screen) {
        if (program.screen.name) screen.name = String(program.screen.name).slice(0, 40);
        if (program.screen.bg) screen.bg = program.screen.bg;
        if (program.screen.w) screen.w = clamp(+program.screen.w, 320, 4096);
        if (program.screen.h) screen.h = clamp(+program.screen.h, 240, 2160);
      }
      if (program.vertical) p.vertical = program.vertical;

      // 1. components — each may carry a ref name for later wiring
      const refMap = {}; // ref -> nodeId
      (program.components || []).forEach((c) => {
        if (!ALL_TYPES.includes(c.type)) { report.warnings.push(`unknown type "${c.type}"`); return; }
        const n = newNode(c.type, clamp(+(c.x ?? 80), -4096, 8192), clamp(+(c.y ?? 80), -4096, 8192));
        if (c.w) n.w = clamp(+c.w, 8, 4096); if (c.h) n.h = clamp(+c.h, 8, 4096); if (c.rot) n.rot = +c.rot;
        if (c.name) n.name = String(c.name).slice(0, 40);
        if (c.props && typeof c.props === "object") {
          const allow = ["fill","stroke","strokeW","radius","opacity","label","color","value","fontSize","glow","src"];
          allow.forEach((k) => { if (k in c.props) n.props[k] = c.props[k]; });
        }
        // inline expressions. Accept both top-level c.expr and c.props.expr.
        const expr = c.expr || c.props?.expr;
        if (expr && typeof expr === "object") { n.props.expr = {}; for (const k in expr) n.props.expr[k] = String(expr[k]).slice(0, 240); }
        // inline effects. Accept both top-level c.effects and c.props.effects.
        const effects = Array.isArray(c.effects) ? c.effects : Array.isArray(c.props?.effects) ? c.props.effects : null;
        if (effects) n.props.effects = effects
          .filter((e) => e && EFFECT_KINDS_SAFE.has(e.kind))
          .slice(0, 8)
          .map((e) => ({ id: uid(), kind: e.kind, amount: clamp(+(e.amount ?? 0.5), 0, 1), enabled: e.enabled !== false }));
        screen.nodes.push(n);
        report.added++;
        if (c.ref) refMap[c.ref] = n.id;
      });

      // 2. data sources
      (program.sources || []).forEach((s) => {
        const varName = String(s.var || s.name || "src").replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 32);
        p.sources.push({ id: uid(), name: String(s.name || varName).slice(0, 48), var: varName, kind: ["sine", "ws", "manual"].includes(s.kind) ? s.kind : "sine", value: +(s.value ?? 50), freq: +(s.freq ?? 0.5), amp: +(s.amp ?? 50), offset: +(s.offset ?? 50), url: String(s.url || "").slice(0, 500) });
      });

      // 3. graph nodes — also carry ref names
      const gref = {};
      (program.graph?.nodes || []).forEach((g) => {
        if (!GRAPH_NODE_TYPES[g.type]) { report.warnings.push(`unknown graph node "${g.type}"`); return; }
        const gn = newGraphNode(g.type, clamp(+(g.x ?? 40), -2048, 4096), clamp(+(g.y ?? 40), -2048, 4096));
        if (g.params && typeof g.params === "object") Object.assign(gn.params, g.params);
        p.graph.nodes.push(gn); report.graph++;
        if (g.ref) gref[g.ref] = gn.id;
      });
      // 4. graph edges (by ref)
      (program.graph?.edges || []).forEach((e) => {
        const from = gref[e.from], to = gref[e.to];
        if (from && to) p.graph.edges.push({ id: uid(), from, to, toSlot: String(e.toSlot || "in").slice(0, 12) });
        else report.warnings.push("edge with unknown ref");
      });
      // 5. binds: graph ref -> component ref.prop
      (program.binds || []).forEach((b) => {
        const gid = gref[b.graph], nid = refMap[b.target];
        if (gid && nid) { p.graph.binds.push({ id: uid(), graphNodeId: gid, target: { nodeId: nid, prop: String(b.prop || "value").slice(0, 24) } }); report.binds++; }
        else report.warnings.push("bind with unknown ref");
      });

      // 6. keyframe animations: target ref, prop, [{t,v,ease}]
      (program.animations || []).forEach((a) => {
        const nid = refMap[a.target]; if (!nid) { report.warnings.push("animation with unknown ref"); return; }
        const keys = (a.keys || []).map((k) => ({ t: clamp(+k.t, 0, 600), v: +k.v, ease: k.ease || "easeInOut" }));
        if (keys.length) { p.tracks.push({ id: uid(), nodeId: nid, prop: String(a.prop || "value").slice(0, 24), keys }); report.keys += keys.length; }
      });
      if (program.duration) p.duration = clamp(+program.duration, 1, 120);

      return p;
    }, "AI generate");
    return report;
  },

  // ---------- project ----------
  setVertical: (v) => get().commit((p) => { p.vertical = v; return p; }, "vertical"),
  renameProject: (name) => get().commit((p) => { p.name = name; return p; }, "rename project"),
  newProject() { const p = blankProject(); persist(p); set({ project: p, past: [], future: [], selected: [], time: 0 }); },
  loadProjectData(data) { const m = migrate(data); persist(m); set({ project: m, past: [], future: [], selected: [], time: 0 }); },
}));

function vlabel(v) {
  return ({ Defense: "DISPLAY", Aerospace: "COCKPIT", Automotive: "CLUSTER", Surgical: "CONSOLE", Standard: "SCREEN" })[v] || "SCREEN";
}

// ---- demo project so first load isn't empty ----
function demoProject() {
  const p = blankProject();
  const s = p.screens[0];
  const mk = (type, x, y, w, h, props) => { const n = newNode(type, x, y); n.w = w; n.h = h; if (props) Object.assign(n.props, props); return n; };
  s.nodes = [
    mk("panel", 60, 70, 700, 380, { label: "PRIMARY FLIGHT DISPLAY" }),
    mk("attitude", 110, 130, 200, 200),
    mk("compass", 360, 140, 170, 170),
    mk("gauge", 560, 140, 160, 160, { label: "THRUST", value: 72 }),
    mk("readout", 110, 360, 160, 64, { label: "ALT", value: 28500 }),
    mk("readout", 300, 360, 160, 64, { label: "SPD", value: 540, color: "#3fe0d0" }),
    mk("warn", 490, 372, 220, 44),
    mk("radar", 800, 70, 240, 240),
    mk("bargraph", 800, 330, 60, 120, { label: "FUEL", value: 48, color: "#f5a623" }),
    mk("text", 880, 340, 160, 30, { label: "SECTOR 7G", color: "#6b7a92", fontSize: 13 }),
  ];
  return p;
}
