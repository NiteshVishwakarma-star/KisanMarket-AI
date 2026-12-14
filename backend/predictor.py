from __future__ import annotations

import json
import math
import os
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

try:
    from mandi_service import PersistentMandiService, STANDARD_UNIT
except ImportError:
    from .mandi_service import PersistentMandiService, STANDARD_UNIT

SUPPORTED_HORIZONS = (1, 3, 7)
MIN_SERIES_OBS_FOR_TRAINING = 18  # Need enough chronological points for lags + 7d horizon + holdout split
MIN_SUPERVISED_SAMPLES_TOTAL = 20
MIN_TEST_SAMPLES = 3

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_ARTIFACTS_DIR = os.path.join(CURRENT_DIR, "artifacts")
DEFAULT_BUNDLE_PATH = os.path.join(DEFAULT_ARTIFACTS_DIR, "price_model_bundle.joblib")
DEFAULT_METADATA_PATH = os.path.join(DEFAULT_ARTIFACTS_DIR, "model_metadata.json")

FEATURE_COLUMNS = [
    "crop",
    "district",
    "current_modal_price",
    "lag_1",
    "lag_2",
    "lag_3",
    "rolling_mean_3",
    "rolling_mean_7",
    "rolling_std_3",
    "pct_change_1",
    "days_since_prev",
    "target_day_of_week",
    "target_month",
]


def _regression_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, Optional[float]]:
    if len(y_true) == 0:
        return {"mae": None, "rmse": None, "mape": None}
    err = y_pred - y_true
    mae = float(np.mean(np.abs(err)))
    rmse = float(np.sqrt(np.mean(err ** 2)))
    nonzero = np.abs(y_true) > 1e-6
    mape = float(np.mean(np.abs(err[nonzero] / y_true[nonzero])) * 100.0) if np.any(nonzero) else None
    return {
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
        "mape": round(mape, 2) if mape is not None else None,
    }


def _aggregate_daily_series(rows: List[Dict[str, Any]]) -> pd.DataFrame:
    """
    Aggregate verified records to daily (crop, district, price_date) series sorted chronologically.
    Uses mean modal_price across multiple markets in the same district on the same day without fabricating dates.
    """
    if not rows:
        return pd.DataFrame()
    df = pd.DataFrame(rows)
    df["price_date"] = pd.to_datetime(df["price_date"], errors="coerce")
    df["modal_price"] = pd.to_numeric(df["modal_price"], errors="coerce")
    df = df.dropna(subset=["price_date", "modal_price", "crop", "district"])
    df = df[df["modal_price"] > 0].copy()
    if df.empty:
        return pd.DataFrame()

    df["crop"] = df["crop"].astype(str).str.strip().str.title()
    df["district"] = df["district"].astype(str).str.strip().str.title()

    daily = (
        df.groupby(["crop", "district", "price_date"], as_index=False)["modal_price"]
        .mean()
        .sort_values(["crop", "district", "price_date"])
        .reset_index(drop=True)
    )
    return daily


def _build_causal_features(group: pd.DataFrame) -> pd.DataFrame:
    """Build strictly causal lag, rolling, and gap features as of observation date t (no future leakage)."""
    grp = group.sort_values("price_date").reset_index(drop=True)
    grp["current_modal_price"] = grp["modal_price"]
    grp["lag_1"] = grp["modal_price"].shift(1)
    grp["lag_2"] = grp["modal_price"].shift(2)
    grp["lag_3"] = grp["modal_price"].shift(3)
    grp["rolling_mean_3"] = grp["modal_price"].rolling(window=3, min_periods=3).mean()
    grp["rolling_mean_7"] = grp["modal_price"].rolling(window=7, min_periods=3).mean()
    grp["rolling_std_3"] = grp["modal_price"].rolling(window=3, min_periods=2).std().fillna(0.0)
    grp["pct_change_1"] = ((grp["modal_price"] - grp["lag_1"]) / grp["lag_1"].replace(0, np.nan)).fillna(0.0)
    grp["days_since_prev"] = grp["price_date"].diff().dt.days.fillna(1).clip(lower=1)
    return grp


