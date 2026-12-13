import type { SupabaseClient } from "@supabase/supabase-js";
import { MarketplaceProduct, ProductCategory, ProductUnit } from "../types/marketplace";

export const VALID_CATEGORIES: ProductCategory[] = [
  "Vegetables",
  "Fruits",
  "Grains",
  "Pulses",
  "Spices",
  "Cash Crops",
];

export const VALID_UNITS: ProductUnit[] = ["kg", "quintal", "ton"];

export const VALID_MANAGED_STATUSES = ["active", "paused", "sold"] as const;
export type ManagedListingStatus = (typeof VALID_MANAGED_STATUSES)[number];

export const CROP_IMAGE_OPTIONS: { label: string; url: string }[] = [
  { label: "Red Onion", url: "/images/crops/red-onion.jpg" },
  { label: "Tomato", url: "/images/crops/tomato.jpg" },
  { label: "Potato", url: "/images/crops/potato.jpg" },
  { label: "Banana", url: "/images/crops/banana.jpg" },
  { label: "Wheat / Grain", url: "/images/crops/wheat.jpg" },
  { label: "Pulses / Tur Dal", url: "/images/crops/pulses.jpg" },
  { label: "Turmeric / Spices", url: "/images/crops/turmeric.jpg" },
  { label: "Cotton", url: "/images/crops/cotton.jpg" },
  { label: "Soybean", url: "/images/crops/soybean.jpg" },
  { label: "Farm Market General", url: "/images/crops/hero-market.jpg" },
];

export const DUPLICATE_LISTING_MESSAGE =
  "You already have an active listing with these details. Would you like to update your existing listing?";

export function resolveDefaultCropImage(cropName: string, category: string): string {
  const lower = cropName.toLowerCase();
  if (lower.includes("onion")) return "/images/crops/red-onion.jpg";
  if (lower.includes("tomato")) return "/images/crops/tomato.jpg";
  if (lower.includes("potato")) return "/images/crops/potato.jpg";
  if (lower.includes("banana")) return "/images/crops/banana.jpg";
  if (lower.includes("wheat") || lower.includes("rice") || category === "Grains") {
    return "/images/crops/wheat.jpg";
  }
  if (lower.includes("tur") || lower.includes("dal") || category === "Pulses") {
    return "/images/crops/pulses.jpg";
  }
  if (lower.includes("turmeric") || lower.includes("haldi") || category === "Spices") {
    return "/images/crops/turmeric.jpg";
  }
  if (lower.includes("cotton")) return "/images/crops/cotton.jpg";
  if (lower.includes("soybean")) return "/images/crops/soybean.jpg";
  return "/images/crops/hero-market.jpg";
}

export function normalizeTextField(value: unknown): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export interface DuplicateFingerprintFields {
  crop_name: string;
  variety?: string | null;
  price_per_unit: number | string;
  quantity_available: number | string;
  unit: string;
  quality_grade: string;
  state: string;
  district: string;
  city_village?: string | null;
}

/**
 * Matches the PostgreSQL partial unique index idx_marketplace_products_unique_active_lot.
 * Ensures two farmers, or the same farmer with a different price/quantity/variety/grade/location,
 * remain completely separate listings.
 */
export function matchesListingFingerprint(
  a: DuplicateFingerprintFields,
  b: DuplicateFingerprintFields
): boolean {
  return (
    normalizeTextField(a.crop_name) === normalizeTextField(b.crop_name) &&
    normalizeTextField(a.variety) === normalizeTextField(b.variety) &&
    Number(a.price_per_unit) === Number(b.price_per_unit) &&
    Number(a.quantity_available) === Number(b.quantity_available) &&
    normalizeTextField(a.unit) === normalizeTextField(b.unit) &&
    normalizeTextField(a.quality_grade) === normalizeTextField(b.quality_grade) &&
    normalizeTextField(a.state) === normalizeTextField(b.state) &&
    normalizeTextField(a.district) === normalizeTextField(b.district) &&
    normalizeTextField(a.city_village) === normalizeTextField(b.city_village)
  );
}

export function isValidImageUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export interface ListingValidationResult {
  ok: true;
  patch: Partial<{
    name: string;
    crop_name: string;
    category: ProductCategory;
    variety: string;
    description: string;
    price_per_unit: number;
    unit: ProductUnit;
    quantity_available: number;
    quality_grade: string;
    freshness: string;
    is_organic: boolean;
    state: string;
    district: string;
    city_village: string;
    mandi_reference: string;
    harvest_date: string | null;
    image_url: string;
    status: ManagedListingStatus;
  }>;
}

export interface ListingValidationError {
  ok: false;
  error: string;
}

