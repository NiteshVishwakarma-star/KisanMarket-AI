export interface Farmer {
  id: string;
  name: string;
  location: string;
  village: string;
  district: string;
  state: string;
  hubRegion: string;
  fpoName: string;
  avatarUrl: string;
  language: "EN" | "HI" | "MR";
  phone: string;
  preferredCrops: string[];
  preferredMarkets: string[];
  farmSizeAcres: number;
  soilType: string;
  irrigationSource: string;
}

export interface Produce {
  id: string;
  crop: string;
  variety: string;
  emoji: string;
  quantityKg: number;
  quantityQuintals: number;
  qualityGrade: "Grade A" | "Grade B" | "FAQ" | "Organic";
  harvestDate: string;
  readinessStatus: string;
  estimatedGrossValue: number;
  perishability: {
    storageLifeDays: number;
    riskLevel: "Low" | "Medium" | "High";
    advice: string;
  };
}

import { Mandi } from "./types";
export type Market = Mandi;

export interface Recommendation {
  recommendedMarket: {
    id: string;
    name: string;
    location: string;
    pricePerKg: number;
    pricePerQuintal: number;
    priceChange?: number | null;
    priceTrend: "up" | "down" | "stable";
    distanceKm: number;
    transportCostEst: number;
    demandLevel: string;
    isRecommended?: boolean;
    estimatedNetRealization?: number;
    lastUpdated?: string;
  };
  timingAdvice: "SELL NOW (Peak 48h Window)" | "HOLD 24-48 HOURS" | "SELL IMMEDIATELY";
  estimatedNetRealization: number;
  netRealizationPerKg: number;
  grossTerminalValue: number;
  transportationCost: number;
  storageHandlingCost: number;
  platformCess: number;
  otherEstimatedCosts: number;
  netGainVsLocalMandi: number;
  recommendationStrength: "High" | "Moderate" | "Strong";
  reasons: string[];
  explanation: string;
  riskIndicators: {
    freightVolatility: "Low" | "Moderate" | "High";
    spotArrivalFlux: "Low" | "Moderate" | "High";
  };
  alternativeMarkets: {
    name: string;
    estimatedNet: number;
    distanceKm: number;
  }[];
  disclaimer: string;
}

export interface PricePoint {
  date: string;
  dayName: string;
  "Mumbai Vashi APMC": number;
  "Nashik APMC": number;
  "Pune APMC": number;
}

export interface Buyer {
  id: string;
  name: string;
  company: string;
  crop: string;
  requiredQuantityKg: number;
  quantityRange: string;
  offeredPricePerKg: number;
  location: string;
  status: "Active" | "Pending" | "Closed";
  isVerified: boolean;
  verificationBadge: string;
  contactAvailable: boolean;
  isRecommended?: boolean;
  rating: number;
  completedDeals: number;
}

export interface MarketAlert {
  id: string;
  title: string;
  message: string;
  type: "positive" | "warning" | "info";
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
  language?: "EN" | "HI" | "MR";
  recommendationCard?: {
    marketName: string;
    netRealization: number;
    pricePerKg: number;
    transportCost: number;
    demandLevel: string;
    qualityMatch: string;
  };
}

export const MOCK_FARMER: Farmer = {
  id: "FARMER-8842",
  name: "Ramesh",
  location: "Pimpalgaon Baswant, Nashik",
  village: "Pimpalgaon Baswant",
  district: "Nashik",
  state: "Maharashtra",
  hubRegion: "Nashik Hub (within 250 km)",
  fpoName: "Sahyadri Farmer Producer Co.",
  avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80",
  language: "EN",
  phone: "+91 98765 43210",
  preferredCrops: ["Red Onion", "Tomato", "Potato"],
  preferredMarkets: ["Mumbai Vashi APMC", "Nashik APMC", "Pimpalgaon APMC"],
  farmSizeAcres: 5.5,
  soilType: "Black Cotton Soil",
  irrigationSource: "Drip Irrigation + Well",
};

export const MOCK_CURRENT_PRODUCE: Produce = {
  id: "LOT-ONION-01",
  crop: "Red Onion",
  variety: "Nasik Red (Garwa)",
  emoji: "🧅",
  quantityKg: 500,
  quantityQuintals: 5,
  qualityGrade: "Grade A",
  harvestDate: "Sep 4, 2026",
  readinessStatus: "Ready to Sell (Cured & Sorted)",
  estimatedGrossValue: 13500, // @ peak ₹27/kg
  perishability: {
    storageLifeDays: 14,
    riskLevel: "Low",
    advice: "Properly cured Nasik Red onions can be safely stored for up to 14 days in dry ventilated shade without moisture degradation.",
  },
};

