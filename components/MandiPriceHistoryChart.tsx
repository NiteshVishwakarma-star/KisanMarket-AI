'use client';

import React from 'react';
import { TrendingUp, AlertCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export interface HistoryPoint {
  date: string;
  commodity: string;
  market: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
}

interface MandiPriceHistoryChartProps {
  commodity: string;
  points: HistoryPoint[];
  daysRequested: number;
  onDaysChange: (days: number) => void;
  missingDataNote?: string;
}

export default function MandiPriceHistoryChart({
  commodity,
  points,
  daysRequested,
  onDaysChange,
  missingDataNote,
}: MandiPriceHistoryChartProps) {
  const { t } = useLanguage();
  const minVal = points.length > 0 ? Math.min(...points.map((p) => p.minPrice)) : 0;
  const maxVal = points.length > 0 ? Math.max(...points.map((p) => p.maxPrice)) : 100;
  const range = Math.max(1, maxVal - minVal);

  const svgWidth = 640;
  const svgHeight = 200;
  const padX = 48;
  const padY = 24;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padY * 2;

  const polylinePoints =
    points.length > 1
      ? points
          .map((pt, idx) => {
            const x = padX + (idx / (points.length - 1)) * plotW;
            const y = padY + plotH - ((pt.modalPrice - minVal) / range) * plotH;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <TrendingUp className="h-5 w-5 text-emerald-600" />
          <div>
            <h3 className="text-base sm:text-lg font-bold text-foreground">
              {t('marketPrices.historyTitle')} — {commodity}
            </h3>
            <p className="text-xs text-muted-foreground">
              Observed APMC modal price snapshots (never interpolated or fabricated)
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-border overflow-hidden text-xs font-semibold">
          {[15, 30, 60].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onDaysChange(d)}
              className={`px-3 py-1.5 transition-colors ${
                daysRequested === d
                  ? 'bg-emerald-600 text-white'
                  : 'bg-background text-muted-foreground hover:bg-muted'
              }`}
            >
              {d}D
            </button>
          ))}
        </div>
      </div>

      {points.length < 2 ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-200">
          <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
          <span>
            {missingDataNote ||
              `Insufficient verified historical data points for ${commodity} in the current dataset.`}
          </span>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full min-w-[460px] h-48"
              role="img"
              aria-label={`Price trend chart for ${commodity}`}
            >
              <line x1={padX} y1={padY} x2={padX} y2={padY + plotH} stroke="currentColor" strokeOpacity={0.18} />
              <line x1={padX} y1={padY + plotH} x2={padX + plotW} y2={padY + plotH} stroke="currentColor" strokeOpacity={0.18} />

              <text x={4} y={padY + 6} fontSize="11" fill="currentColor" opacity={0.6}>
                ₹{maxVal}
              </text>
              <text x={4} y={padY + plotH} fontSize="11" fill="currentColor" opacity={0.6}>
                ₹{minVal}
              </text>

              <polyline
                fill="none"
                stroke="#059669"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />

              {points.map((pt, idx) => {
                const x = padX + (idx / (points.length - 1)) * plotW;
                const y = padY + plotH - ((pt.modalPrice - minVal) / range) * plotH;
                return (
                  <g key={pt.date}>
                    <circle cx={x} cy={y} r="4.5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                    <text
                      x={x}
                      y={y - 10}
                      fontSize="11"
                      fontWeight="600"
                      textAnchor="middle"
                      fill="currentColor"
                    >
                      ₹{pt.modalPrice}
                    </text>
                    <text
                      x={x}
                      y={svgHeight - 4}
                      fontSize="10"
                      textAnchor="middle"
                      fill="currentColor"
                      opacity={0.65}
                    >
                      {pt.date.slice(5)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="text-xs text-muted-foreground flex flex-wrap justify-between gap-2">
            <span>Market: {points[0]?.market}</span>
            <span>
              Range: ₹{minVal.toLocaleString('en-IN')} – ₹{maxVal.toLocaleString('en-IN')} / Quintal
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
