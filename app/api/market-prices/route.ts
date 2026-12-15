import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/security/rateLimit";
import { sanitizeText } from "@/lib/security/sanitize";
import { evaluateMandiFreshness } from "@/lib/mandi/freshness";
import { fetchLiveAgmarknetRecords, getDataGovConfig } from "@/lib/mandi/dataGovClient";
import {
  cropsMatch,
  fetchVerifiedMandiDataset,
  toDataGovCommodityName,
  VerifiedMandiRow,
} from "@/lib/mandi/mandiRepository";
import { MandiCategory, MandiRecord } from "@/lib/mandi/referenceDataset";

function classifyCommodityCategory(commodity: string): MandiCategory {
  const c = commodity.toLowerCase();
  if (/(onion|tomato|potato|brinjal|cabbage|cauliflower|chilli|bhindi|okra|carrot)/.test(c)) return "vegetables";
  if (/(wheat|rice|paddy|maize|bajra|jowar|barley|ragi|millet)/.test(c)) return "grains";
  if (/(gram|tur|arhar|moong|urad|masoor|lentil|pea|pulse)/.test(c)) return "pulses";
  if (/(turmeric|cumin|coriander|garlic|ginger|pepper|cardamom|spice)/.test(c)) return "spices";
  if (/(soya|soybean|groundnut|mustard|sesame|sunflower|castor)/.test(c)) return "oilseeds";
  if (/(banana|apple|mango|orange|grape|pomegranate|papaya|guava|lemon)/.test(c)) return "fruits";
  return "cashcrops";
}

function toMandiRecord(r: VerifiedMandiRow, idx: number, prefix: string): MandiRecord {
  return {
    id: `${prefix}-${idx}-${r.crop.toLowerCase().replace(/\s+/g, "-")}-${r.price_date}`,
    commodity: r.crop,
    category: classifyCommodityCategory(r.crop),
    variety: r.variety,
    grade: r.grade,
    state: r.state || "India",
    district: r.district,
    market: r.mandi_name,
    minPrice: r.min_price ?? r.modal_price,
    maxPrice: r.max_price ?? r.modal_price,
    modalPrice: r.modal_price,
    arrivalDate: r.price_date,
    unit: r.price_unit || "Rs/Quintal",
    source: r.source,
  };
}