export const MOCK_MARKETS: Market[] = [
  {
    id: "MUMBAI-APMC",
    name: "Mumbai Vashi APMC",
    location: "Navi Mumbai, MH",
    pricePerKg: 27.00,
    previousPricePerKg: 25.50,
    pricePerQuintal: 2700,
    priceChange: 1.50,
    priceChangePercent: 5.88,
    priceTrend: "up",
    distanceKm: 165,
    transportCostEst: 950,
    demandLevel: "Very High",
    isRecommended: true,
    estimatedNetRealization: 12300,
    lastUpdated: "Today at 08:30 AM IST",
  },
  {
    id: "NASHIK-APMC",
    name: "Nashik APMC",
    location: "Panchavati, Nashik",
    pricePerKg: 26.50,
    previousPricePerKg: 25.70,
    pricePerQuintal: 2650,
    priceChange: 0.80,
    priceChangePercent: 3.11,
    priceTrend: "up",
    distanceKm: 25,
    transportCostEst: 350,
    demandLevel: "High",
    isRecommended: false,
    estimatedNetRealization: 12250,
    lastUpdated: "Today at 08:45 AM IST",
  },
  {
    id: "PUNE-APMC",
    name: "Pune APMC",
    location: "Gultekdi, Pune",
    pricePerKg: 25.80,
    previousPricePerKg: 26.00,
    pricePerQuintal: 2580,
    priceChange: -0.20,
    priceChangePercent: -0.77,
    priceTrend: "down",
    distanceKm: 210,
    transportCostEst: 1500,
    demandLevel: "Moderate",
    isRecommended: false,
    estimatedNetRealization: 11100,
    lastUpdated: "Today at 09:00 AM IST",
  },
];

export const MOCK_AI_RECOMMENDATION: Recommendation = {
  recommendedMarket: MOCK_MARKETS[0], // Mumbai Vashi APMC
  timingAdvice: "SELL NOW (Peak 48h Window)",
  estimatedNetRealization: 12300,
  netRealizationPerKg: 24.60,
  grossTerminalValue: 13500, // 500 kg * ₹27.00/kg
  transportationCost: 950, // Freight & Tolls
  storageHandlingCost: 150, // Handling
  platformCess: 100, // Mandi Cess
  otherEstimatedCosts: 250,
  netGainVsLocalMandi: 750, // Net +₹750 in-hand vs local Nashik after freight
  recommendationStrength: "High",
  reasons: [
    "Higher expected net realization (+₹750 net in-hand vs nearest local mandi)",
    "Strong buyer demand (Tier-1 Volume Mandi with 94% trade completion rate)",
    "Suitable quality match (Grade A Nasik Red commands maximum premium in Vashi)",
    "Acceptable transportation cost (Shared truck aggregation available today via FPO)",
  ],
  explanation:
    "Although Nashik APMC is closer (25 km vs 165 km), Mumbai Vashi APMC currently gives a higher estimated net realization (₹12,300 vs ₹12,250) because the selling price (₹27/kg vs ₹26.50/kg) and buyer liquidity are significantly stronger.",
  riskIndicators: {
    freightVolatility: "Low",
    spotArrivalFlux: "Moderate",
  },
  alternativeMarkets: [
    { name: "Nashik APMC", estimatedNet: 12250, distanceKm: 25 },
    { name: "Pune APMC", estimatedNet: 11100, distanceKm: 210 },
  ],
  disclaimer:
    "Estimated Net Realization is calculated based on live APMC mandi prices and estimated logistics quotes. Income is estimated, not a guaranteed return.",
};

export const MOCK_PRICE_TRENDS: PricePoint[] = [
  { date: "Aug 31", dayName: "Mon", "Mumbai Vashi APMC": 24.20, "Nashik APMC": 24.00, "Pune APMC": 23.80 },
  { date: "Sep 01", dayName: "Tue", "Mumbai Vashi APMC": 24.80, "Nashik APMC": 24.50, "Pune APMC": 24.10 },
  { date: "Sep 02", dayName: "Wed", "Mumbai Vashi APMC": 25.50, "Nashik APMC": 25.00, "Pune APMC": 24.80 },
  { date: "Sep 03", dayName: "Thu", "Mumbai Vashi APMC": 25.90, "Nashik APMC": 25.40, "Pune APMC": 25.00 },
  { date: "Sep 04", dayName: "Fri", "Mumbai Vashi APMC": 26.20, "Nashik APMC": 25.90, "Pune APMC": 25.40 },
  { date: "Sep 05", dayName: "Sat", "Mumbai Vashi APMC": 26.70, "Nashik APMC": 26.10, "Pune APMC": 25.60 },
  { date: "Sep 06", dayName: "Sun", "Mumbai Vashi APMC": 27.00, "Nashik APMC": 26.50, "Pune APMC": 25.80 },
];

