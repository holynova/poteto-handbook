import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildLlmsMarkdown,
  buildSharePayload,
  filterItems,
  formatInlineProse,
  getCategoriesWithCounts,
  pickActiveItem,
  stepItemId,
} from "../src/core.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "dist");
const curatedPath = path.join(root, "data", "curated_items.json");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

const errors = [];
const data = JSON.parse(fs.readFileSync(curatedPath, "utf8"));

// 1. Validate dist artifacts & forbidden files
for (const reqFile of [
  "index.html",
  "styles.css",
  "app.js",
  "favicon.svg",
  "llms.txt",
  "vendor/qrcode.min.js",
  "data/data-bundle.js",
]) {
  if (!fs.existsSync(path.join(distDir, reqFile))) {
    errors.push(`Missing dist file: ${reqFile}`);
  }
}

const distHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
if (!distHtml.includes(`v${pkg.version}`)) {
  errors.push(`dist/index.html missing visible version v${pkg.version}`);
}
if (!distHtml.includes("https://github.com/holynova/poteto-handbook")) {
  errors.push("dist/index.html missing GitHub repository link");
}
if (!distHtml.includes("https://cloud.umami.is/script.js")) {
  errors.push("dist/index.html missing Umami analytics script");
}

for (const forbidden of [
  "data/raw_tweets.json",
  "data/curated_items.json",
  "prototypes",
  ".git",
  "PRODUCT.md",
  "DESIGN.md",
  "AGENTS.md",
]) {
  if (fs.existsSync(path.join(distDir, forbidden))) {
    errors.push(`Forbidden file leaked into dist/: ${forbidden}`);
  }
}

// 2. Validate curated_items.json invariants
const catIds = new Set(data.meta.categories.map((c) => c.id));
const seenIds = new Set();
let actualBlocks = 0;

for (const it of data.items) {
  if (!it.id || seenIds.has(it.id)) errors.push(`Duplicate or empty id: ${it.id}`);
  seenIds.add(it.id);
  if (!catIds.has(it.categoryId)) errors.push(`Invalid categoryId: ${it.categoryId}`);
  actualBlocks += it.copyableBlocks?.length || 0;
  for (const rel of it.localImages || []) {
    if (!fs.existsSync(path.join(distDir, "data", rel))) {
      errors.push(`Missing dist image: data/${rel}`);
    }
  }
}

if (data.items.length !== data.meta.stats.curated) {
  errors.push(`Curated count mismatch: ${data.items.length} !== ${data.meta.stats.curated}`);
}
if (actualBlocks !== data.meta.stats.copyableBlocks) {
  errors.push(`Block count mismatch: ${actualBlocks} !== ${data.meta.stats.copyableBlocks}`);
}

// 3. Unit tests for pure core logic
assert.equal(filterItems(data.items).length, data.items.length);
assert.equal(filterItems(data.items, { category: "prompts" }).length, 8);
assert.equal(filterItems(data.items, { onlyPrompt: true }).length, 16);
assert.ok(filterItems(data.items, { query: "tla statechart" }).length >= 1);
assert.equal(
  filterItems(data.items, { onlyFavs: true, favIds: new Set([data.items[0].id]) }).length,
  1
);

const cats = getCategoriesWithCounts(data.meta, data.items, "zh");
assert.equal(cats[0].id, "all");
assert.equal(cats[0].count, data.items.length);

assert.equal(pickActiveItem(data.items, data.items[3].id)?.id, data.items[3].id);
assert.equal(pickActiveItem(data.items, "non-existent")?.id, data.items[0].id);
assert.equal(pickActiveItem([], "anything"), null);

assert.equal(stepItemId(data.items, data.items[0].id, 1), data.items[1].id);
assert.equal(stepItemId(data.items, data.items[0].id, -1), data.items[0].id);

assert.equal(
  formatInlineProse("Use `foo` & **bar** <script>"),
  "Use <code>foo</code> &amp; <strong>bar</strong> &lt;script&gt;"
);

const siteShare = buildSharePayload("site", null, data.meta, "https://tools.xiaosang.cc/poteto-handbook/", "https://tools.xiaosang.cc/poteto-handbook/");
assert.equal(siteShare.url, "https://tools.xiaosang.cc/poteto-handbook/");

const itemShare = buildSharePayload("result", data.items[0], data.meta, "https://tools.xiaosang.cc/poteto-handbook/#foo", "https://tools.xiaosang.cc/poteto-handbook/");
assert.equal(itemShare.url, `https://tools.xiaosang.cc/poteto-handbook/#item-${data.items[0].id}`);

const llms = buildLlmsMarkdown(data);
assert.ok(llms.includes("# Poteto AI Engineering & Prompt Field Manual"));
assert.ok(llms.includes(data.items[0].copyableBlocks[0].contentEn));

if (errors.length) {
  console.error("CHECK FAILED:\n" + errors.join("\n"));
  process.exit(1);
}

console.log(`CHECK PASSED: dist/ v${pkg.version} + ${data.items.length} items + core tests verified.`);
