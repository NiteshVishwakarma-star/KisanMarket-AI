"use client";

import React from "react";
import { HistoricalPrice } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Info, AlertCircle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/components/theme-provider";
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
  const { t } = useLanguage();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const validPoints = (data || []).filter(
    (d) => typeof d.modalPricePerKg === "number" && Number.isFinite(d.modalPricePerKg)
  );

  const first = validPoints[0];
  const last = validPoints[validPoints.length - 1];
  const deltaKg =
    first && last && typeof first.modalPricePerKg === "number" && typeof last.modalPricePerKg === "number"
      ? last.modalPricePerKg - first.modalPricePerKg
      : null;

  const gridStroke = isDark ? "#25382D" : "#E2E8F0";
  const axisTick = isDark ? "#A3B5A8" : "#64748B";
  const axisLine = isDark ? "#2E4639" : "#CBD5E1";
  const lineStroke = isDark ? "#34D399" : "#14452F";
  const activeDotFill = isDark ? "#6EE7B7" : "#15803D";

  return (
    <Card className="bg-card border-border shadow-sm rounded-2xl overflow-hidden">
      <CardHeader className="p-4 md:p-5 pb-2 border-b border-border/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>{t("dashboard.trendTitle")}</span>
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("dashboard.trendSubtitle", { crop: cropName })}
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-muted text-foreground border border-border">
            {t("dashboard.trendObsCount", { count: validPoints.length })}
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-4 md:p-5 space-y-4">
        {validPoints.length < 2 ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {t("dashboard.trendInsufficient", { count: validPoints.length, crop: cropName })}
            </span>
          </div>
        ) : (
          <>
            <div className="h-[260px] w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={validPoints} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: axisTick }}
                    tickLine={false}
                    axisLine={{ stroke: axisLine }}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 11, fill: axisTick }}
                    tickFormatter={(val) => `₹${val}`}
                    tickLine={false}
                    axisLine={{ stroke: axisLine }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? "#16231C" : "#0F172A",
                      borderRadius: "12px",
                      color: "#FFFFFF",
                      border: isDark ? "1px solid #25382D" : "none",
                      fontSize: "12px",
                    }}
                    formatter={(value: unknown) => [`₹${Number(value).toFixed(2)}/kg`, "Modal Price"]}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    wrapperStyle={{ fontSize: "12px", paddingBottom: "10px", color: axisTick }}
                  />
                  <Line
                    type="monotone"
                    name={t("dashboard.modalRateSeries", { crop: cropName })}
                    dataKey="modalPricePerKg"
                    stroke={lineStroke}
                    strokeWidth={3}
                    dot={{ r: 4, fill: lineStroke }}
                    activeDot={{ r: 6, fill: activeDotFill }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground pt-2 border-t border-border/70">
              <span className="flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-primary" />
                <span>
                  {first.date} → {last.date}
                  {deltaKg !== null && (
                    <>
                      {" • "}
                      <strong className="text-foreground">
                        {deltaKg >= 0 ? "+" : ""}₹{deltaKg.toFixed(2)}/kg
                      </strong>
                    </>
                  )}
                </span>
              </span>
              <span className="font-semibold text-foreground">
                INR/kg (INR/Quintal ÷ 100)
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
