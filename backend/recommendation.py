# ============================================================
# RECOMMENDATION & SELL-TIMING LOGIC (FRESHNESS & FORECAST AWARE)
# ============================================================

from typing import Optional

CROP_DATA = {
    "tomato": {"perishability": 0.95, "storage_days": 2},
    "onion": {"perishability": 0.30, "storage_days": 60},
    "red onion": {"perishability": 0.30, "storage_days": 60},
    "soybean": {"perishability": 0.15, "storage_days": 90},
    "soyabean": {"perishability": 0.15, "storage_days": 90},
    "potato": {"perishability": 0.45, "storage_days": 30},
    "wheat": {"perishability": 0.10, "storage_days": 180},
    "rice": {"perishability": 0.10, "storage_days": 180},
    "maize": {"perishability": 0.20, "storage_days": 120},
    "cotton": {"perishability": 0.15, "storage_days": 150},
    "banana": {"perishability": 0.90, "storage_days": 3},
}


def generate_selling_advice(
    crop: str,
    current_price: Optional[float],
    predicted_price: Optional[float],
    storage_available: bool = False,
    *,
    data_is_stale: bool = False,
    prediction_status: str = "ok",
    current_price_date: Optional[str] = None,
    forecast_date: Optional[str] = None,
) -> dict:
    """
    Generate a selling recommendation ONLY when verified current price, forecast horizon,
    and fresh data are available. Never issues confident hold/sell scores on stale or missing forecasts.
    """
    clean_crop = (crop or "").strip().lower()
    if clean_crop == "red onion":
        clean_crop = "onion"

    if clean_crop not in CROP_DATA:
        return {
            "action": "UNAVAILABLE",
            "recommendation_reliable": False,
            "expected_change_percent": None,
            "reasoning": f"Crop '{crop}' is not supported by the recommendation system.",
        }

    if current_price is None or current_price <= 0:
        return {
            "action": "UNAVAILABLE",
            "recommendation_reliable": False,
            "expected_change_percent": None,
            "reasoning": "Verified current mandi price is unavailable.",
        }

    if data_is_stale:
        return {
            "action": "DATA_STALE_HOLD_OFF",
            "recommendation_reliable": False,
            "expected_change_percent": None,
            "reasoning": (
                f"Mandi market data dated {current_price_date or 'unknown'} is stale. "
                "Cannot issue a reliable SELL NOW or HOLD decision until recent mandi prices are ingested. "
                "Confirm live local APMC auction rates before selling."
            ),
        }

    if predicted_price is None or prediction_status not in ("ok", "ok_stale_data_warning"):
        crop_info = CROP_DATA[clean_crop]
        return {
            "action": "INSUFFICIENT_FORECAST",
            "recommendation_reliable": False,
            "expected_change_percent": None,
            "reasoning": (
                f"ML forecast for {crop.title()} is currently unavailable ({prediction_status}). "
                f"Estimated storage tolerance for {crop.title()} is ~{crop_info['storage_days']} days; "
                "evaluate immediate local mandi demand rather than relying on unvalidated forecasts."
            ),
        }

    crop_info = CROP_DATA[clean_crop]
    perishability = crop_info["perishability"]
    storage_days = crop_info["storage_days"]

    price_change = round(((predicted_price - current_price) / current_price) * 100.0, 2)

    if price_change <= -10:
        price_score = 0
    elif price_change <= -5:
        price_score = 10
    elif price_change < 0:
        price_score = 25
    elif price_change < 3:
        price_score = 35
    elif price_change < 7:
        price_score = 55
    elif price_change < 10:
        price_score = 70
    elif price_change < 15:
        price_score = 85
    else:
        price_score = 100

    perishability_score = (1 - perishability) * 100
    storage_score = 100 if storage_available else 20

    recommendation_score = round(
        max(0.0, min(100.0, price_score * 0.60 + perishability_score * 0.25 + storage_score * 0.15)),
        2,
    )

    if recommendation_score <= 35:
        action = "SELL_NOW"
    elif recommendation_score <= 65:
        action = "PARTIAL_SELL"
    else:
        action = "HOLD"

    if price_change < -5:
        action = "SELL_NOW"
    elif perishability >= 0.80 and not storage_available and price_change < 10:
        action = "SELL_NOW"

    horizon_label = f" by {forecast_date}" if forecast_date else ""
    if price_change > 0:
        price_text = f"Forecast indicates +{price_change:.1f}% change{horizon_label}"
    elif price_change < 0:
        price_text = f"Forecast indicates {price_change:.1f}% decline{horizon_label}"
    else:
        price_text = f"Forecast indicates flat price stability{horizon_label}"

    if action == "SELL_NOW":
        if price_change < -5:
            reasoning = f"{price_text}. Selling now is recommended to reduce downside price risk."
        elif perishability >= 0.80 and not storage_available:
            reasoning = (
                f"{price_text}. {crop.title()} is highly perishable (storage life ~{storage_days} days) "
                "and storage is unavailable; selling promptly minimizes spoilage."
            )
        else:
            reasoning = f"{price_text}. Holding upside does not outweigh spoilage/market risk."
    elif action == "PARTIAL_SELL":
        reasoning = (
            f"{price_text}. Storage {'is' if storage_available else 'is not'} available; "
            "selling part of the lot locks current cash flow while limiting exposure."
        )
    else:
        reasoning = (
            f"{price_text}. Expected gain may justify holding up to ~{storage_days} days "
            "given storage availability and low perishability."
        )

    return {
        "action": action,
        "recommendation_reliable": True,
        "recommendation_score": recommendation_score,
        "expected_change_percent": price_change,
        "reasoning": reasoning,
    }
