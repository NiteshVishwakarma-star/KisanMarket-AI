import { NextRequest, NextResponse } from "next/server";
import { evaluateMandiFreshness } from "@/lib/mandi/freshness";
import {
  cropsMatch,
  fetchVerifiedMandiDataset,
  proxyBackendJson,
  queryMandiSummary,
  VerifiedMandiRow,
} from "@/lib/mandi/mandiRepository";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const all = sp.get("all") === "true";
  const crop = sp.get("crop") || "";
  const district = sp.get("district") || "";
  const mandi = sp.get("mandi") || "";
  const state = sp.get("state") || "";
  const forceRefresh = sp.get("refresh") === "true";

  const fastApiPath = `/api/mandi-prices?${sp.toString()}`;
  const proxied = await proxyBackendJson<Record<string, unknown>>(fastApiPath);
  if (proxied.ok) {
    return NextResponse.json(proxied.data, { status: proxied.status });
  }

  if (all) {
    const dataset = await fetchVerifiedMandiDataset({
      crop: crop || undefined,
      district: district || undefined,
      state: state || undefined,
      forceRefresh,
    });
    const filtered = dataset.rows.filter((r) => {
      if (crop && !cropsMatch(r.crop, crop)) return false;
      if (district && r.district.toLowerCase() !== district.trim().toLowerCase()) return false;
      if (state && r.state.toLowerCase() !== state.trim().toLowerCase()) return false;
      return true;
    });

    const latestByPair = new Map<string, VerifiedMandiRow>();
    for (const row of filtered) {
      const key = `${row.mandi_name.toLowerCase()}__${row.crop.toLowerCase()}`;
      const existing = latestByPair.get(key);
      if (!existing || row.price_date >= existing.price_date) {
        latestByPair.set(key, row);
      }
    }

    const latestRows = Array.from(latestByPair.values())
      .sort((a, b) => b.price_date.localeCompare(a.price_date) || b.modal_price - a.modal_price)
      .map((row) => ({
        ...row,
        date: row.price_date,
        ...evaluateMandiFreshness({
          source: row.source,
          latest_data_date: row.price_date,
          last_successful_fetch: dataset.lastSuccessfulFetch || row.fetched_at,
          fetched_at: row.fetched_at,
          mandi_name: row.mandi_name,
          crop: row.crop,
          district: row.district,
          price_unit: row.price_unit,
        }),
      }));

    const newest = latestRows[0];
    const systemFreshness = evaluateMandiFreshness({
      source: newest?.source || dataset.storageBackend,
      latest_data_date: newest?.price_date || null,
      last_successful_fetch: dataset.lastSuccessfulFetch || newest?.fetched_at || null,
      fetched_at: newest?.fetched_at || null,
      mandi_name: newest?.mandi_name || null,
      crop: newest?.crop || null,
      district: newest?.district || null,
      price_unit: newest?.price_unit || "Rs/Quintal",
    });

    return NextResponse.json({
      ...systemFreshness,
      success: true,
      price_unit: "Rs/Quintal",
      source_type: dataset.storageBackend,
      live_api_configured: Boolean(dataset.liveStatus?.configured),
      live_records_count: dataset.liveRows.length,
      upstream_status: dataset.liveStatus?.httpStatus ?? null,
      upstream_diagnostic: dataset.liveStatus?.diagnostic ?? null,
      rows: latestRows,
      allRows: filtered.map((r) => ({ ...r, date: r.price_date })),
      freshness: systemFreshness,
    });
  }

  const summary = await queryMandiSummary({
    crop: crop || "Tomato",
    district: district || undefined,
    mandi: mandi || undefined,
    state: state || undefined,
    forceRefresh,
  });

  return NextResponse.json({
    ...summary.freshness,
    success: summary.available,
    crop: summary.crop,
    district: summary.district,
    mandi_name: summary.mandi_name,
    latest_date: summary.latest_date,
    current_modal_price_per_quintal: summary.current_modal_price_per_quintal,
    current_modal_price_per_kg: summary.current_modal_price_per_kg,
    "7_day_average_price": summary.seven_day_average_price,
    trend_status: summary.trend_status,
    price_unit: summary.price_unit,
    live_api_configured: Boolean(summary.liveStatus?.configured),
    upstream_status: summary.liveStatus?.httpStatus ?? null,
    upstream_diagnostic: summary.liveStatus?.diagnostic ?? null,
    records: summary.records.map((r) => ({ ...r, date: r.price_date })),
    freshness: summary.freshness,
    error: summary.error,
  });
}
