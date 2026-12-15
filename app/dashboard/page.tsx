"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { WelcomeCard } from "@/components/dashboard/welcome-card";
import { ProduceCard } from "@/components/dashboard/produce-card";
import { MarketSnapshot } from "@/components/dashboard/market-snapshot";
import { RecommendationCard } from "@/components/dashboard/recommendation-card";
import { PriceTrend } from "@/components/dashboard/price-trend";
import { BuyerMatches } from "@/components/dashboard/buyer-matches";
import { MarketAlertCard } from "@/components/dashboard/market-alert";
import SourceFreshnessPanel from "@/components/SourceFreshnessPanel";
import MandiForecastPanel from "@/components/market/MandiForecastPanel";
import { mandiService } from "@/lib/services/mandi-service";
import { recommendationService } from "@/lib/services/recommendation-service";
import { predictionService } from "@/lib/services/prediction-service";
import { buyerService } from "@/lib/services/buyer-service";
import { marketplaceService } from "@/lib/services/marketplace-service";
import { EditListingModal } from "@/components/marketplace/edit-listing-modal";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/contexts/LanguageContext";
import { Mandi, Buyer, HistoricalPrice, SellRecommendation, PricePrediction } from "@/lib/types";
import { MarketplaceProduct } from "@/lib/types/marketplace";
import { MandiFreshnessReport } from "@/lib/mandi/freshness";
import { MOCK_CURRENT_PRODUCE } from "@/lib/mock-data";
import { ArrowRight, Store, Pencil } from "lucide-react";

