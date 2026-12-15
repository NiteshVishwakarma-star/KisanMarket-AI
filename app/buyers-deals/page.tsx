"use client";

import React, { useState, useEffect } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { PageHeader } from "@/components/common/page-header";
import { BuyerCard } from "@/components/buyers/buyer-card";
import { EmptyState } from "@/components/common/empty-state";
import { DealBookingModal } from "@/components/common/deal-booking-modal";
import { buyerService } from "@/lib/services/buyer-service";
import { Buyer } from "@/lib/types";
import { MOCK_BUYERS } from "@/lib/mock-data";
import { useLanguage } from "@/contexts/LanguageContext";
import { Search, ShieldCheck, Sparkles, Building2 } from "lucide-react";

export default function BuyersDealsPage() {
  const { t } = useLanguage();
  const [selectedCrop] = useState("Red Onion");
  const [searchTerm, setSearchTerm] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [sortBy, setSortBy] = useState<"rate" | "recommended" | "rating">("recommended");

  const [buyers, setBuyers] = useState<Buyer[]>(MOCK_BUYERS as Buyer[]);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedBuyerDeal, setSelectedBuyerDeal] = useState<{
    marketName: string;
    buyerName?: string;
    crop?: string;
    quantityKg?: number;
    pricePerKg?: number;
    estimatedNet?: number;
  } | null>(null);

  useEffect(() => {
    async function loadBuyers() {
      const data = await buyerService.getBuyers({
        crop: selectedCrop,
        verifiedOnly,
        search: searchTerm,
      });
      const sortedData = [...data].sort((a, b) => {
        if (sortBy === "rate") return b.offeredPricePerKg - a.offeredPricePerKg;
        if (sortBy === "rating") return b.rating - a.rating;
        return (b.isRecommended ? 1 : 0) - (a.isRecommended ? 1 : 0);
      });
      setBuyers(sortedData);
    }
    loadBuyers();
  }, [selectedCrop, verifiedOnly, searchTerm, sortBy]);

  const resetFilters = () => {
    setSearchTerm("");
    setVerifiedOnly(false);
    setSortBy("recommended");
  };

  const recommendedBuyers = buyers.filter((b) => b.isRecommended);
  const otherBuyers = buyers.filter((b) => !b.isRecommended);

  const handleContactBuyer = (buyer: Buyer) => {
    setSelectedBuyerDeal({
      marketName: buyer.location,
      buyerName: `${buyer.name} (${buyer.company})`,
      crop: buyer.crop,
      quantityKg: buyer.requiredQuantityKg,
      pricePerKg: buyer.offeredPricePerKg,
      estimatedNet: Math.round(buyer.offeredPricePerKg * buyer.requiredQuantityKg - 950),
    });
    setBookingModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <PageHeader
          title={t("buyersDeals.title")}
          subtitle={t("buyersDeals.subtitle")}
          badgeText={t("buyersDeals.badge")}
          icon={<Building2 className="w-4 h-4 text-[#FACC15]" />}
        />

        {/* Filter & Sort Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-card p-4 rounded-2xl border border-border">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder={t("buyersDeals.searchPlaceholder")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-11 pl-10 pr-3 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "rate" | "recommended" | "rating")}
              className="w-full h-11 px-3 bg-background border border-border rounded-xl text-sm font-semibold text-foreground focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="recommended">Sort: Recommended First</option>
              <option value="rate">Sort: Highest Rate (₹/kg)</option>
              <option value="rating">Sort: Highest Buyer Rating</option>
            </select>
          </div>

          <label className="flex items-center justify-between px-3.5 h-11 bg-[#FAF8F3] border border-[#DFD9C8] rounded-xl text-sm font-semibold text-[#1C241E] cursor-pointer">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#2E7D32]" />
              Verified Only
            </span>
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="accent-[#14452F] w-4 h-4 rounded cursor-pointer"
            />
          </label>
        </div>

        {buyers.length === 0 ? (
          <EmptyState onResetFilters={resetFilters} />
        ) : (
          <>
            {recommendedBuyers.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-[#14452F] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#D98A00]" />
                    <span>Recommended Buyer Matches</span>
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {recommendedBuyers.map((b) => (
                    <BuyerCard key={b.id} buyer={b} onContact={handleContactBuyer} />
                  ))}
                </div>
              </div>
            )}

            {otherBuyers.length > 0 && (
              <div className="space-y-3 pt-2">
                <h2 className="text-lg font-extrabold text-[#1C241E]">
                  All Active Buyer Tenders ({otherBuyers.length})
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {otherBuyers.map((b) => (
                    <BuyerCard key={b.id} buyer={b} onContact={handleContactBuyer} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <DealBookingModal
          isOpen={bookingModalOpen}
          onClose={() => setBookingModalOpen(false)}
          dealData={selectedBuyerDeal || undefined}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
