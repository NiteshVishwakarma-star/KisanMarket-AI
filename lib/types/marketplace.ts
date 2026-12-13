export type ProductCategory =
  | "Vegetables"
  | "Fruits"
  | "Grains"
  | "Pulses"
  | "Spices"
  | "Cash Crops";

export type ProductUnit = "kg" | "quintal" | "ton";

export type SortOption = "newest" | "oldest" | "price_asc" | "price_desc" | "name_asc";

export interface MarketplaceProduct {
  id: string;
  seller_id: string | null;
  seller_name: string;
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
  is_featured: boolean;
  views_count: number;
  idempotency_key?: string | null;
  status: "active" | "sold" | "paused" | "archived";
  created_at: string;
  updated_at: string;
}

export interface UpdateMarketplaceListingPayload {
  name?: string;
  crop_name?: string;
  category?: ProductCategory;
  variety?: string;
  description?: string;
  price_per_unit?: number;
  unit?: ProductUnit;
  quantity_available?: number;
  quality_grade?: string;
  freshness?: string;
  is_organic?: boolean;
  state?: string;
  district?: string;
  city_village?: string;
  mandi_reference?: string;
  harvest_date?: string | null;
  image_url?: string;
  status?: "active" | "sold" | "paused";
}

export interface MarketplaceFilters {
  q?: string;
  categories?: string[];
  crop?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  state?: string;
  district?: string;
  city?: string;
  minQty?: number | null;
  unit?: string;
  quality?: string;
  freshness?: string;
  organic?: "all" | "organic" | "conventional";
  sort?: SortOption;
  page?: number;
  limit?: number;
  featured?: boolean;
}

export interface MarketplaceFacets {
  categories: { name: ProductCategory; count: number }[];
  crops: string[];
  states: string[];
  districts: string[];
  cities: string[];
  units: ProductUnit[];
  qualities: string[];
  freshnessOptions: string[];
  priceRange: { min: number; max: number };
  hasOrganicRecords: boolean;
}

export interface MarketplaceResponse {
  success: boolean;
  products: MarketplaceProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  facets?: MarketplaceFacets;
  error?: string;
}

export interface ProductInquiryPayload {
  product_id: string;
  buyer_name: string;
  buyer_contact: string;
  requested_quantity?: number;
  unit?: string;
  message: string;
}
