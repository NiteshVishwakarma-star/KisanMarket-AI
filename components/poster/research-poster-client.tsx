"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { PDFDocument } from "pdf-lib";
import {
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Printer,
  FileDown,
  ImageDown,
  Pencil,
  Eye,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { DEFAULT_POSTER_CONFIG } from "@/lib/poster/default-poster-data";
import { PosterConfig, PosterVisualKey } from "@/lib/poster/poster-types";
import { PosterVisualBlock } from "@/components/poster/poster-diagrams";
import { PosterEditorDrawer } from "@/components/poster/poster-editor-drawer";
import {
  CM_TO_PT,
  generateResearchPosterPdfBytes,
} from "@/lib/poster/poster-pdf-export";
import { generateResearchPosterPngBlob } from "@/lib/poster/poster-png-export";

const POSTER_STORAGE_KEY = "kisanmarket-shodhvedh-poster-v2";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ResearchPosterClient() {
  const [config, setConfig] = useState<PosterConfig>(DEFAULT_POSTER_CONFIG);
  const [mode, setMode] = useState<"interactive" | "print">("interactive");
  const [zoom, setZoom] = useState<number>(0.76);
  const [editorOpen, setEditorOpen] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string>("");
  const [expandedVisual, setExpandedVisual] = useState<{
    key: PosterVisualKey;
    title: string;
  } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (!mounted || typeof window === "undefined") return;
      try {
        const raw = localStorage.getItem(POSTER_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PosterConfig>;
          if (parsed && parsed.header && Array.isArray(parsed.sections) && parsed.tables) {
            setConfig({ ...DEFAULT_POSTER_CONFIG, ...parsed });
          }
        }
      } catch {
        // Ignore stale or invalid saved poster JSON
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const targetUrl = config.header.liveUrl || "https://kisan-market-ai.vercel.app";
    QRCode.toDataURL(targetUrl, {
      margin: 1,
      width: 240,
      color: { dark: config.palette.primary, light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Ignore QR fallback cleanly
      });
    return () => {
      active = false;
    };
  }, [config.header.liveUrl, config.palette.primary]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    document.body.classList.add("km-poster-page");
    return () => {
      document.body.classList.remove("km-poster-page");
    };
  }, []);

  const handleConfigChange = (next: PosterConfig) => {
    setConfig(next);
    try {
      localStorage.setItem(POSTER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleRestoreDefaults = () => {
    setConfig(DEFAULT_POSTER_CONFIG);
    try {
      localStorage.removeItem(POSTER_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setStatusMessage("Restored original verified ShodhVedh poster content.");
  };

  const scrollToSection = (id: string) => {
    setActiveSectionId(id);
    const el = document.getElementById(`poster-sec-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const toggleFullscreen = async () => {
    if (!stageRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await stageRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignored in embedded frame
    }
  };

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const pdfBytes = await generateResearchPosterPdfBytes(config);
      const parsed = await PDFDocument.load(pdfBytes);
      const page0 = parsed.getPage(0);
      const wCm = (page0.getWidth() / CM_TO_PT).toFixed(2);
      const hCm = (page0.getHeight() / CM_TO_PT).toFixed(2);

      const copy = new Uint8Array(pdfBytes);
      const blob = new Blob([copy.buffer], { type: "application/pdf" });
      triggerDownload(blob, "KisanMarket-AI-ShodhVedh-Poster-100cm.pdf");
      setStatusMessage(
        `Exported verified 1:1 vector PDF (${wCm} cm × ${hCm} cm, ${Math.round(
          pdfBytes.length / 1024
        )} KB).`
      );
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to generate 100cm × 100cm PDF."
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportPng = async () => {
    if (exportingPng) return;
    setExportingPng(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const blob = await generateResearchPosterPngBlob(config);
      triggerDownload(blob, "KisanMarket-AI-ShodhVedh-Poster-Preview.png");
      setStatusMessage("Exported high-resolution square PNG preview (2400 × 2400 px).");
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to generate PNG preview."
      );
    } finally {
      setExportingPng(false);
    }
  };

  const handleBrowserPrint = () => {
    setMode("print");
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const isPrint = mode === "print";
  const fontSizeClass =
    config.fontScale === "compact"
      ? "text-[10.5px]"
      : config.fontScale === "large"
        ? "text-[12.5px]"
        : "text-[11.5px]";

  const visibleSections = config.sections.filter((s) => s.visible);

  return (
    <div
      ref={stageRef}
      className="min-h-screen flex flex-col bg-[#E5ECE6] dark:bg-background text-[#18221B] dark:text-foreground print:bg-white"
    >
      {/* Interactive Studio Toolbar */}
      <header className="sticky top-0 z-40 bg-white dark:bg-card border-b border-[#B7CEBE] dark:border-border px-4 py-2.5 print:hidden">
        <div className="max-w-[1640px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14452F] dark:text-emerald-300 px-2.5 py-1.5 rounded border border-[#B7CEBE] dark:border-border bg-[#EDF5EE] dark:bg-muted"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>KisanMarket AI</span>
            </Link>
            <div>
              <h1 className="font-heading text-sm sm:text-base font-extrabold text-[#14452F] dark:text-emerald-300">
                ShodhVedh 2026–27 Academic Poster Studio
              </h1>
              <p className="text-[11px] text-[#47584D] dark:text-muted-foreground hidden sm:block">
                100 cm × 100 cm (1:1 Flex) • Category IV • UG Level 1 • Zero Identity Disclosure
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeSwitcher />
            <div className="inline-flex rounded border border-[#B7CEBE] dark:border-border bg-[#F4F8F4] dark:bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setMode("interactive")}
                className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 ${
                  mode === "interactive" ? "bg-[#14452F] text-white" : "text-[#47584D]"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Interactive</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("print")}
                className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 ${
                  mode === "print" ? "bg-[#14452F] text-white" : "text-[#47584D]"
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print View</span>
              </button>
            </div>

            {!isPrint && (
              <div className="hidden md:flex items-center gap-1 rounded border border-[#B7CEBE] bg-white px-2 py-0.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                  className="p-1 rounded hover:bg-[#EDF5EE]"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold tabular-nums w-11 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                  className="p-1 rounded hover:bg-[#EDF5EE]"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="p-1 rounded hover:bg-[#EDF5EE] ml-0.5"
                  aria-label="Toggle fullscreen"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditorOpen(true)}
              className="h-8 px-3 rounded border-[#14452F] text-[#14452F] font-bold text-xs gap-1"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Poster / Tables</span>
            </Button>

            <Button
              type="button"
              size="sm"
              disabled={exportingPdf}
              onClick={handleExportPdf}
              className="h-8 px-3 rounded bg-[#14452F] hover:bg-[#0E3423] text-white font-bold text-xs gap-1"
            >
              {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
              <span>Export 100×100cm PDF</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={exportingPng}
              onClick={handleExportPng}
              className="h-8 px-2.5 rounded border-[#B7CEBE] text-[#18221B] font-bold text-xs gap-1"
            >
              {exportingPng ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageDown className="w-3.5 h-3.5" />}
              <span>PNG</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleBrowserPrint}
              className="h-8 px-2.5 rounded border-[#B7CEBE] text-[#18221B] font-bold text-xs gap-1"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Banner</span>
            </Button>
          </div>
        </div>

        {/* Section Quick-Jump Bar */}
        {!isPrint && (
          <div className="max-w-[1640px] mx-auto mt-2 pt-1.5 border-t border-[#EDF5EE] flex items-center gap-1 overflow-x-auto pb-0.5">
            <span className="text-[10.5px] font-bold text-[#47584D] shrink-0 mr-1">
              Sections:
            </span>
            {visibleSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`px-2 py-0.5 rounded text-[10.5px] font-bold shrink-0 transition-colors ${
                  activeSectionId === sec.id
                    ? "bg-[#14452F] text-white"
                    : "bg-[#F4F8F4] hover:bg-[#EDF5EE] text-[#18221B] border border-[#B7CEBE]"
                }`}
              >
                {sec.code}. {sec.title.split("&")[0].trim()}
              </button>
            ))}
          </div>
        )}
      </header>

      {(statusMessage || errorMessage) && (
        <div className="max-w-4xl mx-auto px-4 pt-2 print:hidden">
          {statusMessage && (
            <div className="p-2.5 rounded bg-emerald-50 border border-emerald-300 text-xs font-semibold text-[#14452F] flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
                {statusMessage}
              </span>
              <button type="button" onClick={() => setStatusMessage("")} className="underline">
                Dismiss
              </button>
            </div>
          )}
          {errorMessage && (
            <div className="p-2.5 rounded bg-orange-50 border border-[#C2410C] text-xs font-semibold text-[#C2410C] flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {errorMessage}
              </span>
              <button type="button" onClick={() => setErrorMessage("")} className="underline">
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {/* Dense Square 1:1 Poster Viewport */}
      <main className="flex-1 overflow-auto p-3 sm:p-5 flex justify-center items-start print:p-0 print:overflow-visible">
        <div
          className="origin-top transition-transform duration-150 print:transform-none!"
          style={
            isPrint
              ? undefined
              : {
                  transform: `scale(${zoom})`,
                  marginBottom: `${(zoom - 1) * 1680}px`,
                }
          }
        >
          <article
            id="shodhvedh-poster-canvas"
            className="km-poster-sheet relative w-[1680px] min-h-[1680px] shadow-xl border print:shadow-none print:border-0 flex flex-col justify-between p-[36px] print:w-[100cm] print:h-[100cm] print:min-h-[100cm] print:p-[2.6cm]"
            style={{
              backgroundColor: config.palette.background,
              borderColor: config.palette.border,
              color: config.palette.text,
            }}
          >
            {/* 4-Corner Flex Grommet Safe Zones */}
            {config.showCornerSafeZones && (
              <>
                {["top-2 left-2", "top-2 right-2", "bottom-2 left-2", "bottom-2 right-2"].map(
                  (pos) => (
                    <div
                      key={pos}
                      aria-hidden="true"
                      className={`pointer-events-none absolute ${pos} w-16 h-16 border border-dashed rounded-[4px] flex flex-col items-center justify-center text-[8px] font-bold uppercase tracking-wider opacity-75`}
                      style={{
                        borderColor: config.palette.accent,
                        color: config.palette.accent,
                      }}
                    >
                      <span className="w-3 h-3 rounded-full border mb-0.5" style={{ borderColor: config.palette.accent }} />
                      <span>Safe Zone</span>
                    </div>
                  )
                )}
              </>
            )}

            {/* COMPACT ACADEMIC HEADER (inset from left/right corner safe zones) */}
            <div
              className="mx-16 border-b-[4px] rounded-[4px] shrink-0"
              style={{
                backgroundColor: config.palette.primary,
                borderBottomColor: config.palette.accent,
              }}
            >
              <div className="px-6 py-4 flex items-center justify-between gap-5">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                    <span className="px-2 py-0.5 rounded-[3px] bg-white/15 text-[#FDE68A]">
                      ShodhVedh 2026–27 Academic Poster (100 cm × 100 cm)
                    </span>
                    <span className="px-2 py-0.5 rounded-[3px] bg-white/15 text-white">
                      Annexure 1 Anonymous Submission
                    </span>
                  </div>

                  <h1 className="font-heading text-4xl font-black tracking-tight text-white">
                    {config.header.projectTitle}
                  </h1>
                  <p className="text-lg font-medium text-[#E4EFE7]">{config.header.subtitle}</p>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs font-bold">
                    <span className="px-2.5 py-1 rounded-[3px] bg-[#0B2D1E] text-white border border-white/15">
                      {config.header.category}
                    </span>
                    <span className="px-2.5 py-1 rounded-[3px] bg-[#0B2D1E] text-white border border-white/15">
                      {config.header.level}
                    </span>
                    <span className="px-2.5 py-1 rounded-[3px] bg-white text-[#14452F] font-extrabold">
                      Code Number:{" "}
                      {config.header.codeNumber.trim()
                        ? config.header.codeNumber.trim()
                        : "[ ______________ ]"}
                    </span>
                  </div>
                </div>

                {/* Live App QR Block */}
                <div className="bg-white rounded-[4px] p-2 flex flex-col items-center gap-1 shrink-0 border" style={{ borderColor: config.palette.border }}>
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR linking to ${config.header.liveUrl}`}
                      className="w-24 h-24"
                    />
                  ) : (
                    <div className="w-24 h-24 bg-[#EDF5EE]" />
                  )}
                  <span className="text-[9.5px] font-extrabold uppercase text-[#14452F]">
                    Verified Live App QR
                  </span>
                </div>
              </div>
            </div>

            {/* 3-COLUMN DENSE RESEARCH GRID */}
            <div className="flex-1 grid grid-cols-3 gap-3.5 py-3.5 items-start">
              {([1, 2, 3] as const).map((colNum) => {
                const colSections = visibleSections
                  .filter((s) => s.column === colNum)
                  .sort((a, b) => a.order - b.order);

                return (
                  <div key={colNum} className="space-y-3">
                    {colSections.map((sec) => {
                      const isSelected = !isPrint && activeSectionId === sec.id;
                      return (
                        <section
                          key={sec.id}
                          id={`poster-sec-${sec.id}`}
                          onClick={() => !isPrint && setActiveSectionId(sec.id)}
                          className="border rounded-[4px] overflow-hidden"
                          style={{
                            backgroundColor: config.palette.surface,
                            borderColor: isSelected ? config.palette.accent : config.palette.border,
                            boxShadow: isSelected ? `0 0 0 2px ${config.palette.accent}` : undefined,
                          }}
                        >
                          {/* Structured Academic Header Strip */}
                          <div
                            className="px-3 py-1.5 flex items-center justify-between gap-2 border-b"
                            style={{
                              backgroundColor: config.palette.primary,
                              borderBottomColor: config.palette.accent,
                            }}
                          >
                            <h2 className="font-heading text-[12.5px] font-extrabold text-white tracking-tight uppercase">
                              {sec.code}. {sec.title}
                            </h2>
                          </div>

                          <div className={`p-2.5 space-y-2 leading-snug ${fontSizeClass}`}>
                            {sec.summary && (
                              <p className="font-medium" style={{ color: config.palette.text }}>
                                {sec.summary}
                              </p>
                            )}

                            {sec.bullets.length > 0 && (
                              <ul className="space-y-0.5 pl-4 list-disc" style={{ color: config.palette.text }}>
                                {sec.bullets.map((b, idx) => (
                                  <li key={idx}>{b}</li>
                                ))}
                              </ul>
                            )}

                            {sec.visualKey && (
                              <PosterVisualBlock
                                visualKey={sec.visualKey}
                                config={config}
                                isPrintMode={isPrint}
                                onExpand={(key, title) => setExpandedVisual({ key, title })}
                              />
                            )}
                          </div>
                        </section>
                      );
                    })}

                    {/* Uploaded Figures (Col 3 bottom) */}
                    {colNum === 3 &&
                      config.uploadedFigures.map((fig) => (
                        <figure
                          key={fig.id}
                          className="border rounded-[4px] p-2 space-y-1"
                          style={{
                            backgroundColor: config.palette.surface,
                            borderColor: config.palette.border,
                          }}
                        >
                          <img
                            src={fig.dataUrl}
                            alt={fig.caption}
                            className="w-full max-h-40 object-contain rounded-[2px] border"
                            style={{ borderColor: config.palette.border }}
                          />
                          <figcaption
                            className="text-[10px] font-bold text-center"
                            style={{ color: config.palette.primary }}
                          >
                            Fig: {fig.caption}
                          </figcaption>
                        </figure>
                      ))}
                  </div>
                );
              })}
            </div>

            {/* FOOTER WITH VERIFIED REFERENCES */}
            <footer
              className="mx-16 border rounded-[4px] px-4 py-2 space-y-1 shrink-0"
              style={{
                backgroundColor: config.palette.surface,
                borderColor: config.palette.border,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold" style={{ color: config.palette.primary }}>
                <span>
                  REFERENCES &amp; VERIFIED DATA LINEAGE • Live URL: {config.header.liveUrl}
                </span>
                <span>
                  ShodhVedh 2026–27 • {config.header.category} • {config.header.level} • Code No.:{" "}
                  {config.header.codeNumber.trim() || "________"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 text-[9px]" style={{ color: config.palette.mutedText }}>
                {config.infographics.references.map((ref, idx) => (
                  <span key={idx} className="truncate">
                    {ref}
                  </span>
                ))}
              </div>
            </footer>
          </article>
        </div>
      </main>

      {/* Expandable Diagram / Table / Chart Modal */}
      {expandedVisual && !isPrint && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 print:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#B7CEBE] rounded-[6px] max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3 bg-[#EDF5EE] border-b border-[#B7CEBE] flex items-center justify-between">
              <h3 className="font-heading text-sm font-extrabold text-[#14452F]">
                Expanded View: {expandedVisual.title}
              </h3>
              <button
                type="button"
                onClick={() => setExpandedVisual(null)}
                className="p-1.5 rounded border border-[#B7CEBE] bg-white"
                aria-label="Close expanded view"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <PosterVisualBlock
                visualKey={expandedVisual.key}
                config={config}
                isPrintMode={false}
              />
            </div>
          </div>
        </div>
      )}

      {editorOpen && !isPrint && (
        <PosterEditorDrawer
          config={config}
          onChange={handleConfigChange}
          onReset={handleRestoreDefaults}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </div>
  );
}
