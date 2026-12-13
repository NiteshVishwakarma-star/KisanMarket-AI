"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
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
import { mandiService } from "@/lib/services/mandi-service";
import { buyerService } from "@/lib/services/buyer-service";
import { marketplaceService } from "@/lib/services/marketplace-service";
import { EditListingModal } from "@/components/marketplace/edit-listing-modal";
import { useAuth } from "@/lib/auth-context";
import { Mandi, Buyer, HistoricalPrice } from "@/lib/types";
import { MarketplaceProduct } from "@/lib/types/marketplace";
import {
  MOCK_CURRENT_PRODUCE,
  MOCK_MARKETS,
  MOCK_AI_RECOMMENDATION,
  MOCK_PRICE_TRENDS,
  MOCK_BUYERS,
  MOCK_MARKET_ALERT,
} from "@/lib/mock-data";
import { ArrowRight, Store, Pencil } from "lucide-react";

export default function FarmerDashboardPage() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState("Red Onion");

  const [markets, setMarkets] = useState<Mandi[]>(MOCK_MARKETS as Mandi[]);
  const [buyers, setBuyers] = useState<Buyer[]>(MOCK_BUYERS as Buyer[]);
  const [historyData, setHistoryData] = useState<HistoricalPrice[]>(MOCK_PRICE_TRENDS);
  const [userListings, setUserListings] = useState<MarketplaceProduct[]>([]);
  const [editingListing, setEditingListing] = useState<MarketplaceProduct | null>(null);

  const farmerData = {
    id: `FARMER-${user?.user_id || "GUEST"}`,
    name: user?.full_name || "Farmer",
    location: user?.village
      ? `${user.village}, ${user.district || "Nashik"}`
      : user?.district || "Nashik",
    village: user?.village || "",
    district: user?.district || "Nashik",
    state: user?.state || "Maharashtra",
    hubRegion: `${user?.district || "Nashik"} APMC Hub`,
    fpoName: "KisanMarket Verified Grower",
    avatarUrl: "",
    language: (user?.preferred_language as "EN" | "HI" | "MR") || "HI",
    phone: user?.mobile || "",
    preferredCrops: user?.crops
      ? user.crops.split(",").map((c) => c.trim())
      : ["Red Onion", "Tomato"],
    preferredMarkets: ["Mumbai Vashi APMC", "Nashik APMC"],
    farmSizeAcres: parseInt(user?.farm_size || "5", 10) || 5,
    soilType: "Black Alluvial",
    irrigationSource: "Drip Irrigation",
  };

  useEffect(() => {
    async function loadDashboardData() {
      const cropQuery = selectedCrop.toLowerCase().includes("onion") ? "Onion" : "Tomato";
      const [marketsData, buyersData, trendData] = await Promise.all([
        mandiService.getMarkets({ crop: cropQuery }),
        buyerService.getBuyers({ crop: cropQuery }),
        mandiService.getHistoricalPrices(cropQuery),
      ]);

      try {
        const myProducts = await marketplaceService.getMyListings("all");
        setUserListings(myProducts);
      } catch {
        // Non-fatal
      }

      setMarkets(marketsData);
      setBuyers(buyersData);
      setHistoryData(trendData);
    }
    loadDashboardData();
  }, [selectedCrop, user?.district]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F7F5EE]">
      <Sidebar className="hidden lg:flex" currentRoute="/dashboard" />

      <MobileNav
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        currentRoute="/dashboard"
      />

      <div className="flex flex-col flex-1 h-full min-w-0 overflow-hidden">
        <Header onMobileMenuOpen={() => setMobileMenuOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#DFD9C8] rounded-2xl px-4 py-3">
            <p className="text-sm text-[#4A564D]">
              Logged in as <strong className="text-[#14452F]">{farmerData.name}</strong> ({farmerData.location})
            </p>
            <div className="flex items-center gap-3 text-sm font-semibold">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-1.5 text-[#14452F] hover:text-[#2E7D32]"
              >
                <Store className="w-4 h-4" />
                <span>Browse Marketplace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <WelcomeCard
            farmer={farmerData}
            produce={MOCK_CURRENT_PRODUCE}
            selectedCommodity={selectedCrop}
            onSelectCommodity={(crop) => setSelectedCrop(crop)}
          />

          <MarketAlertCard alert={MOCK_MARKET_ALERT} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#1C241E]">My Crop Lots</h2>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EFECE2] text-[#14452F] border border-[#DFD9C8]">
                    {userListings.length > 0 ? `${userListings.length} Lots` : "1 Reference Lot"}
                  </span>
                  <Link
                    href="/my-listings"
                    className="text-xs font-bold text-[#14452F] hover:underline"
                  >
                    Manage All
                  </Link>
                </div>
              </div>

              {userListings.length > 0 ? (
                <div className="space-y-3">
                  {userListings.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="p-4 bg-white border border-[#DFD9C8] rounded-2xl shadow-2xs space-y-2"
                    >
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-bold text-[#1C241E] text-sm truncate">{item.name}</span>
                        <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#EFECE2] text-[#14452F] border border-[#DFD9C8] shrink-0">
                          {item.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A564D] tabular-nums">
                        Quantity:{" "}
                        <span className="font-semibold text-[#1C241E]">
                          {Number(item.quantity_available).toLocaleString("en-IN")} {item.unit}
                        </span>
                      </p>
                      <p className="text-xs text-[#4A564D] tabular-nums">
                        Asking Price:{" "}
                        <span className="font-semibold text-[#2E7D32]">
                          ₹{Number(item.price_per_unit).toLocaleString("en-IN")}/{item.unit}
                        </span>
                      </p>
                      <p className="text-xs text-[#4A564D] truncate">
                        {item.district}, {item.state}
                      </p>
                      <div className="pt-2 border-t border-[#EFECE2] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingListing(item)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#14452F] hover:underline"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <Link
                          href={`/marketplace/${item.id}`}
                          className="text-xs font-semibold text-[#2E7D32] hover:underline"
                        >
                          View Details →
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
              <RecommendationCard recommendation={MOCK_AI_RECOMMENDATION} />
            </div>
          </div>

          <MarketSnapshot markets={markets} />

          <PriceTrend data={historyData} cropName={selectedCrop} />

          <BuyerMatches buyers={buyers} />

          <footer className="pt-6 border-t border-[#DFD9C8] text-center text-xs text-[#4A564D] space-y-1">
            <p className="font-semibold text-[#14452F]">
              KisanMarket AI Platform • Sell Smarter. Earn Better.
            </p>
            <p>Designed for Indian Farmers &amp; Transparent APMC Mandi Discovery.</p>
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
