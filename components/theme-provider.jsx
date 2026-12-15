'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const VALID_THEMES = new Set(['light', 'dark', 'system']);

/**
 * @type {React.Context<{
 *   theme: string,
 *   resolvedTheme: 'light' | 'dark',
 *   mounted: boolean,
 *   setTheme: (theme: string) => void,
 * }>}
 */
const ThemeProviderContext = createContext({
  theme: 'system',
  resolvedTheme: 'light',
  mounted: false,
  setTheme: (_theme) => null,
});

function getSystemPreference() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDom(selectedTheme) {
  if (typeof window === 'undefined') return 'light';
  const resolved = selectedTheme === 'system' ? getSystemPreference() : selectedTheme;
  const root = window.document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
  return resolved;
}

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = 'kisanmarket-theme',
}) {
  const [theme, setThemeState] = useState(defaultTheme);
  const [resolvedTheme, setResolvedTheme] = useState('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let initial = defaultTheme;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored && VALID_THEMES.has(stored)) {
        initial = stored;
      }
    } catch {
      // Ignore storage access failures
    }
    setThemeState(initial);
    setResolvedTheme(applyThemeToDom(initial));
    setMounted(true);
  }, [defaultTheme, storageKey]);

  useEffect(() => {
    if (!mounted) return;
    setResolvedTheme(applyThemeToDom(theme));

    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      setResolvedTheme(applyThemeToDom('system'));
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [theme, mounted]);

  const setTheme = useCallback(
    (nextTheme) => {
      const normalized = VALID_THEMES.has(nextTheme) ? nextTheme : 'system';
      try {
        localStorage.setItem(storageKey, normalized);
      } catch {
        // Ignore storage errors
      }
      setThemeState(normalized);
      setResolvedTheme(applyThemeToDom(normalized));
    },
    [storageKey]
  );

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      mounted,
      setTheme,
    }),
    [theme, resolvedTheme, mounted, setTheme]
  );

  return (
    <ThemeProviderContext.Provider value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

/**
 * @returns {{
 *   theme: string,
 *   resolvedTheme: 'light' | 'dark',
 *   mounted: boolean,
 *   setTheme: (theme: string) => void,
 * }}
 */
export const useTheme = () => {
  const context = useContext(ThemeProviderContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
