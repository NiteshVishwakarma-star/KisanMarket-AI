"use client";

import React, { useState } from "react";
import {
  X,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Upload,
  Trash2,
  Palette,
  LayoutList,
  BarChart3,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { POSTER_PALETTES } from "@/lib/poster/default-poster-data";
import {
  PosterColumn,
  PosterConfig,
  PosterFontScale,
} from "@/lib/poster/poster-types";

interface PosterEditorDrawerProps {
  config: PosterConfig;
  onChange: (next: PosterConfig) => void;
  onReset: () => void;
  onClose: () => void;
}

type EditorTab = "header" | "sections" | "diagrams" | "media";

export function PosterEditorDrawer({
  config,
  onChange,
  onReset,
  onClose,
}: PosterEditorDrawerProps) {
  const [tab, setTab] = useState<EditorTab>("header");
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    config.sections[0]?.id || ""
  );

  const selectedSection = config.sections.find((s) => s.id === selectedSectionId);

  const updateSection = (id: string, patch: Partial<(typeof config.sections)[number]>) => {
    onChange({
      ...config,
      sections: config.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const moveSectionOrder = (id: string, direction: -1 | 1) => {
    const target = config.sections.find((s) => s.id === id);
    if (!target) return;
    const sameCol = config.sections
      .filter((s) => s.column === target.column)
      .sort((a, b) => a.order - b.order);
    const idx = sameCol.findIndex((s) => s.id === id);
    const swapIdx = idx + direction;
    if (swapIdx < 0 || swapIdx >= sameCol.length) return;

    const swapped = [...sameCol];
    const tmp = swapped[idx];
    swapped[idx] = swapped[swapIdx];
    swapped[swapIdx] = tmp;

    const reorderedMap = new Map<string, number>();
    swapped.forEach((item, i) => reorderedMap.set(item.id, i + 1));

    onChange({
      ...config,
      sections: config.sections.map((s) =>
        reorderedMap.has(s.id) ? { ...s, order: reorderedMap.get(s.id)! } : s
      ),
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "image/png" && file.type !== "image/jpeg") {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      onChange({
        ...config,
        uploadedFigures: [
          ...config.uploadedFigures,
          {
            id: `${Date.now()}`,
            caption: file.name.replace(/\.[^.]+$/, ""),
            dataUrl,
            mimeType: file.type as "image/png" | "image/jpeg",
          },
        ],
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <aside className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-white border-l border-[#DFD9C8] shadow-2xl flex flex-col print:hidden">
      {/* Drawer Header */}
      <div className="px-5 py-4 bg-[#FAF8F3] border-b border-[#DFD9C8] flex items-center justify-between gap-2">
        <div>
          <h2 className="font-heading font-extrabold text-base text-[#14452F]">
            Edit Research Poster
          </h2>
          <p className="text-xs text-[#4A564D]">
            All edits update interactive preview, PNG &amp; 100cm PDF exports live.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-xl text-[#4A564D] hover:bg-[#EFECE2]"
          aria-label="Close poster editor"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1 p-2 bg-[#F7F5EE] border-b border-[#DFD9C8] text-xs font-bold">
        {[
          { key: "header", label: "Theme", icon: Palette },
          { key: "sections", label: "Sections", icon: LayoutList },
          { key: "diagrams", label: "Charts", icon: BarChart3 },
          { key: "media", label: "Images", icon: ImageIcon },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as EditorTab)}
              className={`py-2 px-1.5 rounded-lg flex flex-col items-center gap-1 transition-colors ${
                active ? "bg-[#14452F] text-white" : "text-[#4A564D] hover:bg-[#EFECE2]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Editor Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
        {tab === "header" && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#1C241E]">Project Title</label>
              <input
                type="text"
                value={config.header.projectTitle}
                onChange={(e) =>
                  onChange({
                    ...config,
                    header: { ...config.header, projectTitle: e.target.value },
                  })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#1C241E]">Subtitle</label>
              <input
                type="text"
                value={config.header.subtitle}
                onChange={(e) =>
                  onChange({
                    ...config,
                    header: { ...config.header, subtitle: e.target.value },
                  })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#1C241E]">
                Official Allocation Code Number (Leave blank if pending)
              </label>
              <input
                type="text"
                value={config.header.codeNumber}
                onChange={(e) =>
                  onChange({
                    ...config,
                    header: { ...config.header, codeNumber: e.target.value },
                  })
                }
                placeholder="e.g. UG-AG-042 (blank keeps official box)"
                className="w-full h-10 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#1C241E]">QR Target Live URL</label>
              <input
                type="url"
                value={config.header.liveUrl}
                onChange={(e) =>
                  onChange({
                    ...config,
                    header: { ...config.header, liveUrl: e.target.value },
                  })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#1C241E]">Colour Palette</label>
              <div className="space-y-2">
                {POSTER_PALETTES.map((pal) => {
                  const selected = config.palette.id === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => onChange({ ...config, palette: pal })}
                      className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-xs font-semibold ${
                        selected
                          ? "border-[#14452F] bg-[#EFECE2] text-[#14452F]"
                          : "border-[#DFD9C8] bg-white text-[#1C241E]"
                      }`}
                    >
                      <span>{pal.name}</span>
                      <span className="flex items-center gap-1">
                        <span className="w-4 h-4 rounded-full border" style={{ backgroundColor: pal.primary }} />
                        <span className="w-4 h-4 rounded-full border" style={{ backgroundColor: pal.secondary }} />
                        <span className="w-4 h-4 rounded-full border" style={{ backgroundColor: pal.accent }} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#1C241E]">Typography Scale (1m Legibility)</label>
              <div className="grid grid-cols-3 gap-2">
                {(["compact", "standard", "large"] as PosterFontScale[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => onChange({ ...config, fontScale: sc })}
                    className={`py-2 rounded-xl border text-xs font-bold capitalize ${
                      config.fontScale === sc
                        ? "bg-[#14452F] text-white border-[#14452F]"
                        : "bg-white text-[#1C241E] border-[#DFD9C8]"
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-2 text-xs font-semibold text-[#1C241E] cursor-pointer">
              <input
                type="checkbox"
                checked={config.showCornerSafeZones}
                onChange={(e) =>
                  onChange({ ...config, showCornerSafeZones: e.target.checked })
                }
                className="w-4 h-4 accent-[#14452F]"
              />
              <span>Show 4-Corner Flex Hole Safe Zones (Annexure 1)</span>
            </label>
          </div>
        )}

        {tab === "sections" && (
          <div className="space-y-4">
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 border border-[#DFD9C8] rounded-xl p-2 bg-[#FAF8F3]">
              {config.sections
                .slice()
                .sort((a, b) => a.column - b.column || a.order - b.order)
                .map((sec) => (
                  <div
                    key={sec.id}
                    className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                      selectedSectionId === sec.id
                        ? "bg-[#14452F] text-white"
                        : "bg-white text-[#1C241E] border border-[#EFECE2]"
                    }`}
                    onClick={() => setSelectedSectionId(sec.id)}
                  >
                    <span className="truncate font-semibold">
                      [C{sec.column}] {sec.number}. {sec.title}
                    </span>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => moveSectionOrder(sec.id, -1)}
                        className="p-1 rounded hover:bg-black/10"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSectionOrder(sec.id, 1)}
                        className="p-1 rounded hover:bg-black/10"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSection(sec.id, { visible: !sec.visible })}
                        className="p-1 rounded hover:bg-black/10"
                        title={sec.visible ? "Hide section" : "Show section"}
                      >
                        {sec.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-60" />}
                      </button>
                    </div>
                  </div>
                ))}
            </div>

            {selectedSection && (
              <div className="space-y-3 pt-2 border-t border-[#EFECE2]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#14452F]">
                    Editing Section {selectedSection.number}
                  </span>
                  <div className="flex items-center gap-1 text-xs">
                    {([1, 2, 3] as PosterColumn[]).map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => updateSection(selectedSection.id, { column: col })}
                        className={`px-2 py-0.5 rounded font-bold border ${
                          selectedSection.column === col
                            ? "bg-[#14452F] text-white border-[#14452F]"
                            : "bg-white text-[#4A564D] border-[#DFD9C8]"
                        }`}
                      >
                        Col {col}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#1C241E]">Section Heading</label>
                  <input
                    type="text"
                    value={selectedSection.title}
                    onChange={(e) =>
                      updateSection(selectedSection.id, { title: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-[#DFD9C8] bg-[#FAF8F3] text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#1C241E]">Summary Paragraph</label>
                  <textarea
                    rows={3}
                    value={selectedSection.summary}
                    onChange={(e) =>
                      updateSection(selectedSection.id, { summary: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg border border-[#DFD9C8] bg-[#FAF8F3] text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#1C241E]">
                    Bullet Points (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={selectedSection.bullets.join("\n")}
                    onChange={(e) =>
                      updateSection(selectedSection.id, {
                        bullets: e.target.value.split(/\r?\n/).filter((l) => l.trim().length > 0),
                      })
                    }
                    className="w-full p-2.5 rounded-lg border border-[#DFD9C8] bg-[#FAF8F3] text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "diagrams" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#14452F]">Diagram Titles</h3>
              <input
                type="text"
                value={config.diagrams.systemArchTitle}
                onChange={(e) =>
                  onChange({
                    ...config,
                    diagrams: { ...config.diagrams, systemArchTitle: e.target.value },
                  })
                }
                className="w-full h-9 px-3 rounded-lg border border-[#DFD9C8] bg-[#FAF8F3] text-xs"
              />
              <input
                type="text"
                value={config.diagrams.workflowTitle}
                onChange={(e) =>
                  onChange({
                    ...config,
                    diagrams: { ...config.diagrams, workflowTitle: e.target.value },
                  })
                }
                className="w-full h-9 px-3 rounded-lg border border-[#DFD9C8] bg-[#FAF8F3] text-xs"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-[#EFECE2]">
              <h3 className="text-xs font-extrabold text-[#14452F]">
                Dataset Distribution Chart Data (n=active lots)
              </h3>
              {config.datasetChart.data.map((d, idx) => (
                <div key={d.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={d.label}
                    onChange={(e) => {
                      const next = [...config.datasetChart.data];
                      next[idx] = { ...d, label: e.target.value };
                      onChange({
                        ...config,
                        datasetChart: { ...config.datasetChart, data: next },
                      });
                    }}
                    className="col-span-8 h-8 px-2.5 rounded-lg border border-[#DFD9C8] text-xs"
                  />
                  <input
                    type="number"
                    value={d.value}
                    onChange={(e) => {
                      const next = [...config.datasetChart.data];
                      next[idx] = { ...d, value: Number(e.target.value) || 0 };
                      onChange({
                        ...config,
                        datasetChart: { ...config.datasetChart, data: next },
                      });
                    }}
                    className="col-span-4 h-8 px-2.5 rounded-lg border border-[#DFD9C8] text-xs font-bold tabular-nums"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-[#EFECE2]">
              <h3 className="text-xs font-extrabold text-[#14452F]">
                k6 Evaluation Latency Values (ms)
              </h3>
              {config.evaluationChart.data.map((d, idx) => (
                <div key={d.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={d.label}
                    onChange={(e) => {
                      const next = [...config.evaluationChart.data];
                      next[idx] = { ...d, label: e.target.value };
                      onChange({
                        ...config,
                        evaluationChart: { ...config.evaluationChart, data: next },
                      });
                    }}
                    className="col-span-8 h-8 px-2.5 rounded-lg border border-[#DFD9C8] text-xs"
                  />
                  <input
                    type="number"
                    value={d.value}
                    onChange={(e) => {
                      const next = [...config.evaluationChart.data];
                      next[idx] = { ...d, value: Number(e.target.value) || 0 };
                      onChange({
                        ...config,
                        evaluationChart: { ...config.evaluationChart, data: next },
                      });
                    }}
                    className="col-span-4 h-8 px-2.5 rounded-lg border border-[#DFD9C8] text-xs font-bold tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "media" && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-dashed border-[#14452F]/40 bg-[#FAF8F3] space-y-2">
              <label className="text-xs font-bold text-[#14452F] block">
                Upload Project Screenshots (PNG / JPEG)
              </label>
              <p className="text-[11px] text-[#4A564D]">
                Uploaded images appear in Column 3 of the poster and embed cleanly in the 100cm PDF.
              </p>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14452F] text-white text-xs font-bold cursor-pointer hover:bg-[#0E3423]">
                <Upload className="w-3.5 h-3.5" />
                <span>Choose Image File</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            {config.uploadedFigures.map((fig) => (
              <div
                key={fig.id}
                className="p-3 rounded-xl border border-[#DFD9C8] bg-white space-y-2"
              >
                <img
                  src={fig.dataUrl}
                  alt={fig.caption}
                  className="w-full h-32 object-cover rounded-lg border border-[#EFECE2]"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={fig.caption}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        uploadedFigures: config.uploadedFigures.map((f) =>
                          f.id === fig.id ? { ...f, caption: e.target.value } : f
                        ),
                      })
                    }
                    className="flex-1 h-8 px-2.5 rounded-lg border border-[#DFD9C8] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...config,
                        uploadedFigures: config.uploadedFigures.filter((f) => f.id !== fig.id),
                      })
                    }
                    className="p-2 rounded-lg text-[#B91C1C] hover:bg-red-50"
                    aria-label="Remove figure"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Restore */}
      <div className="p-4 border-t border-[#DFD9C8] bg-[#FAF8F3] flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          className="h-10 px-4 rounded-xl border-[#DFD9C8] text-xs font-bold text-[#1C241E] gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restore Original Content</span>
        </Button>
        <Button
          type="button"
          onClick={onClose}
          className="h-10 px-5 rounded-xl bg-[#14452F] text-white text-xs font-bold"
        >
          Done Editing
        </Button>
      </div>
    </aside>
  );
}
