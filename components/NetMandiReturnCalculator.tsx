'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, IndianRupee, Info } from 'lucide-react';
import { calculateNetMandiReturn } from '@/lib/mandi/netReturnCalculator';
import { useLanguage } from '@/contexts/LanguageContext';

interface NetMandiReturnCalculatorProps {
  selectedCommodity?: string;
  selectedMarket?: string;
  suggestedPricePerQuintal?: number;
}

const LABELS = {
  en: {
    title: 'Net Mandi Return Calculator (Estimate)',
    subtitle:
      'Estimate your take-home earnings after transport, loading, mandi commission, and other costs.',
    cropContext: 'Selected Produce:',
    quantity: 'Quantity (Quintals)',
    expectedPrice: 'Expected Modal Price (₹ / Quintal)',
    transportCost: 'Transport Cost (₹ total)',
    loadingCost: 'Loading / Unloading / Hamali Cost (₹ total)',
    commissionLabel: 'Mandi Commission / Adat',
    fixedMode: 'Fixed ₹',
    percentMode: '% of Revenue',
    otherExpenses: 'Other Expenses (Packaging, Grading, etc. ₹)',
    grossRevenue: 'Expected Selling Revenue',
    totalDeductions: 'Total Expenses',
    netReturn: 'Estimated Net Return',
    effectiveRate: 'Effective Net Rate',
    disclaimer:
      'Estimate only: Actual payout depends on weighed quantity, moisture/quality deductions, and APMC receipts.',
  },
  hi: {
    title: 'शुद्ध मंडी आय कैलकुलेटर (अनुमानित)',
    subtitle: 'भाड़ा, हमाली, मंडी कमीशन और अन्य खर्च घटाकर अपनी संभावित शुद्ध आय जानें।',
    cropContext: 'चयनित उपज:',
    quantity: 'मात्रा (क्विंटल में)',
    expectedPrice: 'अपेक्षित भाव (₹ प्रति क्विंटल)',
    transportCost: 'परिवहन / भाड़ा खर्च (₹ कुल)',
    loadingCost: 'लोडिंग / तुलाई / हमाली खर्च (₹ कुल)',
    commissionLabel: 'मंडी कमीशन / आढ़त',
    fixedMode: 'निश्चित ₹',
    percentMode: 'बिक्री का %',
    otherExpenses: 'अन्य खर्च (बारदाना, छंटाई आदि ₹)',
    grossRevenue: 'अनुमानित कुल बिक्री आय',
    totalDeductions: 'कुल खर्च',
    netReturn: 'अनुमानित शुद्ध बचत (Net Return)',
    effectiveRate: 'प्रभावी शुद्ध दर',
    disclaimer:
      'केवल अनुमान: वास्तविक राशि मंडी तौल, नमी व गुणवत्ता जांच तथा पक्की रसीद पर निर्भर करेगी।',
  },
  mr: {
    title: 'निव्वळ मंडी परतावा कॅल्क्युलेटर (अंदाजित)',
    subtitle: 'वाहतूक, हमाली, अडत/कमिशन आणि इतर खर्च वजा करून अंदाजे निव्वळ उत्पन्न काढा.',
    cropContext: 'निवडलेले पीक:',
    quantity: 'वजन / प्रमाण (क्विंटल)',
    expectedPrice: 'अपेक्षित दर (₹ प्रति क्विंटल)',
    transportCost: 'वाहतूक खर्च (₹ एकूण)',
    loadingCost: 'हमाली / तोलाई खर्च (₹ एकूण)',
    commissionLabel: 'अडत / कमिशन',
    fixedMode: 'थेट ₹',
    percentMode: 'विक्रीच्या %',
    otherExpenses: 'इतर खर्च (बारदान, प्रतवारी इ. ₹)',
    grossRevenue: 'अपेक्षित एकूण विक्री रक्कम',
    totalDeductions: 'एकूण खर्च',
    netReturn: 'अंदाजे निव्वळ नफा (Net Return)',
    effectiveRate: 'प्रभावी निव्वळ दर',
    disclaimer:
      'केवळ अंदाज: प्रत्यक्ष रक्कम मंडीतील काटा वजन, प्रतवारी आणि अधिकृत पावतीवर अवलंबून असते.',
  },
};

