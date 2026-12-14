from __future__ import annotations

from contextlib import contextmanager
import csv
import logging
import math
import os
import sqlite3
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import httpx
import numpy as np

try:
    from freshness import evaluate_data_freshness, get_configured_max_age_hours, parse_date_string
except ImportError:
    from .freshness import evaluate_data_freshness, get_configured_max_age_hours, parse_date_string

logger = logging.getLogger("kisanmarket.mandi_service")

DEFAULT_DATA_GOV_RESOURCE = "9ef84268-d588-465a-a308-a864a43d0070"
STANDARD_UNIT = "Rs/Quintal"

# Reference coordinates for Maharashtra & major Indian mandis when API omits lat/lon
KNOWN_MANDI_COORDS: Dict[str, Tuple[float, float]] = {
    "pune": (18.5204, 73.8567),
    "nashik": (19.9975, 73.7898),
    "lasalgaon": (20.1478, 74.2259),
    "satara": (17.6805, 73.9997),
    "nagpur": (21.1458, 79.0882),
    "amravati": (20.9374, 77.7796),
    "jalgaon": (21.0077, 75.5626),
    "mumbai": (19.0760, 72.8777),
    "latur": (18.4088, 76.5604),
    "indore": (22.7196, 75.8577),
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    earth_radius_km = 6371.0
    lat1_r, lon1_r = math.radians(float(lat1)), math.radians(float(lon1))
    lat2_r, lon2_r = math.radians(float(lat2)), math.radians(float(lon2))
    dlat = lat2_r - lat1_r
    dlon = lon2_r - lon1_r
    a = math.sin(dlat / 2.0) ** 2 + math.cos(lat1_r) * math.cos(lat2_r) * math.sin(dlon / 2.0) ** 2
    return round(earth_radius_km * 2 * math.asin(math.sqrt(a)), 2)


def normalize_unit_and_price(raw_price: Any, raw_unit: Optional[str]) -> Optional[Tuple[float, str]]:
    """
    Standardize incoming prices strictly to Rs/Quintal.
    If raw_unit explicitly specifies per-kg (e.g., Rs/kg), multiply by 100 at boundary.
    Rejects non-positive, NaN, or unknown non-mass units.
    """
    if raw_price is None or raw_price == "":
        return None
    try:
        val = float(raw_price)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(val) or val <= 0:
        return None

    unit_text = (raw_unit or STANDARD_UNIT).strip().lower()
    if unit_text in ("rs/quintal", "inr/quintal", "quintal", "rs/qtl", "rs per quintal"):
        return round(val, 2), STANDARD_UNIT
    if unit_text in ("rs/kg", "inr/kg", "kg", "per kg"):
        return round(val * 100.0, 2), STANDARD_UNIT
    return None


def normalize_price_date(raw_date: Optional[str], reference_now: Optional[datetime] = None) -> Optional[str]:
    parsed = parse_date_string(raw_date)
    if parsed is None:
        return None
    now = reference_now.astimezone(timezone.utc) if reference_now else datetime.now(timezone.utc)
    if parsed > now + timedelta(days=2):
        return None
    return parsed.strftime("%Y-%m-%d")


def validate_mandi_row(raw: Dict[str, Any], default_source: str, fetched_at: str) -> Optional[Dict[str, Any]]:
    price_date = normalize_price_date(str(raw.get("price_date") or raw.get("arrival_date") or raw.get("date") or ""))
    if not price_date:
        return None

    raw_unit = str(raw.get("price_unit") or raw.get("unit") or STANDARD_UNIT)
    norm_modal = normalize_unit_and_price(raw.get("modal_price"), raw_unit)
    if norm_modal is None:
        return None
    modal_price, unit = norm_modal

    norm_min = normalize_unit_and_price(raw.get("min_price"), raw_unit)
    norm_max = normalize_unit_and_price(raw.get("max_price"), raw_unit)
    min_price = norm_min[0] if norm_min else None
    max_price = norm_max[0] if norm_max else None

    if min_price is not None and max_price is not None and min_price > max_price:
        min_price, max_price = max_price, min_price

    crop = str(raw.get("crop") or raw.get("commodity") or "").strip().title()
    district = str(raw.get("district") or "").strip().title()
    mandi_name = str(raw.get("mandi_name") or raw.get("market") or "").strip()
    state = str(raw.get("state") or "Maharashtra").strip().title()
    variety = str(raw.get("variety") or "General").strip() or "General"
    grade = str(raw.get("grade") or "FAQ").strip() or "FAQ"

    if not crop or not district or not mandi_name:
        return None

    arrival_qty = None
    if raw.get("arrival_quantity") not in (None, ""):
        try:
            q_val = float(raw["arrival_quantity"])
            if math.isfinite(q_val) and q_val >= 0:
                arrival_qty = round(q_val, 2)
        except (TypeError, ValueError):
            arrival_qty = None

    lat = 0.0
    lon = 0.0
    try:
        if raw.get("latitude") not in (None, "") and raw.get("longitude") not in (None, ""):
            lat_f, lon_f = float(raw["latitude"]), float(raw["longitude"])
            if math.isfinite(lat_f) and math.isfinite(lon_f) and -90 <= lat_f <= 90 and -180 <= lon_f <= 180:
                lat, lon = lat_f, lon_f
    except (TypeError, ValueError):
        pass

    if lat == 0.0 and lon == 0.0:
        hint = district.lower()
        for k, coords in KNOWN_MANDI_COORDS.items():
            if k in mandi_name.lower() or k in hint:
                lat, lon = coords
                break

    return {
        "price_date": price_date,
        "state": state,
        "district": district,
        "mandi_name": mandi_name,
        "crop": crop,
        "variety": variety,
        "grade": grade,
        "min_price": min_price,
        "max_price": max_price,
        "modal_price": modal_price,
        "arrival_quantity": arrival_qty,
        "price_unit": unit,
        "latitude": lat,
        "longitude": lon,
        "source": str(raw.get("source") or default_source).strip(),
        "fetched_at": fetched_at,
    }


class DataGovMandiProvider:
    """Official Government of India OGD (data.gov.in / Agmarknet) HTTP client with retry & 429 handling."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        resource_id: Optional[str] = None,
        timeout_seconds: float = 15.0,
        max_retries: int = 3,
    ):
        self.api_key = (api_key if api_key is not None else os.environ.get("DATA_GOV_API_KEY", "")).strip()
        self.resource_id = (
            resource_id
            or os.environ.get("DATA_GOV_MANDI_RESOURCE_ID", "").strip()
            or DEFAULT_DATA_GOV_RESOURCE
        )
        self.timeout_seconds = timeout_seconds
        self.max_retries = max_retries

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key and "your_" not in self.api_key.lower())

    def fetch_records(
        self,
        *,
        state: Optional[str] = None,
        commodity: Optional[str] = None,
        district: Optional[str] = None,
        limit: int = 200,
    ) -> Tuple[List[Dict[str, Any]], Optional[str]]:
        if not self.is_configured:
            return [], "DATA_GOV_API_KEY is not configured."

        params: Dict[str, Any] = {
            "api-key": self.api_key,
            "format": "json",
            "limit": str(max(1, min(limit, 1000))),
        }
        if state:
            params["filters[state]"] = state.strip()
        if commodity:
            params["filters[commodity]"] = commodity.strip()
        if district:
            params["filters[district]"] = district.strip()

        url = f"https://api.data.gov.in/resource/{self.resource_id}"
        last_error = "Unknown provider error"

        for attempt in range(1, self.max_retries + 1):
            try:
                with httpx.Client(timeout=self.timeout_seconds) as client:
                    resp = client.get(url, params=params)
                if resp.status_code == 429:
                    retry_after = float(resp.headers.get("Retry-After", str(attempt * 2)))
                    last_error = f"Provider rate limited (HTTP 429, Retry-After={retry_after}s)"
                    logger.warning("data.gov.in rate limit on attempt %s", attempt)
                    if attempt < self.max_retries:
                        time.sleep(min(retry_after, 5.0))
                        continue
                    return [], last_error
                if resp.status_code >= 500:
                    last_error = f"Provider server error HTTP {resp.status_code}"
                    if attempt < self.max_retries:
                        time.sleep(0.5 * (2 ** (attempt - 1)))
                        continue
                    return [], last_error
                if resp.status_code != 200:
                    return [], f"Provider returned HTTP {resp.status_code}"

                payload = resp.json()
                raw_records = payload.get("records")
                if not isinstance(raw_records, list):
                    return [], "Provider JSON payload missing 'records' list"
                return raw_records, None
            except httpx.TimeoutException:
                last_error = f"Provider timeout after {self.timeout_seconds}s (attempt {attempt})"
                logger.warning(last_error)
            except Exception as exc:
                last_error = f"Provider request failed: {type(exc).__name__}"
                logger.warning("%s (attempt %s)", last_error, attempt)

            if attempt < self.max_retries:
                time.sleep(0.5 * (2 ** (attempt - 1)))

        return [], last_error


class PersistentMandiService:
    """
    Production Mandi Data Ingestion, Deduplication, Freshness & Query Service.
    Backed by SQLite (`mandi_prices` & `mandi_ingestion_runs`) with CSV seed & reload support.
    """

    def __init__(
        self,
        db_path: str,
        csv_path: str,
        provider: Optional[DataGovMandiProvider] = None,
        max_age_hours: Optional[float] = None,
    ):
        self.db_path = db_path
        self.csv_path = csv_path
        self.provider = provider or DataGovMandiProvider()
        self.max_age_hours = max_age_hours
        self._last_csv_mtime: Optional[float] = None
        self._init_schema()
        self.sync_from_csv_if_changed(force=True)

    @contextmanager
    def _connect(self):
        os.makedirs(os.path.dirname(os.path.abspath(self.db_path)), exist_ok=True)
        conn = sqlite3.connect(self.db_path, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
        finally:
            conn.close()

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS mandi_prices (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    price_date TEXT NOT NULL,
                    state TEXT NOT NULL DEFAULT '',
                    district TEXT NOT NULL,
                    mandi_name TEXT NOT NULL,
                    crop TEXT NOT NULL,
                    variety TEXT NOT NULL DEFAULT 'General',
                    grade TEXT NOT NULL DEFAULT 'FAQ',
                    min_price REAL,
                    max_price REAL,
                    modal_price REAL NOT NULL,
                    arrival_quantity REAL,
                    price_unit TEXT NOT NULL DEFAULT 'Rs/Quintal',
                    latitude REAL DEFAULT 0.0,
                    longitude REAL DEFAULT 0.0,
                    source TEXT NOT NULL,
                    fetched_at TEXT NOT NULL,
                    UNIQUE(price_date, state, district, mandi_name, crop, variety, grade)
                )
                """
            )
            conn.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_mandi_prices_lookup
                ON mandi_prices (crop, district, price_date)
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS mandi_ingestion_runs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    provider TEXT NOT NULL,
                    status TEXT NOT NULL,
                    records_fetched INTEGER NOT NULL DEFAULT 0,
                    records_upserted INTEGER NOT NULL DEFAULT 0,
                    latest_data_date TEXT,
                    error_message TEXT,
                    started_at TEXT NOT NULL,
                    completed_at TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def upsert_records(
        self,
        raw_records: List[Dict[str, Any]],
        *,
        default_source: str,
        fetched_at: Optional[str] = None,
    ) -> Tuple[int, int, Optional[str]]:
        now_iso = fetched_at or datetime.now(timezone.utc).isoformat()
        valid_rows: List[Dict[str, Any]] = []
        rejected = 0

        for raw in raw_records:
            clean = validate_mandi_row(raw, default_source=default_source, fetched_at=now_iso)
            if clean is None:
                rejected += 1
            else:
                valid_rows.append(clean)

        if not valid_rows:
            return 0, rejected, None

        upserted = 0
        latest_date: Optional[str] = None
        with self._connect() as conn:
            for row in valid_rows:
                conn.execute(
                    """
                    INSERT INTO mandi_prices (
                        price_date, state, district, mandi_name, crop, variety, grade,
                        min_price, max_price, modal_price, arrival_quantity, price_unit,
                        latitude, longitude, source, fetched_at
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(price_date, state, district, mandi_name, crop, variety, grade)
                    DO UPDATE SET
                        min_price = COALESCE(excluded.min_price, mandi_prices.min_price),
                        max_price = COALESCE(excluded.max_price, mandi_prices.max_price),
                        modal_price = excluded.modal_price,
                        arrival_quantity = COALESCE(excluded.arrival_quantity, mandi_prices.arrival_quantity),
                        price_unit = excluded.price_unit,
                        latitude = CASE WHEN excluded.latitude != 0 THEN excluded.latitude ELSE mandi_prices.latitude END,
                        longitude = CASE WHEN excluded.longitude != 0 THEN excluded.longitude ELSE mandi_prices.longitude END,
                        source = excluded.source,
                        fetched_at = excluded.fetched_at
                    """,
                    (
                        row["price_date"],
                        row["state"],
                        row["district"],
                        row["mandi_name"],
                        row["crop"],
                        row["variety"],
                        row["grade"],
                        row["min_price"],
                        row["max_price"],
                        row["modal_price"],
                        row["arrival_quantity"],
                        row["price_unit"],
                        row["latitude"],
                        row["longitude"],
                        row["source"],
                        row["fetched_at"],
                    ),
                )
                upserted += 1
                if latest_date is None or row["price_date"] > latest_date:
                    latest_date = row["price_date"]
            conn.commit()

        return upserted, rejected, latest_date

    def sync_from_csv_if_changed(self, force: bool = False) -> int:
        if not self.csv_path or not os.path.exists(self.csv_path):
            return 0
        mtime = os.path.getmtime(self.csv_path)
        if not force and self._last_csv_mtime is not None and mtime <= self._last_csv_mtime:
            return 0

        with open(self.csv_path, "r", encoding="utf-8") as fh:
            reader = csv.DictReader(fh)
            raw_rows = list(reader)

        file_dt = datetime.fromtimestamp(mtime, tz=timezone.utc).isoformat()
        upserted, rejected, latest_date = self.upsert_records(
            raw_rows,
            default_source="Verified APMC CSV (backend/mandi_data.csv)",
            fetched_at=file_dt,
        )
        self._last_csv_mtime = mtime
        if rejected:
            logger.warning("CSV sync rejected %s invalid rows from %s", rejected, self.csv_path)
        if force or upserted > 0:
            self._log_ingestion_run(
                provider="local_csv",
                status="success" if upserted > 0 else "empty",
                records_fetched=len(raw_rows),
                records_upserted=upserted,
                latest_data_date=latest_date,
                error_message=None,
            )
        return upserted

    def _log_ingestion_run(
        self,
        *,
        provider: str,
        status: str,
        records_fetched: int,
        records_upserted: int,
        latest_data_date: Optional[str],
        error_message: Optional[str],
        started_at: Optional[str] = None,
    ) -> None:
        now_iso = datetime.now(timezone.utc).isoformat()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO mandi_ingestion_runs
                (provider, status, records_fetched, records_upserted, latest_data_date, error_message, started_at, completed_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    provider,
                    status,
                    records_fetched,
                    records_upserted,
                    latest_data_date,
                    error_message,
                    started_at or now_iso,
                    now_iso,
                ),
            )
            conn.commit()

    def refresh_from_live_provider(
        self,
        *,
        state: Optional[str] = None,
        commodity: Optional[str] = None,
        district: Optional[str] = None,
        limit: int = 200,
    ) -> Dict[str, Any]:
        started_at = datetime.now(timezone.utc).isoformat()
        if not self.provider.is_configured:
            msg = "Live data.gov.in API key (DATA_GOV_API_KEY) is not configured; retaining verified historical dataset."
            self._log_ingestion_run(
                provider="data.gov.in",
                status="skipped_unconfigured",
                records_fetched=0,
                records_upserted=0,
                latest_data_date=None,
                error_message=msg,
                started_at=started_at,
            )
            return {
                "success": False,
                "status": "skipped_unconfigured",
                "records_fetched": 0,
                "records_upserted": 0,
                "message": msg,
            }

        raw_records, error = self.provider.fetch_records(
            state=state,
            commodity=commodity,
            district=district,
            limit=limit,
        )
        if error:
            self._log_ingestion_run(
                provider="data.gov.in",
                status="failed",
                records_fetched=0,
                records_upserted=0,
                latest_data_date=None,
                error_message=error,
                started_at=started_at,
            )
            return {
                "success": False,
                "status": "failed",
                "records_fetched": 0,
                "records_upserted": 0,
                "message": f"Provider unavailable ({error}); retained last-known-good dataset.",
            }

        upserted, rejected, latest_date = self.upsert_records(
            raw_records,
            default_source="Agmarknet (data.gov.in)",
            fetched_at=datetime.now(timezone.utc).isoformat(),
        )
        self._log_ingestion_run(
            provider="data.gov.in",
            status="success",
            records_fetched=len(raw_records),
            records_upserted=upserted,
            latest_data_date=latest_date,
            error_message=f"Rejected {rejected} invalid rows" if rejected else None,
            started_at=started_at,
        )
        return {
            "success": True,
            "status": "success",
            "records_fetched": len(raw_records),
            "records_upserted": upserted,
            "rejected": rejected,
            "latest_data_date": latest_date,
        }

    def get_last_successful_fetch(self) -> Optional[str]:
        with self._connect() as conn:
            row = conn.execute(
                """
                SELECT completed_at FROM mandi_ingestion_runs
                WHERE status IN ('success')
                ORDER BY id DESC LIMIT 1
                """
            ).fetchone()
            return row["completed_at"] if row else None

    def get_all_dataframe_rows(self) -> List[Dict[str, Any]]:
        self.sync_from_csv_if_changed()
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT price_date, state, district, mandi_name, crop, variety, grade,
                       min_price, max_price, modal_price, arrival_quantity, price_unit,
                       latitude, longitude, source, fetched_at
                FROM mandi_prices
                ORDER BY price_date ASC, mandi_name ASC
                """
            ).fetchall()
            return [dict(r) for r in rows]

    def query_records(
        self,
        *,
        crop: Optional[str] = None,
        district: Optional[str] = None,
        mandi: Optional[str] = None,
        state: Optional[str] = None,
        days: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        self.sync_from_csv_if_changed()
        clauses = ["1=1"]
        params: List[Any] = []

        if crop and crop.strip():
            # Handle common alias "Red Onion" -> matches "Onion"
            clean_crop = crop.strip().lower()
            if clean_crop == "red onion":
                clean_crop = "onion"
            clauses.append("LOWER(crop) = ?")
            params.append(clean_crop)

        if district and district.strip():
            clauses.append("LOWER(district) = ?")
            params.append(district.strip().lower())

        if mandi and mandi.strip():
            clauses.append("LOWER(mandi_name) LIKE ?")
            params.append(f"%{mandi.strip().lower()}%")

        if state and state.strip():
            clauses.append("LOWER(state) = ?")
            params.append(state.strip().lower())

        sql = f"""
            SELECT price_date, state, district, mandi_name, crop, variety, grade,
                   min_price, max_price, modal_price, arrival_quantity, price_unit,
                   latitude, longitude, source, fetched_at
            FROM mandi_prices
            WHERE {' AND '.join(clauses)}
            ORDER BY price_date ASC, modal_price DESC
        """
        with self._connect() as conn:
            rows = [dict(r) for r in conn.execute(sql, params).fetchall()]

        if days is not None and days > 0 and rows:
            latest_dt = parse_date_string(rows[-1]["price_date"])
            if latest_dt:
                cutoff = (latest_dt - timedelta(days=days)).strftime("%Y-%m-%d")
                rows = [r for r in rows if r["price_date"] >= cutoff]

        return rows

    def get_latest_price_summary(
        self,
        *,
        crop: str,
        district: Optional[str] = None,
        mandi: Optional[str] = None,
        state: Optional[str] = None,
        reference_now: Optional[datetime] = None,
    ) -> Dict[str, Any]:
        records = self.query_records(crop=crop, district=district, mandi=mandi, state=state)
        last_fetch = self.get_last_successful_fetch()

        if not records:
            freshness = evaluate_data_freshness(
                source="unavailable",
                latest_data_date=None,
                last_successful_fetch=last_fetch,
                fetched_at=None,
                mandi_name=mandi,
                crop=crop.strip().title() if crop else None,
                district=district.strip().title() if district else None,
                price_unit=STANDARD_UNIT,
                max_age_hours=self.max_age_hours,
                reference_now=reference_now,
            )
            return {
                "available": False,
                "crop": crop.strip().title(),
                "district": district.strip().title() if district else None,
                "mandi_name": mandi,
                "price_unit": STANDARD_UNIT,
                "records": [],
                "freshness": freshness,
                **freshness,
                "error": f"No verified mandi price records found for crop='{crop}' and district='{district or 'Any'}'.",
            }

        latest_date = max(r["price_date"] for r in records)
        latest_day_rows = [r for r in records if r["price_date"] == latest_date]
        latest_row = latest_day_rows[0]

        latest_dt = parse_date_string(latest_date)
        seven_day_cutoff = (latest_dt - timedelta(days=7)).strftime("%Y-%m-%d") if latest_dt else ""
        seven_day_rows = [r for r in records if r["price_date"] >= seven_day_cutoff]
        seven_day_avg = round(
            sum(float(r["modal_price"]) for r in seven_day_rows) / max(1, len(seven_day_rows)),
            2,
        )
        current_modal = round(float(latest_row["modal_price"]), 2)

        freshness = evaluate_data_freshness(
            source=latest_row["source"],
            latest_data_date=latest_date,
            last_successful_fetch=last_fetch or latest_row["fetched_at"],
            fetched_at=latest_row["fetched_at"],
            mandi_name=latest_row["mandi_name"],
            crop=latest_row["crop"],
            district=latest_row["district"],
            price_unit=latest_row["price_unit"],
            max_age_hours=self.max_age_hours,
            reference_now=reference_now,
        )

        return {
            "available": True,
            "crop": latest_row["crop"],
            "district": latest_row["district"],
            "state": latest_row["state"],
            "mandi_name": latest_row["mandi_name"],
            "latest_date": latest_date,
            "current_modal_price_per_quintal": current_modal,
            "current_modal_price_per_kg": round(current_modal / 100.0, 2),
            "min_price_per_quintal": latest_row["min_price"],
            "max_price_per_quintal": latest_row["max_price"],
            "7_day_average_price": seven_day_avg,
            "trend_status": "Upward" if current_modal >= seven_day_avg else "Downward",
            "records_count": len(records),
            "freshness": freshness,
            **freshness,
        }

    def get_latest_by_market(self, crop: Optional[str] = None, state: Optional[str] = None) -> List[Dict[str, Any]]:
        rows = self.query_records(crop=crop, state=state)
        latest_map: Dict[Tuple[str, str], Dict[str, Any]] = {}
        for r in rows:
            key = (r["mandi_name"].lower(), r["crop"].lower())
            prev = latest_map.get(key)
            if prev is None or r["price_date"] >= prev["price_date"]:
                latest_map[key] = r
        last_fetch = self.get_last_successful_fetch()
        out = []
        for rec in sorted(latest_map.values(), key=lambda x: (x["price_date"], x["modal_price"]), reverse=True):
            fresh = evaluate_data_freshness(
                source=rec["source"],
                latest_data_date=rec["price_date"],
                last_successful_fetch=last_fetch or rec["fetched_at"],
                fetched_at=rec["fetched_at"],
                mandi_name=rec["mandi_name"],
                crop=rec["crop"],
                district=rec["district"],
                price_unit=rec["price_unit"],
                max_age_hours=self.max_age_hours,
            )
            out.append({**rec, **fresh, "modal_price_per_kg": round(float(rec["modal_price"]) / 100.0, 2)})
        return out

    def get_nearby_mandis(self, farmer_lat: float, farmer_lon: float, top_k: int = 3) -> List[Dict[str, Any]]:
        rows = self.get_all_dataframe_rows()
        mandi_coords: Dict[Tuple[str, str], Dict[str, Any]] = {}
        for r in rows:
            if not r["latitude"] or not r["longitude"]:
                continue
            key = (r["mandi_name"], r["district"])
            if key not in mandi_coords:
                mandi_coords[key] = {
                    "mandi_name": r["mandi_name"],
                    "district": r["district"],
                    "latitude": float(r["latitude"]),
                    "longitude": float(r["longitude"]),
                }
        ranked = []
        for item in mandi_coords.values():
            item["distance_km"] = haversine_km(farmer_lat, farmer_lon, item["latitude"], item["longitude"])
            ranked.append(item)
        ranked.sort(key=lambda x: x["distance_km"])
        return ranked[: max(1, top_k)]

    def get_system_freshness(self, reference_now: Optional[datetime] = None) -> Dict[str, Any]:
        rows = self.get_all_dataframe_rows()
        last_fetch = self.get_last_successful_fetch()
        with self._connect() as conn:
            last_run = conn.execute(
                "SELECT * FROM mandi_ingestion_runs ORDER BY id DESC LIMIT 1"
            ).fetchone()

        if not rows:
            fresh = evaluate_data_freshness(
                source="unavailable",
                latest_data_date=None,
                last_successful_fetch=last_fetch,
                fetched_at=None,
                max_age_hours=self.max_age_hours,
                reference_now=reference_now,
            )
            return {**fresh, "total_records": 0, "last_ingestion_run": dict(last_run) if last_run else None}

        latest_row = max(rows, key=lambda r: (r["price_date"], r["fetched_at"]))
        fresh = evaluate_data_freshness(
            source=latest_row["source"],
            latest_data_date=latest_row["price_date"],
            last_successful_fetch=last_fetch or latest_row["fetched_at"],
            fetched_at=latest_row["fetched_at"],
            mandi_name=latest_row["mandi_name"],
            crop=latest_row["crop"],
            district=latest_row["district"],
            price_unit=latest_row["price_unit"],
            max_age_hours=self.max_age_hours,
            reference_now=reference_now,
        )
        return {
            **fresh,
            "total_records": len(rows),
            "crops_available": sorted({r["crop"] for r in rows}),
            "districts_available": sorted({r["district"] for r in rows}),
            "live_provider_configured": self.provider.is_configured,
            "max_age_hours_configured": get_configured_max_age_hours(self.max_age_hours),
            "last_ingestion_run": dict(last_run) if last_run else None,
        }
