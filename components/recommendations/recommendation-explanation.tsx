import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Lightbulb, CheckCircle2, AlertTriangle } from "lucide-react";

interface RecommendationExplanationProps {
  explanation: string;
  dataSource?: string;
  isReliable?: boolean;
}

export function RecommendationExplanation({
  explanation,
  dataSource,
  isReliable = false,
}: RecommendationExplanationProps) {
  return (
    <Card className="bg-gradient-to-br from-emerald-50 via-teal-50 to-white dark:from-slate-900 dark:via-emerald-950/40 dark:to-slate-900 border border-emerald-200 dark:border-emerald-800 shadow-xs rounded-2xl">
      <CardContent className="p-5 space-y-3">
        <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300">
          <div className="p-1.5 rounded-lg bg-emerald-600 text-white shrink-0">
            <Lightbulb className="w-5 h-5" />
          </div>
          <h3 className="text-base font-extrabold">Advisory Reasoning &amp; Data Basis</h3>
        </div>

        <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium bg-white/80 dark:bg-slate-800/80 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900 shadow-2xs">
          &ldquo;{explanation}&rdquo;
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
          <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
            {isReliable ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <span>
              <strong>Validation Gate:</strong>{" "}
              {isReliable
                ? "Verified recent prices and validated ML horizon available."
                : "Confidence gated because data is stale or chronological history < 18 points."}
            </span>
          </div>

          <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Source Basis:</strong> {dataSource || "Verified APMC Records (INR/Quintal)"}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
