import { NextRequest, NextResponse } from "next/server";
import { buildPredictionResponse } from "@/lib/mandi/mandiRepository";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const crop = sp.get("crop") || "Onion";
  const district = sp.get("district") || "Nashik";
  const mandi = sp.get("mandi") || undefined;

  const [p1, p3, p7] = await Promise.all([
    buildPredictionResponse({ crop, district, mandi, horizonDays: 1 }),
    buildPredictionResponse({ crop, district, mandi, horizonDays: 3 }),
    buildPredictionResponse({ crop, district, mandi, horizonDays: 7 }),
  ]);

  return NextResponse.json({
    success: true,
    data: {
      crop: p3.crop,
      district: p3.district,
      mandiName: p3.mandi || district,
      priceUnit: p3.price_unit,
      currentPricePerQuintal: p3.current_price,
      currentPricePerKg: p3.current_price_per_kg,
      currentPriceDate: p3.current_price_date,
      horizons: {
        day1: p1,
        day3: p3,
        day7: p7,
      },
      predictedPrice3DaysPerKg: p3.predicted_price_per_kg ?? null,
      predictedPrice7DaysPerKg: p7.predicted_price_per_kg ?? null,
      trendDirection: p3.forecast_trend || "Unavailable",
      predictionStatus: p3.prediction_status,
      statusMessage: p3.status_message,
      dataSource: p3.data_source,
      dataIsStale: p3.data_is_stale,
      dataAgeHours: p3.data_age_hours,
      modelName: p3.model_name,
      modelVersion: p3.model_version,
      modelTrainedAt: p3.model_trained_at,
      validationMetrics: p3.validation_metrics,
    },
  });
}
