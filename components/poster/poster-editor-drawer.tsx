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
  Table2,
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

type EditorTab = "header" | "sections" | "tables" | "charts" | "media";
type TableKey = keyof PosterConfig["tables"];

const TABLE_LABELS: { key: TableKey; label: string }[] = [
  { key: "problemComparison", label: "Table 1: Problems vs Support" },
  { key: "frontendTech", label: "Table 2: Frontend Stack" },
  { key: "backendTech", label: "Table 3: Backend & Security" },
  { key: "featureMatrix", label: "Table 4: Feature Matrix" },
  { key: "datasetSources", label: "Table 5: Dataset & Sources" },
  { key: "evaluationResults", label: "Table 6: Evaluation Results" },
  { key: "limitationsFuture", label: "Table 7: Limitations vs Future" },
];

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
  const [selectedTableKey, setSelectedTableKey] = useState<TableKey>("problemComparison");

  const selectedSection = config.sections.find((s) => s.id === selectedSectionId);
  const selectedTable = config.tables[selectedTableKey];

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

  const updateTableCell = (rowIdx: number, colIdx: number, value: string) => {
    const nextRows = selectedTable.rows.map((r, rI) =>
      rI === rowIdx
        ? { ...r, cells: r.cells.map((c, cI) => (cI === colIdx ? value : c)) }
        : r
    );
    onChange({
      ...config,
      tables: {
        ...config.tables,
        [selectedTableKey]: {
          ...selectedTable,
          rows: nextRows,
        },
      },
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || (file.type !== "image/png" && file.type !== "image/jpeg")) return;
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
    <aside className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-white border-l border-[#B7CEBE] shadow-2xl flex flex-col print:hidden">
      <div className="px-4 py-3.5 bg-[#EDF5EE] border-b border-[#B7CEBE] flex items-center justify-between gap-2">
        <div>
          <h2 className="font-heading font-extrabold text-sm text-[#14452F]">
            Edit Academic Research Poster
          </h2>
          <p className="text-[11px] text-[#47584D]">
            Edits update Interactive View, PNG &amp; 100cm × 100cm PDF exports live.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded border border-[#B7CEBE] bg-white text-[#18221B]"
          aria-label="Close poster editor"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Editor Tabs */}
      <div className="grid grid-cols-5 gap-1 p-1.5 bg-[#F4F8F4] border-b border-[#B7CEBE] text-[10.5px] font-bold">
        {[
          { key: "header", label: "Theme", icon: Palette },
          { key: "sections", label: "Text", icon: LayoutList },
          { key: "tables", label: "Tables", icon: Table2 },
          { key: "charts", label: "Charts", icon: BarChart3 },
          { key: "media", label: "Images", icon: ImageIcon },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as EditorTab)}
              className={`py-1.5 px-1 rounded flex flex-col items-center gap-0.5 transition-colors ${
                active ? "bg-[#14452F] text-white" : "text-[#47584D] hover:bg-[#EDF5EE]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {tab === "header" && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="font-bold text-[#18221B]">Project Title</label>
              <input
                type="text"
                value={config.header.projectTitle}
                onChange={(e) =>
                  onChange({ ...config, header: { ...config.header, projectTitle: e.target.value } })
                }
                className="w-full h-9 px-2.5 rounded border border-[#B7CEBE] bg-[#F4F8F4]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#18221B]">Subtitle</label>
              <input
                type="text"
                value={config.header.subtitle}
                onChange={(e) =>
                  onChange({ ...config, header: { ...config.header, subtitle: e.target.value } })
                }
                className="w-full h-9 px-2.5 rounded border border-[#B7CEBE] bg-[#F4F8F4]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#18221B]">
                Official Code Number (Leave blank for official placeholder)
              </label>
              <input
                type="text"
                value={config.header.codeNumber}
                onChange={(e) =>
                  onChange({ ...config, header: { ...config.header, codeNumber: e.target.value } })
                }
                placeholder="e.g. IV-UG-104"
                className="w-full h-9 px-2.5 rounded border border-[#B7CEBE] bg-[#F4F8F4]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#18221B]">QR Target Website URL</label>
              <input
                type="url"
                value={config.header.liveUrl}
                onChange={(e) =>
                  onChange({ ...config, header: { ...config.header, liveUrl: e.target.value } })
                }
                className="w-full h-9 px-2.5 rounded border border-[#B7CEBE] bg-[#F4F8F4]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-[#18221B]">Restrained Academic Palette</label>
              {POSTER_PALETTES.map((pal) => (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => onChange({ ...config, palette: pal })}
                  className={`w-full p-2 rounded border flex items-center justify-between font-semibold ${
                    config.palette.id === pal.id
                      ? "border-[#14452F] bg-[#EDF5EE] text-[#14452F]"
                      : "border-[#B7CEBE] bg-white text-[#18221B]"
                  }`}
                >
                  <span>{pal.name}</span>
                  <span className="flex gap-1">
                    <span className="w-3.5 h-3.5 rounded-sm border" style={{ backgroundColor: pal.primary }} />
                    <span className="w-3.5 h-3.5 rounded-sm border" style={{ backgroundColor: pal.lightGreen }} />
                    <span className="w-3.5 h-3.5 rounded-sm border" style={{ backgroundColor: pal.accent }} />
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-[#18221B]">Chart Accent Colours</label>
              <div className="grid grid-cols-3 gap-2">
                <label className="p-1.5 rounded border border-[#B7CEBE] flex items-center justify-between gap-1">
                  <span>Primary</span>
                  <input
                    type="color"
                    value={config.palette.chartColors.barPrimary}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        palette: {
                          ...config.palette,
                          chartColors: { ...config.palette.chartColors, barPrimary: e.target.value },
                        },
                      })
                    }
                    className="w-6 h-5 cursor-pointer"
                  />
                </label>
                <label className="p-1.5 rounded border border-[#B7CEBE] flex items-center justify-between gap-1">
                  <span>Secondary</span>
                  <input
                    type="color"
                    value={config.palette.chartColors.barSecondary}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        palette: {
                          ...config.palette,
                          chartColors: { ...config.palette.chartColors, barSecondary: e.target.value },
                        },
                      })
                    }
                    className="w-6 h-5 cursor-pointer"
                  />
                </label>
                <label className="p-1.5 rounded border border-[#B7CEBE] flex items-center justify-between gap-1">
                  <span>Highlight</span>
                  <input
                    type="color"
                    value={config.palette.chartColors.highlightOrange}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        palette: {
                          ...config.palette,
                          chartColors: { ...config.palette.chartColors, highlightOrange: e.target.value },
                        },
                      })
                    }
                    className="w-6 h-5 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-[#18221B]">Typography Scale</label>
              <div className="grid grid-cols-3 gap-2">
                {(["compact", "standard", "large"] as PosterFontScale[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => onChange({ ...config, fontScale: sc })}
                    className={`py-1.5 rounded border font-bold capitalize ${
                      config.fontScale === sc
                        ? "bg-[#14452F] text-white border-[#14452F]"
                        : "bg-white text-[#18221B] border-[#B7CEBE]"
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 font-semibold text-[#18221B] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={config.showCornerSafeZones}
                onChange={(e) => onChange({ ...config, showCornerSafeZones: e.target.checked })}
                className="w-4 h-4 accent-[#14452F]"
              />
              <span>Show 4-Corner Flex Hole Safe Zones (Annexure 1)</span>
            </label>
          </div>
        )}

        {tab === "sections" && (
          <div className="space-y-3">
            <div className="space-y-1 max-h-52 overflow-y-auto border border-[#B7CEBE] rounded p-1.5 bg-[#F4F8F4]">
              {config.sections
                .slice()
                .sort((a, b) => a.column - b.column || a.order - b.order)
                .map((sec) => (
                  <div
                    key={sec.id}
                    onClick={() => setSelectedSectionId(sec.id)}
                    className={`flex items-center justify-between gap-1 px-2 py-1 rounded cursor-pointer ${
                      selectedSectionId === sec.id
                        ? "bg-[#14452F] text-white"
                        : "bg-white text-[#18221B] border border-[#EDF5EE]"
                    }`}
                  >
                    <span className="truncate font-semibold">
                      [C{sec.column}] {sec.code}. {sec.title}
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button type="button" onClick={() => moveSectionOrder(sec.id, -1)} className="p-1">
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => moveSectionOrder(sec.id, 1)} className="p-1">
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSection(sec.id, { visible: !sec.visible })}
                        className="p-1"
                        aria-label="Toggle visibility"
                      >
                        {sec.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-60" />}
                      </button>
                    </div>
                  </div>
                ))}
            </div>

            {selectedSection && (
              <div className="space-y-2.5 pt-2 border-t border-[#B7CEBE]">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#14452F]">Section {selectedSection.code}</span>
                  <div className="flex gap-1">
                    {([1, 2, 3] as PosterColumn[]).map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => updateSection(selectedSection.id, { column: col })}
                        className={`px-2 py-0.5 rounded border font-bold ${
                          selectedSection.column === col
                            ? "bg-[#14452F] text-white border-[#14452F]"
                            : "bg-white text-[#47584D] border-[#B7CEBE]"
                        }`}
                      >
                        Col {col}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={selectedSection.title}
                  onChange={(e) => updateSection(selectedSection.id, { title: e.target.value })}
                  className="w-full h-8 px-2.5 rounded border border-[#B7CEBE] bg-[#F4F8F4] font-semibold"
                />

                <textarea
                  rows={3}
                  value={selectedSection.summary}
                  onChange={(e) => updateSection(selectedSection.id, { summary: e.target.value })}
                  className="w-full p-2 rounded border border-[#B7CEBE] bg-[#F4F8F4]"
                />

                <div className="space-y-1">
                  <label className="font-bold text-[#18221B]">Bullets (one per line)</label>
                  <textarea
                    rows={3}
                    value={selectedSection.bullets.join("\n")}
                    onChange={(e) =>
                      updateSection(selectedSection.id, {
                        bullets: e.target.value.split(/\r?\n/).filter((l) => l.trim().length > 0),
                      })
                    }
                    className="w-full p-2 rounded border border-[#B7CEBE] bg-[#F4F8F4]"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "tables" && (
          <div className="space-y-3">
            <label className="font-bold text-[#14452F] block">Select Table to Edit</label>
            <select
              value={selectedTableKey}
              onChange={(e) => setSelectedTableKey(e.target.value as TableKey)}
              className="w-full h-9 px-2.5 rounded border border-[#B7CEBE] bg-[#F4F8F4] font-semibold"
            >
              {TABLE_LABELS.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>

            <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
              {selectedTable.rows.map((row, rIdx) => (
                <div key={row.id} className="p-2 border border-[#B7CEBE] rounded bg-[#F4F8F4] space-y-1.5">
                  <div className="font-bold text-[10.5px] text-[#14452F]">Row {rIdx + 1}</div>
                  {row.cells.map((cellVal, cIdx) => (
                    <div key={cIdx} className="space-y-0.5">
                      <span className="text-[10px] font-semibold text-[#47584D]">
                        {selectedTable.headers[cIdx] || `Col ${cIdx + 1}`}
                      </span>
                      <input
                        type="text"
                        value={cellVal}
                        onChange={(e) => updateTableCell(rIdx, cIdx, e.target.value)}
                        className="w-full h-7 px-2 rounded border border-[#B7CEBE] bg-white text-[11px]"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "charts" && (
          <div className="space-y-4">
            {/* Chart 1 */}
            <div className="space-y-1.5">
              <h3 className="font-extrabold text-[#14452F]">Chart 1: APMC Modal Prices (₹/qtl)</h3>
              {config.charts.mandiPriceBar.data.map((d, idx) => (
                <div key={d.id} className="grid grid-cols-12 gap-1.5 items-center">
                  <input
                    type="text"
                    value={d.label}
                    onChange={(e) => {
                      const next = [...config.charts.mandiPriceBar.data];
                      next[idx] = { ...d, label: e.target.value };
                      onChange({
                        ...config,
                        charts: {
                          ...config.charts,
                          mandiPriceBar: { ...config.charts.mandiPriceBar, data: next },
                        },
                      });
                    }}
                    className="col-span-8 h-7 px-2 rounded border border-[#B7CEBE]"
                  />
                  <input
                    type="number"
                    value={d.value}
                    onChange={(e) => {
                      const next = [...config.charts.mandiPriceBar.data];
                      next[idx] = { ...d, value: Number(e.target.value) || 0 };
                      onChange({
                        ...config,
                        charts: {
                          ...config.charts,
                          mandiPriceBar: { ...config.charts.mandiPriceBar, data: next },
                        },
                      });
                    }}
                    className="col-span-4 h-7 px-2 rounded border border-[#B7CEBE] font-bold tabular-nums"
                  />
                </div>
              ))}
            </div>

            {/* Chart 2 */}
            <div className="space-y-1.5 pt-2 border-t border-[#B7CEBE]">
              <h3 className="font-extrabold text-[#14452F]">Chart 2: Crop Distribution (Lots)</h3>
              {config.charts.cropDistributionPie.data.map((d, idx) => (
                <div key={d.id} className="grid grid-cols-12 gap-1.5 items-center">
                  <input
                    type="text"
                    value={d.label}
                    onChange={(e) => {
                      const next = [...config.charts.cropDistributionPie.data];
                      next[idx] = { ...d, label: e.target.value };
                      onChange({
                        ...config,
                        charts: {
                          ...config.charts,
                          cropDistributionPie: { ...config.charts.cropDistributionPie, data: next },
                        },
                      });
                    }}
                    className="col-span-8 h-7 px-2 rounded border border-[#B7CEBE]"
                  />
                  <input
                    type="number"
                    value={d.value}
                    onChange={(e) => {
                      const next = [...config.charts.cropDistributionPie.data];
                      next[idx] = { ...d, value: Number(e.target.value) || 0 };
                      onChange({
                        ...config,
                        charts: {
                          ...config.charts,
                          cropDistributionPie: { ...config.charts.cropDistributionPie, data: next },
                        },
                      });
                    }}
                    className="col-span-4 h-7 px-2 rounded border border-[#B7CEBE] font-bold tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "media" && (
          <div className="space-y-3">
            <div className="p-3 rounded border border-dashed border-[#14452F]/50 bg-[#F4F8F4] space-y-2">
              <label className="font-bold text-[#14452F] block">
                Upload Verified Screenshots (PNG / JPEG)
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#14452F] text-white font-bold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Choose Image File</span>
                <input type="file" accept="image/png,image/jpeg" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
            {config.uploadedFigures.map((fig) => (
              <div key={fig.id} className="p-2 border border-[#B7CEBE] rounded space-y-1.5">
                <img src={fig.dataUrl} alt={fig.caption} className="w-full h-28 object-cover rounded border" />
                <div className="flex items-center gap-1.5">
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
                    className="flex-1 h-7 px-2 rounded border border-[#B7CEBE]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...config,
                        uploadedFigures: config.uploadedFigures.filter((f) => f.id !== fig.id),
                      })
                    }
                    className="p-1.5 rounded text-[#C2410C] hover:bg-orange-50"
                    aria-label="Remove image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-[#B7CEBE] bg-[#EDF5EE] flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          className="h-9 px-3 rounded border-[#B7CEBE] bg-white text-xs font-bold gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restore Original Content</span>
        </Button>
        <Button
          type="button"
          onClick={onClose}
          className="h-9 px-4 rounded bg-[#14452F] text-white text-xs font-bold"
        >
          Done Editing
        </Button>
      </div>
    </aside>
  );
}
