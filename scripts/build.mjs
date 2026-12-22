import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";
import { buildLlmsMarkdown } from "../src/core.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "src");
const dataPath = path.join(root, "data", "curated_items.json");
const distDir = path.join(root, "dist");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(path.join(distDir, "data", "images"), { recursive: true });
fs.mkdirSync(path.join(distDir, "vendor"), { recursive: true });

const html = fs
  .readFileSync(path.join(srcDir, "index.html"), "utf8")
  .replaceAll("__APP_VERSION__", pkg.version);
fs.writeFileSync(path.join(distDir, "index.html"), html, "utf8");

for (const file of ["styles.css", "favicon.svg"]) {
  fs.copyFileSync(path.join(srcDir, file), path.join(distDir, file));
}

await esbuild({
  entryPoints: [path.join(srcDir, "main.js")],
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  outfile: path.join(distDir, "app.js"),
});

await esbuild({
  entryPoints: [path.join(root, "node_modules", "qrcode", "lib", "browser.js")],
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "PotetoQRCode",
  platform: "browser",
  outfile: path.join(distDir, "vendor", "qrcode.min.js"),
});

const screenshotSrc = path.join(root, "assets", "screenshot.png");
if (fs.existsSync(screenshotSrc)) {
  fs.copyFileSync(screenshotSrc, path.join(distDir, "og-image.png"));
}

fs.writeFileSync(
  path.join(distDir, "data", "data-bundle.js"),
  `window.POTETO_DATA = ${JSON.stringify(data)};\n`,
  "utf8"
);

fs.writeFileSync(path.join(distDir, "llms.txt"), buildLlmsMarkdown(data), "utf8");

const copiedImages = new Set();
for (const item of data.items) {
  for (const rel of item.localImages || []) {
    if (copiedImages.has(rel)) continue;
    const srcImg = path.join(root, "data", rel);
    const dstImg = path.join(distDir, "data", rel);
    fs.mkdirSync(path.dirname(dstImg), { recursive: true });
    fs.copyFileSync(srcImg, dstImg);
    copiedImages.add(rel);
  }
}

console.log(
  `Built dist/ v${pkg.version}: ${data.items.length} items, ${data.meta.stats.copyableBlocks} copyable blocks, ${copiedImages.size} images.`
);
