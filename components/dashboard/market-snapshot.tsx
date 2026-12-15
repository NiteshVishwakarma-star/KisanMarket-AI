import React from "react";
import { Mandi } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/common/status-badge";
import { MapPin, Navigation, Truck, Award, AlertTriangle, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MarketSnapshotProps {
  markets: Mandi[];
  onSelectMarket?: (market: Mandi) => void;
  isStale?: boolean;
  latestDataDate?: string | null;
}

export function MarketSnapshot({
  markets,
  onSelectMarket,
  isStale = true,
  latestDataDate,
}: MarketSnapshotProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
            <span>Market Price Snapshot</span>
            {isStale ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800">
                <AlertTriangle className="w-3.5 h-3.5" />
                Stale Historical Data{latestDataDate ? ` (${latestDataDate})` : ""}
              </span>
            ) : (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Verified Recent Bulletin{latestDataDate ? ` (${latestDataDate})` : ""}
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Comparing verified APMC modal rates (INR/Quintal &amp; derived INR/kg) with estimated freight for 500 kg
          </p>
        </div>
      </div>

      {markets.length === 0 ? (
        <div className="p-5 rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          No verified APMC mandi price records match the selected commodity right now. No fabricated fallback prices are shown.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {markets.slice(0, 6).map((market) => {
            const isRecommended = market.isRecommended;

            return (
              <Card
                key={market.id}
                className={`relative transition-all duration-200 rounded-2xl overflow-hidden ${
                  isRecommended
                    ? "border-2 border-emerald-500 dark:border-emerald-600 bg-white dark:bg-slate-900 shadow-md ring-2 ring-emerald-500/20"
                    : "border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300"
                }`}
              >
                {isRecommended && (
                  <div className="bg-emerald-600 text-white text-[11px] font-extrabold uppercase tracking-wider py-1 px-3 text-center flex items-center justify-center gap-1.5 shadow-xs">
                    <Award className="w-3.5 h-3.5" />
                    <span>Highest Verified Rate Option</span>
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

                <CardContent className="p-4 pt-1 space-y-3">
                  <div className="flex items-baseline justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block">
                        Derived Modal Rate
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-slate-900 dark:text-slate-100">
                          ₹{market.pricePerKg.toFixed(2)}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">/kg</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        Source Rate ({market.priceUnit || "Rs/Quintal"})
                      </span>
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                        ₹{market.pricePerQuintal.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1.5 text-xs">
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

                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-700/60 text-[11px]">
                      <span className="text-slate-500">Status:</span>
                      <span className="font-semibold text-slate-700">
                        {market.isStale ? "Stale Snapshot" : "Verified"}
                      </span>
                    </div>
                  </div>

                  <Button
                    variant={isRecommended ? "default" : "outline"}
                    size="sm"
                    onClick={() => onSelectMarket?.(market)}
                    className={`w-full text-xs font-bold ${
                      isRecommended
                        ? "bg-teal-900 hover:bg-teal-950 text-white"
                        : "border-slate-300 dark:border-slate-700"
                    }`}
                  >
                    {isRecommended ? "Top Verified Option" : "View Market Details"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
