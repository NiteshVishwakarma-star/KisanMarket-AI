import { sanitizePromptInput, sanitizeText } from './sanitize';

export type SupportedLanguage = 'en' | 'hi' | 'mr' | 'gu' | 'ml';

const SUPPORTED_LANGUAGES = new Set<SupportedLanguage>(['en', 'hi', 'mr', 'gu', 'ml']);

export function normalizeLanguage(lang: unknown): SupportedLanguage {
  if (typeof lang === 'string' && SUPPORTED_LANGUAGES.has(lang as SupportedLanguage)) {
    return lang as SupportedLanguage;
  }
  return 'en';
}

export interface CropAnalysisValidatedInput {
  cropName: string;
  location: string;
  growthStage: string;
  symptoms: string;
  language: SupportedLanguage;
  imageDataUrl?: string;
  imageMimeType?: string;
}

export function parseCropAnalysisInput(body: unknown): {
  ok: true;
  data: CropAnalysisValidatedInput;
} | {
  ok: false;
  error: string;
} {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid JSON request payload.' };
  }
  const b = body as Record<string, unknown>;
  const cropName = sanitizePromptInput(b.cropName, 80);
  const location = sanitizePromptInput(b.location, 100);
  const growthStage = sanitizePromptInput(b.growthStage, 80);
  const symptoms = sanitizePromptInput(b.symptoms, 500);
  const language = normalizeLanguage(b.language);

  let imageDataUrl: string | undefined;
  if (b.image !== undefined && b.image !== null) {
    if (typeof b.image !== 'string' || !b.image.trim()) {
      return {
        ok: false,
        error: 'Uploaded image payload is empty or invalid.',
      };
    }
    imageDataUrl = b.image.trim();
  }

  const rawImageMime = b.imageMimeType !== undefined ? b.imageMimeType : b.mimeType;
  let imageMimeType: string | undefined;
  if (rawImageMime !== undefined && rawImageMime !== null) {
    if (typeof rawImageMime !== 'string' || !rawImageMime.trim()) {
      return {
        ok: false,
        error: 'Uploaded image MIME type is invalid.',
      };
    }
    if (!imageDataUrl) {
      return {
        ok: false,
        error: 'Image metadata was provided without image data.',
      };
    }
    imageMimeType = rawImageMime.trim();
  }

  if (!imageDataUrl && !symptoms && !cropName) {
    return {
      ok: false,
      error: 'Provide a crop/leaf photo or describe observed crop symptoms.',
    };
  }

  return {
    ok: true,
    data: {
      cropName,
      location,
      growthStage,
      symptoms,
      language,
      imageDataUrl,
      imageMimeType,
    },
  };
}

export interface CropAnalysisStructuredResponse {
  condition: 'healthy' | 'possible_disease' | 'possible_pest' | 'possible_nutrient_issue' | 'inconclusive';
  confidenceLevel: 'low' | 'moderate' | 'uncertain';
  isConfirmedDiagnosis: false;
  possibleIssues: string[];
  observedSymptoms: string[];
  safeNextSteps: string[];
  preventiveRecommendations: string[];
  uncertaintyNote: string;
  expertEscalation: string;
  disclaimer: string;
  source: 'gemini_vision' | 'gemini_advisory' | 'offline_safe_guidance';
  analyzedAt: string;
}

const UNSAFE_CHEMICAL_DOSAGE_RE = /\b(\d+(\.\d+)?\s*(ml|g|gm|kg|l|litre|liter|ppm|tsp|tbsp)\s*(\/|per)?\s*(l|litre|liter|acre|hectare|ha)?)\b/gi;

/**
 * Strips any hallucinated/invented chemical dosage concentrations or guaranteed-cure claims
 * from LLM output before returning advisory guidance to the farmer.
 */
export function enforceAdvisorySafetyText(text: string): string {
  const cleaned = sanitizeText(text, 320);
  if (!cleaned) return '';
  return cleaned
    .replace(UNSAFE_CHEMICAL_DOSAGE_RE, '[verify approved label dosage with Agriculture Officer]')
    .replace(/\b(guaranteed?\s+cure|100%\s+cure|definitely\s+cures)\b/gi, 'may help manage');
}

