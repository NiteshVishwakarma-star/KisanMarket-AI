"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  X,
  ArrowUpDown,
  AlertCircle,
  RefreshCw,
  Sprout,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ProductCard, ProductCardSkeleton } from "@/components/marketplace/product-card";
import { MarketplaceFilterPanel } from "@/components/marketplace/marketplace-filters";
import { EditListingModal } from "@/components/marketplace/edit-listing-modal";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  buildMarketplaceQueryString,
  marketplaceService,
} from "@/lib/services/marketplace-service";
import {
  MarketplaceFacets,
  MarketplaceFilters,
  MarketplaceProduct,
  SortOption,
} from "@/lib/types/marketplace";

const PAGE_LIMIT = 9;

function parseFiltersFromSearchParams(sp: URLSearchParams): MarketplaceFilters {
  const catParam = sp.get("category") || "";
  const categories = catParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const minP = sp.get("minPrice");
  const maxP = sp.get("maxPrice");
  const minQ = sp.get("minQty");

  return {
    q: sp.get("q") || "",
    categories,
    crop: sp.get("crop") || "",
    minPrice: minP !== null && minP !== "" && !Number.isNaN(Number(minP)) ? Number(minP) : null,
    maxPrice: maxP !== null && maxP !== "" && !Number.isNaN(Number(maxP)) ? Number(maxP) : null,
    state: sp.get("state") || "",
    district: sp.get("district") || "",
    city: sp.get("city") || "",
    minQty: minQ !== null && minQ !== "" && !Number.isNaN(Number(minQ)) ? Number(minQ) : null,
    unit: sp.get("unit") || "",
    quality: sp.get("quality") || "",
    freshness: sp.get("freshness") || "",
    organic: (sp.get("organic") as "all" | "organic" | "conventional") || "all",
    sort: (sp.get("sort") as SortOption) || "newest",
    page: Math.max(1, Number.parseInt(sp.get("page") || "1", 10) || 1),
    limit: PAGE_LIMIT,
  };
}

function MarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [appliedFilters, setAppliedFilters] = useState<MarketplaceFilters>(() =>
    parseFiltersFromSearchParams(searchParams)
  );
  const [draftFilters, setDraftFilters] = useState<MarketplaceFilters>(() =>
    parseFiltersFromSearchParams(searchParams)
  );
  const [searchInput, setSearchInput] = useState<string>(() => searchParams.get("q") || "");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [facets, setFacets] = useState<MarketplaceFacets | null>(null);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<MarketplaceProduct | null>(null);
  const [updateNotice, setUpdateNotice] = useState<string>("");

  const facetsLoadedRef = useRef(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Sync URL when applied filters change
  const commitFilters = useCallback(
    (next: MarketplaceFilters) => {
      const normalized: MarketplaceFilters = {
        ...next,
        limit: PAGE_LIMIT,
      };
      setAppliedFilters(normalized);
      setDraftFilters(normalized);
      const qs = buildMarketplaceQueryString({ ...normalized, limit: undefined });
      router.replace(qs ? `/marketplace?${qs}` : "/marketplace", { scroll: false });
    },
    [router]
  );

  // Debounce live search input cleanly without redundant API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      const currentQ = (appliedFilters.q || "").trim();
      if (trimmed !== currentQ) {
        commitFilters({ ...appliedFilters, q: trimmed, page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, appliedFilters, commitFilters]);

  // Close search autocomplete when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Fetch filtered products from Supabase-backed API
  const fetchProducts = useCallback(
    async (filtersToRun: MarketplaceFilters) => {
      const controller = new AbortController();
      setLoading(true);
      setError("");

      try {
        const res = await marketplaceService.getProducts(filtersToRun, {
          includeFacets: !facetsLoadedRef.current,
          signal: controller.signal,
        });
        setProducts(res.products);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        if (res.facets) {
          setFacets(res.facets);
          facetsLoadedRef.current = true;
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError") return;
        const msg = err instanceof Error ? err.message : "Failed to load marketplace listings.";
        setError(msg);
      } finally {
        setLoading(false);
      }

      return () => controller.abort();
    },
    []
  );

  useEffect(() => {
    fetchProducts(appliedFilters);
  }, [appliedFilters, fetchProducts]);

  const handleClearAll = () => {
    setSearchInput("");
    const reset: MarketplaceFilters = {
      q: "",
      categories: [],
      crop: "",
      minPrice: null,
      maxPrice: null,
      state: "",
      district: "",
      city: "",
      minQty: null,
      unit: "",
      quality: "",
      freshness: "",
      organic: "all",
      sort: "newest",
      page: 1,
      limit: PAGE_LIMIT,
    };
    commitFilters(reset);
    setMobileDrawerOpen(false);
  };

  // Build active filter chips
  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (appliedFilters.q) {
    activeChips.push({
      key: "q",
      label: `Search: "${appliedFilters.q}"`,
      onRemove: () => {
        setSearchInput("");
        commitFilters({ ...appliedFilters, q: "", page: 1 });
      },
    });
  }
  (appliedFilters.categories || []).forEach((cat) => {
    activeChips.push({
      key: `cat-${cat}`,
      label: `Category: ${cat}`,
      onRemove: () =>
        commitFilters({
          ...appliedFilters,
          categories: (appliedFilters.categories || []).filter((c) => c !== cat),
          page: 1,
        }),
    });
  });
  if (appliedFilters.crop) {
    activeChips.push({
      key: "crop",
      label: `Crop: ${appliedFilters.crop}`,
      onRemove: () => commitFilters({ ...appliedFilters, crop: "", page: 1 }),
    });
  }
  if (appliedFilters.minPrice !== null && appliedFilters.minPrice !== undefined) {
    activeChips.push({
      key: "minPrice",
      label: `Min ₹${appliedFilters.minPrice}`,
      onRemove: () => commitFilters({ ...appliedFilters, minPrice: null, page: 1 }),
    });
  }
  if (appliedFilters.maxPrice !== null && appliedFilters.maxPrice !== undefined) {
    activeChips.push({
      key: "maxPrice",
      label: `Max ₹${appliedFilters.maxPrice}`,
      onRemove: () => commitFilters({ ...appliedFilters, maxPrice: null, page: 1 }),
    });
  }
  if (appliedFilters.state) {
    activeChips.push({
      key: "state",
      label: `State: ${appliedFilters.state}`,
      onRemove: () => commitFilters({ ...appliedFilters, state: "", page: 1 }),
    });
  }
  if (appliedFilters.district) {
    activeChips.push({
      key: "district",
      label: `District: ${appliedFilters.district}`,
      onRemove: () => commitFilters({ ...appliedFilters, district: "", page: 1 }),
    });
  }
  if (appliedFilters.city) {
    activeChips.push({
      key: "city",
      label: `Place: ${appliedFilters.city}`,
      onRemove: () => commitFilters({ ...appliedFilters, city: "", page: 1 }),
    });
  }
  if (appliedFilters.unit) {
    activeChips.push({
      key: "unit",
      label: `Unit: per ${appliedFilters.unit}`,
      onRemove: () => commitFilters({ ...appliedFilters, unit: "", page: 1 }),
    });
  }
  if (appliedFilters.minQty) {
    activeChips.push({
      key: "minQty",
      label: `Min Qty: ${appliedFilters.minQty}`,
      onRemove: () => commitFilters({ ...appliedFilters, minQty: null, page: 1 }),
    });
  }
  if (appliedFilters.quality) {
    activeChips.push({
      key: "quality",
      label: `Grade: ${appliedFilters.quality}`,
      onRemove: () => commitFilters({ ...appliedFilters, quality: "", page: 1 }),
    });
  }
  if (appliedFilters.freshness) {
    activeChips.push({
      key: "freshness",
      label: `Condition: ${appliedFilters.freshness}`,
      onRemove: () => commitFilters({ ...appliedFilters, freshness: "", page: 1 }),
    });
  }
  if (appliedFilters.organic && appliedFilters.organic !== "all") {
    activeChips.push({
      key: "organic",
      label: appliedFilters.organic === "organic" ? "Organic Only" : "Standard Only",
      onRemove: () => commitFilters({ ...appliedFilters, organic: "all", page: 1 }),
    });
  }

  // Suggestions based on available crops + districts
  const suggestionCandidates = Array.from(
    new Set([...(facets?.crops || []), ...(facets?.districts || [])])
  ).filter(
    (s) =>
      searchInput.trim().length > 0 &&
      s.toLowerCase().includes(searchInput.trim().toLowerCase()) &&
      s.toLowerCase() !== searchInput.trim().toLowerCase()
  );

  const currentPage = appliedFilters.page || 1;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Top Marketplace Title & Search Bar */}
        <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-heading text-2xl sm:text-4xl font-extrabold text-[#14452F] dark:text-emerald-300">
                {t("marketplace.title")}
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-1">
                {t("marketplace.subtitle")}
              </p>
            </div>
            <div className="text-sm font-bold text-[#14452F] dark:text-emerald-300 bg-muted px-4 py-2 rounded-xl border border-border tabular-nums self-start md:self-auto">
              {loading ? t("marketplace.loading") : t("marketplace.showingResults", { count: products.length, total })}
            </div>
          </div>

          {/* Search + Mobile Filter Trigger + Sort */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-6 relative" ref={searchBoxRef}>
              <Search className="w-5 h-5 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder={t("marketplace.searchPlaceholder")}
                aria-label={t("marketplace.searchPlaceholder")}
                className="w-full h-12 pl-11 pr-10 rounded-xl bg-background border border-border text-sm sm:text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    commitFilters({ ...appliedFilters, q: "", page: 1 });
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#4A564D] hover:bg-[#EFECE2]"
                  aria-label="Clear search text"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {showSuggestions && suggestionCandidates.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#DFD9C8] rounded-xl shadow-lg py-1.5 z-30">
                  {suggestionCandidates.slice(0, 6).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setSearchInput(item);
                        setShowSuggestions(false);
                        commitFilters({ ...appliedFilters, q: item, page: 1 });
                      }}
                      className="w-full text-left px-4 py-2 text-sm font-medium text-[#1C241E] hover:bg-[#F7F5EE] flex items-center gap-2"
                    >
                      <Search className="w-3.5 h-3.5 text-[#2E7D32]" />
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="md:col-span-4 flex items-center gap-2 h-12 px-3.5 rounded-xl bg-[#FAF8F3] border border-[#DFD9C8]">
              <ArrowUpDown className="w-4 h-4 text-[#14452F] shrink-0" />
              <label htmlFor="sort-select" className="text-xs font-bold text-[#4A564D] shrink-0">
                Sort:
              </label>
              <select
                id="sort-select"
                value={appliedFilters.sort || "newest"}
                onChange={(e) =>
                  commitFilters({
                    ...appliedFilters,
                    sort: e.target.value as SortOption,
                    page: 1,
                  })
                }
                className="w-full bg-transparent text-sm font-semibold text-foreground focus:outline-none cursor-pointer"
              >
                <option value="newest">{t("marketplace.sortNewest")}</option>
                <option value="oldest">Oldest First</option>
                <option value="price_asc">{t("marketplace.sortPriceLow")}</option>
                <option value="price_desc">{t("marketplace.sortPriceHigh")}</option>
                <option value="name_asc">A–Z</option>
              </select>
            </div>

            {/* Mobile Filter Drawer Trigger */}
            <div className="md:col-span-2 lg:hidden">
              <Button
                type="button"
                onClick={() => {
                  setDraftFilters(appliedFilters);
                  setMobileDrawerOpen(true);
                }}
                className="km-btn-press w-full h-12 rounded-xl bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 text-white font-semibold text-sm gap-2"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>{t("marketplace.filters")}{activeChips.length > 0 ? ` (${activeChips.length})` : ""}</span>
              </Button>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFECE2]">
              <span className="text-xs font-bold text-[#4A564D] mr-1">Active Filters:</span>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EFECE2] hover:bg-[#DFD9C8] text-xs font-semibold text-[#14452F] transition-colors"
                >
                  <span>{chip.label}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              ))}
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-bold text-[#B91C1C] hover:underline ml-1"
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        {/* Main Content Area: Desktop Sidebar + Product Grid */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block w-72 shrink-0 bg-white border border-[#DFD9C8] rounded-3xl p-5 sticky top-24">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#EFECE2]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#14452F]" />
                <h2 className="font-heading font-bold text-base text-[#1C241E]">Filter Produce</h2>
              </div>
              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-bold text-[#B91C1C] hover:underline"
                >
                  Reset
                </button>
              )}
            </div>

            <MarketplaceFilterPanel
              draft={draftFilters}
              facets={facets}
              onChangeDraft={(patch) => setDraftFilters((prev) => ({ ...prev, ...patch }))}
              onApply={() => commitFilters({ ...draftFilters, q: searchInput.trim(), page: 1 })}
              onClearAll={handleClearAll}
              variant="sidebar"
            />
          </aside>

          {/* Product Results Column */}
          <div className="flex-1 w-full space-y-6">
            {updateNotice && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-sm font-medium text-[#14452F]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0" />
                  <span>{updateNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setUpdateNotice("")}
                  className="text-xs font-bold underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {error && (
              <div className="p-6 rounded-2xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-base text-[#B91C1C]">Unable to load produce</h3>
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={() => fetchProducts(appliedFilters)}
                  className="h-10 px-4 rounded-xl bg-[#B91C1C] text-white font-semibold text-sm gap-2 shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Try Again</span>
                </Button>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <ProductCardSkeleton key={idx} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-muted text-primary flex items-center justify-center mx-auto">
                  <Sprout className="w-7 h-7" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2 className="font-heading font-bold text-xl text-foreground">
                    {t("marketplace.emptyTitle")}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {t("marketplace.emptySubtitle")}
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={handleClearAll}
                  className="km-btn-press h-11 px-6 rounded-xl bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 text-white font-semibold text-sm"
                >
                  {t("marketplace.resetFilters")}
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      currentUserId={user?.user_id}
                      onEditClick={(p) => setEditingProduct(p)}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav
                    aria-label="Marketplace pagination"
                    className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#DFD9C8]"
                  >
                    <p className="text-sm text-[#4A564D] tabular-nums">
                      Page <strong className="text-[#1C241E]">{currentPage}</strong> of{" "}
                      <strong className="text-[#1C241E]">{totalPages}</strong> ({total} total)
                    </p>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={currentPage <= 1}
                        onClick={() =>
                          commitFilters({ ...appliedFilters, page: currentPage - 1 })
                        }
                        className="h-10 px-4 rounded-xl border-[#DFD9C8] bg-white text-[#1C241E] disabled:opacity-40 gap-1"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Previous</span>
                      </Button>

                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                        <button
                          key={pg}
                          type="button"
                          onClick={() => commitFilters({ ...appliedFilters, page: pg })}
                          className={`w-10 h-10 rounded-xl text-sm font-bold tabular-nums transition-colors ${
                            pg === currentPage
                              ? "bg-[#14452F] text-white"
                              : "bg-white border border-[#DFD9C8] text-[#1C241E] hover:bg-[#EFECE2]"
                          }`}
                        >
                          {pg}
                        </button>
                      ))}

                      <Button
                        type="button"
                        variant="outline"
                        disabled={currentPage >= totalPages}
                        onClick={() =>
                          commitFilters({ ...appliedFilters, page: currentPage + 1 })
                        }
                        className="h-10 px-4 rounded-xl border-[#DFD9C8] bg-white text-[#1C241E] disabled:opacity-40 gap-1"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Filter Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1C241E]/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-white h-full overflow-y-auto p-5 z-10 shadow-2xl km-drawer-enter">
            <MarketplaceFilterPanel
              draft={draftFilters}
              facets={facets}
              onChangeDraft={(patch) => setDraftFilters((prev) => ({ ...prev, ...patch }))}
              onApply={() => commitFilters({ ...draftFilters, q: searchInput.trim(), page: 1 })}
              onClearAll={handleClearAll}
              variant="drawer"
              onCloseDrawer={() => setMobileDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {editingProduct && (
        <EditListingModal
          key={editingProduct.id}
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSaved={(updated, message) => {
            setProducts((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            );
            setEditingProduct(null);
            setUpdateNotice(message);
            void fetchProducts(appliedFilters);
          }}
        />
      )}

      <SiteFooter />
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-[#F7F5EE] text-[#1C241E]">
          <SiteHeader />
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          </main>
          <SiteFooter />
        </div>
      }
    >
      <MarketplaceContent />
    </Suspense>
  );
}
