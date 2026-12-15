'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  X,
  AlertTriangle,
  WifiOff,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import ExpertAssistanceBanner from '@/components/ExpertAssistanceBanner';
import FarmerFeedbackWidget from '@/components/FarmerFeedbackWidget';
import { saveData, getData } from '@/lib/indexedDB';

const CACHE_KEY = 'kisanai_last_crop_advisory';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const VERCEL_SAFE_DATA_URL_BYTES = Math.floor(3.8 * 1024 * 1024);
const REQUEST_TIMEOUT_MS = 35000;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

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
    uploadLabel: 'Crop / Leaf Photo (Optional, JPG/JPEG/PNG/WebP up to 5 MB)',
    choosePhoto: 'Choose Photo or Drag & Drop',
    changePhoto: 'Change Photo',
    removePhoto: 'Remove',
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
    uploadLabel: 'फसल / पत्ती की फोटो (वैकल्पिक, JPG/JPEG/PNG/WebP अधिकतम 5 MB)',
    choosePhoto: 'फोटो चुनें या यहाँ खींचें',
    changePhoto: 'फोटो बदलें',
    removePhoto: 'हटाएं',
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
    uploadLabel: 'पिकाचा / पानाचा फोटो (ऐच्छिक, JPG/JPEG/PNG/WebP कमाल 5 MB)',
    choosePhoto: 'फोटो निवडा किंवा ड्रॅग करा',
    changePhoto: 'फोटो बदला',
    removePhoto: 'काढा',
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

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function resolveMimeType(file) {
  const rawType = (file?.type || '').toLowerCase().trim();
  if (rawType) {
    if (!ALLOWED_MIME_TYPES.has(rawType)) {
      return null;
    }
    return rawType === 'image/jpg' ? 'image/jpeg' : rawType;
  }

  const name = (file?.name || '').toLowerCase();
  if (/\.jpe?g$/.test(name)) return 'image/jpeg';
  if (/\.png$/.test(name)) return 'image/png';
  if (/\.webp$/.test(name)) return 'image/webp';
  return null;
}

function hasValidMagicBytes(bytes, mimeType) {
  if (!bytes || bytes.length < 4) return false;
  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (mimeType === 'image/webp') {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Vercel Serverless Functions enforce a 4.5 MB JSON body cap.
 * When a farmer picks a valid 3-5 MB photo, compress a transport copy
 * while keeping the original file metadata & preview intact.
 */
async function buildTransportImage(dataUrl, mimeType) {
  if (dataUrl.length <= VERCEL_SAFE_DATA_URL_BYTES) {
    return { uploadDataUrl: dataUrl, uploadMimeType: mimeType, compressed: false };
  }

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Selected image could not be decoded for upload.'));
    el.src = dataUrl;
  });

  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
  const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { uploadDataUrl: dataUrl, uploadMimeType: mimeType, compressed: false };
  }
  ctx.drawImage(img, 0, 0, width, height);

  const targetMime = mimeType === 'image/png' ? 'image/jpeg' : mimeType;
  let optimized = canvas.toDataURL(targetMime, 0.85);
  if (optimized.length > VERCEL_SAFE_DATA_URL_BYTES) {
    optimized = canvas.toDataURL('image/jpeg', 0.65);
  }
  if (optimized.length > VERCEL_SAFE_DATA_URL_BYTES) {
    throw new Error(
      'Image dimensions are too large for server upload after optimization. Please choose a smaller photo under 3 MB.'
    );
  }

  return {
    uploadDataUrl: optimized,
    uploadMimeType: optimized.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg',
    compressed: true,
  };
}

