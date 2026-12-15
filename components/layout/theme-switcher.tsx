'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Sun, Moon, Monitor, Check, ChevronDown } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { useLanguage } from '@/contexts/LanguageContext';

interface ThemeSwitcherProps {
  variant?: 'dropdown' | 'panel';
  className?: string;
  onSelectComplete?: () => void;
}

export function ThemeSwitcher({
  variant = 'dropdown',
  className = '',
  onSelectComplete,
}: ThemeSwitcherProps) {
  const { theme, resolvedTheme, mounted, setTheme } = useTheme();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const options = [
    { id: 'light', label: t('theme.light'), shortLabel: t('theme.shortLight'), Icon: Sun },
    { id: 'dark', label: t('theme.dark'), shortLabel: t('theme.shortDark'), Icon: Moon },
    { id: 'system', label: t('theme.system'), shortLabel: t('theme.shortSystem'), Icon: Monitor },
  ];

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

  const ActiveIcon = !mounted
    ? Sun
    : theme === 'system'
      ? Monitor
      : resolvedTheme === 'dark'
        ? Moon
        : Sun;

  const activeOption = options.find((opt) => opt.id === theme) || options[2];

  const handleSelect = (id: string) => {
    setTheme(id);
    setOpen(false);
    onSelectComplete?.();
  };

  if (variant === 'panel') {
    return (
      <div className={`space-y-2 ${className}`}>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <ActiveIcon className="w-3.5 h-3.5 text-primary" />
          <span>{t('theme.chooseTheme')}</span>
        </div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('theme.chooseTheme')}>
          {options.map(({ id, shortLabel, Icon }) => {
            const active = mounted ? theme === id : id === 'system';
            return (
              <button
                key={id}
                type="button"
                data-testid={`theme-option-${id}`}
                onClick={() => handleSelect(id)}
                aria-pressed={active}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card text-foreground border-border hover:bg-muted'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{shortLabel}</span>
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
        data-testid="theme-switcher-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('theme.chooseTheme')}
        className="km-btn-press inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold transition-colors"
      >
        <ActiveIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        <span className="hidden xl:inline">{mounted ? activeOption.shortLabel : t('theme.shortSystem')}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('theme.chooseTheme')}
          className="absolute right-0 mt-2 w-48 rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg py-1.5 z-50"
        >
          <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
            {t('theme.label')}
          </div>
          {options.map(({ id, label, Icon }) => {
            const active = mounted ? theme === id : id === 'system';
            return (
              <button
                key={id}
                type="button"
                role="option"
                aria-selected={active}
                data-testid={`theme-option-${id}`}
                onClick={() => handleSelect(id)}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-primary/10 text-primary dark:text-emerald-300'
                    : 'text-popover-foreground hover:bg-muted'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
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
