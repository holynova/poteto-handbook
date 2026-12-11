[English](./README.md) | [简体中文](./README.zh-CN.md)

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="poteto-handbook 编辑部口袋手册横幅：收录 26 篇工程干货与 33 段可复制 Prompt" />
</p>

# poteto-handbook · 程序员实战与 Prompt 手册

面向移动端阅读的**中英双语对照**实战手册，系统提炼自 Lauren Tan（[@poteto](https://x.com/poteto)，SpaceXSI Principal Engineer，Grok `@Bot` 与 `pstack` 作者）的公开推文、串推与技术长文。

## 核心亮点

- **五大实战专题（26 篇精编）**：覆盖高杠杆 Prompt 与提示词技巧、验证闭环与 TLA+ 形式化方法、`pstack` 深度工作流、Agent 时代软件工程最佳实践，以及多 Bot 自动化流水线。
- **33 段英文原版一键复制**：内置完整 Prompt、斜杠命令、Feature Map 模板与工程检查清单，支持直接复制英文原版及一键切换中文参考。
- **移动阅读体验（v1.0.1）**：编辑部口袋手册暖白纸感排版，支持关键词搜索、本地星标收藏、单条深链直达（`#item-<id>`）、原图放大灯箱，以及带本地二维码的 1080px PNG 分享卡片导出。

## 在线体验与实机预览

- **Cloudflare 在线体验**：[https://tools.xiaosang.cc/poteto-handbook/](https://tools.xiaosang.cc/poteto-handbook/)
- **GitHub 源码仓库**：[https://github.com/holynova/poteto-handbook](https://github.com/holynova/poteto-handbook)

<p align="center">
  <img src="./assets/screenshot.png" width="360" alt="poteto-handbook 390px 移动端实机预览截图" />
</p>

<p align="center">
  <img src="./assets/qr.png" width="180" alt="扫码访问 poteto-handbook 在线体验" />
</p>

## 本地运行与构建

```bash
pnpm install
pnpm run build
pnpm run check
pnpm run dev
```

构建产物输出至 `dist/`，本地访问 `http://127.0.0.1:4318/` 即可预览。

## 发布说明

本项目作为无状态静态工具通过 `main` 分支的 `dist/` 产物发布至 `tools.xiaosang.cc` 工具合集（Cloudflare Pages 项目 `hub-tools`），具体发布流程见 [工具合集发布手册](https://github.com/holynova/holynova.github.io/blob/master/scripts/tools-hub.md)。
