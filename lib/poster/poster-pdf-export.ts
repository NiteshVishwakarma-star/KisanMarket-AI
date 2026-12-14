import { PDFDocument, PDFPage, PDFFont, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { PosterConfig, PosterSection } from "./poster-types";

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
  return rgb(Number.isFinite(r) ? r : 0.1, Number.isFinite(g) ? g : 0.3, Number.isFinite(b) ? b : 0.2);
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
    x: x - 6,
    y: y - 6,
    width: sizePt + 12,
    height: sizePt + 12,
    color: rgb(1, 1, 1),
    borderColor: rgb(0.84, 0.81, 0.73),
    borderWidth: 1.5,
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

function drawVectorBarChart(
  page: PDFPage,
  opts: {
    x: number;
    yTop: number;
    width: number;
    height: number;
    title: string;
    yLabel: string;
    source: string;
    data: { label: string; value: number }[];
    unit: string;
    targetLine?: number;
    primary: ReturnType<typeof rgb>;
    secondary: ReturnType<typeof rgb>;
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
    color: rgb(0.985, 0.98, 0.96),
    borderColor: opts.borderColor,
    borderWidth: 1,
  });

  page.drawText(toPdfSafeText(opts.title), {
    x: x + 12,
    y: yTop - 20,
    size: 13,
    font: fontBold,
    color: opts.primary,
  });

  const padL = 56;
  const padR = 16;
  const padB = 38;
  const padT = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const plotX = x + padL;
  const plotY = yBottom + padB;

  const maxVal = Math.max(1, ...opts.data.map((d) => d.value), opts.targetLine || 0) * 1.12;

  // Axes
  page.drawLine({
    start: { x: plotX, y: plotY },
    end: { x: plotX, y: plotY + plotH },
    thickness: 1.2,
    color: opts.mutedColor,
  });
  page.drawLine({
    start: { x: plotX, y: plotY },
    end: { x: plotX + plotW, y: plotY },
    thickness: 1.2,
    color: opts.mutedColor,
  });

  page.drawText(toPdfSafeText(`${Math.round(maxVal)}`), {
    x: x + 8,
    y: plotY + plotH - 6,
    size: 10,
    font: fontRegular,
    color: opts.mutedColor,
  });
  page.drawText("0", {
    x: plotX - 16,
    y: plotY - 2,
    size: 10,
    font: fontRegular,
    color: opts.mutedColor,
  });

  if (opts.targetLine && opts.targetLine > 0) {
    const targetY = plotY + (opts.targetLine / maxVal) * plotH;
    page.drawLine({
      start: { x: plotX, y: targetY },
      end: { x: plotX + plotW, y: targetY },
      thickness: 1.6,
      color: opts.secondary,
      dashArray: [6, 4],
    });
    page.drawText(toPdfSafeText(`Target < ${opts.targetLine} ms`), {
      x: plotX + plotW - 105,
      y: targetY + 4,
      size: 10,
      font: fontBold,
      color: opts.secondary,
    });
  }

  const slot = plotW / Math.max(1, opts.data.length);
  const barW = Math.min(54, slot * 0.56);

  opts.data.forEach((d, idx) => {
    const barH = Math.max(3, (d.value / maxVal) * plotH);
    const bx = plotX + idx * slot + (slot - barW) / 2;
    const fill =
      opts.targetLine && idx === 0
        ? opts.accent
        : idx % 2 === 0
          ? opts.primary
          : opts.secondary;
    page.drawRectangle({
      x: bx,
      y: plotY,
      width: barW,
      height: barH,
      color: fill,
    });
    const valLabel = toPdfSafeText(`${d.value}`);
    page.drawText(valLabel, {
      x: bx + Math.max(0, (barW - fontBold.widthOfTextAtSize(valLabel, 10)) / 2),
      y: plotY + barH + 4,
      size: 10,
      font: fontBold,
      color: fill,
    });

    const lbl = toPdfSafeText(d.label).slice(0, 14);
    page.drawText(lbl, {
      x: bx + Math.max(-8, (barW - fontRegular.widthOfTextAtSize(lbl, 9.5)) / 2),
      y: plotY - 14,
      size: 9.5,
      font: fontRegular,
      color: opts.textColor,
    });
  });

  page.drawText(toPdfSafeText(`Source: ${opts.source} (${opts.unit})`).slice(0, 95), {
    x: x + 12,
    y: yBottom + 8,
    size: 9,
    font: fontRegular,
    color: opts.mutedColor,
  });

  return height + 10;
}