export default function FarmerDashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState("Onion");

  const [markets, setMarkets] = useState<Mandi[]>([]);
  const [freshness, setFreshness] = useState<MandiFreshnessReport | null>(null);
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [historyData, setHistoryData] = useState<HistoricalPrice[]>([]);
  const [recommendation, setRecommendation] = useState<SellRecommendation | null>(null);
  const [prediction, setPrediction] = useState<PricePrediction | null>(null);
  const [userListings, setUserListings] = useState<MarketplaceProduct[]>([]);
  const [editingListing, setEditingListing] = useState<MarketplaceProduct | null>(null);

  const farmerDistrict = user?.district || "Nashik";
  const farmerState = user?.state || "Maharashtra";

  const farmerData = {
    id: `FARMER-${user?.user_id || "GUEST"}`,
    name: user?.full_name || "Farmer",
    location: user?.village ? `${user.village}, ${farmerDistrict}` : farmerDistrict,
    village: user?.village || "",
    district: farmerDistrict,
    state: farmerState,
    hubRegion: `${farmerDistrict} APMC Hub`,
    fpoName: "KisanMarket Verified Grower",
    avatarUrl: "",
    language: (user?.preferred_language as "EN" | "HI" | "MR") || "HI",
    phone: user?.mobile || "",
    preferredCrops: user?.crops
      ? user.crops.split(",").map((c) => c.trim())
      : ["Onion", "Tomato"],
    preferredMarkets: [`${farmerDistrict} APMC`],
    farmSizeAcres: parseInt(user?.farm_size || "5", 10) || 5,
    soilType: "Black Alluvial",
    irrigationSource: "Drip Irrigation",
  };

  useEffect(() => {
    let active = true;
    async function loadDashboardData() {
      const [marketsRes, buyersData, trendData, recData, predData] = await Promise.all([
        mandiService.getMarketsWithMeta({ crop: selectedCrop }),
        buyerService.getBuyers({ crop: selectedCrop }),
        mandiService.getHistoricalPrices(selectedCrop, farmerDistrict),
        recommendationService.getRecommendation({
          crop: selectedCrop,
          quantityKg: 500,
          qualityGrade: "Grade A",
          location: `${farmerDistrict}, ${farmerState}`,
        }),
        predictionService.getPrediction(selectedCrop, farmerDistrict),
      ]);

      try {
        const myProducts = await marketplaceService.getMyListings("all");
        if (active) setUserListings(myProducts);
      } catch {
        // Non-fatal
      }

      if (!active) return;
      setMarkets(marketsRes.markets);
      setFreshness(marketsRes.freshness);
      setBuyers(buyersData);
      setHistoryData(trendData);
      setRecommendation(recData);
      setPrediction(predData);
    }
    loadDashboardData();
    return () => {
      active = false;
    };
  }, [selectedCrop, farmerDistrict, farmerState]);

  const freshnessAlert = freshness
    ? {
        id: "FRESHNESS-STATUS",
        title: freshness.is_stale
          ? `Historical Data Alert (${freshness.latest_data_date || "Date N/A"})`
          : `Verified Bulletin (${freshness.latest_data_date})`,
        message: freshness.freshness_message,
        type: freshness.is_stale ? ("warning" as const) : ("positive" as const),
        timestamp: freshness.latest_data_date || "Unknown date",
      }
    : null;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      <Sidebar className="hidden lg:flex" currentRoute="/dashboard" />

      <MobileNav
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        currentRoute="/dashboard"
      />

      <div className="flex flex-col flex-1 h-full min-w-0 overflow-hidden">
        <Header onMobileMenuOpen={() => setMobileMenuOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded-2xl px-4 py-3">
            <p className="text-sm text-muted-foreground">
              {t("dashboard.loggedInAs")}{" "}
              <strong className="text-[#14452F] dark:text-emerald-300">{farmerData.name}</strong> ({farmerData.location})
            </p>
            <div className="flex items-center gap-3 text-sm font-semibold">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-1.5 text-[#14452F] dark:text-emerald-300 hover:underline"
              >
                <Store className="w-4 h-4" />
                <span>{t("dashboard.browseMarketplace")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <WelcomeCard
            farmer={farmerData}
            produce={MOCK_CURRENT_PRODUCE}
            selectedCommodity={selectedCrop}
            onSelectCommodity={(crop) => setSelectedCrop(crop)}
            latestDataDate={freshness?.latest_data_date}
            dataIsStale={freshness?.is_stale ?? true}
          />

          {freshness && (
            <SourceFreshnessPanel
              source={freshness.source}
              lastUpdated={freshness.last_successful_fetch || freshness.fetched_at}
              latestDataDate={freshness.latest_data_date}
              dataAgeHours={freshness.data_age_hours}
              priceUnit={freshness.price_unit}
              availability={freshness.is_stale ? "reference" : "live"}
              isStale={freshness.is_stale}
              staleMessage={freshness.freshness_message}
            />
          )}

          {freshnessAlert && <MarketAlertCard alert={freshnessAlert} />}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-foreground">{t("dashboard.myCropLots")}</h2>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-muted text-foreground border border-border">
                    {userListings.length > 0
                      ? t("dashboard.lotsCount", { count: userListings.length })
                      : t("dashboard.noActiveLots")}
                  </span>
                  <Link
                    href="/my-listings"
                    className="text-xs font-bold text-[#14452F] dark:text-emerald-300 hover:underline"
                  >
                    {t("dashboard.manageAll")}
                  </Link>
                </div>
              </div>

              {userListings.length > 0 ? (
                <div className="space-y-3">
                  {userListings.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="p-4 bg-card border border-border rounded-2xl shadow-2xs space-y-2"
                    >
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-bold text-foreground text-sm truncate">{item.name}</span>
                        <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-muted text-foreground border border-border shrink-0">
                          {item.status}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {t("dashboard.quantity")}:{" "}
                        <span className="font-semibold text-foreground">
                          {Number(item.quantity_available).toLocaleString("en-IN")} {item.unit}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {t("dashboard.askingPrice")}:{" "}
                        <span className="font-semibold text-primary">
                          ₹{Number(item.price_per_unit).toLocaleString("en-IN")}/{item.unit}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {item.district}, {item.state}
                      </p>
                      <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingListing(item)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#14452F] dark:text-emerald-300 hover:underline"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>{t("dashboard.edit")}</span>
                        </button>
                        <Link
                          href={`/marketplace/${item.id}`}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          {t("dashboard.viewDetails")} →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <ProduceCard produce={MOCK_CURRENT_PRODUCE} />
              )}
            </div>

            <div className="lg:col-span-8">
              <RecommendationCard
                recommendation={recommendation}
                cropName={selectedCrop}
                quantityKg={500}
                onViewAnalysis={() => router.push("/ai-recommendations")}
                onCompareMarkets={() => router.push("/market-prices")}
              />
            </div>
          </div>

          <MandiForecastPanel prediction={prediction} />

          <MarketSnapshot
            markets={markets}
            isStale={freshness?.is_stale ?? true}
            latestDataDate={freshness?.latest_data_date}
            onSelectMarket={() => router.push("/market-prices")}
          />

          <PriceTrend data={historyData} cropName={selectedCrop} />

          <BuyerMatches buyers={buyers} />

          <footer className="pt-6 border-t border-border text-center text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-[#14452F] dark:text-emerald-300">
              {t("dashboard.footerTag")}
            </p>
            <p>{t("dashboard.footerSub")}</p>
          </footer>
        </main>
      </div>

      {editingListing && (
        <EditListingModal
          key={editingListing.id}
          product={editingListing}
          onClose={() => setEditingListing(null)}
          onSaved={(updated) => {
            setUserListings((prev) =>
              prev.map((row) => (row.id === updated.id ? updated : row))
            );
            setEditingListing(null);
          }}
        />
      )}
    </div>
  );
}
