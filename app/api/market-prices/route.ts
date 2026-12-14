import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/security/rateLimit";
import { getCachedValue, setCachedValue } from "@/lib/cache/serverCache";
import { logApiEvent, sanitizeText, toPublicError } from "@/lib/security/sanitize";
import { evaluateMandiFreshness, normalizeIsoDate } from "@/lib/mandi/freshness";
import {
  cropsMatch,
  fetchVerifiedMandiDataset,
  VerifiedMandiRow,
} from "@/lib/mandi/mandiRepository";
import { MandiCategory, MandiRecord } from "@/lib/mandi/referenceDataset";

const MARKET_CACHE_TTL_MS = 30 * 60 * 1000;
const DEFAULT_DATA_GOV_RESOURCE = "9ef84268-d588-465a-a308-a864a43d0070";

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

interface DataGovRecordRaw {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
  variety?: string;
  grade?: string;
  arrival_date?: string;
  min_price?: string | number;
  max_price?: string | number;
  modal_price?: string | number;
}

async function fetchDataGovWithRetry(url: string, maxRetries = 2): Promise<{ records: DataGovRecordRaw[] }> {
  let lastError: Error = new Error("Agmarknet request failed");
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(12000), cache: "no-store" });
      if (res.status === 429) {
        const retrySec = Number(res.headers.get("Retry-After") || "2");
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, Math.min(retrySec, 4) * 1000));
          continue;
        }
        throw new Error("Agmarknet API rate limited (HTTP 429)");
      }
      if (!res.ok) {
        throw new Error(`Agmarknet API status ${res.status}`);
      }
      const json = (await res.json()) as { records?: DataGovRecordRaw[] };
      return { records: Array.isArray(json.records) ? json.records : [] };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error("Network failure");
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

function toMandiRecord(r: VerifiedMandiRow, idx: number): MandiRecord {
  return {
    id: `db-${idx}-${r.crop.toLowerCase().replace(/\s+/g, "-")}-${r.price_date}`,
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

  const dataGovKey = process.env.DATA_GOV_API_KEY?.trim();
  const resourceId = process.env.DATA_GOV_MANDI_RESOURCE_ID?.trim() || DEFAULT_DATA_GOV_RESOURCE;
  const cacheKey = `agmarknet:${state.toLowerCase()}:${commodity.toLowerCase()}`;

  const dataset = await fetchVerifiedMandiDataset();
  const dbRowsAsRecords: MandiRecord[] = [];
  const latestPair = new Map<string, VerifiedMandiRow>();
  for (const r of dataset.rows) {
    const pairKey = `${r.mandi_name.toLowerCase()}__${r.crop.toLowerCase()}__${r.variety.toLowerCase()}`;
    const prev = latestPair.get(pairKey);
    if (!prev || r.price_date >= prev.price_date) {
      latestPair.set(pairKey, r);
    }
  }
  Array.from(latestPair.values())
    .sort((a, b) => b.price_date.localeCompare(a.price_date))
    .forEach((r, idx) => dbRowsAsRecords.push(toMandiRecord(r, idx)));

  let baseRecords: MandiRecord[] = dbRowsAsRecords;
  let sourceType: "live_agmarknet" | "cached_agmarknet" | "historical_db" = "historical_db";
  let sourceLabel = "Supabase / Repository Verified Historical Records";
  let fetchedAt: string | null = dataset.lastSuccessfulFetch;
  let lastSuccessfulFetch: string | null = dataset.lastSuccessfulFetch;
  let warning: string | undefined;

  if (dataGovKey) {
    const cached = forceRefresh
      ? { hit: false, isStale: false, value: null, cachedAt: null, source: null }
      : getCachedValue<MandiRecord[]>(cacheKey, false);

    if (cached.hit && cached.value) {
      baseRecords = cached.value;
      sourceType = "cached_agmarknet";
      sourceLabel = "Government of India Open Data (Agmarknet API — Server Cached)";
      fetchedAt = new Date(cached.cachedAt!).toISOString();
    } else {
      try {
        const params = new URLSearchParams({
          "api-key": dataGovKey,
          format: "json",
          limit: "200",
        });
        if (state) params.set("filters[state]", state);
        if (commodity) params.set("filters[commodity]", commodity);
        if (district) params.set("filters[district]", district);

        const upstreamUrl = `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?${params.toString()}`;
        const json = await fetchDataGovWithRetry(upstreamUrl, 2);
        const nowIso = new Date().toISOString();

        const normalized: MandiRecord[] = [];
        const dedupKeys = new Set<string>();
        json.records.forEach((r, idx) => {
          const modal = Number(r.modal_price);
          const dateIso = normalizeIsoDate(r.arrival_date);
          if (!Number.isFinite(modal) || modal <= 0 || !dateIso || !r.commodity) return;
          const minP = Number(r.min_price);
          const maxP = Number(r.max_price);
          const com = sanitizeText(r.commodity, 80);
          const st = sanitizeText(r.state, 60) || "India";
          const dist = sanitizeText(r.district, 60) || "Unknown District";
          const mkt = sanitizeText(r.market, 80) || "APMC Mandi";
          const varName = sanitizeText(r.variety, 60) || "General";
          const grd = sanitizeText(r.grade, 40) || "FAQ";
          const dedup = `${dateIso}::${st}::${dist}::${mkt}::${com}::${varName}::${grd}`.toLowerCase();
          if (dedupKeys.has(dedup)) return;
          dedupKeys.add(dedup);

          normalized.push({
            id: `live-${idx}-${com.toLowerCase().replace(/\s+/g, "-")}-${dateIso}`,
            commodity: com,
            category: classifyCommodityCategory(com),
            variety: varName,
            grade: grd,
            state: st,
            district: dist,
            market: mkt,
            minPrice: Number.isFinite(minP) && minP > 0 ? Math.round(minP) : Math.round(modal),
            maxPrice: Number.isFinite(maxP) && maxP > 0 ? Math.round(maxP) : Math.round(modal),
            modalPrice: Math.round(modal),
            arrivalDate: dateIso,
            unit: "Rs/Quintal",
            source: "Agmarknet (data.gov.in)",
          });
        });

        if (normalized.length > 0) {
          const saved = setCachedValue(cacheKey, normalized, MARKET_CACHE_TTL_MS, "Agmarknet (data.gov.in)");
          baseRecords = normalized;
          sourceType = "live_agmarknet";
          sourceLabel = "Government of India Open Data (Agmarknet Official API)";
          fetchedAt = nowIso;
          lastSuccessfulFetch = new Date(saved.cachedAt).toISOString();
        } else {
          warning = "No matching live records returned by data.gov.in; retaining verified historical records.";
        }
      } catch (error) {
        logApiEvent("warn", "/api/market-prices", "Live Agmarknet fetch failed", {
          error: toPublicError(error, "agmarknet_failed"),
        });
        const stale = getCachedValue<MandiRecord[]>(cacheKey, true);
        if (stale.hit && stale.value) {
          baseRecords = stale.value;
          sourceType = "cached_agmarknet";
          sourceLabel = "Government of India Open Data (Last Known Good Cache)";
          fetchedAt = new Date(stale.cachedAt!).toISOString();
          warning = "Live Agmarknet API unreachable; serving last-known-good cached market data.";
        } else {
          warning = "Live Agmarknet API temporarily unavailable; displaying verified historical dataset.";
        }
      }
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
  const allCropHistory = dataset.rows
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
        isLiveApiConfigured: Boolean(dataGovKey),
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
