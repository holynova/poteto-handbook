[English](./README.md) | [简体中文](./README.zh-CN.md)

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="poteto-handbook clean master-detail interface showing 26 engineering notes and 33 copyable prompts" />
</p>

# poteto-handbook

A clean, Apple Notes–style bilingual field manual distilling practical AI coding workflows, verification loops, `pstack` skills, and ready-to-paste prompts from Lauren Tan ([@poteto](https://x.com/poteto)).

## Highlights

- **Master-Detail Layout**: Desktop split pane (`344px` index + focused reading pane) and mobile list-to-note navigation (`#item-<id>` deep-link sync).
- **26 Notes & 33 Verbatim Prompts**: Filtered across 5 categories, with `⌘K` / `/` multi-token search, `↑`/`↓` keyboard navigation, `双语` / `中` / `EN` switching, and one-tap copy.
- **Light & Dark + Share Cards**: Instant light/dark theme toggle, local favorites (`localStorage`), zoomable original diagrams, 1080px PNG share cards with local QR codes, and a machine-readable `llms.txt` index for AI agents.

## Live Demo & Source

- **Live Demo**: [https://tools.xiaosang.cc/poteto-handbook/](https://tools.xiaosang.cc/poteto-handbook/)
- **Source Repo**: [https://github.com/holynova/poteto-handbook](https://github.com/holynova/poteto-handbook)

<p align="center">
  <img src="./assets/screenshot.png" width="360" alt="poteto-handbook mobile reading view at 390px width" />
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

Published under the `tools.xiaosang.cc` static tools hub (`hub-tools` on Cloudflare Pages) from the `main` branch `dist/` artifact. See the [Tools Hub Publishing Guide](https://github.com/holynova/holynova.github.io/blob/master/scripts/tools-hub.md).
