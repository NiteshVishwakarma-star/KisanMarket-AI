"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

interface HomeHeroSearchProps {
  suggestedCrops: string[];
}

export function HomeHeroSearch({ suggestedCrops }: HomeHeroSearchProps) {
  const [query, setQuery] = useState("");
  const router = useRouter();
  const { t } = useLanguage();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/marketplace?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/marketplace");
    }
  };

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-card p-2 rounded-2xl border border-border shadow-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all"
      >
        <div className="flex items-center gap-3 flex-1 px-3 py-2">
          <Search className="w-5 h-5 text-muted-foreground shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("home.searchPlaceholder")}
            aria-label={t("home.searchPlaceholder")}
            className="w-full bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>
        <Button
          type="submit"
          className="km-btn-press h-12 px-6 rounded-xl bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-base gap-2 shrink-0"
        >
          <span>{t("home.searchBtn")}</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </form>

      {suggestedCrops.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="font-semibold">{t("home.popularSearches")}</span>
          {suggestedCrops.slice(0, 6).map((crop) => (
            <button
              key={crop}
              type="button"
              onClick={() => router.push(`/marketplace?crop=${encodeURIComponent(crop)}`)}
              className="km-btn-press px-3 py-1 rounded-full bg-card border border-border text-[#14452F] dark:text-emerald-300 font-semibold hover:bg-muted transition-colors"
            >
              {crop}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
