"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { PageHeader } from "@/components/common/page-header";
import { MarketCard } from "@/components/market/market-card";
import { MarketRanking } from "@/components/market/market-ranking";
import { PriceTrend } from "@/components/dashboard/price-trend";
import { EmptyState } from "@/components/common/empty-state";
import SourceFreshnessPanel from "@/components/SourceFreshnessPanel";
import NetMandiReturnCalculator from "@/components/NetMandiReturnCalculator";
import MandiPriceHistoryChart, { HistoryPoint } from "@/components/MandiPriceHistoryChart";
import FarmerFeedbackWidget from "@/components/FarmerFeedbackWidget";
import { mandiService } from "@/lib/services/mandi-service";
import { saveData, getData } from "@/lib/indexedDB";
import { Mandi, HistoricalPrice } from "@/lib/types";
import { MOCK_MARKETS } from "@/lib/mock-data";
import { Search, MapPin, Filter, Sparkles, Info, ArrowRight, TrendingUp, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CsvMandiRecord {
  date: string;
  mandi_name: string;
  district: string;
  crop: string;
  modal_price: number;
}

interface AgmarknetRecord {
  id: string;
  commodity: string;
  category: string;
  variety: string;
  grade: string;
  state: string;
  district: string;
  market: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  arrivalDate: string;
  unit: string;
  source: string;
}

const OFFLINE_CACHE_KEY = "kisanmarket_agmarknet_cache";

export default function MarketPricesPage() {
  const [selectedCrop, setSelectedCrop] = useState("Red Onion");
  const [selectedLocation, setSelectedLocation] = useState("Nashik, Maharashtra");
  const [searchTerm, setSearchTerm] = useState("");
  const [maxDistance, setMaxDistance] = useState<number>(300);

  const [markets, setMarkets] = useState<Mandi[]>(MOCK_MARKETS as Mandi[]);
  const [historyData, setHistoryData] = useState<HistoricalPrice[]>([]);
  const [csvRows, setCsvRows] = useState<CsvMandiRecord[]>([]);

  // Integrated Localhost KisanAI Agmarknet + History + Net Calculator state
  const [agmarknetRecords, setAgmarknetRecords] = useState<AgmarknetRecord[]>([]);
  const [selectedStateFilter, setSelectedStateFilter] = useState("");
  const [availableStates, setAvailableStates] = useState<string[]>([]);
  const [historyDays, setHistoryDays] = useState(30);
  const [historySeries, setHistorySeries] = useState<{
    commodity: string;
    points: HistoryPoint[];
    missingDataNote?: string;
  }>({ commodity: "Onion", points: [] });
  const [marketMeta, setMarketMeta] = useState<{
    source: string;
    sourceType: string;
    isStale: boolean;
    lastUpdated: string | null;
    warning?: string;
  }>({
    source: "Agmarknet / Backend Mandi Service",
    sourceType: "reference_snapshot",
    isStale: true,
    lastUpdated: null,
  });
  const [isOfflineCache, setIsOfflineCache] = useState(false);

  const [calcSelection, setCalcSelection] = useState<{
    commodity?: string;
    market?: string;
    modalPrice?: number;
  }>({});

  useEffect(() => {
    async function loadData() {
      const [marketsData, trendData] = await Promise.all([
        mandiService.getMarkets({ crop: selectedCrop, maxDistance, search: searchTerm }),
        mandiService.getHistoricalPrices(selectedCrop),
      ]);
      setMarkets(marketsData);
      setHistoryData(trendData);
    }
    loadData();
  }, [selectedCrop, maxDistance, searchTerm]);

  useEffect(() => {
    fetch("/api/mandi-prices?all=true", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.rows)) {
          setCsvRows(d.rows);
          if (d.rows[0] && !calcSelection.modalPrice) {
            setCalcSelection({
              commodity: d.rows[0].crop,
              market: d.rows[0].mandi_name,
              modalPrice: d.rows[0].modal_price,
            });
          }
        }
      })
      .catch(() => null);
  }, [calcSelection.modalPrice]);

  const loadAgmarknetIntelligence = useCallback(async () => {
    const queryCrop = selectedCrop.toLowerCase().includes("onion") ? "Onion" : selectedCrop;
    const params = new URLSearchParams({
      days: String(historyDays),
    });
    if (searchTerm.trim()) params.set("q", searchTerm.trim());
    if (selectedStateFilter) params.set("state", selectedStateFilter);
    if (!searchTerm.trim() && queryCrop) params.set("commodity", queryCrop);

    try {
      setIsOfflineCache(false);
      const res = await fetch(`/api/market-prices?${params.toString()}`);
      if (!res.ok) throw new Error("Market intelligence API error");
      const data = await res.json();
      setAgmarknetRecords(Array.isArray(data?.records) ? data.records : []);
      if (data?.facets?.states) setAvailableStates(data.facets.states);
      if (data?.history) setHistorySeries(data.history);
      if (data?.meta) setMarketMeta(data.meta);
      await saveData(OFFLINE_CACHE_KEY, data, 12 * 60 * 60 * 1000).catch(() => {});
    } catch {
      const cached = await getData<{
        records?: AgmarknetRecord[];
        facets?: { states?: string[] };
        history?: { commodity: string; points: HistoryPoint[]; missingDataNote?: string };
        meta?: typeof marketMeta;
      }>(OFFLINE_CACHE_KEY).catch(() => null);
      if (cached?.records) {
        setAgmarknetRecords(cached.records);
        if (cached.facets?.states) setAvailableStates(cached.facets.states);
        if (cached.history) setHistorySeries(cached.history);
        if (cached.meta) setMarketMeta({ ...cached.meta, isStale: true });
        setIsOfflineCache(true);
      }
    }
  }, [selectedCrop, searchTerm, selectedStateFilter, historyDays]);

  useEffect(() => {
    const t = setTimeout(() => loadAgmarknetIntelligence(), 180);
    return () => clearTimeout(t);
  }, [loadAgmarknetIntelligence]);

  const cropsList = [
    { name: "Red Onion", rate: "₹27.00/kg" },
    { name: "Tomato", rate: "₹27.00/kg" },
    { name: "Potato", rate: "₹22.00/kg" },
    { name: "Soybean", rate: "₹46.00/kg" },
    { name: "Wheat", rate: "₹31.00/kg" },
  ];

  const bestMandi = markets.find((m) => m.isRecommended) || markets[0] || MOCK_MARKETS[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EE] text-[#1C241E]">
      <SiteHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <PageHeader
          title="Live APMC Market Prices & Net Calculator"
          subtitle="Compare regional mandi modal rates, distance estimates, historical trends, and net farmer returns across India."
          badgeText="APMC Price Benchmarks"
          icon={<TrendingUp className="w-4 h-4 text-[#FACC15]" />}
          actionButton={
            <Link href="/ai-recommendations">
              <Button className="km-btn-press bg-[#EAB308] hover:bg-[#CA8A04] text-[#1C241E] font-bold text-xs h-11 px-5 rounded-xl gap-2">
                <Sparkles className="w-4 h-4" />
                <span>Get AI Recommendation</span>
              </Button>
            </Link>
          }
        />

        <SourceFreshnessPanel
          source={marketMeta.source}
          lastUpdated={marketMeta.lastUpdated}
          availability={
            isOfflineCache
              ? "offline"
              : marketMeta.sourceType === "live_agmarknet"
              ? "live"
              : marketMeta.sourceType === "cached_agmarknet"
              ? "cached"
              : "reference"
          }
          isStale={marketMeta.isStale || isOfflineCache}
          staleMessage={marketMeta.warning}
        />

        {isOfflineCache && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>Offline mode active: displaying last saved APMC snapshot.</span>
          </div>
        )}

        {/* Crop Quick Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-[#4A564D] block">
            Select Commodity
          </label>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {cropsList.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setSelectedCrop(c.name)}
                className={`km-btn-press flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors shrink-0 border ${
                  selectedCrop === c.name
                    ? "bg-[#14452F] text-white border-[#14452F]"
                    : "bg-white text-[#1C241E] border-[#DFD9C8] hover:bg-[#EFECE2]"
                }`}
              >
                <span>{c.name}</span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-md tabular-nums ${
                    selectedCrop === c.name
                      ? "bg-[#2E7D32] text-white"
                      : "bg-[#EFECE2] text-[#4A564D]"
                  }`}
                >
                  {c.rate}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Search, State & Distance Filter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white p-4 rounded-2xl border border-[#DFD9C8]">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4A564D]" />
            <input
              type="text"
              placeholder="Search mandi, crop, or city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-11 pl-10 pr-3 bg-[#FAF8F3] border border-[#DFD9C8] rounded-xl text-sm text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
            />
          </div>

          <select
            value={selectedStateFilter}
            onChange={(e) => setSelectedStateFilter(e.target.value)}
            aria-label="Filter APMC State"
            className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#DFD9C8] rounded-xl text-sm text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
          >
            <option value="">All India States (APMC)</option>
            {availableStates.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D98A00]" />
            <input
              type="text"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full h-11 pl-10 pr-3 bg-[#FAF8F3] border border-[#DFD9C8] rounded-xl text-sm text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              placeholder="Farmer district..."
            />
          </div>

          <div className="flex items-center gap-2.5 px-3.5 h-11 bg-[#FAF8F3] border border-[#DFD9C8] rounded-xl text-xs">
            <Filter className="w-4 h-4 text-[#4A564D] shrink-0" />
            <span className="font-semibold text-[#4A564D] shrink-0">Radius:</span>
            <input
              type="range"
              min="20"
              max="400"
              step="20"
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              className="w-full accent-[#14452F] cursor-pointer"
            />
            <span className="font-bold text-[#14452F] shrink-0 tabular-nums">
              {maxDistance} km
            </span>
          </div>
        </div>

        {/* Best Mandi Callout */}
        {bestMandi && (
          <div className="p-5 rounded-2xl bg-[#14452F] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#215B3F]">
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 rounded-xl bg-[#2E7D32] text-[#FACC15] shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#FDE68A]">
                  Top Net Realization Option
                </span>
                <h2 className="text-lg font-extrabold">
                  {bestMandi.name} ({bestMandi.distanceKm} km)
                </h2>
                <p className="text-xs text-[#CDE0D2] tabular-nums">
                  Est. Net Realization:{" "}
                  <strong>₹{bestMandi.estimatedNetRealization?.toLocaleString("en-IN")}</strong>
                </p>
              </div>
            </div>

            <Link href="/ai-recommendations">
              <Button
                size="sm"
                className="km-btn-press bg-[#EAB308] hover:bg-[#CA8A04] text-[#1C241E] font-bold text-xs h-10 px-4 rounded-xl gap-1.5"
              >
                <span>View AI Breakdown</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        )}

        {/* APMC Dataset Table from Main FastAPI/CSV backend */}
        {csvRows.length > 0 && (
          <div className="bg-white border border-[#DFD9C8] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#DFD9C8] flex items-center justify-between">
              <h2 className="font-heading font-bold text-base text-[#14452F]">
                Verified APMC Mandi CSV Dataset ({csvRows.length} Records)
              </h2>
              <span className="text-xs font-medium text-[#4A564D]">Click any row to load into Net Return Calculator</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#EFECE2] border-b border-[#DFD9C8] text-xs font-bold uppercase text-[#4A564D]">
                    <th className="py-3 px-4">Mandi</th>
                    <th className="py-3 px-4">Crop</th>
                    <th className="py-3 px-4">District</th>
                    <th className="py-3 px-4">Modal Price (₹/Quintal)</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE2]">
                  {csvRows.map((r) => (
                    <tr
                      key={`${r.mandi_name}-${r.crop}-${r.date}`}
                      onClick={() =>
                        setCalcSelection({
                          commodity: r.crop,
                          market: r.mandi_name,
                          modalPrice: r.modal_price,
                        })
                      }
                      className="hover:bg-[#FAF8F3] cursor-pointer"
                    >
                      <td className="py-3 px-4 font-bold text-[#1C241E]">{r.mandi_name}</td>
                      <td className="py-3 px-4 font-semibold text-[#14452F]">{r.crop}</td>
                      <td className="py-3 px-4 text-[#4A564D]">{r.district}</td>
                      <td className="py-3 px-4 font-extrabold text-[#14452F] tabular-nums">
                        ₹{r.modal_price.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4 text-[#4A564D] tabular-nums">{r.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Nationwide Agmarknet Comparison Cards from Localhost Intelligence API */}
        {agmarknetRecords.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#1C241E]">
                All-India Agmarknet Benchmarks ({agmarknetRecords.length})
              </h2>
              <span className="text-xs text-[#4A564D]">Select a mandi to pre-fill calculator</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {agmarknetRecords.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#DFD9C8] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-base text-[#14452F]">{item.commodity}</h3>
                        <p className="text-xs text-[#4A564D]">
                          Variety: {item.variety} • Grade: {item.grade}
                        </p>
                      </div>
                      <span className="text-right">
                        <span className="block font-extrabold text-lg text-[#14452F]">
                          ₹{item.modalPrice.toLocaleString("en-IN")}
                        </span>
                        <span className="text-[11px] text-[#4A564D]">Rs/Quintal</span>
                      </span>
                    </div>
                    <p className="text-xs text-[#4A564D] mt-2">
                      {item.market}, {item.district}, {item.state}
                    </p>
                    <p className="text-xs text-[#4A564D] mt-1">
                      Min–Max: ₹{item.minPrice.toLocaleString("en-IN")} – ₹{item.maxPrice.toLocaleString("en-IN")} • {item.arrivalDate}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setCalcSelection({
                        commodity: item.commodity,
                        market: item.market,
                        modalPrice: item.modalPrice,
                      })
                    }
                    className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-[#EFECE2] hover:bg-[#14452F] hover:text-white text-[#14452F] transition-colors"
                  >
                    Use Rate in Net Return Calculator
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <h2 className="text-base font-extrabold text-[#1C241E]">
            Regional Mandi Rankings
          </h2>
          <MarketRanking markets={markets} />
        </div>

        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1C241E]">
              APMC Mandi Comparison ({markets.length} Mandis Found)
            </h2>
            <span className="text-xs text-[#4A564D] font-medium">Sorted by Net Realization</span>
          </div>

          {markets.length === 0 ? (
            <EmptyState
              title="No Mandis Within Selected Distance"
              description={`No APMC mandis found within ${maxDistance} km. Try expanding the distance radius slider.`}
              onResetFilters={() => setMaxDistance(400)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {markets.map((m) => (
                <MarketCard key={m.id} market={m} />
              ))}
            </div>
          )}
        </div>

        <MandiPriceHistoryChart
          commodity={historySeries.commodity}
          points={historySeries.points}
          daysRequested={historyDays}
          onDaysChange={setHistoryDays}
          missingDataNote={historySeries.missingDataNote}
        />

        <NetMandiReturnCalculator
          selectedCommodity={calcSelection.commodity || selectedCrop}
          selectedMarket={calcSelection.market || bestMandi?.name}
          suggestedPricePerQuintal={calcSelection.modalPrice || bestMandi?.pricePerQuintal}
        />

        <PriceTrend data={historyData} cropName={selectedCrop} />

        <FarmerFeedbackWidget feature="market-prices" />

        <div className="p-4 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex items-start gap-2.5 text-xs text-[#854D0E]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Notice:</strong> Mandi modal rates and transport quotes reflect regional APMC benchmarks and dataset snapshots. Always confirm final arrival lot pricing with your buyer or mandi commission agent.
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
