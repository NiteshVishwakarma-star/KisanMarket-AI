import { enDictionary, AppDictionary } from './dictionaries/en';
import { hiDictionary } from './dictionaries/hi';
import { mrDictionary } from './dictionaries/mr';

export type SupportedLocale = 'en' | 'hi' | 'mr';

export const SUPPORTED_LOCALE_LIST: Array<{
  code: SupportedLocale;
  nativeLabel: string;
  englishLabel: string;
  shortLabel: string;
}> = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English', shortLabel: 'EN' },
  { code: 'hi', nativeLabel: 'हिंदी', englishLabel: 'Hindi', shortLabel: 'हिं' },
  { code: 'mr', nativeLabel: 'मराठी', englishLabel: 'Marathi', shortLabel: 'मरा' },
];

export const APP_DICTIONARIES: Record<SupportedLocale, AppDictionary> = {
  en: enDictionary,
  hi: hiDictionary,
  mr: mrDictionary,
};

export function getAppDictionary(lang: string): AppDictionary {
  if (lang === 'hi' || lang === 'mr' || lang === 'en') {
    return APP_DICTIONARIES[lang];
  }
  return enDictionary;
}

export function resolveNestedKey(obj: unknown, path: string): unknown {
  if (!obj || typeof obj !== 'object' || !path) return undefined;
  const parts = path.split('.');
  let curr: unknown = obj;
  for (const part of parts) {
    if (curr && typeof curr === 'object' && part in (curr as Record<string, unknown>)) {
      curr = (curr as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return curr;
}
