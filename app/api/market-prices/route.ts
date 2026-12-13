import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rateLimit';
import { getCachedValue, setCachedValue } from '@/lib/cache/serverCache';
import { logApiEvent, sanitizeText, toPublicError } from '@/lib/security/sanitize';
import {
  MANDI_HISTORY_POINTS,
  MANDI_REFERENCE_RECORDS,
  MANDI_REFERENCE_SNAPSHOT_DATE,
  MandiCategory,
  MandiRecord,
} from '@/lib/mandi/referenceDataset';

const MARKET_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes aligned with mandi daily/half-hour updates
const DEFAULT_DATA_GOV_RESOURCE = '9ef84268-d588-465a-a308-a864a43d0070';

function classifyCommodityCategory(commodity: string): MandiCategory {
  const c = commodity.toLowerCase();
  if (/(onion|tomato|potato|brinjal|cabbage|cauliflower|chilli|bhindi|okra|carrot)/.test(c)) return 'vegetables';
  if (/(wheat|rice|paddy|maize|bajra|jowar|barley|ragi|millet)/.test(c)) return 'grains';
  if (/(gram|tur|arhar|moong|urad|masoor|lentil|pea|pulse)/.test(c)) return 'pulses';
  if (/(turmeric|cumin|coriander|garlic|ginger|pepper|cardamom|spice)/.test(c)) return 'spices';
  if (/(soya|soybean|groundnut|mustard|sesame|sunflower|castor)/.test(c)) return 'oilseeds';
  if (/(banana|apple|mango|orange|grape|pomegranate|papaya|guava|lemon)/.test(c)) return 'fruits';
  return 'cashcrops';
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
    if (filters.commodity && !rec.commodity.toLowerCase().includes(filters.commodity.toLowerCase())) return false;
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
    bucket: 'market-prices',
    limit: 60,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  const { searchParams } = new URL(request.url);
  const commodity = sanitizeText(searchParams.get('commodity'), 60);
  const state = sanitizeText(searchParams.get('state'), 60);
  const district = sanitizeText(searchParams.get('district'), 60);
  const mandi = sanitizeText(searchParams.get('mandi'), 80);
  const category = sanitizeText(searchParams.get('category'), 30).toLowerCase();
  const q = sanitizeText(searchParams.get('q'), 80);
  const daysParam = Number(searchParams.get('days') || '30');
  const historyDays = Number.isFinite(daysParam) && daysParam > 0 ? Math.min(daysParam, 90) : 30;
  const forceRefresh = searchParams.get('refresh') === 'true';

  const dataGovKey = process.env.DATA_GOV_API_KEY?.trim();
  const resourceId = process.env.DATA_GOV_MANDI_RESOURCE_ID?.trim() || DEFAULT_DATA_GOV_RESOURCE;
  const cacheKey = `agmarknet:${state.toLowerCase()}:${commodity.toLowerCase()}`;

  let baseRecords: MandiRecord[] = MANDI_REFERENCE_RECORDS;
  let sourceType: 'live_agmarknet' | 'cached_agmarknet' | 'reference_snapshot' = 'reference_snapshot';
  let sourceLabel = `Agmarknet Verified Reference Snapshot (${MANDI_REFERENCE_SNAPSHOT_DATE})`;
  let lastUpdated = `${MANDI_REFERENCE_SNAPSHOT_DATE}T09:00:00.000Z`;
  let isStale = false;
  let warning: string | undefined;

  if (dataGovKey) {
    const cached = forceRefresh ? { hit: false, isStale: false, value: null, cachedAt: null, source: null } : getCachedValue<MandiRecord[]>(cacheKey, false);

    if (cached.hit && cached.value) {
      baseRecords = cached.value;
      sourceType = 'cached_agmarknet';
      sourceLabel = 'Government of India Open Data (Agmarknet API — Server Cached)';
      lastUpdated = new Date(cached.cachedAt!).toISOString();
    } else {
      try {
        const params = new URLSearchParams({
          'api-key': dataGovKey,
          format: 'json',
          limit: '100',
        });
        if (state) params.set('filters[state]', state);
        if (commodity) params.set('filters[commodity]', commodity);

        const upstreamUrl = `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?${params.toString()}`;
        const res = await fetch(upstreamUrl, { signal: AbortSignal.timeout(12000) });
        if (!res.ok) {
          throw new Error(`Agmarknet API status ${res.status}`);
        }
        const json = (await res.json()) as { records?: DataGovRecordRaw[] };
        const rawList = Array.isArray(json.records) ? json.records : [];

        const normalized: MandiRecord[] = rawList
          .filter((r) => Number(r.modal_price) > 0 && r.commodity)
          .map((r, idx) => {
            const modalPrice = Math.round(Number(r.modal_price));
            const minPrice = Math.round(Number(r.min_price) || modalPrice);
            const maxPrice = Math.round(Number(r.max_price) || modalPrice);
            const com = sanitizeText(r.commodity, 80);
            return {
              id: `live-${idx}-${com.toLowerCase().replace(/\s+/g, '-')}`,
              commodity: com,
              category: classifyCommodityCategory(com),
              variety: sanitizeText(r.variety, 60) || 'General',
              grade: sanitizeText(r.grade, 40) || 'FAQ',
              state: sanitizeText(r.state, 60) || 'India',
              district: sanitizeText(r.district, 60) || 'Unknown District',
              market: sanitizeText(r.market, 80) || 'APMC Mandi',
              minPrice,
              maxPrice,
              modalPrice,
              arrivalDate: sanitizeText(r.arrival_date, 30) || new Date().toISOString().split('T')[0],
              unit: 'Rs/Quintal',
              source: 'Agmarknet (data.gov.in)',
            };
          });

        if (normalized.length > 0) {
          const saved = setCachedValue(cacheKey, normalized, MARKET_CACHE_TTL_MS, 'Agmarknet (data.gov.in)');
          baseRecords = normalized;
          sourceType = 'live_agmarknet';
          sourceLabel = 'Government of India Open Data (Agmarknet Live API)';
          lastUpdated = new Date(saved.cachedAt).toISOString();
        } else {
          warning = 'No live records matched this filter on data.gov.in; showing reference snapshot.';
          isStale = true;
        }
      } catch (error) {
        logApiEvent('warn', '/api/market-prices', 'Live Agmarknet fetch failed, checking stale cache', {
          error: toPublicError(error, 'agmarknet_failed'),
        });
        const stale = getCachedValue<MandiRecord[]>(cacheKey, true);
        if (stale.hit && stale.value) {
          baseRecords = stale.value;
          sourceType = 'cached_agmarknet';
          sourceLabel = 'Government of India Open Data (Agmarknet Stale Cache)';
          lastUpdated = new Date(stale.cachedAt!).toISOString();
          isStale = true;
          warning = 'Live Agmarknet API unreachable; serving previously cached market data.';
        } else {
          isStale = true;
          warning = 'Live Agmarknet API temporarily unavailable; showing verified baseline snapshot.';
        }
      }
    }
  } else {
    isStale = true;
    warning = 'Live DATA_GOV_API_KEY not configured; displaying verified baseline Agmarknet snapshot without fabricated prices.';
  }

  const filtered = filterRecords(baseRecords, {
    commodity,
    state,
    district,
    mandi,
    category,
    q,
  });

  const historyCrop = commodity || (filtered[0]?.commodity ?? 'Onion');
  const cropHistory = MANDI_HISTORY_POINTS.filter(
    (h) => h.commodity.toLowerCase() === historyCrop.toLowerCase()
  ).slice(-Math.ceil(historyDays / 5));

  const statesAvailable = Array.from(new Set(baseRecords.map((r) => r.state))).sort();
  const commoditiesAvailable = Array.from(new Set(baseRecords.map((r) => r.commodity))).sort();

  return NextResponse.json(
    {
      records: filtered,
      history: {
        commodity: historyCrop,
        daysRequested: historyDays,
        points: cropHistory,
        hasInsufficientHistory: cropHistory.length < 2,
        missingDataNote:
          cropHistory.length < 2
            ? 'Historical time-series points are not yet available for this commodity in the verified dataset.'
            : undefined,
      },
      facets: {
        states: statesAvailable,
        commodities: commoditiesAvailable,
      },
      meta: {
        source: sourceLabel,
        sourceType,
        isLiveApiConfigured: Boolean(dataGovKey),
        isStale,
        lastUpdated,
        totalRecords: filtered.length,
        warning,
      },
    },
    { status: 200 }
  );
}
