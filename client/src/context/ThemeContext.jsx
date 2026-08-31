import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const ThemeContext = createContext(null);

const STORAGE_KEY = 'safroute_theme';

const getSystemTheme = () => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
};

export const ThemeProvider = ({ children }) => {
  // Theme setting: 'light' | 'dark' | 'system'
  const [themeMode, setThemeModeState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'dark' || saved === 'light' || saved === 'system' ? saved : 'system';
  });

  const [systemTheme, setSystemTheme] = useState(getSystemTheme);

  // Compute effective theme ('light' or 'dark')
  const effectiveTheme = themeMode === 'system' ? systemTheme : themeMode;
  const isDarkMode = effectiveTheme === 'dark';

  // Apply attributes to <html> root
  const applyThemeToDOM = useCallback((effTheme) => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', effTheme);
      document.documentElement.setAttribute('data-bs-theme', effTheme);
      if (effTheme === 'dark') {
        document.documentElement.classList.add('dark-mode');
        document.documentElement.classList.remove('light-mode');
      } else {
        document.documentElement.classList.add('light-mode');
        document.documentElement.classList.remove('dark-mode');
      }
    }
  }, []);

  // Set theme mode and save to localStorage
  const setThemeMode = useCallback((mode) => {
    const nextMode = mode === 'dark' || mode === 'light' || mode === 'system' ? mode : 'system';
    setThemeModeState(nextMode);
    localStorage.setItem(STORAGE_KEY, nextMode);
  }, []);

  // Quick toggle between light and dark
  const toggleTheme = useCallback(() => {
    const nextMode = effectiveTheme === 'dark' ? 'light' : 'dark';
    setThemeMode(nextMode);
  }, [effectiveTheme, setThemeMode]);

  // Listen to OS system theme changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Apply on change
  useEffect(() => {
    applyThemeToDOM(effectiveTheme);
  }, [effectiveTheme, applyThemeToDOM]);

  const value = useMemo(
    () => ({
      theme: themeMode,
      themeMode,
      effectiveTheme,
      isDarkMode,
      setThemeMode,
      toggleTheme
    }),
    [themeMode, effectiveTheme, isDarkMode, setThemeMode, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