def build_horizon_dataset(
    rows: List[Dict[str, Any]],
    horizon_days: int,
    max_calendar_tolerance_days: int = 2,
) -> Tuple[pd.DataFrame, Dict[str, Dict[str, Any]]]:
    """
    Build supervised training examples where target at row t is the REAL future price observed at t + horizon_days
    (matching exact calendar target window [horizon_days, horizon_days + max_calendar_tolerance_days] when daily ticks skip weekends).
    Never labels a 1-step shift as a 3-day or 7-day forecast.
    """
    daily = _aggregate_daily_series(rows)
    if daily.empty:
        return pd.DataFrame(), {}

    supervised_frames: List[pd.DataFrame] = []
    series_diagnostics: Dict[str, Dict[str, Any]] = {}

    for (crop, district), grp in daily.groupby(["crop", "district"]):
        key = f"{crop}::{district}"
        featured = _build_causal_features(grp)
        n_obs = len(featured)

        if n_obs < MIN_SERIES_OBS_FOR_TRAINING:
            series_diagnostics[key] = {
                "crop": crop,
                "district": district,
                "observations": n_obs,
                "required_observations": MIN_SERIES_OBS_FOR_TRAINING,
                "status": "insufficient_historical_data",
            }
            continue

        # Map exact/nearest valid future trading date >= t + horizon_days (within tolerance)
        date_to_price = dict(zip(featured["price_date"], featured["modal_price"]))
        targets: List[Optional[float]] = []
        target_dates: List[Optional[pd.Timestamp]] = []

        for idx, row in featured.iterrows():
            origin_dt = row["price_date"]
            ideal_dt = origin_dt + pd.Timedelta(days=horizon_days)
            found_price = None
            found_dt = None
            for offset in range(0, max_calendar_tolerance_days + 1):
                cand = ideal_dt + pd.Timedelta(days=offset)
                if cand in date_to_price:
                    found_price = float(date_to_price[cand])
                    found_dt = cand
                    break
            targets.append(found_price)
            target_dates.append(found_dt)

        featured["target_price"] = targets
        featured["target_date"] = target_dates
        featured["target_day_of_week"] = (featured["price_date"] + pd.Timedelta(days=horizon_days)).dt.dayofweek
        featured["target_month"] = (featured["price_date"] + pd.Timedelta(days=horizon_days)).dt.month

        valid_rows = featured.dropna(
            subset=["lag_1", "lag_2", "lag_3", "rolling_mean_3", "rolling_mean_7", "target_price"]
        ).copy()

        series_diagnostics[key] = {
            "crop": crop,
            "district": district,
            "observations": n_obs,
            "supervised_samples": len(valid_rows),
            "required_observations": MIN_SERIES_OBS_FOR_TRAINING,
            "status": "eligible" if len(valid_rows) >= 8 else "insufficient_supervised_pairs",
        }

        if not valid_rows.empty:
            supervised_frames.append(valid_rows)

    if not supervised_frames:
        return pd.DataFrame(), series_diagnostics

    combined = pd.concat(supervised_frames, ignore_index=True)
    combined = combined.sort_values(["price_date", "crop", "district"]).reset_index(drop=True)
    return combined, series_diagnostics


