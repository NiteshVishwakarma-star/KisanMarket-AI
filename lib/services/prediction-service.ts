import { PricePrediction } from "@/lib/types";

export const predictionService = {
  async getPrediction(
    crop: string = "Onion",
    district: string = "Nashik",
    mandi?: string
  ): Promise<PricePrediction> {
    try {
      const qs = new URLSearchParams({ crop, district });
      if (mandi) qs.set("mandi", mandi);
      const res = await fetch(`/api/predictions?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.data) {
          return json.data as PricePrediction;
        }
      }
    } catch {
      // Explicit unavailable status returned below (never fabricate numbers!)
    }

    return {
      crop,
      district,
      mandiName: mandi || district,
      priceUnit: "Rs/Quintal",
      currentPricePerQuintal: null,
      currentPricePerKg: null,
      currentPriceDate: null,
      predictedPrice3DaysPerKg: null,
      predictedPrice7DaysPerKg: null,
      trendDirection: "Unavailable",
      predictionStatus: "service_unavailable",
      statusMessage: "Prediction service is temporarily unreachable.",
      dataSource: "unavailable",
      dataIsStale: true,
      dataAgeHours: null,
      modelName: null,
      modelVersion: null,
      modelTrainedAt: null,
      validationMetrics: null,
    };
  },
};
