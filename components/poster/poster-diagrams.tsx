"use client";

import React, { useState } from "react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  PosterChartDatum,
  PosterConfig,
  PosterTableData,
  PosterVisualKey,
} from "@/lib/poster/poster-types";
import { Maximize2, ArrowRight, ShieldCheck } from "lucide-react";

interface PosterVisualProps {
  visualKey: PosterVisualKey;
  config: PosterConfig;
  isPrintMode: boolean;
  onExpand?: (key: PosterVisualKey, title: string) => void;
}

const ARCH_COMPONENT_NOTES: Record<string, string> = {
  client: "Responsive web & PWA interface verified at 1440×900 desktop & 390×844 mobile.",
  frontend: "Next.js 16.3.4 App Router (60 built routes), React 19.2.8, Tailwind CSS 4, Recharts 3.10.1.",
  api: "41 Next.js API route handlers under app/api/ with input schema validation & rate limiting.",
  auth: "Supabase SSR cookie authentication (@supabase/ssr) + middleware.ts route protection.",
  database: "PostgreSQL tables (farmer_profiles, marketplace_products, product_inquiries) + unique active-lot index.",
  rls: "Row-Level Security: public SELECT on active listings only; INSERT/UPDATE/DELETE locked to auth.uid().",
  fastapi: "backend/workhim.py (FastAPI + Pandas + Haversine) serves local mandi CSV & buyer proximity scoring.",
  gemini: "@google/generative-ai v0.24.1 wrapped in prompt-injection tags with non-diagnostic rule fallbacks.",
};

function renderStatusBadge(cell: string, primary: string, secondary: string, accent: string) {
  const normalized = cell.trim().toLowerCase();
  if (
    normalized === "implemented" ||
    normalized === "implemented & verified" ||
    normalized.startsWith("implemented (") ||
    normalized.startsWith("passed")
  ) {
    return (
      <span
        className="inline-block px-1.5 py-0.5 rounded-[3px] text-[9px] font-bold text-white"
        style={{ backgroundColor: secondary }}
      >
        {cell}
      </span>
    );
  }
  if (
    normalized.includes("partially") ||
    normalized.includes("planned") ||
    normalized.includes("not run")
  ) {
    return (
      <span
        className="inline-block px-1.5 py-0.5 rounded-[3px] text-[9px] font-bold text-white"
        style={{ backgroundColor: accent }}
      >
        {cell}
      </span>
    );
  }
  if (normalized === "unverified") {
    return (
      <span
        className="inline-block px-1.5 py-0.5 rounded-[3px] text-[9px] font-bold text-white"
        style={{ backgroundColor: "#64748B" }}
      >
        {cell}
      </span>
    );
  }
  return <span style={{ color: primary }}>{cell}</span>;
}

