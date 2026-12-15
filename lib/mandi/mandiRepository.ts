import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseServerEnv } from "@/lib/supabase-server";
import { evaluateMandiFreshness, MandiFreshnessReport, normalizeIsoDate } from "@/lib/mandi/freshness";
import { fetchLiveAgmarknetRecords, LiveAgmarknetFetchResult } from "@/lib/mandi/dataGovClient";
import { MANDI_HISTORY_POINTS, MANDI_REFERENCE_RECORDS } from "@/lib/mandi/referenceDataset";

export interface VerifiedMandiRow {
  price_date: string;
  state: string;
  district: string;
  mandi_name: string;
  crop: string;
  variety: string;
  grade: string;
  min_price: number | null;
  max_price: number | null;
  modal_price: number;
  modal_price_per_kg: number;
  arrival_quantity: number | null;
  price_unit: string;
  latitude: number | null;
  longitude: number | null;
  source: string;
  fetched_at: string;
}

export interface ModelRegistryRecord {
  model_name: string;
  model_version: string;
  horizon_days: number;
  crop: string;
  district: string;
  mandi_name: string | null;
  train_start_date: string | null;
  train_end_date: string | null;
  sample_count: number;
  mae: number | null;
  rmse: number | null;
  mape: number | null;
  baseline_mae: number | null;
  beats_baseline: boolean;
  is_active: boolean;
  trained_at: string;
}

export const BACKEND_API_BASE = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8001"
).replace(/\/$/, "");

export function normalizeCropQuery(crop: string): string {
  const c = crop.trim().toLowerCase();
  if (c === "red onion" || c === "pyaz" || c === "kanda") return "onion";
  if (c === "soybean") return "soyabean";
  return c;
}

export function toDataGovCommodityName(crop?: string): string | undefined {
  if (!crop || !crop.trim()) return undefined;
  const norm = normalizeCropQuery(crop);
  if (!norm) return undefined;
  return norm.charAt(0).toUpperCase() + norm.slice(1);
}

export function cropsMatch(rowCrop: string, queryCrop: string): boolean {
  if (!queryCrop.trim()) return true;
  const r = normalizeCropQuery(rowCrop);
  const q = normalizeCropQuery(queryCrop);
  return r === q || r.includes(q) || q.includes(r);
}

export function readCsvMandiFallback(): VerifiedMandiRow[] {
  const dedup = new Map<string, VerifiedMandiRow>();

  const addRow = (row: VerifiedMandiRow) => {
    const key = [
      row.price_date,
      row.state.toLowerCase(),
      row.district.toLowerCase(),
      row.mandi_name.toLowerCase(),
      row.crop.toLowerCase(),
      row.variety.toLowerCase(),
      row.grade.toLowerCase(),
    ].join("::");
    dedup.set(key, row);
  };

  const csvPath = path.join(process.cwd(), "backend", "mandi_data.csv");
  if (fs.existsSync(csvPath)) {
    const raw = fs.readFileSync(csvPath, "utf8").trim();
    const lines = raw.split(/\r?\n/);
    const mtimeIso = fs.statSync(csvPath).mtime.toISOString();
    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(",");
      if (parts.length < 5) continue;
      const dateIso = normalizeIsoDate(parts[0]);
      const modalPrice = Number(parts[4]);
      if (!dateIso || !Number.isFinite(modalPrice) || modalPrice <= 0) continue;
      const lat = Number(parts[5]);
      const lon = Number(parts[6]);
      addRow({
        price_date: dateIso,
        state: "Maharashtra",
        district: parts[2].trim(),
        mandi_name: parts[1].trim(),
        crop: parts[3].trim(),
        variety: "General",
        grade: "FAQ",
        min_price: null,
        max_price: null,
        modal_price: Math.round(modalPrice * 100) / 100,
        modal_price_per_kg: Math.round((modalPrice / 100) * 100) / 100,
        arrival_quantity: null,
        price_unit: "Rs/Quintal",
        latitude: Number.isFinite(lat) ? lat : null,
        longitude: Number.isFinite(lon) ? lon : null,
        source: "Verified APMC CSV (backend/mandi_data.csv)",
        fetched_at: mtimeIso,
      });
    }
  }

  for (const r of MANDI_REFERENCE_RECORDS) {
    addRow({
      price_date: r.arrivalDate,
      state: r.state,
      district: r.district,
      mandi_name: r.market,
      crop: r.commodity,
      variety: r.variety,
      grade: r.grade,
      min_price: r.minPrice,
      max_price: r.maxPrice,
      modal_price: r.modalPrice,
      modal_price_per_kg: Math.round((r.modalPrice / 100) * 100) / 100,
      arrival_quantity: null,
      price_unit: r.unit || "Rs/Quintal",
      latitude: null,
      longitude: null,
      source: r.source,
      fetched_at: `${r.arrivalDate}T09:00:00.000Z`,
    });
  }

  for (const h of MANDI_HISTORY_POINTS) {
    addRow({
      price_date: h.date,
      state: h.market.includes("Indore") ? "Madhya Pradesh" : "Maharashtra",
      district: h.market.split(" ")[0],
      mandi_name: h.market,
      crop: h.commodity,
      variety: "General",
      grade: "FAQ",
      min_price: h.minPrice,
      max_price: h.maxPrice,
      modal_price: h.modalPrice,
      modal_price_per_kg: Math.round((h.modalPrice / 100) * 100) / 100,
      arrival_quantity: null,
      price_unit: "Rs/Quintal",
      latitude: null,
      longitude: null,
      source: "Agmarknet Verified Reference Snapshot",
      fetched_at: `${h.date}T09:00:00.000Z`,
    });
  }

  return Array.from(dedup.values()).sort((a, b) => a.price_date.localeCompare(b.price_date));
}

