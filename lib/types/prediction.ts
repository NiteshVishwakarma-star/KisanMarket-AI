export interface HorizonForecastDetail {
  crop: string;
  district: string;
  mandi: string | null;
  price_unit: string;
  current_price: number | null;
  current_price_per_kg: number | null;
  current_price_date: string | null;
  predicted_price: number | null;
  predicted_price_per_kg: number | null;
  forecast_date: string | null;
  forecast_days: number;
  expected_change_percent: number | null;
  forecast_trend: "Upward" | "Downward" | "Stable" | "Unavailable";
  model_name: string | null;
  model_version: string | null;
  model_trained_at: string | null;
  data_source: string;
  data_is_stale: boolean;
  data_age_hours: number | null;
  last_successful_fetch: string | null;
  fetched_at: string | null;
  validation_metrics: Record<string, unknown> | null;
  prediction_status: string;
  status_message?: string;
}

export interface PricePrediction {
  crop: string;
  district: string;
  mandiName: string;
  priceUnit: string;
  currentPricePerQuintal: number | null;
  currentPricePerKg: number | null;
  currentPriceDate: string | null;
  horizons?: {
    day1: HorizonForecastDetail;
    day3: HorizonForecastDetail;
    day7: HorizonForecastDetail;
  };
  predictedPrice3DaysPerKg: number | null;
  predictedPrice7DaysPerKg: number | null;
  trendDirection: "Upward" | "Downward" | "Stable" | "Unavailable";
  predictionStatus: string;
  statusMessage?: string;
  dataSource: string;
  dataIsStale: boolean;
  dataAgeHours: number | null;
  modelName: string | null;
  modelVersion: string | null;
  modelTrainedAt: string | null;
  validationMetrics: Record<string, unknown> | null;
}
