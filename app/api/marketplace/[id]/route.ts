import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase-server";
import {
  DUPLICATE_LISTING_MESSAGE,
  findDuplicateActiveListing,
  validateListingPatch,
} from "@/lib/marketplace/listing-validation";

const PRODUCT_DETAIL_COLUMNS =
  "id, seller_id, seller_name, name, crop_name, category, variety, description, price_per_unit, unit, quantity_available, quality_grade, freshness, is_organic, state, district, city_village, mandi_reference, harvest_date, image_url, is_featured, views_count, status, idempotency_key, created_at, updated_at";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSupabaseServerConfigured()) {
      return NextResponse.json(
        { success: false, error: "Supabase is not configured." },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    const cleanId = (id || "").trim();

    if (!cleanId) {
      return NextResponse.json({ success: false, error: "Invalid product ID." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: product, error } = await supabase
      .from("marketplace_products")
      .select(PRODUCT_DETAIL_COLUMNS)
      .eq("id", cleanId)
      .single();

    if (error || !product || product.status === "archived") {
      return NextResponse.json(
        { success: false, error: "Product listing not found." },
        { status: 404 }
      );
    }

    const isOwner = Boolean(user?.id && product.seller_id && user.id === product.seller_id);
    if (product.status !== "active" && !isOwner) {
      return NextResponse.json(
        { success: false, error: "This produce listing is no longer active." },
        { status: 404 }
      );
    }

    const { data: related } = await supabase
      .from("marketplace_products")
      .select(
        "id, seller_id, seller_name, name, crop_name, category, variety, price_per_unit, unit, quantity_available, quality_grade, freshness, is_organic, state, district, city_village, mandi_reference, harvest_date, image_url, is_featured, status, created_at, updated_at"
      )
      .eq("status", "active")
      .eq("category", product.category)
      .neq("id", product.id)
      .order("created_at", { ascending: false })
      .limit(3);

    return NextResponse.json({
      success: true,
      product,
      related: related || [],
    });
  } catch (err) {
    console.error("Marketplace detail GET error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to load product details." },
      { status: 500 }
    );
  }
}

async function handleUpdateListing(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSupabaseServerConfigured()) {
      return NextResponse.json(
        { success: false, error: "Supabase is not configured." },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    const cleanId = (id || "").trim();
    if (!cleanId) {
      return NextResponse.json({ success: false, error: "Invalid product ID." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Please log in to edit a produce listing." },
        { status: 401 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("marketplace_products")
      .select(PRODUCT_DETAIL_COLUMNS)
      .eq("id", cleanId)
      .single();

    if (fetchError || !existing || existing.status === "archived") {
      return NextResponse.json(
        { success: false, error: "Produce listing not found." },
        { status: 404 }
      );
    }

    // Strict server-side ownership enforcement
    if (!existing.seller_id || existing.seller_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "You are not authorized to edit or manage this listing." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const validation = validateListingPatch(body, {
      requireCoreFields: false,
      effectiveStatus: existing.status,
    });

    if (!validation.ok) {
      return NextResponse.json({ success: false, error: validation.error }, { status: 400 });
    }

    const patch = validation.patch;
    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid listing updates were provided." },
        { status: 400 }
      );
    }

    const mergedFingerprint = {
      crop_name: patch.crop_name ?? existing.crop_name,
      variety: patch.variety !== undefined ? patch.variety : existing.variety,
      price_per_unit: patch.price_per_unit ?? existing.price_per_unit,
      quantity_available: patch.quantity_available ?? existing.quantity_available,
      unit: patch.unit ?? existing.unit,
      quality_grade: patch.quality_grade ?? existing.quality_grade,
      state: patch.state ?? existing.state,
      district: patch.district ?? existing.district,
      city_village: patch.city_village !== undefined ? patch.city_village : existing.city_village,
    };

    const resultingStatus = patch.status ?? existing.status;

    if (resultingStatus === "active") {
      const duplicate = await findDuplicateActiveListing(
        supabase,
        user.id,
        mergedFingerprint,
        existing.id
      );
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
    }

    const { data: updated, error: updateError } = await supabase
      .from("marketplace_products")
      .update({
        ...patch,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .eq("seller_id", user.id)
      .select(PRODUCT_DETAIL_COLUMNS)
      .single();

    if (updateError) {
      if (updateError.code === "23505") {
        const duplicate = await findDuplicateActiveListing(
          supabase,
          user.id,
          mergedFingerprint,
          existing.id
        );
        return NextResponse.json(
          {
            success: false,
            code: "DUPLICATE_LISTING",
            error: DUPLICATE_LISTING_MESSAGE,
            ...(duplicate ? { existingProduct: duplicate } : {}),
          },
          { status: 409 }
        );
      }

      console.error("Update marketplace product error:", updateError.message);
      return NextResponse.json(
        { success: false, error: "Unable to save listing changes right now." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      product: updated,
      message: "Listing updated successfully.",
    });
  } catch (err) {
    console.error("Marketplace detail PATCH error:", err);
    return NextResponse.json(
      { success: false, error: "Unexpected server error updating listing." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleUpdateListing(request, context);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleUpdateListing(request, context);
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSupabaseServerConfigured()) {
      return NextResponse.json(
        { success: false, error: "Supabase is not configured." },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    const cleanId = (id || "").trim();
    if (!cleanId) {
      return NextResponse.json({ success: false, error: "Invalid product ID." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Please log in to archive a listing." },
        { status: 401 }
      );
    }

    const { data: existing } = await supabase
      .from("marketplace_products")
      .select("id, seller_id, status")
      .eq("id", cleanId)
      .single();

    if (!existing || existing.status === "archived") {
      return NextResponse.json(
        { success: false, error: "Produce listing not found." },
        { status: 404 }
      );
    }

    if (!existing.seller_id || existing.seller_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "You are not authorized to remove this listing." },
        { status: 403 }
      );
    }

    const { error: archiveError } = await supabase
      .from("marketplace_products")
      .update({ status: "archived", updated_at: new Date().toISOString() })
      .eq("id", existing.id)
      .eq("seller_id", user.id);

    if (archiveError) {
      return NextResponse.json(
        { success: false, error: "Unable to archive listing." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, message: "Listing archived safely." });
  } catch (err) {
    console.error("Marketplace DELETE error:", err);
    return NextResponse.json(
      { success: false, error: "Unexpected error archiving listing." },
      { status: 500 }
    );
  }
}
