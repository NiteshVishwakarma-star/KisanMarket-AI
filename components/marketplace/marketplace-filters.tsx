"use client";

import React from "react";
import { SlidersHorizontal, X, Check, MapPin, Sprout, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { MarketplaceFacets, MarketplaceFilters } from "@/lib/types/marketplace";

interface FilterPanelProps {
  draft: MarketplaceFilters;
  facets: MarketplaceFacets | null;
  onChangeDraft: (patch: Partial<MarketplaceFilters>) => void;
  onApply: () => void;
  onClearAll: () => void;
  variant?: "sidebar" | "drawer";
  onCloseDrawer?: () => void;
}

export function MarketplaceFilterPanel({
  draft,
  facets,
  onChangeDraft,
  onApply,
  onClearAll,
  variant = "sidebar",
  onCloseDrawer,
}: FilterPanelProps) {
  const { t } = useLanguage();
  const categories = facets?.categories || [];
  const selectedCategories = draft.categories || [];
  const priceBoundMin = facets?.priceRange.min ?? 0;
  const priceBoundMax = facets?.priceRange.max ?? 50000;
  const sliderMaxVal =
    draft.maxPrice !== null && draft.maxPrice !== undefined ? draft.maxPrice : priceBoundMax;

  const toggleCategory = (cat: string) => {
    const exists = selectedCategories.includes(cat);
    const next = exists
      ? selectedCategories.filter((c) => c !== cat)
      : [...selectedCategories, cat];
    onChangeDraft({ categories: next, page: 1 });
  };

  return (
    <div className="space-y-6">
      {variant === "drawer" && (
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-primary" />
            <h2 className="font-heading font-bold text-lg text-foreground">{t("marketplace.filters")}</h2>
          </div>
          <button
            type="button"
            onClick={onCloseDrawer}
            className="p-2 rounded-lg text-muted-foreground hover:bg-muted"
            aria-label={t("common.close")}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-heading font-bold text-sm text-[#14452F] dark:text-emerald-300">{t("marketplace.categories")}</h3>
          <div className="space-y-2">
            {categories.map((cat) => {
              const checked = selectedCategories.includes(cat.name);
              return (
                <label
                  key={cat.name}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] hover:bg-white cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(cat.name)}
                      className="w-4 h-4 rounded accent-[#14452F] cursor-pointer"
                    />
                    <span className="text-sm font-medium text-[#1C241E]">{cat.name}</span>
                  </div>
                  <span className="text-xs font-bold text-[#4A564D] tabular-nums">{cat.count}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Crop Selection */}
      {facets && facets.crops.length > 0 && (
        <div className="space-y-2">
          <label htmlFor={`filter-crop-${variant}`} className="block font-heading font-bold text-sm text-[#14452F]">
            Crop
          </label>
          <select
            id={`filter-crop-${variant}`}
            value={draft.crop || ""}
            onChange={(e) => onChangeDraft({ crop: e.target.value, page: 1 })}
            className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD9C8] text-sm font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
          >
            <option value="">All Available Crops</option>
            {facets.crops.map((crop) => (
              <option key={crop} value={crop}>
                {crop}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Price Range */}
      <div className="space-y-3 pt-2 border-t border-[#EFECE2]">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-bold text-sm text-[#14452F]">Price Range (₹)</h3>
          <span className="text-xs font-bold text-[#2E7D32] tabular-nums">
            ₹{(draft.minPrice ?? priceBoundMin).toLocaleString("en-IN")} – ₹
            {sliderMaxVal.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-medium text-[#4A564D] mb-1">Min (₹)</label>
            <input
              type="number"
              min={0}
              placeholder={String(priceBoundMin)}
              value={draft.minPrice ?? ""}
              onChange={(e) =>
                onChangeDraft({
                  minPrice: e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                  page: 1,
                })
              }
              className="w-full h-10 px-3 rounded-xl bg-white border border-[#DFD9C8] text-sm text-[#1C241E] tabular-nums focus:outline-none focus:border-[#14452F]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A564D] mb-1">Max (₹)</label>
            <input
              type="number"
              min={0}
              placeholder={String(priceBoundMax)}
              value={draft.maxPrice ?? ""}
              onChange={(e) =>
                onChangeDraft({
                  maxPrice: e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                  page: 1,
                })
              }
              className="w-full h-10 px-3 rounded-xl bg-white border border-[#DFD9C8] text-sm text-[#1C241E] tabular-nums focus:outline-none focus:border-[#14452F]"
            />
          </div>
        </div>

        <div className="space-y-1">
          <input
            type="range"
            min={priceBoundMin}
            max={Math.max(priceBoundMax, 100)}
            step={priceBoundMax > 1000 ? 50 : 1}
            value={Math.min(sliderMaxVal, Math.max(priceBoundMax, 100))}
            onChange={(e) => onChangeDraft({ maxPrice: Number(e.target.value), page: 1 })}
            aria-label="Maximum price slider"
            className="w-full accent-[#14452F] cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-[#4A564D] tabular-nums">
            <span>₹{priceBoundMin.toLocaleString("en-IN")}</span>
            <span>₹{priceBoundMax.toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>

      {/* Location */}
      <div className="space-y-3 pt-2 border-t border-[#EFECE2]">
        <h3 className="font-heading font-bold text-sm text-[#14452F] flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-[#D98A00]" />
          <span>Location</span>
        </h3>

        {facets && facets.states.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-[#4A564D] mb-1">State</label>
            <select
              value={draft.state || ""}
              onChange={(e) => onChangeDraft({ state: e.target.value, page: 1 })}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD9C8] text-sm font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
            >
              <option value="">All States</option>
              {facets.states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        )}

        {facets && facets.districts.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-[#4A564D] mb-1">District</label>
            <select
              value={draft.district || ""}
              onChange={(e) => onChangeDraft({ district: e.target.value, page: 1 })}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD9C8] text-sm font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
            >
              <option value="">All Districts</option>
              {facets.districts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#4A564D] mb-1">
            City / Village
          </label>
          <input
            type="text"
            placeholder="e.g. Lasalgaon, Baramati"
            value={draft.city || ""}
            onChange={(e) => onChangeDraft({ city: e.target.value, page: 1 })}
            className="w-full h-10 px-3 rounded-xl bg-white border border-[#DFD9C8] text-sm text-[#1C241E] placeholder:text-[#6B766E] focus:outline-none focus:border-[#14452F]"
          />
        </div>
      </div>

      {/* Product Details */}
      <div className="space-y-3 pt-2 border-t border-[#EFECE2]">
        <h3 className="font-heading font-bold text-sm text-[#14452F]">Product Specifications</h3>

        {facets && facets.units.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-[#4A564D] mb-1.5">Pricing Unit</label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChangeDraft({ unit: "", page: 1 })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  !draft.unit
                    ? "bg-[#14452F] text-white border-[#14452F]"
                    : "bg-white text-[#1C241E] border-[#DFD9C8] hover:bg-[#EFECE2]"
                }`}
              >
                All Units
              </button>
              {facets.units.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onChangeDraft({ unit: draft.unit === u ? "" : u, page: 1 })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    draft.unit === u
                      ? "bg-[#14452F] text-white border-[#14452F]"
                      : "bg-white text-[#1C241E] border-[#DFD9C8] hover:bg-[#EFECE2]"
                  }`}
                >
                  per {u}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#4A564D] mb-1">
            Minimum Quantity Available
          </label>
          <input
            type="number"
            min={0}
            placeholder="e.g. 200"
            value={draft.minQty ?? ""}
            onChange={(e) =>
              onChangeDraft({
                minQty: e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                page: 1,
              })
            }
            className="w-full h-10 px-3 rounded-xl bg-white border border-[#DFD9C8] text-sm text-[#1C241E] tabular-nums focus:outline-none focus:border-[#14452F]"
          />
        </div>

        {facets && facets.qualities.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-[#4A564D] mb-1">Quality Grade</label>
            <select
              value={draft.quality || ""}
              onChange={(e) => onChangeDraft({ quality: e.target.value, page: 1 })}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD9C8] text-sm font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
            >
              <option value="">All Grades</option>
              {facets.qualities.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </div>
        )}

        {facets && facets.freshnessOptions.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-[#4A564D] mb-1">Freshness / Curing</label>
            <select
              value={draft.freshness || ""}
              onChange={(e) => onChangeDraft({ freshness: e.target.value, page: 1 })}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DFD9C8] text-sm font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
            >
              <option value="">Any Condition</option>
              {facets.freshnessOptions.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        )}

        {facets?.hasOrganicRecords && (
          <div>
            <label className="block text-xs font-medium text-[#4A564D] mb-1.5 flex items-center gap-1.5">
              <Sprout className="w-3.5 h-3.5 text-[#2E7D32]" />
              <span>Farming Practice</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { val: "all", label: "All" },
                { val: "organic", label: "Organic" },
                { val: "conventional", label: "Standard" },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() =>
                    onChangeDraft({
                      organic: opt.val as "all" | "organic" | "conventional",
                      page: 1,
                    })
                  }
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    (draft.organic || "all") === opt.val
                      ? "bg-[#14452F] text-white border-[#14452F]"
                      : "bg-white text-[#1C241E] border-[#DFD9C8] hover:bg-[#EFECE2]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Action Controls */}
      <div className="pt-4 border-t border-border grid grid-cols-2 gap-2.5">
        <Button
          type="button"
          variant="outline"
          onClick={onClearAll}
          className="km-btn-press h-11 rounded-xl border-border bg-card text-foreground hover:bg-muted font-semibold text-sm gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{t("marketplace.clearFilters")}</span>
        </Button>

        <Button
          type="button"
          onClick={() => {
            onApply();
            onCloseDrawer?.();
          }}
          className="km-btn-press h-11 rounded-xl bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 text-white font-semibold text-sm gap-1.5"
        >
          <Check className="w-4 h-4" />
          <span>{t("marketplace.applyFilters")}</span>
        </Button>
      </div>
    </div>
  );
}
