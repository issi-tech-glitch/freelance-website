import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import fs from "fs";
import path from "path";
import { componentTagger } from "lovable-tagger";

// GitHub Pages kennt keine SPA-Routen und antwortet auf Unterseiten mit 404.
// Deshalb legt der Build pro Route aus App.tsx eine Kopie der index.html an
// (z.B. dist/impressum.html), die GitHub Pages unter /impressum mit 200 ausliefert.
// Unbekannte Pfade laufen weiterhin über public/404.html.
const staticRoutes = (): Plugin => {
  let outDir: string;
  return {
    name: "static-routes",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    writeBundle() {
      const app = fs.readFileSync(path.resolve(__dirname, "src/App.tsx"), "utf8");
      const routes = [...app.matchAll(/<Route\s+path="\/([^":*]+)"/g)].map((m) => m[1]);
      if (routes.length === 0) this.error("Keine Routen in src/App.tsx gefunden");

      for (const route of routes) {
        const file = path.join(outDir, `${route}.html`);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.copyFileSync(path.join(outDir, "index.html"), file);
      }
    },
  };
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), staticRoutes(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
