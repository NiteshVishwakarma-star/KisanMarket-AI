import { NextRequest, NextResponse } from "next/server";
import { proxyBackendJson, queryMandiSummary } from "@/lib/mandi/mandiRepository";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const crop = sp.get("crop") || "Tomato";
  const district = sp.get("district") || "";
  const mandi = sp.get("mandi") || "";
  const daysParam = Number(sp.get("days") || "30");
  const days = Number.isFinite(daysParam) && daysParam > 0 ? Math.min(daysParam, 365) : 30;

  const proxied = await proxyBackendJson<Record<string, unknown>>(
    `/api/mandi-prices/history?${sp.toString()}`
  );
  if (proxied.ok) {
    return NextResponse.json(proxied.data, { status: proxied.status });
  }

  const summary = await queryMandiSummary({
    crop,
    district: district || undefined,
    mandi: mandi || undefined,
  });

  let points = summary.records;
  if (points.length > 0 && summary.latest_date) {
    const latestMs = new Date(`${summary.latest_date}T00:00:00.000Z`).getTime();
    const cutoffMs = latestMs - days * 24 * 60 * 60 * 1000;
    points = points.filter((p) => new Date(`${p.price_date}T00:00:00.000Z`).getTime() >= cutoffMs);
  }

  return NextResponse.json({
    success: points.length > 0,
    crop: summary.crop,
    district: summary.district,
    mandi_name: summary.mandi_name,
    days_requested: days,
    price_unit: summary.price_unit,
    points: points.map((p) => ({
      date: p.price_date,
      crop: p.crop,
      district: p.district,
      mandi_name: p.mandi_name,
      min_price: p.min_price,
      max_price: p.max_price,
      modal_price: p.modal_price,
      modal_price_per_kg: p.modal_price_per_kg,
      price_unit: p.price_unit,
      source: p.source,
    })),
    has_insufficient_history: points.length < 2,
    freshness: summary.freshness,
  });
}
