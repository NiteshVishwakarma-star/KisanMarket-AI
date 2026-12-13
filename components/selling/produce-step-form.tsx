"use client";

import React, { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, ArrowRight, ArrowLeft, Sparkles, Send } from "lucide-react";
import Link from "next/link";
import { ProductCategory, ProductUnit } from "@/lib/types/marketplace";

export interface ProduceFormOutput {
  crop: string;
  variety: string;
  category: ProductCategory;
  quantityKg: number;
  unit: ProductUnit;
  qualityGrade: string;
  freshness: string;
  harvestDate: string;
  preferredMarket: string;
  minPricePerKg: number;
  sellingDate: string;
  state: string;
  district: string;
  cityVillage: string;
  pickupRequired: boolean;
  estimatedValue: number;
  idempotencyKey: string;
}

interface StepFormProps {
  defaultState?: string;
  defaultDistrict?: string;
  defaultVillage?: string;
  isSubmitting?: boolean;
  onComplete: (data: ProduceFormOutput) => void;
}

const CROP_PRESETS: { label: string; crop: string; category: ProductCategory; unit: ProductUnit; defaultPrice: number }[] = [
  { label: "Red Onion (प्याज)", crop: "Onion", category: "Vegetables", unit: "kg", defaultPrice: 27 },
  { label: "Tomato (टमाटर)", crop: "Tomato", category: "Vegetables", unit: "kg", defaultPrice: 25 },
  { label: "Potato (आलू)", crop: "Potato", category: "Vegetables", unit: "kg", defaultPrice: 22 },
  { label: "Banana (केला)", crop: "Banana", category: "Fruits", unit: "kg", defaultPrice: 14 },
  { label: "Wheat (गेहूं)", crop: "Wheat", category: "Grains", unit: "quintal", defaultPrice: 3100 },
  { label: "Tur Dal (अरहर दाल)", crop: "Tur Dal", category: "Pulses", unit: "kg", defaultPrice: 98 },
  { label: "Turmeric (हल्दी)", crop: "Turmeric", category: "Spices", unit: "kg", defaultPrice: 145 },
  { label: "Cotton (कपास)", crop: "Cotton", category: "Cash Crops", unit: "quintal", defaultPrice: 6200 },
  { label: "Soybean (सोयाबीन)", crop: "Soybean", category: "Cash Crops", unit: "quintal", defaultPrice: 4600 },
];

