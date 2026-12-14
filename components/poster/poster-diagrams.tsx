"use client";

import React, { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import {
  PosterConfig,
  PosterSection,
} from "@/lib/poster/poster-types";
import { ShieldCheck, CheckCircle2, AlertTriangle, Clock } from "lucide-react";

interface PosterDiagramProps {
  diagramKey: NonNullable<PosterSection["diagramKey"]>;
  config: PosterConfig;
  isPrintMode: boolean;
}

const ARCH_INSPECT_DETAILS: Record<string, string> = {
  client: "Responsive web & PWA interface tested at 1440×900 desktop & 390×844 mobile viewports.",
  frontend: "Next.js 16.3.4 App Router, React 19.2.8, Tailwind CSS 4, TypeScript 5, Recharts.",
  api: "Next.js API handlers + middleware.ts route protection + sliding-window rate limiter.",
  supabase: "Supabase Auth + PostgreSQL RLS + partial unique indexes idx_marketplace_products_unique_active_lot & idempotency.",
  fastapi: "FastAPI backend/workhim.py loads backend/mandi_data.csv via Pandas & computes Haversine distances.",
  aiLayer: "Gemini API with <untrusted_farmer_input> sandboxing + rule-based non-diagnostic fallback.",
};

export function PosterDiagram({ diagramKey, config, isPrintMode }: PosterDiagramProps) {
  const { palette, diagrams } = config;
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);

  if (diagramKey === "system_arch") {
    const nodes = [
      { key: "client", x: 165, y: 12, w: 270, h: 36, label: diagrams.systemArchNodes.client, fill: palette.surface, stroke: palette.primary, text: palette.text },
      { key: "frontend", x: 90, y: 64, w: 420, h: 40, label: diagrams.systemArchNodes.frontend, fill: palette.primary, stroke: palette.primary, text: "#FFFFFF" },
      { key: "api", x: 110, y: 120, w: 380, h: 38, label: diagrams.systemArchNodes.api, fill: palette.secondary, stroke: palette.secondary, text: "#FFFFFF" },
      { key: "supabase", x: 10, y: 182, w: 186, h: 74, label: diagrams.systemArchNodes.supabase, fill: palette.surface, stroke: palette.primary, text: palette.text },
      { key: "fastapi", x: 207, y: 182, w: 186, h: 74, label: diagrams.systemArchNodes.fastapi, fill: palette.surface, stroke: palette.secondary, text: palette.text },
      { key: "aiLayer", x: 404, y: 182, w: 186, h: 74, label: diagrams.systemArchNodes.aiLayer, fill: palette.surface, stroke: palette.accent, text: palette.text },
    ];

    const wrapSvgLabel = (txt: string, maxChars: number): string[] => {
      const words = txt.split(/\s+/);
      const lines: string[] = [];
      let cur = "";
      for (const w of words) {
        const next = cur ? `${cur} ${w}` : w;
        if (next.length <= maxChars) {
          cur = next;
        } else {
          if (cur) lines.push(cur);
          cur = w;
        }
      }
      if (cur) lines.push(cur);
      return lines.slice(0, 3);
    };

    return (
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: palette.primary }}>
          {diagrams.systemArchTitle}
        </p>
        <svg viewBox="0 0 600 270" className="w-full h-auto rounded-xl border p-1.5" style={{ backgroundColor: palette.background, borderColor: palette.border }}>
          <defs>
            <marker id="arrow-arch" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill={palette.primary} />
            </marker>
          </defs>
          {/* Vertical arrows */}
          <line x1="300" y1="48" x2="300" y2="62" stroke={palette.primary} strokeWidth="2" markerEnd="url(#arrow-arch)" />
          <line x1="300" y1="104" x2="300" y2="118" stroke={palette.primary} strokeWidth="2" markerEnd="url(#arrow-arch)" />
          <line x1="190" y1="158" x2="103" y2="180" stroke={palette.primary} strokeWidth="1.8" markerEnd="url(#arrow-arch)" />
          <line x1="300" y1="158" x2="300" y2="180" stroke={palette.secondary} strokeWidth="1.8" markerEnd="url(#arrow-arch)" />
          <line x1="410" y1="158" x2="497" y2="180" stroke={palette.accent} strokeWidth="1.8" markerEnd="url(#arrow-arch)" />

          {nodes.map((n) => {
            const isSel = !isPrintMode && selectedNode === n.key;
            const lines =
              n.w > 220 ? [n.label] : wrapSvgLabel(n.label, 25);
            const startY =
              lines.length === 1
                ? n.y + n.h / 2 + 4
                : n.y + (n.h - (lines.length - 1) * 14) / 2 + 3;

            return (
              <g
                key={n.key}
                className={!isPrintMode ? "cursor-pointer" : ""}
                onClick={() => !isPrintMode && setSelectedNode(n.key === selectedNode ? null : n.key)}
              >
                <rect
                  x={n.x}
                  y={n.y}
                  width={n.w}
                  height={n.h}
                  rx="8"
                  fill={n.fill}
                  stroke={isSel ? palette.accent : n.stroke}
                  strokeWidth={isSel ? "2.8" : "1.5"}
                />
                <text
                  x={n.x + n.w / 2}
                  y={startY}
                  textAnchor="middle"
                  fill={n.text}
                  fontSize={n.w > 220 ? "10.8" : "9.5"}
                  fontWeight="700"
                >
                  {lines.map((ln, lIdx) => (
                    <tspan
                      key={lIdx}
                      x={n.x + n.w / 2}
                      dy={lIdx === 0 ? "0" : "14"}
                      fontWeight={lIdx === 0 ? "700" : "600"}
                    >
                      {ln}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </svg>
        {!isPrintMode && (
          <p className="text-[11px] px-2.5 py-1.5 rounded-lg border" style={{ backgroundColor: palette.surface, borderColor: palette.border, color: palette.mutedText }}>
            {selectedNode ? (
              <>
                <strong style={{ color: palette.primary }}>Component Detail:</strong>{" "}
                {ARCH_INSPECT_DETAILS[selectedNode]}
              </>
            ) : (
              "Click any architecture box to inspect actual modules & database rules."
            )}
          </p>
        )}
      </div>
    );
  }

  if (diagramKey === "farmer_buyer_workflow") {
    return (
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: palette.primary }}>
          {diagrams.workflowTitle}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {diagrams.workflowSteps.map((step, i) => {
            const active = !isPrintMode && activeStepIdx === i;
            return (
              <button
                key={i}
                type="button"
                onClick={() => !isPrintMode && setActiveStepIdx(i)}
                className="text-left p-2 rounded-lg border text-[11px] leading-snug transition-colors"
                style={{
                  backgroundColor: active ? palette.primary : palette.surface,
                  borderColor: active ? palette.primary : palette.border,
                  color: active ? "#FFFFFF" : palette.text,
                }}
              >
                <span className="font-bold block">{step}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (diagramKey === "dsr_methodology") {
    return (
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: palette.primary }}>
          {diagrams.dsrTitle}
        </p>
        <div className="space-y-1">
          {diagrams.dsrStages.map((stage, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <div
                className="flex-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-between gap-2"
                style={{
                  backgroundColor: idx % 2 === 0 ? palette.surface : palette.background,
                  borderColor: palette.border,
                  color: palette.text,
                }}
              >
                <span>{stage}</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: palette.primary, color: "#FFFFFF" }}>
                  Phase {idx + 1}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (diagramKey === "marketplace_data_flow") {
    return (
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: palette.primary }}>
          {diagrams.marketplaceFlowTitle}
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {diagrams.marketplaceFlowSteps.map((step, idx) => (
            <div
              key={idx}
              className="px-3 py-2 rounded-lg border text-[11px] font-semibold flex items-center gap-2"
              style={{
                backgroundColor: idx === 3 ? "#FFFBEB" : palette.surface,
                borderColor: idx === 3 ? palette.accent : palette.border,
                color: palette.text,
              }}
            >
              <span
                className="w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0"
                style={{ backgroundColor: palette.primary, color: "#FFFFFF" }}
              >
                {idx + 1}
              </span>
              <span>{step}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (diagramKey === "mandi_discovery_flow") {
    return (
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: palette.primary }}>
          {diagrams.mandiFlowTitle}
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {diagrams.mandiFlowSteps.map((step, idx) => (
            <div
              key={idx}
              className="px-2.5 py-1.5 rounded-lg border text-[11px] font-medium"
              style={{ backgroundColor: palette.surface, borderColor: palette.border, color: palette.text }}
            >
              {step}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (diagramKey === "ai_advisory_flow") {
    return (
      <div className="space-y-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide mb-1.5" style={{ color: palette.primary }}>
            {diagrams.mandiFlowTitle}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {diagrams.mandiFlowSteps.map((step, idx) => (
              <div
                key={idx}
                className="px-2.5 py-1.5 rounded-lg border text-[10.5px] font-medium"
                style={{ backgroundColor: palette.background, borderColor: palette.border, color: palette.text }}
              >
                {step}
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide mb-1.5" style={{ color: palette.primary }}>
            {diagrams.aiFlowTitle}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {diagrams.aiFlowSteps.map((step, idx) => (
              <div
                key={idx}
                className="px-2.5 py-1.5 rounded-lg border text-[10.5px] font-medium"
                style={{
                  backgroundColor: idx === 3 ? "#FEF3C7" : palette.surface,
                  borderColor: idx === 3 ? palette.accent : palette.border,
                  color: palette.text,
                }}
              >
                {step}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (diagramKey === "db_privacy_arch") {
    return (
      <div className="space-y-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide mb-1.5 flex items-center gap-1.5" style={{ color: palette.primary }}>
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{diagrams.dbPrivacyTitle}</span>
          </p>
          <div className="grid grid-cols-1 gap-1.5">
            {diagrams.dbPrivacyTables.map((tbl, idx) => (
              <div
                key={idx}
                className="px-2.5 py-1.5 rounded-lg border text-[10.5px] font-semibold"
                style={{ backgroundColor: palette.background, borderColor: palette.border, color: palette.text }}
              >
                {tbl}
              </div>
            ))}
          </div>
        </div>

        {/* Verified Feature Status Matrix */}
        <div className="space-y-1">
          <p className="text-[10.5px] font-bold uppercase tracking-wide" style={{ color: palette.primary }}>
            Audited Feature Implementation Status
          </p>
          <div className="grid grid-cols-1 gap-1">
            {config.featureInventory.slice(0, 5).map((f) => (
              <div
                key={f.name}
                className="px-2 py-1 rounded border text-[10px] flex items-center justify-between gap-2"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <span className="font-semibold truncate" style={{ color: palette.text }}>{f.name}</span>
                <span className="inline-flex items-center gap-1 font-bold shrink-0" style={{ color: palette.secondary }}>
                  <CheckCircle2 className="w-3 h-3" />
                  Verified
                </span>
              </div>
            ))}
            {config.featureInventory.slice(5).map((f) => (
              <div
                key={f.name}
                className="px-2 py-1 rounded border text-[10px] flex items-center justify-between gap-2"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <span className="font-semibold truncate" style={{ color: palette.text }}>{f.name}</span>
                <span
                  className="inline-flex items-center gap-1 font-bold shrink-0"
                  style={{ color: f.status === "env_dependent" ? palette.accent : palette.mutedText }}
                >
                  {f.status === "env_dependent" ? (
                    <>
                      <AlertTriangle className="w-3 h-3" />
                      Key Req.
                    </>
                  ) : (
                    <>
                      <Clock className="w-3 h-3" />
                      Planned
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (diagramKey === "dataset_composition") {
    return (
      <div className="space-y-3">
        {/* Chart 1: Dataset Distribution */}
        <div className="p-2.5 rounded-xl border" style={{ backgroundColor: palette.background, borderColor: palette.border }}>
          <p className="text-[11px] font-bold mb-1" style={{ color: palette.primary }}>
            {config.datasetChart.title}
          </p>
          <div className="h-36 w-full">
            {isPrintMode ? (
              <StaticSvgBarChart
                data={config.datasetChart.data}
                unit={config.datasetChart.unit}
                yAxisLabel={config.datasetChart.yAxisLabel}
                primaryColor={palette.primary}
                mutedColor={palette.mutedText}
                borderColor={palette.border}
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={config.datasetChart.data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.border} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: palette.text }} interval={0} />
                  <YAxis tick={{ fontSize: 9, fill: palette.mutedText }} allowDecimals={false} />
                  <Tooltip
                    formatter={(val) => [`${val} ${config.datasetChart.unit}`, "Active Lots"]}
                    contentStyle={{ fontSize: "11px", borderRadius: "8px", borderColor: palette.border }}
                  />
                  <Bar dataKey="value" fill={palette.primary} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <p className="text-[9.5px] mt-1" style={{ color: palette.mutedText }}>
            Axes: X = {config.datasetChart.xAxisLabel} | Y = {config.datasetChart.yAxisLabel}. Source: {config.datasetChart.source}
          </p>
        </div>

        {/* Chart 2: APMC Modal Prices */}
        <div className="p-2.5 rounded-xl border" style={{ backgroundColor: palette.background, borderColor: palette.border }}>
          <p className="text-[11px] font-bold mb-1" style={{ color: palette.primary }}>
            {config.mandiBenchmarkChart.title}
          </p>
          <div className="h-36 w-full">
            {isPrintMode ? (
              <StaticSvgBarChart
                data={config.mandiBenchmarkChart.data}
                unit={config.mandiBenchmarkChart.unit}
                yAxisLabel={config.mandiBenchmarkChart.yAxisLabel}
                primaryColor={palette.secondary}
                mutedColor={palette.mutedText}
                borderColor={palette.border}
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={config.mandiBenchmarkChart.data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.border} />
                  <XAxis dataKey="label" tick={{ fontSize: 8.5, fill: palette.text }} interval={0} angle={-12} textAnchor="end" height={36} />
                  <YAxis tick={{ fontSize: 9, fill: palette.mutedText }} />
                  <Tooltip
                    formatter={(val) => [`₹${val}/qtl`, "Modal Rate"]}
                    contentStyle={{ fontSize: "11px", borderRadius: "8px", borderColor: palette.border }}
                  />
                  <Bar dataKey="value" fill={palette.secondary} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <p className="text-[9.5px] mt-1" style={{ color: palette.mutedText }}>
            Axes: X = {config.mandiBenchmarkChart.xAxisLabel} | Y = {config.mandiBenchmarkChart.yAxisLabel}. Source: {config.mandiBenchmarkChart.source}
          </p>
        </div>
      </div>
    );
  }

  if (diagramKey === "evaluation_performance") {
    return (
      <div className="space-y-2">
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: "Total Requests", value: "3,753" },
            { label: "Simulated VUs", value: "100 max" },
            { label: "HTTP Error Rate", value: "0.00%" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="p-2 rounded-lg border text-center"
              style={{ backgroundColor: palette.background, borderColor: palette.border }}
            >
              <div className="text-sm font-extrabold tabular-nums" style={{ color: palette.primary }}>
                {kpi.value}
              </div>
              <div className="text-[9.5px] font-semibold" style={{ color: palette.mutedText }}>
                {kpi.label}
              </div>
            </div>
          ))}
        </div>

        <div className="p-2.5 rounded-xl border" style={{ backgroundColor: palette.background, borderColor: palette.border }}>
          <p className="text-[11px] font-bold mb-1" style={{ color: palette.primary }}>
            {config.evaluationChart.title}
          </p>
          <div className="h-32 w-full">
            {isPrintMode ? (
              <StaticSvgBarChart
                data={config.evaluationChart.data}
                unit={config.evaluationChart.unit}
                yAxisLabel={config.evaluationChart.yAxisLabel}
                primaryColor={palette.accent}
                secondaryColor={palette.secondary}
                mutedColor={palette.mutedText}
                borderColor={palette.border}
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={config.evaluationChart.data} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.border} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: palette.text }} />
                  <YAxis tick={{ fontSize: 9, fill: palette.mutedText }} domain={[0, 2400]} />
                  <ReferenceLine
                    y={config.evaluationChart.targetThresholdMs}
                    stroke={palette.secondary}
                    strokeDasharray="4 4"
                    label={{ value: "500ms SLA", position: "right", fontSize: 9, fill: palette.secondary }}
                  />
                  <Tooltip
                    formatter={(val) => [`${val} ms`, "Latency"]}
                    contentStyle={{ fontSize: "11px", borderRadius: "8px", borderColor: palette.border }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={48}>
                    {config.evaluationChart.data.map((entry, idx) => (
                      <Cell key={entry.id} fill={idx === 0 ? palette.accent : palette.secondary} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <p className="text-[9.5px] mt-1" style={{ color: palette.mutedText }}>
            Axes: X = {config.evaluationChart.xAxisLabel} | Y = {config.evaluationChart.yAxisLabel}. Source: {config.evaluationChart.source}
          </p>
        </div>
      </div>
    );
  }

  // future_roadmap
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: palette.primary }}>
        {diagrams.roadmapTitle}
      </p>
      <div className="grid grid-cols-1 gap-1.5">
        {diagrams.roadmapPhases.map((phase, idx) => (
          <div
            key={idx}
            className="px-2.5 py-1.5 rounded-lg border text-[10.5px] font-medium flex items-center gap-2"
            style={{ backgroundColor: palette.background, borderColor: palette.border, color: palette.text }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: idx === 0 ? palette.accent : palette.secondary }}
            />
            <span>{phase}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StaticSvgBarChart({
  data,
  unit,
  primaryColor,
  secondaryColor,
  mutedColor,
  borderColor,
}: {
  data: { id: string; label: string; value: number }[];
  unit: string;
  yAxisLabel: string;
  primaryColor: string;
  secondaryColor?: string;
  mutedColor: string;
  borderColor: string;
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const chartWidth = 420;
  const chartHeight = 145;
  const padLeft = 36;
  const padBottom = 34;
  const plotW = chartWidth - padLeft - 12;
  const plotH = chartHeight - padBottom - 16;
  const barSlot = plotW / Math.max(1, data.length);
  const barW = Math.min(44, barSlot * 0.58);

  return (
    <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full">
      <line x1={padLeft} y1="14" x2={padLeft} y2={14 + plotH} stroke={mutedColor} strokeWidth="1" />
      <line x1={padLeft} y1={14 + plotH} x2={chartWidth - 8} y2={14 + plotH} stroke={mutedColor} strokeWidth="1" />
      <line x1={padLeft} y1={14 + plotH / 2} x2={chartWidth - 8} y2={14 + plotH / 2} stroke={borderColor} strokeDasharray="3 3" strokeWidth="0.8" />
      <text x={padLeft - 4} y="18" textAnchor="end" fontSize="8" fill={mutedColor}>{maxVal}</text>
      <text x={padLeft - 4} y={14 + plotH} textAnchor="end" fontSize="8" fill={mutedColor}>0</text>
      {data.map((d, i) => {
        const h = Math.max(2, (d.value / maxVal) * plotH);
        const x = padLeft + i * barSlot + (barSlot - barW) / 2;
        const y = 14 + plotH - h;
        const fill = i === 1 && secondaryColor ? secondaryColor : primaryColor;
        return (
          <g key={d.id}>
            <rect x={x} y={y} width={barW} height={h} rx="3" fill={fill} />
            <text x={x + barW / 2} y={Math.max(10, y - 3)} textAnchor="middle" fontSize="8.5" fontWeight="700" fill={fill}>
              {d.value} {unit === "₹/qtl" ? "" : ""}
            </text>
            <text x={x + barW / 2} y={14 + plotH + 12} textAnchor="middle" fontSize="7.5" fontWeight="600" fill={mutedColor}>
              {d.label.length > 13 ? `${d.label.slice(0, 12)}…` : d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
