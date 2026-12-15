import { NextRequest, NextResponse } from "next/server";
import { evaluateMandiFreshness } from "@/lib/mandi/freshness";
import { getDataGovConfig } from "@/lib/mandi/dataGovClient";
import {
  fetchVerifiedMandiDataset,
  proxyBackendJson,
  queryMandiSummary,
} from "@/lib/mandi/mandiRepository";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const crop = sp.get("crop") || "";
  const district = sp.get("district") || "";
  const mandi = sp.get("mandi") || "";
  const forceRefresh = sp.get("refresh") === "true";

  const proxied = await proxyBackendJson<Record<string, unknown>>(`/api/data/freshness?${sp.toString()}`);
  if (proxied.ok) {
    return NextResponse.json(proxied.data, { status: proxied.status });
  }

  if (crop || district || mandi) {
    const summary = await queryMandiSummary({
      crop: crop || "Tomato",
      district: district || undefined,
      mandi: mandi || undefined,
      forceRefresh,
    });
    return NextResponse.json({
      ...summary.freshness,
      live_provider_configured: Boolean(summary.liveStatus?.configured),
      upstream_status: summary.liveStatus?.httpStatus ?? null,
      upstream_diagnostic: summary.liveStatus?.diagnostic ?? null,
    });
  }

  const dataset = await fetchVerifiedMandiDataset({ forceRefresh });
  const sorted = [...dataset.rows].sort((a, b) => a.price_date.localeCompare(b.price_date));
  const latest = sorted[sorted.length - 1];
  const { configured } = getDataGovConfig();

  const report = evaluateMandiFreshness({
    source: latest?.source || dataset.storageBackend,
    latest_data_date: latest?.price_date || null,
    last_successful_fetch: dataset.lastSuccessfulFetch || latest?.fetched_at || null,
    fetched_at: latest?.fetched_at || null,
    mandi_name: latest?.mandi_name || null,
    crop: latest?.crop || null,
    district: latest?.district || null,
    price_unit: latest?.price_unit || "Rs/Quintal",
  });

  return NextResponse.json({
    ...report,
    total_records: dataset.rows.length,
    live_records_count: dataset.liveRows.length,
    source_type: dataset.storageBackend,
    live_provider_configured: configured,
    upstream_status: dataset.liveStatus?.httpStatus ?? null,
    upstream_diagnostic: dataset.liveStatus?.diagnostic ?? null,
    crops_available: Array.from(new Set(dataset.rows.map((r) => r.crop))).sort(),
    districts_available: Array.from(new Set(dataset.rows.map((r) => r.district))).sort(),
  });
}
