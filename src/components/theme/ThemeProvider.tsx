'use client';

import React, { createContext, useContext, useEffect, useState, useTransition } from 'react';

export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme: ResolvedTheme, enableTransition = true) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  if (enableTransition) {
    root.classList.add('theme-transitioning');
  }

  if (theme === 'dark') {
    root.classList.add('dark');
    root.setAttribute('data-theme', 'dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.setAttribute('data-theme', 'light');
    root.style.colorScheme = 'light';
  }

  if (enableTransition) {
    window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 250);
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('system');
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('dark');
  const [mounted, setMounted] = useState(false);
  const [, startTransition] = useTransition();

  // Initialize theme from localStorage or system on mount
  useEffect(() => {
    try {
      const storedTheme = localStorage.getItem('theme') as Theme | null;
      const initialTheme: Theme = storedTheme && ['light', 'dark', 'system'].includes(storedTheme)
        ? storedTheme
        : 'system';

      const initialResolved: ResolvedTheme =
        initialTheme === 'system' ? getSystemTheme() : (initialTheme as ResolvedTheme);

      setThemeState(initialTheme);
      setResolvedTheme(initialResolved);
      applyTheme(initialResolved, false);
    } catch {
      // Storage unavailable fallback
      const fallbackResolved = getSystemTheme();
      setResolvedTheme(fallbackResolved);
      applyTheme(fallbackResolved, false);
    } finally {
      setMounted(true);
    }
  }, []);

  // Listen to OS system preference changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e: MediaQueryListEvent) => {
      if (theme === 'system') {
        const nextResolved = e.matches ? 'dark' : 'light';
        setResolvedTheme(nextResolved);
        applyTheme(nextResolved, true);
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  const setTheme = (newTheme: Theme) => {
    startTransition(() => {
      setThemeState(newTheme);
      const nextResolved: ResolvedTheme =
        newTheme === 'system' ? getSystemTheme() : (newTheme as ResolvedTheme);

      setResolvedTheme(nextResolved);
      applyTheme(nextResolved, true);

      try {
        if (newTheme === 'system') {
          localStorage.removeItem('theme');
        } else {
          localStorage.setItem('theme', newTheme);
        }
      } catch (err) {
        console.warn('[Theme] Could not persist theme in localStorage:', err);
      }
    });
  };

  const toggleTheme = () => {
    // When toggling, switch between light and dark
    const nextTheme: Theme = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  };

  const value = {
    theme: mounted ? theme : 'system',
    resolvedTheme: mounted ? resolvedTheme : 'dark',
    setTheme,
    toggleTheme,
    isDark: mounted ? resolvedTheme === 'dark' : true,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
