# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Engineers, indie builders, and AI coding agents reading or copying practical workflows, verification patterns, and verbatim English prompts from `@poteto` (Lauren Tan) across desktop and mobile.

## Product Purpose

Provide a distraction-free, instant-lookup field manual of 26 curated engineering notes and 33 verbatim copyable prompt/command blocks so users find, read, and copy the right prompt or practice without visual clutter.

## Positioning

Instead of noisy social threads or bloated card feeds full of badges and helper copy, the handbook behaves like Apple Notes meets Linear: structural master-detail navigation, neutral precision surfaces, instant `⌘K` search, and zero-friction one-tap copy.

## Operating Context

- Deployed as a static sub-path app at `https://tools.xiaosang.cc/poteto-handbook/` via `hub-tools` (`dist/` directory tracked in Git).
- Must work cleanly both on desktop (master-detail split pane, keyboard navigation) and mobile (list-to-note view, touch targets ≥ 44px), plus light/dark mode.

## Capabilities and Constraints

- Preserve all 26 curated entries, 33 copyable prompt/command blocks, bilingual views (`bilingual` / `zh` / `en`), local favorites (`localStorage`), deep links (`#item-<id>`), image lightbox, 1080px QR share-card export, and Umami analytics.
- Zero runtime dependencies beyond bundled `qrcode` (vanilla HTML/CSS/ES modules built cleanly to `dist/`).
- No taglines, helper hints, eyebrows, counters, or nested card noise; layout itself must make hierarchy and actions obvious.

## Brand Commitments

- **Title**: `@poteto 程序员实战与 Prompt 手册` / `Poteto Field Manual`
- **Aesthetic**: Pure neutral light/dark palette inspired by Linear and Apple Notes, 1px hairline separation, one restrained accent color, maximum clarity.
- **Links preserved**: GitHub repo (`https://github.com/holynova/poteto-handbook`), `@poteto` X profile (`https://x.com/poteto`).

## Evidence on Hand

- `data/curated_items.json`: 26 curated entries across 5 categories, 33 copyable blocks, 11 local diagram images (`data/images/`), 22 entries with external links.
- Do not fabricate metrics, entries, or capabilities beyond `data/curated_items.json`.

## Product Principles

1. **Simple goal, architecture, design, and implementation** — zero unnecessary abstractions or prose chrome.
2. **Layout over labels** — replace helper text, slogans, and secondary badges with clear spatial hierarchy.
3. **Simultaneous UX + DX + AX** — fast and effortless for humans, modular and testable for developers, structured and navigable for AI agents.
4. **Zero regressions** — every existing feature, URL contract, and build invariant remains intact.
