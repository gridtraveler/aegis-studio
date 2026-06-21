import { evalTracks } from "./anim.js";
import { evalGraph } from "./graph.js";
import { evalExpr } from "./expr.js";

// Single source of truth for "what value does every property have right now".
// Precedence (highest wins): graph bind > expression > keyframe track > static.
export function resolveAll(project, time, audioData) {
  // 1. data source vars (for expressions): $name -> value
  const vars = {};
  (project.sources || []).forEach((s) => { vars["$" + s.var] = s.value ?? 0; vars[s.var] = s.value ?? 0; });

  // 2. graph outputs
  const graphOut = evalGraph(project.graph, time, audioData, { ...vars });

  // 3. keyframe tracks
  const tracks = evalTracks(project.tracks || [], time);

  // 4. start from tracks, layer expressions, then graph binds
  const result = {};
  const screen = project.screens.find((s) => s.id === project.activeScreen);
  (screen?.nodes || []).forEach((n) => {
    const merged = { ...(tracks[n.id] || {}) };
    // expressions
    const ex = n.props.expr || {};
    for (const prop in ex) {
      const v = evalExpr(ex[prop], { time, ...vars, value: n.props.value });
      if (v !== undefined) merged[prop] = v;
    }
    result[n.id] = merged;
  });
  // graph binds override
  (project.graph?.binds || []).forEach((b) => {
    const v = graphOut[b.graphNodeId];
    if (v !== undefined) (result[b.target.nodeId] ||= {})[b.target.prop] = v;
  });

  return { values: result, graphOut, vars };
}