export function validateListingPatch(
  body: Record<string, unknown>,
  options?: { requireCoreFields?: boolean; effectiveStatus?: string }
): ListingValidationResult | ListingValidationError {
  const requireCore = Boolean(options?.requireCoreFields);
  const patch: ListingValidationResult["patch"] = {};

  if (requireCore || body.name !== undefined || body.crop !== undefined) {
    const rawName = String(body.name ?? body.crop ?? "").trim();
    if (!rawName) {
      return { ok: false, error: "Product name is required." };
    }
    patch.name = rawName;
  }

  if (requireCore || body.crop_name !== undefined || body.crop !== undefined) {
    const rawCrop = String(body.crop_name ?? body.crop ?? patch.name ?? "").trim();
    if (!rawCrop) {
      return { ok: false, error: "Crop name is required." };
    }
    patch.crop_name = rawCrop;
  }

  if (requireCore || body.category !== undefined) {
    const rawCat = String(body.category ?? "Vegetables").trim();
    if (body.category !== undefined && !VALID_CATEGORIES.includes(rawCat as ProductCategory)) {
      return { ok: false, error: "Please select a valid produce category." };
    }
    patch.category = VALID_CATEGORIES.includes(rawCat as ProductCategory)
      ? (rawCat as ProductCategory)
      : "Vegetables";
  }

  if (requireCore || body.unit !== undefined) {
    const rawUnit = String(body.unit ?? "kg").trim();
    if (body.unit !== undefined && !VALID_UNITS.includes(rawUnit as ProductUnit)) {
      return { ok: false, error: "Unit must be kg, quintal, or ton." };
    }
    patch.unit = VALID_UNITS.includes(rawUnit as ProductUnit) ? (rawUnit as ProductUnit) : "kg";
  }

  if (requireCore || body.price_per_unit !== undefined || body.expected_price !== undefined) {
    const price = Number(body.price_per_unit ?? body.expected_price);
    if (!Number.isFinite(price) || price <= 0) {
      return { ok: false, error: "Price must be greater than zero." };
    }
    patch.price_per_unit = Math.round(price * 100) / 100;
  }

  const nextStatus =
    body.status !== undefined ? String(body.status).trim() : options?.effectiveStatus || "active";

  if (body.status !== undefined) {
    if (!VALID_MANAGED_STATUSES.includes(nextStatus as ManagedListingStatus)) {
      return { ok: false, error: "Status must be active, paused, or sold." };
    }
    patch.status = nextStatus as ManagedListingStatus;
  }

  if (requireCore || body.quantity_available !== undefined || body.quantity_kg !== undefined) {
    const qty = Number(body.quantity_available ?? body.quantity_kg);
    const minAllowed = nextStatus === "sold" ? 0 : 0.01;
    if (!Number.isFinite(qty) || qty < minAllowed) {
      return {
        ok: false,
        error:
          nextStatus === "sold"
            ? "Available quantity cannot be negative."
            : "Available quantity must be greater than zero.",
      };
    }
    patch.quantity_available = Math.round(qty * 100) / 100;
  }

  if (body.variety !== undefined) {
    patch.variety = String(body.variety ?? "").trim();
  } else if (requireCore) {
    patch.variety = "";
  }

  if (body.quality_grade !== undefined) {
    const grade = String(body.quality_grade ?? "").trim();
    if (!grade) {
      return { ok: false, error: "Quality grade cannot be empty." };
    }
    patch.quality_grade = grade;
  }

  if (body.freshness !== undefined) {
    const freshness = String(body.freshness ?? "").trim();
    if (!freshness) {
      return { ok: false, error: "Product condition cannot be empty." };
    }
    patch.freshness = freshness;
  }

  if (typeof body.is_organic === "boolean") {
    patch.is_organic = body.is_organic;
  } else if (patch.quality_grade !== undefined) {
    patch.is_organic = patch.quality_grade.toLowerCase().includes("organic");
  }

  if (body.state !== undefined) {
    const state = String(body.state ?? "").trim();
    if (!state) {
      return { ok: false, error: "State is required." };
    }
    patch.state = state;
  }

  if (body.district !== undefined) {
    const district = String(body.district ?? "").trim();
    if (!district) {
      return { ok: false, error: "District is required." };
    }
    patch.district = district;
  }

  if (body.city_village !== undefined) {
    patch.city_village = String(body.city_village ?? "").trim();
  }

  if (body.mandi_reference !== undefined || body.mandi_location !== undefined) {
    patch.mandi_reference = String(body.mandi_reference ?? body.mandi_location ?? "").trim();
  }

  if (body.harvest_date !== undefined) {
    const hd = String(body.harvest_date ?? "").trim();
    patch.harvest_date = hd || null;
  }

  if (body.description !== undefined) {
    patch.description = String(body.description ?? "").trim();
  }

  if (body.image_url !== undefined) {
    const img = String(body.image_url ?? "").trim();
    if (img && !isValidImageUrl(img)) {
      return {
        ok: false,
        error: "Product image must be a local /images/... path or a valid http(s) URL.",
      };
    }
    if (img) {
      patch.image_url = img;
    }
  }

  return { ok: true, patch };
}

export async function findDuplicateActiveListing(
  supabase: SupabaseClient,
  sellerId: string,
  candidate: DuplicateFingerprintFields,
  excludeListingId?: string
): Promise<MarketplaceProduct | null> {
  let query = supabase
    .from("marketplace_products")
    .select(
      "id, seller_id, seller_name, name, crop_name, category, variety, description, price_per_unit, unit, quantity_available, quality_grade, freshness, is_organic, state, district, city_village, mandi_reference, harvest_date, image_url, is_featured, views_count, status, idempotency_key, created_at, updated_at"
    )
    .eq("seller_id", sellerId)
    .eq("status", "active");

  if (excludeListingId) {
    query = query.neq("id", excludeListingId);
  }

  const { data: activeRows } = await query;
  if (!activeRows || activeRows.length === 0) {
    return null;
  }

  const match = (activeRows as MarketplaceProduct[]).find((row) =>
    matchesListingFingerprint(row, candidate)
  );
  return match || null;
}
