"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Calendar, UserCheck, ArrowRight, Scale, Sprout, Pencil } from "lucide-react";
import { MarketplaceProduct } from "@/lib/types/marketplace";
import { useLanguage } from "@/contexts/LanguageContext";

interface ProductCardProps {
  product: MarketplaceProduct;
  currentUserId?: string | null;
  onEditClick?: (product: MarketplaceProduct) => void;
}

function formatListingDate(dateString?: string | null): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ProductCard({ product, currentUserId, onEditClick }: ProductCardProps) {
  const { t } = useLanguage();
  const locationParts = [product.city_village, product.district, product.state].filter(Boolean);
  const locationLabel = locationParts.join(", ");
  const dateLabel = formatListingDate(product.harvest_date || product.created_at);
  const isOwner = Boolean(currentUserId && product.seller_id && currentUserId === product.seller_id);

  return (
    <article className="group bg-white border border-[#DFD9C8] rounded-2xl overflow-hidden flex flex-col justify-between km-card-hover">
      {/* Product Photo */}
      <div>
        <Link href={`/marketplace/${product.id}`} className="block relative aspect-[4/3] overflow-hidden bg-[#EFECE2]">
          <img
            src={product.image_url || "/images/crops/red-onion.jpg"}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover km-img-zoom"
          />
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-lg bg-[#14452F]/90 text-white text-xs font-semibold backdrop-blur-xs">
              {product.category}
            </span>
            {product.is_organic && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#854D0E] border border-[#FDE68A] text-xs font-bold">
                <Sprout className="w-3.5 h-3.5" />
                {t("marketplace.organicBadge")}
              </span>
            )}
          </div>
          {product.quality_grade && (
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-card/95 text-foreground text-xs font-bold border border-border shadow-2xs backdrop-blur-xs">
              {product.quality_grade}
            </span>
          )}
        </Link>

        {/* Body */}
        <div className="p-5 space-y-3">
          <div>
            <Link href={`/marketplace/${product.id}`} className="block">
              <h3 className="font-heading font-bold text-lg text-[#1C241E] group-hover:text-[#14452F] transition-colors leading-snug line-clamp-1">
                {product.name}
              </h3>
            </Link>
            <p className="text-sm text-[#4A564D] mt-0.5 line-clamp-1">
              Crop: <span className="font-semibold text-[#1C241E]">{product.crop_name}</span>
              {product.freshness ? ` • ${product.freshness}` : ""}
            </p>
          </div>

          {/* Price + Available Quantity */}
          <div className="flex items-baseline justify-between gap-2 pt-3 border-t border-border">
            <div>
              <span className="text-xs font-medium text-muted-foreground block">{t("dashboard.askingPrice")}</span>
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="text-2xl font-extrabold text-[#14452F] dark:text-emerald-300">
                  ₹{Number(product.price_per_unit).toLocaleString("en-IN")}
                </span>
                <span className="text-sm font-semibold text-muted-foreground">/{product.unit}</span>
              </div>
            </div>

            <div className="text-right tabular-nums">
              <span className="text-xs font-medium text-muted-foreground block">{t("marketplace.available")}</span>
              <span className="inline-flex items-center gap-1 text-sm font-bold text-foreground">
                <Scale className="w-3.5 h-3.5 text-primary" />
                {Number(product.quantity_available).toLocaleString("en-IN")} {product.unit}
              </span>
            </div>
          </div>

          {/* Seller & Location */}
          <div className="space-y-1.5 pt-2 text-sm text-[#4A564D]">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#2E7D32] shrink-0" />
              <span className="font-medium text-[#1C241E] truncate">{product.seller_name}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#D98A00] shrink-0" />
              <span className="truncate">{locationLabel}</span>
            </div>
            {dateLabel && (
              <div className="flex items-center gap-2 text-xs text-[#4A564D]">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>Listed {dateLabel}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="px-5 pb-5 flex items-center gap-2">
        {isOwner &&
          (onEditClick ? (
            <button
              type="button"
              onClick={() => onEditClick(product)}
              className="km-btn-press h-11 px-3.5 rounded-xl bg-card hover:bg-muted text-foreground border border-border font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
              aria-label={`Edit ${product.name}`}
            >
              <Pencil className="w-4 h-4" />
              <span>{t("common.edit")}</span>
            </button>
          ) : (
            <Link
              href={`/marketplace/${product.id}?edit=1`}
              className="km-btn-press h-11 px-3.5 rounded-xl bg-card hover:bg-muted text-foreground border border-border font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
              aria-label={`Edit ${product.name}`}
            >
              <Pencil className="w-4 h-4" />
              <span>{t("common.edit")}</span>
            </Link>
          ))}
        <Link
          href={`/marketplace/${product.id}`}
          className="km-btn-press flex-1 h-11 rounded-xl bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <span>{t("common.viewDetails")}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-white border border-[#DFD9C8] rounded-2xl overflow-hidden flex flex-col animate-pulse">
      <div className="aspect-[4/3] bg-[#EFECE2]" />
      <div className="p-5 space-y-3">
        <div className="h-5 w-3/4 bg-[#EFECE2] rounded-lg" />
        <div className="h-4 w-1/2 bg-[#EFECE2] rounded-lg" />
        <div className="flex justify-between pt-3 border-t border-[#EFECE2]">
          <div className="h-8 w-24 bg-[#EFECE2] rounded-lg" />
          <div className="h-8 w-20 bg-[#EFECE2] rounded-lg" />
        </div>
        <div className="space-y-2 pt-2">
          <div className="h-4 w-2/3 bg-[#EFECE2] rounded" />
          <div className="h-4 w-3/4 bg-[#EFECE2] rounded" />
        </div>
        <div className="h-11 w-full bg-[#EFECE2] rounded-xl mt-2" />
      </div>
    </div>
  );
}
