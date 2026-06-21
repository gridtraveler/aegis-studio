import { nanoid } from "nanoid";
import { T } from "./tokens.js";

export const uid = () => nanoid(8);

// The component library — grouped so the palette can render sections.
export const LIBRARY = [
  {
    group: "Layout",
    items: [
      { type: "panel", label: "Panel" },
      { type: "frame", label: "Frame" },
      { type: "text", label: "Text" },
      { type: "image", label: "Image" },
    ],
  },
  {
    group: "Controls",
    items: [
      { type: "button", label: "Action" },
      { type: "toggle", label: "Toggle" },
      { type: "slider", label: "Slider" },
      { type: "warn", label: "Caution/Warn" },
    ],
  },
  {
    group: "Instruments",
    items: [
      { type: "gauge", label: "Gauge" },
      { type: "attitude", label: "Attitude (ADI)" },
      { type: "radar", label: "Radar / PPI" },
      { type: "compass", label: "Heading" },
      { type: "readout", label: "Data Readout" },
      { type: "reticle", label: "Reticle" },
      { type: "bargraph", label: "Bar Graph" },
      { type: "horizon", label: "Tape Horizon" },
    ],
  },
];

export const ALL_TYPES = LIBRARY.flatMap((g) => g.items.map((i) => i.type));

export function defaultProps(type) {
  const base = {
    fill: T.bg2, stroke: T.line, strokeW: 1, radius: 6, opacity: 1,
    label: "", color: T.cyan, value: 50, fontSize: 14, glow: 0,
  };
  switch (type) {
    case "panel": return { ...base, label: "PANEL", radius: 8 };
    case "frame": return { ...base, label: "FRAME", fill: "transparent", stroke: T.lineHot, radius: 4 };
    case "text": return { ...base, fill: "transparent", stroke: "transparent", label: "TELEMETRY", fontSize: 18, color: T.txt };
    case "image": return { ...base, label: "", fill: T.bg0, radius: 4, src: "" };
    case "button": return { ...base, fill: T.bg3, label: "ENGAGE", color: T.cyan, radius: 4, glow: 0.4 };
    case "toggle": return { ...base, label: "ARM", value: 1, color: T.green };
    case "slider": return { ...base, label: "GAIN", value: 60, color: T.cyan };
    case "gauge": return { ...base, label: "THRUST", value: 72, color: T.cyan };
    case "bargraph": return { ...base, label: "PWR", value: 65, color: T.cyan };
    case "attitude": return { ...base, label: "ADI", value: 8, color: T.cyan, fill: T.bg0 };
    case "horizon": return { ...base, label: "PITCH", value: 0, color: T.cyan, fill: T.bg0 };
    case "radar": return { ...base, label: "PPI", color: T.green, fill: T.bg0 };
    case "compass": return { ...base, label: "HDG", value: 145, color: T.cyan };
    case "readout": return { ...base, label: "ALT", value: 28500, color: T.amber, fontSize: 22 };
    case "warn": return { ...base, label: "MASTER CAUTION", color: T.amber, fill: "rgba(245,166,35,0.12)", stroke: T.amber, glow: 0.5 };
    case "reticle": return { ...base, fill: "transparent", color: T.green };
    default: return base;
  }
}

const SIZE = {
  text: [180, 36], readout: [160, 64], button: [120, 44], toggle: [110, 44],
  slider: [200, 44], warn: [220, 44], panel: [220, 160], frame: [240, 160],
  image: [200, 140], bargraph: [60, 160],
};

export function newNode(type, x = 100, y = 100) {
  const [w, h] = SIZE[type] || [140, 140];
  return {
    id: uid(), type, x: Math.round(x), y: Math.round(y), w, h, rot: 0,
    locked: false, hidden: false, name: `${type}-${uid().slice(0, 3)}`,
    props: defaultProps(type),
  };
}
