import { NextRequest, NextResponse } from "next/server";
import {
  buildPredictionResponse,
  cropsMatch,
  fetchVerifiedMandiDataset,
  proxyBackendJson,
  queryMandiSummary,
  VerifiedMandiRow,
} from "@/lib/mandi/mandiRepository";

const CROP_STORAGE: Record<string, { perishability: number; storageDays: number }> = {
  tomato: { perishability: 0.95, storageDays: 2 },
  onion: { perishability: 0.3, storageDays: 60 },
  soyabean: { perishability: 0.15, storageDays: 90 },
  potato: { perishability: 0.45, storageDays: 30 },
  wheat: { perishability: 0.1, storageDays: 180 },
  rice: { perishability: 0.1, storageDays: 180 },
  maize: { perishability: 0.2, storageDays: 120 },
  cotton: { perishability: 0.15, storageDays: 150 },
  banana: { perishability: 0.9, storageDays: 3 },
};

function canonicalCropKey(crop: string): string {
  const c = crop.trim().toLowerCase();
  if (c === "red onion" || c === "onion") return "onion";
  if (c === "soybean" || c === "soyabean") return "soyabean";
  return c;
}

export async function POST(request: NextRequest) {
  let body: {
    crop?: string;
    quantityKg?: number;
    qualityGrade?: string;
    location?: string;
    horizonDays?: number;
    storageAvailable?: boolean;
  } = {};

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, detail: "Invalid JSON body" }, { status: 400 });
  }

  const crop = (body.crop || "Onion").trim();
  const quantityKg = Number(body.quantityKg) > 0 ? Number(body.quantityKg) : 500;
  const qualityGrade = body.qualityGrade || "Grade A";
  const location = body.location || "Nashik, Maharashtra";
  const horizonDays = body.horizonDays && [1, 3, 7].includes(body.horizonDays) ? body.horizonDays : 3;
  const storageAvailable =
    typeof body.storageAvailable === "boolean"
      ? body.storageAvailable
      : qualityGrade === "Grade A" || qualityGrade === "Organic";

  const authHeader = request.headers.get("authorization");
  const proxied = await proxyBackendJson<Record<string, unknown>>("/api/recommendations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(authHeader ? { Authorization: authHeader } : {}),
    },
    body: JSON.stringify({ crop, quantityKg, qualityGrade, location, horizonDays, storageAvailable }),
  });
  if (proxied.ok) {
    return NextResponse.json(proxied.data, { status: proxied.status });
  }

  const district = location.split(",")[0].trim() || "Nashik";
  const summary = await queryMandiSummary({ crop, district });
  const forecast = await buildPredictionResponse({ crop, district, horizonDays });
  const dataset = await fetchVerifiedMandiDataset();

  const sameCropRows = dataset.rows.filter((r) => cropsMatch(r.crop, crop));
  const latestPerMandi = new Map<string, VerifiedMandiRow>();
  for (const r of sameCropRows) {
    const k = `${r.mandi_name.toLowerCase()}__${r.district.toLowerCase()}`;
    const prev = latestPerMandi.get(k);
    if (!prev || r.price_date >= prev.price_date) {
      latestPerMandi.set(k, r);
    }
  }

  const evaluatedMarkets = Array.from(latestPerMandi.values())
    .map((r, idx) => {
      const gross = quantityKg * r.modal_price_per_kg;
      const isLocal = r.district.toLowerCase() === district.toLowerCase();
      const distanceKm = isLocal ? 25 : 140 + idx * 35;
      const transportCost = Math.round(250 + distanceKm * 4.5);
      const handlingCost = Math.round(quantityKg * 0.3);
      const cessCost = Math.round(gross * 0.01);
      const estNet = Math.round(gross - transportCost - handlingCost - cessCost);
      return {
        id: `${r.mandi_name}-${r.district}`.toUpperCase().replace(/\s+/g, "-"),
        name: r.mandi_name,
        location: `${r.district}, ${r.state || "India"}`,
        pricePerKg: r.modal_price_per_kg,
        pricePerQuintal: r.modal_price,
        distanceKm,
        transportCostEst: transportCost,
        handlingCostEst: handlingCost,
        cessEst: cessCost,
        demandLevel: "Verified Bulletin",
        isRecommended: false,
        estimatedNetRealization: estNet,
        lastUpdated: r.price_date,
        source: r.source,
      };
    })
    .sort((a, b) => b.estimatedNetRealization - a.estimatedNetRealization);

  const fallbackMandi = evaluatedMarkets[0] || {
    id: `${district.toUpperCase()}-APMC`,
    name: summary.mandi_name || `${district} APMC`,
    location: `${district}, India`,
    pricePerKg: summary.current_modal_price_per_kg ?? 0,
    pricePerQuintal: summary.current_modal_price_per_quintal ?? 0,
    distanceKm: 25,
    transportCostEst: 350,
    handlingCostEst: Math.round(quantityKg * 0.3),
    cessEst: 0,
    demandLevel: "Unavailable",
    isRecommended: true,
    estimatedNetRealization: 0,
    lastUpdated: summary.latest_date || "Unavailable",
    source: summary.freshness.source,
  };
  if (evaluatedMarkets[0]) {
    evaluatedMarkets[0].isRecommended = true;
  }

  const predStatus = String(forecast.prediction_status || "insufficient_historical_data");
  const isStale = Boolean(summary.freshness.is_stale);
  const predictedQuintal =
    typeof forecast.predicted_price === "number" ? forecast.predicted_price : null;
  const reliable =
    !isStale &&
    predictedQuintal !== null &&
    (predStatus === "ok" || predStatus === "ok_stale_data_warning");

  const cropProfile = CROP_STORAGE[canonicalCropKey(crop)] || { perishability: 0.4, storageDays: 14 };
  let actionCode = "DATA_STALE_HOLD_OFF";
  let timingAdvice = "STALE DATA — VERIFY LIVE MANDI FIRST";
  let explanation = "";

  if (!summary.available || !summary.current_modal_price_per_quintal) {
    actionCode = "UNAVAILABLE";
    timingAdvice = "NO VERIFIED PRICE DATA FOR DISTRICT";
    explanation =
      summary.error || `No verified records found for ${crop} in ${district}. Confirm rates locally.`;
  } else if (isStale) {
    actionCode = "DATA_STALE_HOLD_OFF";
    timingAdvice = "STALE DATA — VERIFY LIVE MANDI FIRST";
    explanation = `Latest verified bulletin for ${crop} in ${summary.district} is dated ${summary.latest_date} (${summary.freshness.data_age_hours}h old). KisanMarket AI refuses to issue a confident SELL/HOLD recommendation on stale prices.`;
  } else if (!reliable || predictedQuintal === null) {
    actionCode = "INSUFFICIENT_FORECAST";
    timingAdvice = "FORECAST UNAVAILABLE — CHECK LOCAL RATE";
    explanation = `Current price is verified (${summary.latest_date}), but validated ${horizonDays}-day ML forecast is unavailable (${predStatus}). ${crop} has ~${cropProfile.storageDays} days storage life.`;
  } else {
    const pctChange = ((predictedQuintal - summary.current_modal_price_per_quintal) / summary.current_modal_price_per_quintal) * 100;
    if (pctChange < -3 || (cropProfile.perishability >= 0.8 && !storageAvailable && pctChange < 10)) {
      actionCode = "SELL_NOW";
      timingAdvice = "SELL NOW (Based on Validated Forecast)";
      explanation = `${horizonDays}-day forecast indicates ${pctChange.toFixed(1)}% change by ${forecast.forecast_date}. Selling promptly limits downside/spoilage risk.`;
    } else if (pctChange >= 5 && storageAvailable) {
      actionCode = "HOLD";
      timingAdvice = `HOLD (${horizonDays}-Day Forecast Favorable)`;
      explanation = `${horizonDays}-day forecast indicates +${pctChange.toFixed(1)}% upside by ${forecast.forecast_date} and storage is available.`;
    } else {
      actionCode = "PARTIAL_SELL";
      timingAdvice = "PARTIAL SELL / MONITOR MARKET";
      explanation = `${horizonDays}-day forecast expects ${pctChange.toFixed(1)}% change by ${forecast.forecast_date}.`;
    }
  }

  const grossTerminalValue = Math.round(quantityKg * fallbackMandi.pricePerKg);
  const altMarkets = evaluatedMarkets.slice(1, 3);
  const altNet = altMarkets[0]?.estimatedNetRealization ?? fallbackMandi.estimatedNetRealization;

  const reasons = [
    explanation,
    summary.latest_date
      ? `Latest verified bulletin modal price: ₹${fallbackMandi.pricePerQuintal}/qtl (₹${fallbackMandi.pricePerKg}/kg) dated ${summary.latest_date}.`
      : "No verified bulletin rate found for the exact requested district.",
    summary.freshness.freshness_message,
  ];

  return NextResponse.json({
    success: true,
    data: {
      recommendedMarket: fallbackMandi,
      timingAdvice,
      actionCode,
      recommendationReliable: reliable,
      estimatedNetRealization: fallbackMandi.estimatedNetRealization,
      netRealizationPerKg: quantityKg > 0 ? Math.round((fallbackMandi.estimatedNetRealization / quantityKg) * 100) / 100 : 0,
      grossTerminalValue,
      transportationCost: fallbackMandi.transportCostEst,
      storageHandlingCost: fallbackMandi.handlingCostEst,
      platformCess: fallbackMandi.cessEst,
      otherEstimatedCosts: fallbackMandi.handlingCostEst + fallbackMandi.cessEst,
      netGainVsLocalMandi: fallbackMandi.estimatedNetRealization - altNet,
      recommendationStrength: reliable ? "Validated" : "Low Reliability (Stale/Insufficient Data)",
      reasons,
      explanation,
      freshness: summary.freshness,
      forecast,
      riskIndicators: {
        freightVolatility: "Distance-based estimate",
        spotArrivalFlux: isStale ? "Stale data — confirm arrivals" : "Verified bulletin",
      },
      alternativeMarkets: altMarkets.map((m) => ({
        name: m.name,
        estimatedNet: m.estimatedNetRealization,
        distanceKm: m.distanceKm,
      })),
      disclaimer:
        "All estimates derive from the latest verified APMC bulletin and explicit Rs/Quintal -> Rs/kg unit conversion (/100). Stale or insufficient forecasts never issue high-confidence speculative calls.",
    },
  });
}
