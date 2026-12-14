import QRCode from "qrcode";
import { PosterConfig, PosterTableData } from "./poster-types";
import { toPdfSafeText } from "./poster-pdf-export";

/**
 * Generates a high-resolution 2400x2400 square PNG preview directly on HTML5 Canvas
 * matching the dense academic 3-column ShodhVedh poster (tables, architecture, charts).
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

  const { palette, header, sections, tables, charts, infographics } = config;

  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const margin = 64;
  const cornerSafe = 136;

  if (config.showCornerSafeZones) {
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    const corners = [
      [18, 18],
      [SIZE - cornerSafe + 18, 18],
      [18, SIZE - cornerSafe + 18],
      [SIZE - cornerSafe + 18, SIZE - cornerSafe + 18],
    ];
    for (const [cx, cy] of corners) {
      ctx.strokeRect(cx, cy, cornerSafe - 36, cornerSafe - 36);
    }
    ctx.restore();
  }

  // Academic Header
  const headerX = cornerSafe + 8;
  const headerY = margin;
  const headerW = SIZE - (cornerSafe + 8) * 2;
  const headerH = 175;

  ctx.fillStyle = palette.primary;
  ctx.fillRect(headerX, headerY, headerW, headerH);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(headerX, headerY + headerH - 6, headerW, 6);

  ctx.fillStyle = "#FDE68A";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("SHODHVEDH 2026-27  |  ANONYMOUS ACADEMIC RESEARCH POSTER", headerX + 28, headerY + 30);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 42px sans-serif";
  ctx.fillText(header.projectTitle, headerX + 28, headerY + 80);

  ctx.fillStyle = "#E4EFE7";
  ctx.font = "20px sans-serif";
  ctx.fillText(header.subtitle, headerX + 28, headerY + 114);

  const codeDisplay = header.codeNumber.trim()
    ? `Code No.: ${header.codeNumber.trim()}`
    : "Code No.: [ __________ ]";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText(`${header.category}   |   ${header.level}   |   ${codeDisplay}`, headerX + 28, headerY + 148);

  const qr = QRCode.create(header.liveUrl || "https://kisan-market-ai.vercel.app", {
    errorCorrectionLevel: "M",
  });
  const qrSize = 120;
  const qrX = headerX + headerW - qrSize - 24;
  const qrY = headerY + 20;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(qrX - 5, qrY - 5, qrSize + 10, qrSize + 10);
  const cell = qrSize / qr.modules.size;
  ctx.fillStyle = palette.primary;
  for (let r = 0; r < qr.modules.size; r++) {
    for (let c = 0; c < qr.modules.size; c++) {
      if (qr.modules.get(r, c)) {
        ctx.fillRect(qrX + c * cell, qrY + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }

  const gridTop = headerY + headerH + 20;
  const gridBottom = SIZE - margin - 68;
  const colGap = 20;
  const colW = (SIZE - margin * 2 - colGap * 2) / 3;

  const drawWrapped = (text: string, x: number, y: number, maxW: number, lineH: number): number => {
    const words = toPdfSafeText(text).split(/\s+/);
    let line = "";
    let cy = y;
    for (const w of words) {
      const cand = line ? `${line} ${w}` : w;
      if (ctx.measureText(cand).width <= maxW) line = cand;
      else {
        if (line && cy < gridBottom - 16) ctx.fillText(line, x, cy);
        cy += lineH;
        line = w;
      }
    }
    if (line && cy < gridBottom - 16) {
      ctx.fillText(line, x, cy);
      cy += lineH;
    }
    return cy;
  };

  const drawCanvasTable = (tbl: PosterTableData, x: number, y: number, w: number): number => {
    if (y > gridBottom - 60) return y;
    let cy = y;
    ctx.fillStyle = palette.primary;
    ctx.font = "bold 10px sans-serif";
    ctx.fillText(toPdfSafeText(tbl.title), x, cy);
    cy += 10;

    const cols = tbl.headers.length;
    const cw = w / cols;
    ctx.fillStyle = palette.primary;
    ctx.fillRect(x, cy, w, 18);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 9px sans-serif";
    tbl.headers.forEach((h, i) => ctx.fillText(toPdfSafeText(h).slice(0, 18), x + i * cw + 4, cy + 12));
    cy += 18;

    tbl.rows.forEach((row, rIdx) => {
      if (cy > gridBottom - 30) return;
      ctx.fillStyle = rIdx % 2 === 0 ? "#FFFFFF" : palette.lightGreen;
      ctx.fillRect(x, cy, w, 20);
      ctx.strokeStyle = palette.border;
      ctx.strokeRect(x, cy, w, 20);
      ctx.fillStyle = palette.text;
      ctx.font = "8.5px sans-serif";
      row.cells.forEach((c, cIdx) => {
        ctx.fillText(toPdfSafeText(c).slice(0, Math.floor(cw / 5.2)), x + cIdx * cw + 4, cy + 13);
      });
      cy += 20;
    });
    return cy + 8;
  };

  for (const colNum of [1, 2, 3] as const) {
    const colX = margin + (colNum - 1) * (colW + colGap);
    let cy = gridTop;
    const colSections = sections
      .filter((s) => s.visible && s.column === colNum)
      .sort((a, b) => a.order - b.order);

    for (const sec of colSections) {
      if (cy > gridBottom - 60) break;
      const boxStart = cy;
      ctx.fillStyle = palette.primary;
      ctx.fillRect(colX, cy, colW, 24);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(colX, cy + 24, colW, 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(`${sec.code}. ${sec.title}`.slice(0, 62), colX + 10, cy + 17);
      cy += 38;

      if (sec.summary) {
        ctx.fillStyle = palette.text;
        ctx.font = "10.5px sans-serif";
        cy = drawWrapped(sec.summary, colX + 10, cy, colW - 20, 14);
        cy += 2;
      }

      ctx.font = "10px sans-serif";
      for (const b of sec.bullets) {
        if (cy > gridBottom - 30) break;
        cy = drawWrapped(`* ${b}`, colX + 10, cy, colW - 20, 13);
      }

      if (sec.visualKey === "problem_solution_table") cy = drawCanvasTable(tables.problemComparison, colX + 10, cy + 6, colW - 20);
      if (sec.visualKey === "frontend_stack_journey") cy = drawCanvasTable(tables.frontendTech, colX + 10, cy + 6, colW - 20);
      if (sec.visualKey === "backend_architecture_table") cy = drawCanvasTable(tables.backendTech, colX + 10, cy + 6, colW - 20);
      if (sec.visualKey === "feature_matrix_progress") cy = drawCanvasTable(tables.featureMatrix, colX + 10, cy + 6, colW - 20);
      if (sec.visualKey === "dataset_summary_table") cy = drawCanvasTable(tables.datasetSources, colX + 10, cy + 6, colW - 20);
      if (sec.visualKey === "evaluation_table") cy = drawCanvasTable(tables.evaluationResults, colX + 10, cy + 6, colW - 20);
      if (sec.visualKey === "limitations_future_table") cy = drawCanvasTable(tables.limitationsFuture, colX + 10, cy + 6, colW - 20);

      if (sec.visualKey === "mandi_bar_chart" && cy < gridBottom - 130) {
        const chH = 120;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(colX + 10, cy + 4, colW - 20, chH);
        ctx.strokeStyle = palette.border;
        ctx.strokeRect(colX + 10, cy + 4, colW - 20, chH);
        const maxV = Math.max(1, ...charts.mandiPriceBar.data.map((d) => d.value));
        const slot = (colW - 44) / charts.mandiPriceBar.data.length;
        charts.mandiPriceBar.data.forEach((d, idx) => {
          const bh = Math.max(4, (d.value / maxV) * 80);
          const bx = colX + 20 + idx * slot;
          const by = cy + chH - 22 - bh;
          ctx.fillStyle = idx < 2 ? palette.chartColors.highlightOrange : palette.chartColors.barPrimary;
          ctx.fillRect(bx, by, slot * 0.62, bh);
          ctx.fillStyle = palette.text;
          ctx.font = "8.5px sans-serif";
          ctx.fillText(`${d.value}`, bx, by - 3);
        });
        cy += chH + 8;
      }

      if (sec.visualKey === "dataset_infographic" && cy < gridBottom - 80) {
        const cw = (colW - 28) / 3;
        infographics.datasetStats.forEach((st, idx) => {
          const r = Math.floor(idx / 3);
          const c = idx % 3;
          const sx = colX + 10 + c * (cw + 4);
          const sy = cy + 4 + r * 36;
          ctx.fillStyle = palette.lightGreen;
          ctx.fillRect(sx, sy, cw, 32);
          ctx.strokeStyle = palette.border;
          ctx.strokeRect(sx, sy, cw, 32);
          ctx.fillStyle = palette.primary;
          ctx.font = "bold 11px sans-serif";
          ctx.fillText(toPdfSafeText(st.value), sx + 6, sy + 14);
          ctx.fillStyle = palette.text;
          ctx.font = "8.5px sans-serif";
          ctx.fillText(toPdfSafeText(st.label), sx + 6, sy + 26);
        });
        cy += 82;
      }

      const cardH = Math.max(40, Math.min(gridBottom - boxStart, cy - boxStart + 8));
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(colX, boxStart, colW, cardH);
      cy = boxStart + cardH + 10;
    }
  }

  // Footer
  const fY = SIZE - margin - 54;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(headerX, fY, headerW, 52);
  ctx.strokeStyle = palette.border;
  ctx.strokeRect(headerX, fY, headerW, 52);
  ctx.fillStyle = palette.primary;
  ctx.font = "bold 12px sans-serif";
  ctx.fillText(
    `SHODHVEDH 2026-27  |  ${header.category}  |  ${header.level}  |  ${header.liveUrl}`,
    headerX + 20,
    fY + 20
  );
  ctx.fillStyle = palette.mutedText;
  ctx.font = "10.5px sans-serif";
  ctx.fillText(infographics.references.slice(0, 2).join("   |   "), headerX + 20, fY + 38);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode PNG preview."));
    }, "image/png");
  });
}
