import React, { createContext, useContext, useEffect, useState } from 'react';

export type Locale = 'zh' | 'en';

const STORAGE_KEY = 'pourlab_locale';

function detectInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }
  return 'zh';
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  toggleLocale: () => void;
  /** Ergonomic bilingual selector: L('中文', 'English') */
  L: (zh: string, en: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'zh',
  setLocale: () => {},
  toggleLocale: () => {},
  L: (zh) => zh,
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(detectInitialLocale);

  const setLocale = (loc: Locale) => {
    setLocaleState(loc);
    try {
      localStorage.setItem(STORAGE_KEY, loc);
    } catch {
      // ignore
    }
  };

  const toggleLocale = () => setLocale(locale === 'zh' ? 'en' : 'zh');

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN';
    document.title =
      locale === 'en' ? 'PourLab · Coffee Extraction & Flavor Lab' : 'PourLab · 咖啡萃取实验室';
  }, [locale]);

  const L = (zh: string, en: string) => (locale === 'en' ? en : zh);

  return (
    <I18nContext.Provider value={{ locale, setLocale, toggleLocale, L }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
