import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { TRANSLATIONS, type Dictionary, type Locale } from "./translations";

interface I18nContextValue {
  locale: Locale;
  t: Dictionary;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function detectInitialLocale(): Locale {
  if (typeof window === "undefined") return "zh";
  try {
    const saved = window.localStorage.getItem("aplo-lang");
    if (saved === "zh" || saved === "en") return saved;
    const navLang = (window.navigator.language || "zh").toLowerCase();
    return navLang.startsWith("zh") ? "zh" : "en";
  } catch {
    return "zh";
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectInitialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem("aplo-lang", next);
    } catch {
      // ignore storage quota restrictions
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: Locale = prev === "zh" ? "en" : "zh";
      try {
        window.localStorage.setItem("aplo-lang", next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
    document.title = TRANSLATIONS[locale].metaTitle;
  }, [locale]);

  return (
    <I18nContext.Provider
      value={{
        locale,
        t: TRANSLATIONS[locale],
        setLocale,
        toggleLocale,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