function getAdvisoryStatusPresentation(resultState) {
  if (!resultState?.analysis) return null;
  const { analysis, analysisMode, visualAnalysisCompleted, hasImage, fromOfflineCache } = resultState;

  if (fromOfflineCache) {
    return {
      mode: 'offline_cache',
      badge: 'Saved Offline Advisory',
      badgeClass: 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200',
      bannerClass: 'border-slate-200 bg-slate-50 dark:bg-slate-900/50 dark:border-slate-800 text-slate-700 dark:text-slate-300',
      icon: RefreshCw,
      detail: 'Loaded your previous saved advisory from offline storage. Submit the form for a fresh check.',
    };
  }

  if (analysisMode === 'image_assisted' || (visualAnalysisCompleted && analysis.source === 'gemini_vision')) {
    return {
      mode: 'image_assisted',
      badge: 'Image-Assisted Advisory',
      badgeClass: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200',
      bannerClass: 'border-emerald-200 bg-emerald-50/80 dark:bg-emerald-950/30 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200',
      icon: Sparkles,
      detail: 'Your uploaded crop photo was sent to Gemini Vision and visually analyzed alongside your details.',
    };
  }

  if (analysisMode === 'image_failed_text_only') {
    return {
      mode: 'image_failed_text_only',
      badge: 'Text Advisory Retained (Visual Analysis Incomplete)',
      badgeClass: 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200',
      bannerClass: 'border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-700 text-amber-900 dark:text-amber-200',
      icon: AlertTriangle,
      detail:
        'Visual analysis of the uploaded image could not be completed. Retained text-based advisory from your crop and symptom notes.',
    };
  }

  if (analysisMode === 'ai_unavailable' || analysis.source === 'offline_safe_guidance') {
    return {
      mode: 'ai_unavailable',
      badge: 'AI Service Unavailable',
      badgeClass: 'bg-orange-50 dark:bg-orange-950/50 border-orange-300 dark:border-orange-700 text-orange-900 dark:text-orange-200',
      bannerClass: 'border-orange-300 bg-orange-50 dark:bg-orange-950/40 dark:border-orange-700 text-orange-900 dark:text-orange-200',
      icon: AlertTriangle,
      detail: hasImage
        ? 'Live AI vision service is currently unavailable. Your photo was NOT visually analyzed; showing safe non-diagnostic guidance based on your entered details.'
        : 'Live AI advisory service is currently unavailable. Showing safe non-diagnostic guidance.',
    };
  }

  return {
    mode: 'text_only',
    badge: 'Text-Only Advisory',
    badgeClass: 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200',
    bannerClass: 'border-sky-200 bg-sky-50/70 dark:bg-sky-950/30 dark:border-sky-800 text-sky-900 dark:text-sky-200',
    icon: FileText,
    detail: 'Generated from your crop details and symptom description (no photo submitted).',
  };
}