function AcademicTable({
  table,
  config,
  compact = false,
}: {
  table: PosterTableData;
  config: PosterConfig;
  compact?: boolean;
}) {
  const { palette } = config;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-wide" style={{ color: palette.primary }}>
          {table.title}
        </p>
      </div>
      <div className="overflow-x-auto border rounded-[4px]" style={{ borderColor: palette.border }}>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr style={{ backgroundColor: palette.primary, color: "#FFFFFF" }}>
              {table.headers.map((h, i) => (
                <th
                  key={i}
                  className={`${compact ? "px-1.5 py-1 text-[9px]" : "px-2 py-1 text-[9.5px]"} font-bold border-r last:border-r-0`}
                  style={{ borderColor: "rgba(255,255,255,0.2)" }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rIdx) => (
              <tr
                key={row.id}
                style={{
                  backgroundColor: rIdx % 2 === 0 ? palette.surface : palette.lightGreen,
                }}
              >
                {row.cells.map((cell, cIdx) => {
                  const isStatusCol =
                    cIdx === row.cells.length - 1 &&
                    (table.headers[cIdx]?.toLowerCase().includes("status") ||
                      table.headers[cIdx]?.toLowerCase().includes("outcome"));
                  return (
                    <td
                      key={cIdx}
                      className={`${compact ? "px-1.5 py-1 text-[9px]" : "px-2 py-1 text-[9.5px]"} border-t border-r last:border-r-0 align-top leading-tight`}
                      style={{ borderColor: palette.border, color: palette.text }}
                    >
                      {isStatusCol ? (
                        renderStatusBadge(
                          cell,
                          palette.primary,
                          palette.chartColors.barSecondary,
                          palette.accent
                        )
                      ) : (
                        <span className={cIdx === 0 ? "font-bold" : ""}>{cell}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ExpandBar({
  label,
  visualKey,
  isPrintMode,
  onExpand,
  palette,
}: {
  label: string;
  visualKey: PosterVisualKey;
  isPrintMode: boolean;
  onExpand?: (key: PosterVisualKey, title: string) => void;
  palette: PosterConfig["palette"];
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="text-[10.5px] font-bold uppercase tracking-wide" style={{ color: palette.primary }}>
        {label}
      </p>
      {!isPrintMode && onExpand && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onExpand(visualKey, label);
          }}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] border text-[9px] font-bold hover:opacity-85 shrink-0"
          style={{
            borderColor: palette.border,
            backgroundColor: palette.lightGreen,
            color: palette.primary,
          }}
        >
          <Maximize2 className="w-2.5 h-2.5" />
          <span>Expand</span>
        </button>
      )}
    </div>
  );
}

export function PosterVisualBlock({
  visualKey,
  config,
  isPrintMode,
  onExpand,
}: PosterVisualProps) {
  const { palette, infographics, tables, charts } = config;
  const [selectedArchNode, setSelectedArchNode] = useState<string | null>(null);

  if (visualKey === "dataset_infographic") {
    return (
      <div className="space-y-1.5">
        <ExpandBar
          label="Verified Repository Metrics (Seeded Prototype)"
          visualKey={visualKey}
          isPrintMode={isPrintMode}
          onExpand={onExpand}
          palette={palette}
        />
        <div className="grid grid-cols-3 gap-1.5">
          {infographics.datasetStats.map((stat, idx) => (
            <div
              key={stat.label}
              className="p-2 border rounded-[4px]"
              style={{
                backgroundColor: idx === 5 ? "#FFF7ED" : palette.lightGreen,
                borderColor: idx === 5 ? palette.accent : palette.border,
              }}
            >
              <div
                className="text-sm font-black tabular-nums leading-tight"
                style={{ color: idx === 5 ? palette.accent : palette.primary }}
              >
                {stat.value}
              </div>
              <div className="text-[9.5px] font-bold leading-tight mt-0.5" style={{ color: palette.text }}>
                {stat.label}
              </div>
              <div className="text-[8.5px] leading-tight" style={{ color: palette.mutedText }}>
                {stat.sub}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (visualKey === "problem_solution_table") {
    return <AcademicTable table={tables.problemComparison} config={config} />;
  }

  if (visualKey === "frontend_stack_journey") {
    return (
      <div className="space-y-2.5">
        <AcademicTable table={tables.frontendTech} config={config} />
        <div className="space-y-1">
          <ExpandBar
            label="Frontend User Journey Flowchart"
            visualKey={visualKey}
            isPrintMode={isPrintMode}
            onExpand={onExpand}
            palette={palette}
          />
          <div className="flex flex-wrap items-center gap-1">
            {infographics.frontendJourneySteps.map((step, idx) => (
              <React.Fragment key={step}>
                <div
                  className="px-2 py-1 border rounded-[4px] text-[9.5px] font-bold"
                  style={{
                    backgroundColor: idx === 0 ? palette.primary : palette.lightGreen,
                    borderColor: palette.border,
                    color: idx === 0 ? "#FFFFFF" : palette.text,
                  }}
                >
                  {idx + 1}. {step}
                </div>
                {idx < infographics.frontendJourneySteps.length - 1 && (
                  <ArrowRight className="w-3 h-3 shrink-0" style={{ color: palette.accent }} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (visualKey === "farmer_benefits_journey") {
    return (
      <div className="space-y-2.5">
        <ExpandBar
          label="Farmer Journey Process (No Guaranteed Income Claimed)"
          visualKey={visualKey}
          isPrintMode={isPrintMode}
          onExpand={onExpand}
          palette={palette}
        />
        {/* Horizontal Step Process Diagram */}
        <div className="grid grid-cols-3 gap-1.5">
          {infographics.farmerJourneySteps.map((step, idx) => (
            <div
              key={step}
              className="p-1.5 border rounded-[4px] flex items-center gap-1.5"
              style={{
                backgroundColor: idx === 5 ? "#FFF7ED" : palette.surface,
                borderColor: idx === 5 ? palette.accent : palette.border,
              }}
            >
              <span
                className="w-4 h-4 rounded-[3px] text-[9px] font-black flex items-center justify-center shrink-0 text-white"
                style={{ backgroundColor: idx === 5 ? palette.accent : palette.primary }}
              >
                {idx + 1}
              </span>
              <span className="text-[9.5px] font-bold leading-tight" style={{ color: palette.text }}>
                {step}
              </span>
            </div>
          ))}
        </div>

        {/* 6 Practical Benefits Infographic */}
        <div className="grid grid-cols-2 gap-1.5">
          {infographics.farmerBenefits.map((b) => (
            <div
              key={b.title}
              className="p-2 border rounded-[4px]"
              style={{ backgroundColor: palette.lightGreen, borderColor: palette.border }}
            >
              <div className="text-[10px] font-bold leading-tight" style={{ color: palette.primary }}>
                {b.title}
              </div>
              <div className="text-[9px] leading-snug mt-0.5" style={{ color: palette.text }}>
                {b.detail}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (visualKey === "developer_learning_infographic") {
    return (
      <div className="space-y-1.5">
        <ExpandBar
          label="Skill-Development Outcomes (Technical Growth Only)"
          visualKey={visualKey}
          isPrintMode={isPrintMode}
          onExpand={onExpand}
          palette={palette}
        />
        <div className="grid grid-cols-2 gap-1.5">
          {infographics.developerOutcomes.map((item, idx) => (
            <div
              key={item.area}
              className="p-1.5 border rounded-[4px]"
              style={{
                backgroundColor: idx % 3 === 0 ? palette.lightGreen : palette.surface,
                borderColor: palette.border,
              }}
            >
              <div className="text-[9.5px] font-extrabold leading-tight" style={{ color: palette.primary }}>
                {item.area}
              </div>
              <div className="text-[8.8px] leading-snug mt-0.5" style={{ color: palette.text }}>
                {item.gain}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (visualKey === "system_architecture_diagram") {
    const n = infographics.architectureNodes;
    const boxes = [
      { key: "client", x: 160, y: 10, w: 280, h: 32, label: n.client, fill: "#FFFFFF", stroke: palette.primary, text: palette.text, tag: "CLIENT" },
      { key: "frontend", x: 55, y: 58, w: 490, h: 36, label: n.frontend, fill: palette.primary, stroke: palette.primary, text: "#FFFFFF", tag: "FRONTEND" },
      { key: "api", x: 55, y: 112, w: 320, h: 42, label: n.api, fill: palette.chartColors.barSecondary, stroke: palette.chartColors.barSecondary, text: "#FFFFFF", tag: "BACKEND API" },
      { key: "auth", x: 392, y: 112, w: 170, h: 42, label: n.auth, fill: palette.lightGreen, stroke: palette.primary, text: palette.text, tag: "AUTH" },
      { key: "database", x: 16, y: 176, w: 182, h: 66, label: n.database, fill: "#FFFFFF", stroke: "#0F766E", text: palette.text, tag: "POSTGRESQL" },
      { key: "rls", x: 209, y: 176, w: 182, h: 66, label: n.rls, fill: palette.lightGreen, stroke: "#0F766E", text: palette.text, tag: "RLS SECURITY" },
      { key: "fastapi", x: 402, y: 176, w: 182, h: 31, label: n.fastapi, fill: "#FFFFFF", stroke: palette.primary, text: palette.text, tag: "ANALYTICS" },
      { key: "gemini", x: 402, y: 211, w: 182, h: 31, label: n.gemini, fill: "#FFF7ED", stroke: palette.accent, text: palette.text, tag: "AI SERVICE" },
    ];

    const wrap = (txt: string, maxChars: number) => {
      const words = txt.split(/\s+/);
      const out: string[] = [];
      let cur = "";
      for (const w of words) {
        const cand = cur ? `${cur} ${w}` : w;
        if (cand.length <= maxChars) cur = cand;
        else {
          if (cur) out.push(cur);
          cur = w;
        }
      }
      if (cur) out.push(cur);
      return out.slice(0, 3);
    };

    return (
      <div className="space-y-1.5">
        <ExpandBar
          label="Layered System Architecture & Data Flow (Color-Coded)"
          visualKey={visualKey}
          isPrintMode={isPrintMode}
          onExpand={onExpand}
          palette={palette}
        />
        <svg viewBox="0 0 600 256" className="w-full h-auto border rounded-[4px]" style={{ backgroundColor: palette.background, borderColor: palette.border }}>
          <defs>
            <marker id="arr-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill={palette.primary} />
            </marker>
            <marker id="arr-o" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill={palette.accent} />
            </marker>
          </defs>

          {/* Flow Arrows & Edge Labels */}
          <line x1="300" y1="42" x2="300" y2="56" stroke={palette.primary} strokeWidth="1.8" markerEnd="url(#arr-g)" />
          <text x="306" y="52" fontSize="7.2" fontWeight="700" fill={palette.primary}>User Requests &amp; Response Delivery</text>

          <line x1="215" y1="94" x2="215" y2="110" stroke={palette.primary} strokeWidth="1.8" markerEnd="url(#arr-g)" />
          <text x="220" y="105" fontSize="7" fontWeight="700" fill={palette.primary}>API JSON</text>

          <line x1="477" y1="94" x2="477" y2="110" stroke={palette.primary} strokeWidth="1.5" markerEnd="url(#arr-g)" />
          <text x="482" y="105" fontSize="7" fontWeight="700" fill={palette.primary}>SSR Auth</text>

          <line x1="375" y1="133" x2="390" y2="133" stroke={palette.primary} strokeWidth="1.5" markerEnd="url(#arr-g)" />

          <line x1="150" y1="154" x2="107" y2="174" stroke="#0F766E" strokeWidth="1.8" markerEnd="url(#arr-g)" />
          <text x="72" y="167" fontSize="6.8" fontWeight="700" fill="#0F766E">SQL CRUD</text>

          <line x1="270" y1="154" x2="300" y2="174" stroke="#0F766E" strokeWidth="1.8" markerEnd="url(#arr-g)" />
          <text x="288" y="167" fontSize="6.8" fontWeight="700" fill="#0F766E">RLS Guard</text>

          <line x1="375" y1="145" x2="440" y2="174" stroke={palette.accent} strokeWidth="1.5" markerEnd="url(#arr-o)" />
          <text x="382" y="166" fontSize="6.8" fontWeight="700" fill={palette.accent}>CSV / AI Proc.</text>

          {boxes.map((b) => {
            const isSel = !isPrintMode && selectedArchNode === b.key;
            const maxChars = b.w > 300 ? 54 : b.w > 220 ? 40 : 30;
            const lines = b.h <= 34 ? [b.label.slice(0, 42)] : wrap(b.label, maxChars);
            const startY =
              lines.length === 1 ? b.y + b.h / 2 + 3 : b.y + (b.h - (lines.length - 1) * 11) / 2 + 3;

            return (
              <g
                key={b.key}
                className={!isPrintMode ? "cursor-pointer" : ""}
                onClick={() => !isPrintMode && setSelectedArchNode(b.key === selectedArchNode ? null : b.key)}
              >
                <rect
                  x={b.x}
                  y={b.y}
                  width={b.w}
                  height={b.h}
                  rx="4"
                  fill={b.fill}
                  stroke={isSel ? palette.accent : b.stroke}
                  strokeWidth={isSel ? "2.4" : "1.4"}
                />
                <text
                  x={b.x + b.w / 2}
                  y={startY}
                  textAnchor="middle"
                  fill={b.text}
                  fontSize={b.h <= 34 ? "8.2" : "8.6"}
                  fontWeight="700"
                >
                  {lines.map((ln, idx) => (
                    <tspan key={idx} x={b.x + b.w / 2} dy={idx === 0 ? "0" : "11"} fontWeight={idx === 0 ? "700" : "600"}>
                      {ln}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Legend & Click Detail */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] px-2 py-1 border rounded-[4px]" style={{ backgroundColor: palette.surface, borderColor: palette.border }}>
          <div className="flex items-center gap-2.5 flex-wrap font-semibold">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 inline-block" style={{ backgroundColor: palette.primary }} /> Frontend</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 inline-block" style={{ backgroundColor: palette.chartColors.barSecondary }} /> API Backend</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 inline-block" style={{ backgroundColor: "#0F766E" }} /> Supabase/RLS</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 inline-block" style={{ backgroundColor: palette.accent }} /> AI/Fallback</span>
          </div>
          {!isPrintMode && (
            <span style={{ color: palette.mutedText }}>
              {selectedArchNode ? ARCH_COMPONENT_NOTES[selectedArchNode] : "Click any layer box to inspect verified files"}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (visualKey === "backend_architecture_table") {
    return (
      <div className="space-y-2.5">
        {/* Request Flow Diagram */}
        <div className="space-y-1">
          <ExpandBar
            label="Backend Request Processing Pipeline"
            visualKey={visualKey}
            isPrintMode={isPrintMode}
            onExpand={onExpand}
            palette={palette}
          />
          <div className="grid grid-cols-2 gap-1">
            {infographics.backendRequestFlow.map((step, idx) => (
              <div
                key={step}
                className="px-2 py-1 border rounded-[4px] text-[9.5px] font-semibold flex items-center gap-1.5"
                style={{
                  backgroundColor: idx === 3 ? "#FFF7ED" : palette.lightGreen,
                  borderColor: idx === 3 ? palette.accent : palette.border,
                  color: palette.text,
                }}
              >
                <span
                  className="w-4 h-4 rounded-[3px] text-[9px] font-black text-white flex items-center justify-center shrink-0"
                  style={{ backgroundColor: palette.primary }}
                >
                  {idx + 1}
                </span>
                <span className="leading-tight">{step}</span>
              </div>
            ))}
          </div>
        </div>

        <AcademicTable table={tables.backendTech} config={config} compact />
      </div>
    );
  }

  if (visualKey === "feature_matrix_progress") {
    const totalModules = charts.featureProgress.data.reduce((a, b) => a + b.value, 0) || 1;
    return (
      <div className="space-y-2.5">
        {/* Feature Implementation Status Progress Chart */}
        <div className="p-2 border rounded-[4px] space-y-1.5" style={{ backgroundColor: palette.lightGreen, borderColor: palette.border }}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase" style={{ color: palette.primary }}>
              {charts.featureProgress.title}
            </span>
            <span className="text-[9px] font-semibold" style={{ color: palette.mutedText }}>
              {totalModules} audited items
            </span>
          </div>
          <div className="w-full h-4 rounded-[3px] overflow-hidden flex border" style={{ borderColor: palette.border }}>
            {charts.featureProgress.data.map((d, i) => {
              const pct = Math.max(4, Math.round((d.value / totalModules) * 100));
              const fill =
                i === 0
                  ? palette.chartColors.barPrimary
                  : i === 1
                    ? palette.chartColors.highlightOrange
                    : "#64748B";
              return (
                <div
                  key={d.id}
                  style={{ width: `${pct}%`, backgroundColor: fill }}
                  className="h-full flex items-center justify-center text-[8.5px] font-bold text-white"
                >
                  {d.value}
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[9px] font-semibold">
            {charts.featureProgress.data.map((d, i) => {
              const fill =
                i === 0
                  ? palette.chartColors.barPrimary
                  : i === 1
                    ? palette.chartColors.highlightOrange
                    : "#64748B";
              return (
                <span key={d.id} className="inline-flex items-center gap-1" style={{ color: palette.text }}>
                  <span className="w-2.5 h-2.5 inline-block rounded-[2px]" style={{ backgroundColor: fill }} />
                  {d.label}: <strong>{d.value}</strong> ({Math.round((d.value / totalModules) * 100)}%)
                </span>
              );
            })}
          </div>
        </div>

        <AcademicTable table={tables.featureMatrix} config={config} compact />
      </div>
    );
  }

  if (visualKey === "mandi_bar_chart") {
    return (
      <div className="space-y-1">
        <ExpandBar
          label={charts.mandiPriceBar.title}
          visualKey={visualKey}
          isPrintMode={isPrintMode}
          onExpand={onExpand}
          palette={palette}
        />
        <div className="p-2 border rounded-[4px]" style={{ backgroundColor: palette.surface, borderColor: palette.border }}>
          <div className="h-40 w-full">
            {isPrintMode ? (
              <StaticVerticalBarSvg
                data={charts.mandiPriceBar.data}
                primaryColor={palette.chartColors.barPrimary}
                highlightColor={palette.chartColors.barSecondary}
                mutedColor={palette.mutedText}
                borderColor={palette.border}
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.mandiPriceBar.data} margin={{ top: 8, right: 6, left: -4, bottom: 26 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.border} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 8.5, fill: palette.text }}
                    interval={0}
                    angle={-22}
                    textAnchor="end"
                    height={40}
                  />
                  <YAxis tick={{ fontSize: 8.5, fill: palette.mutedText }} />
                  <Tooltip
                    formatter={(val) => [`₹${val}/qtl`, "Modal Rate"]}
                    contentStyle={{ fontSize: "10.5px", borderRadius: "4px", borderColor: palette.border }}
                  />
                  <Bar dataKey="value" radius={[2, 2, 0, 0]}>
                    {charts.mandiPriceBar.data.map((entry, idx) => (
                      <Cell
                        key={entry.id}
                        fill={idx < 2 ? palette.chartColors.highlightOrange : palette.chartColors.barPrimary}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <p className="text-[8.8px] pt-1 border-t" style={{ borderColor: palette.border, color: palette.mutedText }}>
            Y: {charts.mandiPriceBar.yAxisLabel} | X: {charts.mandiPriceBar.xAxisLabel} | Source: {charts.mandiPriceBar.source}
          </p>
        </div>
      </div>
    );
  }

  if (visualKey === "crop_pie_chart") {
    const total = charts.cropDistributionPie.data.reduce((a, b) => a + b.value, 0) || 1;
    const pieColors = palette.chartColors.pieColors;

    return (
      <div className="space-y-1">
        <ExpandBar
          label={charts.cropDistributionPie.title}
          visualKey={visualKey}
          isPrintMode={isPrintMode}
          onExpand={onExpand}
          palette={palette}
        />
        <div className="p-2 border rounded-[4px] grid grid-cols-12 gap-2 items-center" style={{ backgroundColor: palette.surface, borderColor: palette.border }}>
          <div className="col-span-5 h-32">
            {isPrintMode ? (
              <StaticDoughnutSvg data={charts.cropDistributionPie.data} colors={pieColors} textColor={palette.text} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.cropDistributionPie.data}
                    dataKey="value"
                    nameKey="label"
                    innerRadius={24}
                    outerRadius={50}
                    paddingAngle={2}
                  >
                    {charts.cropDistributionPie.data.map((entry, idx) => (
                      <Cell key={entry.id} fill={pieColors[idx % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${val} lots`, String(name)]}
                    contentStyle={{ fontSize: "10.5px", borderRadius: "4px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="col-span-7 grid grid-cols-2 gap-x-2 gap-y-1 text-[9px]">
            {charts.cropDistributionPie.data.map((d, idx) => (
              <div key={d.id} className="flex items-center justify-between gap-1 border-b pb-0.5" style={{ borderColor: palette.lightGreen }}>
                <span className="inline-flex items-center gap-1 truncate font-semibold" style={{ color: palette.text }}>
                  <span
                    className="w-2 h-2 rounded-[2px] shrink-0"
                    style={{ backgroundColor: pieColors[idx % pieColors.length] }}
                  />
                  {d.label}
                </span>
                <span className="font-bold tabular-nums shrink-0" style={{ color: palette.primary }}>
                  {d.value} ({Math.round((d.value / total) * 100)}%)
                </span>
              </div>
            ))}
          </div>
          <p className="col-span-12 text-[8.8px] pt-1 border-t" style={{ borderColor: palette.border, color: palette.mutedText }}>
            Sample: n={total} seeded active listings ({charts.cropDistributionPie.source}). Does not reflect live farmer adoption.
          </p>
        </div>
      </div>
    );
  }

  if (visualKey === "district_hbar_chart") {
    return (
      <div className="space-y-1">
        <ExpandBar
          label={charts.districtHorizontalBar.title}
          visualKey={visualKey}
          isPrintMode={isPrintMode}
          onExpand={onExpand}
          palette={palette}
        />
        <div className="p-2 border rounded-[4px]" style={{ backgroundColor: palette.surface, borderColor: palette.border }}>
          <div className="space-y-1">
            {(() => {
              const maxV = Math.max(1, ...charts.districtHorizontalBar.data.map((d) => d.value));
              return charts.districtHorizontalBar.data.map((d, idx) => {
                const pct = Math.max(8, Math.round((d.value / maxV) * 100));
                return (
                  <div key={d.id} className="grid grid-cols-12 items-center gap-1.5 text-[9px]">
                    <span className="col-span-4 font-semibold truncate" style={{ color: palette.text }}>
                      {d.label}
                    </span>
                    <div className="col-span-6 h-3 rounded-[2px]" style={{ backgroundColor: palette.lightGreen }}>
                      <div
                        className="h-full rounded-[2px]"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            idx === 0 ? palette.chartColors.highlightOrange : palette.chartColors.barPrimary,
                        }}
                      />
                    </div>
                    <span className="col-span-2 text-right font-bold tabular-nums" style={{ color: palette.primary }}>
                      {d.value} {d.unit}
                    </span>
                  </div>
                );
              });
            })()}
          </div>
          <p className="text-[8.8px] pt-1.5 mt-1.5 border-t" style={{ borderColor: palette.border, color: palette.mutedText }}>
            X: {charts.districtHorizontalBar.xAxisLabel} | Y: {charts.districtHorizontalBar.yAxisLabel} | Source: {charts.districtHorizontalBar.source}
          </p>
        </div>
      </div>
    );
  }

  if (visualKey === "dataset_summary_table") {
    return <AcademicTable table={tables.datasetSources} config={config} compact />;
  }

  if (visualKey === "evaluation_table") {
    return (
      <div className="space-y-1.5">
        <div className="p-1.5 border rounded-[4px] flex items-center gap-2 text-[9px] font-bold" style={{ backgroundColor: "#FFF7ED", borderColor: palette.accent, color: palette.accent }}>
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Preliminary k6 results are team-reported (raw export not committed); SUS usability study has not yet run.</span>
        </div>
        <AcademicTable table={tables.evaluationResults} config={config} compact />
      </div>
    );
  }

  if (visualKey === "limitations_future_table") {
    return <AcademicTable table={tables.limitationsFuture} config={config} compact />;
  }

  return null;
}

function StaticVerticalBarSvg({
  data,
  primaryColor,
  highlightColor,
  mutedColor,
  borderColor,
}: {
  data: PosterChartDatum[];
  primaryColor: string;
  highlightColor: string;
  mutedColor: string;
  borderColor: string;
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const w = 440;
  const h = 155;
  const padL = 36;
  const padB = 34;
  const plotW = w - padL - 10;
  const plotH = h - padB - 16;
  const slot = plotW / Math.max(1, data.length);
  const bw = Math.min(34, slot * 0.56);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full">
      <line x1={padL} y1="14" x2={padL} y2={14 + plotH} stroke={mutedColor} strokeWidth="1" />
      <line x1={padL} y1={14 + plotH} x2={w - 8} y2={14 + plotH} stroke={mutedColor} strokeWidth="1" />
      <line x1={padL} y1={14 + plotH / 2} x2={w - 8} y2={14 + plotH / 2} stroke={borderColor} strokeDasharray="3 3" strokeWidth="0.8" />
      <text x={padL - 4} y="18" textAnchor="end" fontSize="8" fill={mutedColor}>{maxVal}</text>
      <text x={padL - 4} y={14 + plotH} textAnchor="end" fontSize="8" fill={mutedColor}>0</text>
      {data.map((d, i) => {
        const bh = Math.max(3, (d.value / maxVal) * plotH);
        const x = padL + i * slot + (slot - bw) / 2;
        const y = 14 + plotH - bh;
        const fill = i < 2 ? highlightColor : primaryColor;
        return (
          <g key={d.id}>
            <rect x={x} y={y} width={bw} height={bh} rx="2" fill={fill} />
            <text x={x + bw / 2} y={Math.max(10, y - 3)} textAnchor="middle" fontSize="8" fontWeight="700" fill={fill}>
              {d.value}
            </text>
            <text x={x + bw / 2} y={14 + plotH + 11} textAnchor="middle" fontSize="7" fontWeight="600" fill={mutedColor}>
              {d.label.length > 10 ? `${d.label.slice(0, 9)}..` : d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function StaticDoughnutSvg({
  data,
  colors,
  textColor,
}: {
  data: PosterChartDatum[];
  colors: string[];
  textColor: string;
}) {
  const total = data.reduce((a, b) => a + b.value, 0) || 1;
  const cx = 65;
  const cy = 65;
  const rOuter = 50;
  const rInner = 25;

  const arcPaths = data.reduce<
    { id: string; d: string; fill: string; endAngle: number }[]
  >((acc, item, idx) => {
    const prevEnd = idx === 0 ? -Math.PI / 2 : acc[idx - 1].endAngle;
    const sliceAngle = (item.value / total) * Math.PI * 2;
    const startAngle = prevEnd;
    const endAngle = startAngle + sliceAngle;
    const largeArc = sliceAngle > Math.PI ? 1 : 0;

    const x1o = cx + rOuter * Math.cos(startAngle);
    const y1o = cy + rOuter * Math.sin(startAngle);
    const x2o = cx + rOuter * Math.cos(endAngle);
    const y2o = cy + rOuter * Math.sin(endAngle);

    const x2i = cx + rInner * Math.cos(endAngle);
    const y2i = cy + rInner * Math.sin(endAngle);
    const x1i = cx + rInner * Math.cos(startAngle);
    const y1i = cy + rInner * Math.sin(startAngle);

    const d = [
      `M ${x1o.toFixed(2)} ${y1o.toFixed(2)}`,
      `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2o.toFixed(2)} ${y2o.toFixed(2)}`,
      `L ${x2i.toFixed(2)} ${y2i.toFixed(2)}`,
      `A ${rInner} ${rInner} 0 ${largeArc} 0 ${x1i.toFixed(2)} ${y1i.toFixed(2)}`,
      "Z",
    ].join(" ");

    acc.push({
      id: item.id,
      d,
      fill: colors[idx % colors.length],
      endAngle,
    });
    return acc;
  }, []);

  return (
    <svg viewBox="0 0 130 130" className="w-full h-full">
      {arcPaths.map((arc) => (
        <path key={arc.id} d={arc.d} fill={arc.fill} stroke="#FFFFFF" strokeWidth="1" />
      ))}
      <text x={cx} y={cy + 3} textAnchor="middle" fontSize="9" fontWeight="800" fill={textColor}>
        n={total}
      </text>
    </svg>
  );
}