export async function proxyBackendJson<T = unknown>(
  endpointWithQuery: string,
  init?: RequestInit,
  timeoutMs = 3000
): Promise<{ ok: true; status: number; data: T } | { ok: false }> {
  // Only attempt proxy when a backend URL is configured and reachable (avoid hanging on dead localhost)
  try {
    const res = await fetch(`${BACKEND_API_BASE}${endpointWithQuery}`, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      return { ok: false };
    }
    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false };
  }
}

function mergeVerifiedRows(primary: VerifiedMandiRow[], fallback: VerifiedMandiRow[]): VerifiedMandiRow[] {
  const map = new Map<string, VerifiedMandiRow>();
  const keyOf = (r: VerifiedMandiRow) =>
    [
      r.price_date,
      r.state.toLowerCase(),
      r.district.toLowerCase(),
      r.mandi_name.toLowerCase(),
      r.crop.toLowerCase(),
      r.variety.toLowerCase(),
      r.grade.toLowerCase(),
    ].join("::");

  for (const r of fallback) {
    map.set(keyOf(r), r);
  }
  for (const r of primary) {
    map.set(keyOf(r), r);
  }
  return Array.from(map.values()).sort((a, b) => a.price_date.localeCompare(b.price_date));
}

export async function fetchVerifiedMandiDataset(options?: {
  crop?: string;
  state?: string;
  district?: string;
  forceRefresh?: boolean;
  skipLive?: boolean;
}): Promise<{
  rows: VerifiedMandiRow[];
  liveRows: VerifiedMandiRow[];
  lastSuccessfulFetch: string | null;
  storageBackend: "live_agmarknet" | "cached_agmarknet" | "supabase" | "local_csv_reference";
  liveStatus: LiveAgmarknetFetchResult | null;
}> {
  let historicalRows: VerifiedMandiRow[] = [];
  let historicalFetch: string | null = null;
  let historicalBackend: "supabase" | "local_csv_reference" = "local_csv_reference";

  const env = getSupabaseServerEnv();
  if (env) {
    try {
      const client = createClient(env.url, env.anonKey, { auth: { persistSession: false } });
      const [priceRes, runRes] = await Promise.all([
        client
          .from("mandi_prices")
          .select(
            "price_date, state, district, mandi_name, crop, variety, grade, min_price, max_price, modal_price, arrival_quantity, price_unit, latitude, longitude, source, fetched_at"
          )
          .order("price_date", { ascending: true }),
        client
          .from("mandi_ingestion_runs")
          .select("completed_at, status")
          .in("status", ["success", "seeded_historical"])
          .order("id", { ascending: false })
          .limit(1),
      ]);

      if (!priceRes.error && Array.isArray(priceRes.data) && priceRes.data.length > 0) {
        historicalRows = priceRes.data.map((r) => ({
          price_date: String(r.price_date),
          state: String(r.state || ""),
          district: String(r.district),
          mandi_name: String(r.mandi_name),
          crop: String(r.crop),
          variety: String(r.variety || "General"),
          grade: String(r.grade || "FAQ"),
          min_price: r.min_price !== null ? Number(r.min_price) : null,
          max_price: r.max_price !== null ? Number(r.max_price) : null,
          modal_price: Number(r.modal_price),
          modal_price_per_kg: Math.round((Number(r.modal_price) / 100) * 100) / 100,
          arrival_quantity: r.arrival_quantity !== null ? Number(r.arrival_quantity) : null,
          price_unit: String(r.price_unit || "Rs/Quintal"),
          latitude: r.latitude !== null ? Number(r.latitude) : null,
          longitude: r.longitude !== null ? Number(r.longitude) : null,
          source: String(r.source || "Supabase mandi_prices"),
          fetched_at: String(r.fetched_at),
        }));
        historicalFetch = runRes.data?.[0]?.completed_at ? String(runRes.data[0].completed_at) : null;
        historicalBackend = "supabase";
      }
    } catch {
      // Fall through cleanly to verified repository CSV + snapshot reader
    }
  }

  if (historicalRows.length === 0) {
    historicalRows = readCsvMandiFallback();
    historicalFetch = historicalRows.length > 0 ? historicalRows[historicalRows.length - 1].fetched_at : null;
    historicalBackend = "local_csv_reference";
  }

  if (options?.skipLive) {
    return {
      rows: historicalRows,
      liveRows: [],
      lastSuccessfulFetch: historicalFetch,
      storageBackend: historicalBackend,
      liveStatus: null,
    };
  }

  const liveStatus = await fetchLiveAgmarknetRecords({
    commodity: toDataGovCommodityName(options?.crop),
    state: options?.state,
    district: options?.district,
    forceRefresh: options?.forceRefresh,
  });

  if (liveStatus.ok && liveStatus.records.length > 0) {
    return {
      rows: mergeVerifiedRows(liveStatus.records, historicalRows),
      liveRows: liveStatus.records,
      lastSuccessfulFetch: liveStatus.lastSuccessfulFetch || historicalFetch,
      storageBackend: liveStatus.sourceType === "cached_agmarknet" ? "cached_agmarknet" : "live_agmarknet",
      liveStatus,
    };
  }

  return {
    rows: historicalRows,
    liveRows: [],
    lastSuccessfulFetch: historicalFetch,
    storageBackend: historicalBackend,
    liveStatus,
  };
}

