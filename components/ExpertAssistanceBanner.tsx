'use client';

import React from 'react';
import { PhoneCall, ShieldAlert, Building2, ExternalLink } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const COPY = {
  en: {
    title: 'Need Verified Agricultural Expert Help?',
    subtitle:
      'For severe crop loss, emergency pest outbreaks, or chemical pesticide prescriptions, escalate immediately to qualified public extension officers.',
    kccLabel: 'Kisan Call Centre (24x7 Toll-Free)',
    kvkLabel: 'Nearest Krishi Vigyan Kendra (KVK)',
    kvkLinkText: 'Find District KVK',
    portalLabel: 'Official Farmer Advisory Portal',
    emergencyNote:
      'Emergency Guidance: Isolate affected plants/plots safely and carry clear leaf/stem photos or a sealed sample to your district KVK or Block Agriculture Officer before spraying.',
  },
  hi: {
    title: 'कृषि विशेषज्ञ और अधिकारी सहायता',
    subtitle:
      'गंभीर फसल नुकसान, आपातकालीन कीट प्रकोप या रासायनिक छिड़काव की सटीक मात्रा के लिए तुरंत प्रमाणित कृषि अधिकारी से संपर्क करें।',
    kccLabel: 'किसान कॉल सेंटर (टोल-फ्री)',
    kvkLabel: 'नजदीकी कृषि विज्ञान केंद्र (KVK)',
    kvkLinkText: 'अपना जिला KVK खोजें',
    portalLabel: 'आधिकारिक किसान पोर्टल',
    emergencyNote:
      'आपातकालीन सलाह: किसी भी छिड़काव से पहले प्रभावित पत्ती या पौधे की स्पष्ट फोटो लेकर नजदीकी KVK या ब्लॉक कृषि अधिकारी से पुष्टि करें।',
  },
  mr: {
    title: 'प्रमाणित कृषी तज्ज्ञ व अधिकारी मदत',
    subtitle:
      'गंभीर पीक नुकसान, कीड-रोगाचा मोठा प्रादुर्भाव किंवा फवारणीच्या अचूक मात्रेसाठी त्वरित अधिकृत कृषी अधिकाऱ्यांशी संपर्क साधा.',
    kccLabel: 'किसान कॉल सेंटर (निःशुल्क)',
    kvkLabel: 'जवळचे कृषी विज्ञान केंद्र (KVK)',
    kvkLinkText: 'जिल्हा KVK शोधा',
    portalLabel: 'अधिकृत शेतकरी पोर्टल',
    emergencyNote:
      'तात्काळ सूचना: कोणतीही फवारणी करण्यापूर्वी प्रादुर्भावग्रस्त पानांचा नमुना किंवा फोटो घेऊन कृषी सहायक / तालुका कृषी अधिकाऱ्यांचा सल्ला घ्या.',
  },
};

export default function ExpertAssistanceBanner() {
  const { language } = useLanguage();
  const c = COPY[language as 'en' | 'hi' | 'mr'] || COPY.en;

  return (
    <section className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-600 text-white flex-shrink-0">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base sm:text-lg font-bold text-foreground">{c.title}</h3>
          <p className="text-sm text-muted-foreground mt-1">{c.subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <a
          href="tel:18001801551"
          className="flex items-center gap-3 p-3.5 rounded-xl bg-card border border-border hover:border-emerald-500 transition-colors"
        >
          <PhoneCall className="h-5 w-5 text-emerald-600 flex-shrink-0" />
          <div>
            <div className="text-xs text-muted-foreground">{c.kccLabel}</div>
            <div className="text-base font-bold text-foreground">1800-180-1551</div>
          </div>
        </a>

        <a
          href="https://kvk.icar.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-card border border-border hover:border-emerald-500 transition-colors"
        >
          <div>
            <div className="text-xs text-muted-foreground">{c.kvkLabel}</div>
            <div className="text-sm font-bold text-foreground">{c.kvkLinkText}</div>
          </div>
          <ExternalLink className="h-4 w-4 text-emerald-600 flex-shrink-0" />
        </a>

        <a
          href="https://farmer.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-card border border-border hover:border-emerald-500 transition-colors"
        >
          <div>
            <div className="text-xs text-muted-foreground">{c.portalLabel}</div>
            <div className="text-sm font-bold text-foreground">farmer.gov.in</div>
          </div>
          <ExternalLink className="h-4 w-4 text-emerald-600 flex-shrink-0" />
        </a>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 p-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
        <ShieldAlert className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-600" />
        <span>{c.emergencyNote}</span>
      </div>
    </section>
  );
}
