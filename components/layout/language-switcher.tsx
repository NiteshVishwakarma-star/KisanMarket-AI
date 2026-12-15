'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface LanguageSwitcherProps {
  variant?: 'dropdown' | 'panel';
  className?: string;
  onSelectComplete?: () => void;
}

export function LanguageSwitcher({
  variant = 'dropdown',
  className = '',
  onSelectComplete,
}: LanguageSwitcherProps) {
  const { language, supportedLanguages, changeLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentLang =
    supportedLanguages.find((l: { code: string }) => l.code === language) || supportedLanguages[0];

  useEffect(() => {
    if (variant !== 'dropdown') return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [variant]);

  const handleSelect = (code: string) => {
    changeLanguage(code);
    setOpen(false);
    onSelectComplete?.();
  };

  if (variant === 'panel') {
    return (
      <div className={`space-y-2 ${className}`}>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Globe className="w-3.5 h-3.5 text-primary" />
          <span>{t('language.chooseLanguage')}</span>
        </div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('language.chooseLanguage')}>
          {supportedLanguages.map((item: { code: string; nativeLabel: string; englishLabel: string }) => {
            const active = item.code === language;
            return (
              <button
                key={item.code}
                type="button"
                data-testid={`lang-option-${item.code}`}
                onClick={() => handleSelect(item.code)}
                aria-pressed={active}
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors text-center ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card text-foreground border-border hover:bg-muted'
                }`}
              >
                {item.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        type="button"
        data-testid="language-switcher-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('language.chooseLanguage')}
        className="km-btn-press inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold transition-colors"
      >
        <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="max-w-[74px] truncate">{currentLang.nativeLabel}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('language.chooseLanguage')}
          className="absolute right-0 mt-2 w-44 rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg py-1.5 z-50"
        >
          <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
            {t('language.label')}
          </div>
          {supportedLanguages.map((item: { code: string; nativeLabel: string; englishLabel: string }) => {
            const active = item.code === language;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={active}
                data-testid={`lang-option-${item.code}`}
                onClick={() => handleSelect(item.code)}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-primary/10 text-primary dark:text-emerald-300'
                    : 'text-popover-foreground hover:bg-muted'
                }`}
              >
                <span className="flex flex-col text-left">
                  <span>{item.nativeLabel}</span>
                  {item.nativeLabel !== item.englishLabel && (
                    <span className="text-[10px] font-normal text-muted-foreground">{item.englishLabel}</span>
                  )}
                </span>
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