export const MOCK_BUYERS: Buyer[] = [
  {
    id: "BUYER-01",
    name: "Sahyadri Agro Processing",
    company: "Sahyadri Farmer Producer Co.",
    crop: "Red Onion",
    requiredQuantityKg: 500,
    quantityRange: "500–1,000 kg",
    offeredPricePerKg: 27.00,
    location: "Nashik, MH",
    status: "Active",
    isVerified: true,
    verificationBadge: "Verified FPO Partner",
    contactAvailable: true,
    isRecommended: true,
    rating: 4.9,
    completedDeals: 142,
  },
  {
    id: "BUYER-02",
    name: "Dindori Farmers Producer Company",
    company: "Dindori FPO",
    crop: "Red Onion",
    requiredQuantityKg: 350,
    quantityRange: "250–500 kg",
    offeredPricePerKg: 26.00,
    location: "Dindori, Nashik",
    status: "Active",
    isVerified: true,
    verificationBadge: "Verified FPO",
    contactAvailable: true,
    isRecommended: false,
    rating: 4.7,
    completedDeals: 88,
  },
  {
    id: "BUYER-03",
    name: "Mumbai Fresh Produce Buyer",
    company: "Reliance Retail Ltd.",
    crop: "Red Onion",
    requiredQuantityKg: 1200,
    quantityRange: "1,000+ kg",
    offeredPricePerKg: 27.50,
    location: "Vashi APMC, Navi Mumbai",
    status: "Active",
    isVerified: true,
    verificationBadge: "Verified Corporate Buyer",
    contactAvailable: true,
    isRecommended: true,
    rating: 4.8,
    completedDeals: 310,
  },
  {
    id: "BUYER-04",
    name: "Maharashtra Super Traders",
    company: "MST Aggregators",
    crop: "Red Onion",
    requiredQuantityKg: 800,
    quantityRange: "500–1,000 kg",
    offeredPricePerKg: 26.50,
    location: "Pimpalgaon, Nashik",
    status: "Active",
    isVerified: true,
    verificationBadge: "Verified Mandi Agent",
    contactAvailable: true,
    isRecommended: false,
    rating: 4.5,
    completedDeals: 64,
  },
];

export const MOCK_MARKET_ALERT: MarketAlert = {
  id: "ALERT-01",
  title: "Mumbai Mandi Price Spike",
  message: "Market prices in Mumbai Vashi APMC are showing a strong positive trend (+₹1.50/kg in 48 hrs). High demand from hotel chains.",
  type: "positive",
  timestamp: "2 hours ago",
};

export const MOCK_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "MSG-01",
    sender: "user",
    text: "मेरे पास 500 किलो प्याज़ है। मुझे कहाँ बेचना चाहिए?",
    timestamp: "10:30 AM",
    language: "HI",
  },
  {
    id: "MSG-02",
    sender: "assistant",
    text: "मैंने आपके 500 किलो ग्रेड-ए लाल प्याज़ के लिए आसपास की सभी प्रमुख मंडियों (मुंबई वाशी, नासिक, पुणे) के भाव और परिवहन लागत की तुलना की है।",
    timestamp: "10:30 AM",
    language: "HI",
    recommendationCard: {
      marketName: "Mumbai Vashi APMC",
      netRealization: 12300,
      pricePerKg: 27.00,
      transportCost: 950,
      demandLevel: "बहुत अधिक (Very High)",
      qualityMatch: "उत्कृष्ट (Grade A Match)",
    },
  },
  {
    id: "MSG-03",
    sender: "assistant",
    text: "सलाह का कारण: हालाँकि नासिक मंडी पास में है (25 किमी), मुंबई वाशी मंडी में वर्तमान भाव ₹27.00/किग्रा चल रहा है। परिवहन ₹950 और मंडी शुल्क घटाने के बाद भी आपको अनुमानित ₹12,300 मिलेंगे, जो नासिक मंडी की तुलना में ₹750 अधिक हैं।",
    timestamp: "10:31 AM",
    language: "HI",
  },
];
