'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { languages, defaultLanguage, getTranslations } from '@/lib/i18n';

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(defaultLanguage);
  const [translations, setTranslations] = useState(getTranslations(defaultLanguage));

  useEffect(() => {
    const id = setTimeout(() => {
      const savedLanguage = localStorage.getItem('kisanai-language');
      if (savedLanguage && languages[savedLanguage]) {
        setLanguage(savedLanguage);
        setTranslations(getTranslations(savedLanguage));
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const changeLanguage = (langCode) => {
    if (languages[langCode]) {
      setLanguage(langCode);
      setTranslations(getTranslations(langCode));
      localStorage.setItem('kisanai-language', langCode);
      
      // Update HTML lang attribute
      document.documentElement.lang = langCode;
      document.documentElement.dir = languages[langCode].dir;
    }
  };

 const t = (key, params = {}) => {
  let translation = translations[key] || key;

  // Handle raw object/array return (e.g., for lists)
  if (params.returnObjects) {
    return translation;
  }

  translation = String(translation);

  // Replace parameters...
  Object.keys(params).forEach((param) => {
    if (param !== 'returnObjects') {
      const placeholder = new RegExp(`{{${param}}}`, 'g');
      translation = translation.replace(placeholder, String(params[param]));
    }
  });

  return translation;
};

  return (
    <LanguageContext.Provider value={{
      language,
      languages,
      translations,
      t,
      changeLanguage
    }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
