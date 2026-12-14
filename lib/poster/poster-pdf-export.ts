import { PDFDocument, PDFPage, PDFFont, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import {
  PosterConfig,
  PosterSection,
  PosterTableData,
} from "./poster-types";

export const CM_TO_PT = 72 / 2.54;
export const POSTER_SIZE_CM = 100;
export const POSTER_SIZE_PT = POSTER_SIZE_CM * CM_TO_PT; // 2834.645669 pt

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0");
  const num = Number.parseInt(full, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return rgb(Number.isFinite(r) ? r : 0.08, Number.isFinite(g) ? g : 0.27, Number.isFinite(b) ? b : 0.18);
}

/** StandardFonts use WinAnsi encoding; replace unsupported Unicode symbols cleanly. */
export function toPdfSafeText(input: string): string {
  return String(input ?? "")
    .replace(/\u20B9/g, "Rs. ")
    .replace(/\u2192/g, "->")
    .replace(/\u2265/g, ">=")
    .replace(/\u2264/g, "<=")
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E\u00A0-\u00FF\u2013\u2014]/g, " ");
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = toPdfSafeText(text).replace(/\s+/g, " ").trim();
  if (!safe) return [];
  const words = safe.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawQrVector(
  page: PDFPage,
  url: string,
  x: number,
  y: number,
  sizePt: number,
  darkColor: ReturnType<typeof rgb>
) {
  const qr = QRCode.create(url || "https://kisan-market-ai.vercel.app", {
    errorCorrectionLevel: "M",
  });
  const count = qr.modules.size;
  const cell = sizePt / count;
  page.drawRectangle({
    x: x - 5,
    y: y - 5,
    width: sizePt + 10,
    height: sizePt + 10,
    color: rgb(1, 1, 1),
    borderColor: rgb(0.72, 0.81, 0.75),
    borderWidth: 1.2,
  });
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.modules.get(row, col)) {
        page.drawRectangle({
          x: x + col * cell,
          y: y + sizePt - (row + 1) * cell,
          width: cell + 0.15,
          height: cell + 0.15,
          color: darkColor,
        });
      }
    }
  }
}

