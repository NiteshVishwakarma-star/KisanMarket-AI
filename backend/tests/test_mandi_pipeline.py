import os
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from freshness import evaluate_data_freshness  # noqa: E402
from mandi_service import (  # noqa: E402
    DataGovMandiProvider,
    PersistentMandiService,
    normalize_unit_and_price,
    validate_mandi_row,
)
from predictor import (  # noqa: E402
    PricePredictor,
    build_horizon_dataset,
    train_and_evaluate_horizons,
)
from recommendation import generate_selling_advice  # noqa: E402
import workhim  # noqa: E402


def _make_csv(tmp_path: Path, rows: list[str]) -> str:
    csv_file = tmp_path / "mandi.csv"
    header = "date,mandi_name,district,crop,modal_price,latitude,longitude\n"
    csv_file.write_text(header + "\n".join(rows) + "\n", encoding="utf-8")
    return str(csv_file)


class TestMandiPipeline(unittest.TestCase):
    def test_1_latest_record_selection(self):
        with tempfile.TemporaryDirectory() as d:
            tmp_path = Path(d)
            csv_path = _make_csv(
                tmp_path,
                [
                    "2026-12-01,APMC Pune,Pune,Tomato,2100,18.52,73.85",
                    "2026-12-05,APMC Pune,Pune,Tomato,2450,18.52,73.85",
                    "2026-12-03,APMC Pune,Pune,Tomato,2300,18.52,73.85",
                ],
            )
            svc = PersistentMandiService(db_path=str(tmp_path / "test.db"), csv_path=csv_path)
            ref_now = datetime(2026, 12, 6, 8, 0, tzinfo=timezone.utc)
            summary = svc.get_latest_price_summary(crop="Tomato", district="Pune", reference_now=ref_now)
            self.assertTrue(summary["available"])
            self.assertEqual(summary["latest_date"], "2026-12-05")
            self.assertEqual(summary["current_modal_price_per_quintal"], 2450.0)
            self.assertEqual(summary["current_modal_price_per_kg"], 24.50)
            self.assertFalse(summary["is_stale"])

    def test_2_and_3_csv_refresh_and_duplicate_prevention(self):
        with tempfile.TemporaryDirectory() as d:
            tmp_path = Path(d)
            csv_path = _make_csv(
                tmp_path,
                [
                    "2026-12-01,APMC Nashik,Nashik,Onion,1800,19.99,73.78",
                    "2026-12-01,APMC Nashik,Nashik,Onion,1800,19.99,73.78",
                ],
            )
            svc = PersistentMandiService(db_path=str(tmp_path / "test.db"), csv_path=csv_path)
            self.assertEqual(len(svc.query_records(crop="Onion", district="Nashik")), 1)

            _make_csv(
                tmp_path,
                [
                    "2026-12-01,APMC Nashik,Nashik,Onion,1800,19.99,73.78",
                    "2026-12-10,APMC Nashik,Nashik,Onion,2020,19.99,73.78",
                ],
            )
            os.utime(csv_path, (os.path.getatime(csv_path) + 5, os.path.getmtime(csv_path) + 5))
            svc.sync_from_csv_if_changed()
            rows = svc.query_records(crop="Onion", district="Nashik")
            self.assertEqual(len(rows), 2)
            self.assertEqual(rows[-1]["modal_price"], 2020.0)

    def test_4_stale_data_detection_separates_fetch_from_publish_date(self):
        res = evaluate_data_freshness(
            source="Agmarknet",
            latest_data_date="2026-09-01",
            last_successful_fetch="2026-12-14T10:00:00Z",
            fetched_at="2026-12-14T10:00:00Z",
            mandi_name="APMC Pune",
            crop="Tomato",
            district="Pune",
            max_age_hours=48.0,
            reference_now=datetime(2026, 12, 14, 10, 0, tzinfo=timezone.utc),
        )
        self.assertTrue(res["is_stale"])
        self.assertEqual(res["status_label"], "STALE_HISTORICAL")
        self.assertGreater(res["data_age_hours"], 2000)
        self.assertEqual(res["latest_data_date"], "2026-09-01")
        self.assertIn("STALE DATA", res["freshness_message"])

    def test_5_and_6_missing_crop_and_missing_district_no_substitution(self):
        with tempfile.TemporaryDirectory() as d:
            tmp_path = Path(d)
            csv_path = _make_csv(
                tmp_path,
                ["2026-12-13,APMC Pune,Pune,Tomato,2500,18.52,73.85"],
            )
            svc = PersistentMandiService(db_path=str(tmp_path / "test.db"), csv_path=csv_path)

            missing_crop = svc.get_latest_price_summary(crop="Saffron", district="Pune")
            self.assertFalse(missing_crop["available"])
            self.assertIsNone(missing_crop.get("current_modal_price_per_quintal"))

            missing_district = svc.get_latest_price_summary(crop="Tomato", district="Nagpur")
            self.assertFalse(missing_district["available"])
            self.assertIsNone(missing_district.get("current_modal_price_per_quintal"))

    def test_7_price_unit_validation_and_boundary_conversion(self):
        self.assertEqual(normalize_unit_and_price(2500, "Rs/Quintal"), (2500.0, "Rs/Quintal"))
        self.assertEqual(normalize_unit_and_price(25.5, "Rs/kg"), (2550.0, "Rs/Quintal"))
        self.assertIsNone(normalize_unit_and_price(-100, "Rs/Quintal"))
        self.assertIsNone(normalize_unit_and_price(200, "Rs/Dozen"))

        bad_row = validate_mandi_row(
            {"date": "invalid-date", "crop": "Onion", "district": "Nashik", "mandi_name": "APMC", "modal_price": 2000},
            default_source="test",
            fetched_at="2026-12-14T00:00:00Z",
        )
        self.assertIsNone(bad_row)

    def test_8_9_10_13_chronological_ml_horizons_baselines_and_insufficient_data(self):
        with tempfile.TemporaryDirectory() as d:
            tmp_path = Path(d)
            repo_csv = str(BACKEND_DIR / "mandi_data.csv")
            small_svc = PersistentMandiService(db_path=str(tmp_path / "small.db"), csv_path=repo_csv)
            small_res = train_and_evaluate_horizons(
                small_svc.get_all_dataframe_rows(),
                bundle_path=str(tmp_path / "small.joblib"),
                metadata_path=str(tmp_path / "small_meta.json"),
            )
            self.assertFalse(small_res["promoted"])

            small_pred_svc = PricePredictor(
                mandi_service=small_svc,
                bundle_path=str(tmp_path / "small.joblib"),
                metadata_path=str(tmp_path / "small_meta.json"),
            )
            no_ml = small_pred_svc.predict_future_price(crop="Tomato", district="Pune", horizon_days=3)
            self.assertEqual(no_ml["prediction_status"], "insufficient_historical_data")
            self.assertIsNone(no_ml["predicted_price"])

            start = datetime(2026, 10, 1, tzinfo=timezone.utc)
            lines = []
            for day in range(50):
                dt = (start + timedelta(days=day)).strftime("%Y-%m-%d")
                tomato_price = 2200 + (day * 8) + ((day % 7) * 20)
                onion_price = 1850 + (day * 5) + ((day % 5) * 15)
                lines.append(f"{dt},APMC Pune,Pune,Tomato,{tomato_price},18.52,73.85")
                lines.append(f"{dt},APMC Nashik,Nashik,Onion,{onion_price},19.99,73.78")

            rich_csv = _make_csv(tmp_path, lines)
            rich_svc = PersistentMandiService(db_path=str(tmp_path / "rich.db"), csv_path=rich_csv)
            bundle_path = str(tmp_path / "rich.joblib")
            meta_path = str(tmp_path / "rich_meta.json")

            rows = rich_svc.get_all_dataframe_rows()
            ds1, _ = build_horizon_dataset(rows, horizon_days=1)
            ds7, _ = build_horizon_dataset(rows, horizon_days=7)
            self.assertFalse(ds1.empty)
            self.assertFalse(ds7.empty)
            first_origin = ds1.iloc[0]["price_date"]
            row1 = ds1[(ds1["price_date"] == first_origin) & (ds1["crop"] == "Tomato")].iloc[0]
            row7 = ds7[(ds7["price_date"] == first_origin) & (ds7["crop"] == "Tomato")].iloc[0]
            self.assertGreater(row7["target_date"], row1["target_date"])

            train_out = train_and_evaluate_horizons(rows, bundle_path=bundle_path, metadata_path=meta_path)
            self.assertTrue(train_out["promoted"])
            self.assertIsNotNone(train_out["model_version"])
            self.assertIn("1", train_out["metadata"]["horizons"])
            self.assertIn("3", train_out["metadata"]["horizons"])
            self.assertIn("7", train_out["metadata"]["horizons"])
            self.assertIsNotNone(train_out["metadata"]["horizons"]["3"]["rf_metrics"]["mae"])
            self.assertIsNotNone(train_out["metadata"]["horizons"]["3"]["naive_baseline_metrics"]["mae"])

            loaded_predictor = PricePredictor(
                mandi_service=rich_svc,
                bundle_path=bundle_path,
                metadata_path=meta_path,
            )
            status = loaded_predictor.get_model_status()
            self.assertTrue(status["model_loaded"])
            self.assertEqual(status["model_version"], train_out["model_version"])

            pred_3d = loaded_predictor.predict_future_price(
                crop="Tomato",
                district="Pune",
                horizon_days=3,
                reference_now=datetime(2026, 11, 20, 9, 0, tzinfo=timezone.utc),
            )
            pred_7d = loaded_predictor.predict_future_price(
                crop="Tomato",
                district="Pune",
                horizon_days=7,
                reference_now=datetime(2026, 11, 20, 9, 0, tzinfo=timezone.utc),
            )
            self.assertIsNotNone(pred_3d["predicted_price"])
            self.assertIsNotNone(pred_7d["predicted_price"])
            self.assertNotEqual(pred_3d["forecast_date"], pred_7d["forecast_date"])
            self.assertIsNotNone(pred_3d["validation_metrics"])

    def test_11_and_12_failed_provider_retains_last_known_good_cache(self):
        with tempfile.TemporaryDirectory() as d:
            tmp_path = Path(d)
            csv_path = _make_csv(
                tmp_path,
                ["2026-12-10,APMC Lasalgaon,Nashik,Onion,2350,20.14,74.22"],
            )

            class FailingProvider(DataGovMandiProvider):
                @property
                def is_configured(self) -> bool:
                    return True

                def fetch_records(self, **kwargs):
                    return [], "Provider server error HTTP 503"

            svc = PersistentMandiService(
                db_path=str(tmp_path / "cache.db"),
                csv_path=csv_path,
                provider=FailingProvider(api_key="dummy-test-key"),
            )
            res = svc.refresh_from_live_provider(state="Maharashtra", commodity="Onion")
            self.assertFalse(res["success"])
            self.assertEqual(res["status"], "failed")

            summary = svc.get_latest_price_summary(crop="Onion", district="Nashik")
            self.assertTrue(summary["available"])
            self.assertEqual(summary["current_modal_price_per_quintal"], 2350.0)

    def test_14_recommendation_gates_stale_data_and_missing_forecast(self):
        stale_advice = generate_selling_advice(
            crop="Onion",
            current_price=25.0,
            predicted_price=27.0,
            storage_available=True,
            data_is_stale=True,
            prediction_status="ok_stale_data_warning",
            current_price_date="2026-09-01",
        )
        self.assertEqual(stale_advice["action"], "DATA_STALE_HOLD_OFF")
        self.assertFalse(stale_advice["recommendation_reliable"])

        no_forecast_advice = generate_selling_advice(
            crop="Tomato",
            current_price=25.0,
            predicted_price=None,
            storage_available=False,
            data_is_stale=False,
            prediction_status="insufficient_historical_data",
        )
        self.assertEqual(no_forecast_advice["action"], "INSUFFICIENT_FORECAST")
        self.assertFalse(no_forecast_advice["recommendation_reliable"])

    def test_15_fastapi_endpoints_consistency(self):
        client = TestClient(workhim.app)

        r_prices = client.get("/api/mandi-prices?crop=Tomato&district=Pune")
        self.assertEqual(r_prices.status_code, 200)
        d_prices = r_prices.json()
        self.assertEqual(d_prices["price_unit"], "Rs/Quintal")
        self.assertIn("latest_data_date", d_prices)
        self.assertIn("is_stale", d_prices)
        self.assertTrue(d_prices["is_stale"])

        r_hist = client.get("/api/mandi-prices/history?crop=Tomato&district=Pune")
        self.assertEqual(r_hist.status_code, 200)
        self.assertGreaterEqual(len(r_hist.json()["points"]), 4)

        r_pred = client.get("/api/ml/predict-price?crop=Tomato&district=Pune&days_ahead=3")
        self.assertEqual(r_pred.status_code, 200)
        d_pred = r_pred.json()
        self.assertEqual(d_pred["price_unit"], "Rs/Quintal")
        self.assertIn(d_pred["prediction_status"], ("insufficient_historical_data", "ok", "ok_stale_data_warning"))

        r_status = client.get("/api/ml/model-status")
        self.assertEqual(r_status.status_code, 200)
        self.assertTrue(r_status.json()["success"])

        r_fresh = client.get("/api/data/freshness")
        self.assertEqual(r_fresh.status_code, 200)
        self.assertIn("data_age_hours", r_fresh.json())

        r_rec = client.post(
            "/api/recommendations",
            json={"crop": "Tomato", "quantityKg": 500, "qualityGrade": "Grade A", "location": "Pune, Maharashtra"},
        )
        self.assertEqual(r_rec.status_code, 200)
        d_rec = r_rec.json()["data"]
        self.assertFalse(d_rec["recommendationReliable"])
        self.assertIn(d_rec["actionCode"], ("DATA_STALE_HOLD_OFF", "INSUFFICIENT_FORECAST"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