export async function queryMandiSummary(params: {
  crop: string;
  district?: string;
  mandi?: string;
  state?: string;
  forceRefresh?: boolean;
}): Promise<{
  available: boolean;
  crop: string;
  district: string | null;
  mandi_name: string | null;
  state?: string;
  latest_date: string | null;
  current_modal_price_per_quintal: number | null;
  current_modal_price_per_kg: number | null;
  seven_day_average_price: number | null;
  trend_status: "Upward" | "Downward" | "Unavailable";
  price_unit: string;
  records: VerifiedMandiRow[];
  freshness: MandiFreshnessReport;
  liveStatus: LiveAgmarknetFetchResult | null;
  error?: string;
}> {
  const dataset = await fetchVerifiedMandiDataset({
    crop: params.crop,
    district: params.district,
    state: params.state,
    forceRefresh: params.forceRefresh,
  });
  const cleanDistrict = (params.district || "").trim().toLowerCase();
  const cleanMandi = (params.mandi || "").trim().toLowerCase();
  const cleanState = (params.state || "").trim().toLowerCase();

  // Strict matching: do NOT silently substitute another district when a district was explicitly specified
  const matched = dataset.rows.filter((r) => {
    if (!cropsMatch(r.crop, params.crop)) return false;
    if (cleanDistrict && r.district.toLowerCase() !== cleanDistrict) return false;
    if (cleanMandi && !r.mandi_name.toLowerCase().includes(cleanMandi)) return false;
    if (cleanState && r.state.toLowerCase() !== cleanState) return false;
    return true;
  });

  if (matched.length === 0) {
    const freshness = evaluateMandiFreshness({
      source: dataset.storageBackend,
      latest_data_date: null,
      last_successful_fetch: dataset.lastSuccessfulFetch,
      fetched_at: null,
      crop: params.crop.trim(),
      district: params.district?.trim() || null,
      mandi_name: params.mandi?.trim() || null,
    });
    return {
      available: false,
      crop: params.crop.trim(),
      district: params.district?.trim() || null,
      mandi_name: params.mandi?.trim() || null,
      latest_date: null,
      current_modal_price_per_quintal: null,
      current_modal_price_per_kg: null,
      seven_day_average_price: null,
      trend_status: "Unavailable",
      price_unit: "Rs/Quintal",
      records: [],
      freshness,
      liveStatus: dataset.liveStatus,
      error: `No verified mandi price records found for ${params.crop}${params.district ? ` in ${params.district}` : ""}.`,
    };
  }

  matched.sort((a, b) => a.price_date.localeCompare(b.price_date) || b.modal_price - a.modal_price);
  const latestDate = matched[matched.length - 1].price_date;
  const latestRows = matched.filter((r) => r.price_date === latestDate);
  const latest = latestRows[0];

  const latestMs = new Date(`${latestDate}T00:00:00.000Z`).getTime();
  const cutoffMs = latestMs - 7 * 24 * 60 * 60 * 1000;
  const sevenDayRows = matched.filter((r) => new Date(`${r.price_date}T00:00:00.000Z`).getTime() >= cutoffMs);
  const sevenDayAvg =
    Math.round(
      (sevenDayRows.reduce((s, r) => s + r.modal_price, 0) / Math.max(1, sevenDayRows.length)) * 100
    ) / 100;

  const freshness = evaluateMandiFreshness({
    source: latest.source,
    latest_data_date: latest.price_date,
    last_successful_fetch: dataset.lastSuccessfulFetch || latest.fetched_at,
    fetched_at: latest.fetched_at,
    mandi_name: latest.mandi_name,
    crop: latest.crop,
    district: latest.district,
    price_unit: latest.price_unit,
  });

  return {
    available: true,
    crop: latest.crop,
    district: latest.district,
    mandi_name: latest.mandi_name,
    state: latest.state,
    latest_date: latest.price_date,
    current_modal_price_per_quintal: latest.modal_price,
    current_modal_price_per_kg: latest.modal_price_per_kg,
    seven_day_average_price: sevenDayAvg,
    trend_status: latest.modal_price >= sevenDayAvg ? "Upward" : "Downward",
    price_unit: latest.price_unit,
    records: matched,
    freshness,
    liveStatus: dataset.liveStatus,
  };
}

