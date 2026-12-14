import React from "react";
import Link from "next/link";
import { Sprout, ShieldCheck, Mail, MapPin } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="bg-[#14452F] text-[#F7F5EE] border-t border-[#215B3F]">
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
                <p className="text-xs text-[#CDE0D2]">Sell Smarter. Earn Better.</p>
              </div>
            </Link>
            <p className="text-sm text-[#CDE0D2] leading-relaxed">
              Helping Indian farmers compare regional APMC mandi prices, connect directly with verified buyers, and make informed selling decisions.
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FDE68A] bg-[#0E3423] px-3 py-1.5 rounded-lg border border-[#215B3F]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Transparent &amp; Farmer-First</span>
            </div>
          </div>

          {/* Platform Navigation */}
          <div className="space-y-3">
            <h3 className="font-heading font-bold text-base text-white">Platform</h3>
            <ul className="space-y-2.5 text-sm text-[#CDE0D2]">
              <li>
                <Link href="/marketplace" className="hover:text-white transition-colors">
                  Browse Marketplace
                </Link>
              </li>
              <li>
                <Link href="/market-prices" className="hover:text-white transition-colors">
                  Live APMC Crop Prices
                </Link>
              </li>
              <li>
                <Link href="/ai-assistant" className="hover:text-white transition-colors">
                  AI Farming Assistant
                </Link>
              </li>
              <li>
                <Link href="/sell-produce" className="hover:text-white transition-colors">
                  Sell Your Produce
                </Link>
              </li>
              <li>
                <Link href="/buyers-deals" className="hover:text-white transition-colors">
                  Verified Buyers &amp; Deals
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Us &amp; Safety
                </Link>
              </li>
              <li>
                <Link href="/research-poster" className="hover:text-white transition-colors">
                  ShodhVedh Research Poster
                </Link>
              </li>
            </ul>
          </div>

          {/* Advisory & Farmer Tools */}
          <div className="space-y-3">
            <h3 className="font-heading font-bold text-base text-white">Advisory &amp; Schemes</h3>
            <ul className="space-y-2.5 text-sm text-[#CDE0D2]">
              <li>
                <Link href="/crop-analysis" className="hover:text-white transition-colors">
                  AI Crop Doctor
                </Link>
              </li>
              <li>
                <Link href="/weather" className="hover:text-white transition-colors">
                  Weather Alerts &amp; Forecast
                </Link>
              </li>
              <li>
                <Link href="/schemes" className="hover:text-white transition-colors">
                  Verified Govt. Schemes
                </Link>
              </li>
              <li>
                <Link href="/voice-assistant" className="hover:text-white transition-colors">
                  Voice Assistant (MR/HI/EN)
                </Link>
              </li>
              <li>
                <Link href="/kcc-application" className="hover:text-white transition-colors">
                  KCC Credit Portal
                </Link>
              </li>
              <li>
                <Link href="/calendar" className="hover:text-white transition-colors">
                  Farming Calendar &amp; Tasks
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Farmer Desk */}
          <div className="space-y-3">
            <h3 className="font-heading font-bold text-base text-white">Farmer Helpdesk</h3>
            <ul className="space-y-3 text-sm text-[#CDE0D2]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                <span>Panchavati Agri Hub, Nashik District, Maharashtra</span>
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
                Register as a Farmer
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#215B3F] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#B6D0BE]">
          <p>© {new Date().getFullYear()} KisanMarket AI. Built for Indian Farmers &amp; FPO Collectives.</p>
          <p>
            Crop photography via{" "}
            <Link href="/about#photo-credits" className="underline hover:text-white">
              Wikimedia Commons (CC &amp; Public Domain)
            </Link>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
