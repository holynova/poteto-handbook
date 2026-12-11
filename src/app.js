(function () {
  const DATA = window.POTETO_DATA;
  if (!DATA || !Array.isArray(DATA.items)) {
    document.getElementById("cardList").innerHTML =
      '<div class="empty-state">未能加载干货数据，请检查 data/data-bundle.js。</div>';
    return;
  }

  const FAV_KEY = "poteto_handbook_favs_v1";
  const LANG_LABELS = { bilingual: "双语", zh: "中文", en: "EN" };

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
                <button type="button" class="icon-btn" data-share="${esc(it.id)}" aria-label="复制本条直达链接">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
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

  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    state.targetItemId = null;
    render();
  });

  document.addEventListener("click", async (e) => {
    const catBtn = e.target.closest("[data-cat]");
    if (catBtn) {
      state.category = catBtn.dataset.cat;
      state.targetItemId = null;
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
      if (state.favs.has(id)) {
        state.favs.delete(id);
        showToast("已取消收藏");
      } else {
        state.favs.add(id);
        showToast("已收藏到本地");
      }
      saveFavs(state.favs);
      render();
      return;
    }
    const shareBtn = e.target.closest("[data-share]");
    if (shareBtn) {
      const id = shareBtn.dataset.share;
      const base = window.location.href.split("#")[0];
      const url = `${base}#item-${id}`;
      await copyToClipboard(url, "已复制条目直达链接");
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
  imgDialog.addEventListener("close", () => {
    imgDialog.returnValue = "";
  });

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    imgDialog.addEventListener("pointerdown", (e) => {
      pressedOutside = outside(e, imgDialog);
    });
    imgDialog.addEventListener("pointerup", (e) => {
      if (pressedOutside && outside(e, imgDialog)) imgDialog.close();
    });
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
