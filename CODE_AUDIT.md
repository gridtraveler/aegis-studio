# AEGIS Studio Code Audit

## Result

The web app builds successfully after hardening.

```bash
cd web
npm ci
npm run build
npm audit --omit=dev
```

Result: production build completed and runtime dependencies reported 0 vulnerabilities.

The optional server package also reports 0 production vulnerabilities. I replaced the native SQLite dependency with a pure-Node JSON store so free hosts do not need native compilation.

## High-priority findings fixed

1. **AI dependency mismatch**
   - README described Claude as no-key in the app, but public browser deployments cannot safely call paid AI APIs directly.
   - Fix: Copilot now defaults to a free offline procedural builder. AI providers are optional adapters.

2. **Direct Anthropic browser fallback**
   - Previous code tried `https://api.anthropic.com/v1/messages` when no proxy was configured.
   - Fix: removed that path from the default flow. Browser static app now uses offline mode unless a provider is explicitly selected.

3. **Replace screen cleanup bug**
   - Previous code emptied `screen.nodes` before using it to remove old tracks, leaving orphaned timeline tracks.
   - Fix: captures old node IDs before clearing, then removes matching tracks and interactions.

4. **Generated program compatibility**
   - System prompt allowed expressions/effects in ways the store did not fully accept.
   - Fix: store now accepts top-level and props-level `expr` and `effects`.

5. **Generated input hardening**
   - Added clamping and sanitization for component positions/sizes, source vars, graph positions, effects, bind props, and animation props.

## Architecture recommendation

Keep AEGIS as a static, offline-first editor with optional provider adapters:

- Offline procedural builder for always-free creation.
- Puter adapter for no-key browser AI when available.
- Self-hosted proxy adapter for Anthropic/OpenAI only when a user deliberately provides a server key.
- Future local WebGPU adapter for WebLLM or Transformers.js, but do not make it required because large in-browser models need strong hardware and bandwidth.

## Files changed

- `web/src/core/copilot.js`
- `web/src/panels/Copilot.jsx`
- `web/src/core/store.js`
- `server/index.js`
- `server/package.json`
- `server/package-lock.json`
- `README.md`