def train_and_evaluate_horizons(
    rows: List[Dict[str, Any]],
    *,
    bundle_path: str = DEFAULT_BUNDLE_PATH,
    metadata_path: str = DEFAULT_METADATA_PATH,
    horizons: Tuple[int, ...] = SUPPORTED_HORIZONS,
) -> Dict[str, Any]:
    """
    Train, chronologically validate, benchmark against Naive Persistence & Moving Average baselines,
    and promote models ONLY when chronological holdout metrics are valid.
    """
    trained_at = datetime.now(timezone.utc).isoformat()
    model_version = datetime.now(timezone.utc).strftime("v%Y%m%d.%H%M%S")

    daily = _aggregate_daily_series(rows)
    if daily.empty:
        return {
            "success": False,
            "promoted": False,
            "status": "no_training_data",
            "message": "No valid historical rows found in mandi database.",
        }

    train_start = daily["price_date"].min().strftime("%Y-%m-%d")
    train_end = daily["price_date"].max().strftime("%Y-%m-%d")

    horizon_models: Dict[int, Dict[str, Any]] = {}
    horizon_reports: Dict[str, Any] = {}
    all_series_metrics: List[Dict[str, Any]] = []
    any_promoted = False

    for h in horizons:
        dataset, diagnostics = build_horizon_dataset(rows, horizon_days=h)
        if len(dataset) < MIN_SUPERVISED_SAMPLES_TOTAL:
            horizon_reports[str(h)] = {
                "horizon_days": h,
                "status": "insufficient_historical_data",
                "supervised_samples": int(len(dataset)),
                "required_samples": MIN_SUPERVISED_SAMPLES_TOTAL,
                "series_diagnostics": diagnostics,
            }
            continue

        # Strict chronological split across unique origin dates (~70% train+val, ~30% holdout test)
        unique_dates = sorted(dataset["price_date"].unique())
        if len(unique_dates) < 6:
            horizon_reports[str(h)] = {
                "horizon_days": h,
                "status": "insufficient_historical_dates",
                "unique_dates": len(unique_dates),
                "series_diagnostics": diagnostics,
            }
            continue

        split_idx = max(3, int(math.floor(len(unique_dates) * 0.72)))
        split_idx = min(split_idx, len(unique_dates) - 2)
        cutoff_date = unique_dates[split_idx]

        train_df = dataset[dataset["price_date"] < cutoff_date].copy()
        test_df = dataset[dataset["price_date"] >= cutoff_date].copy()

        if len(train_df) < 10 or len(test_df) < MIN_TEST_SAMPLES:
            horizon_reports[str(h)] = {
                "horizon_days": h,
                "status": "insufficient_holdout_samples",
                "train_samples": int(len(train_df)),
                "test_samples": int(len(test_df)),
            }
            continue

        X_train = train_df[FEATURE_COLUMNS]
        y_train = train_df["target_price"].to_numpy(dtype=float)
        X_test = test_df[FEATURE_COLUMNS]
        y_test = test_df["target_price"].to_numpy(dtype=float)

        preprocessor = ColumnTransformer(
            transformers=[("cat", OneHotEncoder(handle_unknown="ignore"), ["crop", "district"])],
            remainder="passthrough",
        )
        rf_pipeline = Pipeline(
            [
                ("prep", preprocessor),
                (
                    "regressor",
                    RandomForestRegressor(
                        n_estimators=120,
                        max_depth=8,
                        min_samples_leaf=2,
                        random_state=42,
                    ),
                ),
            ]
        )
        rf_pipeline.fit(X_train, y_train)
        rf_preds = rf_pipeline.predict(X_test)
        naive_preds = test_df["current_modal_price"].to_numpy(dtype=float)
        ma3_preds = test_df["rolling_mean_3"].to_numpy(dtype=float)

        rf_metrics = _regression_metrics(y_test, rf_preds)
        naive_metrics = _regression_metrics(y_test, naive_preds)
        ma3_metrics = _regression_metrics(y_test, ma3_preds)

        # Compare model vs baselines honestly on chronological holdout test
        rf_mae = rf_metrics["mae"] or float("inf")
        naive_mae = naive_metrics["mae"] or float("inf")
        ma3_mae = ma3_metrics["mae"] or float("inf")
        best_baseline_name = "naive_persistence" if naive_mae <= ma3_mae else "moving_average_3"
        best_baseline_mae = min(naive_mae, ma3_mae)
        beats_baseline = rf_mae < best_baseline_mae

        # Per (crop, district) chronological test breakdown
        per_pair_metrics: Dict[str, Dict[str, Any]] = {}
        for (c_name, d_name), grp_test in test_df.groupby(["crop", "district"]):
            idx_mask = grp_test.index
            pos = [test_df.index.get_loc(i) for i in idx_mask]
            yt = y_test[pos]
            yp_rf = rf_preds[pos]
            yp_naive = naive_preds[pos]
            yp_ma3 = ma3_preds[pos]

            m_rf = _regression_metrics(yt, yp_rf)
            m_nv = _regression_metrics(yt, yp_naive)
            m_ma = _regression_metrics(yt, yp_ma3)
            pair_beats = (m_rf["mae"] or float("inf")) < min(
                m_nv["mae"] or float("inf"), m_ma["mae"] or float("inf")
            )
            chosen_for_pair = "RandomForestRegressor" if pair_beats else (
                "NaivePersistenceBaseline"
                if (m_nv["mae"] or float("inf")) <= (m_ma["mae"] or float("inf"))
                else "MovingAverage3Baseline"
            )
            entry = {
                "crop": c_name,
                "district": d_name,
                "horizon_days": h,
                "test_samples": int(len(yt)),
                "rf_metrics": m_rf,
                "naive_baseline_metrics": m_nv,
                "ma3_baseline_metrics": m_ma,
                "beats_baseline": pair_beats,
                "selected_strategy": chosen_for_pair,
            }
            per_pair_metrics[f"{c_name}::{d_name}"] = entry
            all_series_metrics.append(entry)

        selected_model_name = "RandomForestRegressor" if beats_baseline else best_baseline_name

        horizon_models[h] = {
            "pipeline": rf_pipeline,
            "selected_model": selected_model_name,
            "beats_baseline": beats_baseline,
            "per_pair_metrics": per_pair_metrics,
            "rf_metrics": rf_metrics,
            "naive_metrics": naive_metrics,
            "ma3_metrics": ma3_metrics,
            "train_samples": int(len(train_df)),
            "test_samples": int(len(test_df)),
            "qualified_pairs": sorted(per_pair_metrics.keys()),
        }
        horizon_reports[str(h)] = {
            "horizon_days": h,
            "status": "trained_and_validated",
            "selected_model": selected_model_name,
            "beats_baseline": beats_baseline,
            "train_samples": int(len(train_df)),
            "test_samples": int(len(test_df)),
            "rf_metrics": rf_metrics,
            "naive_baseline_metrics": naive_metrics,
            "ma3_baseline_metrics": ma3_metrics,
            "per_pair_metrics": per_pair_metrics,
            "series_diagnostics": diagnostics,
        }
        any_promoted = True

    metadata = {
        "model_version": model_version if any_promoted else None,
        "trained_at": trained_at,
        "train_data_start": train_start,
        "train_data_end": train_end,
        "total_daily_rows": int(len(daily)),
        "promoted": any_promoted,
        "price_unit": STANDARD_UNIT,
        "min_series_observations_required": MIN_SERIES_OBS_FOR_TRAINING,
        "horizons": horizon_reports,
    }

    os.makedirs(os.path.dirname(os.path.abspath(metadata_path)), exist_ok=True)
    if any_promoted:
        bundle = {
            "model_version": model_version,
            "trained_at": trained_at,
            "train_data_start": train_start,
            "train_data_end": train_end,
            "horizon_models": horizon_models,
            "metadata": metadata,
        }
        joblib.dump(bundle, bundle_path)
    # Always write evaluation metadata report safely (preserving existing trained bundle if insufficient data)
    with open(metadata_path, "w", encoding="utf-8") as fh:
        json.dump(metadata, fh, indent=2)

    return {
        "success": True,
        "promoted": any_promoted,
        "model_version": model_version if any_promoted else None,
        "trained_at": trained_at,
        "train_data_start": train_start,
        "train_data_end": train_end,
        "metadata": metadata,
        "per_series_records": all_series_metrics,
    }


