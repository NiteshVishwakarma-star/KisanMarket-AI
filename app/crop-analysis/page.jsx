'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  Upload,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  HelpCircle,
  Leaf,
  Sprout,
  RefreshCw,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import ExpertAssistanceBanner from '@/components/ExpertAssistanceBanner';
import FarmerFeedbackWidget from '@/components/FarmerFeedbackWidget';
import { saveData, getData } from '@/lib/indexedDB';

const CACHE_KEY = 'kisanai_last_crop_advisory';

const COPY = {
  en: {
    title: 'AI Crop Doctor & Advisory',
    subtitle:
      'Share crop details, field symptoms, and an optional clear leaf photo for cautious, safe preliminary guidance.',
    cropLabel: 'Crop Name',
    cropPlaceholder: 'e.g., Tomato, Wheat, Onion, Cotton',
    locationLabel: 'District / State',
    locationPlaceholder: 'e.g., Nashik, Maharashtra',
    stageLabel: 'Growth Stage',
    symptomsLabel: 'Observed Symptoms',
    symptomsPlaceholder: 'Describe leaf spots, yellowing, curling, wilting, or visible insects...',
    uploadLabel: 'Crop / Leaf Photo (Optional, JPG/PNG/WebP up to 5MB)',
    choosePhoto: 'Choose Photo',
    analyzeBtn: 'Get Cautious Crop Advisory',
    analyzing: 'Analyzing safely...',
    possibleIssues: 'Possible Factors to Check',
    observedClues: 'Observed & Reported Clues',
    safeSteps: 'Safe Next Steps',
    preventiveSteps: 'Preventive Care Practices',
    uncertaintyTitle: 'Uncertainty & Field Verification',
    offlineSavedTitle: 'Last Saved Offline Advisory',
  },
  hi: {
    title: 'AI फसल डॉक्टर एवं कृषि सलाह',
    subtitle: 'प्रारंभिक सुरक्षित मार्गदर्शन के लिए फसल का नाम, लक्षण और साफ पत्ती की फोटो साझा करें।',
    cropLabel: 'फसल का नाम',
    cropPlaceholder: 'जैसे टमाटर, गेहूं, प्याज, कपास',
    locationLabel: 'जिला / राज्य',
    locationPlaceholder: 'जैसे नासिक, महाराष्ट्र',
    stageLabel: 'फसल की अवस्था',
    symptomsLabel: 'दिखाई देने वाले लक्षण',
    symptomsPlaceholder: 'पत्तियों पर धब्बे, पीलापन, मुड़ना, मुरझाना या कीट का विवरण लिखें...',
    uploadLabel: 'फसल / पत्ती की फोटो (वैकल्पिक, अधिकतम 5MB)',
    choosePhoto: 'फोटो चुनें',
    analyzeBtn: 'प्रारंभिक कृषि सलाह प्राप्त करें',
    analyzing: 'सुरक्षित विश्लेषण जारी है...',
    possibleIssues: 'संभावित समस्याएं (जांच हेतु)',
    observedClues: 'देखे गए लक्षण व संकेत',
    safeSteps: 'सुरक्षित अगले कदम',
    preventiveSteps: 'बचाव के उपाय',
    uncertaintyTitle: 'अनिश्चितता और खेत सत्यापन',
    offlineSavedTitle: 'पिछली सहेजी गई सलाह',
  },
  mr: {
    title: 'AI पीक डॉक्टर आणि सल्लामसलत',
    subtitle: 'सुरक्षित प्राथमिक मार्गदर्शनासाठी पिकाचे नाव, लक्षणे आणि पानांचा स्पष्ट फोटो द्या.',
    cropLabel: 'पिकाचे नाव',
    cropPlaceholder: 'उदा. टोमॅटो, कांदा, गहू, कापूस',
    locationLabel: 'जिल्हा / राज्य',
    locationPlaceholder: 'उदा. नाशिक, महाराष्ट्र',
    stageLabel: 'पिकाची अवस्था',
    symptomsLabel: 'दिसणारी लक्षणे',
    symptomsPlaceholder: 'पानांवरील ठिपके, पिवळेपणा, चुरडा-मुरडा किंवा किडीचा प्रादुर्भाव लिहा...',
    uploadLabel: 'पिकाचा / पानाचा फोटो (ऐच्छिक, कमाल 5MB)',
    choosePhoto: 'फोटो निवडा',
    analyzeBtn: 'सुरक्षित पीक सल्ला मिळवा',
    analyzing: 'विश्लेषण सुरू आहे...',
    possibleIssues: 'संभाव्य कारणे (पडताळणीसाठी)',
    observedClues: 'नोंदवलेली लक्षणे',
    safeSteps: 'सुरक्षित पुढील पावले',
    preventiveSteps: 'प्रतिबंधात्मक उपाययोजना',
    uncertaintyTitle: 'अनिश्चितता आणि प्रत्यक्ष तपासणी',
    offlineSavedTitle: 'शेवटचा जतन केलेला सल्ला',
  },
};