export default function CropAnalysisPage() {
  const { language } = useLanguage();
  const c = COPY[language] || COPY.en;

  const [cropName, setCropName] = useState('');
  const [location, setLocation] = useState('');
  const [growthStage, setGrowthStage] = useState('Vegetative');
  const [symptoms, setSymptoms] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [isReadingImage, setIsReadingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [imageError, setImageError] = useState(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [resultState, setResultState] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  const fileInputRef = useRef(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    getData(CACHE_KEY)
      .then((cached) => {
        if (!cached) return;
        setResultState((prev) => {
          if (prev) return prev;
          if (cached.analysis) {
            return { ...cached, fromOfflineCache: true };
          }
          return {
            analysis: cached,
            analysisMode: cached.source === 'offline_safe_guidance' ? 'ai_unavailable' : 'text_only',
            visualAnalysisCompleted: cached.source === 'gemini_vision',
            hasImage: cached.source === 'gemini_vision',
            serviceConfigured: cached.source !== 'offline_safe_guidance',
            warning: null,
            fromOfflineCache: true,
          };
        });
      })
      .catch(() => {});
  }, []);

  const clearSelectedImage = useCallback(() => {
    setSelectedImage(null);
    setImageError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleFileChange = useCallback(async (file) => {
    setImageError(null);
    setSubmitError(null);
    if (!file) return;

    const resolvedMime = resolveMimeType(file);
    if (!resolvedMime) {
      setImageError(
        `Invalid image format (${file.type || file.name}). Please upload a JPG, JPEG, PNG, or WebP photo.`
      );
      return;
    }

    if (file.size <= 0) {
      setImageError('Selected image file is empty. Please choose a valid JPG, PNG, or WebP photo.');
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setImageError(
        `Image size is ${formatFileSize(file.size)}, which exceeds the 5 MB limit. Please upload an image of 5 MB or smaller.`
      );
      return;
    }

    setIsReadingImage(true);
    try {
      const headerBuffer = await file.slice(0, 12).arrayBuffer();
      const headerBytes = new Uint8Array(headerBuffer);
      if (!hasValidMagicBytes(headerBytes, resolvedMime)) {
        setImageError(
          'Invalid image file content. The file signature does not match a valid JPG, PNG, or WebP image.'
        );
        return;
      }

      const rawDataUrl = await readFileAsDataUrl(file);
      const dataUrl = rawDataUrl.startsWith('data:image/jpg;')
        ? rawDataUrl.replace('data:image/jpg;', 'data:image/jpeg;')
        : rawDataUrl;

      const transport = await buildTransportImage(dataUrl, resolvedMime);

      setSelectedImage({
        dataUrl,
        mimeType: resolvedMime,
        uploadDataUrl: transport.uploadDataUrl,
        uploadMimeType: transport.uploadMimeType,
        compressedForUpload: transport.compressed,
        name: file.name,
        size: file.size,
      });
    } catch (err) {
      setImageError(err?.message || 'Could not read the selected image file.');
    } finally {
      setIsReadingImage(false);
    }
  }, []);

  const handleInputChange = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (file) {
        void handleFileChange(file);
      }
    },
    [handleFileChange]
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        void handleFileChange(file);
      }
    },
    [handleFileChange]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || isAnalyzing) return;

    setSubmitError(null);

    const cleanCrop = cropName.trim();
    const cleanSymptoms = symptoms.trim();

    if (!selectedImage) {
      if (!cleanCrop && !cleanSymptoms) {
        setSubmitError({
          category: 'validation',
          title: 'Crop Details Required',
          message: 'Please enter the crop name and observed symptoms, or upload a crop/leaf photo.',
        });
        return;
      }
      if (!cleanCrop) {
        setSubmitError({
          category: 'validation',
          title: 'Crop Name Required',
          message: 'Please enter the crop name before requesting an advisory (or upload a crop photo).',
        });
        return;
      }
      if (!cleanSymptoms) {
        setSubmitError({
          category: 'validation',
          title: 'Observed Symptoms Required',
          message: 'Please describe the observed symptoms (or upload a crop/leaf photo).',
        });
        return;
      }
    }

    submitLockRef.current = true;
    setIsAnalyzing(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch('/api/crop-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          cropName,
          location,
          growthStage,
          symptoms,
          language,
          image: selectedImage ? selectedImage.uploadDataUrl || selectedImage.dataUrl : undefined,
          imageMimeType: selectedImage
            ? selectedImage.uploadMimeType || selectedImage.mimeType
            : undefined,
        }),
      });

      const rawText = await res.text();
      let json = null;
      try {
        json = rawText ? JSON.parse(rawText) : null;
      } catch {
        json = null;
      }

      if (res.status === 413) {
        setSubmitError({
          category: 'upload_failure',
          title: 'Upload Failure',
          message: 'Uploaded image payload exceeded the server request limit. Please choose a smaller image.',
        });
        return;
      }

      if (!res.ok || !json?.analysis) {
        const msg = json?.error || `Crop advisory request failed (HTTP ${res.status}).`;
        const isInvalidImage =
          res.status === 400 &&
          (json?.errorType === 'invalid_image' || /image|mime|format|5 mb/i.test(msg));

        setSubmitError({
          category: isInvalidImage ? 'invalid_image' : 'upload_failure',
          title: isInvalidImage ? 'Invalid Image' : 'Upload Failure',
          message: msg,
        });
        return;
      }

      const nextState = {
        analysis: json.analysis,
        analysisMode:
          json.analysisMode ||
          (json.analysis.source === 'gemini_vision'
            ? 'image_assisted'
            : json.analysis.source === 'offline_safe_guidance'
              ? 'ai_unavailable'
              : 'text_only'),
        visualAnalysisCompleted: Boolean(json.visualAnalysisCompleted),
        hasImage: Boolean(json.hasImage ?? selectedImage),
        serviceConfigured: json.serviceConfigured !== false,
        warning: json.warning || null,
        fromOfflineCache: false,
      };

      setImageError(null);
      setResultState(nextState);
      await saveData(CACHE_KEY, nextState, 7 * 24 * 60 * 60 * 1000).catch(() => {});
    } catch (err) {
      const isAbort = err?.name === 'AbortError';
      setSubmitError({
        category: 'upload_failure',
        title: isAbort ? 'Upload Timed Out' : 'Upload / Network Failure',
        message: isAbort
          ? 'The crop advisory request timed out. Please check your connection and try again.'
          : err?.message || 'Unable to reach crop advisory service due to a network error.',
      });
    } finally {
      clearTimeout(timeoutId);
      submitLockRef.current = false;
      setIsAnalyzing(false);
    }
  };

  const analysis = resultState?.analysis || null;
  const statusInfo = getAdvisoryStatusPresentation(resultState);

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
              <label htmlFor="crop-name-input" className="block text-xs font-semibold text-muted-foreground mb-1">
                {c.cropLabel}
              </label>
              <input
                id="crop-name-input"
                type="text"
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder={c.cropPlaceholder}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="location-input" className="block text-xs font-semibold text-muted-foreground mb-1">
                  {c.locationLabel}
                </label>
                <input
                  id="location-input"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={c.locationPlaceholder}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="growth-stage-select" className="block text-xs font-semibold text-muted-foreground mb-1">
                  {c.stageLabel}
                </label>
                <select
                  id="growth-stage-select"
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
              <label htmlFor="symptoms-textarea" className="block text-xs font-semibold text-muted-foreground mb-1">
                {c.symptomsLabel}
              </label>
              <textarea
                id="symptoms-textarea"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder={c.symptomsPlaceholder}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-muted-foreground mb-1.5">
                {c.uploadLabel}
              </span>

              <input
                ref={fileInputRef}
                id="crop-image-input"
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={handleInputChange}
              />

              {selectedImage ? (
                <div
                  data-testid="selected-image-card"
                  className="rounded-xl border border-emerald-500/60 bg-background/80 p-3 space-y-2.5"
                >
                  <div className="relative flex items-center justify-center rounded-lg bg-muted/40 min-h-[112px] max-h-48 overflow-hidden p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedImage.dataUrl}
                      alt="Selected crop preview"
                      className="max-h-44 max-w-full rounded-md object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate" title={selectedImage.name}>
                        {selectedImage.name}
                      </p>
                      <p className="text-muted-foreground">
                        {formatFileSize(selectedImage.size)} • {selectedImage.mimeType.replace('image/', '').toUpperCase()}
                        {selectedImage.compressedForUpload ? ' (optimized for upload)' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isAnalyzing}
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors disabled:opacity-50"
                      >
                        {c.changePhoto}
                      </button>
                      <button
                        type="button"
                        onClick={clearSelectedImage}
                        disabled={isAnalyzing}
                        aria-label="Remove selected image"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 text-xs font-semibold text-red-700 dark:text-red-300 transition-colors disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        {c.removePhoto}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 cursor-pointer transition-colors text-center ${
                    isDragging
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                      : 'border-border hover:border-emerald-500 bg-background/70'
                  }`}
                >
                  {isReadingImage ? (
                    <>
                      <Loader2 className="h-7 w-7 text-emerald-600 animate-spin mb-1.5" />
                      <span className="text-xs font-semibold text-muted-foreground">
                        Reading image preview...
                      </span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-7 w-7 text-emerald-600 mb-1.5" />
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <Upload className="h-3.5 w-3.5" />
                        {c.choosePhoto}
                      </span>
                      <span className="text-[11px] text-muted-foreground mt-1">
                        JPG, JPEG, PNG or WebP • Max 5 MB
                      </span>
                    </>
                  )}
                </div>
              )}

              {imageError && (
                <div
                  role="alert"
                  data-testid="image-validation-error"
                  className="mt-2 rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300 flex items-start justify-between gap-2"
                >
                  <div>
                    <span className="font-bold block">Invalid Image</span>
                    <span>{imageError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setImageError(null)}
                    aria-label="Dismiss image error"
                    className="text-red-600 dark:text-red-300 hover:opacity-75 p-0.5"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                data-testid="submit-error-alert"
                className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-800 px-3 py-2.5 text-xs text-red-700 dark:text-red-300 flex items-start gap-2"
              >
                {submitError.category === 'upload_failure' ? (
                  <WifiOff className="h-4 w-4 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <span className="font-bold block">{submitError.title}</span>
                  <span>{submitError.message}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isAnalyzing || isReadingImage}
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
            {resultState?.warning && (
              <div
                role="status"
                data-testid="advisory-warning-banner"
                className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-3 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2"
              >
                <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>{resultState.warning}</span>
              </div>
            )}

            {analysis ? (
              <div
                data-testid="advisory-result-card"
                data-analysis-mode={statusInfo?.mode || 'text_only'}
                className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
                  <div className="flex items-center gap-2">
                    <Leaf className="h-5 w-5 text-emerald-600" />
                    <span className="font-bold text-foreground">
                      {resultState.fromOfflineCache ? c.offlineSavedTitle : 'Preliminary Field Advisory'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {statusInfo && (
                      <span
                        data-testid="advisory-mode-badge"
                        className={`text-xs px-2.5 py-1 rounded-full border font-semibold ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.badge}
                      </span>
                    )}
                    <span className="text-xs px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 font-semibold">
                      Not a Confirmed Diagnosis ({analysis.confidenceLevel})
                    </span>
                  </div>
                </div>

                {statusInfo && (
                  <div className={`rounded-xl border p-3 text-xs sm:text-sm flex items-start gap-2 ${statusInfo.bannerClass}`}>
                    <statusInfo.icon className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <span>{statusInfo.detail}</span>
                  </div>
                )}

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
