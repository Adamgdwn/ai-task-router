// Local single-file preview only. No provider SDK, website connection or service worker.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import assert from "node:assert/strict";

const [{ output }] = await build({
  configFile: false, envFile: false, publicDir: false, logLevel: "error", plugins: [react()],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: { write: false, lib: { entry: "src/workday/Workday.tsx", name: "Workday", formats: ["iife"] } },
});
const script = output.find(f => f.type === "chunk").code;
const css = output.find(f => f.fileName.endsWith(".css")).source;
assert.equal(output.length, 2);
assert(!/\/api\/|api\.typesafe\.ai|TYPESAFE_API_KEY|\bfetch\(|localStorage|sessionStorage|indexedDB/.test(script));
const art = await readFile("public/brand/router.webp", "base64");
const html = `<!doctype html><html lang="en"><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta id="computer" content="data:image/webp;base64,${art}">
<title>Your AI Guide · Workday preview</title>
<style>${css}</style></head><body><div id="root"></div>
<script>${script.replace(/<\/script/gi, "<\\/script")}</script></body></html>
`;
await mkdir("build/workday", { recursive: true });
await writeFile("build/workday/index.html", html);
console.log("Offline preview at build/workday/index.html");
