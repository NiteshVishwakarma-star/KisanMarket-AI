import { NextRequest, NextResponse } from "next/server";
import { buildPredictionResponse } from "@/lib/mandi/mandiRepository";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const crop = sp.get("crop") || "Tomato";
  const district = sp.get("district") || "Pune";
  const mandi = sp.get("mandi") || undefined;
  const daysAhead = Number(sp.get("days_ahead") || sp.get("horizon_days") || "3");

  const payload = await buildPredictionResponse({
    crop,
    district,
    mandi,
    horizonDays: Number.isFinite(daysAhead) ? daysAhead : 3,
  });

  return NextResponse.json(payload, { status: 200 });
}
