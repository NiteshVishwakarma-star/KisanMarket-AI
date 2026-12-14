import React from "react";
import { SellRecommendation } from "@/lib/types";
import { Layers } from "lucide-react";

interface RecommendationBreakdownProps {
  recommendation: SellRecommendation;
  quantityKg?: number;
}

export function RecommendationBreakdown({
  recommendation,
  quantityKg = 500,
}: RecommendationBreakdownProps) {
  const {
    recommendedMarket,
    grossTerminalValue,
    transportationCost,
    otherEstimatedCosts,
    estimatedNetRealization,
    netRealizationPerKg,
  } = recommendation;

  return (
    <div className="space-y-4">
      <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Estimated Net Realization Calculation</span>
          </h4>
          <span className="text-[11px] text-slate-500 font-medium">
            {quantityKg} kg Lot Math
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 block mb-0.5 font-medium">Gross Terminal Value</span>
            <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
              ₹{grossTerminalValue.toLocaleString("en-IN")}
            </span>
            <span className="text-[10px] text-slate-400 block font-medium">
              ({quantityKg} kg × ₹{recommendedMarket.pricePerKg.toFixed(2)}/kg)
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 block mb-0.5 font-medium">Est. Transportation</span>
            <span className="text-lg font-bold text-red-600 dark:text-red-400">
              -₹{transportationCost.toLocaleString("en-IN")}
            </span>
            <span className="text-[10px] text-slate-400 block font-medium">
              (~{recommendedMarket.distanceKm} km est.)
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 block mb-0.5 font-medium">Handling &amp; Cess</span>
            <span className="text-lg font-bold text-amber-600 dark:text-amber-400">
              -₹{otherEstimatedCosts.toLocaleString("en-IN")}
            </span>
            <span className="text-[10px] text-slate-400 block font-medium">(Est. Fees)</span>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800">
            <span className="text-emerald-900 dark:text-emerald-300 block mb-0.5 font-bold">
              Est. Net Realization
            </span>
            <span className="text-lg font-black text-emerald-700 dark:text-emerald-300">
              ₹{estimatedNetRealization.toLocaleString("en-IN")}
            </span>
            <span className="text-[10px] text-emerald-700 dark:text-emerald-400 block font-bold">
              (₹{netRealizationPerKg.toFixed(2)} net/kg)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