function drawPdfTable(
  page: PDFPage,
  table: PosterTableData,
  opts: {
    x: number;
    yTop: number;
    width: number;
    minY: number;
    primary: ReturnType<typeof rgb>;
    lightGreen: ReturnType<typeof rgb>;
    accent: ReturnType<typeof rgb>;
    secondary: ReturnType<typeof rgb>;
    textColor: ReturnType<typeof rgb>;
    borderColor: ReturnType<typeof rgb>;
    fontBold: PDFFont;
    fontRegular: PDFFont;
    fontSize?: number;
  }
): number {
  const { x, yTop, width, minY, fontBold, fontRegular } = opts;
  const fontSize = opts.fontSize ?? 9.2;
  const lineH = fontSize + 2.5;
  let y = yTop;

  if (y < minY + 30) return 0;

  page.drawText(toPdfSafeText(table.title).slice(0, 88), {
    x,
    y: y - 10,
    size: 10,
    font: fontBold,
    color: opts.primary,
  });
  y -= 16;

  const cols = Math.max(1, table.headers.length);
  const colW = width / cols;
  const headerH = 18;

  if (y - headerH < minY) return yTop - y;
  page.drawRectangle({
    x,
    y: y - headerH,
    width,
    height: headerH,
    color: opts.primary,
  });
  table.headers.forEach((h, i) => {
    page.drawText(toPdfSafeText(h).slice(0, Math.max(10, Math.floor(colW / 5.2))), {
      x: x + i * colW + 4,
      y: y - 12,
      size: fontSize,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
  });
  y -= headerH;

  for (let rIdx = 0; rIdx < table.rows.length; rIdx++) {
    const row = table.rows[rIdx];
    const wrappedCols = row.cells.map((c) => wrapText(c, fontRegular, fontSize, colW - 8));
    const maxLines = Math.max(1, ...wrappedCols.map((l) => l.length));
    const rowH = maxLines * lineH + 6;
    if (y - rowH < minY) break;

    page.drawRectangle({
      x,
      y: y - rowH,
      width,
      height: rowH,
      color: rIdx % 2 === 0 ? rgb(1, 1, 1) : opts.lightGreen,
      borderColor: opts.borderColor,
      borderWidth: 0.7,
    });

    wrappedCols.forEach((lines, cIdx) => {
      const cellStr = (row.cells[cIdx] || "").toLowerCase();
      const isLastStatus =
        cIdx === row.cells.length - 1 &&
        (cellStr.includes("implemented") || cellStr.includes("planned") || cellStr.includes("passed"));
      const txtColor = isLastStatus
        ? cellStr.includes("partially") || cellStr.includes("planned")
          ? opts.accent
          : opts.secondary
        : opts.textColor;

      lines.forEach((ln, lIdx) => {
        page.drawText(ln, {
          x: x + cIdx * colW + 4,
          y: y - 11 - lIdx * lineH,
          size: fontSize,
          font: cIdx === 0 || isLastStatus ? fontBold : fontRegular,
          color: txtColor,
        });
      });
    });

    y -= rowH;
  }

  return yTop - y + 6;
}

function drawVerticalBarChart(
  page: PDFPage,
  opts: {
    x: number;
    yTop: number;
    width: number;
    height: number;
    title: string;
    source: string;
    data: { label: string; value: number }[];
    unit: string;
    primary: ReturnType<typeof rgb>;
    accent: ReturnType<typeof rgb>;
    textColor: ReturnType<typeof rgb>;
    mutedColor: ReturnType<typeof rgb>;
    borderColor: ReturnType<typeof rgb>;
    fontBold: PDFFont;
    fontRegular: PDFFont;
  }
): number {
  const { x, yTop, width, height, fontBold, fontRegular } = opts;
  const yBottom = yTop - height;

  page.drawRectangle({
    x,
    y: yBottom,
    width,
    height,
    color: rgb(1, 1, 1),
    borderColor: opts.borderColor,
    borderWidth: 1,
  });

  page.drawText(toPdfSafeText(opts.title).slice(0, 80), {
    x: x + 8,
    y: yTop - 14,
    size: 10.5,
    font: fontBold,
    color: opts.primary,
  });

  const padL = 42;
  const padR = 10;
  const padB = 34;
  const padT = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const plotX = x + padL;
  const plotY = yBottom + padB;

  const maxVal = Math.max(1, ...opts.data.map((d) => d.value)) * 1.1;

  page.drawLine({ start: { x: plotX, y: plotY }, end: { x: plotX, y: plotY + plotH }, thickness: 1, color: opts.mutedColor });
  page.drawLine({ start: { x: plotX, y: plotY }, end: { x: plotX + plotW, y: plotY }, thickness: 1, color: opts.mutedColor });

  page.drawText(`${Math.round(maxVal)}`, { x: x + 6, y: plotY + plotH - 5, size: 8, font: fontRegular, color: opts.mutedColor });
  page.drawText("0", { x: plotX - 12, y: plotY - 2, size: 8, font: fontRegular, color: opts.mutedColor });

  const slot = plotW / Math.max(1, opts.data.length);
  const bw = Math.min(36, slot * 0.56);

  opts.data.forEach((d, idx) => {
    const bh = Math.max(2, (d.value / maxVal) * plotH);
    const bx = plotX + idx * slot + (slot - bw) / 2;
    const fill = idx < 2 ? opts.accent : opts.primary;
    page.drawRectangle({ x: bx, y: plotY, width: bw, height: bh, color: fill });
    page.drawText(`${d.value}`, {
      x: bx + 2,
      y: plotY + bh + 3,
      size: 8,
      font: fontBold,
      color: fill,
    });
    page.drawText(toPdfSafeText(d.label).slice(0, 10), {
      x: bx - 4,
      y: plotY - 12,
      size: 7.5,
      font: fontRegular,
      color: opts.textColor,
    });
  });

  page.drawText(toPdfSafeText(`Source: ${opts.source} (${opts.unit})`).slice(0, 96), {
    x: x + 8,
    y: yBottom + 6,
    size: 8,
    font: fontRegular,
    color: opts.mutedColor,
  });

  return height + 6;
}

function drawHorizontalBarChart(
  page: PDFPage,
  opts: {
    x: number;
    yTop: number;
    width: number;
    title: string;
    source: string;
    data: { label: string; value: number; unit: string }[];
    primary: ReturnType<typeof rgb>;
    accent: ReturnType<typeof rgb>;
    lightGreen: ReturnType<typeof rgb>;
    textColor: ReturnType<typeof rgb>;
    mutedColor: ReturnType<typeof rgb>;
    borderColor: ReturnType<typeof rgb>;
    fontBold: PDFFont;
    fontRegular: PDFFont;
  }
): number {
  const { x, yTop, width, fontBold, fontRegular } = opts;
  const rowH = 14;
  const totalH = 34 + opts.data.length * rowH + 16;
  const yBottom = yTop - totalH;

  page.drawRectangle({
    x,
    y: yBottom,
    width,
    height: totalH,
    color: rgb(1, 1, 1),
    borderColor: opts.borderColor,
    borderWidth: 1,
  });

  page.drawText(toPdfSafeText(opts.title).slice(0, 82), {
    x: x + 8,
    y: yTop - 14,
    size: 10.5,
    font: fontBold,
    color: opts.primary,
  });

  const maxV = Math.max(1, ...opts.data.map((d) => d.value));
  const labelW = 135;
  const valW = 55;
  const barAreaW = width - labelW - valW - 24;

  opts.data.forEach((d, idx) => {
    const ry = yTop - 30 - idx * rowH;
    page.drawText(toPdfSafeText(d.label).slice(0, 22), {
      x: x + 8,
      y: ry,
      size: 8.5,
      font: fontBold,
      color: opts.textColor,
    });
    page.drawRectangle({
      x: x + 8 + labelW,
      y: ry - 2,
      width: barAreaW,
      height: 9,
      color: opts.lightGreen,
    });
    page.drawRectangle({
      x: x + 8 + labelW,
      y: ry - 2,
      width: Math.max(8, (d.value / maxV) * barAreaW),
      height: 9,
      color: idx === 0 ? opts.accent : opts.primary,
    });
    page.drawText(`${d.value} ${toPdfSafeText(d.unit)}`, {
      x: x + width - valW,
      y: ry,
      size: 8.5,
      font: fontBold,
      color: opts.primary,
    });
  });

  page.drawText(toPdfSafeText(`Source: ${opts.source}`).slice(0, 92), {
    x: x + 8,
    y: yBottom + 6,
    size: 8,
    font: fontRegular,
    color: opts.mutedColor,
  });

  return totalH + 6;
}

function drawDoughnutChartInPdf(
  page: PDFPage,
  opts: {
    x: number;
    yTop: number;
    width: number;
    title: string;
    source: string;
    data: { label: string; value: number }[];
    colors: ReturnType<typeof rgb>[];
    primary: ReturnType<typeof rgb>;
    textColor: ReturnType<typeof rgb>;
    mutedColor: ReturnType<typeof rgb>;
    borderColor: ReturnType<typeof rgb>;
    fontBold: PDFFont;
    fontRegular: PDFFont;
  }
): number {
  const { x, yTop, width, fontBold, fontRegular } = opts;
  const totalH = 148;
  const yBottom = yTop - totalH;

  page.drawRectangle({
    x,
    y: yBottom,
    width,
    height: totalH,
    color: rgb(1, 1, 1),
    borderColor: opts.borderColor,
    borderWidth: 1,
  });

  page.drawText(toPdfSafeText(opts.title).slice(0, 82), {
    x: x + 8,
    y: yTop - 14,
    size: 10.5,
    font: fontBold,
    color: opts.primary,
  });

  const cx = x + 68;
  const cy = yBottom + 76;
  const rOuter = 44;
  const rInner = 22;
  const total = opts.data.reduce((a, b) => a + b.value, 0) || 1;

  let startAngle = -Math.PI / 2;
  opts.data.forEach((d, idx) => {
    const slice = (d.value / total) * Math.PI * 2;
    const endAngle = startAngle + slice;
    const largeArc = slice > Math.PI ? 1 : 0;

    const x1o = cx + rOuter * Math.cos(startAngle);
    const y1o = cy + rOuter * Math.sin(startAngle);
    const x2o = cx + rOuter * Math.cos(endAngle);
    const y2o = cy + rOuter * Math.sin(endAngle);
    const x2i = cx + rInner * Math.cos(endAngle);
    const y2i = cy + rInner * Math.sin(endAngle);
    const x1i = cx + rInner * Math.cos(startAngle);
    const y1i = cy + rInner * Math.sin(startAngle);

    // Note: pdf-lib drawSvgPath uses inverted Y relative to SVG origin when passing coordinates, so build relative to (cx, cy) or use simple arc path mapped directly via Y inversion: y_svg = -dy
    const svgPath = [
      `M ${(x1o - cx).toFixed(2)} ${(-(y1o - cy)).toFixed(2)}`,
      `A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${(x2o - cx).toFixed(2)} ${(-(y2o - cy)).toFixed(2)}`,
      `L ${(x2i - cx).toFixed(2)} ${(-(y2i - cy)).toFixed(2)}`,
      `A ${rInner} ${rInner} 0 ${largeArc} 1 ${(x1i - cx).toFixed(2)} ${(-(y1i - cy)).toFixed(2)}`,
      "Z",
    ].join(" ");

    page.drawSvgPath(svgPath, {
      x: cx,
      y: cy,
      color: opts.colors[idx % opts.colors.length],
      borderColor: rgb(1, 1, 1),
      borderWidth: 1,
    });

    startAngle = endAngle;
  });

  page.drawText(`n=${total}`, {
    x: cx - 10,
    y: cy - 3,
    size: 9,
    font: fontBold,
    color: opts.textColor,
  });

  // Legend
  const legendX = x + 132;
  opts.data.forEach((d, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const lx = legendX + col * ((width - 140) / 2);
    const ly = yTop - 34 - row * 18;
    const color = opts.colors[idx % opts.colors.length];

    page.drawRectangle({ x: lx, y: ly, width: 7, height: 7, color });
    const pct = Math.round((d.value / total) * 100);
    page.drawText(toPdfSafeText(`${d.label}: ${d.value} (${pct}%)`).slice(0, 24), {
      x: lx + 11,
      y: ly,
      size: 8.5,
      font: fontBold,
      color: opts.textColor,
    });
  });

  page.drawText(toPdfSafeText(`Sample: n=${total} seeded active rows (${opts.source})`).slice(0, 92), {
    x: x + 8,
    y: yBottom + 6,
    size: 8,
    font: fontRegular,
    color: opts.mutedColor,
  });

  return totalH + 6;
}

function drawVisualBlockInPdf(
  page: PDFPage,
  sec: PosterSection,
  config: PosterConfig,
  x: number,
  yTop: number,
  width: number,
  minY: number,
  fonts: { bold: PDFFont; regular: PDFFont }
): number {
  const { palette, infographics, tables, charts } = config;
  const primary = hexToRgb(palette.primary);
  const secondary = hexToRgb(palette.chartColors.barSecondary);
  const lightGreen = hexToRgb(palette.lightGreen);
  const accent = hexToRgb(palette.chartColors.highlightOrange);
  const textColor = hexToRgb(palette.text);
  const mutedColor = hexToRgb(palette.mutedText);
  const borderColor = hexToRgb(palette.border);
  const pieColors = palette.chartColors.pieColors.map(hexToRgb);

  const tableBaseOpts = {
    x,
    yTop,
    width,
    minY,
    primary,
    lightGreen,
    accent,
    secondary,
    textColor,
    borderColor,
    fontBold: fonts.bold,
    fontRegular: fonts.regular,
  };

  switch (sec.visualKey) {
    case "dataset_infographic": {
      const stats = infographics.datasetStats;
      const cellW = (width - 12) / 3;
      const cellH = 38;
      let y = yTop;
      stats.forEach((st, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx = x + col * (cellW + 6);
        const cy = yTop - row * (cellH + 6) - cellH;
        if (cy < minY) return;
        page.drawRectangle({
          x: cx,
          y: cy,
          width: cellW,
          height: cellH,
          color: idx === 5 ? rgb(1, 0.96, 0.92) : lightGreen,
          borderColor: idx === 5 ? accent : borderColor,
          borderWidth: 0.9,
        });
        page.drawText(toPdfSafeText(st.value), {
          x: cx + 6,
          y: cy + 23,
          size: 11,
          font: fonts.bold,
          color: idx === 5 ? accent : primary,
        });
        page.drawText(toPdfSafeText(st.label).slice(0, 22), {
          x: cx + 6,
          y: cy + 12,
          size: 8.5,
          font: fonts.bold,
          color: textColor,
        });
        page.drawText(toPdfSafeText(st.sub).slice(0, 26), {
          x: cx + 6,
          y: cy + 3,
          size: 7.5,
          font: fonts.regular,
          color: mutedColor,
        });
        y = cy;
      });
      return yTop - y + 6;
    }

    case "problem_solution_table":
      return drawPdfTable(page, tables.problemComparison, tableBaseOpts);

    case "frontend_stack_journey": {
      const usedTable = drawPdfTable(page, tables.frontendTech, tableBaseOpts);
      const jyTop = yTop - usedTable;
      const steps = infographics.frontendJourneySteps;
      const pillW = (width - (steps.length - 1) * 4) / steps.length;
      if (jyTop - 26 > minY) {
        steps.forEach((st, i) => {
          const sx = x + i * (pillW + 4);
          page.drawRectangle({
            x: sx,
            y: jyTop - 22,
            width: pillW,
            height: 20,
            color: i === 0 ? primary : lightGreen,
            borderColor,
            borderWidth: 0.8,
          });
          page.drawText(toPdfSafeText(`${i + 1}.${st}`).slice(0, 14), {
            x: sx + 3,
            y: jyTop - 15,
            size: 7.5,
            font: fonts.bold,
            color: i === 0 ? rgb(1, 1, 1) : textColor,
          });
        });
        return usedTable + 28;
      }
      return usedTable;
    }

    case "farmer_benefits_journey": {
      let cy = yTop;
      const steps = infographics.farmerJourneySteps;
      const sw = (width - 10) / 3;
      const sh = 20;
      steps.forEach((s, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const sx = x + col * (sw + 5);
        const sy = yTop - row * (sh + 4) - sh;
        if (sy < minY) return;
        page.drawRectangle({
          x: sx,
          y: sy,
          width: sw,
          height: sh,
          color: idx === 5 ? rgb(1, 0.96, 0.92) : rgb(1, 1, 1),
          borderColor: idx === 5 ? accent : borderColor,
          borderWidth: 0.9,
        });
        page.drawText(toPdfSafeText(`${idx + 1}. ${s}`).slice(0, 26), {
          x: sx + 5,
          y: sy + 6,
          size: 8.5,
          font: fonts.bold,
          color: idx === 5 ? accent : primary,
        });
        cy = sy;
      });
      cy -= 8;

      const bw = (width - 6) / 2;
      const bh = 36;
      infographics.farmerBenefits.forEach((b, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = x + col * (bw + 6);
        const by = cy - row * (bh + 5) - bh;
        if (by < minY) return;
        page.drawRectangle({
          x: bx,
          y: by,
          width: bw,
          height: bh,
          color: lightGreen,
          borderColor,
          borderWidth: 0.8,
        });
        page.drawText(toPdfSafeText(b.title).slice(0, 34), {
          x: bx + 6,
          y: by + 24,
          size: 8.8,
          font: fonts.bold,
          color: primary,
        });
        const lines = wrapText(b.detail, fonts.regular, 7.8, bw - 12).slice(0, 2);
        lines.forEach((ln, lIdx) => {
          page.drawText(ln, {
            x: bx + 6,
            y: by + 13 - lIdx * 9,
            size: 7.8,
            font: fonts.regular,
            color: textColor,
          });
        });
      });
      return yTop - (cy - 3 * (bh + 5)) + 6;
    }

    case "developer_learning_infographic": {
      const bw = (width - 6) / 2;
      const bh = 32;
      let bottomY = yTop;
      infographics.developerOutcomes.forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = x + col * (bw + 6);
        const by = yTop - row * (bh + 4) - bh;
        if (by < minY) return;
        page.drawRectangle({
          x: bx,
          y: by,
          width: bw,
          height: bh,
          color: idx % 3 === 0 ? lightGreen : rgb(1, 1, 1),
          borderColor,
          borderWidth: 0.8,
        });
        page.drawText(toPdfSafeText(item.area).slice(0, 34), {
          x: bx + 6,
          y: by + 21,
          size: 8.6,
          font: fonts.bold,
          color: primary,
        });
        const lines = wrapText(item.gain, fonts.regular, 7.6, bw - 12).slice(0, 2);
        lines.forEach((ln, lIdx) => {
          page.drawText(ln, {
            x: bx + 6,
            y: by + 11 - lIdx * 8.5,
            size: 7.6,
            font: fonts.regular,
            color: textColor,
          });
        });
        bottomY = by;
      });
      return yTop - bottomY + 6;
    }

    case "system_architecture_diagram": {
      const n = infographics.architectureNodes;
      const archH = 225;
      const archBottom = yTop - archH;
      if (archBottom < minY) return 0;

      page.drawRectangle({
        x,
        y: archBottom,
        width,
        height: archH,
        color: rgb(0.985, 0.99, 0.985),
        borderColor,
        borderWidth: 1,
      });

      const pad = 12;
      const innerW = width - pad * 2;
      const layers = [
        { label: n.client, bg: rgb(1, 1, 1), bd: primary, txt: textColor },
        { label: n.frontend, bg: primary, bd: primary, txt: rgb(1, 1, 1) },
        { label: `${n.api}  |  ${n.auth}`, bg: secondary, bd: secondary, txt: rgb(1, 1, 1) },
      ];
      let ly = yTop - 12;
      layers.forEach((L) => {
        const lh = 28;
        page.drawRectangle({
          x: x + pad,
          y: ly - lh,
          width: innerW,
          height: lh,
          color: L.bg,
          borderColor: L.bd,
          borderWidth: 1.2,
        });
        page.drawText(toPdfSafeText(L.label).slice(0, 86), {
          x: x + pad + 10,
          y: ly - 18,
          size: 9.2,
          font: fonts.bold,
          color: L.txt,
        });
        ly -= lh + 10;
      });

      // Bottom tier: Database, RLS, FastAPI, Gemini
      const boxW = (innerW - 18) / 3;
      const tierH = 66;
      const bottomBoxes = [
        { label: n.database, bg: rgb(1, 1, 1), bd: rgb(0.06, 0.46, 0.43), txt: textColor },
        { label: n.rls, bg: lightGreen, bd: rgb(0.06, 0.46, 0.43), txt: textColor },
        { label: `${n.fastapi} + ${n.gemini}`, bg: rgb(1, 0.96, 0.92), bd: accent, txt: textColor },
      ];
      bottomBoxes.forEach((b, idx) => {
        const bx = x + pad + idx * (boxW + 9);
        page.drawRectangle({
          x: bx,
          y: ly - tierH,
          width: boxW,
          height: tierH,
          color: b.bg,
          borderColor: b.bd,
          borderWidth: 1.2,
        });
        const wrapped = wrapText(b.label, fonts.bold, 8.2, boxW - 12).slice(0, 4);
        wrapped.forEach((ln, lIdx) => {
          page.drawText(ln, {
            x: bx + 6,
            y: ly - 14 - lIdx * 12,
            size: 8.2,
            font: fonts.bold,
            color: b.txt,
          });
        });
      });

      return archH + 6;
    }

    case "backend_architecture_table": {
      const steps = infographics.backendRequestFlow;
      const sw = (width - 6) / 2;
      const sh = 18;
      let y = yTop;
      steps.forEach((st, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const sx = x + col * (sw + 6);
        const sy = yTop - row * (sh + 4) - sh;
        if (sy < minY) return;
        page.drawRectangle({
          x: sx,
          y: sy,
          width: sw,
          height: sh,
          color: idx === 3 ? rgb(1, 0.96, 0.92) : lightGreen,
          borderColor: idx === 3 ? accent : borderColor,
          borderWidth: 0.8,
        });
        page.drawText(toPdfSafeText(`${idx + 1}. ${st}`).slice(0, 46), {
          x: sx + 5,
          y: sy + 5,
          size: 8.2,
          font: fonts.bold,
          color: textColor,
        });
        y = sy;
      });
      const usedFlow = yTop - y + 6;
      const usedTable = drawPdfTable(page, tables.backendTech, {
        ...tableBaseOpts,
        yTop: yTop - usedFlow,
        fontSize: 8.5,
      });
      return usedFlow + usedTable;
    }

    case "feature_matrix_progress": {
      const total = charts.featureProgress.data.reduce((a, b) => a + b.value, 0) || 1;
      let curX = x;
      if (yTop - 28 > minY) {
        page.drawText(toPdfSafeText(charts.featureProgress.title), {
          x,
          y: yTop - 10,
          size: 9.5,
          font: fonts.bold,
          color: primary,
        });
        charts.featureProgress.data.forEach((d, idx) => {
          const pw = (d.value / total) * width;
          const fill = idx === 0 ? primary : idx === 1 ? accent : rgb(0.4, 0.45, 0.5);
          page.drawRectangle({ x: curX, y: yTop - 26, width: pw, height: 12, color: fill });
          page.drawText(toPdfSafeText(`${d.label}: ${d.value}`), {
            x: curX + 4,
            y: yTop - 23,
            size: 7.5,
            font: fonts.bold,
            color: rgb(1, 1, 1),
          });
          curX += pw;
        });
      }
      const usedBar = 34;
      const usedTable = drawPdfTable(page, tables.featureMatrix, {
        ...tableBaseOpts,
        yTop: yTop - usedBar,
        fontSize: 8.2,
      });
      return usedBar + usedTable;
    }

    case "mandi_bar_chart":
      return drawVerticalBarChart(page, {
        x,
        yTop,
        width,
        height: 155,
        title: charts.mandiPriceBar.title,
        source: charts.mandiPriceBar.source,
        data: charts.mandiPriceBar.data,
        unit: charts.mandiPriceBar.unit,
        primary,
        accent,
        textColor,
        mutedColor,
        borderColor,
        fontBold: fonts.bold,
        fontRegular: fonts.regular,
      });

    case "crop_pie_chart":
      return drawDoughnutChartInPdf(page, {
        x,
        yTop,
        width,
        title: charts.cropDistributionPie.title,
        source: charts.cropDistributionPie.source,
        data: charts.cropDistributionPie.data,
        colors: pieColors,
        primary,
        textColor,
        mutedColor,
        borderColor,
        fontBold: fonts.bold,
        fontRegular: fonts.regular,
      });

    case "district_hbar_chart":
      return drawHorizontalBarChart(page, {
        x,
        yTop,
        width,
        title: charts.districtHorizontalBar.title,
        source: charts.districtHorizontalBar.source,
        data: charts.districtHorizontalBar.data,
        primary,
        accent,
        lightGreen,
        textColor,
        mutedColor,
        borderColor,
        fontBold: fonts.bold,
        fontRegular: fonts.regular,
      });

    case "dataset_summary_table":
      return drawPdfTable(page, tables.datasetSources, { ...tableBaseOpts, fontSize: 8.2 });

    case "evaluation_table":
      return drawPdfTable(page, tables.evaluationResults, { ...tableBaseOpts, fontSize: 8.2 });

    case "limitations_future_table":
      return drawPdfTable(page, tables.limitationsFuture, { ...tableBaseOpts, fontSize: 8.5 });

    default:
      return 0;
  }
}

