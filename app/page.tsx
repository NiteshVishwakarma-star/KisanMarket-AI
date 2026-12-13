import React from "react";
import Link from "next/link";
import fs from "node:fs";
import path from "node:path";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  MapPin,
  Scale,
  ShieldCheck,
  Sprout,
  Store,
  TrendingUp,
  Truck,
  Wheat,
} from "lucide-react";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase-server";
import { MarketplaceProduct, ProductCategory } from "@/lib/types/marketplace";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ProductCard } from "@/components/marketplace/product-card";
import { HomeHeroSearch } from "@/components/home/home-hero-search";

export const dynamic = "force-dynamic";

interface CsvMandiEntry {
  date: string;
  mandi_name: string;
  district: string;
  crop: string;
  modal_price: number;
}

function getLatestMandiRows(): CsvMandiEntry[] {
  try {
    const csvPath = path.join(process.cwd(), "backend", "mandi_data.csv");
    if (!fs.existsSync(csvPath)) return [];
    const lines = fs.readFileSync(csvPath, "utf8").trim().split(/\r?\n/);
    if (lines.length < 2) return [];
    const latestMap = new Map<string, CsvMandiEntry>();
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      if (cols.length < 5) continue;
      const modalPrice = Number(cols[4]);
      if (!Number.isFinite(modalPrice)) continue;
      const entry: CsvMandiEntry = {
        date: cols[0].trim(),
        mandi_name: cols[1].trim(),
        district: cols[2].trim(),
        crop: cols[3].trim(),
        modal_price: modalPrice,
      };
      const key = `${entry.mandi_name.toLowerCase()}__${entry.crop.toLowerCase()}`;
      const existing = latestMap.get(key);
      if (!existing || entry.date >= existing.date) {
        latestMap.set(key, entry);
      }
    }
    return Array.from(latestMap.values())
      .sort((a, b) => b.date.localeCompare(a.date) || b.modal_price - a.modal_price)
      .slice(0, 6);
  } catch {
    return [];
  }
}

const CATEGORY_METADATA: Record<ProductCategory, { subtitle: string }> = {
  Vegetables: { subtitle: "Fresh onions, tomatoes, potatoes" },
  Fruits: { subtitle: "Farm-picked orchard harvests" },
  Grains: { subtitle: "Wheat, milled rice & staples" },
  Pulses: { subtitle: "Unpolished dals & legumes" },
  Spices: { subtitle: "GI-belt turmeric & spices" },
  "Cash Crops": { subtitle: "Cotton, soybean & oilseeds" },
};

