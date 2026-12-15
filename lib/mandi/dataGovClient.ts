import https from "node:https";
import { getCachedValue, setCachedValue } from "@/lib/cache/serverCache";
import { normalizeIsoDate } from "@/lib/mandi/freshness";
import { logApiEvent, sanitizeText } from "@/lib/security/sanitize";
import type { VerifiedMandiRow } from "@/lib/mandi/mandiRepository";

export const DEFAULT_DATA_GOV_RESOURCE = "9ef84268-d588-465a-a308-a864a43d0070";
export const MARKET_CACHE_TTL_MS = 30 * 60 * 1000;

interface DataGovRecordRaw {
  state?: string;
  State?: string;
  district?: string;
  District?: string;
  market?: string;
  Market?: string;
  commodity?: string;
  Commodity?: string;
  variety?: string;
  Variety?: string;
  grade?: string;
  Grade?: string;
  arrival_date?: string;
  Arrival_Date?: string;
  min_price?: string | number;
  Min_Price?: string | number;
  max_price?: string | number;
  Max_Price?: string | number;
  modal_price?: string | number;
  Modal_Price?: string | number;
}

export interface LiveAgmarknetFetchResult {
  ok: boolean;
  configured: boolean;
  sourceType: "live_agmarknet" | "cached_agmarknet" | "unavailable";
  records: VerifiedMandiRow[];
  fetchedAt: string | null;
  lastSuccessfulFetch: string | null;
  httpStatus: number | null;
  diagnostic: string | null;
}

