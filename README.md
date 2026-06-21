# AEGIS Studio

**Defense-grade HMI / UI-UX design surface — now with a procedural signal engine.** A browser-based design tool for building, animating, and *driving* mission-critical interfaces. It borrows the signature capability from the best tools in the world: the node-graph of TouchDesigner/Houdini, the effects stack and keyframe curves of After Effects, the live data-binding of a Siemens digital twin, and the components + code-export of Figma — fused into one HMI-focused surface.

Think Figma, but your gauges can be wired to a procedural oscillator, an audio FFT, or a live WebSocket telemetry feed, and animated with formulas — not just hand-keyed.

---

## What makes it powerful

### ⭐ AEGIS Copilot — describe it, it builds it
Press the **Copilot** button (or **⌘J**) and describe an interface in plain language:

> *"Build an F-35 glass cockpit: ADI, heading, threat radar, altitude and speed readouts, master caution."*

The Copilot generates **real components**, lays them out on the canvas, **wires the procedural signal graph**, sets **expressions**, binds **live data sources**, and adds **keyframe animations** — the entire design, built atomically and **undoable in one ⌘Z**. It defaults to a free **Offline procedural** builder so the app works without AI, accounts, API keys, or paid services. Optional AI adapters can be enabled for Puter or a self-hosted Claude/OpenAI proxy.

This is the feature that ties every layer of the app together — it proves the depth of the tool by having an AI *operate the tool itself*.

### 1. Procedural signal graph (TouchDesigner / Houdini)
A node-based data-flow editor in the bottom dock. Drop **Time, Oscillator, Noise, Math, Ramp, Audio, Expression, Smooth, Constant** nodes, wire outputs into inputs, and **bind any node's output to any component property** (value, position, rotation, opacity, glow, scale…). The whole graph evaluates live, every frame. Right-click the graph to add nodes; drag the ● output port to a ○ input to connect.

### 2. Expression engine (Houdini-style)
Bind any property to a formula in the inspector's **Expressions** section. Variables: `time`, plus every live data source as `$name`. Functions: `sin cos tan noise tri pulse clamp lerp fit min max pow floor round atan2`. Example: `fit($alt,0,40000,0,100)` drives a gauge from an altitude feed.

### 3. Live data sources (digital-twin binding)
The **Data** tab adds simulated signals or **WebSocket telemetry feeds**. Point one at `wss://your-feed`, give it a variable name, and reference it from expressions and the graph. This is the bridge from a static mockup to a live operational display.

### 4. Effects stack + post-processing (After Effects)
Per-component, stackable, toggleable effects: **blur, brightness, contrast, saturate, hue, invert, scanlines, CRT, chromatic aberration**. Each is animatable.

### 5. Audio-reactive
Toggle the mic button — an FFT exposes `level / bass / mid / treble` to the Audio graph node. Wire it to a bar graph or radar and the HMI pulses to sound.

### 6. Interactive prototype mode + recording
Present fullscreen; hotspots navigate between screens. Export a real **WebM video** for design reviews, or frame it for OBS Window Capture.

### 7. Command palette + code export
**⌘K** opens a fuzzy command palette for everything. Export the active screen to **standalone HTML/CSS** for dev handoff, or the whole project to `.aegis.json`.

### Plus the full editor foundation
Marquee multi-select, 8-handle resize, align (6 modes), z-order, grid + snap, full **undo/redo**, copy/paste/duplicate, reusable components, multi-screen projects, an instrument library (gauges, ADI, radar/PPI, compass, tape horizon, readouts, bar graphs, reticles, toggles, sliders, warnings), image-upload CMS, an industry **vocabulary switcher** (Defense / Aerospace / Automotive / Surgical / Standard), and browser autosave.

## Keyboard shortcuts

| Action | Keys |
|---|---|
| **AEGIS Copilot** | **⌘J** |
| Command palette | ⌘K |
| Undo / Redo | ⌘Z / ⌘⇧Z |
| Copy / Paste / Duplicate | ⌘C / ⌘V / ⌘D |
| Select all | ⌘A |
| Delete | Del / Backspace |
| Nudge / Nudge ×10 | Arrows / Shift+Arrows |
| Play-pause timeline | Space |
| Select tool / deselect | V / Esc |
| Zoom | ⌘+scroll |

### 60-second tour
1. Drop a **gauge** from the rail.
2. Open the **Signal Graph** tab (bottom), right-click → add **Oscillator**.
3. Select the oscillator, select the gauge on canvas, click **value** under "Bind output →". The needle now sweeps.
4. Add **blur** + **scanlines** in the inspector's Effects section.
5. Hit **Present**, then **Record video**.

---

## Run locally

```bash
cd web
npm install
npm run dev      # http://localhost:5173
```

## Deploy free on GitHub Pages

1. Create a GitHub repo (e.g. `aegis-studio`) and push this folder.
2. In **Settings → Pages**, set **Source = GitHub Actions**.
3. If your repo name is **not** `aegis-studio`, edit `AEGIS_BASE` in `.github/workflows/deploy.yml` and the fallback in `web/vite.config.js` to `/<your-repo-name>/`.
4. Push to `main`. The included workflow builds and publishes automatically.
5. Your app is live at `https://<user>.github.io/<repo-name>/`.

> The whole editor — canvas, instruments, signal graph, expressions, effects, timeline, present/record, export, and the default offline Copilot builder — runs fully on GitHub Pages with no backend. Optional AI providers are add-ons only.

