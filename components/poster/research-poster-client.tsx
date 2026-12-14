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
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEFAULT_POSTER_CONFIG } from "@/lib/poster/default-poster-data";
import { PosterConfig } from "@/lib/poster/poster-types";
import { PosterDiagram } from "@/components/poster/poster-diagrams";
import { PosterEditorDrawer } from "@/components/poster/poster-editor-drawer";
import {
  CM_TO_PT,
  generateResearchPosterPdfBytes,
} from "@/lib/poster/poster-pdf-export";
import { generateResearchPosterPngBlob } from "@/lib/poster/poster-png-export";

const POSTER_STORAGE_KEY = "kisanmarket-shodhvedh-poster-v1";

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
  const [zoom, setZoom] = useState<number>(0.78);
  const [editorOpen, setEditorOpen] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [activeSectionId, setActiveSectionId] = useState<string>("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);

  // Restore saved edits safely after hydration
  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (!mounted || typeof window === "undefined") return;
      try {
        const raw = localStorage.getItem(POSTER_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PosterConfig>;
          if (parsed && parsed.header && Array.isArray(parsed.sections)) {
            setConfig({ ...DEFAULT_POSTER_CONFIG, ...parsed });
          }
        }
      } catch {
        // Ignore malformed local edits cleanly
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Generate QR code for verified production URL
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

  // Listen for browser fullscreen exit
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Tag body while in Print Mode so global @page uses exact 100cm x 100cm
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
      // Quota ignore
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

  const toggleSectionExpand = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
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
      // Fullscreen unavailable in restricted frame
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
      ? "text-[11px]"
      : config.fontScale === "large"
        ? "text-[13px]"
        : "text-[12px]";

  const visibleSections = config.sections.filter((s) => s.visible);

  return (
    <div
      ref={stageRef}
      className="min-h-screen flex flex-col bg-[#EFECE2] text-[#1C241E] print:bg-white"
    >
      {/* Interactive Studio Toolbar (hidden cleanly during Print) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DFD9C8] px-4 py-3 print:hidden">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14452F] hover:text-[#2E7D32] px-2.5 py-1.5 rounded-lg border border-[#DFD9C8] bg-[#FAF8F3]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>KisanMarket AI</span>
            </Link>
            <div>
              <h1 className="font-heading text-sm sm:text-base font-extrabold text-[#14452F]">
                ShodhVedh 2026–27 Interactive Research Poster Studio
              </h1>
              <p className="text-[11px] text-[#4A564D] hidden sm:block">
                100 cm × 100 cm (1:1 Flex Format) • Category IV • UG Level 1 • Anonymity Compliant
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switch */}
            <div className="inline-flex rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] p-0.5">
              <button
                type="button"
                onClick={() => setMode("interactive")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  mode === "interactive"
                    ? "bg-[#14452F] text-white"
                    : "text-[#4A564D] hover:text-[#1C241E]"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Interactive</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("print")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  mode === "print"
                    ? "bg-[#14452F] text-white"
                    : "text-[#4A564D] hover:text-[#1C241E]"
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print View</span>
              </button>
            </div>

            {/* Zoom */}
            {!isPrint && (
              <div className="hidden md:flex items-center gap-1 rounded-xl border border-[#DFD9C8] bg-white px-2 py-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                  className="p-1 rounded hover:bg-[#EFECE2]"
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
                  className="p-1 rounded hover:bg-[#EFECE2]"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="p-1 rounded hover:bg-[#EFECE2] ml-1"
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
              className="h-9 px-3 rounded-xl border-[#14452F]/35 text-[#14452F] font-bold text-xs gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Poster</span>
            </Button>

            <Button
              type="button"
              size="sm"
              disabled={exportingPdf}
              onClick={handleExportPdf}
              className="h-9 px-3.5 rounded-xl bg-[#14452F] hover:bg-[#0E3423] text-white font-bold text-xs gap-1.5"
            >
              {exportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              <span>Export 100×100cm PDF</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={exportingPng}
              onClick={handleExportPng}
              className="h-9 px-3 rounded-xl border-[#DFD9C8] text-[#1C241E] font-bold text-xs gap-1.5"
            >
              {exportingPng ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImageDown className="w-3.5 h-3.5" />
              )}
              <span>PNG</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleBrowserPrint}
              className="h-9 px-3 rounded-xl border-[#DFD9C8] text-[#1C241E] font-bold text-xs gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Banner</span>
            </Button>
          </div>
        </div>

        {/* Section Quick-Jump Bar (Interactive only) */}
        {!isPrint && (
          <div className="max-w-[1600px] mx-auto mt-2.5 pt-2 border-t border-[#EFECE2] flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="text-[11px] font-bold text-[#4A564D] shrink-0 mr-1">
              Jump to Section:
            </span>
            {visibleSections
              .slice()
              .sort((a, b) => Number(a.number) - Number(b.number))
              .map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors ${
                    activeSectionId === sec.id
                      ? "bg-[#14452F] text-white"
                      : "bg-[#FAF8F3] hover:bg-[#EFECE2] text-[#1C241E] border border-[#DFD9C8]"
                  }`}
                >
                  {sec.number}. {sec.title.split("(")[0].trim()}
                </button>
              ))}
          </div>
        )}
      </header>

      {/* Export Feedback Notices */}
      {(statusMessage || errorMessage) && (
        <div className="max-w-4xl mx-auto px-4 pt-3 print:hidden">
          {statusMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#14452F] flex items-center justify-between gap-3">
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
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#B91C1C] flex items-center justify-between gap-3">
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

      {/* Square 1:1 Poster Canvas Wrapper */}
      <main className="flex-1 overflow-auto p-4 sm:p-6 flex justify-center items-start print:p-0 print:overflow-visible">
        <div
          className="origin-top transition-transform duration-150 print:transform-none!"
          style={
            isPrint
              ? undefined
              : {
                  transform: `scale(${zoom})`,
                  marginBottom: `${(zoom - 1) * 1600}px`,
                }
          }
        >
          {/* THE ACTUAL 1:1 ACADEMIC POSTER (Fixed 1600x1600px on screen, 100cm x 100cm in @media print) */}
          <article
            id="shodhvedh-poster-canvas"
            className="km-poster-sheet relative w-[1600px] min-h-[1600px] shadow-2xl border print:shadow-none print:border-0 flex flex-col justify-between p-[48px] print:w-[100cm] print:h-[100cm] print:min-h-[100cm] print:p-[3cm]"
            style={{
              backgroundColor: config.palette.background,
              borderColor: config.palette.border,
              color: config.palette.text,
            }}
          >
            {/* 4-Corner Flex Grommet Safe-Zone Overlays (6cm x 6cm equivalent) */}
            {config.showCornerSafeZones && (
              <>
                {[
                  "top-3 left-3",
                  "top-3 right-3",
                  "bottom-3 left-3",
                  "bottom-3 right-3",
                ].map((pos) => (
                  <div
                    key={pos}
                    aria-hidden="true"
                    className={`pointer-events-none absolute ${pos} w-20 h-20 rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-[9px] font-bold uppercase tracking-wider opacity-70`}
                    style={{
                      borderColor: config.palette.border,
                      color: config.palette.mutedText,
                    }}
                  >
                    <span className="w-3.5 h-3.5 rounded-full border-2 mb-1" style={{ borderColor: config.palette.mutedText }} />
                    <span>Corner Safe</span>
                  </div>
                ))}
              </>
            )}

            {/* POSTER HEADER (horizontally inset past top-left & top-right corner safe zones) */}
            <div
              className="mx-20 rounded-2xl overflow-hidden shadow-sm border-b-4 shrink-0"
              style={{
                backgroundColor: config.palette.primary,
                borderBottomColor: config.palette.accent,
              }}
            >
              <div className="px-8 py-6 flex items-center justify-between gap-6">
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-white/15 text-[#FDE68A] text-xs font-extrabold tracking-wider uppercase">
                      ShodhVedh 2026–27 Official Research Poster
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white/15 text-white text-xs font-bold flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-[#FACC15]" />
                      <span>100% Anonymous (No Personal / Institute Info)</span>
                    </span>
                  </div>

                  <h1 className="font-heading text-5xl font-black tracking-tight text-white">
                    {config.header.projectTitle}
                  </h1>
                  <p className="text-xl font-medium text-[#E4EFE7]">
                    {config.header.subtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-bold">
                    <span className="px-3 py-1.5 rounded-lg bg-[#0E3423] text-[#FEF3C7] border border-white/15">
                      {config.header.category}
                    </span>
                    <span className="px-3 py-1.5 rounded-lg bg-[#0E3423] text-white border border-white/15">
                      {config.header.level}
                    </span>
                    <span className="px-3 py-1.5 rounded-lg bg-white text-[#14452F] font-extrabold">
                      Code Number:{" "}
                      {config.header.codeNumber.trim()
                        ? config.header.codeNumber.trim()
                        : "[ ________________ ]"}
                    </span>
                  </div>
                </div>

                {/* Live Deployment QR Code Box */}
                <div className="bg-white rounded-2xl p-3 flex flex-col items-center gap-1.5 shrink-0 shadow-xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR code linking to ${config.header.liveUrl}`}
                      className="w-28 h-28"
                    />
                  ) : (
                    <div className="w-28 h-28 bg-[#EFECE2] rounded-lg animate-pulse" />
                  )}
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#14452F]">
                    Live Prototype QR
                  </span>
                  <span className="text-[9px] text-[#4A564D] max-w-[120px] truncate">
                    {config.header.liveUrl.replace(/^https?:\/\//, "")}
                  </span>
                </div>
              </div>
            </div>

            {/* 3-COLUMN ACADEMIC POSTER BODY */}
            <div className="flex-1 grid grid-cols-3 gap-5 py-5 items-start">
              {([1, 2, 3] as const).map((colNum) => {
                const colSections = visibleSections
                  .filter((s) => s.column === colNum)
                  .sort((a, b) => a.order - b.order);

                return (
                  <div key={colNum} className="space-y-4">
                    {colSections.map((sec) => {
                      const isExpanded = !isPrint && Boolean(expandedSections[sec.id]);
                      const isSelected = !isPrint && activeSectionId === sec.id;

                      return (
                        <section
                          key={sec.id}
                          id={`poster-sec-${sec.id}`}
                          onClick={() => !isPrint && setActiveSectionId(sec.id)}
                          className={`rounded-2xl border overflow-hidden shadow-2xs transition-shadow ${
                            isSelected ? "ring-2" : ""
                          }`}
                          style={{
                            backgroundColor: config.palette.surface,
                            borderColor: isSelected ? config.palette.accent : config.palette.border,
                          }}
                        >
                          {/* Section Header Bar */}
                          <div
                            className="px-4 py-2 flex items-center justify-between gap-2"
                            style={{ backgroundColor: config.palette.primary }}
                          >
                            <h2 className="font-heading text-sm font-extrabold text-white tracking-tight">
                              {sec.number}. {sec.title}
                            </h2>
                            {!isPrint && sec.technicalDetail && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleSectionExpand(sec.id);
                                }}
                                className="text-[10px] font-bold text-[#FDE68A] hover:underline flex items-center gap-0.5 shrink-0"
                              >
                                <span>{isExpanded ? "Hide Note" : "Evidence"}</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                            )}
                          </div>

                          {/* Card Body */}
                          <div className={`p-3.5 space-y-2.5 leading-snug ${fontSizeClass}`}>
                            <p className="font-semibold" style={{ color: config.palette.text }}>
                              {sec.summary}
                            </p>

                            <ul className="space-y-1 pl-4 list-disc" style={{ color: config.palette.text }}>
                              {sec.bullets.map((bullet, bIdx) => (
                                <li key={bIdx}>{bullet}</li>
                              ))}
                            </ul>

                            {isExpanded && sec.technicalDetail && (
                              <div
                                className="p-2.5 rounded-xl border text-[11px]"
                                style={{
                                  backgroundColor: config.palette.background,
                                  borderColor: config.palette.border,
                                  color: config.palette.primary,
                                }}
                              >
                                <strong>Codebase Traceability:</strong> {sec.technicalDetail}
                              </div>
                            )}

                            {sec.diagramKey && (
                              <div className="pt-1.5 border-t" style={{ borderColor: config.palette.border }}>
                                <PosterDiagram
                                  diagramKey={sec.diagramKey}
                                  config={config}
                                  isPrintMode={isPrint}
                                />
                              </div>
                            )}
                          </div>
                        </section>
                      );
                    })}

                    {/* Uploaded User Screenshots rendered cleanly in Column 3 */}
                    {colNum === 3 &&
                      config.uploadedFigures.map((fig) => (
                        <figure
                          key={fig.id}
                          className="rounded-2xl border overflow-hidden p-3 space-y-2"
                          style={{
                            backgroundColor: config.palette.surface,
                            borderColor: config.palette.border,
                          }}
                        >
                          <img
                            src={fig.dataUrl}
                            alt={fig.caption}
                            className="w-full max-h-48 object-contain rounded-xl border"
                            style={{ borderColor: config.palette.border }}
                          />
                          <figcaption
                            className="text-xs font-bold text-center"
                            style={{ color: config.palette.primary }}
                          >
                            Figure: {fig.caption}
                          </figcaption>
                        </figure>
                      ))}
                  </div>
                );
              })}
            </div>

            {/* POSTER FOOTER (inset past bottom corner safe zones) */}
            <footer
              className="mx-20 rounded-xl border px-6 py-3 flex items-center justify-between gap-4 shrink-0"
              style={{
                backgroundColor: config.palette.surface,
                borderColor: config.palette.border,
              }}
            >
              <div className="text-xs font-bold" style={{ color: config.palette.primary }}>
                SHODHVEDH 2026–27 • {config.header.category} • {config.header.level}
              </div>
              <div className="text-[11px] font-medium" style={{ color: config.palette.mutedText }}>
                Exact 1:1 Poster (100 cm × 100 cm) • Evaluated on Seeded Data &amp; Preliminary k6 Run • Code No.:{" "}
                {config.header.codeNumber.trim() || "________"}
              </div>
            </footer>
          </article>
        </div>
      </main>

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