export async function fetchActiveModelForPair(params: {
  crop: string;
  district: string;
  horizonDays: number;
}): Promise<ModelRegistryRecord | null> {
  const env = getSupabaseServerEnv();
  if (!env) return null;
  try {
    const client = createClient(env.url, env.anonKey, { auth: { persistSession: false } });
    const { data, error } = await client
      .from("ml_model_registry")
      .select("*")
      .eq("is_active", true)
      .eq("horizon_days", params.horizonDays)
      .order("trained_at", { ascending: false })
      .limit(20);
    if (error || !data) return null;
    const match = data.find(
      (r) =>
        cropsMatch(String(r.crop), params.crop) &&
        String(r.district).toLowerCase() === params.district.trim().toLowerCase()
    );
    return (match as ModelRegistryRecord | undefined) || null;
  } catch {
    return null;
  }
}

export async function buildPredictionResponse(params: {
  crop: string;
  district: string;
  horizonDays?: number;
  mandi?: string;
}) {
  const horizonDays = params.horizonDays && [1, 3, 7].includes(params.horizonDays) ? params.horizonDays : 3;
  const queryUrl = `/api/ml/predict-price?crop=${encodeURIComponent(params.crop)}&district=${encodeURIComponent(params.district)}&days_ahead=${horizonDays}${params.mandi ? `&mandi=${encodeURIComponent(params.mandi)}` : ""}`;
  const proxied = await proxyBackendJson<Record<string, unknown>>(queryUrl);
  if (proxied.ok) {
    return proxied.data;
  }

  // Fallback to verified PostgreSQL / CSV records on serverless Next.js host (never fabricate predictions!)
  const summary = await queryMandiSummary({
    crop: params.crop,
    district: params.district,
    mandi: params.mandi,
  });

  if (!summary.available || !summary.current_modal_price_per_quintal || !summary.latest_date) {
    return {
      crop: params.crop.trim(),
      district: params.district.trim(),
      mandi: params.mandi || null,
      price_unit: "Rs/Quintal",
      current_price: null,
      current_price_per_kg: null,
      current_price_date: null,
      predicted_price: null,
      predicted_price_per_kg: null,
      forecast_date: null,
      forecast_days: horizonDays,
      expected_change_percent: null,
      forecast_trend: "Unavailable",
      model_name: null,
      model_version: null,
      model_trained_at: null,
      data_source: summary.freshness.source,
      data_is_stale: true,
      data_age_hours: summary.freshness.data_age_hours,
      last_successful_fetch: summary.freshness.last_successful_fetch,
      fetched_at: summary.freshness.fetched_at,
      validation_metrics: null,
      prediction_status: "no_market_data",
      status_message: summary.error,
    };
  }

  const latestDt = new Date(`${summary.latest_date}T00:00:00.000Z`);
  const forecastDt = new Date(latestDt.getTime() + horizonDays * 24 * 60 * 60 * 1000);
  const forecastDate = forecastDt.toISOString().slice(0, 10);
  const dailyCount = new Set(summary.records.map((r) => r.price_date)).size;
  const activeModel = await fetchActiveModelForPair({
    crop: summary.crop,
    district: summary.district || params.district,
    horizonDays,
  });

  // Without a live hosted Python inference engine AND >= 18 verified chronological observations, never fabricate a forecast!
  return {
    crop: summary.crop,
    district: summary.district,
    mandi: summary.mandi_name,
    price_unit: summary.price_unit,
    current_price: summary.current_modal_price_per_quintal,
    current_price_per_kg: summary.current_modal_price_per_kg,
    current_price_date: summary.latest_date,
    predicted_price: null,
    predicted_price_per_kg: null,
    forecast_date: forecastDate,
    forecast_days: horizonDays,
    expected_change_percent: null,
    forecast_trend: "Unavailable",
    model_name: activeModel?.model_name || null,
    model_version: activeModel?.model_version || null,
    model_trained_at: activeModel?.trained_at || null,
    data_source: summary.freshness.source,
    data_is_stale: summary.freshness.is_stale,
    data_age_hours: summary.freshness.data_age_hours,
    last_successful_fetch: summary.freshness.last_successful_fetch,
    fetched_at: summary.freshness.fetched_at,
    validation_metrics: {
      observations_available: dailyCount,
      observations_required: 18,
      mae: activeModel?.mae ?? null,
      rmse: activeModel?.rmse ?? null,
      mape: activeModel?.mape ?? null,
    },
    prediction_status: dailyCount < 18 ? "insufficient_historical_data" : "ml_inference_offline",
    status_message:
      dailyCount < 18
        ? `Insufficient verified chronological history for ${summary.crop} in ${summary.district} (${dailyCount} unique date observations; >=18 required for validated ${horizonDays}-day ML forecasting). Refusing to fabricate predictions.`
        : "Python ML inference backend URL is not reachable from serverless runtime; cannot execute scikit-learn prediction safely.",
  };
}