### Optional AI add-ons for public deployment

The Copilot works in **Offline procedural** mode by default. To add hosted AI, keep it behind an adapter:

```bash
# Option A: no-key browser AI through Puter.js
cd web
VITE_AEGIS_AI_PROVIDER=puter npm run build

# Option B: your own proxy with a server-side key
cd server
npm install
ANTHROPIC_API_KEY=sk-ant-... npm start     # or OPENAI_API_KEY=sk-...

cd ../web
VITE_AEGIS_AI_PROVIDER=proxy VITE_AEGIS_API=https://your-server.example.com npm run build
```

Without these add-ons, the editor and the default offline builder still work.


## Manual deploy (any static host: Netlify, Vercel, Cloudflare Pages, S3)

```bash
cd web
AEGIS_BASE=/ npm run build
# upload the web/dist folder
```

---

## Optional: cloud sync backend

The app is fully usable without a backend (it persists to `localStorage` and exports JSON). To enable shared, multi-device projects and public review links:

```bash
cd server
npm install
npm start        # listens on :5180, creates aegis-data.json
```

Then rebuild the web app pointed at it:

```bash
cd web
VITE_AEGIS_API=https://your-server.example.com npm run build
```

The backend exposes auth, project CRUD, and a public read-only `/api/share/:id` endpoint for design reviews. Deploy it on Render, Railway, Fly.io, or any Node host. See `server/index.js` for the full API.

---

## Project structure

```
aegis/
├─ web/                    # the design tool (React + Vite) — deploys to Pages
│  ├─ src/
│  │  ├─ core/             # store (undo/redo), tokens, nodes, anim,
│  │  │                    #   graph (signal engine), expr (formula engine),
│  │  │                    #   resolve (unified evaluator), export (code), cloud
│  │  ├─ instruments/      # shared NodeView renderer + effects compositing
│  │  ├─ components/       # Canvas
│  │  ├─ panels/           # TopBar, ToolRail, LeftPanel, Inspector,
│  │  │                    #   Timeline, GraphEditor, BottomDock,
│  │  │                    #   Present, CommandPalette
│  │  └─ hooks/            # keyboard, playback, ambient, audio FFT, sources
│  └─ vite.config.js
├─ server/                 # optional pure-Node Express sync backend
└─ .github/workflows/      # auto-deploy to GitHub Pages
```

## Extending it

- **New instrument:** add a type in `web/src/core/nodes.js` (`LIBRARY`, `defaultProps`, `SIZE`) and a render branch in `web/src/instruments/NodeView.jsx`.
- **New signal node:** add an entry to `GRAPH_NODE_TYPES` and a `case` in `evalGraph` in `web/src/core/graph.js`.
- **New effect:** add a `kind` to `EFFECT_KINDS` (Inspector) and the filter logic in `NodeView.jsx`.

---

## Free-first architecture update

AEGIS Studio is now explicitly **offline-first and AI-optional**.

### Core guarantee

The editor must work from a static host with no paid service and no backend. The following are core/static features:

- Canvas, instruments, node graph, expressions, effects, timeline, present mode, recording, export, autosave, project JSON import/export.
- The Copilot panel also has an **Offline procedural** mode that generates HMI layouts, graph nodes, bindings, and animations without contacting any AI provider.

### Optional AI add-ons

AI is treated as an add-on, not a dependency.

- **Offline procedural**: default. Free, deterministic, no network, no account.
- **Puter AI add-on**: browser-side no-key mode. It can expose GPT/Claude-style providers through Puter, but it is a third-party service and should not be treated as the survival path of the app.
- **Self-hosted proxy**: optional Node backend. It can forward to Anthropic or OpenAI only if you provide server-side keys. Never put paid API keys in the browser.

### Build-time flags

```bash
# Static editor, no backend, offline Copilot default
cd web
npm run build

# Optional AI proxy mode
VITE_AEGIS_AI_PROVIDER=proxy VITE_AEGIS_API=https://your-server.example.com npm run build

# Optional Puter browser AI mode
VITE_AEGIS_AI_PROVIDER=puter npm run build
```

### AI survival rule

Do not couple the product to any one AI company, model, or endpoint. The app should remain useful if Claude, OpenAI, Puter, or any hosted model becomes unavailable. Keep every AI feature behind a provider adapter and keep the editor data format open JSON.

### What was hardened

- Fixed Replace Current Screen cleanup so old tracks and interactions are removed correctly.
- Removed unsafe direct browser fallback to Anthropic API. Static deployments now default to the free offline builder instead of attempting a paid API call.
- Added provider selection inside Copilot.
- Added support for optional Puter AI and optional self-hosted proxy providers.
- Accepted both top-level and props-level `expr` and `effects` from generated design programs.
- Added validation and clamping for generated components, graph nodes, source names, effects, binds, and animation properties.
- Added optional OpenAI-compatible proxy handling on the server while keeping it disabled unless a server-side key exists.

## Strategic deployment map, free tier first

1. **GitHub Pages** hosts the app shell and core JavaScript.
2. **Hugging Face Spaces or static dataset repos** can mirror larger examples, templates, exported `.aegis.json` files, and public demo packs.
3. **Internet Archive** can preserve public releases and zipped builds.
4. **IPFS / content-addressed mirrors** can preserve static releases when you want decentralized distribution.
5. **Local export** remains the last-resort survival path: users can save `.aegis.json` projects and standalone HTML exports without any account.