export async function generateResearchPosterPdfBytes(
  config: PosterConfig
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle("ShodhVedh 2026-27 Research Poster - KISANMARKET AI");
  pdfDoc.setSubject(config.header.subtitle);
  pdfDoc.setProducer("KisanMarket AI Poster Generator (100cm x 100cm)");

  const page = pdfDoc.addPage([POSTER_SIZE_PT, POSTER_SIZE_PT]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const primary = hexToRgb(config.palette.primary);
  const accent = hexToRgb(config.palette.accent);
  const bg = hexToRgb(config.palette.background);
  const surface = hexToRgb(config.palette.surface);
  const textColor = hexToRgb(config.palette.text);
  const mutedColor = hexToRgb(config.palette.mutedText);
  const borderColor = hexToRgb(config.palette.border);

  // Full 100cm x 100cm sheet
  page.drawRectangle({ x: 0, y: 0, width: POSTER_SIZE_PT, height: POSTER_SIZE_PT, color: bg });

  const margin = 74;
  const cornerSafe = 160;

  if (config.showCornerSafeZones) {
    const corners = [
      { x: 20, y: POSTER_SIZE_PT - cornerSafe + 20 },
      { x: POSTER_SIZE_PT - cornerSafe + 20, y: POSTER_SIZE_PT - cornerSafe + 20 },
      { x: 20, y: 20 },
      { x: POSTER_SIZE_PT - cornerSafe + 20, y: 20 },
    ];
    for (const c of corners) {
      page.drawRectangle({
        x: c.x,
        y: c.y,
        width: cornerSafe - 40,
        height: cornerSafe - 40,
        borderColor: accent,
        borderWidth: 1,
        borderDashArray: [5, 5],
      });
      page.drawCircle({
        x: c.x + (cornerSafe - 40) / 2,
        y: c.y + (cornerSafe - 40) / 2,
        size: 10,
        borderColor: accent,
        borderWidth: 1,
      });
    }
  }

  // Academic Header (inset cleanly past corner safe zones)
  const headerX = cornerSafe + 8;
  const headerW = POSTER_SIZE_PT - (cornerSafe + 8) * 2;
  const headerH = 195;
  const headerY = POSTER_SIZE_PT - margin - headerH;

  page.drawRectangle({ x: headerX, y: headerY, width: headerW, height: headerH, color: primary });
  page.drawRectangle({ x: headerX, y: headerY, width: headerW, height: 8, color: accent });

  page.drawText("SHODHVEDH 2026-27  |  ANONYMOUS ACADEMIC RESEARCH POSTER (ANNEXURE 1)", {
    x: headerX + 32,
    y: headerY + headerH - 30,
    size: 15,
    font: fontBold,
    color: rgb(0.99, 0.88, 0.5),
  });

  page.drawText(toPdfSafeText(config.header.projectTitle), {
    x: headerX + 32,
    y: headerY + headerH - 84,
    size: 48,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText(toPdfSafeText(config.header.subtitle), {
    x: headerX + 32,
    y: headerY + headerH - 120,
    size: 22,
    font: fontRegular,
    color: rgb(0.9, 0.96, 0.92),
  });

  const codeLabel = config.header.codeNumber.trim()
    ? `Code Number: ${config.header.codeNumber.trim()}`
    : "Code Number: [ ____________ ]";

  page.drawText(
    toPdfSafeText(`${config.header.category}   |   ${config.header.level}   |   ${codeLabel}`),
    {
      x: headerX + 32,
      y: headerY + 24,
      size: 17,
      font: fontBold,
      color: rgb(1, 1, 1),
    }
  );

  const qrSize = 136;
  drawQrVector(
    page,
    config.header.liveUrl,
    headerX + headerW - qrSize - 28,
    headerY + 34,
    qrSize,
    primary
  );
  page.drawText("Live App QR", {
    x: headerX + headerW - qrSize - 16,
    y: headerY + 14,
    size: 12,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  // 3-Column Academic Body
  const gridTopY = headerY - 22;
  const footerHeight = 76;
  const gridBottomY = margin + footerHeight + 14;
  const colGap = 24;
  const colW = (POSTER_SIZE_PT - margin * 2 - colGap * 2) / 3;

  const fontScaleMult =
    config.fontScale === "compact" ? 0.92 : config.fontScale === "large" ? 1.07 : 1.0;

  const headingSize = Math.round(14 * fontScaleMult);
  const bodySize = Math.round(11 * fontScaleMult);
  const lineH = Math.round(14 * fontScaleMult);

  for (const colNum of [1, 2, 3] as const) {
    const colX = margin + (colNum - 1) * (colW + colGap);
    let cursorY = gridTopY;

    const colSections = config.sections
      .filter((s) => s.visible && s.column === colNum)
      .sort((a, b) => a.order - b.order);

    for (const sec of colSections) {
      if (cursorY < gridBottomY + 60) break;
      const cardTopY = cursorY;

      page.drawRectangle({ x: colX, y: cardTopY - 26, width: colW, height: 26, color: primary });
      page.drawRectangle({ x: colX, y: cardTopY - 28, width: colW, height: 2, color: accent });
      page.drawText(toPdfSafeText(`${sec.code}. ${sec.title}`).slice(0, 68), {
        x: colX + 10,
        y: cardTopY - 18,
        size: headingSize,
        font: fontBold,
        color: rgb(1, 1, 1),
      });

      let innerY = cardTopY - 40;
      const innerW = colW - 20;

      if (sec.summary) {
        const sLines = wrapText(sec.summary, fontRegular, bodySize, innerW);
        for (const sl of sLines) {
          if (innerY < gridBottomY) break;
          page.drawText(sl, { x: colX + 10, y: innerY, size: bodySize, font: fontRegular, color: textColor });
          innerY -= lineH;
        }
        innerY -= 3;
      }

      for (const b of sec.bullets) {
        const bLines = wrapText(`* ${b}`, fontRegular, bodySize, innerW);
        for (const bl of bLines) {
          if (innerY < gridBottomY) break;
          page.drawText(bl, { x: colX + 10, y: innerY, size: bodySize, font: fontRegular, color: textColor });
          innerY -= lineH;
        }
      }

      if (sec.visualKey && innerY > gridBottomY + 40) {
        innerY -= 4;
        const usedH = drawVisualBlockInPdf(
          page,
          sec,
          config,
          colX + 10,
          innerY,
          colW - 20,
          gridBottomY + 6,
          { bold: fontBold, regular: fontRegular }
        );
        innerY -= usedH;
      }

      const cardBottomY = Math.max(gridBottomY, innerY - 6);
      page.drawRectangle({
        x: colX,
        y: cardBottomY,
        width: colW,
        height: cardTopY - cardBottomY,
        borderColor,
        borderWidth: 1.2,
      });

      cursorY = cardBottomY - 10;
    }

    // Uploaded Figures
    if (colNum === 3 && config.uploadedFigures.length > 0 && cursorY > gridBottomY + 110) {
      for (const fig of config.uploadedFigures.slice(0, 2)) {
        if (cursorY < gridBottomY + 110) break;
        try {
          const base64 = fig.dataUrl.split(",")[1] || "";
          const imgBytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
          const embedded =
            fig.mimeType === "image/png"
              ? await pdfDoc.embedPng(imgBytes)
              : await pdfDoc.embedJpg(imgBytes);
          const maxImgW = colW - 24;
          const aspect = embedded.height / Math.max(1, embedded.width);
          const drawH = Math.min(140, maxImgW * aspect);
          const drawW = drawH / aspect;

          page.drawRectangle({
            x: colX,
            y: cursorY - drawH - 28,
            width: colW,
            height: drawH + 28,
            color: surface,
            borderColor,
            borderWidth: 1.2,
          });
          page.drawImage(embedded, {
            x: colX + 12,
            y: cursorY - drawH - 6,
            width: drawW,
            height: drawH,
          });
          page.drawText(toPdfSafeText(fig.caption || "Uploaded Figure").slice(0, 64), {
            x: colX + 12,
            y: cursorY - drawH - 20,
            size: 9.5,
            font: fontBold,
            color: primary,
          });
          cursorY -= drawH + 38;
        } catch {
          // Ignore malformed uploaded bytes
        }
      }
    }
  }

  // Footer
  const footerX = cornerSafe + 8;
  const footerW = POSTER_SIZE_PT - (cornerSafe + 8) * 2;
  const footerY = margin;
  page.drawRectangle({
    x: footerX,
    y: footerY,
    width: footerW,
    height: footerHeight - 6,
    color: surface,
    borderColor,
    borderWidth: 1.2,
  });
  page.drawText(
    toPdfSafeText(
      `VERIFIED REFERENCES & DATA LINEAGE  |  Live App: ${config.header.liveUrl}  |  Code No.: ${
        config.header.codeNumber.trim() || "________"
      }`
    ),
    { x: footerX + 20, y: footerY + 46, size: 12.5, font: fontBold, color: primary }
  );

  config.infographics.references.slice(0, 4).forEach((refStr, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const rx = footerX + 20 + col * ((footerW - 40) / 2);
    const ry = footerY + 28 - row * 14;
    page.drawText(toPdfSafeText(refStr).slice(0, 95), {
      x: rx,
      y: ry,
      size: 10.5,
      font: fontRegular,
      color: mutedColor,
    });
  });

  return pdfDoc.save();
}