class PricePredictor:
    """
    Freshness-aware, leakage-free multi-horizon price forecasting service.
    Loads saved model artifacts without training on module import or per request.
    """

    def __init__(
        self,
        mandi_service: Optional[PersistentMandiService] = None,
        bundle_path: str = DEFAULT_BUNDLE_PATH,
        metadata_path: str = DEFAULT_METADATA_PATH,
    ):
        self.mandi_service = mandi_service
        self.bundle_path = bundle_path
        self.metadata_path = metadata_path
        self._bundle: Optional[Dict[str, Any]] = None
        self._metadata: Optional[Dict[str, Any]] = None
        self.load_saved_model()

    def load_saved_model(self) -> bool:
        loaded = False
        if os.path.exists(self.bundle_path):
            try:
                self._bundle = joblib.load(self.bundle_path)
                loaded = True
            except Exception:
                self._bundle = None
        if os.path.exists(self.metadata_path):
            try:
                with open(self.metadata_path, "r", encoding="utf-8") as fh:
                    self._metadata = json.load(fh)
            except Exception:
                self._metadata = None
        return loaded

    def get_model_status(self) -> Dict[str, Any]:
        if not self._bundle:
            return {
                "model_loaded": False,
                "model_version": None,
                "model_trained_at": self._metadata.get("trained_at") if self._metadata else None,
                "train_data_start": self._metadata.get("train_data_start") if self._metadata else None,
                "train_data_end": self._metadata.get("train_data_end") if self._metadata else None,
                "price_unit": STANDARD_UNIT,
                "status": "insufficient_historical_data" if self._metadata else "not_trained",
                "evaluation_report": self._metadata or {},
            }
        return {
            "model_loaded": True,
            "model_version": self._bundle.get("model_version"),
            "model_trained_at": self._bundle.get("trained_at"),
            "train_data_start": self._bundle.get("train_data_start"),
            "train_data_end": self._bundle.get("train_data_end"),
            "price_unit": STANDARD_UNIT,
            "supported_horizons": sorted(int(k) for k in self._bundle.get("horizon_models", {}).keys()),
            "status": "ready",
            "evaluation_report": self._bundle.get("metadata", {}),
        }

    def predict_future_price(
        self,
        *,
        crop: str,
        district: str,
        horizon_days: int = 3,
        mandi_name: Optional[str] = None,
        reference_now: Optional[datetime] = None,
    ) -> Dict[str, Any]:
        clean_crop = crop.strip().title()
        if clean_crop.lower() == "red onion":
            clean_crop = "Onion"
        clean_district = district.strip().title()

        if horizon_days not in SUPPORTED_HORIZONS:
            return {
                "crop": clean_crop,
                "district": clean_district,
                "mandi": mandi_name,
                "price_unit": STANDARD_UNIT,
                "forecast_days": horizon_days,
                "predicted_price": None,
                "prediction_status": "unsupported_horizon",
                "status_message": f"Only {SUPPORTED_HORIZONS} day horizons are trained and validated.",
            }

        if self.mandi_service is None:
            return {
                "crop": clean_crop,
                "district": clean_district,
                "mandi": mandi_name,
                "price_unit": STANDARD_UNIT,
                "forecast_days": horizon_days,
                "predicted_price": None,
                "prediction_status": "service_unavailable",
                "status_message": "Mandi data service not initialized.",
            }

        summary = self.mandi_service.get_latest_price_summary(
            crop=clean_crop,
            district=clean_district,
            mandi=mandi_name,
            reference_now=reference_now,
        )
        if not summary.get("available"):
            return {
                "crop": clean_crop,
                "district": clean_district,
                "mandi": mandi_name,
                "price_unit": STANDARD_UNIT,
                "current_price": None,
                "current_price_per_kg": None,
                "current_price_date": None,
                "predicted_price": None,
                "predicted_price_per_kg": None,
                "forecast_date": None,
                "forecast_days": horizon_days,
                "expected_change_percent": None,
                "forecast_trend": "Unavailable",
                "model_name": None,
                "model_version": self._bundle.get("model_version") if self._bundle else None,
                "model_trained_at": self._bundle.get("trained_at") if self._bundle else None,
                "data_source": summary.get("source"),
                "data_is_stale": True,
                "data_age_hours": summary.get("data_age_hours"),
                "last_successful_fetch": summary.get("last_successful_fetch"),
                "fetched_at": summary.get("fetched_at"),
                "validation_metrics": None,
                "prediction_status": "no_market_data",
                "status_message": summary.get("error"),
            }

        latest_date_str = summary["latest_date"]
        latest_dt = pd.to_datetime(latest_date_str)
        forecast_dt = latest_dt + pd.Timedelta(days=horizon_days)
        forecast_date_str = forecast_dt.strftime("%Y-%m-%d")
        current_price = float(summary["current_modal_price_per_quintal"])

        series_rows = self.mandi_service.query_records(crop=clean_crop, district=clean_district)
        daily = _aggregate_daily_series(series_rows)
        pair_key = f"{clean_crop}::{clean_district}"

        horizon_entry = None
        if self._bundle and "horizon_models" in self._bundle:
            horizon_entry = self._bundle["horizon_models"].get(horizon_days) or self._bundle["horizon_models"].get(
                str(horizon_days)
            )

        if (
            not self._bundle
            or horizon_entry is None
            or len(daily) < MIN_SERIES_OBS_FOR_TRAINING
            or pair_key not in horizon_entry.get("per_pair_metrics", {})
        ):
            return {
                "crop": summary["crop"],
                "district": summary["district"],
                "mandi": summary["mandi_name"],
                "price_unit": STANDARD_UNIT,
                "current_price": current_price,
                "current_price_per_kg": round(current_price / 100.0, 2),
                "current_price_date": latest_date_str,
                "predicted_price": None,
                "predicted_price_per_kg": None,
                "forecast_date": forecast_date_str,
                "forecast_days": horizon_days,
                "expected_change_percent": None,
                "forecast_trend": "Unavailable",
                "model_name": None,
                "model_version": self._bundle.get("model_version") if self._bundle else None,
                "model_trained_at": self._bundle.get("trained_at") if self._bundle else None,
                "data_source": summary["source"],
                "data_is_stale": summary["is_stale"],
                "data_age_hours": summary["data_age_hours"],
                "last_successful_fetch": summary["last_successful_fetch"],
                "fetched_at": summary["fetched_at"],
                "validation_metrics": {
                    "observations_available": int(len(daily)),
                    "observations_required": MIN_SERIES_OBS_FOR_TRAINING,
                },
                "prediction_status": "insufficient_historical_data",
                "status_message": (
                    f"Insufficient verified chronological history for {summary['crop']} in {summary['district']} "
                    f"({len(daily)} observations found; at least {MIN_SERIES_OBS_FOR_TRAINING} required for validated "
                    f"{horizon_days}-day ML forecasting). Refusing to fabricate a prediction."
                ),
            }

        featured = _build_causal_features(daily).dropna(
            subset=["lag_1", "lag_2", "lag_3", "rolling_mean_3", "rolling_mean_7"]
        )
        if featured.empty:
            return {
                "crop": summary["crop"],
                "district": summary["district"],
                "mandi": summary["mandi_name"],
                "price_unit": STANDARD_UNIT,
                "current_price": current_price,
                "current_price_per_kg": round(current_price / 100.0, 2),
                "current_price_date": latest_date_str,
                "predicted_price": None,
                "predicted_price_per_kg": None,
                "forecast_date": forecast_date_str,
                "forecast_days": horizon_days,
                "expected_change_percent": None,
                "forecast_trend": "Unavailable",
                "model_name": None,
                "model_version": self._bundle.get("model_version"),
                "model_trained_at": self._bundle.get("trained_at"),
                "data_source": summary["source"],
                "data_is_stale": summary["is_stale"],
                "data_age_hours": summary["data_age_hours"],
                "last_successful_fetch": summary["last_successful_fetch"],
                "fetched_at": summary["fetched_at"],
                "validation_metrics": None,
                "prediction_status": "insufficient_historical_data",
                "status_message": "Not enough lag observations to compute causal features.",
            }

        latest_feat = featured.iloc[-1]
        pair_meta = horizon_entry["per_pair_metrics"][pair_key]
        selected_strategy = pair_meta["selected_strategy"]

        if selected_strategy == "RandomForestRegressor":
            X_pred = pd.DataFrame(
                [
                    {
                        "crop": summary["crop"],
                        "district": summary["district"],
                        "current_modal_price": float(latest_feat["current_modal_price"]),
                        "lag_1": float(latest_feat["lag_1"]),
                        "lag_2": float(latest_feat["lag_2"]),
                        "lag_3": float(latest_feat["lag_3"]),
                        "rolling_mean_3": float(latest_feat["rolling_mean_3"]),
                        "rolling_mean_7": float(latest_feat["rolling_mean_7"]),
                        "rolling_std_3": float(latest_feat["rolling_std_3"]),
                        "pct_change_1": float(latest_feat["pct_change_1"]),
                        "days_since_prev": float(latest_feat["days_since_prev"]),
                        "target_day_of_week": int(forecast_dt.dayofweek),
                        "target_month": int(forecast_dt.month),
                    }
                ]
            )
            pred_price = round(float(horizon_entry["pipeline"].predict(X_pred)[0]), 2)
        elif selected_strategy == "MovingAverage3Baseline":
            pred_price = round(float(latest_feat["rolling_mean_3"]), 2)
        else:
            pred_price = round(float(latest_feat["current_modal_price"]), 2)

        change_pct = round(((pred_price - current_price) / current_price) * 100.0, 2)
        if abs(change_pct) < 0.25:
            trend = "Stable"
        elif change_pct > 0:
            trend = "Upward"
        else:
            trend = "Downward"

        pred_status = "ok_stale_data_warning" if summary["is_stale"] else "ok"
        status_msg = (
            summary["freshness_message"]
            if summary["is_stale"]
            else f"Validated {horizon_days}-day forecast from {selected_strategy}."
        )

        return {
            "crop": summary["crop"],
            "district": summary["district"],
            "mandi": summary["mandi_name"],
            "price_unit": STANDARD_UNIT,
            "current_price": current_price,
            "current_price_per_kg": round(current_price / 100.0, 2),
            "current_price_date": latest_date_str,
            "predicted_price": pred_price,
            "predicted_price_per_kg": round(pred_price / 100.0, 2),
            "forecast_date": forecast_date_str,
            "forecast_days": horizon_days,
            "expected_change_percent": change_pct,
            "forecast_trend": trend,
            "model_name": selected_strategy,
            "model_version": self._bundle.get("model_version"),
            "model_trained_at": self._bundle.get("trained_at"),
            "train_data_start": self._bundle.get("train_data_start"),
            "train_data_end": self._bundle.get("train_data_end"),
            "data_source": summary["source"],
            "data_is_stale": summary["is_stale"],
            "data_age_hours": summary["data_age_hours"],
            "last_successful_fetch": summary["last_successful_fetch"],
            "fetched_at": summary["fetched_at"],
            "validation_metrics": pair_meta,
            "prediction_status": pred_status,
            "status_message": status_msg,
        }
