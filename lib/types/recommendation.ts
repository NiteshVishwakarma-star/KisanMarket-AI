import { MandiFreshnessReport } from "@/lib/mandi/freshness";

export interface SellRecommendation {
  recommendedMarket: {
    id: string;
    name: string;
    location: string;
    pricePerKg: number;
    pricePerQuintal?: number;
    distanceKm: number;
    transportCostEst: number;
    demandLevel: string;
    lastUpdated?: string;
    source?: string;
  };
  timingAdvice: string;
  actionCode?: string;
  recommendationReliable?: boolean;
  estimatedNetRealization: number;
  netRealizationPerKg: number;
  grossTerminalValue: number;
  transportationCost: number;
  storageHandlingCost: number;
  platformCess: number;
  otherEstimatedCosts: number;
  netGainVsLocalMandi: number;
  recommendationStrength: string;
  reasons: string[];
  explanation: string;
  freshness?: MandiFreshnessReport;
  forecast?: Record<string, unknown>;
  riskIndicators: {
    freightVolatility: string;
    spotArrivalFlux: string;
  };
  alternativeMarkets: {
    name: string;
    estimatedNet: number;
    distanceKm: number;
  }[];
  disclaimer: string;
}
