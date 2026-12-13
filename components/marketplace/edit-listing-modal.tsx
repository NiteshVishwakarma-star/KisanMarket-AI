"use client";

import React, { useState } from "react";
import { X, Save, Loader2, AlertCircle, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CROP_IMAGE_OPTIONS,
  VALID_CATEGORIES,
  VALID_UNITS,
} from "@/lib/marketplace/listing-validation";
import {
  DuplicateListingError,
  marketplaceService,
} from "@/lib/services/marketplace-service";
import {
  MarketplaceProduct,
  ProductCategory,
  ProductUnit,
} from "@/lib/types/marketplace";

interface EditListingModalProps {
  product: MarketplaceProduct;
  onClose: () => void;
  onSaved: (updated: MarketplaceProduct, message: string) => void;
}

export function EditListingModal({
  product,
  onClose,
  onSaved,
}: EditListingModalProps) {
  const [name, setName] = useState(product.name || "");
  const [cropName, setCropName] = useState(product.crop_name || "");
  const [category, setCategory] = useState<ProductCategory>(product.category);
  const [variety, setVariety] = useState(product.variety || "");
  const [pricePerUnit, setPricePerUnit] = useState<string>(String(product.price_per_unit ?? ""));
  const [unit, setUnit] = useState<ProductUnit>(product.unit || "kg");
  const [quantityAvailable, setQuantityAvailable] = useState<string>(
    String(product.quantity_available ?? "")
  );
  const [qualityGrade, setQualityGrade] = useState(product.quality_grade || "Grade A");
  const [freshness, setFreshness] = useState(product.freshness || "Fresh Harvest");
  const [isOrganic, setIsOrganic] = useState(Boolean(product.is_organic));
  const [stateName, setStateName] = useState(product.state || "Maharashtra");
  const [district, setDistrict] = useState(product.district || "");
  const [cityVillage, setCityVillage] = useState(product.city_village || "");
  const [mandiReference, setMandiReference] = useState(product.mandi_reference || "");
  const [harvestDate, setHarvestDate] = useState(
    product.harvest_date ? String(product.harvest_date).slice(0, 10) : ""
  );
  const [imageUrl, setImageUrl] = useState(
    product.image_url || "/images/crops/red-onion.jpg"
  );
  const [description, setDescription] = useState(product.description || "");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setError("");
    const parsedPrice = Number(pricePerUnit);
    const parsedQty = Number(quantityAvailable);

    if (!name.trim() || !cropName.trim()) {
      setError("Product name and crop name are required.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Asking price must be greater than zero.");
      return;
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setError("Available quantity must be greater than zero.");
      return;
    }
    if (!stateName.trim() || !district.trim()) {
      setError("State and district are required.");
      return;
    }

    setSaving(true);
    try {
      const res = await marketplaceService.updateListing(product.id, {
        name: name.trim(),
        crop_name: cropName.trim(),
        category,
        variety: variety.trim(),
        price_per_unit: parsedPrice,
        unit,
        quantity_available: parsedQty,
        quality_grade: qualityGrade,
        freshness,
        is_organic: isOrganic,
        state: stateName.trim(),
        district: district.trim(),
        city_village: cityVillage.trim(),
        mandi_reference: mandiReference.trim(),
        harvest_date: harvestDate.trim() || null,
        image_url: imageUrl.trim() || "/images/crops/red-onion.jpg",
        description: description.trim(),
      });
      onSaved(res.product, res.message || "Listing updated successfully.");
    } catch (err: unknown) {
      if (err instanceof DuplicateListingError) {
        setError(
          "Another active listing of yours already matches these exact details. Adjust price, quantity, variety, or location."
        );
      } else {
        setError(err instanceof Error ? err.message : "Failed to save listing updates.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C241E]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-listing-title"
    >
      <div className="bg-white border border-[#DFD9C8] rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#FAF8F3] border-b border-[#DFD9C8] flex items-center justify-between gap-3">
          <div>
            <h2 id="edit-listing-title" className="font-heading text-lg font-extrabold text-[#14452F]">
              Edit Produce Listing
            </h2>
            <p className="text-xs text-[#4A564D]">
              Update your asking rate, stock quantity, condition, or photos while preserving this listing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-2 rounded-xl text-[#4A564D] hover:bg-[#EFECE2] disabled:opacity-50"
            aria-label="Close edit dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#B91C1C] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Image Preview + Selector */}
          <div className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#DFD9C8] space-y-3">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="w-24 h-20 rounded-xl overflow-hidden border border-[#DFD9C8] bg-[#EFECE2] shrink-0">
                <img
                  src={imageUrl || "/images/crops/red-onion.jpg"}
                  alt={name || "Crop preview"}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 w-full space-y-2">
                <label className="text-xs font-semibold text-[#1C241E] flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#14452F]" />
                  <span>Product Image (Select Preset or Paste URL)</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={
                      CROP_IMAGE_OPTIONS.some((o) => o.url === imageUrl) ? imageUrl : "__custom"
                    }
                    onChange={(e) => {
                      if (e.target.value !== "__custom") {
                        setImageUrl(e.target.value);
                      }
                    }}
                    className="h-10 px-3 rounded-xl border border-[#DFD9C8] bg-white text-xs font-medium text-[#1C241E]"
                  >
                    {CROP_IMAGE_OPTIONS.map((opt) => (
                      <option key={opt.url} value={opt.url}>
                        {opt.label}
                      </option>
                    ))}
                    <option value="__custom">Custom URL / Path</option>
                  </select>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="/images/crops/red-onion.jpg"
                    className="h-10 px-3 rounded-xl border border-[#DFD9C8] bg-white text-xs text-[#1C241E]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="edit-name" className="text-xs font-semibold text-[#1C241E]">
                Product Title *
              </label>
              <input
                id="edit-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-crop" className="text-xs font-semibold text-[#1C241E]">
                Crop Name *
              </label>
              <input
                id="edit-crop"
                type="text"
                required
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-category" className="text-xs font-semibold text-[#1C241E]">
                Category *
              </label>
              <select
                id="edit-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              >
                {VALID_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-variety" className="text-xs font-semibold text-[#1C241E]">
                Variety
              </label>
              <input
                id="edit-variety"
                type="text"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder="e.g. Nasik Red (Garwa)"
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-price" className="text-xs font-semibold text-[#1C241E]">
                Asking Price (₹ per {unit}) *
              </label>
              <input
                id="edit-price"
                type="number"
                min="0.5"
                step="0.5"
                required
                value={pricePerUnit}
                onChange={(e) => setPricePerUnit(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-bold text-[#14452F] tabular-nums focus:outline-none focus:bg-white focus:border-[#14452F]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1.5">
                <label htmlFor="edit-qty" className="text-xs font-semibold text-[#1C241E]">
                  Available Qty *
                </label>
                <input
                  id="edit-qty"
                  type="number"
                  min="1"
                  step="0.5"
                  required
                  value={quantityAvailable}
                  onChange={(e) => setQuantityAvailable(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-bold text-[#1C241E] tabular-nums focus:outline-none focus:bg-white focus:border-[#14452F]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="edit-unit" className="text-xs font-semibold text-[#1C241E]">
                  Unit *
                </label>
                <select
                  id="edit-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as ProductUnit)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-semibold text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
                >
                  {VALID_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-grade" className="text-xs font-semibold text-[#1C241E]">
                Quality Grade
              </label>
              <select
                id="edit-grade"
                value={qualityGrade}
                onChange={(e) => {
                  setQualityGrade(e.target.value);
                  if (e.target.value.toLowerCase().includes("organic")) {
                    setIsOrganic(true);
                  }
                }}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              >
                <option value="Grade A">Grade A</option>
                <option value="Grade B">Grade B</option>
                <option value="FAQ">FAQ</option>
                <option value="Organic">Organic</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-freshness" className="text-xs font-semibold text-[#1C241E]">
                Product Condition
              </label>
              <select
                id="edit-freshness"
                value={freshness}
                onChange={(e) => setFreshness(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              >
                <option value="Fresh Harvest">Fresh Harvest</option>
                <option value="Cured & Sorted">Cured &amp; Sorted</option>
                <option value="Cold Stored">Cold Stored</option>
                <option value="Sun Dried">Sun Dried</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-state" className="text-xs font-semibold text-[#1C241E]">
                State *
              </label>
              <input
                id="edit-state"
                type="text"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-district" className="text-xs font-semibold text-[#1C241E]">
                District *
              </label>
              <input
                id="edit-district"
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-city" className="text-xs font-semibold text-[#1C241E]">
                City / Village
              </label>
              <input
                id="edit-city"
                type="text"
                value={cityVillage}
                onChange={(e) => setCityVillage(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-mandi" className="text-xs font-semibold text-[#1C241E]">
                Reference Mandi
              </label>
              <input
                id="edit-mandi"
                type="text"
                value={mandiReference}
                onChange={(e) => setMandiReference(e.target.value)}
                placeholder="e.g. APMC Lasalgaon"
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-harvest-date" className="text-xs font-semibold text-[#1C241E]">
                Harvest Date
              </label>
              <input
                id="edit-harvest-date"
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-[#1C241E]">
                <input
                  type="checkbox"
                  checked={isOrganic}
                  onChange={(e) => setIsOrganic(e.target.checked)}
                  className="w-4 h-4 accent-[#14452F]"
                />
                <span>Certified Organic / Natural Farming Lot</span>
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-description" className="text-xs font-semibold text-[#1C241E]">
              Description
            </label>
            <textarea
              id="edit-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] text-[#1C241E] focus:outline-none focus:bg-white focus:border-[#14452F]"
            />
          </div>

          {/* Footer actions */}
          <div className="pt-4 border-t border-[#EFECE2] flex flex-wrap items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={onClose}
              className="h-11 px-5 rounded-xl border-[#DFD9C8] text-[#1C241E] font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="km-btn-press h-11 px-6 rounded-xl bg-[#14452F] hover:bg-[#0E3423] text-white font-semibold gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
