"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PageHeader } from "@/components/common/page-header";
import { ProduceStepForm, ProduceFormOutput } from "@/components/selling/produce-step-form";
import { EditListingModal } from "@/components/marketplace/edit-listing-modal";
import { Button } from "@/components/ui/button";
import { sellService } from "@/lib/services/sell-service";
import { DuplicateListingError } from "@/lib/services/marketplace-service";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/contexts/LanguageContext";
import { MarketplaceProduct } from "@/lib/types/marketplace";
import {
  HeartHandshake,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  AlertTriangle,
  Pencil,
} from "lucide-react";

export default function SellProducePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createdProduct, setCreatedProduct] = useState<MarketplaceProduct | null>(null);
  const [updatedMessage, setUpdatedMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [duplicateConflict, setDuplicateConflict] = useState<{
    message: string;
    existingProduct?: MarketplaceProduct;
  } | null>(null);
  const [editingProduct, setEditingProduct] = useState<MarketplaceProduct | null>(null);

  const handleComplete = async (data: ProduceFormOutput) => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError("");
    setDuplicateConflict(null);
    setCreatedProduct(null);
    setUpdatedMessage("");
    try {
      const res = await sellService.createListing({
        crop: data.crop,
        variety: data.variety,
        category: data.category,
        quantity_kg: data.quantityKg,
        unit: data.unit,
        expected_price: data.minPricePerKg,
        quality_grade: data.qualityGrade,
        freshness: data.freshness,
        harvest_date: data.harvestDate,
        mandi_location: data.preferredMarket,
        selling_date: data.sellingDate,
        state: data.state,
        district: data.district,
        city_village: data.cityVillage,
        idempotency_key: data.idempotencyKey,
      });

      if (res.product) {
        setCreatedProduct(res.product);
      }
    } catch (err: unknown) {
      if (err instanceof DuplicateListingError) {
        setDuplicateConflict({
          message: err.message,
          existingProduct: err.existingProduct,
        });
      } else {
        setSaveError(
          err instanceof Error ? err.message : "Failed to save produce listing. Please try again."
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      <Sidebar className="hidden lg:flex" />
      <MobileNav isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <div className="flex flex-col flex-1 h-full min-w-0 overflow-hidden">
        <Header onMobileMenuOpen={() => setMobileMenuOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1">
              <PageHeader
                title={t("sellProduce.title")}
                subtitle={t("sellProduce.subtitle")}
                badgeText={t("sellProduce.badge")}
                icon={<HeartHandshake className="w-4 h-4 text-[#FACC15]" />}
              />
            </div>
            <Link
              href="/my-listings"
              className="km-btn-press inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-white border border-[#DFD9C8] text-[#14452F] font-semibold text-sm hover:bg-[#EFECE2] shrink-0"
            >
              <span>Manage My Listings</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {saveError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-[#B91C1C] text-sm flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {duplicateConflict && (
            <div
              role="alert"
              className="p-5 bg-[#FFFBEB] border-2 border-[#F59E0B] rounded-2xl space-y-4 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-[#B45309] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="font-heading font-bold text-base text-[#78350F]">
                    Duplicate Active Listing Detected
                  </h2>
                  <p className="text-sm text-[#78350F]">{duplicateConflict.message}</p>
                  {duplicateConflict.existingProduct && (
                    <p className="text-xs text-[#92400E] pt-1">
                      Existing Lot:{" "}
                      <strong>{duplicateConflict.existingProduct.name}</strong> — ₹
                      {duplicateConflict.existingProduct.price_per_unit}/
                      {duplicateConflict.existingProduct.unit} •{" "}
                      {duplicateConflict.existingProduct.quantity_available}{" "}
                      {duplicateConflict.existingProduct.unit} in{" "}
                      {duplicateConflict.existingProduct.district},{" "}
                      {duplicateConflict.existingProduct.state}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pl-9">
                {duplicateConflict.existingProduct ? (
                  <Button
                    type="button"
                    onClick={() => setEditingProduct(duplicateConflict.existingProduct!)}
                    className="km-btn-press h-10 px-5 rounded-xl bg-[#14452F] hover:bg-[#0E3423] text-white font-semibold text-sm gap-2"
                  >
                    <Pencil className="w-4 h-4" />
                    <span>Edit Existing Listing</span>
                  </Button>
                ) : (
                  <Link
                    href="/my-listings"
                    className="km-btn-press inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#14452F] text-white font-semibold text-sm"
                  >
                    <Pencil className="w-4 h-4" />
                    <span>Edit Existing Listing</span>
                  </Link>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDuplicateConflict(null)}
                  className="h-10 px-5 rounded-xl border-[#D98A00]/40 bg-white text-[#1C241E] font-semibold text-sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {createdProduct && (
            <div className="p-5 bg-white border-2 border-[#2E7D32] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#2E7D32] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-heading font-bold text-base text-[#14452F]">
                    {updatedMessage || "Listing Published to Marketplace"}
                  </h2>
                  <p className="text-sm text-[#4A564D]">
                    {createdProduct.name} ({createdProduct.quantity_available} {createdProduct.unit} at ₹
                    {createdProduct.price_per_unit}/{createdProduct.unit}) is now live in{" "}
                    {createdProduct.district}, {createdProduct.state}.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingProduct(createdProduct)}
                  className="h-11 px-4 rounded-xl border-[#DFD9C8] text-[#14452F] font-semibold text-sm gap-1.5"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Edit</span>
                </Button>
                <Link
                  href={`/marketplace/${createdProduct.id}`}
                  className="km-btn-press inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#14452F] text-white font-semibold text-sm shrink-0"
                >
                  <span>View Live Listing</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}

          <ProduceStepForm
            key={`${user?.user_id || "guest"}-${user?.state || ""}-${user?.district || ""}`}
            defaultState={user?.state || "Maharashtra"}
            defaultDistrict={user?.district || "Nashik"}
            defaultVillage={user?.village || ""}
            isSubmitting={isSaving}
            onComplete={handleComplete}
          />
        </main>
      </div>

      {editingProduct && (
        <EditListingModal
          key={editingProduct.id}
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSaved={(updated, message) => {
            setCreatedProduct(updated);
            setUpdatedMessage(message);
            setDuplicateConflict(null);
            setEditingProduct(null);
          }}
        />
      )}
    </div>
  );
}
