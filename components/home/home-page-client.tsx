"use client";

import React from "react";
import Link from "next/link";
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
import { MarketplaceProduct, ProductCategory } from "@/lib/types/marketplace";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { HomeProductGrid } from "@/components/home/home-product-grid";
import { HomeHeroSearch } from "@/components/home/home-hero-search";
import { useLanguage } from "@/contexts/LanguageContext";

export interface CsvMandiEntry {
  date: string;
  mandi_name: string;
  district: string;
  crop: string;
  modal_price: number;
}

interface HomePageClientProps {
  popularProducts: MarketplaceProduct[];
  recentProducts: MarketplaceProduct[];
  categories: { name: ProductCategory; count: number }[];
  suggestedCrops: string[];
  latestMandiRows: CsvMandiEntry[];
}

export function HomePageClient({
  popularProducts,
  recentProducts,
  categories,
  suggestedCrops,
  latestMandiRows,
}: HomePageClientProps) {
  const { t, dict } = useLanguage();
  const h = dict.home;

  const stepIcons = [TrendingUp, Scale, ShieldCheck];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="border-b border-border bg-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-6 km-reveal">
                <h1 className="font-heading text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#14452F] dark:text-emerald-300 leading-[1.15] [text-wrap:balance]">
                  {h.heroTitle}{" "}
                  <span className="text-foreground">{h.heroHighlight}</span>
                </h1>

                <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
                  {h.heroSubtitle}
                </p>

                {/* Crop Search Bar */}
                <HomeHeroSearch suggestedCrops={suggestedCrops} />

                {/* Primary & Secondary CTAs */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
                  <Link
                    href="/marketplace"
                    className="km-btn-press inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-base shadow-sm"
                  >
                    <Store className="w-5 h-5 text-[#FACC15]" />
                    <span>{h.browseMarketplaceBtn}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    href="/ai-assistant"
                    className="km-btn-press inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-card hover:bg-muted text-foreground border border-border font-semibold text-base"
                  >
                    <Bot className="w-5 h-5 text-primary" />
                    <span>{h.aiAssistantBtn}</span>
                  </Link>
                </div>
              </div>

              {/* Hero Agricultural Visual */}
              <div className="lg:col-span-5">
                <div className="relative rounded-3xl overflow-hidden border border-border bg-muted shadow-md aspect-[4/3] lg:aspect-[5/4]">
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
          <section className="py-12 sm:py-16 bg-card border-b border-border">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F] dark:text-emerald-300">
                    {h.categoriesTitle}
                  </h2>
                  <p className="text-base text-muted-foreground mt-1">
                    {h.categoriesSubtitle}
                  </p>
                </div>
                <Link
                  href="/marketplace"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#14452F] dark:text-emerald-300 hover:underline"
                >
                  <span>{h.viewAllMarketplace}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {categories.map((cat) => (
                  <Link
                    key={cat.name}
                    href={`/marketplace?category=${encodeURIComponent(cat.name)}`}
                    className="km-card-hover bg-background hover:bg-muted/60 border border-border rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#14452F] text-[#FACC15] flex items-center justify-center">
                      <Wheat className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-base text-foreground">{cat.name}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {h.categorySubtitles[cat.name] || ""}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-primary tabular-nums">
                      {t("home.lotsAvailable", { count: cat.count })}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* POPULAR AGRICULTURAL PRODUCTS */}
        <section className="py-12 sm:py-16 bg-background border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F] dark:text-emerald-300">
                  {h.featuredTitle}
                </h2>
                <p className="text-base text-muted-foreground mt-1">
                  {h.featuredSubtitle}
                </p>
              </div>
              <Link
                href="/marketplace?sort=newest"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#14452F] dark:text-emerald-300 hover:underline"
              >
                <span>{h.browseMarketplaceBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {popularProducts.length > 0 ? (
              <HomeProductGrid
                initialProducts={popularProducts}
                columnsClassName="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              />
            ) : (
              <div className="p-8 rounded-2xl bg-card border border-border text-center space-y-3">
                <p className="text-base font-semibold text-foreground">{h.noFeatured}</p>
                <Link
                  href="/sell-produce"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#14452F] dark:bg-emerald-600 text-white font-semibold text-sm"
                >
                  {h.listCropBtn}
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* RECENTLY LISTED PRODUCTS */}
        {recentProducts.length > 0 && (
          <section className="py-12 sm:py-16 bg-card border-b border-border">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F] dark:text-emerald-300">
                    {h.latestTitle}
                  </h2>
                  <p className="text-base text-muted-foreground mt-1">
                    {h.latestSubtitle}
                  </p>
                </div>
                <Link
                  href="/sell-produce"
                  className="km-btn-press inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#EAB308] hover:bg-[#CA8A04] text-[#1C241E] font-bold text-sm gap-2"
                >
                  <Sprout className="w-4 h-4" />
                  <span>{t("nav.sellProduce")}</span>
                </Link>
              </div>

              <HomeProductGrid
                initialProducts={recentProducts}
                columnsClassName="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              />
            </div>
          </section>
        )}

        {/* HOW KISANMARKET AI WORKS */}
        <section className="py-12 sm:py-16 bg-muted/60 border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F] dark:text-emerald-300">
                {h.howTitle}
              </h2>
              <p className="text-base text-muted-foreground mt-2">{h.howSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {h.steps.map((item, idx) => {
                const Icon = stepIcons[idx % stepIcons.length];
                return (
                  <div
                    key={item.step}
                    className="bg-card border border-border rounded-2xl p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-muted text-foreground">
                        {item.step}
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                    <h3 className="font-heading font-bold text-lg text-foreground">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* LATEST MARKET INFORMATION */}
        {latestMandiRows.length > 0 && (
          <section className="py-12 sm:py-16 bg-card border-b border-border">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#14452F] dark:text-emerald-300">
                    {h.mandiTitle}
                  </h2>
                  <p className="text-base text-muted-foreground mt-1">{h.mandiSubtitle}</p>
                </div>
                <Link
                  href="/market-prices"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#14452F] dark:text-emerald-300 hover:underline"
                >
                  <span>{h.viewFullPrices}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-border bg-background">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      <th className="py-3.5 px-4">{h.mandiColMarket}</th>
                      <th className="py-3.5 px-4">{h.mandiColCrop}</th>
                      <th className="py-3.5 px-4">{h.mandiColDistrict}</th>
                      <th className="py-3.5 px-4">{h.mandiColPrice}</th>
                      <th className="py-3.5 px-4">{h.mandiColKg}</th>
                      <th className="py-3.5 px-4">{h.mandiColDate}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-sm">
                    {latestMandiRows.map((row) => (
                      <tr
                        key={`${row.mandi_name}-${row.crop}-${row.date}`}
                        className="bg-card hover:bg-muted/50 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-bold text-foreground">{row.mandi_name}</td>
                        <td className="py-3.5 px-4 font-semibold text-primary">{row.crop}</td>
                        <td className="py-3.5 px-4 text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-amber-500" />
                            {row.district}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-primary tabular-nums">
                          ₹{row.modal_price.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-foreground tabular-nums">
                          ₹{(row.modal_price / 100).toFixed(2)}/kg
                        </td>
                        <td className="py-3.5 px-4 text-muted-foreground tabular-nums">{row.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* AI FARMING ASSISTANT & BENEFITS + TRUST SECTION */}
        <section className="py-12 sm:py-16 bg-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* AI Farming Assistant Card */}
            <div className="lg:col-span-6 bg-[#14452F] dark:bg-[#0F2E20] text-white rounded-3xl p-7 sm:p-8 flex flex-col justify-between space-y-6 border border-[#215B3F]">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#2E7D32] text-[#FACC15] flex items-center justify-center">
                  <Bot className="w-7 h-7" />
                </div>
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-white">
                  {h.askTitle}
                </h2>
                <p className="text-base text-[#D7E6DB] leading-relaxed">{h.askSubtitle}</p>
                <div className="space-y-2.5 pt-2">
                  {h.askPrompts.map((q) => (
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
                <span>{h.askCta}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Benefits + Trust & Safety */}
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-card border border-border rounded-3xl p-7 space-y-4">
                <h2 className="font-heading text-2xl font-extrabold text-[#14452F] dark:text-emerald-300">
                  {h.whyTrustTitle}
                </h2>
                <ul className="space-y-3.5 text-sm sm:text-base text-muted-foreground">
                  {h.trustItems.map((item) => (
                    <li key={item.strong} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-foreground">{item.strong}</strong> {item.rest}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-muted border border-border rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#14452F] text-[#FACC15] flex items-center justify-center shrink-0">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-lg text-foreground">{h.readyTitle}</h3>
                    <p className="text-sm text-muted-foreground">{h.readySubtitle}</p>
                  </div>
                </div>
                <Link
                  href="/sell-produce"
                  className="km-btn-press inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#14452F] hover:bg-[#0E3423] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-sm shrink-0"
                >
                  {h.startSellingBtn}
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
