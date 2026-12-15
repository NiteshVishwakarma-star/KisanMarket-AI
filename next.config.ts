import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/": ["./backend/mandi_data.csv"],
    "/api/mandi-prices": ["./backend/mandi_data.csv"],
    "/api/mandi-prices/history": ["./backend/mandi_data.csv"],
    "/api/market-prices": ["./backend/mandi_data.csv"],
    "/api/mandi/prices": ["./backend/mandi_data.csv"],
    "/api/mandi/history": ["./backend/mandi_data.csv"],
    "/api/data/freshness": ["./backend/mandi_data.csv"],
    "/api/recommendations": ["./backend/mandi_data.csv"],
    "/api/ml/predict-price": ["./backend/mandi_data.csv"],
  },
};

export default nextConfig;