export function getDataGovConfig(): { apiKey: string; resourceId: string; configured: boolean } {
  const rawKey = (process.env.DATA_GOV_API_KEY || "").trim().replace(/^["']|["']$/g, "").trim();
  const resourceId = (process.env.DATA_GOV_MANDI_RESOURCE_ID || DEFAULT_DATA_GOV_RESOURCE)
    .trim()
    .replace(/^["']|["']$/g, "");
  const configured = Boolean(rawKey && !rawKey.toLowerCase().includes("your_"));
  return { apiKey: rawKey, resourceId: resourceId || DEFAULT_DATA_GOV_RESOURCE, configured };
}

function redactSecret(text: string): string {
  return text
    .replace(/(api-key|apikey|key|token|secret)=[^&\s"']+/gi, "$1=[REDACTED]")
    .slice(0, 220);
}

class UpstreamHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function formatErrorDiagnostic(err: unknown): string {
  if (!(err instanceof Error)) return "Network failure";
  const parts: string[] = [err.message];
  const cause = (err as Error & { cause?: { code?: string; message?: string; errno?: number } }).cause;
  if (cause) {
    if (cause.code) parts.push(`code=${cause.code}`);
    if (cause.message && cause.message !== err.message) parts.push(cause.message);
  }
  return redactSecret(parts.join(" | "));
}

function httpsGetJson(
  targetUrl: string,
  timeoutMs = 12000
): Promise<{ status: number; headers: Record<string, string | string[] | undefined>; body: string }> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      targetUrl,
      {
        family: 4,
        timeout: timeoutMs,
        headers: {
          Accept: "application/json",
          "User-Agent": "KisanMarketAI/1.0 (+https://kisan-market-ai.vercel.app)",
          Connection: "close",
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          resolve({
            status: res.statusCode || 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      }
    );
    req.on("timeout", () => {
      req.destroy(new Error(`HTTPS timeout after ${timeoutMs}ms`));
    });
    req.on("error", (err) => reject(err));
  });
}

async function fetchDataGovWithRetry(
  url: string,
  maxRetries = 2
): Promise<{ records: DataGovRecordRaw[]; status: number }> {
  let lastError: Error = new Error("Agmarknet request failed");
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await httpsGetJson(url, 12000);

      if (res.status === 429) {
        const retryHeader = res.headers["retry-after"];
        const retrySec = Number((Array.isArray(retryHeader) ? retryHeader[0] : retryHeader) || "2");
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, Math.min(retrySec, 4) * 1000));
          continue;
        }
        throw new UpstreamHttpError(429, "HTTP 429: Rate limited by data.gov.in");
      }

      if (res.status < 200 || res.status >= 300) {
        let errDetail = "";
        try {
          const parsed = JSON.parse(res.body) as { error?: string; message?: string };
          errDetail = parsed.error || parsed.message || res.body.slice(0, 120);
        } catch {
          errDetail = res.body.slice(0, 120);
        }
        const msg = `HTTP ${res.status}${errDetail ? `: ${redactSecret(errDetail)}` : ""}`;
        if (res.status >= 500 && attempt < maxRetries) {
          lastError = new UpstreamHttpError(res.status, msg);
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
        throw new UpstreamHttpError(res.status, msg);
      }

      const json = JSON.parse(res.body) as {
        records?: DataGovRecordRaw[];
        error?: string;
        status?: string;
        message?: string;
      };
      if (json.error) {
        throw new UpstreamHttpError(res.status, `API error: ${redactSecret(String(json.error))}`);
      }
      if (!Array.isArray(json.records)) {
        throw new UpstreamHttpError(
          res.status,
          `Unexpected response payload${json.message ? `: ${redactSecret(json.message)}` : ""}`
        );
      }
      return { records: json.records, status: res.status };
    } catch (err) {
      if (err instanceof UpstreamHttpError && err.status >= 400 && err.status < 500 && err.status !== 429) {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error("Network failure");
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

function normalizeLiveRecords(rawList: DataGovRecordRaw[], fetchedAtIso: string): VerifiedMandiRow[] {
  const normalized: VerifiedMandiRow[] = [];
  const seen = new Set<string>();

  for (const r of rawList) {
    const rawModal = r.modal_price ?? r.Modal_Price;
    const rawDate = r.arrival_date ?? r.Arrival_Date;
    const rawCommodity = r.commodity ?? r.Commodity;
    const modal = Number(rawModal);
    const dateIso = normalizeIsoDate(rawDate);
    if (!Number.isFinite(modal) || modal <= 0 || !dateIso || !rawCommodity) continue;

    const minP = Number(r.min_price ?? r.Min_Price);
    const maxP = Number(r.max_price ?? r.Max_Price);
    const crop = sanitizeText(rawCommodity, 80);
    const state = sanitizeText(r.state ?? r.State, 60) || "India";
    const district = sanitizeText(r.district ?? r.District, 60) || "Unknown District";
    const market = sanitizeText(r.market ?? r.Market, 80) || "APMC Mandi";
    const variety = sanitizeText(r.variety ?? r.Variety, 60) || "General";
    const grade = sanitizeText(r.grade ?? r.Grade, 40) || "FAQ";

    const dedupKey = `${dateIso}::${state}::${district}::${market}::${crop}::${variety}::${grade}`.toLowerCase();
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const roundedModal = Math.round(modal * 100) / 100;
    normalized.push({
      price_date: dateIso,
      state,
      district,
      mandi_name: market,
      crop,
      variety,
      grade,
      min_price: Number.isFinite(minP) && minP > 0 ? Math.round(minP * 100) / 100 : roundedModal,
      max_price: Number.isFinite(maxP) && maxP > 0 ? Math.round(maxP * 100) / 100 : roundedModal,
      modal_price: roundedModal,
      modal_price_per_kg: Math.round((roundedModal / 100) * 100) / 100,
      arrival_quantity: null,
      price_unit: "Rs/Quintal",
      latitude: null,
      longitude: null,
      source: "Agmarknet (data.gov.in)",
      fetched_at: fetchedAtIso,
    });
  }

  return normalized;
}

export async function fetchLiveAgmarknetRecords(options?: {
  state?: string;
  commodity?: string;
  district?: string;
  limit?: number;
  forceRefresh?: boolean;
}): Promise<LiveAgmarknetFetchResult> {
  const { apiKey, resourceId, configured } = getDataGovConfig();
  if (!configured) {
    return {
      ok: false,
      configured: false,
      sourceType: "unavailable",
      records: [],
      fetchedAt: null,
      lastSuccessfulFetch: null,
      httpStatus: null,
      diagnostic: "DATA_GOV_API_KEY is not configured.",
    };
  }

  const state = (options?.state || "").trim();
  const commodity = (options?.commodity || "").trim();
  const district = (options?.district || "").trim();
  const limit = Math.min(500, Math.max(10, options?.limit ?? 100));
  const cacheKey = `agmarknet:v2:${state.toLowerCase()}:${commodity.toLowerCase()}:${district.toLowerCase()}`;

  if (!options?.forceRefresh) {
    const cached = getCachedValue<VerifiedMandiRow[]>(cacheKey, false);
    if (cached.hit && cached.value && cached.value.length > 0) {
      const ts = new Date(cached.cachedAt!).toISOString();
      return {
        ok: true,
        configured: true,
        sourceType: "cached_agmarknet",
        records: cached.value,
        fetchedAt: ts,
        lastSuccessfulFetch: ts,
        httpStatus: 200,
        diagnostic: `Cached Agmarknet (${cached.value.length} records)`,
      };
    }
  }

  try {
    const params = new URLSearchParams({
      "api-key": apiKey,
      format: "json",
      limit: String(limit),
    });
    if (state) params.set("filters[state]", state);
    if (commodity) params.set("filters[commodity]", commodity);
    if (district) params.set("filters[district]", district);

    const upstreamUrl = `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?${params.toString()}`;
    const { records: initialRaw, status } = await fetchDataGovWithRetry(upstreamUrl, 2);
    let rawRecords = initialRaw;

    // Agmarknet uses inconsistent commodity naming (e.g., "Soyabean", "Bengal Gram(Gram)(Whole)").
    // If a commodity-filtered query returns 0 records, retry once without filters[commodity] so we can match locally.
    if (rawRecords.length === 0 && commodity) {
      const broadParams = new URLSearchParams({
        "api-key": apiKey,
        format: "json",
        limit: String(limit),
      });
      if (state) broadParams.set("filters[state]", state);
      if (district) broadParams.set("filters[district]", district);
      const broadUrl = `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?${broadParams.toString()}`;
      const broadRes = await fetchDataGovWithRetry(broadUrl, 1);
      rawRecords = broadRes.records;
    }

    const nowIso = new Date().toISOString();
    const normalized = normalizeLiveRecords(rawRecords, nowIso);

    if (normalized.length > 0) {
      const saved = setCachedValue(cacheKey, normalized, MARKET_CACHE_TTL_MS, "Agmarknet (data.gov.in)");
      const savedIso = new Date(saved.cachedAt).toISOString();
      logApiEvent("info", "dataGovClient", "Fetched live Agmarknet records", {
        count: normalized.length,
        httpStatus: status,
        latestDate: normalized.map((r) => r.price_date).sort().slice(-1)[0],
      });
      return {
        ok: true,
        configured: true,
        sourceType: "live_agmarknet",
        records: normalized,
        fetchedAt: nowIso,
        lastSuccessfulFetch: savedIso,
        httpStatus: status,
        diagnostic: `HTTP ${status}: ${normalized.length} live records fetched`,
      };
    }

    return {
      ok: false,
      configured: true,
      sourceType: "unavailable",
      records: [],
      fetchedAt: nowIso,
      lastSuccessfulFetch: null,
      httpStatus: status,
      diagnostic: `HTTP ${status}: 0 matching records returned by data.gov.in`,
    };
  } catch (err) {
    const httpStatus = err instanceof UpstreamHttpError ? err.status : null;
    const safeMsg = formatErrorDiagnostic(err);
    logApiEvent("warn", "dataGovClient", "Live Agmarknet fetch failed", {
      httpStatus: httpStatus ?? undefined,
      diagnostic: safeMsg,
    });

    const stale = getCachedValue<VerifiedMandiRow[]>(cacheKey, true);
    if (stale.hit && stale.value && stale.value.length > 0) {
      const ts = new Date(stale.cachedAt!).toISOString();
      return {
        ok: true,
        configured: true,
        sourceType: "cached_agmarknet",
        records: stale.value,
        fetchedAt: ts,
        lastSuccessfulFetch: ts,
        httpStatus,
        diagnostic: `${safeMsg} (serving last-known-good cache)`,
      };
    }

    return {
      ok: false,
      configured: true,
      sourceType: "unavailable",
      records: [],
      fetchedAt: null,
      lastSuccessfulFetch: null,
      httpStatus,
      diagnostic: safeMsg,
    };
  }
}