export default function NetMandiReturnCalculator({
  selectedCommodity,
  selectedMarket,
  suggestedPricePerQuintal,
}: NetMandiReturnCalculatorProps) {
  const { language } = useLanguage();
  const l = LABELS[language as 'en' | 'hi' | 'mr'] || LABELS.en;

  const [quantityQuintals, setQuantityQuintals] = useState(10);
  const [customPrice, setCustomPrice] = useState<number | null>(null);
  const expectedPricePerQuintal =
    customPrice !== null
      ? customPrice
      : suggestedPricePerQuintal && suggestedPricePerQuintal > 0
      ? suggestedPricePerQuintal
      : 2800;
  const [transportCost, setTransportCost] = useState(1500);
  const [loadingCost, setLoadingCost] = useState(400);
  const [commissionMode, setCommissionMode] = useState<'fixed' | 'percent'>('percent');
  const [commissionValue, setCommissionValue] = useState(2);
  const [otherExpenses, setOtherExpenses] = useState(300);

  const result = useMemo(
    () =>
      calculateNetMandiReturn({
        quantityQuintals,
        expectedPricePerQuintal,
        transportCost,
        loadingCost,
        commissionMode,
        commissionValue,
        otherExpenses,
      }),
    [
      quantityQuintals,
      expectedPricePerQuintal,
      transportCost,
      loadingCost,
      commissionMode,
      commissionValue,
      otherExpenses,
    ]
  );

  const formatINR = (val: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <section
      id="net-return-calculator"
      className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-card p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-600 text-white flex-shrink-0">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-foreground">{l.title}</h2>
            <p className="text-sm text-muted-foreground">{l.subtitle}</p>
          </div>
        </div>
        {selectedCommodity && (
          <div className="text-xs px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-semibold">
            {l.cropContext} {selectedCommodity}
            {selectedMarket ? ` — ${selectedMarket}` : ''}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-1">
            {l.quantity}
          </label>
          <input
            type="number"
            min={0}
            step="0.5"
            value={quantityQuintals}
            onChange={(e) => setQuantityQuintals(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-1">
            {l.expectedPrice}
          </label>
          <input
            type="number"
            min={0}
            step="10"
            value={expectedPricePerQuintal}
            onChange={(e) =>
              setCustomPrice(Math.max(0, Number(e.target.value) || 0))
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-1">
            {l.transportCost}
          </label>
          <input
            type="number"
            min={0}
            step="50"
            value={transportCost}
            onChange={(e) => setTransportCost(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-1">
            {l.loadingCost}
          </label>
          <input
            type="number"
            min={0}
            step="50"
            value={loadingCost}
            onChange={(e) => setLoadingCost(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-muted-foreground">
              {l.commissionLabel}
            </label>
            <div className="inline-flex rounded-lg border border-border overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setCommissionMode('percent')}
                className={`px-2 py-0.5 font-medium ${
                  commissionMode === 'percent'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-background text-muted-foreground'
                }`}
              >
                {l.percentMode}
              </button>
              <button
                type="button"
                onClick={() => setCommissionMode('fixed')}
                className={`px-2 py-0.5 font-medium ${
                  commissionMode === 'fixed'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-background text-muted-foreground'
                }`}
              >
                {l.fixedMode}
              </button>
            </div>
          </div>
          <input
            type="number"
            min={0}
            step={commissionMode === 'percent' ? '0.5' : '50'}
            value={commissionValue}
            onChange={(e) => setCommissionValue(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-1">
            {l.otherExpenses}
          </label>
          <input
            type="number"
            min={0}
            step="50"
            value={otherExpenses}
            onChange={(e) => setOtherExpenses(Math.max(0, Number(e.target.value) || 0))}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Results Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
        <div className="rounded-xl border border-border bg-background p-4">
          <div className="text-xs text-muted-foreground">{l.grossRevenue}</div>
          <div className="text-xl font-bold text-foreground mt-1">
            {formatINR(result.expectedSellingRevenue)}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-background p-4">
          <div className="text-xs text-muted-foreground">{l.totalDeductions}</div>
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            - {formatINR(result.totalExpenses)}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">
            Commission: {formatINR(result.commissionAmount)} ({result.expenseSharePercent}% of revenue)
          </div>
        </div>

        <div
          className={`rounded-xl border p-4 ${
            result.isProfitable
              ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/40'
              : 'border-red-300 bg-red-50/70 dark:border-red-800 dark:bg-red-950/40'
          }`}
        >
          <div className="text-xs font-semibold text-foreground">{l.netReturn}</div>
          <div
            className={`text-2xl font-black mt-1 inline-flex items-center gap-1 ${
              result.isProfitable
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-red-700 dark:text-red-300'
            }`}
          >
            <IndianRupee className="h-5 w-5" />
            {result.netReturn.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-background p-4">
          <div className="text-xs text-muted-foreground">{l.effectiveRate}</div>
          <div className="text-xl font-bold text-foreground mt-1">
            ₹{result.effectivePricePerQuintal.toLocaleString('en-IN')} / qtl
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground">
        <Info className="h-4 w-4 flex-shrink-0 mt-0.5 text-primary" />
        <span>{l.disclaimer}</span>
      </div>
    </section>
  );
}