export function validateCropAnalysisOutput(
  raw: Record<string, unknown>,
  defaults: {
    uncertaintyNote: string;
    expertEscalation: string;
    disclaimer: string;
  },
  source: CropAnalysisStructuredResponse['source']
): CropAnalysisStructuredResponse {
  const validConditions = new Set([
    'healthy',
    'possible_disease',
    'possible_pest',
    'possible_nutrient_issue',
    'inconclusive',
  ]);
  const rawCondition = typeof raw.condition === 'string' ? raw.condition : 'inconclusive';
  const condition = (validConditions.has(rawCondition)
    ? rawCondition
    : 'inconclusive') as CropAnalysisStructuredResponse['condition'];

  const rawConf = typeof raw.confidenceLevel === 'string' ? raw.confidenceLevel : 'uncertain';
  const confidenceLevel = (['low', 'moderate', 'uncertain'].includes(rawConf)
    ? rawConf
    : 'uncertain') as CropAnalysisStructuredResponse['confidenceLevel'];

  const toSafeList = (val: unknown, maxItems = 5): string[] => {
    if (!Array.isArray(val)) return [];
    return val
      .map((item) => enforceAdvisorySafetyText(typeof item === 'string' ? item : ''))
      .filter(Boolean)
      .slice(0, maxItems);
  };

  return {
    condition,
    confidenceLevel,
    isConfirmedDiagnosis: false, // Visual/remote assessment is NEVER a lab-confirmed diagnosis
    possibleIssues: toSafeList(raw.possibleIssues, 4),
    observedSymptoms: toSafeList(raw.observedSymptoms, 5),
    safeNextSteps: toSafeList(raw.safeNextSteps, 5),
    preventiveRecommendations: toSafeList(raw.preventiveRecommendations, 5),
    uncertaintyNote:
      enforceAdvisorySafetyText(typeof raw.uncertaintyNote === 'string' ? raw.uncertaintyNote : '') ||
      defaults.uncertaintyNote,
    expertEscalation:
      enforceAdvisorySafetyText(typeof raw.expertEscalation === 'string' ? raw.expertEscalation : '') ||
      defaults.expertEscalation,
    disclaimer: defaults.disclaimer,
    source,
    analyzedAt: new Date().toISOString(),
  };
}

export interface FeedbackValidatedInput {
  feature: 'general' | 'crop-analysis' | 'market-prices' | 'weather' | 'voice-assistant' | 'schemes';
  satisfaction: number; // 1-5
  adviceUsefulness: number; // 1-5
  languageClarity: number; // 1-5
  language: SupportedLanguage;
  comments: string;
}

const VALID_FEATURES = new Set([
  'general',
  'crop-analysis',
  'market-prices',
  'weather',
  'voice-assistant',
  'schemes',
]);

export function parseFeedbackInput(body: unknown): {
  ok: true;
  data: FeedbackValidatedInput;
} | {
  ok: false;
  error: string;
} {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid feedback payload.' };
  }
  const b = body as Record<string, unknown>;
  const featureRaw = typeof b.feature === 'string' ? b.feature : 'general';
  const feature = (VALID_FEATURES.has(featureRaw)
    ? featureRaw
    : 'general') as FeedbackValidatedInput['feature'];

  const clampRating = (v: unknown): number | null => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 5) return null;
    return n;
  };

  const satisfaction = clampRating(b.satisfaction);
  const adviceUsefulness = clampRating(b.adviceUsefulness);
  const languageClarity = clampRating(b.languageClarity);

  if (!satisfaction || !adviceUsefulness || !languageClarity) {
    return {
      ok: false,
      error: 'Ratings for satisfaction, usefulness, and language clarity must be 1 to 5.',
    };
  }

  return {
    ok: true,
    data: {
      feature,
      satisfaction,
      adviceUsefulness,
      languageClarity,
      language: normalizeLanguage(b.language),
      comments: sanitizeText(b.comments, 600),
    },
  };
}
