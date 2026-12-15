"use client";

import React from "react";
import { Farmer, Produce } from "@/lib/mock-data";
import { Sparkles, Calendar } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface WelcomeCardProps {
  farmer: Farmer;
  produce: Produce;
  selectedCommodity: string;
  onSelectCommodity: (crop: string) => void;
  latestDataDate?: string | null;
  dataIsStale?: boolean;
}

export function WelcomeCard({
  farmer,
  selectedCommodity,
  onSelectCommodity,
  latestDataDate,
  dataIsStale = true,
}: WelcomeCardProps) {
  const { t, language } = useLanguage();
  const locale = language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN";
  const todayFormatted = new Date().toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const commodities = [
    { name: "Onion", label: "Onion", emoji: "🧅", qty: "500 kg" },
    { name: "Tomato", label: "Tomato", emoji: "🍅", qty: "300 kg" },
    { name: "Potato", label: "Potato", emoji: "🥔", qty: "750 kg" },
    { name: "Soyabean", label: "Soyabean", emoji: "🌱", qty: "500 kg" },
    { name: "Wheat", label: "Wheat", emoji: "🌾", qty: "1,000 kg" },
  ];

  return (
    <div className="bg-gradient-to-r from-teal-900 via-teal-850 to-emerald-900 rounded-2xl p-5 md:p-6 text-white shadow-md border border-teal-800/80 relative overflow-hidden">
      <div className="absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {dataIsStale
                ? t("dashboard.welcomeBadgeStale")
                : t("dashboard.welcomeBadgeLive")}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {t("dashboard.namaste", { name: farmer.name })} 👋
          </h1>
          <p className="text-sm text-teal-100/90 font-medium max-w-xl">
            {t("dashboard.welcomeSubtitle")}
          </p>
        </div>

        <div className="flex flex-wrap md:flex-col items-start md:items-end gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-teal-200 bg-teal-950/60 px-3 py-1.5 rounded-lg border border-teal-800/80">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {t("dashboard.todayLabel")}: {todayFormatted}
              {latestDataDate ? ` • ${t("dashboard.dataLabel")}: ${latestDataDate}` : ""}
            </span>
          </div>
          <span className="text-xs text-emerald-300 font-medium bg-emerald-950/80 px-3 py-1 rounded-lg border border-emerald-800/80">
            {farmer.fpoName}
          </span>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-teal-800/80 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-300 shrink-0">
          {t("dashboard.selectCommodity")}
        </span>
        {commodities.map((c) => {
          const isSelected =
            selectedCommodity.toLowerCase().includes(c.name.toLowerCase()) ||
            c.name.toLowerCase().includes(selectedCommodity.toLowerCase());
          return (
            <button
              key={c.name}
              onClick={() => onSelectCommodity(c.name)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 border ${
                isSelected
                  ? "bg-emerald-500 text-teal-950 border-emerald-400 shadow-sm"
                  : "bg-teal-950/50 text-teal-100 hover:bg-teal-900 border-teal-800"
              }`}
            >
              <span>{c.emoji}</span>
              <span>{c.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isSelected ? "bg-teal-950/30 text-teal-950" : "bg-teal-900 text-teal-300"
                }`}
              >
                {c.qty}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