function filterRecords(
  records: MandiRecord[],
  filters: {
    commodity: string;
    state: string;
    district: string;
    mandi: string;
    category: string;
    q: string;
  }
): MandiRecord[] {
  return records.filter((rec) => {
    if (filters.category && rec.category !== filters.category) return false;
    if (filters.state && !rec.state.toLowerCase().includes(filters.state.toLowerCase())) return false;
    if (filters.district && !rec.district.toLowerCase().includes(filters.district.toLowerCase())) return false;
    if (filters.mandi && !rec.market.toLowerCase().includes(filters.mandi.toLowerCase())) return false;
    if (filters.commodity && !cropsMatch(rec.commodity, filters.commodity)) return false;
    if (filters.q) {
      const qLower = filters.q.toLowerCase();
      const hay = `${rec.commodity} ${rec.variety} ${rec.market} ${rec.district} ${rec.state}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const rateLimit = checkRateLimit(request, {
    bucket: "market-prices",
    limit: 60,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  const { searchParams } = new URL(request.url);
  const commodity = sanitizeText(searchParams.get("commodity"), 60);
  const state = sanitizeText(searchParams.get("state"), 60);
  const district = sanitizeText(searchParams.get("district"), 60);
  const mandi = sanitizeText(searchParams.get("mandi"), 80);
  const category = sanitizeText(searchParams.get("category"), 30).toLowerCase();
  const q = sanitizeText(searchParams.get("q"), 80);
  const daysParam = Number(searchParams.get("days") || "30");
  const historyDays = Number.isFinite(daysParam) && daysParam > 0 ? Math.min(daysParam, 365) : 30;
  const forceRefresh = searchParams.get("refresh") === "true";

  const { configured } = getDataGovConfig();
  const historicalDataset = await fetchVerifiedMandiDataset({ skipLive: true });

  const dbRowsAsRecords: MandiRecord[] = [];
  const latestPair = new Map<string, VerifiedMandiRow>();
  for (const r of historicalDataset.rows) {
    const pairKey = `${r.mandi_name.toLowerCase()}__${r.crop.toLowerCase()}__${r.variety.toLowerCase()}`;
    const prev = latestPair.get(pairKey);
    if (!prev || r.price_date >= prev.price_date) {
      latestPair.set(pairKey, r);
    }
  }
  Array.from(latestPair.values())
    .sort((a, b) => b.price_date.localeCompare(a.price_date))
    .forEach((r, idx) => dbRowsAsRecords.push(toMandiRecord(r, idx, "db")));

  let baseRecords: MandiRecord[] = dbRowsAsRecords;
  let liveRows: VerifiedMandiRow[] = [];
  let sourceType: "live_agmarknet" | "cached_agmarknet" | "historical_db" = "historical_db";
  let sourceLabel = "Verified Historical APMC Records (backend/mandi_data.csv & Snapshot)";
  let fetchedAt: string | null = historicalDataset.lastSuccessfulFetch;
  let lastSuccessfulFetch: string | null = historicalDataset.lastSuccessfulFetch;
  let upstreamStatus: number | null = null;
  let upstreamDiagnostic: string | null = null;
  let warning: string | undefined;

  if (configured) {
    const liveResult = await fetchLiveAgmarknetRecords({
      state,
      commodity: toDataGovCommodityName(commodity),
      district,
      forceRefresh,
    });
    upstreamStatus = liveResult.httpStatus;
    upstreamDiagnostic = liveResult.diagnostic;

    if (liveResult.ok && liveResult.records.length > 0) {
      liveRows = liveResult.records;
      baseRecords = liveResult.records.map((r, idx) => toMandiRecord(r, idx, "live"));
      sourceType = liveResult.sourceType === "cached_agmarknet" ? "cached_agmarknet" : "live_agmarknet";
      sourceLabel =
        sourceType === "cached_agmarknet"
          ? "Government of India Open Data (Agmarknet API — Server Cached)"
          : "Government of India Open Data (Agmarknet Official API)";
      fetchedAt = liveResult.fetchedAt;
      lastSuccessfulFetch = liveResult.lastSuccessfulFetch;
    } else {
      warning =
        liveResult.httpStatus === 403
          ? "Agmarknet API authorization failed (HTTP 403); displaying verified historical APMC dataset."
          : liveResult.diagnostic && liveResult.diagnostic.includes("0 matching records")
            ? "No live Agmarknet records matched this query; displaying verified historical APMC dataset."
            : "Live Agmarknet API temporarily unavailable; displaying verified historical dataset.";
    }
  } else {
    warning = "Live DATA_GOV_API_KEY is not configured; displaying verified historical APMC dataset.";
  }

  const filtered = filterRecords(baseRecords, { commodity, state, district, mandi, category, q });

  const latestRecord = [...filtered].sort((a, b) => b.arrivalDate.localeCompare(a.arrivalDate))[0];
  const freshness = evaluateMandiFreshness({
    source: latestRecord?.source || sourceLabel,
    latest_data_date: latestRecord?.arrivalDate || null,
    last_successful_fetch: lastSuccessfulFetch,
    fetched_at: fetchedAt,
    mandi_name: latestRecord?.market || null,
    crop: latestRecord?.commodity || (commodity || null),
    district: latestRecord?.district || (district || null),
    price_unit: latestRecord?.unit || "Rs/Quintal",
  });

  const historyCrop = commodity || filtered[0]?.commodity || "Onion";
  const combinedHistoryPool = [...historicalDataset.rows, ...liveRows];
  const allCropHistory = combinedHistoryPool
    .filter((h) => cropsMatch(h.crop, historyCrop) && (!district || h.district.toLowerCase() === district.toLowerCase()))
    .sort((a, b) => a.price_date.localeCompare(b.price_date));

  let cropHistory = allCropHistory;
  if (allCropHistory.length > 0) {
    const latestHistMs = new Date(`${allCropHistory[allCropHistory.length - 1].price_date}T00:00:00.000Z`).getTime();
    const cutoffMs = latestHistMs - historyDays * 24 * 60 * 60 * 1000;
    cropHistory = allCropHistory.filter(
      (h) => new Date(`${h.price_date}T00:00:00.000Z`).getTime() >= cutoffMs
    );
  }

  const statesAvailable = Array.from(new Set(baseRecords.map((r) => r.state))).sort();
  const commoditiesAvailable = Array.from(new Set(baseRecords.map((r) => r.commodity))).sort();

  return NextResponse.json(
    {
      records: filtered,
      history: {
        commodity: historyCrop,
        daysRequested: historyDays,
        priceUnit: "Rs/Quintal",
        points: cropHistory.map((h) => ({
          date: h.price_date,
          commodity: h.crop,
          market: h.mandi_name,
          district: h.district,
          modalPrice: h.modal_price,
          minPrice: h.min_price ?? h.modal_price,
          maxPrice: h.max_price ?? h.modal_price,
        })),
        hasInsufficientHistory: cropHistory.length < 2,
        missingDataNote:
          cropHistory.length < 2
            ? "Fewer than 2 verified chronological observations exist for this filter in the dataset."
            : undefined,
      },
      facets: {
        states: statesAvailable,
        commodities: commoditiesAvailable,
      },
      freshness,
      meta: {
        source: freshness.source,
        sourceType,
        isLiveApiConfigured: configured,
        upstreamStatus,
        upstreamDiagnostic,
        isStale: freshness.is_stale,
        latestDataDate: freshness.latest_data_date,
        lastSuccessfulFetch: freshness.last_successful_fetch,
        fetchedAt: freshness.fetched_at,
        dataAgeHours: freshness.data_age_hours,
        priceUnit: freshness.price_unit,
        lastUpdated: freshness.latest_data_date,
        totalRecords: filtered.length,
        warning: warning || (freshness.is_stale ? freshness.freshness_message : undefined),
      },
    },
    { status: 200 }
  );
}
