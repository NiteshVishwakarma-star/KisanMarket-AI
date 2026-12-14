import { SellRecommendation } from "@/lib/types";

export const recommendationService = {
  async getRecommendation(params: {
    crop: string;
    quantityKg: number;
    qualityGrade: string;
    location: string;
    horizonDays?: number;
  }): Promise<SellRecommendation | null> {
    try {
      const res = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.data) {
          return data.data as SellRecommendation;
        }
      }
    } catch {
      // Explicit null returned on error (never fabricate fake recommendation!)
    }
    return null;
  },
};
