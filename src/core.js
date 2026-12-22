export const SHORT_CAT_LABELS = {
  all: { zh: "全部", en: "All" },
  prompts: { zh: "Prompt", en: "Prompts" },
  verification: { zh: "验证", en: "Verify" },
  workflows: { zh: "pstack", en: "pstack" },
  engineering: { zh: "工程", en: "Engineering" },
  automation: { zh: "自动化", en: "Automation" },
};

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Format inline backticks and bold markers safely after HTML-escaping. */
export function formatInlineProse(str) {
  let out = escapeHtml(str);
  out = out.replace(/`([^`\n]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
  return out;
}

export function getCategoryLabel(meta, categoryId, langMode = "bilingual", short = false) {
  if (short && SHORT_CAT_LABELS[categoryId]) {
    return langMode === "en" ? SHORT_CAT_LABELS[categoryId].en : SHORT_CAT_LABELS[categoryId].zh;
  }
  const cat = (meta?.categories || []).find((c) => c.id === categoryId);
  if (!cat) return categoryId;
  return langMode === "en" ? cat.nameEn : cat.nameZh;
}

export function getCategoriesWithCounts(meta, items, langMode = "bilingual") {
  const counts = new Map();
  for (const item of items) {
    counts.set(item.categoryId, (counts.get(item.categoryId) || 0) + 1);
  }
  return [
    {
      id: "all",
      label: getCategoryLabel(meta, "all", langMode, true),
      count: items.length,
    },
    ...(meta?.categories || []).map((c) => ({
      id: c.id,
      label: getCategoryLabel(meta, c.id, langMode, true),
      count: counts.get(c.id) || 0,
    })),
  ];
}

export function filterItems(items, { category = "all", query = "", onlyPrompt = false, onlyFavs = false, favIds = new Set() } = {}) {
  const tokens = String(query || "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return items.filter((item) => {
    if (category !== "all" && item.categoryId !== category) return false;
    if (onlyPrompt && (!item.copyableBlocks || item.copyableBlocks.length === 0)) return false;
    if (onlyFavs && !favIds.has(item.id)) return false;
    if (tokens.length === 0) return true;

    const haystack = [
      item.titleZh,
      item.titleEn,
      item.scenarioZh,
      item.scenarioEn,
      item.summaryZh,
      item.summaryEn,
      item.originalTextEn,
      item.translatedTextZh,
      ...(item.tags || []),
      ...(item.copyableBlocks || []).map(
        (b) => `${b.labelZh || ""} ${b.labelEn || ""} ${b.contentEn || ""} ${b.contentZh || ""}`
      ),
    ]
      .join("\n")
      .toLowerCase();

    return tokens.every((tok) => haystack.includes(tok));
  });
}

export function pickActiveItem(filteredItems, currentId) {
  if (!filteredItems.length) return null;
  if (currentId) {
    const match = filteredItems.find((item) => item.id === currentId);
    if (match) return match;
  }
  return filteredItems[0];
}

export function stepItemId(filteredItems, currentId, delta) {
  if (!filteredItems.length) return null;
  const idx = filteredItems.findIndex((item) => item.id === currentId);
  if (idx === -1) return filteredItems[0].id;
  const nextIdx = Math.max(0, Math.min(filteredItems.length - 1, idx + delta));
  return filteredItems[nextIdx].id;
}

export function getBlockText(block, blockLang = "en") {
  if (!block) return "";
  return blockLang === "zh" && block.contentZh ? block.contentZh : block.contentEn;
}

/** Strip inline markdown backticks and bold markers for plain-text targets like canvas cards. */
export function stripInlineMarkdown(str) {
  return String(str ?? "")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1");
}

export function buildSharePayload(scope, item, meta, currentHref, canonicalOrigin) {
  const baseUrl =
    typeof currentHref === "string" && currentHref.startsWith("http")
      ? currentHref.split("#")[0].split("?")[0]
      : canonicalOrigin;

  if (scope === "result" && item) {
    const firstBlock = item.copyableBlocks?.[0];
    const targetUrl = `${baseUrl}#item-${item.id}`;
    return {
      scope: "result",
      resultId: item.id,
      fileName: `poteto-handbook-${item.id}.png`,
      kicker: getCategoryLabel(meta, item.categoryId, "zh", false),
      title: item.titleZh,
      subtitle: item.titleEn,
      summary: stripInlineMarkdown(item.summaryZh),
      snippetLabel: firstBlock ? firstBlock.labelZh : "原文要点",
      snippetText: firstBlock?.contentEn || stripInlineMarkdown(item.scenarioZh),
      facts: [
        { label: "收录日期", value: item.date },
        { label: "可复制块", value: `${item.copyableBlocks?.length || 0} 段` },
        { label: "来源", value: "@poteto" },
      ],
      url: targetUrl,
      qrUrl: `${baseUrl}?utm_source=share_card&utm_medium=qr#item-${item.id}`,
    };
  }

  return {
    scope: "site",
    resultId: "site-overview",
    fileName: "poteto-handbook-card.png",
    kicker: "@poteto",
    title: "程序员实战与 Prompt 手册",
    subtitle: "Lauren Tan (@poteto) AI Engineering & Prompt Field Manual",
    summary:
      "收录 26 篇 AI 工程实战与 33 段可直接复制的英文原版 Prompt，涵盖高杠杆提词、验证闭环、pstack 工作流与多 Bot 自动化。",
    snippetLabel: "收录专题",
    snippetText: "高杠杆 Prompt · 验证闭环与 TLA+ · pstack 工作流 · Agent 工程实践 · 多 Bot 自动化",
    facts: [
      { label: "笔记", value: `${meta?.stats?.curated ?? 26} 篇` },
      { label: "可复制", value: `${meta?.stats?.copyableBlocks ?? 33} 段` },
      { label: "更新", value: meta?.collectedAt || "2026-12-03" },
    ],
    url: baseUrl,
    qrUrl: `${baseUrl}?utm_source=share_card&utm_medium=qr`,
  };
}

/** Generate clean, agent-readable Markdown index & verbatim prompts for llms.txt. */
export function buildLlmsMarkdown(data) {
  const lines = [
    "# Poteto AI Engineering & Prompt Field Manual",
    "",
    `> Curated bilingual field manual from ${data.meta.author.name} (${data.meta.author.handle}, ${data.meta.author.profileUrl}).`,
    `> ${data.items.length} curated notes, ${data.meta.stats.copyableBlocks} verbatim copyable blocks (${data.meta.dateRange.from} to ${data.meta.dateRange.to}).`,
    "",
    "## Categories",
    "",
  ];

  for (const cat of data.meta.categories) {
    lines.push(`- **${cat.nameEn}** (${cat.nameZh}): ${cat.descriptionEn}`);
  }

  lines.push("", "## Notes & Verbatim Prompts", "");

  for (const item of data.items) {
    lines.push(`### ${item.titleEn} / ${item.titleZh}`);
    lines.push(`- ID: \`${item.id}\` | Category: \`${item.categoryId}\` | Date: ${item.date}`);
    lines.push(`- URL: https://tools.xiaosang.cc/poteto-handbook/#item-${item.id}`);
    lines.push(`- Source: ${item.url}`);
    lines.push(`- Summary (EN): ${item.summaryEn}`);
    lines.push(`- Summary (ZH): ${item.summaryZh}`);

    if (item.copyableBlocks?.length) {
      for (const block of item.copyableBlocks) {
        lines.push("", `#### ${block.labelEn} (${block.labelZh})`, "```text", block.contentEn, "```");
      }
    }
    lines.push("");
  }

  return lines.join("\n");
}
