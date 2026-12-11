[English](./README.md) | [简体中文](./README.zh-CN.md)

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="poteto-handbook Editorial Field Manual hero showing 26 curated engineering notes and 33 copyable prompts" />
</p>

# poteto-handbook

A mobile-first, bilingual (English / Chinese) field manual distilling practical AI coding workflows, verification loops, `pstack` skills, and ready-to-paste prompts from Lauren Tan ([@poteto](https://x.com/poteto), Principal Engineer at SpaceXSI).

## Highlights

- **26 Curated Engineering Notes**: Filtered from `@poteto`'s public X posts, threads, and long-form articles across 5 categories—High-Leverage Prompts, Verification Loops & Formal Methods, `pstack` Workflows, Agent-Friendly Engineering, and Multi-Bot Automation.
- **33 One-Tap Copy Blocks**: Verbatim English prompts, slash commands, Feature Map templates, and engineering checklists with instant clipboard copy and Chinese reference toggles.
- **Mobile Editorial Reading**: Warm-paper single-column layout (`v1.0.1`), local favorites (`localStorage`), deep-linked cards (`#item-<id>`), zoomable original diagrams, and a 1080px PNG share card generator with local QR codes.

## Live Demo & Preview

- **Live Demo**: [https://tools.xiaosang.cc/poteto-handbook/](https://tools.xiaosang.cc/poteto-handbook/)
- **Source Repo**: [https://github.com/holynova/poteto-handbook](https://github.com/holynova/poteto-handbook)

<p align="center">
  <img src="./assets/screenshot.png" width="360" alt="poteto-handbook mobile field manual screenshot at 390px width" />
</p>

<p align="center">
  <img src="./assets/qr.png" width="180" alt="Scan QR code to open poteto-handbook on mobile" />
</p>

## Run Locally

```bash
pnpm install
pnpm run build
pnpm run check
pnpm run dev
```

Open `http://127.0.0.1:4318/` to preview the built static bundle (`dist/`).

## Deploy

This tool is published under the `tools.xiaosang.cc` static tools hub (`hub-tools` on Cloudflare Pages) from the `main` branch `dist/` artifact. See the [Tools Hub Publishing Guide](https://github.com/holynova/holynova.github.io/blob/master/scripts/tools-hub.md).
