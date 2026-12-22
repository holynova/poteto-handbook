import {
  buildSharePayload,
  escapeHtml,
  filterItems,
  formatInlineProse,
  getBlockText,
  getCategoriesWithCounts,
  getCategoryLabel,
  pickActiveItem,
  stepItemId,
} from "./core.js";
import { copyToClipboard } from "./clipboard.js";
import { createShareController } from "./share-card.js";

(function bootstrap() {
  const DATA = window.POTETO_DATA;
  const noteListEl = document.getElementById("noteList");
  const noteArticleEl = document.getElementById("noteArticle");

  if (!DATA || !Array.isArray(DATA.items)) {
    noteListEl.innerHTML = '<div class="empty-state"><p>未能加载数据</p></div>';
    return;
  }

  const CANONICAL_ORIGIN = "https://tools.xiaosang.cc/poteto-handbook/";
  const FAV_KEY = "poteto_handbook_favs_v1";
  const THEME_KEY = "poteto_handbook_theme_v1";
  const LANG_KEY = "poteto_handbook_lang_v1";
  const MOBILE_MQ = window.matchMedia("(max-width: 859px)");

  const appShell = document.getElementById("appShell");
  const searchInput = document.getElementById("searchInput");
  const searchBox = searchInput.closest(".search-box");
  const searchClearBtn = document.getElementById("searchClearBtn");
  const promptFilterBtn = document.getElementById("promptFilterBtn");
  const favFilterBtn = document.getElementById("favFilterBtn");
  const favCountEl = document.getElementById("favCount");
  const catTabsEl = document.getElementById("catTabs");
  const themeBtn = document.getElementById("themeBtn");
  const backToListBtn = document.getElementById("backToListBtn");
  const detailMetaEl = document.getElementById("detailMeta");
  const detailScrollEl = document.getElementById("detailScroll");
  const langSegmentEl = document.getElementById("langSegment");
  const detailFavBtn = document.getElementById("detailFavBtn");
  const detailShareBtn = document.getElementById("detailShareBtn");
  const detailSourceLink = document.getElementById("detailSourceLink");
  const imgDialog = document.getElementById("imgDialog");
  const imgDialogSlot = document.getElementById("imgDialogSlot");
  const shareDialog = document.getElementById("shareDialog");
  const toastEl = document.getElementById("toast");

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

  function loadLangMode() {
    try {
      const v = localStorage.getItem(LANG_KEY);
      return v === "zh" || v === "en" || v === "bilingual" ? v : "bilingual";
    } catch {
      return "bilingual";
    }
  }

  function trackEvent(name, props) {
    try {
      if (window.umami?.track) window.umami.track(name, props);
    } catch {}
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1700);
  }

  const state = {
    category: "all",
    query: "",
    onlyPrompt: false,
    onlyFavs: false,
    langMode: loadLangMode(),
    favs: loadFavs(),
    blockLang: {},
    activeId: null,
    mobileView: "list",
  };

  function getFiltered() {
    return filterItems(DATA.items, {
      category: state.category,
      query: state.query,
      onlyPrompt: state.onlyPrompt,
      onlyFavs: state.onlyFavs,
      favIds: state.favs,
    });
  }

  function setMobileView(view) {
    state.mobileView = view;
    appShell.dataset.view = view;
  }

  function setHashSilently(id) {
    const nextHash = id ? `#item-${id}` : "";
    if (window.location.hash === nextHash) return;
    const base = window.location.pathname + window.location.search;
    window.history.replaceState(null, "", base + nextHash);
  }

  function renderControls() {
    searchBox.classList.toggle("has-value", state.query.length > 0);
    searchClearBtn.hidden = state.query.length === 0;

    promptFilterBtn.setAttribute("aria-pressed", String(state.onlyPrompt));
    favFilterBtn.setAttribute("aria-pressed", String(state.onlyFavs));
    favCountEl.textContent = String(state.favs.size);
    favCountEl.hidden = state.favs.size === 0;

    for (const btn of langSegmentEl.querySelectorAll("[data-lang]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === state.langMode));
    }

    const cats = getCategoriesWithCounts(DATA.meta, DATA.items, state.langMode);
    catTabsEl.innerHTML = cats
      .map(
        (c) =>
          `<button type="button" class="cat-tab" role="tab" data-cat="${escapeHtml(c.id)}" aria-selected="${state.category === c.id}">${escapeHtml(c.label)}</button>`
      )
      .join("");
  }

  function renderList(items) {
    if (!items.length) {
      noteListEl.innerHTML = `
        <div class="empty-state">
          <p>${state.onlyFavs && state.favs.size === 0 ? "暂无收藏" : "无匹配结果"}</p>
          <button type="button" class="btn-secondary" id="resetFiltersBtn">重置筛选</button>
        </div>
      `;
      return;
    }

    noteListEl.innerHTML = items
      .map((item) => {
        const isActive = item.id === state.activeId;
        const isFav = state.favs.has(item.id);
        const title = state.langMode === "en" ? item.titleEn : item.titleZh;
        const preview = state.langMode === "en" ? item.scenarioEn : item.scenarioZh;
        return `
          <button
            type="button"
            class="note-row ${isActive ? "is-active" : ""}"
            role="option"
            aria-selected="${isActive}"
            data-item-id="${escapeHtml(item.id)}"
          >
            <div class="note-row-top">
              <span class="note-row-title">${escapeHtml(title)}</span>
              <span class="note-row-star" ${isFav ? "" : "hidden"} aria-hidden="true">★</span>
            </div>
            <div class="note-row-preview">${escapeHtml(preview)}</div>
          </button>
        `;
      })
      .join("");
  }

  function updateToolbarForItem(item) {
    if (!item) {
      detailMetaEl.textContent = "";
      detailFavBtn.hidden = true;
      detailShareBtn.hidden = true;
      detailSourceLink.hidden = true;
      return;
    }
    const catName = getCategoryLabel(DATA.meta, item.categoryId, state.langMode, false);
    detailMetaEl.textContent = `${catName} · ${item.date}`;
    detailFavBtn.hidden = false;
    detailShareBtn.hidden = false;
    detailSourceLink.hidden = false;

    const isFav = state.favs.has(item.id);
    detailFavBtn.setAttribute("aria-pressed", String(isFav));
    detailFavBtn.setAttribute("aria-label", isFav ? "取消收藏" : "收藏");
    const poly = detailFavBtn.querySelector("polygon");
    if (poly) poly.setAttribute("fill", isFav ? "currentColor" : "none");
    detailSourceLink.href = item.url;
  }

  function renderDetail(item) {
    updateToolbarForItem(item);
    if (!item) {
      noteArticleEl.innerHTML = `<div class="empty-state"><p>没有可显示的笔记</p></div>`;
      return;
    }

    const title = state.langMode === "en" ? item.titleEn : item.titleZh;
    const subtitleHtml =
      state.langMode === "bilingual"
        ? `<p class="note-subtitle">${escapeHtml(item.titleEn)}</p>`
        : "";

    const proseParts = [];
    if (state.langMode !== "en") {
      proseParts.push(`<p>${formatInlineProse(item.summaryZh)}</p>`);
    }
    if (state.langMode !== "zh") {
      proseParts.push(
        `<p class="${state.langMode === "bilingual" ? "prose-secondary" : ""}">${formatInlineProse(item.summaryEn)}</p>`
      );
    }

    const blocks = item.copyableBlocks || [];
    const blocksHtml = blocks.length
      ? `<section class="blocks-section" aria-label="可复制指令">
          ${blocks
            .map((block, idx) => {
              const key = `${item.id}_${idx}`;
              const curLang =
                state.blockLang[key] || (state.langMode === "zh" && block.contentZh ? "zh" : "en");
              const label = state.langMode === "en" ? block.labelEn : block.labelZh;
              const content = getBlockText(block, curLang);
              return `
                <div class="prompt-block" data-block-key="${escapeHtml(key)}">
                  <div class="prompt-head">
                    <span class="prompt-title">${escapeHtml(label)}</span>
                    <div class="prompt-actions">
                      ${
                        block.contentZh
                          ? `<button type="button" class="mini-toggle" data-toggle-blang="${escapeHtml(key)}" data-item-id="${escapeHtml(item.id)}" data-idx="${idx}">${curLang === "en" ? "中文" : "EN"}</button>`
                          : ""
                      }
                      <button type="button" class="copy-btn" data-copy-item="${escapeHtml(item.id)}" data-copy-idx="${idx}">复制</button>
                    </div>
                  </div>
                  <pre class="prompt-pre"><code>${escapeHtml(content)}</code></pre>
                </div>
              `;
            })
            .join("")}
        </section>`
      : "";

    const mediaHtml =
      item.localImages?.length
        ? `<div class="media-grid">
            ${item.localImages
              .map(
                (rel, idx) => `
                  <button type="button" class="media-thumb" data-zoom="./data/${escapeHtml(rel)}" aria-label="放大查看原图 ${idx + 1}">
                    <img src="./data/${escapeHtml(rel)}" alt="${escapeHtml(title)} 配图 ${idx + 1}" loading="lazy" decoding="async" />
                  </button>
                `
              )
              .join("")}
          </div>`
        : "";

    const linksHtml =
      item.externalLinks?.length
        ? `<div class="ref-links">
            ${item.externalLinks
              .map(
                (l) =>
                  `<a class="ref-link" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)} ↗</a>`
              )
              .join("")}
          </div>`
        : "";

    const originalParts = [];
    if (state.langMode !== "en") {
      originalParts.push(`<div class="original-block">${escapeHtml(item.translatedTextZh)}</div>`);
    }
    if (state.langMode !== "zh") {
      originalParts.push(`<div class="original-block">${escapeHtml(item.originalTextEn)}</div>`);
    }

    noteArticleEl.innerHTML = `
      <h1 class="note-title">${escapeHtml(title)}</h1>
      ${subtitleHtml}
      <div class="note-prose">${proseParts.join("")}</div>
      ${blocksHtml}
      ${mediaHtml}
      ${linksHtml}
      <details class="original-disclosure">
        <summary>原帖全文</summary>
        <div class="original-body">${originalParts.join("")}</div>
      </details>
    `;
  }

  function syncActiveRowHighlight() {
    for (const row of noteListEl.querySelectorAll(".note-row")) {
      const match = row.dataset.itemId === state.activeId;
      row.classList.toggle("is-active", match);
      row.setAttribute("aria-selected", String(match));
      if (match) row.scrollIntoView({ block: "nearest" });
    }
  }

  function renderAll({ resetScroll = false } = {}) {
    const filtered = getFiltered();
    const active = pickActiveItem(filtered, state.activeId);
    state.activeId = active ? active.id : null;
    renderControls();
    renderList(filtered);
    renderDetail(active);
    if (resetScroll) detailScrollEl.scrollTop = 0;
  }

  function selectItem(id, { pushMobileHistory = true, focusScroll = true } = {}) {
    const item = DATA.items.find((x) => x.id === id);
    if (!item) return;
    state.activeId = id;
    syncActiveRowHighlight();
    renderDetail(item);
    if (focusScroll) detailScrollEl.scrollTop = 0;

    if (MOBILE_MQ.matches) {
      setMobileView("detail");
      if (pushMobileHistory) {
        const base = window.location.pathname + window.location.search;
        window.history.pushState({ mobileDetail: true, id }, "", `${base}#item-${id}`);
      }
    } else {
      setHashSilently(id);
    }
  }

  function applyHashOrInitial() {
    const hash = window.location.hash || "";
    if (hash.startsWith("#item-")) {
      const targetId = hash.slice("#item-".length);
      if (DATA.items.some((x) => x.id === targetId)) {
        state.category = "all";
        state.query = "";
        state.onlyPrompt = false;
        state.onlyFavs = false;
        searchInput.value = "";
        state.activeId = targetId;
        setMobileView("detail");
        renderAll({ resetScroll: true });
        requestAnimationFrame(() => syncActiveRowHighlight());
        return;
      }
    }
    setMobileView("list");
    renderAll({ resetScroll: true });
  }

  const share = createShareController({
    dialog: shareDialog,
    titleEl: document.getElementById("shareDialogTitle"),
    canvas: document.getElementById("shareCanvas"),
    statusEl: document.getElementById("shareStatus"),
    downloadBtn: document.getElementById("shareDownloadBtn"),
    nativeBtn: document.getElementById("shareNativeBtn"),
    copyBtn: document.getElementById("shareCopyBtn"),
    closeBtn: document.getElementById("shareCloseBtn"),
    trackEvent,
    showToast,
  });

  /* ================= EVENTS ================= */
  themeBtn.addEventListener("click", () => {
    const rootEl = document.documentElement;
    const current = rootEl.dataset.theme === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";
    rootEl.classList.add("theme-switching");
    rootEl.dataset.theme = next;
    void rootEl.offsetHeight;
    rootEl.classList.remove("theme-switching");
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
  });

  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    renderAll({ resetScroll: true });
  });

  searchClearBtn.addEventListener("click", () => {
    state.query = "";
    searchInput.value = "";
    searchInput.focus();
    renderAll({ resetScroll: true });
  });

  promptFilterBtn.addEventListener("click", () => {
    state.onlyPrompt = !state.onlyPrompt;
    renderAll({ resetScroll: true });
  });

  favFilterBtn.addEventListener("click", () => {
    state.onlyFavs = !state.onlyFavs;
    renderAll({ resetScroll: true });
  });

  catTabsEl.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-cat]");
    if (!tab) return;
    state.category = tab.dataset.cat;
    trackEvent("filter_category", { category: state.category });
    renderAll({ resetScroll: true });
  });

  langSegmentEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lang]");
    if (!btn) return;
    const next = btn.dataset.lang;
    if (next === state.langMode) return;
    state.langMode = next;
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {}
    renderAll();
  });

  noteListEl.addEventListener("click", (e) => {
    if (e.target.closest("#resetFiltersBtn")) {
      state.category = "all";
      state.query = "";
      state.onlyPrompt = false;
      state.onlyFavs = false;
      searchInput.value = "";
      renderAll({ resetScroll: true });
      return;
    }
    const row = e.target.closest("[data-item-id]");
    if (row) selectItem(row.dataset.itemId);
  });

  backToListBtn.addEventListener("click", () => {
    if (window.history.state?.mobileDetail) {
      window.history.back();
      return;
    }
    setMobileView("list");
    setHashSilently(null);
  });

  detailFavBtn.addEventListener("click", () => {
    if (!state.activeId) return;
    const id = state.activeId;
    const added = !state.favs.has(id);
    if (added) {
      state.favs.add(id);
      showToast("已收藏");
    } else {
      state.favs.delete(id);
      showToast("已取消收藏");
    }
    saveFavs(state.favs);
    trackEvent("toggle_favorite", { result_id: id, action: added ? "add" : "remove" });

    if (state.onlyFavs) {
      renderAll();
      return;
    }
    favCountEl.textContent = String(state.favs.size);
    favCountEl.hidden = state.favs.size === 0;
    const activeItem = DATA.items.find((x) => x.id === id);
    updateToolbarForItem(activeItem);
    const rowStar = noteListEl.querySelector(`.note-row[data-item-id="${CSS.escape(id)}"] .note-row-star`);
    if (rowStar) rowStar.hidden = !added;
  });

  document.getElementById("openSiteShareBtn").addEventListener("click", () => {
    share.open(buildSharePayload("site", null, DATA.meta, window.location.href, CANONICAL_ORIGIN));
  });

  detailShareBtn.addEventListener("click", () => {
    const item = DATA.items.find((x) => x.id === state.activeId);
    if (!item) return;
    share.open(buildSharePayload("result", item, DATA.meta, window.location.href, CANONICAL_ORIGIN));
  });

  noteArticleEl.addEventListener("click", async (e) => {
    const toggleBtn = e.target.closest("[data-toggle-blang]");
    if (toggleBtn) {
      const key = toggleBtn.dataset.toggleBlang;
      const itemId = toggleBtn.dataset.itemId;
      const idx = Number(toggleBtn.dataset.idx);
      const item = DATA.items.find((x) => x.id === itemId);
      const block = item?.copyableBlocks?.[idx];
      if (!block) return;
      const cur = state.blockLang[key] || (state.langMode === "zh" && block.contentZh ? "zh" : "en");
      const next = cur === "en" ? "zh" : "en";
      state.blockLang[key] = next;
      const blockEl = toggleBtn.closest(".prompt-block");
      const codeEl = blockEl?.querySelector("code");
      if (codeEl) codeEl.textContent = getBlockText(block, next);
      toggleBtn.textContent = next === "en" ? "中文" : "EN";
      return;
    }

    const copyBtn = e.target.closest("[data-copy-item]");
    if (copyBtn) {
      const itemId = copyBtn.dataset.copyItem;
      const idx = Number(copyBtn.dataset.copyIdx);
      const item = DATA.items.find((x) => x.id === itemId);
      const block = item?.copyableBlocks?.[idx];
      if (!block) return;
      const key = `${itemId}_${idx}`;
      const curLang =
        state.blockLang[key] || (state.langMode === "zh" && block.contentZh ? "zh" : "en");
      const ok = await copyToClipboard(getBlockText(block, curLang));
      showToast(ok ? "已复制" : "复制失败");
      if (ok) {
        trackEvent("copy_prompt", { result_id: itemId, block_type: block.type });
        copyBtn.textContent = "✓ 已复制";
        copyBtn.classList.add("is-copied");
        window.setTimeout(() => {
          copyBtn.textContent = "复制";
          copyBtn.classList.remove("is-copied");
        }, 1400);
      }
      return;
    }

    const zoomBtn = e.target.closest("[data-zoom]");
    if (zoomBtn) {
      imgDialogSlot.innerHTML = "";
      const img = document.createElement("img");
      img.src = zoomBtn.dataset.zoom;
      img.alt = "原帖图表";
      imgDialogSlot.append(img);
      if (!imgDialog.open) imgDialog.showModal();
    }
  });

  document.getElementById("imgCloseBtn").addEventListener("click", () => imgDialog.close());

  imgDialog.addEventListener("close", () => {
    imgDialog.returnValue = "";
    imgDialogSlot.innerHTML = "";
  });

  shareDialog.addEventListener("close", () => {
    shareDialog.returnValue = "";
  });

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

  document.addEventListener("keydown", (e) => {
    if (imgDialog.open || shareDialog.open) return;

    const activeEl = document.activeElement;
    const isInput =
      activeEl &&
      (activeEl.tagName === "INPUT" ||
        activeEl.tagName === "TEXTAREA" ||
        activeEl.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (MOBILE_MQ.matches && state.mobileView === "detail") setMobileView("list");
      searchInput.focus();
      searchInput.select();
      return;
    }

    if (e.key === "/" && !isInput) {
      e.preventDefault();
      if (MOBILE_MQ.matches && state.mobileView === "detail") setMobileView("list");
      searchInput.focus();
      return;
    }

    if (e.key === "Escape") {
      if (activeEl === searchInput && state.query) {
        e.preventDefault();
        state.query = "";
        searchInput.value = "";
        renderAll({ resetScroll: true });
        return;
      }
      if (MOBILE_MQ.matches && state.mobileView === "detail") {
        e.preventDefault();
        backToListBtn.click();
      }
      return;
    }

    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && (!isInput || activeEl === searchInput)) {
      if (MOBILE_MQ.matches && state.mobileView === "detail") return;
      const filtered = getFiltered();
      const nextId = stepItemId(filtered, state.activeId, e.key === "ArrowDown" ? 1 : -1);
      if (nextId && nextId !== state.activeId) {
        e.preventDefault();
        state.activeId = nextId;
        syncActiveRowHighlight();
        const nextItem = filtered.find((x) => x.id === nextId);
        renderDetail(nextItem);
        detailScrollEl.scrollTop = 0;
        if (!MOBILE_MQ.matches) setHashSilently(nextId);
      }
    }
  });

  window.addEventListener("popstate", () => {
    const hash = window.location.hash || "";
    if (hash.startsWith("#item-")) {
      const targetId = hash.slice("#item-".length);
      if (DATA.items.some((x) => x.id === targetId)) {
        selectItem(targetId, { pushMobileHistory: false });
        return;
      }
    }
    if (MOBILE_MQ.matches) {
      setMobileView("list");
    }
  });

  applyHashOrInitial();
})();
