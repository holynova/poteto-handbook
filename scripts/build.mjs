import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "src");
const dataPath = path.join(root, "data", "curated_items.json");
const distDir = path.join(root, "dist");

const rawJson = fs.readFileSync(dataPath, "utf8");
const data = JSON.parse(rawJson);

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(path.join(distDir, "data", "images"), { recursive: true });

for (const file of ["index.html", "styles.css", "app.js", "favicon.svg"]) {
  fs.copyFileSync(path.join(srcDir, file), path.join(distDir, file));
}

// Bundle curated data as JS for instant load over both HTTP(S) and file://
fs.writeFileSync(
  path.join(distDir, "data", "data-bundle.js"),
  "window.POTETO_DATA = " + JSON.stringify(data) + ";\n",
  "utf8"
);

// Copy only referenced images into dist/data/images/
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
  `Built dist/ successfully: ${data.items.length} items, ${data.meta.stats.copyableBlocks} copyable blocks, ${copiedImages.size} referenced images.`
);
