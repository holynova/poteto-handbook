# AGENTS.md

## Overview

Static, zero-runtime-framework bilingual handbook of `@poteto` engineering notes and verbatim copyable prompts (`https://tools.xiaosang.cc/poteto-handbook/`).

## Structure

- `data/curated_items.json`: Source of truth (26 curated items, 5 categories, 33 copyable blocks, `data/images/` assets). Never expose this raw JSON directly in `dist/`.
- `src/core.js`: Pure, DOM-free domain helpers (multi-token search, selection, inline prose formatting, share payload, `llms.txt` Markdown generator). Imported by both `src/main.js` and `scripts/check.mjs`.
- `src/main.js`: Master-detail UI controller with surgical DOM updates (copy/favorite/language toggles preserve focus and `<details>` state).
- `src/share-card.js`: 1080px Canvas PNG share card + local `qrcode` renderer.
- `src/clipboard.js`: Clipboard helper with textarea fallback.
- `src/index.html`, `src/styles.css`, `src/favicon.svg`: Semantic HTML shell and neutral light/dark CSS tokens.
- `scripts/build.mjs`: Bundles `src/main.js` -> `dist/app.js` and `qrcode` -> `dist/vendor/qrcode.min.js`, emits `dist/data/data-bundle.js` and `dist/llms.txt`, and copies public assets to `dist/`.
- `scripts/check.mjs`: Validates `dist/` outputs, forbidden-file exclusions, `curated_items.json` invariants, and runs unit assertions on `src/core.js`.

## Commands

```bash
pnpm install
pnpm run build   # Build dist/
pnpm run check   # Verify dist/, data invariants, and src/core.js tests
pnpm run dev     # Serve dist/ on http://127.0.0.1:4318/
```

## Invariants

- Always use `pnpm` for package/script commands.
- `dist/` is tracked in Git because `hub-tools` archives `commit:dist/` directly. Always rebuild `dist/` and run `pnpm run check` after changing `src/`, `data/`, or `scripts/`.
- Preserve `#item-<id>` deep links, `localStorage` keys (`poteto_handbook_favs_v1`, `poteto_handbook_theme_v1`, `poteto_handbook_lang_v1`), Umami analytics script, GitHub link, and `v__APP_VERSION__`.
- Keep UI free of taglines, helper hints, secondary badges, and nested cards.
