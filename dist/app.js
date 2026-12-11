(function () {
  const DATA = window.POTETO_DATA;
  if (!DATA || !Array.isArray(DATA.items)) {
    document.getElementById("cardList").innerHTML =
      '<div class="empty-state">未能加载干货数据，请检查 data/data-bundle.js。</div>';
    return;
  }

  const CANONICAL_ORIGIN = "https://tools.xiaosang.cc/poteto-handbook/";
  const FAV_KEY = "poteto_handbook_favs_v1";
  const LANG_LABELS = { bilingual: "双语", zh: "中文", en: "EN" };

  function trackEvent(name, props) {
    try {
      if (window.umami && typeof window.umami.track === "function") {
        window.umami.track(name, props);
      }
    } catch {}
  }

  function loadFavs() {
    try {
      const raw = localStorage.getItem(FAV_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  function saveFavs(set) {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify([...set]));
    } catch {}
  }

  const state = {
    category: "all",
    query: "",
    onlyPrompt: false,
    onlyFavs: false,
    langMode: "bilingual",
    blockLang: {},
    copiedKey: null,
    favs: loadFavs(),
    targetItemId: null,
    sharePayload: null,
  };

  const searchInput = document.getElementById("searchInput");
  const promptFilterBtn = document.getElementById("promptFilterBtn");
  const favFilterBtn = document.getElementById("favFilterBtn");
  const favCountEl = document.getElementById("favCount");
  const langCycleBtn = document.getElementById("langCycleBtn");
  const catTabsEl = document.getElementById("catTabs");
  const resultBarEl = document.getElementById("resultBar");
  const cardListEl = document.getElementById("cardList");
  const toastEl = document.getElementById("toast");
  const imgDialog = document.getElementById("imgDialog");
  const imgDialogImg = document.getElementById("imgDialogImg");
  const shareDialog = document.getElementById("shareDialog");
  const shareCanvas = document.getElementById("shareCanvas");
  const shareStatusEl = document.getElementById("shareStatus");
  const shareDownloadBtn = document.getElementById("shareDownloadBtn");
  const shareNativeBtn = document.getElementById("shareNativeBtn");
  const shareCopyBtn = document.getElementById("shareCopyBtn");
  const backToTopBtn = document.getElementById("backToTopBtn");
  let toastTimer = null;

  document.getElementById("statsPill").textContent =
    `${DATA.meta.stats.curated} 条干货 · ${DATA.meta.stats.copyableBlocks} 段可复制`;
  document.getElementById("collectedNote").textContent =
    `收录跨度 ${DATA.meta.dateRange.from} 至 ${DATA.meta.dateRange.to} · 更新于 ${DATA.meta.collectedAt}`;

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1800);
  }

  async function copyToClipboard(text, okMsg) {
    let ok = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {}
    }
    if (!ok) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch {}
      document.body.removeChild(ta);
    }
    showToast(ok ? okMsg : "复制失败，请长按文本手动复制");
    return ok;
  }

  function getCatName(catId) {
    const c = DATA.meta.categories.find((x) => x.id === catId);
    if (!c) return catId;
    return state.langMode === "en" ? c.nameEn : c.nameZh;
  }

  function shortCatName(c) {
    if (state.langMode === "en") return c.nameEn.split("&")[0].trim();
    return c.nameZh.replace(/与.*/, "");
  }

  function getBlockLang(key) {
    if (state.blockLang[key]) return state.blockLang[key];
    return state.langMode === "zh" ? "zh" : "en";
  }

  function getBlockText(block, key) {
    const lang = getBlockLang(key);
    return lang === "zh" && block.contentZh ? block.contentZh : block.contentEn;
  }

  function getFilteredItems() {
    const q = state.query.trim().toLowerCase();
    return DATA.items.filter((it) => {
      if (state.category !== "all" && it.categoryId !== state.category) return false;
      if (state.onlyPrompt && (!it.copyableBlocks || it.copyableBlocks.length === 0)) return false;
      if (state.onlyFavs && !state.favs.has(it.id)) return false;
      if (!q) return true;
      const hay = [
        it.titleZh,
        it.titleEn,
        it.scenarioZh,
        it.scenarioEn,
        it.summaryZh,
        it.summaryEn,
        it.originalTextEn,
        it.translatedTextZh,
        ...(it.tags || []),
        ...(it.copyableBlocks || []).map((b) => `${b.labelZh} ${b.labelEn} ${b.contentEn} ${b.contentZh || ""}`),
      ]
        .join("\n")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  function renderControls() {
    promptFilterBtn.setAttribute("aria-pressed", String(state.onlyPrompt));
    favFilterBtn.setAttribute("aria-pressed", String(state.onlyFavs));
    favCountEl.textContent = String(state.favs.size);
    langCycleBtn.textContent = LANG_LABELS[state.langMode];
    langCycleBtn.setAttribute("aria-pressed", String(state.langMode !== "bilingual"));

    const cats = DATA.meta.categories;
    catTabsEl.innerHTML = [
      `<button type="button" class="cat-pill" role="tab" data-cat="all" aria-selected="${state.category === "all"}" aria-pressed="${state.category === "all"}">全部 (${DATA.items.length})</button>`,
      ...cats.map(
        (c) =>
          `<button type="button" class="cat-pill" role="tab" data-cat="${esc(c.id)}" aria-selected="${state.category === c.id}" aria-pressed="${state.category === c.id}">${esc(shortCatName(c))} (${c.count})</button>`
      ),
    ].join("");
  }

  function renderCards(items) {
    const hasFilters =
      state.category !== "all" || state.query.trim() !== "" || state.onlyPrompt || state.onlyFavs;

    resultBarEl.innerHTML = `
      <span>当前显示 <strong>${items.length}</strong> / ${DATA.items.length} 条干货</span>
      ${hasFilters ? '<button type="button" class="reset-btn" id="resetFiltersBtn">清空筛选</button>' : ""}
    `;

    if (!items.length) {
      cardListEl.innerHTML = `
        <div class="empty-state">
          <p>没有匹配的干货条目。</p>
          <button type="button" class="reset-btn" id="emptyResetBtn">重置筛选条件</button>
        </div>
      `;
      return;
    }

    cardListEl.innerHTML = items
      .map((it) => {
        const isFav = state.favs.has(it.id);
        const blocks = it.copyableBlocks || [];
        const hasMedia =
          (it.localImages && it.localImages.length > 0) ||
          (it.externalLinks && it.externalLinks.length > 0);
        const isTarget = state.targetItemId === it.id;

        const blocksHtml = blocks
          .map((b, idx) => {
            const key = `${it.id}_${idx}`;
            const curLang = getBlockLang(key);
            const isCopied = state.copiedKey === key;
            const txt = getBlockText(b, key);
            const label = state.langMode === "en" ? b.labelEn : b.labelZh;
            return `
              <div class="prompt-box">
                <div class="prompt-head">
                  <div class="prompt-label-wrap">
                    <span class="type-badge">${esc(b.type)}</span>
                    <span class="prompt-label">${esc(label)}</span>
                  </div>
                  <div class="prompt-actions">
                    ${b.contentZh ? `<button type="button" class="mini-lang-btn" data-toggle-blang="${esc(key)}">${curLang === "en" ? "中文" : "EN"}</button>` : ""}
                    <button type="button" class="copy-btn ${isCopied ? "copied" : ""}" data-copy-item="${esc(it.id)}" data-copy-idx="${idx}" data-copy-key="${esc(key)}">${isCopied ? "✓ 已复制" : `复制 ${curLang.toUpperCase()}`}</button>
                  </div>
                </div>
                <pre class="prompt-pre">${esc(txt)}</pre>
              </div>
            `;
          })
          .join("");

        const imgsHtml =
          it.localImages && it.localImages.length
            ? `<div class="img-grid">${it.localImages
                .map(
                  (rel, i) => `
                  <button type="button" class="img-thumb-btn" data-zoom="./data/${esc(rel)}" aria-label="放大查看配图 ${i + 1}">
                    <img src="./data/${esc(rel)}" alt="原帖配图 ${i + 1}" decoding="async" />
                  </button>`
                )
                .join("")}</div>`
            : "";

        return `
          <article class="card ${isTarget ? "is-target" : ""}" id="item-${esc(it.id)}">
            <div class="card-meta">
              <div class="card-meta-left">
                <span class="card-kicker">${esc(getCatName(it.categoryId))}</span>
                <span>· ${esc(it.date)}</span>
                <span>· ♥ ${it.metrics?.likes ?? 0}</span>
              </div>
              <div class="card-actions">
                <button type="button" class="icon-btn" data-fav="${esc(it.id)}" aria-pressed="${isFav}" aria-label="${isFav ? "取消收藏" : "收藏此条"}">
                  ${isFav ? "★" : "☆"}
                </button>
                <button type="button" class="icon-btn" data-share="${esc(it.id)}" aria-label="生成本条分享卡片">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
                </button>
              </div>
            </div>
            <h2 class="card-title">${esc(state.langMode === "en" ? it.titleEn : it.titleZh)}</h2>
            ${state.langMode === "bilingual" ? `<p class="card-title-en">${esc(it.titleEn)}</p>` : ""}
            <div class="scenario-box">
              <strong>${state.langMode === "en" ? "When to use: " : "适用场景："}</strong>${esc(state.langMode === "en" ? it.scenarioEn : it.scenarioZh)}
            </div>
            ${state.langMode !== "en" ? `<p class="summary-zh">${esc(it.summaryZh)}</p>` : ""}
            ${state.langMode !== "zh" ? `<p class="summary-en">${esc(it.summaryEn)}</p>` : ""}
            ${blocksHtml}
            <details class="native-disclosure" ${isTarget ? "open" : ""}>
              <summary>查看双语原帖全文${hasMedia ? " & 图解出处" : ""}</summary>
              <div class="disclosure-body">
                ${
                  state.langMode !== "en"
                    ? `<div class="text-block"><span class="text-tag">中文译文</span>\n${esc(it.translatedTextZh)}</div>`
                    : ""
                }
                ${
                  state.langMode !== "zh"
                    ? `<div class="text-block"><span class="text-tag">ORIGINAL ENGLISH</span>\n${esc(it.originalTextEn)}</div>`
                    : ""
                }
                ${imgsHtml}
                <div class="links-row">
                  <a class="ext-link" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">↗ 原帖出处</a>
                  ${(it.externalLinks || [])
                    .map(
                      (l) =>
                        `<a class="ext-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">↗ ${esc(l.label)}</a>`
                    )
                    .join("")}
                </div>
              </div>
            </details>
          </article>
        `;
      })
      .join("");
  }

  function render() {
    renderControls();
    const items = getFilteredItems();
    renderCards(items);
  }

  function resetAllFilters() {
    state.category = "all";
    state.query = "";
    state.onlyPrompt = false;
    state.onlyFavs = false;
    searchInput.value = "";
    render();
  }

  function handleDeepLink() {
    const hash = window.location.hash || "";
    if (!hash.startsWith("#item-")) return;
    const id = hash.slice("#item-".length);
    const exists = DATA.items.some((x) => x.id === id);
    if (!exists) return;
    resetAllFilters();
    state.targetItemId = id;
    render();
    requestAnimationFrame(() => {
      const el = document.getElementById("item-" + id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  /* ================= SHARE CARD RENDERER (hn-share-card) ================= */
  function wrapLines(ctx, text, maxWidth, maxLines) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    const tokens =
      typeof Intl !== "undefined" && Intl.Segmenter
        ? [...new Intl.Segmenter("zh-CN", { granularity: "word" }).segment(clean)].map((s) => s.segment)
        : [...clean];
    const lines = [];
    let cur = "";
    const noStart = /^[，。！？；：、,.!?;:)\]）】」》]/;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const next = cur + tok;
      if (ctx.measureText(next).width <= maxWidth || cur === "") {
        cur = next;
      } else if (noStart.test(tok) && ctx.measureText(cur + tok).width <= maxWidth + 22) {
        cur += tok;
      } else {
        lines.push(cur.trimEnd());
        cur = tok.trimStart();
        if (lines.length === maxLines - 1) {
          // Last line with ellipsis if remaining text overflows
          let rest = cur + tokens.slice(i + 1).join("");
          if (ctx.measureText(rest).width > maxWidth) {
            while (rest.length > 1 && ctx.measureText(rest + "…").width > maxWidth) {
              rest = rest.slice(0, -1);
            }
            lines.push(rest.trimEnd() + "…");
          } else if (rest.trim()) {
            lines.push(rest.trim());
          }
          return lines;
        }
      }
    }
    if (cur.trim()) lines.push(cur.trim());
    return lines.slice(0, maxLines);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.closePath();
  }

  function buildSharePayload(scope, item) {
    const originUrl = window.location.protocol.startsWith("http")
      ? window.location.href.split("#")[0]
      : CANONICAL_ORIGIN;
    if (scope === "result" && item) {
      const firstPrompt = item.copyableBlocks?.[0]?.contentEn || "";
      const targetUrl = `${originUrl}#item-${item.id}`;
      return {
        scope: "result",
        resultId: item.id,
        fileName: `poteto-handbook-${item.id}.png`,
        kicker: getCatName(item.categoryId),
        title: item.titleZh,
        subtitle: item.titleEn,
        summary: item.summaryZh,
        snippetLabel: firstPrompt ? item.copyableBlocks[0].labelZh : "适用场景",
        snippetText: firstPrompt || item.scenarioZh,
        facts: [
          { label: "收录日期", value: item.date },
          { label: "可复制块", value: `${item.copyableBlocks?.length || 0} 段` },
          { label: "原帖点赞", value: String(item.metrics?.likes ?? 0) },
        ],
        url: targetUrl,
        qrUrl: `${originUrl}?utm_source=share_card&utm_medium=qr#item-${item.id}`,
      };
    }
    return {
      scope: "site",
      resultId: "site-overview",
      fileName: "poteto-handbook-card.png",
      kicker: "POTETO FIELD MANUAL · @poteto",
      title: "@poteto 程序员实战与 Prompt 手册",
      subtitle: "Lauren Tan (SpaceXSI · Grok @Bot & pstack) 干货精编",
      summary:
        "收录 26 篇 AI 工程实践与 33 段可一键复制英文原版 Prompt，涵盖高杠杆提词法、验证闭环、TLA+ 形式化建模与多 Bot 自动化流水线。",
      snippetLabel: "五大核心专题",
      snippetText:
        "01 高杠杆 Prompt · 02 验证闭环与 TLA+ · 03 pstack 工作流 · 04 Agent 工程实践 · 05 多 Bot 自动化",
      facts: [
        { label: "干货收录", value: `${DATA.meta.stats.curated} 篇` },
        { label: "可复制块", value: `${DATA.meta.stats.copyableBlocks} 段` },
        { label: "更新日期", value: DATA.meta.collectedAt },
      ],
      url: originUrl,
      qrUrl: `${originUrl}?utm_source=share_card&utm_medium=qr`,
    };
  }

  async function renderShareCard(payload) {
    shareStatusEl.textContent = "正在生成分享卡片…";
    shareDownloadBtn.disabled = true;
    shareNativeBtn.hidden = true;

    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    } catch {}

    const W = 1080;
    const PAD = 64;
    const INNER_W = W - PAD * 2;
    const ctx = shareCanvas.getContext("2d");

    // Pre-measure heights on a temporary sizing pass
    ctx.font = '700 50px "Songti SC", "Noto Serif SC", Georgia, serif';
    const titleLines = wrapLines(ctx, payload.title, INNER_W - 88, 3);
    ctx.font = '500 28px -apple-system, "PingFang SC", sans-serif';
    const subLines = wrapLines(ctx, payload.subtitle, INNER_W - 88, 2);
    ctx.font = '400 30px -apple-system, "PingFang SC", sans-serif';
    const sumLines = wrapLines(ctx, payload.summary, INNER_W - 88, 5);
    ctx.font = '400 25px ui-monospace, "SF Mono", Menlo, monospace';
    const snipLines = wrapLines(ctx, payload.snippetText, INNER_W - 140, 5);

    const cardTop = 56;
    const innerTopPad = 48;
    const x = PAD + 32;
    const boxW = INNER_W - 64;
    const snipBoxH = 84 + snipLines.length * 36 + 16;
    const factsH = 86;
    const qrSize = 172;

    // Compute exact height from actual y advances
    let calcY = cardTop + innerTopPad + 96;
    calcY += titleLines.length * 64 + subLines.length * 38 + 22 + 42;
    calcY += sumLines.length * 44 + 18;
    calcY += snipBoxH + 20;
    calcY += factsH + 34;
    const qrTop = calcY;
    const innerBottom = qrTop + qrSize + 44;
    const H = innerBottom + 56;

    shareCanvas.width = W;
    shareCanvas.height = H;

    // Warm paper outer background
    ctx.fillStyle = "#EFEAE0";
    ctx.fillRect(0, 0, W, H);

    // Inner editorial card
    ctx.fillStyle = "#FFFDF9";
    roundRect(ctx, PAD - 12, cardTop, INNER_W + 24, innerBottom - cardTop, 32);
    ctx.fill();
    ctx.strokeStyle = "#DED5C5";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top terracotta ribbon + brand mark
    let y = cardTop + innerTopPad;

    // Brand mark box
    ctx.fillStyle = "#C2410C";
    roundRect(ctx, x, y, 54, 54, 14);
    ctx.fill();
    ctx.fillStyle = "#FFFDF9";
    ctx.font = '700 28px ui-monospace, Menlo, monospace';
    ctx.fillText(">_", x + 10, y + 37);

    // Kicker + badge
    ctx.fillStyle = "#C2410C";
    ctx.font = '700 24px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(payload.kicker, x + 74, y + 36);

    y += 96;

    // Title
    ctx.fillStyle = "#1C1917";
    ctx.font = '700 50px "Songti SC", "Noto Serif SC", Georgia, serif';
    for (const line of titleLines) {
      ctx.fillText(line, x, y);
      y += 64;
    }

    // Subtitle
    ctx.fillStyle = "#57534E";
    ctx.font = '500 28px -apple-system, "PingFang SC", sans-serif';
    for (const line of subLines) {
      ctx.fillText(line, x, y);
      y += 38;
    }

    y += 22;
    ctx.strokeStyle = "#E4DDD0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(W - PAD - 32, y);
    ctx.stroke();
    y += 42;

    // Summary
    ctx.fillStyle = "#292524";
    ctx.font = '400 30px -apple-system, "PingFang SC", sans-serif';
    for (const line of sumLines) {
      ctx.fillText(line, x, y);
      y += 44;
    }

    y += 18;

    // Prompt / Highlights Box
    ctx.fillStyle = "#F3EFE6";
    roundRect(ctx, x, y, boxW, snipBoxH, 20);
    ctx.fill();
    ctx.strokeStyle = "#DFD7C8";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#C2410C";
    ctx.font = '700 22px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(payload.snippetLabel, x + 28, y + 42);

    ctx.fillStyle = "#1C1917";
    ctx.font = '400 25px ui-monospace, "SF Mono", Menlo, monospace';
    let sy = y + 84;
    for (const line of snipLines) {
      ctx.fillText(line, x + 28, sy);
      sy += 36;
    }

    y += snipBoxH + 20;

    // Facts strip
    const colW = boxW / payload.facts.length;
    payload.facts.forEach((f, idx) => {
      const fx = x + idx * colW;
      ctx.fillStyle = "#FAF7F0";
      roundRect(ctx, fx, y, colW - 14, factsH, 14);
      ctx.fill();
      ctx.strokeStyle = "#E4DDD0";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#57534E";
      ctx.font = '500 21px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(f.label, fx + 20, y + 34);

      ctx.fillStyle = "#1C1917";
      ctx.font = '700 28px ui-monospace, Menlo, sans-serif';
      ctx.fillText(f.value, fx + 20, y + 68);
    });

    y += factsH + 34;

    // Footer with local QR code
    const qrX = W - PAD - 32 - qrSize;
    const qrY = y;

    if (window.PotetoQRCode && typeof window.PotetoQRCode.toCanvas === "function") {
      const qrCanvas = document.createElement("canvas");
      await window.PotetoQRCode.toCanvas(qrCanvas, payload.qrUrl, {
        width: qrSize,
        margin: 1,
        color: { dark: "#1C1917", light: "#FFFDF9" },
      });
      ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
      ctx.strokeStyle = "#E4DDD0";
      ctx.lineWidth = 2;
      ctx.strokeRect(qrX, qrY, qrSize, qrSize);
    }

    ctx.fillStyle = "#1C1917";
    ctx.font = '700 28px "Songti SC", "Noto Serif SC", Georgia, serif';
    ctx.fillText("扫码直达手机端手册", x, y + 48);

    ctx.fillStyle = "#57534E";
    ctx.font = '400 23px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText("支持双语切换 · Prompt 一键复制 · 收藏检索", x, y + 88);

    ctx.fillStyle = "#C2410C";
    ctx.font = '600 20px ui-monospace, Menlo, monospace';
    const maxUrlW = qrX - x - 24;
    let shortUrl = payload.url;
    if (ctx.measureText(shortUrl).width > maxUrlW) {
      while (shortUrl.length > 10 && ctx.measureText(shortUrl + "…").width > maxUrlW) {
        shortUrl = shortUrl.slice(0, -1);
      }
      shortUrl += "…";
    }
    ctx.fillText(shortUrl, x, y + 132);

    // Test whether native file sharing is supported
    try {
      const blob = await new Promise((resolve) => shareCanvas.toBlob(resolve, "image/png"));
      if (blob && navigator.share && navigator.canShare) {
        const testFile = new File([blob], payload.fileName, { type: "image/png" });
        if (navigator.canShare({ files: [testFile] })) {
          shareNativeBtn.hidden = false;
        }
      }
    } catch {}

    shareDownloadBtn.disabled = false;
    shareStatusEl.textContent = "卡片已生成，可保存 PNG 或复制直达链接";
  }

  async function openShareCard(scope, item) {
    const payload = buildSharePayload(scope, item);
    state.sharePayload = payload;
    document.getElementById("shareDialogTitle").textContent =
      scope === "result" ? "分享条目卡片" : "分享手册总览卡片";
    if (!shareDialog.open) shareDialog.showModal();
    trackEvent("share_card_open", { scope, result_id: payload.resultId });
    try {
      await renderShareCard(payload);
    } catch {
      shareStatusEl.textContent = "卡片渲染失败，仍可点击下方复制直达链接";
      shareDownloadBtn.disabled = true;
    }
  }

  shareDownloadBtn.addEventListener("click", async () => {
    const payload = state.sharePayload;
    if (!payload) return;
    const blob = await new Promise((resolve) => shareCanvas.toBlob(resolve, "image/png"));
    if (!blob) {
      shareStatusEl.textContent = "导出图片失败，请尝试复制链接";
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = payload.fileName;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    shareStatusEl.textContent = "已开始下载 PNG 卡片";
    trackEvent("share_card_download", { scope: payload.scope, result_id: payload.resultId, format: "png" });
  });

  shareNativeBtn.addEventListener("click", async () => {
    const payload = state.sharePayload;
    if (!payload) return;
    const blob = await new Promise((resolve) => shareCanvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    const file = new File([blob], payload.fileName, { type: "image/png" });
    try {
      await navigator.share({
        title: payload.title,
        text: payload.summary,
        url: payload.url,
        files: [file],
      });
      shareStatusEl.textContent = "已完成系统分享";
      trackEvent("share_card_native", { scope: payload.scope, result_id: payload.resultId });
    } catch (err) {
      if (err && err.name === "AbortError") {
        shareStatusEl.textContent = "已取消系统分享，可改用下载 PNG 或复制链接";
      } else {
        shareStatusEl.textContent = "当前浏览器不支持图片系统分享，请使用下载或复制链接";
      }
    }
  });

  shareCopyBtn.addEventListener("click", async () => {
    const payload = state.sharePayload;
    if (!payload) return;
    const ok = await copyToClipboard(payload.url, "已复制直达链接");
    if (ok) {
      shareStatusEl.textContent = "链接已复制：" + payload.url;
      trackEvent("share_link_copy", { scope: payload.scope, result_id: payload.resultId });
    } else {
      shareStatusEl.textContent = "请手动复制：" + payload.url;
    }
  });

  /* ================= INTERACTIONS ================= */
  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    state.targetItemId = null;
    render();
  });

  document.getElementById("openSiteShareBtn").addEventListener("click", () => {
    openShareCard("site", null);
  });

  document.addEventListener("click", async (e) => {
    const catBtn = e.target.closest("[data-cat]");
    if (catBtn) {
      state.category = catBtn.dataset.cat;
      state.targetItemId = null;
      trackEvent("filter_category", { category: state.category });
      render();
      return;
    }
    if (e.target.closest("#promptFilterBtn")) {
      state.onlyPrompt = !state.onlyPrompt;
      render();
      return;
    }
    if (e.target.closest("#favFilterBtn")) {
      state.onlyFavs = !state.onlyFavs;
      render();
      return;
    }
    if (e.target.closest("#langCycleBtn")) {
      const order = ["bilingual", "zh", "en"];
      state.langMode = order[(order.indexOf(state.langMode) + 1) % order.length];
      render();
      return;
    }
    if (e.target.closest("#resetFiltersBtn") || e.target.closest("#emptyResetBtn")) {
      resetAllFilters();
      return;
    }
    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      const id = favBtn.dataset.fav;
      const added = !state.favs.has(id);
      if (added) {
        state.favs.add(id);
        showToast("已收藏到本地");
      } else {
        state.favs.delete(id);
        showToast("已取消收藏");
      }
      saveFavs(state.favs);
      trackEvent("toggle_favorite", { result_id: id, action: added ? "add" : "remove" });
      render();
      return;
    }
    const shareBtn = e.target.closest("[data-share]");
    if (shareBtn) {
      const id = shareBtn.dataset.share;
      const item = DATA.items.find((x) => x.id === id);
      if (item) openShareCard("result", item);
      return;
    }
    const toggleLang = e.target.closest("[data-toggle-blang]");
    if (toggleLang) {
      const key = toggleLang.dataset.toggleBlang;
      state.blockLang[key] = getBlockLang(key) === "en" ? "zh" : "en";
      render();
      return;
    }
    const copyBtn = e.target.closest("[data-copy-item]");
    if (copyBtn) {
      const itemId = copyBtn.dataset.copyItem;
      const idx = Number(copyBtn.dataset.copyIdx);
      const key = copyBtn.dataset.copyKey;
      const it = DATA.items.find((x) => x.id === itemId);
      const block = it?.copyableBlocks?.[idx];
      if (!block) return;
      const ok = await copyToClipboard(getBlockText(block, key), `已复制：${block.labelZh}`);
      if (ok) {
        trackEvent("copy_prompt", { result_id: itemId, block_type: block.type });
        state.copiedKey = key;
        render();
        setTimeout(() => {
          if (state.copiedKey === key) {
            state.copiedKey = null;
            render();
          }
        }, 1500);
      }
      return;
    }
    const zoomBtn = e.target.closest("[data-zoom]");
    if (zoomBtn) {
      imgDialogImg.src = zoomBtn.dataset.zoom;
      if (!imgDialog.open) imgDialog.showModal();
      return;
    }
  });

  document.getElementById("imgCloseBtn").addEventListener("click", () => imgDialog.close());
  document.getElementById("shareCloseBtn").addEventListener("click", () => shareDialog.close());

  for (const dlg of [imgDialog, shareDialog]) {
    dlg.addEventListener("close", () => {
      dlg.returnValue = "";
    });
  }

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener("pointerup", (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      backToTopBtn.hidden = window.scrollY < 480;
    },
    { passive: true }
  );

  backToTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  window.addEventListener("hashchange", handleDeepLink);

  render();
  handleDeepLink();
})();
