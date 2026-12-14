from __future__ import annotations

import os
import sys
from typing import Any, Dict, List

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.append(CURRENT_DIR)

from ai_buyer_service import filter_buyers
from mandi_service import PersistentMandiService
from predictor import PricePredictor
from recommendation import generate_selling_advice


def run_farmer_ml_engine(
    crop: str,
    district: str,
    farmer_quantity: float,
    buyer_candidates: List[Dict[str, Any]] | None = None,
    days_ahead: int = 3,
    storage_available: bool = False,
) -> Dict[str, Any]:
    db_path = os.path.join(CURRENT_DIR, "kisanmarket.db")
    csv_path = os.path.join(CURRENT_DIR, "mandi_data.csv")
    mandi_svc = PersistentMandiService(db_path=db_path, csv_path=csv_path)
    predictor = PricePredictor(mandi_service=mandi_svc)

    forecast = predictor.predict_future_price(
        crop=crop,
        district=district,
        horizon_days=days_ahead,
    )

    advice = generate_selling_advice(
        crop=crop,
        current_price=forecast.get("current_price"),
        predicted_price=forecast.get("predicted_price"),
        storage_available=storage_available,
        data_is_stale=bool(forecast.get("data_is_stale", True)),
        prediction_status=str(forecast.get("prediction_status", "unavailable")),
        current_price_date=forecast.get("current_price_date"),
        forecast_date=forecast.get("forecast_date"),
    )

    buyers = buyer_candidates if buyer_candidates is not None else filter_buyers(
        crop=crop, quantity=farmer_quantity, district=district
    )

    return {
        "price_forecast": forecast,
        "recommendation": advice,
        "ranked_buyers": buyers,
    }


if __name__ == "__main__":
    import pprint

    pprint.pprint(run_farmer_ml_engine(crop="Tomato", district="Pune", farmer_quantity=300.0, days_ahead=3))
