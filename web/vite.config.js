import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// For GitHub Pages project sites, base must be "/<repo-name>/".
// Set AEGIS_BASE env var at build time, or edit the fallback below.
// For a custom domain or user/org page, use "/".
const base = process.env.AEGIS_BASE || "/aegis-studio/";

export default defineConfig({
  base,
  plugins: [react()],
  server: { port: 5173 },
  build: { outDir: "dist", sourcemap: false, chunkSizeWarningLimit: 1200 },
});
