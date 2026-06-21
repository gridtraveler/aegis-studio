import express from "express";
import cors from "cors";
import { nanoid } from "nanoid";
import fs from "node:fs";
import path from "node:path";

/* ------------------------------------------------------------------
   AEGIS Studio — optional pure-Node cloud sync backend.
   The web app works fully WITHOUT this backend (localStorage + export).
   This server intentionally avoids native dependencies so it can deploy
   more reliably on free Node hosts.

   API:
     POST /api/auth            { name }            -> { token, userId }
     GET  /api/projects        (auth)              -> [ {id,name,updated} ]
     GET  /api/projects/:id    (auth)              -> { project }
     PUT  /api/projects/:id    (auth) { project }  -> { ok }
     POST /api/projects        (auth) { project }  -> { id }
     DELETE /api/projects/:id  (auth)              -> { ok }
     GET  /api/share/:id                           -> { project }  (public read-only)
------------------------------------------------------------------ */

const PORT = process.env.PORT || 5180;
const DATA_PATH = process.env.DATA_PATH || path.resolve("aegis-data.json");
const app = express();
app.use(cors());
app.use(express.json({ limit: "25mb" }));

function defaultData() { return { users: {}, projects: {} }; }
function readData() {
  try { return JSON.parse(fs.readFileSync(DATA_PATH, "utf8")); }
  catch { return defaultData(); }
}
function writeData(data) {
  const tmp = `${DATA_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DATA_PATH);
}
function withData(mutator) {
  const data = readData();
  const result = mutator(data);
  writeData(data);
  return result;
}

const auth = (req, res, next) => {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  const data = readData();
  const user = Object.values(data.users).find((u) => u.token === token);
  if (!user) return res.status(401).json({ error: "unauthorized" });
  req.user = user;
  next();
};

app.post("/api/auth", (req, res) => {
  const name = String(req.body?.name || "Designer").slice(0, 60);
  const user = { id: nanoid(10), token: nanoid(32), name };
  withData((data) => { data.users[user.id] = user; });
  res.json({ token: user.token, userId: user.id, name });
});

app.get("/api/projects", auth, (req, res) => {
  const rows = Object.values(readData().projects)
    .filter((p) => p.owner === req.user.id)
    .sort((a, b) => b.updated - a.updated)
    .map(({ id, name, updated, public: pub }) => ({ id, name, updated, public: !!pub }));
  res.json(rows);
});

app.post("/api/projects", auth, (req, res) => {
  const id = nanoid(12);
  const project = req.body?.project || {};
  withData((data) => {
    data.projects[id] = { id, owner: req.user.id, name: project.name || "Untitled", data: project, public: false, updated: Date.now() };
  });
  res.json({ id });
});

app.get("/api/projects/:id", auth, (req, res) => {
  const row = readData().projects[req.params.id];
  if (!row || row.owner !== req.user.id) return res.status(404).json({ error: "not found" });
  res.json({ project: row.data, public: !!row.public });
});

app.put("/api/projects/:id", auth, (req, res) => {
  const project = req.body?.project || {};
  const ok = withData((data) => {
    const row = data.projects[req.params.id];
    if (!row || row.owner !== req.user.id) return false;
    row.data = project;
    row.name = project.name || "Untitled";
    row.updated = Date.now();
    return true;
  });
  if (!ok) return res.status(404).json({ error: "not found" });
  res.json({ ok: true });
});

app.post("/api/projects/:id/share", auth, (req, res) => {
  const ok = withData((data) => {
    const row = data.projects[req.params.id];
    if (!row || row.owner !== req.user.id) return false;
    row.public = true;
    row.updated = Date.now();
    return true;
  });
  if (!ok) return res.status(404).json({ error: "not found" });
  res.json({ shareUrl: `/api/share/${req.params.id}` });
});

app.delete("/api/projects/:id", auth, (req, res) => {
  withData((data) => { if (data.projects[req.params.id]?.owner === req.user.id) delete data.projects[req.params.id]; });
  res.json({ ok: true });
});

app.get("/api/share/:id", (req, res) => {
  const row = readData().projects[req.params.id];
  if (!row?.public) return res.status(404).json({ error: "not shared" });
  res.json({ project: row.data });
});

// ---- Optional AI proxy. The editor does NOT require this. ----
// Anthropic path: set ANTHROPIC_API_KEY.
// OpenAI path: set OPENAI_API_KEY and send { provider:"openai" }.
// Keep keys server-side only. Never embed paid API keys in the static web app.
app.post("/api/ai", async (req, res) => {
  const provider = req.body?.provider || (process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY ? "openai" : "anthropic");
  try {
    if (provider === "openai") {
      const key = process.env.OPENAI_API_KEY;
      if (!key) return res.status(501).json({ error: "OpenAI proxy not configured: set OPENAI_API_KEY, or use the offline builder." });
      const messages = [
        ...(req.body.system ? [{ role: "system", content: req.body.system }] : []),
        ...(req.body.messages || []),
      ];
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model: req.body.model || process.env.OPENAI_MODEL || "gpt-4o-mini", messages, temperature: 0.2 }),
      });
      const data = await r.json();
      const text = data.choices?.[0]?.message?.content || "";
      return res.status(r.status).json({ ...data, output_text: text, content: [{ type: "text", text }] });
    }

    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) return res.status(501).json({ error: "Anthropic proxy not configured: set ANTHROPIC_API_KEY, or use the offline builder." });
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify(req.body),
    });
    const data = await r.json();
    return res.status(r.status).json(data);
  } catch {
    res.status(502).json({ error: "upstream failed" });
  }
});

app.get("/health", (_, res) => res.json({ ok: true }));
app.listen(PORT, () => console.log(`AEGIS sync server on :${PORT}`));
