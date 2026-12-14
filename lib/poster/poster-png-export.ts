import QRCode from "qrcode";
import { PosterConfig } from "./poster-types";
import { toPdfSafeText } from "./poster-pdf-export";

/**
 * Generates a crisp 2400x2400 square PNG preview directly on HTML5 Canvas
 * so Tailwind v4 color tokens and cross-origin issues never corrupt exports.
 */
export async function generateResearchPosterPngBlob(config: PosterConfig): Promise<Blob> {
  const SIZE = 2400;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable in this browser.");
  }

  const { palette, header, sections } = config;

  // 1:1 Background
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const margin = 72;
  const cornerSafe = 144;

  // 4-Corner Hole Safe Zones
  if (config.showCornerSafeZones) {
    ctx.save();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    const corners = [
      [20, 20],
      [SIZE - cornerSafe + 20, 20],
      [20, SIZE - cornerSafe + 20],
      [SIZE - cornerSafe + 20, SIZE - cornerSafe + 20],
    ];
    for (const [cx, cy] of corners) {
      ctx.strokeRect(cx, cy, cornerSafe - 40, cornerSafe - 40);
    }
    ctx.restore();
  }

  // Header Banner
  const headerX = cornerSafe + 10;
  const headerY = margin;
  const headerW = SIZE - (cornerSafe + 10) * 2;
  const headerH = 195;

  ctx.fillStyle = palette.primary;
  ctx.fillRect(headerX, headerY, headerW, headerH);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(headerX, headerY + headerH - 8, headerW, 8);

  ctx.fillStyle = "#FDE68A";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("SHODHVEDH 2026-27  |  RESEARCH POSTER", headerX + 32, headerY + 36);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText(header.projectTitle, headerX + 32, headerY + 90);

  ctx.fillStyle = "#E2ECE5";
  ctx.font = "22px sans-serif";
  ctx.fillText(header.subtitle, headerX + 32, headerY + 126);

  const codeDisplay = header.codeNumber.trim()
    ? `Code No.: ${header.codeNumber.trim()}`
    : "Code No.: [ __________ ]";
  ctx.fillStyle = "#FEF3C7";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText(`${header.category}   |   ${header.level}   |   ${codeDisplay}`, headerX + 32, headerY + 166);

  // QR Code
  const qr = QRCode.create(header.liveUrl || "https://kisan-market-ai.vercel.app", {
    errorCorrectionLevel: "M",
  });
  const qrSize = 136;
  const qrX = headerX + headerW - qrSize - 28;
  const qrY = headerY + 20;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12);
  const cell = qrSize / qr.modules.size;
  ctx.fillStyle = palette.primary;
  for (let r = 0; r < qr.modules.size; r++) {
    for (let c = 0; c < qr.modules.size; c++) {
      if (qr.modules.get(r, c)) {
        ctx.fillRect(qrX + c * cell, qrY + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }

  // Three columns
  const gridTop = headerY + headerH + 24;
  const gridBottom = SIZE - margin - 74;
  const colGap = 24;
  const colW = (SIZE - margin * 2 - colGap * 2) / 3;

  const drawWrapped = (
    text: string,
    x: number,
    y: number,
    maxW: number,
    lineH: number
  ): number => {
    const words = toPdfSafeText(text).split(/\s+/);
    let line = "";
    let cy = y;
    for (const w of words) {
      const cand = line ? `${line} ${w}` : w;
      if (ctx.measureText(cand).width <= maxW) {
        line = cand;
      } else {
        if (line && cy < gridBottom - 20) ctx.fillText(line, x, cy);
        cy += lineH;
        line = w;
      }
    }
    if (line && cy < gridBottom - 20) {
      ctx.fillText(line, x, cy);
      cy += lineH;
    }
    return cy;
  };

  for (const colNum of [1, 2, 3] as const) {
    const colX = margin + (colNum - 1) * (colW + colGap);
    let cy = gridTop;
    const colSections = sections
      .filter((s) => s.visible && s.column === colNum)
      .sort((a, b) => a.order - b.order);

    for (const sec of colSections) {
      if (cy > gridBottom - 90) break;
      const boxStart = cy;
      ctx.fillStyle = palette.primary;
      ctx.fillRect(colX, cy, colW, 30);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(`${sec.number}. ${sec.title}`.slice(0, 56), colX + 12, cy + 20);
      cy += 46;

      ctx.fillStyle = palette.text;
      ctx.font = "bold 12px sans-serif";
      cy = drawWrapped(sec.summary, colX + 12, cy, colW - 24, 16);
      cy += 4;

      ctx.font = "11.5px sans-serif";
      for (const b of sec.bullets) {
        if (cy > gridBottom - 36) break;
        cy = drawWrapped(`* ${b}`, colX + 12, cy, colW - 24, 15);
        cy += 2;
      }

      if (sec.diagramKey === "dataset_composition" && cy < gridBottom - 160) {
        const chH = 140;
        ctx.fillStyle = palette.background;
        ctx.fillRect(colX + 12, cy + 4, colW - 24, chH);
        ctx.strokeStyle = palette.border;
        ctx.strokeRect(colX + 12, cy + 4, colW - 24, chH);
        ctx.fillStyle = palette.primary;
        ctx.font = "bold 11px sans-serif";
        ctx.fillText(config.datasetChart.title, colX + 20, cy + 20);
        const maxV = Math.max(1, ...config.datasetChart.data.map((d) => d.value));
        const slot = (colW - 60) / config.datasetChart.data.length;
        config.datasetChart.data.forEach((d, idx) => {
          const bh = Math.max(4, (d.value / maxV) * 80);
          const bx = colX + 26 + idx * slot;
          const by = cy + chH - 22 - bh;
          ctx.fillStyle = idx % 2 === 0 ? palette.primary : palette.secondary;
          ctx.fillRect(bx, by, slot * 0.6, bh);
          ctx.fillStyle = palette.text;
          ctx.font = "10px sans-serif";
          ctx.fillText(`${d.value}`, bx + 4, by - 4);
          ctx.fillText(d.label.slice(0, 7), bx, cy + chH - 8);
        });
        cy += chH + 10;
      }

      if (sec.diagramKey === "evaluation_performance" && cy < gridBottom - 135) {
        const chH = 120;
        ctx.fillStyle = palette.background;
        ctx.fillRect(colX + 12, cy + 4, colW - 24, chH);
        ctx.strokeStyle = palette.border;
        ctx.strokeRect(colX + 12, cy + 4, colW - 24, chH);
        ctx.fillStyle = palette.primary;
        ctx.font = "bold 11px sans-serif";
        ctx.fillText("k6 Load Test: 3,753 reqs | 100 VUs | 0% Errors | p95 = 2,150ms vs <500ms", colX + 20, cy + 22);
        ctx.fillStyle = palette.accent;
        ctx.fillRect(colX + 40, cy + 40, 260, 20);
        ctx.fillStyle = palette.text;
        ctx.fillText("Observed p95: 2150 ms", colX + 312, cy + 54);
        ctx.fillStyle = palette.secondary;
        ctx.fillRect(colX + 40, cy + 72, 60, 20);
        ctx.fillStyle = palette.text;
        ctx.fillText("SLA Target: 500 ms", colX + 112, cy + 86);
        cy += chH + 10;
      }

      const cardH = Math.min(gridBottom - boxStart, cy - boxStart + 10);
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(colX, boxStart, colW, cardH);
      cy = boxStart + cardH + 14;
    }
  }

  // Footer
  const fY = SIZE - margin - 58;
  ctx.fillStyle = palette.surface;
  ctx.fillRect(headerX, fY, headerW, 56);
  ctx.strokeStyle = palette.border;
  ctx.strokeRect(headerX, fY, headerW, 56);
  ctx.fillStyle = palette.primary;
  ctx.font = "bold 14px sans-serif";
  ctx.fillText(
    `SHODHVEDH 2026-27  |  ${header.category}  |  ${header.level}  |  ${header.liveUrl}`,
    headerX + 24,
    fY + 24
  );
  ctx.fillStyle = palette.mutedText;
  ctx.font = "12px sans-serif";
  ctx.fillText(
    "Anonymous research submission. Seeded sample catalog & preliminary k6 run reported honestly.",
    headerX + 24,
    fY + 44
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode PNG preview."));
    }, "image/png");
  });
}
