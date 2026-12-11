import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "dist");
const curatedPath = path.join(root, "data", "curated_items.json");

const errors = [];
const data = JSON.parse(fs.readFileSync(curatedPath, "utf8"));

for (const reqFile of ["index.html", "styles.css", "app.js", "favicon.svg", "data/data-bundle.js"]) {
  const full = path.join(distDir, reqFile);
  if (!fs.existsSync(full)) errors.push(`Missing dist file: ${reqFile}`);
}

for (const forbidden of ["data/raw_tweets.json", "data/curated_items.json", "prototypes", ".git"]) {
  if (fs.existsSync(path.join(distDir, forbidden))) {
    errors.push(`Forbidden file leaked into dist/: ${forbidden}`);
  }
}

const catIds = new Set(data.meta.categories.map((c) => c.id));
for (const it of data.items) {
  if (!catIds.has(it.categoryId)) errors.push(`Invalid categoryId: ${it.categoryId}`);
  for (const rel of it.localImages || []) {
    const imgFile = path.join(distDir, "data", rel);
    if (!fs.existsSync(imgFile)) errors.push(`Missing dist image: data/${rel}`);
  }
}

if (errors.length) {
  console.error("CHECK FAILED:\n" + errors.join("\n"));
  process.exit(1);
}

console.log("CHECK PASSED: dist/ verified cleanly.");
