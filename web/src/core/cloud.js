// Optional cloud sync. The app works fully offline via localStorage.
// Set VITE_AEGIS_API at build time (e.g. https://your-server.com) to enable.
const API = import.meta.env.VITE_AEGIS_API || "";
const tokenKey = "aegis.token";

export const cloudEnabled = () => !!API;

export async function ensureAuth(name = "Designer") {
  if (!API) return null;
  let token = localStorage.getItem(tokenKey);
  if (token) return token;
  const r = await fetch(`${API}/api/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
  const d = await r.json();
  localStorage.setItem(tokenKey, d.token);
  return d.token;
}

const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem(tokenKey)}` });

export async function listProjects() {
  if (!API) return [];
  return (await fetch(`${API}/api/projects`, { headers: headers() })).json();
}
export async function saveProject(id, project) {
  if (!API) return null;
  if (id) { await fetch(`${API}/api/projects/${id}`, { method: "PUT", headers: headers(), body: JSON.stringify({ project }) }); return id; }
  const r = await fetch(`${API}/api/projects`, { method: "POST", headers: headers(), body: JSON.stringify({ project }) });
  return (await r.json()).id;
}
export async function loadProject(id) {
  if (!API) return null;
  return (await fetch(`${API}/api/projects/${id}`, { headers: headers() })).json();
}
export async function shareProject(id) {
  if (!API) return null;
  const r = await fetch(`${API}/api/projects/${id}/share`, { method: "POST", headers: headers() });
  return (await r.json()).shareUrl;
}
