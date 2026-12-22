[English](./README.md) | [简体中文](./README.zh-CN.md)

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="poteto-handbook 极简双栏实战手册：26 篇工程笔记与 33 段可复制 Prompt" />
</p>

# poteto-handbook · 程序员实战与 Prompt 手册

采用苹果备忘录式主从双栏设计的**中英双语对照**实战手册，提炼自 Lauren Tan（[@poteto](https://x.com/poteto)）的公开推文与技术长文。

## 核心特性

- **主从双栏结构**：桌面端左栏目录与右栏正文并排浏览，移动端列表直入正文并支持 `#item-<id>` 深链与返回导航。
- **26 篇笔记与 33 段一键复制**：按五大专题分类，支持 `⌘K` / `/` 多词检索、`↑`/`↓` 键盘切换、`双语` / `中` / `EN` 视图切换与零闪烁复制。
- **浅色/深色与 Agent 友好**：支持浅色/深色主题切换、本地星标收藏、原图放大灯箱、带本地二维码的 1080px PNG 分享卡片，以及供 AI Agent 直接读取的 `llms.txt`。

## 在线体验与源码

- **在线体验**：[https://tools.xiaosang.cc/poteto-handbook/](https://tools.xiaosang.cc/poteto-handbook/)
- **GitHub 仓库**：[https://github.com/holynova/poteto-handbook](https://github.com/holynova/poteto-handbook)

<p align="center">
  <img src="./assets/screenshot.png" width="360" alt="poteto-handbook 390px 移动端正文阅读预览" />
</p>

<p align="center">
  <img src="./assets/qr.png" width="180" alt="扫码访问 poteto-handbook" />
</p>

## 本地运行与构建

```bash
pnpm install
pnpm run build
pnpm run check
pnpm run dev
```

构建产物输出至 `dist/`，访问 `http://127.0.0.1:4318/` 即可预览。

## 发布说明

本项目通过 `main` 分支 `dist/` 产物发布至 `tools.xiaosang.cc` 工具合集（Cloudflare Pages 项目 `hub-tools`），流程见 [工具合集发布手册](https://github.com/holynova/holynova.github.io/blob/master/scripts/tools-hub.md)。
