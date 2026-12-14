"use client";

import React from "react";
import { SellRecommendation } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Award,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Info,
  Layers,
  AlertTriangle,
} from "lucide-react";

interface RecommendationCardProps {
  recommendation: SellRecommendation | null;
  cropName?: string;
  quantityKg?: number;
  onViewAnalysis?: () => void;
  onCompareMarkets?: () => void;
}

export function RecommendationCard({
  recommendation,
  cropName = "Selected Crop",
  quantityKg = 500,
  onViewAnalysis,
  onCompareMarkets,
}: RecommendationCardProps) {
  if (!recommendation) {
    return (
      <Card className="bg-white border border-amber-200 rounded-2xl p-6 space-y-2 shadow-sm">
        <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>Market Recommendation Unavailable</span>
        </div>
        <p className="text-xs text-slate-600">
          Could not load verified mandi price and recommendation telemetry for {cropName}. Confirm rates on the Market Prices page.
        </p>
      </Card>
    );
  }

  const {
    recommendedMarket,
    estimatedNetRealization,
    netRealizationPerKg,
    grossTerminalValue,
    transportationCost,
    netGainVsLocalMandi,
    reasons,
    timingAdvice,
    recommendationReliable,
    disclaimer,
  } = recommendation;

  return (
    <Card className="bg-gradient-to-b from-white via-emerald-50/30 to-teal-50/40 dark:from-slate-900 dark:via-emerald-950/20 dark:to-slate-900 border-2 border-emerald-500/80 dark:border-emerald-600 shadow-lg rounded-2xl overflow-hidden relative">
      <div className="bg-gradient-to-r from-teal-900 via-emerald-800 to-teal-900 text-white px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-md bg-amber-400 text-amber-950">
            <Sparkles className="w-4 h-4 fill-current" />
          </div>
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-emerald-300">
              {recommendationReliable ? "Validated Sell / Hold Advisory" : "Freshness-Gated Advisory"}
            </span>
            <h2 className="text-base font-extrabold tracking-tight">{timingAdvice}</h2>
          </div>
        </div>

        <span className="bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5">
          <Award className="w-3.5 h-3.5 text-amber-300" />
          <span>{recommendationReliable ? "Validated Forecast" : "Stale / Unvalidated"}</span>
        </span>
      </div>

      <CardContent className="p-5 md:p-6 space-y-5">
        {!recommendationReliable && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Advisory Caution:</strong> Underlying APMC prices are stale or historical observations are insufficient for a validated forecast. Do not treat speculative timing advice as live.
            </span>
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 p-4 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900 shadow-sm">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Top Verified Mandi Option
            </p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
              <span>{recommendedMarket.name}</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                ~{recommendedMarket.distanceKm} km
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
              <span>
                Bulletin Rate: <strong className="text-slate-900 dark:text-slate-100">₹{recommendedMarket.pricePerKg.toFixed(2)}/kg</strong>
                {recommendedMarket.lastUpdated ? ` (${recommendedMarket.lastUpdated})` : ""}
              </span>
              {netGainVsLocalMandi > 0 && (
                <>
                  <span>•</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    +₹{netGainVsLocalMandi.toLocaleString("en-IN")} vs Alt Mandi
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="bg-gradient-to-br from-emerald-600 to-teal-800 text-white p-4 rounded-xl shadow-md min-w-[240px] text-right space-y-1">
            <div className="flex items-center justify-end gap-1 text-emerald-200 text-xs font-bold uppercase tracking-wider">
              <span>Estimated Net Realization</span>
              <Info className="w-3.5 h-3.5" />
            </div>
            <div className="text-3xl md:text-4xl font-black tracking-tight leading-none text-amber-300">
              ₹{estimatedNetRealization.toLocaleString("en-IN")}
            </div>
            <p className="text-xs text-emerald-100/90 font-medium">
              Net: <strong>₹{netRealizationPerKg.toFixed(2)}/kg</strong> ({quantityKg} kg lot)
            </p>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl p-4 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Realization Breakdown Math</span>
            </h4>
            <span className="text-[11px] text-slate-500 font-medium">
              {quantityKg} kg {cropName}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 block mb-0.5">Gross Value</span>
              <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                ₹{grossTerminalValue.toLocaleString("en-IN")}
              </span>
              <span className="text-[10px] text-slate-400 block">
                ({quantityKg} kg × ₹{recommendedMarket.pricePerKg.toFixed(2)}/kg)
              </span>
            </div>

            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 block mb-0.5">Est. Transport &amp; Freight</span>
              <span className="text-base font-bold text-red-600 dark:text-red-400">
                -₹{transportationCost.toLocaleString("en-IN")}
              </span>
              <span className="text-[10px] text-slate-400 block">
                (~{recommendedMarket.distanceKm} km distance formula)
              </span>
            </div>

            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800">
              <span className="text-emerald-800 dark:text-emerald-300 block mb-0.5 font-semibold">
                Estimated Net Realization
              </span>
              <span className="text-base font-black text-emerald-700 dark:text-emerald-300">
                ₹{estimatedNetRealization.toLocaleString("en-IN")}
              </span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">
                (After logistics &amp; cess)
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Evidence &amp; Data Telemetry</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {reasons.map((reason, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs text-xs"
              >
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                  {idx + 1}
                </div>
                <p className="text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                  {reason}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-snug">{disclaimer}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <Button
            onClick={onViewAnalysis}
            className="w-full sm:w-auto bg-teal-900 hover:bg-teal-950 text-white font-bold px-6 text-xs h-11 rounded-xl shadow-sm gap-2"
          >
            <span>Open AI Recommendations</span>
            <ArrowRight className="w-4 h-4" />
          </Button>

          <Button
            variant="outline"
            onClick={onCompareMarkets}
            className="w-full sm:w-auto border-emerald-600 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 font-bold px-6 text-xs h-11 rounded-xl gap-2"
          >
            <span>Compare Markets</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
