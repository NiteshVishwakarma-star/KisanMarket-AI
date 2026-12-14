from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any, Dict, Optional

DEFAULT_MAX_DATA_AGE_HOURS = 48.0  # Daily Agmarknet / APMC bulletins publish once every 24h; >48h is stale


def get_configured_max_age_hours(override: Optional[float] = None) -> float:
    if override is not None and override > 0:
        return float(override)
    raw = os.environ.get("MANDI_MAX_AGE_HOURS", "").strip()
    if raw:
        try:
            val = float(raw)
            if val > 0:
                return val
        except ValueError:
            pass
    return DEFAULT_MAX_DATA_AGE_HOURS


def parse_date_string(value: Optional[str]) -> Optional[datetime]:
    """Parse ISO or Indian DD/MM/YYYY date strings into a timezone-aware UTC datetime."""
    if not value or not isinstance(value, str):
        return None
    text = value.strip()
    if not text:
        return None

    try:
        iso_candidate = text.replace("Z", "+00:00")
        dt = datetime.fromisoformat(iso_candidate)
        if dt.tzinfo is None:
            # Treat bare dates as 12:00 UTC (~17:30 IST settlement publication time)
            dt = dt.replace(hour=12, minute=0, second=0, tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError:
        pass

    for fmt in ("%d/%m/%Y", "%d-%m-%Y", "%Y/%m/%d"):
        try:
            dt = datetime.strptime(text, fmt)
            return dt.replace(hour=12, minute=0, second=0, tzinfo=timezone.utc)
        except ValueError:
            continue

    return None


def parse_iso_timestamp(value: Optional[str]) -> Optional[datetime]:
    if not value or not isinstance(value, str):
        return None
    try:
        dt = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError:
        return None


def compute_data_age_hours(
    latest_data_date: Optional[str],
    reference_now: Optional[datetime] = None,
) -> Optional[float]:
    parsed = parse_date_string(latest_data_date)
    if parsed is None:
        return None
    now = reference_now.astimezone(timezone.utc) if reference_now else datetime.now(timezone.utc)
    delta_hours = max(0.0, (now - parsed).total_seconds() / 3600.0)
    return round(delta_hours, 2)


def evaluate_data_freshness(
    *,
    source: str,
    latest_data_date: Optional[str],
    last_successful_fetch: Optional[str],
    fetched_at: Optional[str],
    mandi_name: Optional[str] = None,
    crop: Optional[str] = None,
    district: Optional[str] = None,
    price_unit: str = "Rs/Quintal",
    max_age_hours: Optional[float] = None,
    reference_now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """
    Reusable Data Freshness Validator.
    Strictly distinguishes publication date (`latest_data_date`) from fetch timestamp (`fetched_at`).
    """
    limit_hours = get_configured_max_age_hours(max_age_hours)
    age_hours = compute_data_age_hours(latest_data_date, reference_now=reference_now)

    if latest_data_date is None or age_hours is None:
        is_stale = True
        status_label = "UNAVAILABLE"
        freshness_message = (
            "No valid mandi publication date is available for this selection."
        )
    elif age_hours > limit_hours:
        is_stale = True
        status_label = "STALE_HISTORICAL"
        days_old = int(age_hours // 24)
        freshness_message = (
            f"STALE DATA ({days_old} days old): Latest verified record is from {latest_data_date} "
            f"(exceeds {int(limit_hours)}h limit). Not a live market price."
        )
    else:
        is_stale = False
        status_label = "VERIFIED_RECENT"
        freshness_message = (
            f"Verified mandi bulletin dated {latest_data_date} "
            f"({age_hours:.1f}h old, within {int(limit_hours)}h limit)."
        )

    return {
        "source": source,
        "latest_data_date": latest_data_date,
        "last_successful_fetch": last_successful_fetch,
        "fetched_at": fetched_at,
        "is_stale": is_stale,
        "data_age_hours": age_hours,
        "max_age_hours": limit_hours,
        "price_unit": price_unit,
        "mandi_name": mandi_name,
        "crop": crop,
        "district": district,
        "status_label": status_label,
        "freshness_message": freshness_message,
    }