export default async function HomePage() {
  let popularProducts: MarketplaceProduct[] = [];
  let recentProducts: MarketplaceProduct[] = [];
  let categories: { name: ProductCategory; count: number }[] = [];
  let suggestedCrops: string[] = [];

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();

      const [{ data: popData }, { data: recData }, { data: facetRows }] = await Promise.all([
        supabase
          .from("marketplace_products")
          .select("*")
          .eq("status", "active")
          .order("is_featured", { ascending: false })
          .order("views_count", { ascending: false })
          .limit(3),
        supabase
          .from("marketplace_products")
          .select("*")
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(6),
        supabase
          .from("marketplace_products")
          .select("category, crop_name")
          .eq("status", "active"),
      ]);

      popularProducts = (popData as MarketplaceProduct[]) || [];
      recentProducts = (recData as MarketplaceProduct[]) || [];

      if (facetRows) {
        const countMap = new Map<ProductCategory, number>();
        const cropSet = new Set<string>();
        for (const r of facetRows) {
          const cat = r.category as ProductCategory;
          countMap.set(cat, (countMap.get(cat) || 0) + 1);
          if (r.crop_name) cropSet.add(r.crop_name);
        }
        const order: ProductCategory[] = ["Vegetables", "Fruits", "Grains", "Pulses", "Spices", "Cash Crops"];
        categories = order
          .filter((c) => countMap.has(c))
          .map((c) => ({ name: c, count: countMap.get(c) || 0 }));
        suggestedCrops = Array.from(cropSet);
      }
    } catch (err) {
      console.error("Homepage Supabase fetch notice:", err);
    }
  }

  const latestMandiRows = getLatestMandiRows();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EE] text-[#1C241E]">
      <SiteHeader />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="border-b border-[#DFD9C8] bg-[#F7F5EE]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-6 km-reveal">
                <h1 className="font-heading text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#14452F] leading-[1.12] [text-wrap:balance]">
                  Sell Your Harvest Directly. Get Better Prices Across Every Mandi.
                </h1>

                <p className="text-base sm:text-lg text-[#4A564D] leading-relaxed max-w-2xl">
                  KisanMarket AI connects Indian farmers directly with verified buyers, compares live APMC mandi prices with transport math, and gives practical selling advice in simple language.
                </p>

                {/* Crop Search Bar */}
                <HomeHeroSearch suggestedCrops={suggestedCrops} />

                {/* Primary & Secondary CTAs */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
                  <Link
                    href="/marketplace"
                    className="km-btn-press inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-[#14452F] hover:bg-[#0E3423] text-white font-semibold text-base shadow-sm"
                  >
                    <Store className="w-5 h-5 text-[#FACC15]" />
                    <span>Explore Marketplace</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    href="/ai-assistant"
                    className="km-btn-press inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-white hover:bg-[#EFECE2] text-[#14452F] border border-[#14452F]/25 font-semibold text-base"
                  >
                    <Bot className="w-5 h-5 text-[#2E7D32]" />
                    <span>Get Farming Assistance</span>
                  </Link>
                </div>
              </div>

              {/* Hero Agricultural Visual (no caption below image) */}
              <div className="lg:col-span-5">
                <div className="relative rounded-3xl overflow-hidden border border-[#DFD9C8] bg-[#EFECE2] shadow-md aspect-[4/3] lg:aspect-[5/4]">
                  <img
                    src="/images/crops/hero-market.jpg"
                    alt="Fresh vegetables, spices, and produce arranged in a lively Indian agricultural market"
                    fetchPriority="high"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURED CATEGORIES */}
        {categories.length > 0 && (
          <section className="py-12 sm:py-16 bg-white border-b border-[#DFD9C8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F]">
                    Browse by Produce Category
                  </h2>
                  <p className="text-base text-[#4A564D] mt-1">
                    Select a crop group to filter active farm lots directly from growers and FPOs.
                  </p>
                </div>
                <Link
                  href="/marketplace"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#14452F] hover:text-[#2E7D32]"
                >
                  <span>View all listings</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {categories.map((cat) => (
                  <Link
                    key={cat.name}
                    href={`/marketplace?category=${encodeURIComponent(cat.name)}`}
                    className="km-card-hover bg-[#F7F5EE] hover:bg-white border border-[#DFD9C8] rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#14452F] text-[#FACC15] flex items-center justify-center">
                      <Wheat className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-base text-[#1C241E]">{cat.name}</h3>
                      <p className="text-xs text-[#4A564D] mt-0.5">
                        {CATEGORY_METADATA[cat.name]?.subtitle}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#2E7D32] tabular-nums">
                      {cat.count} {cat.count === 1 ? "listing" : "listings"}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* POPULAR AGRICULTURAL PRODUCTS */}
        <section className="py-12 sm:py-16 bg-[#F7F5EE] border-b border-[#DFD9C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F]">
                  Popular Agricultural Produce
                </h2>
                <p className="text-base text-[#4A564D] mt-1">
                  High-demand farm lots verified for quality grade and ready for buyer pickup.
                </p>
              </div>
              <Link
                href="/marketplace?sort=newest"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#14452F] hover:text-[#2E7D32]"
              >
                <span>Open Full Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {popularProducts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {popularProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="p-8 rounded-2xl bg-white border border-[#DFD9C8] text-center space-y-3">
                <p className="text-base font-semibold text-[#1C241E]">
                  No featured produce listings are active right now.
                </p>
                <Link
                  href="/sell-produce"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#14452F] text-white font-semibold text-sm"
                >
                  List Your Harvest
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* RECENTLY LISTED PRODUCTS */}
        {recentProducts.length > 0 && (
          <section className="py-12 sm:py-16 bg-white border-b border-[#DFD9C8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F]">
                    Recently Listed by Farmers &amp; Collectives
                  </h2>
                  <p className="text-base text-[#4A564D] mt-1">
                    Freshly harvested lots added across regional APMC hubs.
                  </p>
                </div>
                <Link
                  href="/sell-produce"
                  className="km-btn-press inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#EAB308] hover:bg-[#CA8A04] text-[#1C241E] font-bold text-sm gap-2"
                >
                  <Sprout className="w-4 h-4" />
                  <span>Sell Your Produce</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recentProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* HOW KISANMARKET AI WORKS */}
        <section className="py-12 sm:py-16 bg-[#EFECE2] border-b border-[#DFD9C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F]">
                How KisanMarket AI Works for Farmers
              </h2>
              <p className="text-base text-[#4A564D] mt-2">
                Built to stay simple on every phone so farmers can compare rates, list crops, and deal with buyers in minutes.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "Step 1",
                  title: "Check Real APMC Mandi Rates",
                  body: "Compare today's modal prices across nearby districts and weigh transport cost before moving your harvest.",
                  icon: TrendingUp,
                },
                {
                  step: "Step 2",
                  title: "List Produce or Browse Buyers",
                  body: "Publish your crop quantity, quality grade, and target price—or filter verified buyers ready to procure.",
                  icon: Scale,
                },
                {
                  step: "Step 3",
                  title: "Close Fair Deals Safely",
                  body: "Receive buyer inquiries without exposing private contact details publicly, backed by AI guidance in Hindi, Marathi, or English.",
                  icon: ShieldCheck,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="bg-white border border-[#DFD9C8] rounded-2xl p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#EFECE2] text-[#14452F]">
                        {item.step}
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-[#14452F]/10 text-[#14452F] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                    <h3 className="font-heading font-bold text-lg text-[#1C241E]">{item.title}</h3>
                    <p className="text-sm text-[#4A564D] leading-relaxed">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* LATEST MARKET INFORMATION (Only rendered when real APMC CSV data is available) */}
        {latestMandiRows.length > 0 && (
          <section className="py-12 sm:py-16 bg-white border-b border-[#DFD9C8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F]">
                    Latest APMC Mandi Rates
                  </h2>
                  <p className="text-base text-[#4A564D] mt-1">
                    Verified modal prices from regional APMC market records.
                  </p>
                </div>
                <Link
                  href="/market-prices"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#14452F] hover:text-[#2E7D32]"
                >
                  <span>Compare All Mandis</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#DFD9C8] bg-[#FAF8F3]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFD9C8] bg-[#EFECE2] text-xs font-bold uppercase tracking-wide text-[#4A564D]">
                      <th className="py-3.5 px-4">Mandi Hub</th>
                      <th className="py-3.5 px-4">Crop</th>
                      <th className="py-3.5 px-4">District</th>
                      <th className="py-3.5 px-4">Modal Rate (Quintal)</th>
                      <th className="py-3.5 px-4">Approx. Rate (kg)</th>
                      <th className="py-3.5 px-4">Recorded Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFD9C8] text-sm">
                    {latestMandiRows.map((row) => (
                      <tr key={`${row.mandi_name}-${row.crop}-${row.date}`} className="bg-white hover:bg-[#F7F5EE] transition-colors">
                        <td className="py-3.5 px-4 font-bold text-[#1C241E]">{row.mandi_name}</td>
                        <td className="py-3.5 px-4 font-semibold text-[#14452F]">{row.crop}</td>
                        <td className="py-3.5 px-4 text-[#4A564D]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#D98A00]" />
                            {row.district}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-[#14452F] tabular-nums">
                          ₹{row.modal_price.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#1C241E] tabular-nums">
                          ₹{(row.modal_price / 100).toFixed(2)}/kg
                        </td>
                        <td className="py-3.5 px-4 text-[#4A564D] tabular-nums">{row.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* AI FARMING ASSISTANT & BENEFITS + TRUST SECTION */}
        <section className="py-12 sm:py-16 bg-[#F7F5EE]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* AI Farming Assistant Card */}
            <div className="lg:col-span-6 bg-[#14452F] text-white rounded-3xl p-7 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#2E7D32] text-[#FACC15] flex items-center justify-center">
                  <Bot className="w-7 h-7" />
                </div>
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-white">
                  Ask KisanMarket AI Before You Sell
                </h2>
                <p className="text-base text-[#D7E6DB] leading-relaxed">
                  Get instant answers grounded in your district&apos;s current mandi trends and buyer demand—in Hindi, Marathi, or English.
                </p>
                <div className="space-y-2.5 pt-2">
                  {[
                    "Which mandi currently offers the best price for Tomato?",
                    "Should I hold Red Onion for 48 hours or sell today?",
                    "Which buyers match my 500 kg produce lot in Nashik?",
                  ].map((q) => (
                    <Link
                      key={q}
                      href={`/ai-assistant?prompt=${encodeURIComponent(q)}`}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-[#0E3423] hover:bg-[#1B5339] border border-[#215B3F] text-sm text-[#F7F5EE] transition-colors"
                    >
                      <span>&ldquo;{q}&rdquo;</span>
                      <ArrowRight className="w-4 h-4 text-[#FACC15] shrink-0 ml-2" />
                    </Link>
                  ))}
                </div>
              </div>

              <Link
                href="/ai-assistant"
                className="km-btn-press inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-[#EAB308] hover:bg-[#CA8A04] text-[#1C241E] font-bold text-base w-full sm:w-auto"
              >
                <span>Open AI Farming Assistant</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Benefits + Trust & Safety */}
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white border border-[#DFD9C8] rounded-3xl p-7 space-y-4">
                <h2 className="font-heading text-2xl font-extrabold text-[#14452F]">
                  Why Farmers Trust KisanMarket AI
                </h2>
                <ul className="space-y-3.5 text-sm sm:text-base text-[#4A564D]">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#1C241E]">Privacy-First Listings:</strong> Your personal mobile number and email are never exposed publicly on marketplace cards.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#1C241E]">Honest Price Transparency:</strong> Compare modal prices alongside estimated freight and net payout before dispatching.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#1C241E]">Built for Mobile &amp; Low Bandwidth:</strong> Large readable typography, clean forms, and fast filtering across districts.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="bg-[#EFECE2] border border-[#DFD9C8] rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#14452F] text-[#FACC15] flex items-center justify-center shrink-0">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-lg text-[#1C241E]">
                      Ready to List Your Crop Lot?
                    </h3>
                    <p className="text-sm text-[#4A564D]">
                      Publish directly to the KisanMarket Marketplace in three simple steps.
                    </p>
                  </div>
                </div>
                <Link
                  href="/sell-produce"
                  className="km-btn-press inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#14452F] hover:bg-[#0E3423] text-white font-semibold text-sm shrink-0"
                >
                  Start Selling
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
