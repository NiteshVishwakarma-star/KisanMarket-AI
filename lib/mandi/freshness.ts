export const DEFAULT_MAX_AGE_HOURS = 48;

export interface MandiFreshnessReport {
  source: string;
  latest_data_date: string | null;
  last_successful_fetch: string | null;
  fetched_at: string | null;
  is_stale: boolean;
  data_age_hours: number | null;
  max_age_hours: number;
  price_unit: string;
  mandi_name: string | null;
  crop: string | null;
  district: string | null;
  status_label: "VERIFIED_RECENT" | "STALE_HISTORICAL" | "UNAVAILABLE";
  freshness_message: string;
}

export function getConfiguredMaxAgeHours(override?: number): number {
  if (typeof override === "number" && Number.isFinite(override) && override > 0) {
    return override;
  }
  const envVal = Number(process.env.MANDI_MAX_AGE_HOURS || "");
  if (Number.isFinite(envVal) && envVal > 0) {
    return envVal;
  }
  return DEFAULT_MAX_AGE_HOURS;
}

export function parseMandiDate(value?: string | null): Date | null {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const dt = new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T12:00:00.000Z`);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  const dmyMatch = /^(\d{2})[\/-](\d{2})[\/-](\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const dt = new Date(`${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}T12:00:00.000Z`);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function normalizeIsoDate(value?: string | null): string | null {
  const dt = parseMandiDate(value);
  if (!dt) return null;
  return dt.toISOString().slice(0, 10);
}

export function computeDataAgeHours(
  latestDataDate?: string | null,
  referenceNow: Date = new Date()
): number | null {
  const parsed = parseMandiDate(latestDataDate);
  if (!parsed) return null;
  const diffHours = Math.max(0, (referenceNow.getTime() - parsed.getTime()) / (1000 * 60 * 60));
  return Math.round(diffHours * 100) / 100;
}

export function evaluateMandiFreshness(input: {
  source: string;
  latest_data_date?: string | null;
  last_successful_fetch?: string | null;
  fetched_at?: string | null;
  mandi_name?: string | null;
  crop?: string | null;
  district?: string | null;
  price_unit?: string;
  max_age_hours?: number;
  reference_now?: Date;
}): MandiFreshnessReport {
  const limit = getConfiguredMaxAgeHours(input.max_age_hours);
  const priceUnit = input.price_unit || "Rs/Quintal";
  const latestDate = input.latest_data_date ?? null;
  const ageHours = computeDataAgeHours(latestDate, input.reference_now);

  if (!latestDate || ageHours === null) {
    return {
      source: input.source,
      latest_data_date: null,
      last_successful_fetch: input.last_successful_fetch ?? null,
      fetched_at: input.fetched_at ?? null,
      is_stale: true,
      data_age_hours: null,
      max_age_hours: limit,
      price_unit: priceUnit,
      mandi_name: input.mandi_name ?? null,
      crop: input.crop ?? null,
      district: input.district ?? null,
      status_label: "UNAVAILABLE",
      freshness_message: "No valid mandi publication date is available for this selection.",
    };
  }

  const isStale = ageHours > limit;
  const daysOld = Math.floor(ageHours / 24);
  const freshnessMessage = isStale
    ? `STALE DATA (${daysOld} days old): Latest verified bulletin is from ${latestDate} (exceeds ${limit}h limit). Not a live market rate.`
    : `Verified mandi bulletin dated ${latestDate} (${ageHours.toFixed(1)}h old, within ${limit}h limit).`;

  return {
    source: input.source,
    latest_data_date: latestDate,
    last_successful_fetch: input.last_successful_fetch ?? null,
    fetched_at: input.fetched_at ?? null,
    is_stale: isStale,
    data_age_hours: ageHours,
    max_age_hours: limit,
    price_unit: priceUnit,
    mandi_name: input.mandi_name ?? null,
    crop: input.crop ?? null,
    district: input.district ?? null,
    status_label: isStale ? "STALE_HISTORICAL" : "VERIFIED_RECENT",
    freshness_message: freshnessMessage,
  };
}
