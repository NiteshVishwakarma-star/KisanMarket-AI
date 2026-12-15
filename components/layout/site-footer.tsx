"use client";

import React from "react";
import Link from "next/link";
import { Sprout, ShieldCheck, Mail, MapPin } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#14452F] dark:bg-[#09110D] text-[#F7F5EE] border-t border-[#215B3F] dark:border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Summary */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#2E7D32] flex items-center justify-center text-[#FACC15]">
                <Sprout className="w-6 h-6" />
              </div>
              <div>
                <span className="font-heading font-extrabold text-xl text-white">
                  KisanMarket AI
                </span>
                <p className="text-xs text-[#CDE0D2]">{t("footer.tagline")}</p>
              </div>
            </Link>
            <p className="text-sm text-[#CDE0D2] leading-relaxed">
              {t("footer.description")}
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FDE68A] bg-[#0E3423] px-3 py-1.5 rounded-lg border border-[#215B3F]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t("footer.badge")}</span>
            </div>
          </div>

          {/* Platform Navigation */}
          <div className="space-y-3">
            <h3 className="font-heading font-bold text-base text-white">{t("footer.platformTitle")}</h3>
            <ul className="space-y-2.5 text-sm text-[#CDE0D2]">
              <li>
                <Link href="/marketplace" className="hover:text-white transition-colors">
                  {t("footer.browseMarketplace")}
                </Link>
              </li>
              <li>
                <Link href="/market-prices" className="hover:text-white transition-colors">
                  {t("footer.livePrices")}
                </Link>
              </li>
              <li>
                <Link href="/ai-assistant" className="hover:text-white transition-colors">
                  {t("footer.aiAssistant")}
                </Link>
              </li>
              <li>
                <Link href="/sell-produce" className="hover:text-white transition-colors">
                  {t("footer.sellProduce")}
                </Link>
              </li>
              <li>
                <Link href="/buyers-deals" className="hover:text-white transition-colors">
                  {t("footer.buyersDeals")}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  {t("footer.aboutSafety")}
                </Link>
              </li>
              <li>
                <Link href="/research-poster" className="hover:text-white transition-colors">
                  {t("footer.researchPoster")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Advisory & Farmer Tools */}
          <div className="space-y-3">
            <h3 className="font-heading font-bold text-base text-white">{t("footer.advisoryTitle")}</h3>
            <ul className="space-y-2.5 text-sm text-[#CDE0D2]">
              <li>
                <Link href="/crop-analysis" className="hover:text-white transition-colors">
                  {t("footer.cropDoctor")}
                </Link>
              </li>
              <li>
                <Link href="/weather" className="hover:text-white transition-colors">
                  {t("footer.weatherAlerts")}
                </Link>
              </li>
              <li>
                <Link href="/schemes" className="hover:text-white transition-colors">
                  {t("footer.govtSchemes")}
                </Link>
              </li>
              <li>
                <Link href="/voice-assistant" className="hover:text-white transition-colors">
                  {t("footer.voiceAssistant")}
                </Link>
              </li>
              <li>
                <Link href="/kcc-application" className="hover:text-white transition-colors">
                  {t("footer.kccPortal")}
                </Link>
              </li>
              <li>
                <Link href="/calendar" className="hover:text-white transition-colors">
                  {t("footer.calendarTasks")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Farmer Desk */}
          <div className="space-y-3">
            <h3 className="font-heading font-bold text-base text-white">{t("footer.helpdeskTitle")}</h3>
            <ul className="space-y-3 text-sm text-[#CDE0D2]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                <span>{t("footer.address")}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span>support@kisanmarket-ai.example</span>
              </li>
            </ul>
            <div className="pt-2">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center h-10 px-4 rounded-xl bg-[#EAB308] hover:bg-[#CA8A04] text-[#1C241E] font-bold text-sm transition-colors"
              >
                {t("footer.registerFarmer")}
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#215B3F] dark:border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#B6D0BE]">
          <p>© {new Date().getFullYear()} {t("footer.copyright")}</p>
          <p>
            {t("footer.creditsPrefix")}{" "}
            <Link href="/about#photo-credits" className="underline hover:text-white">
              {t("footer.creditsLink")}
            </Link>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
