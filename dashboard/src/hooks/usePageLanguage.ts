import { useEffect, useState } from "react";

export type PageLanguage = "ca" | "es" | "en";

const storageKey = "vr-ekman-page-language";
const fallbackLanguage: PageLanguage = "ca";
const languages = new Set<PageLanguage>(["ca", "es", "en"]);

function readStoredLanguage(): PageLanguage {
  if (typeof window === "undefined") return fallbackLanguage;
  const value = window.localStorage.getItem(storageKey);
  return languages.has(value as PageLanguage) ? (value as PageLanguage) : fallbackLanguage;
}

export function usePageLanguage() {
  const [language, setLanguage] = useState<PageLanguage>(() => readStoredLanguage());

  useEffect(() => {
    window.localStorage.setItem(storageKey, language);
  }, [language]);

  return [language, setLanguage] as const;
}
