import { NextRequest, NextResponse } from "next/server";
import { evaluateMandiFreshness } from "@/lib/mandi/freshness";
import { cropsMatch, fetchVerifiedMandiDataset, VerifiedMandiRow } from "@/lib/mandi/mandiRepository";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const crop = sp.get("crop") || "Onion";

  const dataset = await fetchVerifiedMandiDataset({ crop });
  const matched = dataset.rows.filter((r) => cropsMatch(r.crop, crop));

  const latestByMandi = new Map<string, VerifiedMandiRow>();
  for (const r of matched) {
    const key = `${r.mandi_name.toLowerCase()}__${r.crop.toLowerCase()}`;
    const prev = latestByMandi.get(key);
    if (!prev || r.price_date >= prev.price_date) {
      latestByMandi.set(key, r);
    }
  }

  const prices = Array.from(latestByMandi.values()).map((r) => {
    const freshness = evaluateMandiFreshness({
      source: r.source,
      latest_data_date: r.price_date,
      last_successful_fetch: dataset.lastSuccessfulFetch || r.fetched_at,
      fetched_at: r.fetched_at,
      mandi_name: r.mandi_name,
      crop: r.crop,
      district: r.district,
      price_unit: r.price_unit,
    });
    return {
      mandiId: `${r.mandi_name}-${r.crop}`.toUpperCase().replace(/\s+/g, "-"),
      mandiName: r.mandi_name,
      district: r.district,
      crop: r.crop,
      pricePerQuintal: r.modal_price,
      pricePerKg: r.modal_price_per_kg,
      priceUnit: r.price_unit,
      latestDataDate: r.price_date,
      isStale: freshness.is_stale,
      dataAgeHours: freshness.data_age_hours,
      source: r.source,
    };
  });

  return NextResponse.json({
    success: true,
    data: prices,
  });
}
