#!/usr/bin/env node
// Builds the dev-only component preview (ui-preview.html) into ONE
// self-contained HTML file (JS and CSS inlined) that can be opened anywhere,
// e.g. published as a shareable link for design review. No Supabase code or
// keys are included: the preview imports only src/ui, src/theme and src/i18n.
// Usage: npm run build:ui-preview  ->  dist-ui-preview/ui-preview.html
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "dist-ui-preview");

await build({
  root: ROOT,
  configFile: false,
  logLevel: "warn",
  plugins: [react()],
  build: {
    outDir: OUT,
    emptyOutDir: true,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: join(ROOT, "ui-preview.html"),
      output: { inlineDynamicImports: true },
    },
  },
});

const htmlPath = join(OUT, "ui-preview.html");
let html = readFileSync(htmlPath, "utf8");
const assets = join(OUT, "assets");
for (const file of readdirSync(assets)) {
  const code = readFileSync(join(assets, file), "utf8");
  if (file.endsWith(".js")) {
    html = html.replace(new RegExp(`<script[^>]*src="/assets/${file}"[^>]*></script>`), () => `<script type="module">${code.replace(/<\/script/g, "<\\/script")}</script>`);
  } else if (file.endsWith(".css")) {
    html = html.replace(new RegExp(`<link[^>]*href="/assets/${file}"[^>]*>`), () => `<style>${code}</style>`);
  }
}
// Module scripts in <head> run deferred, but move them to the end of <body>
// so the page works the same when opened as a single file.
const scripts = [];
html = html.replace(/<script type="module">[\s\S]*?<\/script>/g, (m) => (scripts.push(m), ""));
// Function replacement: the bundle can contain "$&" etc., which a string
// replacement would expand.
html = html.replace("</body>", () => scripts.join("\n") + "\n</body>");
if (!html.startsWith("<!DOCTYPE html>")) html = "<!DOCTYPE html>\n" + html.replace(/^<!doctype html>\s*/i, "");
writeFileSync(htmlPath, html);
console.log(`Built ${htmlPath} (${Math.round(html.length / 1024)} KB)`);
