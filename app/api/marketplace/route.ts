import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase-server";
import { ProductCategory, ProductUnit } from "@/lib/types/marketplace";
import {
  DUPLICATE_LISTING_MESSAGE,
  findDuplicateActiveListing,
  resolveDefaultCropImage,
  VALID_CATEGORIES,
  VALID_MANAGED_STATUSES,
  VALID_UNITS,
  validateListingPatch,
} from "@/lib/marketplace/listing-validation";

const PRODUCT_SELECT_COLUMNS =
  "id, seller_id, seller_name, name, crop_name, category, variety, description, price_per_unit, unit, quantity_available, quality_grade, freshness, is_organic, state, district, city_village, mandi_reference, harvest_date, image_url, is_featured, views_count, status, idempotency_key, created_at, updated_at";

function sanitizeSearch(raw: string): string {
  return raw.replace(/[,()%*\\]/g, " ").trim();
}

export async function GET(request: NextRequest) {
  try {
    if (!isSupabaseServerConfigured()) {
      return NextResponse.json(
        {
          success: false,
          products: [],
          total: 0,
          page: 1,
          limit: 9,
          totalPages: 0,
          error: "Supabase is not configured.",
        },
        { status: 503 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const sp = request.nextUrl.searchParams;

    const q = sanitizeSearch(sp.get("q") || "");
    const categoriesParam = sp.get("category") || sp.get("categories") || "";
    const categories = categoriesParam
      .split(",")
      .map((s) => s.trim())
      .filter((s) => VALID_CATEGORIES.includes(s as ProductCategory));

    const crop = (sp.get("crop") || "").trim();
    const minPriceRaw = sp.get("minPrice");
    const maxPriceRaw = sp.get("maxPrice");
    const state = (sp.get("state") || "").trim();
    const district = (sp.get("district") || "").trim();
    const city = sanitizeSearch(sp.get("city") || "");
    const minQtyRaw = sp.get("minQty");
    const unit = (sp.get("unit") || "").trim();
    const quality = (sp.get("quality") || "").trim();
    const freshness = (sp.get("freshness") || "").trim();
    const organic = (sp.get("organic") || "all").trim();
    const featured = sp.get("featured") === "true";
    const mine = sp.get("mine") === "true";
    const sort = (sp.get("sort") || "newest").trim();
    const includeFacets = sp.get("includeFacets") === "true";

    const page = Math.max(1, Number.parseInt(sp.get("page") || "1", 10) || 1);
    const limit = Math.min(48, Math.max(1, Number.parseInt(sp.get("limit") || "9", 10) || 9));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from("marketplace_products")
      .select(PRODUCT_SELECT_COLUMNS, { count: "exact" });

    if (mine) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json(
          { success: false, products: [], total: 0, page, limit, totalPages: 0, error: "Unauthorized" },
          { status: 401 }
        );
      }
      query = query.eq("seller_id", user.id).neq("status", "archived");
      const statusFilter = (sp.get("status") || "").trim().toLowerCase();
      if (
        statusFilter &&
        statusFilter !== "all" &&
        (VALID_MANAGED_STATUSES as readonly string[]).includes(statusFilter)
      ) {
        query = query.eq("status", statusFilter);
      }
    } else {
      query = query.eq("status", "active");
    }

    if (q) {
      query = query.or(
        `name.ilike.%${q}%,crop_name.ilike.%${q}%,variety.ilike.%${q}%,district.ilike.%${q}%,city_village.ilike.%${q}%,seller_name.ilike.%${q}%`
      );
    }

    if (categories.length === 1) {
      query = query.eq("category", categories[0]);
    } else if (categories.length > 1) {
      query = query.in("category", categories);
    }

    if (crop) {
      query = query.ilike("crop_name", `%${sanitizeSearch(crop)}%`);
    }

    if (minPriceRaw !== null && minPriceRaw !== "" && !Number.isNaN(Number(minPriceRaw))) {
      query = query.gte("price_per_unit", Number(minPriceRaw));
    }

    if (maxPriceRaw !== null && maxPriceRaw !== "" && !Number.isNaN(Number(maxPriceRaw))) {
      query = query.lte("price_per_unit", Number(maxPriceRaw));
    }

    if (state) {
      query = query.eq("state", state);
    }

    if (district) {
      query = query.eq("district", district);
    }

    if (city) {
      query = query.or(`city_village.ilike.%${city}%,district.ilike.%${city}%,state.ilike.%${city}%`);
    }

    if (minQtyRaw !== null && minQtyRaw !== "" && !Number.isNaN(Number(minQtyRaw))) {
      query = query.gte("quantity_available", Number(minQtyRaw));
    }

    if (unit && VALID_UNITS.includes(unit as ProductUnit)) {
      query = query.eq("unit", unit);
    }

    if (quality) {
      query = query.eq("quality_grade", quality);
    }

    if (freshness) {
      query = query.eq("freshness", freshness);
    }

    if (organic === "organic") {
      query = query.eq("is_organic", true);
    } else if (organic === "conventional") {
      query = query.eq("is_organic", false);
    }

    if (featured) {
      query = query.eq("is_featured", true);
    }

    switch (sort) {
      case "price_asc":
        query = query
          .order("price_per_unit", { ascending: true })
          .order("created_at", { ascending: false })
          .order("id", { ascending: true });
        break;
      case "price_desc":
        query = query
          .order("price_per_unit", { ascending: false })
          .order("created_at", { ascending: false })
          .order("id", { ascending: true });
        break;
      case "oldest":
        query = query.order("created_at", { ascending: true }).order("id", { ascending: true });
        break;
      case "name_asc":
        query = query.order("name", { ascending: true }).order("id", { ascending: true });
        break;
      case "newest":
      default:
        query = query.order("created_at", { ascending: false }).order("id", { ascending: true });
        break;
    }

    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error("Supabase marketplace GET error:", error.message);
      return NextResponse.json(
        {
          success: false,
          products: [],
          total: 0,
          page,
          limit,
          totalPages: 0,
          error: "Unable to load marketplace products right now.",
        },
        { status: 500 }
      );
    }

    const total = count ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    let facets = undefined;
    if (includeFacets) {
      const { data: facetRows } = await supabase
        .from("marketplace_products")
        .select(
          "category, crop_name, state, district, city_village, unit, quality_grade, freshness, is_organic, price_per_unit"
        )
        .eq("status", "active");

      if (facetRows) {
        const categoryCounts = new Map<ProductCategory, number>();
        const cropSet = new Set<string>();
        const stateSet = new Set<string>();
        const districtSet = new Set<string>();
        const citySet = new Set<string>();
        const unitSet = new Set<ProductUnit>();
        const qualitySet = new Set<string>();
        const freshnessSet = new Set<string>();
        let minP = Number.POSITIVE_INFINITY;
        let maxP = 0;
        let hasOrganic = false;

        for (const row of facetRows) {
          const cat = row.category as ProductCategory;
          categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
          if (row.crop_name) cropSet.add(row.crop_name);
          if (row.state) stateSet.add(row.state);
          if (row.district) districtSet.add(row.district);
          if (row.city_village) citySet.add(row.city_village);
          if (row.unit) unitSet.add(row.unit as ProductUnit);
          if (row.quality_grade) qualitySet.add(row.quality_grade);
          if (row.freshness) freshnessSet.add(row.freshness);
          if (row.is_organic) hasOrganic = true;
          const p = Number(row.price_per_unit);
          if (!Number.isNaN(p)) {
            if (p < minP) minP = p;
            if (p > maxP) maxP = p;
          }
        }

        facets = {
          categories: VALID_CATEGORIES.filter((c) => categoryCounts.has(c)).map((c) => ({
            name: c,
            count: categoryCounts.get(c) || 0,
          })),
          crops: Array.from(cropSet).sort((a, b) => a.localeCompare(b)),
          states: Array.from(stateSet).sort((a, b) => a.localeCompare(b)),
          districts: Array.from(districtSet).sort((a, b) => a.localeCompare(b)),
          cities: Array.from(citySet).sort((a, b) => a.localeCompare(b)),
          units: Array.from(unitSet),
          qualities: Array.from(qualitySet).sort((a, b) => a.localeCompare(b)),
          freshnessOptions: Array.from(freshnessSet).sort((a, b) => a.localeCompare(b)),
          priceRange: {
            min: minP === Number.POSITIVE_INFINITY ? 0 : Math.floor(minP),
            max: maxP === 0 ? 5000 : Math.ceil(maxP),
          },
          hasOrganicRecords: hasOrganic,
        };
      }
    }

    return NextResponse.json({
      success: true,
      products: data || [],
      total,
      page,
      limit,
      totalPages,
      ...(facets ? { facets } : {}),
    });
  } catch (err) {
    console.error("Marketplace API error:", err);
    return NextResponse.json(
      {
        success: false,
        products: [],
        total: 0,
        page: 1,
        limit: 9,
        totalPages: 0,
        error: "Unexpected server error loading marketplace products.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseServerConfigured()) {
      return NextResponse.json(
        { success: false, error: "Supabase is not configured." },
        { status: 503 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Please log in to publish a produce listing." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const validation = validateListingPatch(body, {
      requireCoreFields: true,
      effectiveStatus: "active",
    });

    if (!validation.ok) {
      return NextResponse.json({ success: false, error: validation.error }, { status: 400 });
    }

    const v = validation.patch;
    const rawIdempotency =
      body.idempotency_key ?? request.headers.get("x-idempotency-key") ?? "";
    const idempotencyKey = String(rawIdempotency).trim().slice(0, 128) || null;

    // 1. Request idempotency check prevents duplicate inserts on double-clicks or retries
    if (idempotencyKey) {
      const { data: existingByKey } = await supabase
        .from("marketplace_products")
        .select(PRODUCT_SELECT_COLUMNS)
        .eq("seller_id", user.id)
        .eq("idempotency_key", idempotencyKey)
        .neq("status", "archived")
        .maybeSingle();

      if (existingByKey) {
        return NextResponse.json(
          { success: true, product: existingByKey, idempotent: true },
          { status: 200 }
        );
      }
    }

    const { data: profile } = await supabase
      .from("farmer_profiles")
      .select("full_name, state, district, village")
      .eq("user_id", user.id)
      .single();

    const sellerName =
      profile?.full_name ||
      user.user_metadata?.full_name ||
      (user.email ? user.email.split("@")[0] : "Verified Farmer");

    const state = String(v.state || profile?.state || "Maharashtra").trim();
    const district = String(v.district || profile?.district || "Nashik").trim();
    const cityVillage = String(
      v.city_village !== undefined ? v.city_village : profile?.village || ""
    ).trim();
    const qualityGrade = String(v.quality_grade || "Grade A").trim();
    const freshness = String(v.freshness || "Fresh Harvest").trim();
    const isOrganic =
      typeof v.is_organic === "boolean"
        ? v.is_organic
        : qualityGrade.toLowerCase().includes("organic");
    const name = v.name!;
    const cropName = v.crop_name!;
    const category = v.category || "Vegetables";
    const variety = v.variety || "";
    const pricePerUnit = v.price_per_unit!;
    const quantityAvailable = v.quantity_available!;
    const unit = v.unit || "kg";

    const candidateFingerprint = {
      crop_name: cropName,
      variety,
      price_per_unit: pricePerUnit,
      quantity_available: quantityAvailable,
      unit,
      quality_grade: qualityGrade,
      state,
      district,
      city_village: cityVillage,
    };

    // 2. Server-side duplicate detection across active listings of the authenticated farmer
    const duplicate = await findDuplicateActiveListing(supabase, user.id, candidateFingerprint);
    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          code: "DUPLICATE_LISTING",
          error: DUPLICATE_LISTING_MESSAGE,
          existingProduct: duplicate,
        },
        { status: 409 }
      );
    }

    const insertPayload = {
      seller_id: user.id,
      seller_name: sellerName,
      name,
      crop_name: cropName,
      category,
      variety,
      description: String(
        v.description ||
          `${name} harvested and graded (${qualityGrade}) available for direct buyer procurement near ${district}, ${state}.`
      ).trim(),
      price_per_unit: pricePerUnit,
      unit,
      quantity_available: quantityAvailable,
      quality_grade: qualityGrade,
      freshness,
      is_organic: isOrganic,
      state,
      district,
      city_village: cityVillage,
      mandi_reference: String(v.mandi_reference || "").trim(),
      harvest_date: v.harvest_date ?? null,
      image_url: String(v.image_url || "").trim() || resolveDefaultCropImage(cropName, category),
      is_featured: false,
      idempotency_key: idempotencyKey,
      status: "active",
    };

    const { data: created, error: insertError } = await supabase
      .from("marketplace_products")
      .insert(insertPayload)
      .select(PRODUCT_SELECT_COLUMNS)
      .single();

    if (insertError) {
      // Handle race-condition PostgreSQL unique constraint violations gracefully
      if (insertError.code === "23505") {
        if (idempotencyKey) {
          const { data: retryRow } = await supabase
            .from("marketplace_products")
            .select(PRODUCT_SELECT_COLUMNS)
            .eq("seller_id", user.id)
            .eq("idempotency_key", idempotencyKey)
            .neq("status", "archived")
            .maybeSingle();
          if (retryRow) {
            return NextResponse.json(
              { success: true, product: retryRow, idempotent: true },
              { status: 200 }
            );
          }
        }
        const existingConflict = await findDuplicateActiveListing(
          supabase,
          user.id,
          candidateFingerprint
        );
        return NextResponse.json(
          {
            success: false,
            code: "DUPLICATE_LISTING",
            error: DUPLICATE_LISTING_MESSAGE,
            ...(existingConflict ? { existingProduct: existingConflict } : {}),
          },
          { status: 409 }
        );
      }

      console.error("Insert marketplace product error:", insertError.message);
      return NextResponse.json(
        { success: false, error: "Could not save produce listing. Please check your inputs." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, product: created }, { status: 201 });
  } catch (err) {
    console.error("Marketplace POST error:", err);
    return NextResponse.json(
      { success: false, error: "Unexpected error publishing listing." },
      { status: 500 }
    );
  }
}
