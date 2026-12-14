import { MandiFreshnessReport } from "@/lib/mandi/freshness";

export interface MandiPrice {
  cropId: string;
  cropName: string;
  minPricePerKg: number;
  maxPricePerKg: number;
  modalPricePerKg: number;
  modalPricePerQuintal: number;
  previousPricePerKg: number;
  priceChange: number;
  priceChangePercent: number;
  priceTrend: "up" | "down" | "stable";
  arrivalVolumeQuintals: number;
  lastUpdated: string;
}

export interface Mandi {
  id: string;
  name: string;
  crop?: string;
  code?: string;
  location: string;
  district?: string;
  state?: string;
  latitude?: number | null;
  longitude?: number | null;
  distanceKm: number;
  transportCostEst: number;
  demandLevel: "Very High" | "High" | "Moderate" | "Low" | "Verified Bulletin";
  tradeCompletionRatePercent?: number;
  isRecommended?: boolean;
  pricePerKg: number;
  previousPricePerKg?: number;
  pricePerQuintal: number;
  priceChange: number | null;
  priceChangePercent?: number | null;
  priceTrend: "up" | "down" | "stable";
  estimatedNetRealization?: number;
  lastUpdated?: string;
  source?: string;
  priceUnit?: string;
  isStale?: boolean;
  dataAgeHours?: number | null;
  freshness?: MandiFreshnessReport;
  prices?: MandiPrice[];
}

export interface HistoricalPrice {
  date: string;
  dayName: string;
  mandiName?: string;
  modalPricePerKg?: number;
  modalPricePerQuintal?: number;
  "Mumbai Vashi APMC"?: number;
  "Nashik APMC"?: number;
  "Pune APMC"?: number;
}
