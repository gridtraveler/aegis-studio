import { EASINGS, lerp } from "./tokens.js";

// Evaluate all animation tracks at a given time.
// Returns { [nodeId]: { [prop]: value } }
export function evalTracks(tracks, time) {
  const out = {};
  for (const tr of tracks) {
    if (!tr.keys?.length) continue;
    const kfs = [...tr.keys].sort((a, b) => a.t - b.t);
    let v;
    if (time <= kfs[0].t) v = kfs[0].v;
    else if (time >= kfs[kfs.length - 1].t) v = kfs[kfs.length - 1].v;
    else {
      for (let i = 0; i < kfs.length - 1; i++) {
        if (time >= kfs[i].t && time <= kfs[i + 1].t) {
          const span = kfs[i + 1].t - kfs[i].t || 1;
          const lt = (time - kfs[i].t) / span;
          const e = (EASINGS[kfs[i].ease] || EASINGS.linear)(lt);
          v = lerp(kfs[i].v, kfs[i + 1].v, e);
          break;
        }
      }
    }
    (out[tr.nodeId] ||= {})[tr.prop] = v;
  }
  return out;
}

export const ANIMATABLE = ["x", "y", "w", "h", "rot", "opacity", "scale", "value", "glow"];
