'use client';

import React from 'react';
import { PricePrediction, HorizonForecastDetail } from '@/lib/types';
import { Brain, AlertTriangle, CheckCircle2, Calendar, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MandiForecastPanelProps {
  prediction: PricePrediction | null;
  loading?: boolean;
}

function HorizonCard({ label, detail }: { label: string; detail?: HorizonForecastDetail }) {
  if (!detail) return null;
  const hasForecast = detail.predicted_price !== null && detail.predicted_price !== undefined;

  return (
    <div className="rounded-xl border border-border bg-background p-3.5 space-y-1.5">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-bold text-foreground">{label}</span>
        <span>{detail.forecast_date || 'N/A'}</span>
      </div>

      {hasForecast ? (
        <>
          <div className="text-xl font-black text-emerald-800 dark:text-emerald-300 tabular-nums">
            ₹{Number(detail.predicted_price).toLocaleString('en-IN')} / qtl
          </div>
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>₹{detail.predicted_price_per_kg?.toFixed(2)}/kg</span>
            <span className="inline-flex items-center gap-1 font-semibold">
              {detail.forecast_trend === 'Upward' && <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />}
              {detail.forecast_trend === 'Downward' && <TrendingDown className="w-3.5 h-3.5 text-red-600" />}
              {detail.forecast_trend !== 'Upward' && detail.forecast_trend !== 'Downward' && (
                <Minus className="w-3.5 h-3.5 text-slate-500" />
              )}
              {typeof detail.expected_change_percent === 'number'
                ? `${detail.expected_change_percent >= 0 ? '+' : ''}${detail.expected_change_percent}%`
                : 'Flat'}
            </span>
          </div>
        </>
      ) : (
        <div className="space-y-1">
          <div className="text-sm font-bold text-amber-800 dark:text-amber-300">
            Forecast Unavailable
          </div>
          <p className="text-[11px] text-muted-foreground leading-snug">
            Status: {detail.prediction_status}
          </p>
        </div>
      )}
    </div>
  );
}

export default function MandiForecastPanel({ prediction, loading }: MandiForecastPanelProps) {
  if (loading) {
    return (
      <section className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
        Loading ML price forecast &amp; chronological model validation status...
      </section>
    );
  }

  if (!prediction) return null;

  const isStale = prediction.dataIsStale;
  const isReady = prediction.predictionStatus === 'ok';

  return (
    <section className="rounded-2xl border border-[#DFD9C8] bg-white p-5 space-y-4 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-xl bg-[#14452F] text-white shrink-0">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#14452F]">
              Multi-Horizon ML Price Forecast — {prediction.crop} ({prediction.district})
            </h2>
            <p className="text-xs text-[#4A564D]">
              Separate 1-day, 3-day, and 7-day forecast horizons with baseline holdout validation ({prediction.priceUnit})
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
            isReady && !isStale
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-300'
          }`}
        >
          {isReady && !isStale ? (
            <CheckCircle2 className="w-3.5 h-3.5" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5" />
          )}
          <span>{prediction.predictionStatus}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] p-3.5 space-y-1">
          <div className="text-xs font-semibold text-[#4A564D] flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            Latest Verified Price
          </div>
          {prediction.currentPricePerQuintal !== null ? (
            <>
              <div className="text-xl font-black text-[#14452F] tabular-nums">
                ₹{prediction.currentPricePerQuintal.toLocaleString('en-IN')} / qtl
              </div>
              <div className="text-xs text-[#4A564D]">
                ₹{prediction.currentPricePerKg?.toFixed(2)}/kg • Date:{' '}
                <strong>{prediction.currentPriceDate || 'N/A'}</strong>
              </div>
            </>
          ) : (
            <div className="text-sm font-bold text-red-700">No record found for this pair</div>
          )}
        </div>

        <HorizonCard label="1-Day Forecast Horizon" detail={prediction.horizons?.day1} />
        <HorizonCard label="3-Day Forecast Horizon" detail={prediction.horizons?.day3} />
        <HorizonCard label="7-Day Forecast Horizon" detail={prediction.horizons?.day7} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A564D] pt-2 border-t border-[#EFECE2]">
        <span>
          <strong>Model:</strong> {prediction.modelName || 'Not Promoted'}{' '}
          {prediction.modelVersion ? `(${prediction.modelVersion})` : ''} •{' '}
          <strong>Data Age:</strong>{' '}
          {typeof prediction.dataAgeHours === 'number' ? `${Math.round(prediction.dataAgeHours)}h` : 'Unknown'}
        </span>
        {prediction.statusMessage && (
          <span className="text-amber-800 font-medium">{prediction.statusMessage}</span>
        )}
      </div>
    </section>
  );
}
