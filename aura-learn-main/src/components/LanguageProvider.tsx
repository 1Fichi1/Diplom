import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { interpolate, messagesEn, messagesRu } from "@/i18n/messages";

export type Language = "ru" | "en";

type I18nDict = Record<string, string>;

const LANG_STORAGE_KEY = "mentora_language_v1";

function readStoredLanguage(): Language {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === "en" || raw === "ru") return raw;
    const legacy = localStorage.getItem("classroom_language_v2");
    if (legacy === "en" || legacy === "ru") return legacy;
  } catch {
    /* ignore */
  }
  return "ru";
}

function buildDict(lang: Language): I18nDict {
  if (lang === "ru") return { ...messagesRu };
  return { ...messagesRu, ...messagesEn };
}

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const LanguageContext = createContext<LanguageContextType>({
  language: "ru",
  setLanguage: () => {},
  t: (key) => key,
});

export const useLanguage = () => useContext(LanguageContext);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => readStoredLanguage());

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === "en" ? "en" : "ru";
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      /* ignore */
    }
  }, [language]);

  const value = useMemo<LanguageContextType>(() => {
    const dict = buildDict(language);
    return {
      language,
      setLanguage,
      t: (key: string, vars?: Record<string, string | number>) => {
        let s = dict[key] ?? key;
        if (vars) s = interpolate(s, vars);
        return s;
      },
    };
  }, [language, setLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
