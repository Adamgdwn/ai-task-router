import { jevPreview } from "./server/dev.ts";
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

function stampServiceWorker(): Plugin {
  let base = "/";
  let output = "dist";
  return {
    apply: "build",
    configResolved(config) {
      base = config.base;
      output = config.build.outDir;
    },
    name: "stamp-service-worker",
    closeBundle() {
      const swPath = join(output, "service-worker.js");
      if (base !== "/") {
        const manifestPath = join(output, "manifest.webmanifest");
        const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
        manifest.id = manifest.start_url = base + "index.html";
        manifest.scope = base;
        for (const icon of manifest.icons) icon.src = base + icon.src.slice(1);
        writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
      }
      let hash: string;
      try {
        hash = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
      } catch {
        hash = Date.now().toString(36);
      }
      // A first visit must cache the hashed JS and CSS before the browser goes offline.
      const assets = readdirSync(join(output, "assets")).filter((file) => /\.(js|css)$/.test(file))
        .sort().map((file) => `/assets/${file}`);
      const version = createHash("sha256").update(JSON.stringify(assets)).digest("hex").slice(0, 12);
      const content = readFileSync(swPath, "utf8")
        .replace("ai-task-router-pwa-dev", `ai-task-router-pwa-${version}`)
        .replace("/* build assets */", assets.map((url) => JSON.stringify(url) + ",").join("\n  "));
      writeFileSync(swPath, `// build: ${hash}\n${content}`);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), stampServiceWorker(), mode === "jev" && jevPreview()],
}));
