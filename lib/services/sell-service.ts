import { apiFetch } from "@/lib/api";
import { DuplicateListingError } from "@/lib/services/marketplace-service";
import { MarketplaceProduct, ProductCategory, ProductUnit } from "@/lib/types/marketplace";

export interface SellListing {
  id: number | string;
  user_id: number | string;
  crop: string;
  quantity_kg: number;
  expected_price: number;
  mandi_location: string;
  selling_date: string;
  status: string;
  created_at: string;
}

export interface CreateMarketplaceSellPayload {
  crop: string;
  variety?: string;
  category?: ProductCategory;
  quantity_kg: number;
  unit?: ProductUnit;
  expected_price: number;
  quality_grade?: string;
  freshness?: string;
  harvest_date?: string;
  mandi_location: string;
  selling_date: string;
  state?: string;
  district?: string;
  city_village?: string;
  description?: string;
  idempotency_key?: string;
}

export const sellService = {
  async createListing(
    data: CreateMarketplaceSellPayload
  ): Promise<{ success: boolean; listing?: SellListing; product?: MarketplaceProduct }> {
    const res = await fetch("/api/marketplace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.variety ? `${data.crop} (${data.variety})` : data.crop,
        crop_name: data.crop,
        variety: data.variety || "",
        category: data.category || "Vegetables",
        price_per_unit: data.expected_price,
        unit: data.unit || "kg",
        quantity_available: data.quantity_kg,
        quality_grade: data.quality_grade || "Grade A",
        freshness: data.freshness || "Fresh Harvest",
        harvest_date: data.harvest_date || null,
        mandi_reference: data.mandi_location,
        state: data.state,
        district: data.district,
        city_village: data.city_village,
        description: data.description,
        idempotency_key: data.idempotency_key,
      }),
    });

    const supabaseResult = await res.json();
    if (res.status === 409 && supabaseResult.code === "DUPLICATE_LISTING") {
      throw new DuplicateListingError(
        supabaseResult.error ||
          "You already have an active listing with these details. Would you like to update your existing listing?",
        supabaseResult.existingProduct
      );
    }
    if (!res.ok || !supabaseResult.success) {
      throw new Error(supabaseResult.error || "Failed to publish listing to marketplace.");
    }

    // Best-effort sync to FastAPI if running locally
    try {
      await apiFetch("/api/sell-listings", {
        method: "POST",
        body: JSON.stringify({
          crop: data.crop,
          quantity_kg: data.quantity_kg,
          expected_price: data.expected_price,
          mandi_location: data.mandi_location,
          selling_date: data.selling_date,
        }),
      });
    } catch {
      // FastAPI offline is non-fatal when Supabase save succeeded
    }

    return {
      success: true,
      product: supabaseResult.product,
    };
  },

  async getListings(): Promise<{ listings: SellListing[] }> {
    try {
      const res = await fetch("/api/marketplace?mine=true&limit=20", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.products)) {
          return {
            listings: data.products.map((p: MarketplaceProduct) => ({
              id: p.id,
              user_id: p.seller_id || "",
              crop: p.name,
              quantity_kg: Number(p.quantity_available),
              expected_price: Number(p.price_per_unit),
              mandi_location: p.mandi_reference || `${p.district}, ${p.state}`,
              selling_date: p.harvest_date || p.created_at.slice(0, 10),
              status: p.status === "active" ? "Active" : p.status,
              created_at: p.created_at,
            })),
          };
        }
      }
    } catch {
      // Fallback to FastAPI
    }
    return apiFetch("/api/sell-listings");
  },
};
