import { copyToClipboard } from "./clipboard.js";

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
        let rest = cur + tokens.slice(i + 1).join("");
        if (ctx.measureText(rest).width > maxWidth) {
          while (rest.length > 1 && ctx.measureText(`${rest}…`).width > maxWidth) {
            rest = rest.slice(0, -1);
          }
          lines.push(`${rest.trimEnd()}…`);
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

export function createShareController({
  dialog,
  titleEl,
  canvas,
  statusEl,
  downloadBtn,
  nativeBtn,
  copyBtn,
  closeBtn,
  trackEvent,
  showToast,
}) {
  let activePayload = null;

  async function renderCanvas(payload) {
    statusEl.textContent = "生成中…";
    downloadBtn.disabled = true;
    nativeBtn.hidden = true;

    try {
      if (document.fonts?.ready) await document.fonts.ready;
    } catch {}

    const W = 1080;
    const PAD = 60;
    const INNER_W = W - PAD * 2;
    const ctx = canvas.getContext("2d");

    ctx.font = '700 46px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    const titleLines = wrapLines(ctx, payload.title, INNER_W - 88, 3);
    ctx.font = '500 26px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    const subLines = wrapLines(ctx, payload.subtitle, INNER_W - 88, 2);
    ctx.font = '400 29px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    const sumLines = wrapLines(ctx, payload.summary, INNER_W - 88, 5);
    ctx.font = '400 24px ui-monospace, "SF Mono", Menlo, monospace';
    const snipLines = wrapLines(ctx, payload.snippetText, INNER_W - 140, 5);

    const cardTop = 52;
    const innerTopPad = 48;
    const x = PAD + 32;
    const boxW = INNER_W - 64;
    const snipBoxH = 82 + snipLines.length * 36 + 18;
    const factsH = 84;
    const qrSize = 168;

    let calcY = cardTop + innerTopPad + 104;
    calcY += titleLines.length * 60 + subLines.length * 36 + 22 + 40;
    calcY += sumLines.length * 42 + 20;
    calcY += snipBoxH + 20;
    calcY += factsH + 34;
    const qrTop = calcY;
    const innerBottom = qrTop + qrSize + 44;
    const H = innerBottom + 52;

    canvas.width = W;
    canvas.height = H;

    // Clean neutral Linear/Apple Notes outer frame
    ctx.fillStyle = "#F3F4F6";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#FFFFFF";
    roundRect(ctx, PAD - 12, cardTop, INNER_W + 24, innerBottom - cardTop, 28);
    ctx.fill();
    ctx.strokeStyle = "#E5E7EB";
    ctx.lineWidth = 2;
    ctx.stroke();

    let y = cardTop + innerTopPad;

    // Minimal dark brand mark
    ctx.fillStyle = "#111318";
    roundRect(ctx, x, y, 50, 50, 12);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 24px ui-monospace, Menlo, monospace';
    ctx.fillText(">_", x + 10, y + 34);

    ctx.fillStyle = "#4F46E5";
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(payload.kicker, x + 68, y + 34);

    y += 104;

    ctx.fillStyle = "#111318";
    ctx.font = '700 46px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    for (const line of titleLines) {
      ctx.fillText(line, x, y);
      y += 60;
    }

    ctx.fillStyle = "#6B7280";
    ctx.font = '500 26px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    for (const line of subLines) {
      ctx.fillText(line, x, y);
      y += 36;
    }

    y += 22;
    ctx.strokeStyle = "#E5E7EB";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(W - PAD - 32, y);
    ctx.stroke();
    y += 40;

    ctx.fillStyle = "#374151";
    ctx.font = '400 29px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    for (const line of sumLines) {
      ctx.fillText(line, x, y);
      y += 42;
    }

    y += 20;

    ctx.fillStyle = "#F8F9FB";
    roundRect(ctx, x, y, boxW, snipBoxH, 16);
    ctx.fill();
    ctx.strokeStyle = "#E5E7EB";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#4F46E5";
    ctx.font = '600 21px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(payload.snippetLabel, x + 28, y + 40);

    ctx.fillStyle = "#111318";
    ctx.font = '400 24px ui-monospace, "SF Mono", Menlo, monospace';
    let sy = y + 82;
    for (const line of snipLines) {
      ctx.fillText(line, x + 28, sy);
      sy += 36;
    }

    y += snipBoxH + 20;

    const colW = boxW / payload.facts.length;
    payload.facts.forEach((f, idx) => {
      const fx = x + idx * colW;
      ctx.fillStyle = "#F9FAFB";
      roundRect(ctx, fx, y, colW - 14, factsH, 12);
      ctx.fill();
      ctx.strokeStyle = "#E5E7EB";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#6B7280";
      ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(f.label, fx + 20, y + 32);

      ctx.fillStyle = "#111318";
      ctx.font = '600 26px ui-monospace, Menlo, sans-serif';
      ctx.fillText(f.value, fx + 20, y + 66);
    });

    y += factsH + 34;

    const qrX = W - PAD - 32 - qrSize;
    const qrY = y;

    if (window.PotetoQRCode?.toCanvas) {
      const qrCanvas = document.createElement("canvas");
      await window.PotetoQRCode.toCanvas(qrCanvas, payload.qrUrl, {
        width: qrSize,
        margin: 1,
        color: { dark: "#111318", light: "#FFFFFF" },
      });
      ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
      ctx.strokeStyle = "#E5E7EB";
      ctx.lineWidth = 2;
      ctx.strokeRect(qrX, qrY, qrSize, qrSize);
    }

    ctx.fillStyle = "#111318";
    ctx.font = '600 28px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText("Poteto 手册", x, y + 62);

    ctx.fillStyle = "#4F46E5";
    ctx.font = '500 21px ui-monospace, Menlo, monospace';
    const maxUrlW = qrX - x - 24;
    let shortUrl = payload.url;
    if (ctx.measureText(shortUrl).width > maxUrlW) {
      while (shortUrl.length > 10 && ctx.measureText(`${shortUrl}…`).width > maxUrlW) {
        shortUrl = shortUrl.slice(0, -1);
      }
      shortUrl += "…";
    }
    ctx.fillText(shortUrl, x, y + 106);

    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (blob && navigator.share && navigator.canShare) {
        const testFile = new File([blob], payload.fileName, { type: "image/png" });
        if (navigator.canShare({ files: [testFile] })) nativeBtn.hidden = false;
      }
    } catch {}

    downloadBtn.disabled = false;
    statusEl.textContent = "";
  }

  downloadBtn.addEventListener("click", async () => {
    if (!activePayload) return;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) {
      statusEl.textContent = "导出失败";
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activePayload.fileName;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    statusEl.textContent = "已下载 PNG";
    trackEvent("share_card_download", {
      scope: activePayload.scope,
      result_id: activePayload.resultId,
      format: "png",
    });
  });

  nativeBtn.addEventListener("click", async () => {
    if (!activePayload) return;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    const file = new File([blob], activePayload.fileName, { type: "image/png" });
    try {
      await navigator.share({
        title: activePayload.title,
        text: activePayload.summary,
        url: activePayload.url,
        files: [file],
      });
      trackEvent("share_card_native", {
        scope: activePayload.scope,
        result_id: activePayload.resultId,
      });
    } catch (err) {
      if (err?.name !== "AbortError") {
        statusEl.textContent = "不支持系统图片分享，可下载 PNG";
      }
    }
  });

  copyBtn.addEventListener("click", async () => {
    if (!activePayload) return;
    const ok = await copyToClipboard(activePayload.url);
    showToast(ok ? "已复制链接" : "复制失败");
    if (ok) {
      statusEl.textContent = "已复制链接";
      trackEvent("share_link_copy", {
        scope: activePayload.scope,
        result_id: activePayload.resultId,
      });
    }
  });

  closeBtn.addEventListener("click", () => dialog.close());

  return {
    async open(payload) {
      activePayload = payload;
      titleEl.textContent = payload.scope === "result" ? "分享笔记" : "分享手册";
      if (!dialog.open) dialog.showModal();
      trackEvent("share_card_open", { scope: payload.scope, result_id: payload.resultId });
      try {
        await renderCanvas(payload);
      } catch {
        statusEl.textContent = "渲染失败，可直接复制链接";
        downloadBtn.disabled = true;
      }
    },
  };
}
