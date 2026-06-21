// Central design tokens + shared constants
export const T = {
  bg0: "#0a0e14", bg1: "#0f141c", bg2: "#151b26", bg3: "#1c2433",
  line: "#222c3d", lineHot: "#2d3a52",
  txt: "#c4d0e0", txtDim: "#6b7a92", txtFaint: "#46546b",
  cyan: "#3fe0d0", cyanDim: "#1d8a82",
  amber: "#f5a623", red: "#ff5560", green: "#52e08a", violet: "#9d7bff",
};

export const EASINGS = {
  linear: (t) => t,
  easeIn: (t) => t * t,
  easeOut: (t) => 1 - (1 - t) * (1 - t),
  easeInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  easeInCubic: (t) => t * t * t,
  easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
  spring: (t) => 1 - Math.cos(t * Math.PI * 0.5) * Math.exp(-t * 3),
  bounce: (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};
export const EASING_NAMES = Object.keys(EASINGS);

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// Vocabulary switcher — relabels the whole UI per industry vertical (your SYL pattern)
export const VOCAB = {
  Defense:    { unit: "MISSION", screen: "DISPLAY", deck: "C2 SUITE", accent: "#3fe0d0" },
  Aerospace:  { unit: "FLIGHT",  screen: "GLASS COCKPIT", deck: "AVIONICS", accent: "#3fe0d0" },
  Automotive: { unit: "VEHICLE", screen: "CLUSTER", deck: "HMI SUITE", accent: "#f5a623" },
  Surgical:   { unit: "PROCEDURE", screen: "CONSOLE", deck: "OR SUITE", accent: "#52e08a" },
  Standard:   { unit: "PROJECT", screen: "SCREEN", deck: "DESIGN SYSTEM", accent: "#9d7bff" },
};
