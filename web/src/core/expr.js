// Safe expression evaluator for property bindings (Houdini-style).
// Supports: math, time, $VARS from data sources, and graph node outputs.
// No eval() of arbitrary code — we tokenize a whitelisted grammar.

const FNS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, sqrt: Math.sqrt,
  floor: Math.floor, ceil: Math.ceil, round: Math.round, min: Math.min, max: Math.max,
  pow: Math.pow, exp: Math.exp, log: Math.log, sign: Math.sign, atan2: Math.atan2,
  clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
  lerp: (a, b, t) => a + (b - a) * t,
  fit: (v, a, b, c, d) => c + ((v - a) / (b - a || 1)) * (d - c),
  noise: (x) => {
    // cheap value noise
    const i = Math.floor(x), f = x - i;
    const r = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
    const u = f * f * (3 - 2 * f);
    return (r(i) * (1 - u) + r(i + 1) * u) * 2 - 1;
  },
  pulse: (t, period, width) => ((t % period) < width ? 1 : 0),
  tri: (t, period) => { const p = (t % period) / period; return p < 0.5 ? p * 2 : 2 - p * 2; },
};
const CONSTS = { PI: Math.PI, TAU: Math.PI * 2, E: Math.E };

// Tokenizer
function tokenize(src) {
  const toks = []; let i = 0;
  const isNum = (c) => /[0-9.]/.test(c);
  const isId = (c) => /[a-zA-Z_$]/.test(c);
  while (i < src.length) {
    const c = src[i];
    if (c === " " || c === "\t") { i++; continue; }
    if (isNum(c)) { let n = ""; while (i < src.length && isNum(src[i])) n += src[i++]; toks.push({ t: "num", v: parseFloat(n) }); continue; }
    if (isId(c)) { let id = ""; while (i < src.length && /[a-zA-Z0-9_$]/.test(src[i])) id += src[i++]; toks.push({ t: "id", v: id }); continue; }
    if ("+-*/%(),".includes(c)) { toks.push({ t: "op", v: c }); i++; continue; }
    i++; // skip unknown
  }
  return toks;
}

// Pratt-ish recursive descent
function parse(toks) {
  let pos = 0;
  const peek = () => toks[pos];
  const next = () => toks[pos++];
  function parseExpr() { return parseAdd(); }
  function parseAdd() {
    let left = parseMul();
    while (peek() && peek().t === "op" && (peek().v === "+" || peek().v === "-")) {
      const op = next().v; left = { type: "bin", op, left, right: parseMul() };
    }
    return left;
  }
  function parseMul() {
    let left = parseUnary();
    while (peek() && peek().t === "op" && "*/%".includes(peek().v)) {
      const op = next().v; left = { type: "bin", op, left, right: parseUnary() };
    }
    return left;
  }
  function parseUnary() {
    if (peek() && peek().t === "op" && peek().v === "-") { next(); return { type: "neg", e: parseUnary() }; }
    return parseAtom();
  }
  function parseAtom() {
    const t = next();
    if (!t) return { type: "num", v: 0 };
    if (t.t === "num") return { type: "num", v: t.v };
    if (t.t === "op" && t.v === "(") { const e = parseExpr(); if (peek() && peek().v === ")") next(); return e; }
    if (t.t === "id") {
      if (peek() && peek().t === "op" && peek().v === "(") {
        next(); const args = [];
        if (!(peek() && peek().v === ")")) {
          args.push(parseExpr());
          while (peek() && peek().v === ",") { next(); args.push(parseExpr()); }
        }
        if (peek() && peek().v === ")") next();
        return { type: "call", name: t.v, args };
      }
      return { type: "var", name: t.v };
    }
    return { type: "num", v: 0 };
  }
  return parseExpr();
}

function evalNode(node, ctx) {
  switch (node.type) {
    case "num": return node.v;
    case "neg": return -evalNode(node.e, ctx);
    case "bin": {
      const a = evalNode(node.left, ctx), b = evalNode(node.right, ctx);
      return node.op === "+" ? a + b : node.op === "-" ? a - b : node.op === "*" ? a * b : node.op === "/" ? a / (b || 1e-9) : a % b;
    }
    case "var":
      if (node.name in CONSTS) return CONSTS[node.name];
      if (node.name in ctx) return ctx[node.name];
      return 0;
    case "call": {
      const fn = FNS[node.name]; if (!fn) return 0;
      return fn(...node.args.map((a) => evalNode(a, ctx)));
    }
    default: return 0;
  }
}

const cache = new Map();
export function evalExpr(src, ctx) {
  if (!src) return undefined;
  try {
    let ast = cache.get(src);
    if (!ast) { ast = parse(tokenize(src)); cache.set(src, ast); }
    const v = evalNode(ast, ctx);
    return Number.isFinite(v) ? v : 0;
  } catch { return 0; }
}

export const EXPR_HELP = [
  "time — playhead seconds",
  "sin(time*2)*50+50 — oscillate 0..100",
  "noise(time) — smooth random -1..1",
  "tri(time,2) — triangle wave",
  "pulse(time,1,0.2) — blink",
  "fit($alt,0,40000,0,100) — remap a source",
  "clamp(x,0,100), lerp(a,b,t), fit(v,a,b,c,d)",
];
