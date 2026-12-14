import os
from typing import Optional, List
from fastapi import FastAPI, HTTPException, Header, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import firebase_admin
from firebase_admin import auth as fb_auth, credentials as fb_credentials

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
except ImportError:
    pass

# Initialize Firebase Admin SDK
try:
    if not firebase_admin._apps:
        service_account_path = os.environ.get("FIREBASE_SERVICE_ACCOUNT_PATH") or os.path.join(
            os.path.dirname(os.path.abspath(__file__)), "serviceAccountKey.json"
        )
        if os.path.exists(service_account_path):
            cred = fb_credentials.Certificate(service_account_path)
            firebase_admin.initialize_app(cred)
        elif os.environ.get("FIREBASE_CLIENT_EMAIL") and os.environ.get("FIREBASE_PRIVATE_KEY"):
            private_key = os.environ.get("FIREBASE_PRIVATE_KEY", "").replace("\\n", "\n")
            cred = fb_credentials.Certificate(
                {
                    "type": "service_account",
                    "project_id": os.environ.get("FIREBASE_PROJECT_ID"),
                    "client_email": os.environ.get("FIREBASE_CLIENT_EMAIL"),
                    "private_key": private_key,
                }
            )
            firebase_admin.initialize_app(cred)
        else:
            firebase_admin.initialize_app()
except Exception as e:
    print(f"[Firebase Admin Notice: {e}]")

try:
    from ai_buyer_service import filter_buyers, ask_gemini_advisory
    import database as db
    from mandi_service import PersistentMandiService, haversine_km, STANDARD_UNIT
    from predictor import (
        DEFAULT_BUNDLE_PATH,
        DEFAULT_METADATA_PATH,
        PricePredictor,
        train_and_evaluate_horizons,
    )
    from recommendation import CROP_DATA, generate_selling_advice
except ImportError:
    from .ai_buyer_service import filter_buyers, ask_gemini_advisory
    from . import database as db
    from .mandi_service import PersistentMandiService, haversine_km, STANDARD_UNIT
    from .predictor import (
        DEFAULT_BUNDLE_PATH,
        DEFAULT_METADATA_PATH,
        PricePredictor,
        train_and_evaluate_horizons,
    )
    from .recommendation import CROP_DATA, generate_selling_advice


# --- Request Models ---
class SignupRequest(BaseModel):
    email: str
    password: str
    full_name: str
    mobile: Optional[str] = ""
    state: Optional[str] = "Maharashtra"
    district: Optional[str] = "Nashik"
    village: Optional[str] = ""
    preferred_language: Optional[str] = "HI"
    crops: Optional[str] = "Red Onion, Tomato"
    farm_size: Optional[str] = "5 Acres"


class LoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdateRequest(BaseModel):
    full_name: str
    mobile: Optional[str] = ""
    state: Optional[str] = "Maharashtra"
    district: Optional[str] = "Nashik"
    village: Optional[str] = ""
    preferred_language: Optional[str] = "HI"
    crops: Optional[str] = "Red Onion, Tomato"
    farm_size: Optional[str] = "5 Acres"


class SellListingRequest(BaseModel):
    crop: str
    quantity_kg: float
    expected_price: float
    mandi_location: str
    selling_date: str


class AdvisoryRequest(BaseModel):
    user_message: str
    crop: Optional[str] = "Tomato"
    district: Optional[str] = "Nashik"
    user_name: Optional[str] = ""
    state: Optional[str] = "Maharashtra"
    farm_size: Optional[str] = ""
    crops: Optional[str] = ""


class RecommendationRequest(BaseModel):
    crop: str
    quantityKg: float
    qualityGrade: str
    location: str
    horizonDays: Optional[int] = 3
    storageAvailable: Optional[bool] = None


# --- FastAPI Application ---
app = FastAPI(title="KisanMarket AI - Production Backend API")