export function ProduceStepForm({
  defaultState = "Maharashtra",
  defaultDistrict = "Nashik",
  defaultVillage = "",
  isSubmitting = false,
  onComplete,
}: StepFormProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [crop, setCrop] = useState("Onion");
  const [variety, setVariety] = useState("Nasik Red (Garwa)");
  const [category, setCategory] = useState<ProductCategory>("Vegetables");
  const [unit, setUnit] = useState<ProductUnit>("kg");
  const [quantityKg, setQuantityKg] = useState<number>(500);
  const [qualityGrade, setQualityGrade] = useState("Grade A");
  const [freshness, setFreshness] = useState("Cured & Sorted");
  const [harvestDate, setHarvestDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [stateName, setStateName] = useState(defaultState);
  const [district, setDistrict] = useState(defaultDistrict);
  const [cityVillage, setCityVillage] = useState(defaultVillage);
  const [preferredMarket, setPreferredMarket] = useState("APMC Lasalgaon");
  const [minPricePerKg, setMinPricePerKg] = useState<number>(27);
  const [sellingDate, setSellingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [pickupRequired, setPickupRequired] = useState(true);
  const [validationError, setValidationError] = useState("");
  const idempotencyKeyRef = useRef<string>("");

  const createKey = () =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const estimatedValue = Math.round(quantityKg * minPricePerKg);

  const handleCropChange = (selectedCrop: string) => {
    setCrop(selectedCrop);
    const preset = CROP_PRESETS.find((p) => p.crop === selectedCrop);
    if (preset) {
      setCategory(preset.category);
      setUnit(preset.unit);
      setMinPricePerKg(preset.defaultPrice);
    }
  };

  const nextStep = () => {
    setValidationError("");
    if (step === 1 && (!crop.trim() || quantityKg <= 0)) {
      setValidationError("Please enter a valid crop name and quantity greater than zero.");
      return;
    }
    if (step === 2 && (!district.trim() || minPricePerKg <= 0)) {
      setValidationError("Please enter a valid district and expected price greater than zero.");
      return;
    }
    setStep((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : prev));
  };

  const prevStep = () => {
    setValidationError("");
    setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3) : prev));
  };

  return (
    <Card className="bg-white border-[#DFD9C8] shadow-sm rounded-2xl overflow-hidden">
      {/* Stepper */}
      <div className="bg-[#FAF8F3] p-4 border-b border-[#DFD9C8]">
        <div className="flex items-center justify-between max-w-md mx-auto relative">
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-[#DFD9C8] -translate-y-1/2 z-0" />
          <div
            className="absolute top-1/2 left-0 h-0.5 bg-[#14452F] transition-all duration-300 -translate-y-1/2 z-0"
            style={{ width: step === 1 ? "0%" : step === 2 ? "50%" : "100%" }}
          />

          {[
            { num: 1, label: "Produce Details" },
            { num: 2, label: "Pricing & Location" },
            { num: 3, label: "Review & Publish" },
          ].map((s) => (
            <div key={s.num} className="relative z-10 flex flex-col items-center gap-1 bg-[#FAF8F3] px-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                  step >= s.num ? "bg-[#14452F] text-white" : "bg-[#EFECE2] text-[#4A564D]"
                }`}
              >
                {step > s.num ? <Check className="w-4 h-4" /> : s.num}
              </div>
              <span
                className={`text-xs font-semibold ${
                  step >= s.num ? "text-[#14452F]" : "text-[#4A564D]"
                }`}
              >
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <CardContent className="p-6 space-y-6">
        {validationError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#B91C1C]">
            {validationError}
          </div>
        )}

        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#1C241E] border-b border-[#EFECE2] pb-2">
              Step 1: Select Crop, Category &amp; Quantity
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">Crop Commodity</label>
                <select
                  value={crop}
                  onChange={(e) => handleCropChange(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                >
                  {CROP_PRESETS.map((p) => (
                    <option key={p.crop} value={p.crop}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">Marketplace Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                >
                  {["Vegetables", "Fruits", "Grains", "Pulses", "Spices", "Cash Crops"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">Crop Variety</label>
                <input
                  type="text"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                  placeholder="e.g. Nasik Red / Garwa"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label className="font-semibold text-[#1C241E] text-xs">Available Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={quantityKg}
                    onChange={(e) => setQuantityKg(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-bold text-[#1C241E] tabular-nums focus:outline-none focus:border-[#14452F]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-[#1C241E] text-xs">Unit</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as ProductUnit)}
                    className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-semibold text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                  >
                    <option value="kg">kg</option>
                    <option value="quintal">quintal</option>
                    <option value="ton">ton</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">Quality Grade</label>
                <select
                  value={qualityGrade}
                  onChange={(e) => setQualityGrade(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                >
                  <option value="Grade A">Grade A (Premium / Cured)</option>
                  <option value="Grade B">Grade B (Standard Mandi Spec)</option>
                  <option value="FAQ">FAQ (Fair Average Quality)</option>
                  <option value="Organic">Organic Certified</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">Condition / Freshness</label>
                <select
                  value={freshness}
                  onChange={(e) => setFreshness(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                >
                  <option value="Fresh Harvest">Fresh Harvest</option>
                  <option value="Cured & Sorted">Cured &amp; Sorted</option>
                  <option value="Cold Stored">Cold Stored</option>
                  <option value="Sun Dried">Sun Dried</option>
                </select>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="font-semibold text-[#1C241E] text-xs">Harvest Date</label>
                <input
                  type="date"
                  value={harvestDate}
                  onChange={(e) => setHarvestDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#1C241E] border-b border-[#EFECE2] pb-2">
              Step 2: Pricing, Location &amp; Dispatch Preferences
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">
                  Expected Price (₹ per {unit})
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  value={minPricePerKg}
                  onChange={(e) => setMinPricePerKg(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-bold text-[#14452F] tabular-nums focus:outline-none focus:border-[#14452F]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">
                  Nearest Reference Mandi
                </label>
                <input
                  type="text"
                  value={preferredMarket}
                  onChange={(e) => setPreferredMarket(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                  placeholder="e.g. APMC Lasalgaon"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">State</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">District</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">City / Village</label>
                <input
                  type="text"
                  value={cityVillage}
                  onChange={(e) => setCityVillage(e.target.value)}
                  placeholder="e.g. Pimpalgaon Baswant"
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-[#1C241E] text-xs">Target Dispatch Date</label>
                <input
                  type="date"
                  value={sellingDate}
                  onChange={(e) => setSellingDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DFD9C8] bg-[#FAF8F3] font-medium text-[#1C241E] focus:outline-none focus:border-[#14452F]"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="font-semibold text-[#1C241E] text-xs block">
                  Transport Support Needed?
                </label>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
                    <input
                      type="radio"
                      checked={pickupRequired}
                      onChange={() => setPickupRequired(true)}
                      className="accent-[#14452F] w-4 h-4"
                    />
                    <span>Yes (FPO Shared Pickup)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
                    <input
                      type="radio"
                      checked={!pickupRequired}
                      onChange={() => setPickupRequired(false)}
                      className="accent-[#14452F] w-4 h-4"
                    />
                    <span>No (Self Transport)</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#1C241E] border-b border-[#EFECE2] pb-2">
              Step 3: Review &amp; Publish to Marketplace
            </h3>

            <div className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#DFD9C8] space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-xs text-[#4A564D] block">Crop &amp; Category</span>
                  <span className="font-bold text-[#1C241E]">
                    {crop} ({category})
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#4A564D] block">Quantity &amp; Grade</span>
                  <span className="font-bold text-[#1C241E] tabular-nums">
                    {quantityKg} {unit} ({qualityGrade})
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#4A564D] block">Location</span>
                  <span className="font-bold text-[#14452F]">
                    {[cityVillage, district, stateName].filter(Boolean).join(", ")}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#4A564D] block">Asking Rate</span>
                  <span className="font-bold text-[#1C241E] tabular-nums">
                    ₹{minPricePerKg}/{unit}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#DFD9C8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-[#4A564D] font-medium">
                    Estimated Gross Lot Value
                  </span>
                  <p className="text-2xl font-extrabold text-[#14452F] tabular-nums">
                    ₹{estimatedValue.toLocaleString("en-IN")}
                  </p>
                </div>

                <Link href="/ai-recommendations">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-10 text-xs font-bold border-[#14452F]/30 text-[#14452F] gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Check AI Price Advice</span>
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-[#EFECE2]">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              onClick={prevStep}
              disabled={isSubmitting}
              className="km-btn-press text-sm font-semibold h-11 px-5 rounded-xl border-[#DFD9C8] text-[#1C241E]"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              <span>Back</span>
            </Button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <Button
              type="button"
              onClick={nextStep}
              className="km-btn-press bg-[#14452F] hover:bg-[#0E3423] text-white font-semibold text-sm h-11 px-6 rounded-xl gap-1.5"
            >
              <span>Continue to Step {step + 1}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                const currentKey = idempotencyKeyRef.current || createKey();
                idempotencyKeyRef.current = createKey();
                onComplete({
                  crop,
                  variety,
                  category,
                  quantityKg,
                  unit,
                  qualityGrade,
                  freshness,
                  harvestDate,
                  preferredMarket,
                  minPricePerKg,
                  sellingDate,
                  state: stateName,
                  district,
                  cityVillage,
                  pickupRequired,
                  estimatedValue,
                  idempotencyKey: currentKey,
                });
              }}
              className="km-btn-press bg-[#14452F] hover:bg-[#0E3423] text-white font-semibold text-sm h-11 px-7 rounded-xl gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? "Publishing..." : "Publish Produce Listing"}</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
