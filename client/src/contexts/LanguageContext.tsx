import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import type { Language } from "@/lib/i18n";
import { apiRequest } from "@/lib/queryClient";

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  isRtl: boolean;
  syncFromUser: (preference: string) => void;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "it",
  setLang: () => {},
  isRtl: false,
  syncFromUser: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem("patente-lang");
    return (saved === "ar" || saved === "it") ? saved : "it";
  });

  const isRtl = lang === "ar";

  const setLang = useCallback((newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem("patente-lang", newLang);
    apiRequest("PUT", "/api/profile", { languagePreference: newLang }).catch(() => {});
  }, []);

  const syncFromUser = useCallback((preference: string) => {
    if (preference === "ar" || preference === "it") {
      setLangState(preference);
      localStorage.setItem("patente-lang", preference);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    document.documentElement.lang = lang;
    document.documentElement.style.fontFamily = isRtl
      ? "'Noto Sans Arabic', sans-serif"
      : "Inter, sans-serif";
  }, [lang, isRtl]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, isRtl, syncFromUser }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