cors_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://kisan-market-ai.vercel.app",
]
extra_origin = os.environ.get("ALLOWED_ORIGIN", "").strip()
if extra_origin and extra_origin not in cors_origins:
    cors_origins.append(extra_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_FILE_PATH = os.path.join(CURRENT_DIR, "mandi_data.csv")
DB_FILE_PATH = db.DB_PATH

mandi_service = PersistentMandiService(db_path=DB_FILE_PATH, csv_path=CSV_FILE_PATH)
predictor_service = PricePredictor(
    mandi_service=mandi_service,
    bundle_path=DEFAULT_BUNDLE_PATH,
    metadata_path=DEFAULT_METADATA_PATH,
)


def get_current_user_from_header(authorization: Optional[str] = Header(None)):
    if not authorization:
        return None
    token = authorization.replace("Bearer ", "").strip()

    try:
        if firebase_admin._apps:
            decoded_token = fb_auth.verify_id_token(token)
            uid = decoded_token.get("uid")
            email = decoded_token.get("email", "")
            name = decoded_token.get("name") or (email.split("@")[0].capitalize() if email else "Farmer")

            user = db.get_user_by_token(token)
            if not user:
                user = {
                    "user_id": uid,
                    "email": email,
                    "token": token,
                    "full_name": name,
                    "mobile": "",
                    "state": "Maharashtra",
                    "district": "Nashik",
                    "village": "",
                    "preferred_language": "HI",
                    "crops": "Red Onion, Tomato",
                    "farm_size": "5 Acres",
                }
            return user
    except Exception:
        pass

    return db.get_user_by_token(token)


@app.get("/")
def home():
    freshness = mandi_service.get_system_freshness()
    return {
        "status": "KisanMarket AI Production API is running.",
        "dataset_source": freshness.get("source"),
        "latest_data_date": freshness.get("latest_data_date"),
        "data_is_stale": freshness.get("is_stale"),
        "model_loaded": predictor_service.get_model_status().get("model_loaded"),
        "firebase_admin": len(firebase_admin._apps) > 0,
    }


# --- AUTH ENDPOINTS ---
@app.post("/api/auth/signup")
def signup(req: SignupRequest):
    try:
        user_data = db.create_user(
            email=req.email,
            password=req.password,
            full_name=req.full_name,
            mobile=req.mobile or "",
            state=req.state or "Maharashtra",
            district=req.district or "Nashik",
            village=req.village or "",
            preferred_language=req.preferred_language or "HI",
            crops=req.crops or "Red Onion, Tomato",
            farm_size=req.farm_size or "5 Acres",
        )
        return {"success": True, "token": user_data["token"], "user": user_data}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/auth/login")
def login(req: LoginRequest):
    user_data = db.authenticate_user(email=req.email, password=req.password)
    if not user_data:
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    return {"success": True, "token": user_data["token"], "user": user_data}


@app.get("/api/auth/me")
def get_me(authorization: Optional[str] = Header(None)):
    user = get_current_user_from_header(authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    return {"user": user}


@app.post("/api/auth/logout")
def logout(authorization: Optional[str] = Header(None)):
    return {"success": True, "message": "Logged out successfully."}


# --- PROFILE ENDPOINTS ---
@app.get("/api/user/profile")
def get_profile(authorization: Optional[str] = Header(None)):
    user = get_current_user_from_header(authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    return {"user": user}


@app.put("/api/user/profile")
def update_profile(req: ProfileUpdateRequest, authorization: Optional[str] = Header(None)):
    user = get_current_user_from_header(authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    if isinstance(user.get("user_id"), int):
        updated_user = db.update_user_profile(
            user_id=user["user_id"],
            full_name=req.full_name,
            mobile=req.mobile or "",
            state=req.state or "Maharashtra",
            district=req.district or "Nashik",
            village=req.village or "",
            preferred_language=req.preferred_language or "HI",
            crops=req.crops or "Red Onion, Tomato",
            farm_size=req.farm_size or "5 Acres",
        )
    else:
        updated_user = {**user, "full_name": req.full_name, "mobile": req.mobile, "district": req.district}
    return {"success": True, "user": updated_user}


# --- SELL LISTING ENDPOINTS ---
@app.post("/api/sell-listings")
def create_sell_listing(req: SellListingRequest, authorization: Optional[str] = Header(None)):
    user = get_current_user_from_header(authorization)
    user_id = user["user_id"] if (user and isinstance(user.get("user_id"), int)) else 1
    listing = db.create_sell_listing(
        user_id=user_id,
        crop=req.crop,
        quantity_kg=req.quantity_kg,
        expected_price=req.expected_price,
        mandi_location=req.mandi_location,
        selling_date=req.selling_date,
    )
    return {"success": True, "listing": listing}


@app.get("/api/sell-listings")
def get_sell_listings(authorization: Optional[str] = Header(None)):
    user = get_current_user_from_header(authorization)
    user_id = user["user_id"] if (user and isinstance(user.get("user_id"), int)) else 1
    listings = db.get_user_sell_listings(user_id)
    return {"listings": listings}


# --- MANDI & MARKET ENDPOINTS (PHASE 6) ---
@app.get("/api/mandi-prices")
def api_mandi_prices(
    crop: Optional[str] = None,
    district: Optional[str] = None,
    mandi: Optional[str] = None,
    state: Optional[str] = None,
    all: bool = False,
):
    if all:
        latest_rows = mandi_service.get_latest_by_market(crop=crop, state=state)
        system_freshness = mandi_service.get_system_freshness()
        return {
            "success": True,
            "rows": latest_rows,
            "price_unit": STANDARD_UNIT,
            "freshness": system_freshness,
            **{
                k: system_freshness.get(k)
                for k in (
                    "source",
                    "latest_data_date",
                    "last_successful_fetch",
                    "fetched_at",
                    "is_stale",
                    "data_age_hours",
                    "status_label",
                    "freshness_message",
                )
            },
        }

    selected_crop = crop or "Tomato"
    summary = mandi_service.get_latest_price_summary(
        crop=selected_crop,
        district=district,
        mandi=mandi,
        state=state,
    )
    return {
        "success": summary.get("available", False),
        **summary,
    }


@app.get("/api/mandi-prices/history")
def api_mandi_prices_history(
    crop: str = Query("Tomato"),
    district: Optional[str] = Query(None),
    mandi: Optional[str] = Query(None),
    days: int = Query(30, ge=1, le=365),
):
    rows = mandi_service.query_records(crop=crop, district=district, mandi=mandi, days=days)
    summary = mandi_service.get_latest_price_summary(crop=crop, district=district, mandi=mandi)
    return {
        "success": len(rows) > 0,
        "crop": summary.get("crop", crop.strip().title()),
        "district": district.strip().title() if district else None,
        "mandi_name": mandi or summary.get("mandi_name"),
        "days_requested": days,
        "price_unit": STANDARD_UNIT,
        "points": [
            {
                "date": r["price_date"],
                "crop": r["crop"],
                "district": r["district"],
                "mandi_name": r["mandi_name"],
                "min_price": r["min_price"],
                "max_price": r["max_price"],
                "modal_price": r["modal_price"],
                "modal_price_per_kg": round(float(r["modal_price"]) / 100.0, 2),
                "price_unit": r["price_unit"],
                "source": r["source"],
            }
            for r in rows
        ],
        "has_insufficient_history": len(rows) < 2,
        "freshness": summary.get("freshness"),
    }


@app.get("/api/ml/predict-price")
def api_ml_predict_price(
    crop: str = Query("Tomato"),
    district: str = Query("Pune"),
    mandi: Optional[str] = Query(None),
    days_ahead: int = Query(3, ge=1, le=14),
):
    return predictor_service.predict_future_price(
        crop=crop,
        district=district,
        horizon_days=days_ahead,
        mandi_name=mandi,
    )


@app.get("/api/ml/model-status")
def api_ml_model_status():
    return {
        "success": True,
        **predictor_service.get_model_status(),
    }


@app.get("/api/data/freshness")
def api_data_freshness(
    crop: Optional[str] = None,
    district: Optional[str] = None,
    mandi: Optional[str] = None,
):
    if crop or district or mandi:
        return mandi_service.get_latest_price_summary(
            crop=crop or "Tomato",
            district=district,
            mandi=mandi,
        ).get("freshness", {})
    return mandi_service.get_system_freshness()


@app.post("/api/data/refresh")
def api_data_refresh(
    state: Optional[str] = Query(None),
    commodity: Optional[str] = Query(None),
    retrain: bool = Query(False),
    x_refresh_secret: Optional[str] = Header(None),
):
    expected_secret = os.environ.get("MANDI_REFRESH_SECRET", "").strip()
    if expected_secret and x_refresh_secret != expected_secret:
        raise HTTPException(status_code=403, detail="Invalid refresh secret.")

    ingestion = mandi_service.refresh_from_live_provider(state=state, commodity=commodity)
    retrain_report = None
    if retrain:
        rows = mandi_service.get_all_dataframe_rows()
        retrain_report = train_and_evaluate_horizons(
            rows,
            bundle_path=DEFAULT_BUNDLE_PATH,
            metadata_path=DEFAULT_METADATA_PATH,
        )
        predictor_service.load_saved_model()

    return {
        "ingestion": ingestion,
        "freshness": mandi_service.get_system_freshness(),
        "retrain": retrain_report,
    }


@app.get("/api/nearby-mandis")
def api_nearby_mandis(lat: float = 19.9975, lon: float = 73.7898, top_k: int = 3):
    return mandi_service.get_nearby_mandis(farmer_lat=lat, farmer_lon=lon, top_k=top_k)


@app.get("/api/buyer-matches")
def api_buyer_matches(crop: str = "Tomato", quantity: float = 100, district: str = "Nashik"):
    return filter_buyers(crop=crop, quantity=quantity, district=district)


# --- RECOMMENDATIONS ENDPOINT (PHASE 7) ---
@app.post("/api/recommendations")
def api_recommendations(req: RecommendationRequest, authorization: Optional[str] = Header(None)):
    _ = get_current_user_from_header(authorization)

    clean_crop = req.crop.strip()
    district = req.location.split(",")[0].strip() if "," in req.location else (req.location.strip() or "Nashik")
    horizon_days = req.horizonDays if req.horizonDays in (1, 3, 7) else 3
    storage_available = (
        req.storageAvailable
        if req.storageAvailable is not None
        else req.qualityGrade in ["Grade A", "Organic"]
    )

    # Query verified latest prices & validated multi-horizon ML forecast (NO 7-day avg fake forecast)
    market_summary = mandi_service.get_latest_price_summary(crop=clean_crop, district=district)
    forecast = predictor_service.predict_future_price(
        crop=clean_crop,
        district=district,
        horizon_days=horizon_days,
    )

    if not market_summary.get("available"):
        raise HTTPException(
            status_code=404,
            detail=market_summary.get("error") or f"No verified mandi records for {clean_crop} in {district}.",
        )

    current_price_per_quintal = float(market_summary["current_modal_price_per_quintal"])
    current_price_per_kg = round(current_price_per_quintal / 100.0, 2)
    predicted_price_per_quintal = forecast.get("predicted_price")
    predicted_price_per_kg = (
        round(float(predicted_price_per_quintal) / 100.0, 2)
        if predicted_price_per_quintal is not None
        else None
    )

    advice = generate_selling_advice(
        crop=clean_crop,
        current_price=current_price_per_kg,
        predicted_price=predicted_price_per_kg,
        storage_available=storage_available,
        data_is_stale=bool(market_summary.get("is_stale", True)),
        prediction_status=str(forecast.get("prediction_status", "unavailable")),
        current_price_date=market_summary.get("latest_date"),
        forecast_date=forecast.get("forecast_date"),
    )

    # Compare verified regional markets for this crop using actual DB coordinates
    same_crop_markets = mandi_service.get_latest_by_market(crop=clean_crop)
    origin_coords = None
    for row in same_crop_markets:
        if row["district"].lower() == district.lower() and row.get("latitude") and row.get("longitude"):
            origin_coords = (float(row["latitude"]), float(row["longitude"]))
            break
    if origin_coords is None:
        origin_coords = (19.9975, 73.7898)

    evaluated_mandis = []
    for row in same_crop_markets:
        rate_kg = round(float(row["modal_price"]) / 100.0, 2)
        lat = float(row.get("latitude") or origin_coords[0])
        lon = float(row.get("longitude") or origin_coords[1])
        dist_km = max(15.0, haversine_km(origin_coords[0], origin_coords[1], lat, lon))
        transport_cost = round(250.0 + dist_km * 4.5)
        handling_cost = round(req.quantityKg * 0.30)
        cess_cost = round(req.quantityKg * rate_kg * 0.01)
        gross = req.quantityKg * rate_kg
        net = gross - transport_cost - handling_cost - cess_cost
        evaluated_mandis.append(
            {
                "id": f"{row['mandi_name']}-{row['district']}".upper().replace(" ", "-"),
                "name": row["mandi_name"],
                "location": f"{row['district']}, {row.get('state') or 'India'}",
                "pricePerKg": rate_kg,
                "pricePerQuintal": float(row["modal_price"]),
                "distanceKm": round(dist_km, 1),
                "transportCostEst": transport_cost,
                "handlingCostEst": handling_cost,
                "cessEst": cess_cost,
                "demandLevel": "Verified Bulletin",
                "isRecommended": False,
                "estimatedNetRealization": round(net),
                "lastUpdated": row["price_date"],
                "dataSource": row["source"],
                "isStale": row["is_stale"],
            }
        )

    evaluated_mandis.sort(key=lambda m: m["estimatedNetRealization"], reverse=True)
    if evaluated_mandis:
        evaluated_mandis[0]["isRecommended"] = True
        best_market = evaluated_mandis[0]
    else:
        gross = req.quantityKg * current_price_per_kg
        best_market = {
            "id": f"{market_summary['mandi_name']}-{district}".upper().replace(" ", "-"),
            "name": market_summary["mandi_name"],
            "location": district,
            "pricePerKg": current_price_per_kg,
            "pricePerQuintal": current_price_per_quintal,
            "distanceKm": 0.0,
            "transportCostEst": 350,
            "handlingCostEst": round(req.quantityKg * 0.30),
            "cessEst": round(gross * 0.01),
            "demandLevel": "Verified Bulletin",
            "isRecommended": True,
            "estimatedNetRealization": round(gross - 350 - req.quantityKg * 0.30 - gross * 0.01),
            "lastUpdated": market_summary["latest_date"],
        }

    alt_markets = evaluated_mandis[1:3]
    best_alt_net = alt_markets[0]["estimatedNetRealization"] if alt_markets else best_market["estimatedNetRealization"]
    gross_val = round(req.quantityKg * best_market["pricePerKg"])

    reliable = bool(advice.get("recommendation_reliable"))
    timing_map = {
        "SELL_NOW": "SELL NOW (Based on Validated Forecast)",
        "PARTIAL_SELL": "PARTIAL SELL / MONITOR MARKET",
        "HOLD": f"HOLD ({horizon_days}-Day Forecast Favorable)",
        "DATA_STALE_HOLD_OFF": "STALE DATA — VERIFY LIVE MANDI FIRST",
        "INSUFFICIENT_FORECAST": "UNAVAILABLE FORECAST — CHECK LOCAL RATE",
        "UNAVAILABLE": "RECOMMENDATION UNAVAILABLE",
    }

    reasons = [advice["reasoning"]]
    reasons.append(
        f"Verified bulletin modal rate: ₹{best_market['pricePerQuintal']:.0f}/qtl (₹{best_market['pricePerKg']:.2f}/kg) dated {market_summary['latest_date']}."
    )
    if market_summary.get("is_stale"):
        reasons.append(market_summary.get("freshness_message", "Source data exceeds configured freshness age."))
    if forecast.get("prediction_status") not in ("ok", "ok_stale_data_warning"):
        reasons.append(forecast.get("status_message", "Forecast model requires additional historical dates."))

    recommendation = {
        "recommendedMarket": best_market,
        "timingAdvice": timing_map.get(advice["action"], advice["action"]),
        "recommendationReliable": reliable,
        "actionCode": advice["action"],
        "estimatedNetRealization": best_market["estimatedNetRealization"],
        "netRealizationPerKg": round(best_market["estimatedNetRealization"] / req.quantityKg, 2) if req.quantityKg > 0 else 0,
        "grossTerminalValue": gross_val,
        "transportationCost": best_market["transportCostEst"],
        "storageHandlingCost": best_market.get("handlingCostEst", 0),
        "platformCess": best_market.get("cessEst", 0),
        "otherEstimatedCosts": best_market.get("handlingCostEst", 0) + best_market.get("cessEst", 0),
        "netGainVsLocalMandi": best_market["estimatedNetRealization"] - best_alt_net,
        "recommendationStrength": "Validated" if reliable else "Low Reliability (Stale/Insufficient Data)",
        "reasons": reasons,
        "explanation": advice["reasoning"],
        "freshness": market_summary.get("freshness"),
        "forecast": forecast,
        "riskIndicators": {
            "freightVolatility": "Estimated from distance formula",
            "spotArrivalFlux": "Stale bulletin — verify arrivals" if market_summary.get("is_stale") else "Recent bulletin",
        },
        "alternativeMarkets": [
            {"name": m["name"], "estimatedNet": m["estimatedNetRealization"], "distanceKm": m["distanceKm"]}
            for m in alt_markets
        ],
        "disclaimer": (
            "Estimates use the latest verified APMC bulletin and explicit logistics formula (INR/Quintal converted at boundary to INR/kg). "
            "Confirm current auction rates before dispatch."
        ),
    }

    return {"success": True, "data": recommendation}


# --- CONTEXT-AWARE AI ADVISORY BOT ENDPOINT ---
@app.post("/api/advisory-bot")
def api_advisory_bot(req: AdvisoryRequest, authorization: Optional[str] = Header(None)):
    user = get_current_user_from_header(authorization)

    crop = req.crop or (user["crops"].split(",")[0] if user and user.get("crops") else "Tomato")
    district = req.district or (user["district"] if user and user.get("district") else "Nashik")
    farmer_name = req.user_name or (user["full_name"] if user and user.get("full_name") else "Farmer")

    market_context = mandi_service.get_latest_price_summary(crop=crop, district=district)
    buyers = filter_buyers(crop=crop, quantity=100, district=district)

    enriched_context = {
        **market_context,
        "farmer_name": farmer_name,
        "district": district,
        "matching_buyers_count": len(buyers),
    }

    advice = ask_gemini_advisory(user_prompt=req.user_message, market_data=enriched_context)

    if user and isinstance(user.get("user_id"), int):
        db.log_chat_history(user["user_id"], req.user_message, advice)

    return {
        "advice": advice,
        "market_context": enriched_context,
        "farmer_name": farmer_name,
    }
