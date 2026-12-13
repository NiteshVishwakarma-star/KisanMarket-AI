import {
  MarketplaceFilters,
  MarketplaceProduct,
  MarketplaceResponse,
  ProductInquiryPayload,
  UpdateMarketplaceListingPayload,
} from "@/lib/types/marketplace";

export class DuplicateListingError extends Error {
  code = "DUPLICATE_LISTING" as const;
  existingProduct?: MarketplaceProduct;

  constructor(message: string, existingProduct?: MarketplaceProduct) {
    super(message);
    this.name = "DuplicateListingError";
    this.existingProduct = existingProduct;
  }
}

export function buildMarketplaceQueryString(filters: MarketplaceFilters): string {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.categories && filters.categories.length > 0) {
    params.set("category", filters.categories.join(","));
  }
  if (filters.crop?.trim()) params.set("crop", filters.crop.trim());
  if (filters.minPrice !== null && filters.minPrice !== undefined) {
    params.set("minPrice", String(filters.minPrice));
  }
  if (filters.maxPrice !== null && filters.maxPrice !== undefined) {
    params.set("maxPrice", String(filters.maxPrice));
  }
  if (filters.state?.trim()) params.set("state", filters.state.trim());
  if (filters.district?.trim()) params.set("district", filters.district.trim());
  if (filters.city?.trim()) params.set("city", filters.city.trim());
  if (filters.minQty !== null && filters.minQty !== undefined && filters.minQty > 0) {
    params.set("minQty", String(filters.minQty));
  }
  if (filters.unit?.trim()) params.set("unit", filters.unit.trim());
  if (filters.quality?.trim()) params.set("quality", filters.quality.trim());
  if (filters.freshness?.trim()) params.set("freshness", filters.freshness.trim());
  if (filters.organic && filters.organic !== "all") {
    params.set("organic", filters.organic);
  }
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.featured) params.set("featured", "true");
  return params.toString();
}

export const marketplaceService = {
  async getProducts(
    filters: MarketplaceFilters = {},
    options?: { includeFacets?: boolean; signal?: AbortSignal }
  ): Promise<MarketplaceResponse> {
    const qs = buildMarketplaceQueryString(filters);
    const params = new URLSearchParams(qs);
    if (options?.includeFacets) {
      params.set("includeFacets", "true");
    }

    const res = await fetch(`/api/marketplace?${params.toString()}`, {
      method: "GET",
      cache: "no-store",
      signal: options?.signal,
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Unable to load marketplace products.");
    }
    return data as MarketplaceResponse;
  },

  async getProductById(
    id: string
  ): Promise<{ product: MarketplaceProduct; related: MarketplaceProduct[] }> {
    const res = await fetch(`/api/marketplace/${encodeURIComponent(id)}`, {
      method: "GET",
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Product listing not found.");
    }
    return { product: data.product, related: data.related || [] };
  },

  async getMyListings(status: "all" | "active" | "paused" | "sold" = "all"): Promise<MarketplaceProduct[]> {
    const params = new URLSearchParams({ mine: "true", limit: "48" });
    if (status && status !== "all") {
      params.set("status", status);
    }
    const res = await fetch(`/api/marketplace?${params.toString()}`, {
      method: "GET",
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Unable to load your produce listings.");
    }
    return data.products || [];
  },

  async updateListing(
    id: string,
    payload: UpdateMarketplaceListingPayload
  ): Promise<{ success: boolean; product: MarketplaceProduct; message?: string }> {
    const res = await fetch(`/api/marketplace/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.status === 409 && data.code === "DUPLICATE_LISTING") {
      throw new DuplicateListingError(
        data.error ||
          "You already have an active listing with these details. Would you like to update your existing listing?",
        data.existingProduct
      );
    }
    if (!res.ok || !data.success || !data.product) {
      throw new Error(data.error || "Unable to save listing changes.");
    }
    return {
      success: true,
      product: data.product as MarketplaceProduct,
      message: data.message,
    };
  },

  async submitInquiry(payload: ProductInquiryPayload): Promise<{ success: boolean; message: string }> {
    const res = await fetch("/api/marketplace/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Unable to submit inquiry.");
    }
    return data;
  },
};
