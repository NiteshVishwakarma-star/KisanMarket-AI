"use client";

import React from "react";
import { HistoricalPrice } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Info, AlertCircle } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

interface PriceTrendProps {
  data: HistoricalPrice[];
  cropName?: string;
}

export function PriceTrend({ data, cropName = "Onion" }: PriceTrendProps) {
  const validPoints = (data || []).filter(
    (d) => typeof d.modalPricePerKg === "number" && Number.isFinite(d.modalPricePerKg)
  );

  const first = validPoints[0];
  const last = validPoints[validPoints.length - 1];
  const deltaKg =
    first && last && typeof first.modalPricePerKg === "number" && typeof last.modalPricePerKg === "number"
      ? last.modalPricePerKg - first.modalPricePerKg
      : null;

  return (
    <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden">
      <CardHeader className="p-4 md:p-5 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Verified Historical Price Trend</span>
            </CardTitle>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Observed APMC modal price snapshots for <strong>{cropName}</strong> (derived INR/kg = INR/Quintal ÷ 100)
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
            {validPoints.length} Verified Observations
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-4 md:p-5 space-y-4">
        {validPoints.length < 2 ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Insufficient verified historical time-series observations ({validPoints.length} found) for {cropName} to render a multi-date trend without fabricating intermediate days.
            </span>
          </div>
        ) : (
          <>
            <div className="h-[260px] w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={validPoints} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={{ stroke: "#CBD5E1" }}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickFormatter={(val) => `₹${val}`}
                    tickLine={false}
                    axisLine={{ stroke: "#CBD5E1" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0F172A",
                      borderRadius: "12px",
                      color: "#FFFFFF",
                      border: "none",
                      fontSize: "12px",
                    }}
                    formatter={(value: unknown) => [`₹${Number(value).toFixed(2)}/kg`, "Modal Price"]}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: "12px", paddingBottom: "10px" }} />
                  <Line
                    type="monotone"
                    name={`${cropName} Modal Rate (₹/kg)`}
                    dataKey="modalPricePerKg"
                    stroke="#14452F"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#14452F" }}
                    activeDot={{ r: 6, fill: "#15803D" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-teal-600" />
                <span>
                  Window: {first.date} to {last.date}
                  {deltaKg !== null && (
                    <>
                      {" • Change: "}
                      <strong>
                        {deltaKg >= 0 ? "+" : ""}₹{deltaKg.toFixed(2)}/kg
                      </strong>
                    </>
                  )}
                </span>
              </span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Unit: INR/kg (derived from INR/Quintal)
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
