'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { languages, defaultLanguage, getTranslations } from '@/lib/i18n';
import {
  APP_DICTIONARIES,
  SUPPORTED_LOCALE_LIST,
  getAppDictionary,
  resolveNestedKey,
} from '@/lib/i18n/catalog';

const LANGUAGE_STORAGE_KEY = 'kisanai-language';
const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(defaultLanguage);

  useEffect(() => {
    try {
      const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (savedLanguage && (savedLanguage === 'en' || savedLanguage === 'hi' || savedLanguage === 'mr' || languages[savedLanguage])) {
        setLanguage(savedLanguage);
        document.documentElement.lang = savedLanguage;
        document.documentElement.dir = languages[savedLanguage]?.dir || 'ltr';
      } else {
        document.documentElement.lang = defaultLanguage;
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  const changeLanguage = useCallback((langCode) => {
    const normalized = typeof langCode === 'string' ? langCode.toLowerCase().trim() : defaultLanguage;
    if (APP_DICTIONARIES[normalized] || languages[normalized]) {
      setLanguage(normalized);
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
      } catch {
        // Ignore storage errors
      }
      if (typeof document !== 'undefined') {
        document.documentElement.lang = normalized;
        document.documentElement.dir = languages[normalized]?.dir || 'ltr';
      }
    }
  }, []);

  const translations = useMemo(() => getTranslations(language), [language]);
  const dict = useMemo(() => getAppDictionary(language), [language]);

  const t = useCallback(
    (key, params = {}) => {
      const englishLegacy = getTranslations('en');
      let value = resolveNestedKey(dict, key);
      if (value === undefined) {
        value = resolveNestedKey(APP_DICTIONARIES.en, key);
      }
      if (value === undefined) {
        value = translations[key] ?? englishLegacy[key] ?? key;
      }

      if (params && params.returnObjects) {
        return value;
      }

      let rendered = String(value);
      if (params && typeof params === 'object') {
        Object.keys(params).forEach((param) => {
          if (param !== 'returnObjects') {
            const placeholder = new RegExp(`{{\\s*${param}\\s*}}`, 'g');
            rendered = rendered.replace(placeholder, String(params[param]));
          }
        });
      }
      return rendered;
    },
    [dict, translations]
  );

  const contextValue = useMemo(
    () => ({
      language,
      languages,
      supportedLanguages: SUPPORTED_LOCALE_LIST,
      translations,
      dict,
      t,
      changeLanguage,
    }),
    [language, translations, dict, t, changeLanguage]
  );

  return <LanguageContext.Provider value={contextValue}>{children}</LanguageContext.Provider>;
}

/**
 * @returns {{
 *   language: 'en' | 'hi' | 'mr' | 'gu' | 'ml',
 *   languages: Record<string, { code: string, name: string, flag: string, dir: string }>,
 *   supportedLanguages: Array<{ code: 'en' | 'hi' | 'mr', nativeLabel: string, englishLabel: string, shortLabel: string }>,
 *   translations: Record<string, any>,
 *   dict: import('@/lib/i18n/dictionaries/en').AppDictionary,
 *   t: (key: string, params?: Record<string, unknown>) => string,
 *   changeLanguage: (langCode: string) => void,
 * }}
 */
export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