export default function CropAnalysisPage() {
  const { language } = useLanguage();
  const c = COPY[language] || COPY.en;

  const [cropName, setCropName] = useState('');
  const [location, setLocation] = useState('');
  const [growthStage, setGrowthStage] = useState('Vegetative');
  const [symptoms, setSymptoms] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState(null);
  const [warning, setWarning] = useState(null);
  const [fromOfflineCache, setFromOfflineCache] = useState(false);

  useEffect(() => {
    getData(CACHE_KEY)
      .then((cached) => {
        if (cached && !analysis) {
          setAnalysis(cached);
          setFromOfflineCache(true);
        }
      })
      .catch(() => {});
  }, []);

  const handleFileChange = useCallback((file) => {
    setError(null);
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP photo.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage({
        dataUrl: String(reader.result),
        mimeType: file.type,
        name: file.name,
      });
    };
    reader.onerror = () => setError('Could not read the selected image file.');
    reader.readAsDataURL(file);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setWarning(null);
    setFromOfflineCache(false);

    if (!selectedImage && !symptoms.trim() && !cropName.trim()) {
      setError('Please enter your crop name / symptoms or upload a crop photo.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/crop-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropName,
          location,
          growthStage,
          symptoms,
          language,
          image: selectedImage?.dataUrl,
          imageMimeType: selectedImage?.mimeType,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.analysis) {
        throw new Error(json?.error || 'Crop advisory request failed.');
      }
      setAnalysis(json.analysis);
      if (json.warning) setWarning(json.warning);
      await saveData(CACHE_KEY, json.analysis, 7 * 24 * 60 * 60 * 1000).catch(() => {});
    } catch (err) {
      setError(err?.message || 'Unable to reach crop advisory service right now.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            {c.title}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">{c.subtitle}</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 shadow-sm space-y-4 self-start"
          >
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {c.cropLabel}
              </label>
              <input
                type="text"
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder={c.cropPlaceholder}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  {c.locationLabel}
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={c.locationPlaceholder}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  {c.stageLabel}
                </label>
                <select
                  value={growthStage}
                  onChange={(e) => setGrowthStage(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Seedling">Seedling / Nursery</option>
                  <option value="Vegetative">Vegetative Growth</option>
                  <option value="Flowering">Flowering</option>
                  <option value="Fruiting / Grain Fill">Fruiting / Grain Fill</option>
                  <option value="Pre-Harvest">Pre-Harvest</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {c.symptomsLabel}
              </label>
              <textarea
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder={c.symptomsPlaceholder}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                {c.uploadLabel}
              </label>
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border hover:border-emerald-500 bg-background/70 p-4 cursor-pointer transition-colors text-center">
                {selectedImage ? (
                  <div className="space-y-2 w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedImage.dataUrl}
                      alt="Selected crop preview"
                      className="max-h-40 mx-auto rounded-lg object-contain"
                    />
                    <span className="text-xs text-muted-foreground block truncate">
                      {selectedImage.name}
                    </span>
                  </div>
                ) : (
                  <>
                    <Camera className="h-7 w-7 text-emerald-600 mb-1.5" />
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <Upload className="h-3.5 w-3.5" />
                      {c.choosePhoto}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />
              </label>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isAnalyzing}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold transition-colors"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {c.analyzing}
                </>
              ) : (
                <>
                  <Sprout className="h-4 w-4" />
                  {c.analyzeBtn}
                </>
              )}
            </button>
          </form>

          {/* Structured Safe Advisory Output */}
          <section className="lg:col-span-7 space-y-4">
            {warning && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-3 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
                {warning}
              </div>
            )}

            {analysis ? (
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
                  <div className="flex items-center gap-2">
                    <Leaf className="h-5 w-5 text-emerald-600" />
                    <span className="font-bold text-foreground">
                      {fromOfflineCache ? c.offlineSavedTitle : 'Preliminary Field Advisory'}
                    </span>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 font-semibold">
                    Not a Confirmed Diagnosis ({analysis.confidenceLevel})
                  </span>
                </div>

                <div className="space-y-4 text-sm">
                  <div>
                    <h2 className="font-bold text-foreground mb-1.5 flex items-center gap-1.5">
                      <HelpCircle className="h-4 w-4 text-emerald-600" />
                      {c.possibleIssues}
                    </h2>
                    <ul className="list-disc pl-5 space-y-1 text-foreground">
                      {(analysis.possibleIssues || []).map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h2 className="font-bold text-foreground mb-1.5">{c.observedClues}</h2>
                    <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                      {(analysis.observedSymptoms || []).map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h2 className="font-bold text-foreground mb-1.5 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {c.safeSteps}
                    </h2>
                    <ul className="list-disc pl-5 space-y-1 text-foreground">
                      {(analysis.safeNextSteps || []).map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h2 className="font-bold text-foreground mb-1.5">{c.preventiveSteps}</h2>
                    <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                      {(analysis.preventiveRecommendations || []).map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 space-y-1 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                    <div className="font-bold flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-amber-600 flex-shrink-0" />
                      {c.uncertaintyTitle}
                    </div>
                    <p>{analysis.uncertaintyNote}</p>
                    <p className="font-semibold pt-1">{analysis.expertEscalation}</p>
                  </div>

                  <p className="text-xs text-muted-foreground border-t border-border/60 pt-3">
                    {analysis.disclaimer}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center space-y-2">
                <RefreshCw className="h-7 w-7 text-muted-foreground mx-auto" />
                <p className="text-sm text-muted-foreground">
                  Fill in your crop details and symptoms on the left to receive safe, structured guidance.
                </p>
              </div>
            )}
          </section>
        </div>

        <ExpertAssistanceBanner />
        <FarmerFeedbackWidget feature="crop-analysis" />
      </div>
    </div>
  );
}
