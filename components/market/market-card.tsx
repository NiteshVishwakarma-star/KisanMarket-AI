import React from "react";
import { Mandi } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/common/status-badge";
import { MapPin, Navigation, Truck, Award, ArrowRight, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface MarketCardProps {
  market: Mandi;
  onSelect?: (market: Mandi) => void;
}

export function MarketCard({ market }: MarketCardProps) {
  const isRecommended = market.isRecommended;

  return (
    <Card
      className={`relative transition-all duration-200 rounded-2xl overflow-hidden flex flex-col justify-between ${
        isRecommended
          ? "border-2 border-emerald-500 dark:border-emerald-600 bg-white dark:bg-slate-900 shadow-md ring-2 ring-emerald-500/20"
          : "border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300"
      }`}
    >
      {isRecommended && (
        <div className="bg-emerald-600 text-white text-[11px] font-extrabold uppercase tracking-wider py-1 px-3 text-center flex items-center justify-center gap-1.5 shadow-xs">
          <Award className="w-3.5 h-3.5" />
          <span>Top Net Realization Option</span>
        </div>
      )}

      <CardHeader className="p-4 pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
              {market.name}
            </CardTitle>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
              {market.location}
            </p>
          </div>

          {typeof market.priceChange === "number" ? (
            <StatusBadge
              type="trend"
              value={`${market.priceChange >= 0 ? "+" : ""}₹${market.priceChange.toFixed(2)}/kg`}
            />
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
              <Calendar className="w-3 h-3" />
              {market.lastUpdated || "N/A"}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-1 space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block">
                Derived Mandi Rate (₹/kg)
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-slate-900 dark:text-slate-100">
                  ₹{market.pricePerKg.toFixed(2)}
                </span>
                <span className="text-xs font-semibold text-slate-500">/kg</span>
              </div>
              <span className="text-[10px] text-slate-400">
                ₹{market.pricePerQuintal.toLocaleString("en-IN")} / Quintal
              </span>
            </div>

            {market.estimatedNetRealization !== undefined && (
              <div className="text-right p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80">
                <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase block">
                  Est. Net (500 kg)
                </span>
                <span className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                  ₹{market.estimatedNetRealization.toLocaleString("en-IN")}
                </span>
              </div>
            )}
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1 text-xs">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                Est. Distance:
              </span>
              <span className="font-semibold">{market.distanceKm} km</span>
            </div>

            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Transport Est:
              </span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                ₹{market.transportCostEst.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        <Link href="/ai-recommendations" className="block w-full pt-1">
          <Button
            variant={isRecommended ? "default" : "outline"}
            size="sm"
            className={`w-full text-xs font-bold ${
              isRecommended
                ? "bg-teal-900 hover:bg-teal-950 text-white"
                : "border-slate-300 dark:border-slate-700"
            }`}
          >
            <span>Get AI Recommendation</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