function drawSectionDiagramInPdf(
  page: PDFPage,
  section: PosterSection,
  config: PosterConfig,
  x: number,
  yTop: number,
  width: number,
  fonts: { bold: PDFFont; regular: PDFFont }
): number {
  const { palette, diagrams } = config;
  const primary = hexToRgb(palette.primary);
  const secondary = hexToRgb(palette.secondary);
  const accent = hexToRgb(palette.accent);
  const textColor = hexToRgb(palette.text);
  const mutedColor = hexToRgb(palette.mutedText);
  const borderColor = hexToRgb(palette.border);

  if (section.diagramKey === "dataset_composition") {
    const used1 = drawVectorBarChart(page, {
      x,
      yTop,
      width,
      height: 185,
      title: config.datasetChart.title,
      yLabel: config.datasetChart.yAxisLabel,
      source: config.datasetChart.source,
      data: config.datasetChart.data,
      unit: config.datasetChart.unit,
      primary,
      secondary,
      accent,
      textColor,
      mutedColor,
      borderColor,
      fontBold: fonts.bold,
      fontRegular: fonts.regular,
    });
    const used2 = drawVectorBarChart(page, {
      x,
      yTop: yTop - used1,
      width,
      height: 185,
      title: config.mandiBenchmarkChart.title,
      yLabel: config.mandiBenchmarkChart.yAxisLabel,
      source: config.mandiBenchmarkChart.source,
      data: config.mandiBenchmarkChart.data,
      unit: config.mandiBenchmarkChart.unit,
      primary: secondary,
      secondary: primary,
      accent,
      textColor,
      mutedColor,
      borderColor,
      fontBold: fonts.bold,
      fontRegular: fonts.regular,
    });
    return used1 + used2;
  }

  if (section.diagramKey === "evaluation_performance") {
    return drawVectorBarChart(page, {
      x,
      yTop,
      width,
      height: 190,
      title: config.evaluationChart.title,
      yLabel: config.evaluationChart.yAxisLabel,
      source: config.evaluationChart.source,
      data: config.evaluationChart.data,
      unit: config.evaluationChart.unit,
      targetLine: config.evaluationChart.targetThresholdMs,
      primary,
      secondary,
      accent,
      textColor,
      mutedColor,
      borderColor,
      fontBold: fonts.bold,
      fontRegular: fonts.regular,
    });
  }

  // Structured vector diagram box list (Architecture / DSR / Workflows / DB RLS / Roadmap)
  let diagramTitle = "";
  let items: string[] = [];

  switch (section.diagramKey) {
    case "system_arch":
      diagramTitle = diagrams.systemArchTitle;
      items = [
        diagrams.systemArchNodes.client,
        diagrams.systemArchNodes.frontend,
        diagrams.systemArchNodes.api,
        diagrams.systemArchNodes.supabase,
        diagrams.systemArchNodes.fastapi,
        diagrams.systemArchNodes.aiLayer,
      ];
      break;
    case "farmer_buyer_workflow":
      diagramTitle = diagrams.workflowTitle;
      items = diagrams.workflowSteps;
      break;
    case "dsr_methodology":
      diagramTitle = diagrams.dsrTitle;
      items = diagrams.dsrStages;
      break;
    case "marketplace_data_flow":
      diagramTitle = diagrams.marketplaceFlowTitle;
      items = diagrams.marketplaceFlowSteps;
      break;
    case "mandi_discovery_flow":
      diagramTitle = diagrams.mandiFlowTitle;
      items = diagrams.mandiFlowSteps;
      break;
    case "ai_advisory_flow":
      diagramTitle = `${diagrams.mandiFlowTitle} + ${diagrams.aiFlowTitle}`;
      items = [...diagrams.mandiFlowSteps.slice(0, 2), ...diagrams.aiFlowSteps];
      break;
    case "db_privacy_arch":
      diagramTitle = diagrams.dbPrivacyTitle;
      items = diagrams.dbPrivacyTables;
      break;
    case "future_roadmap":
      diagramTitle = diagrams.roadmapTitle;
      items = diagrams.roadmapPhases;
      break;
    default:
      return 0;
  }

  const rowHeight = 26;
  const totalHeight = 32 + items.length * (rowHeight + 6) + 8;
  page.drawRectangle({
    x,
    y: yTop - totalHeight,
    width,
    height: totalHeight,
    color: rgb(0.985, 0.98, 0.96),
    borderColor,
    borderWidth: 1,
  });

  page.drawText(toPdfSafeText(diagramTitle).slice(0, 80), {
    x: x + 10,
    y: yTop - 18,
    size: 11.5,
    font: fonts.bold,
    color: primary,
  });

  items.forEach((item, idx) => {
    const boxY = yTop - 30 - idx * (rowHeight + 6) - rowHeight;
    page.drawRectangle({
      x: x + 10,
      y: boxY,
      width: width - 20,
      height: rowHeight,
      color: idx === 0 ? rgb(0.94, 0.96, 0.94) : rgb(1, 1, 1),
      borderColor: idx === items.length - 1 ? secondary : borderColor,
      borderWidth: 1,
    });
    page.drawText(toPdfSafeText(item).slice(0, 88), {
      x: x + 18,
      y: boxY + 8,
      size: 10.5,
      font: idx === 0 ? fonts.bold : fonts.regular,
      color: textColor,
    });
  });

  return totalHeight + 10;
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
  const secondary = hexToRgb(config.palette.secondary);
  const accent = hexToRgb(config.palette.accent);
  const bg = hexToRgb(config.palette.background);
  const surface = hexToRgb(config.palette.surface);
  const textColor = hexToRgb(config.palette.text);
  const mutedColor = hexToRgb(config.palette.mutedText);
  const borderColor = hexToRgb(config.palette.border);

  // Full background (100cm x 100cm)
  page.drawRectangle({
    x: 0,
    y: 0,
    width: POSTER_SIZE_PT,
    height: POSTER_SIZE_PT,
    color: bg,
  });

  const margin = 85; // ~3 cm margin
  const cornerSafe = 170; // ~6 cm four-corner flex hole safe zones

  // Corner flex hole safe-zone guides
  if (config.showCornerSafeZones) {
    const corners = [
      { x: 24, y: POSTER_SIZE_PT - cornerSafe + 24 },
      { x: POSTER_SIZE_PT - cornerSafe + 24, y: POSTER_SIZE_PT - cornerSafe + 24 },
      { x: 24, y: 24 },
      { x: POSTER_SIZE_PT - cornerSafe + 24, y: 24 },
    ];
    for (const c of corners) {
      page.drawRectangle({
        x: c.x,
        y: c.y,
        width: cornerSafe - 48,
        height: cornerSafe - 48,
        borderColor: borderColor,
        borderWidth: 1,
        borderDashArray: [5, 5],
      });
      page.drawCircle({
        x: c.x + (cornerSafe - 48) / 2,
        y: c.y + (cornerSafe - 48) / 2,
        size: 12,
        borderColor: mutedColor,
        borderWidth: 1,
      });
    }
  }

  // Top Header Banner (inset horizontally past corner safe zones)
  const headerX = cornerSafe + 10;
  const headerW = POSTER_SIZE_PT - (cornerSafe + 10) * 2;
  const headerH = 215;
  const headerY = POSTER_SIZE_PT - margin - headerH;

  page.drawRectangle({
    x: headerX,
    y: headerY,
    width: headerW,
    height: headerH,
    color: primary,
  });

  // Accent bar at bottom of header
  page.drawRectangle({
    x: headerX,
    y: headerY,
    width: headerW,
    height: 10,
    color: accent,
  });

  // Official ShodhVedh Header Meta
  page.drawText("SHODHVEDH 2026-27  |  ANONYMOUS RESEARCH POSTER", {
    x: headerX + 36,
    y: headerY + headerH - 36,
    size: 16,
    font: fontBold,
    color: rgb(0.98, 0.85, 0.35),
  });

  page.drawText(toPdfSafeText(config.header.projectTitle), {
    x: headerX + 36,
    y: headerY + headerH - 92,
    size: 52,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText(toPdfSafeText(config.header.subtitle), {
    x: headerX + 36,
    y: headerY + headerH - 130,
    size: 24,
    font: fontRegular,
    color: rgb(0.92, 0.96, 0.93),
  });

  const codeLabel = config.header.codeNumber.trim()
    ? `Code Number: ${config.header.codeNumber.trim()}`
    : "Code Number: [ ____________ ] (Official Allocation)";

  page.drawText(
    toPdfSafeText(`${config.header.category}   |   ${config.header.level}   |   ${codeLabel}`),
    {
      x: headerX + 36,
      y: headerY + 26,
      size: 18,
      font: fontBold,
      color: rgb(0.98, 0.95, 0.85),
    }
  );

  // Embedded Vector QR Code in Header Right
  const qrSize = 148;
  drawQrVector(
    page,
    config.header.liveUrl,
    headerX + headerW - qrSize - 32,
    headerY + 42,
    qrSize,
    primary
  );
  page.drawText("Scan Live App", {
    x: headerX + headerW - qrSize - 24,
    y: headerY + 20,
    size: 13,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  // Three-Column Grid
  const gridTopY = headerY - 28;
  const footerHeight = 76;
  const gridBottomY = margin + footerHeight + 18;
  const colGap = 28;
  const totalGridW = POSTER_SIZE_PT - margin * 2;
  const colW = (totalGridW - colGap * 2) / 3;

  const fontScaleMult =
    config.fontScale === "compact" ? 0.92 : config.fontScale === "large" ? 1.08 : 1.0;

  const headingSize = Math.round(16 * fontScaleMult);
  const bodySize = Math.round(12.2 * fontScaleMult);
  const lineH = Math.round(16.2 * fontScaleMult);

  for (const colNum of [1, 2, 3] as const) {
    const colX = margin + (colNum - 1) * (colW + colGap);
    let cursorY = gridTopY;

    const colSections = config.sections
      .filter((s) => s.visible && s.column === colNum)
      .sort((a, b) => a.order - b.order);

    for (const sec of colSections) {
      if (cursorY < gridBottomY + 120) break;

      const innerW = colW - 28;
      const summaryLines = wrapText(sec.summary, fontBold, bodySize, innerW);
      const bulletWrapped = sec.bullets.map((b) =>
        wrapText(`* ${b}`, fontRegular, bodySize, innerW)
      );
      const textHeight =
        44 +
        summaryLines.length * lineH +
        8 +
        bulletWrapped.reduce((acc, lines) => acc + lines.length * lineH + 4, 0) +
        14;

      // Estimate diagram space dynamically cleanly inside column
      const estimatedCardH = textHeight + (sec.diagramKey ? 260 : 0);
      if (cursorY - estimatedCardH < gridBottomY && !sec.diagramKey) {
        // draw slightly tighter if near bottom
      }

      // Draw card background after computing exact height
      let diagConsumed = 0;
      const cardTopY = cursorY;

      // Pre-compute diagram vertical consumption on page? Better: reserve card box, render text first, then diagram, and stroke outer border!
      const startContentY = cardTopY - 36;
      let innerY = startContentY;

      // Draw card header strip
      page.drawRectangle({
        x: colX,
        y: cardTopY - 32,
        width: colW,
        height: 32,
        color: primary,
      });
      page.drawText(toPdfSafeText(`${sec.number}. ${sec.title}`).slice(0, 62), {
        x: colX + 14,
        y: cardTopY - 22,
        size: headingSize,
        font: fontBold,
        color: rgb(1, 1, 1),
      });

      innerY -= 16;

      // Render summary
      for (const line of summaryLines) {
        if (innerY < gridBottomY) break;
        page.drawText(line, {
          x: colX + 14,
          y: innerY,
          size: bodySize,
          font: fontBold,
          color: textColor,
        });
        innerY -= lineH;
      }

      innerY -= 4;

      // Render bullets
      for (const bLines of bulletWrapped) {
        for (const bl of bLines) {
          if (innerY < gridBottomY) break;
          page.drawText(bl, {
            x: colX + 14,
            y: innerY,
            size: bodySize,
            font: fontRegular,
            color: textColor,
          });
          innerY -= lineH;
        }
        innerY -= 3;
      }

      if (sec.diagramKey && innerY > gridBottomY + 140) {
        innerY -= 4;
        diagConsumed = drawSectionDiagramInPdf(
          page,
          sec,
          config,
          colX + 12,
          innerY,
          colW - 24,
          { bold: fontBold, regular: fontRegular }
        );
        innerY -= diagConsumed;
      }

      const cardBottomY = Math.max(gridBottomY, innerY - 10);
      page.drawRectangle({
        x: colX,
        y: cardBottomY,
        width: colW,
        height: cardTopY - cardBottomY,
        borderColor,
        borderWidth: 1.4,
      });

      cursorY = cardBottomY - 14;
    }

    // Uploaded custom images placed cleanly in Column 3 bottom if space permits
    if (colNum === 3 && config.uploadedFigures.length > 0 && cursorY > gridBottomY + 130) {
      for (const fig of config.uploadedFigures.slice(0, 2)) {
        if (cursorY < gridBottomY + 130) break;
        try {
          const base64 = fig.dataUrl.split(",")[1] || "";
          const imgBytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
          const embedded =
            fig.mimeType === "image/png"
              ? await pdfDoc.embedPng(imgBytes)
              : await pdfDoc.embedJpg(imgBytes);
          const maxImgW = colW - 28;
          const aspect = embedded.height / Math.max(1, embedded.width);
          const drawH = Math.min(180, maxImgW * aspect);
          const drawW = drawH / aspect;

          page.drawRectangle({
            x: colX,
            y: cursorY - drawH - 36,
            width: colW,
            height: drawH + 36,
            color: surface,
            borderColor,
            borderWidth: 1.4,
          });
          page.drawImage(embedded, {
            x: colX + 14,
            y: cursorY - drawH - 8,
            width: drawW,
            height: drawH,
          });
          page.drawText(toPdfSafeText(fig.caption || "Project Screenshot").slice(0, 64), {
            x: colX + 14,
            y: cursorY - drawH - 26,
            size: 11,
            font: fontBold,
            color: primary,
          });
          cursorY -= drawH + 48;
        } catch {
          // Skip invalid uploaded image bytes safely
        }
      }
    }
  }

  // Bottom Footer Bar (inset past bottom corner hole safe zones)
  const footerX = cornerSafe + 10;
  const footerW = POSTER_SIZE_PT - (cornerSafe + 10) * 2;
  const footerY = margin;
  page.drawRectangle({
    x: footerX,
    y: footerY,
    width: footerW,
    height: footerHeight - 10,
    color: surface,
    borderColor,
    borderWidth: 1.5,
  });
  page.drawText(
    toPdfSafeText(
      `SHODHVEDH 2026-27  |  ${config.header.category}  |  ${config.header.level}  |  Live Prototype: ${config.header.liveUrl}`
    ),
    {
      x: footerX + 28,
      y: footerY + 34,
      size: 15,
      font: fontBold,
      color: primary,
    }
  );
  page.drawText(
    "Anonymous Research Submission (No participant, mentor, or institute identity). Seeded dataset & preliminary k6 evaluation transparently disclosed.",
    {
      x: footerX + 28,
      y: footerY + 13,
      size: 12.5,
      font: fontRegular,
      color: mutedColor,
    }
  );

  return pdfDoc.save();
}
