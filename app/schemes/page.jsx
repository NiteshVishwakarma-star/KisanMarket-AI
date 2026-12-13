'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ExternalLink,
  Phone,
  CheckCircle2,
  FileText,
  CalendarCheck,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import SourceFreshnessPanel from '@/components/SourceFreshnessPanel';
import ExpertAssistanceBanner from '@/components/ExpertAssistanceBanner';
import FarmerFeedbackWidget from '@/components/FarmerFeedbackWidget';
import { saveData, getData } from '@/lib/indexedDB';

const SCHEMES_OFFLINE_KEY = 'kisanai_verified_schemes_cache';

const CATEGORIES = [
  { id: 'all', en: 'All Schemes', hi: 'सभी योजनाएं', mr: 'सर्व योजना' },
  { id: 'income-support', en: 'Income Support', hi: 'आय सहायता', mr: 'उत्पन्न सहाय्य' },
  { id: 'insurance', en: 'Crop Insurance', hi: 'फसल बीमा', mr: 'पीक विमा' },
  { id: 'credit', en: 'Farm Credit / KCC', hi: 'कृषि ऋण / KCC', mr: 'कृषी कर्ज / KCC' },
  { id: 'soil', en: 'Soil Health', hi: 'मृदा स्वास्थ्य', mr: 'मृदा आरोग्य' },
  { id: 'irrigation', en: 'Solar & Irrigation', hi: 'सोलर व सिंचाई', mr: 'सौर व सिंचन' },
  { id: 'market', en: 'e-NAM Market', hi: 'ई-नाम मंडी', mr: 'ई-नाम बाजार' },
];

export default function SchemesPage() {
  const { language } = useLanguage();
  const [schemes, setSchemes] = useState([]);
  const [meta, setMeta] = useState({
    source: 'Official Central Government Portal Directory (gov.in)',
    lastVerifiedDate: '2025-11-01',
    disclaimer: '',
  });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);

  const loadSchemes = useCallback(async () => {
    setLoading(true);
    setIsOfflineFallback(false);
    try {
      const params = new URLSearchParams({ lang: language || 'en', category });
      if (search.trim()) params.set('q', search.trim());
      const res = await fetch(`/api/schemes?${params.toString()}`);
      if (!res.ok) throw new Error('Schemes endpoint error');
      const data = await res.json();
      setSchemes(Array.isArray(data?.schemes) ? data.schemes : []);
      if (data?.meta) setMeta(data.meta);
      await saveData(SCHEMES_OFFLINE_KEY, data, 7 * 24 * 60 * 60 * 1000).catch(() => {});
    } catch {
      const cached = await getData(SCHEMES_OFFLINE_KEY).catch(() => null);
      if (cached?.schemes) {
        setSchemes(cached.schemes);
        setIsOfflineFallback(true);
      }
    } finally {
      setLoading(false);
    }
  }, [language, category, search]);

  useEffect(() => {
    const t = setTimeout(() => loadSchemes(), 150);
    return () => clearTimeout(t);
  }, [loadSchemes]);

  const langKey = ['en', 'hi', 'mr', 'gu', 'ml'].includes(language) ? language : 'en';

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-foreground tracking-tight">
              {language === 'hi'
                ? 'सरकारी कृषि योजनाएं (सत्यापित निर्देशिका)'
                : language === 'mr'
                ? 'शासकीय कृषी योजना (अधिकृत माहिती)'
                : 'Verified Government Agricultural Schemes'}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Official eligibility criteria, required documents, application steps, and direct .gov.in portal links.
            </p>
          </div>
          <Link
            href="/schemes/eligibility-checker"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors self-start"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Check Eligibility
          </Link>
        </header>

        <SourceFreshnessPanel
          source={meta.source}
          lastUpdated={`${meta.lastVerifiedDate}T00:00:00Z`}
          availability={isOfflineFallback ? 'offline' : 'live'}
          staleMessage={meta.disclaimer}
        />

        {/* Filter Controls */}
        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3">
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search schemes (e.g. PM-KISAN, Insurance, KCC, Soil)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  category === cat.id
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-background text-foreground border-border hover:bg-muted'
                }`}
              >
                {cat[language] || cat.en}
              </button>
            ))}
          </div>
        </section>

        {/* Schemes List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-48 rounded-2xl border border-border bg-card animate-pulse" />
            ))}
          </div>
        ) : schemes.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No schemes matched your search. Clear filters to view all verified government schemes.
          </div>
        ) : (
          <div className="space-y-5">
            {schemes.map((scheme) => (
              <article
                key={scheme.id}
                className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full mb-2">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified Portal: {scheme.ministry}
                    </div>
                    <h2 className="text-xl font-bold text-foreground">
                      {scheme.schemeName[langKey] || scheme.schemeName.en}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      {scheme.description[langKey] || scheme.description.en}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 flex-shrink-0">
                    <a
                      href={scheme.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold"
                    >
                      Official Website
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={`tel:${scheme.helplineNumber.replace(/[^0-9]/g, '')}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold"
                    >
                      <Phone className="h-3.5 w-3.5 text-emerald-600" />
                      {scheme.helplineNumber}
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-border/60 text-xs sm:text-sm">
                  <div>
                    <h3 className="font-bold text-foreground mb-1.5 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Eligibility Criteria
                    </h3>
                    <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                      {(scheme.eligibilityCriteria[langKey] || scheme.eligibilityCriteria.en).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-bold text-foreground mb-1.5 flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-emerald-600" />
                      Required Documents
                    </h3>
                    <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                      {(scheme.requiredDocuments[langKey] || scheme.requiredDocuments.en).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-bold text-foreground mb-1.5 flex items-center gap-1.5">
                      <CalendarCheck className="h-4 w-4 text-emerald-600" />
                      Application Procedure
                    </h3>
                    <ol className="list-decimal pl-4 space-y-1 text-muted-foreground">
                      {(scheme.applicationProcedure[langKey] || scheme.applicationProcedure.en).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground pt-2 border-t border-border/50 flex flex-wrap justify-between gap-2">
                  <span>Last Verified: {scheme.lastVerifiedDate}</span>
                  <span>Helpline: {scheme.helplineNumber}</span>
                </div>
              </article>
            ))}
          </div>
        )}

        <ExpertAssistanceBanner />
        <FarmerFeedbackWidget feature="schemes" />
      </div>
    </div>
  );
}
