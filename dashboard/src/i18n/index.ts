import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";

import ca from "../../public/locales/ca/translation.json";
import en from "../../public/locales/en/translation.json";
import es from "../../public/locales/es/translation.json";

const resources = {
  ca: { translation: ca },
  es: { translation: es },
  en: { translation: en },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "ca",
    supportedLngs: ["ca", "es", "en"],
    defaultNS: "translation",
    ns: ["translation"],

    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "vr-ekman-page-language",
      caches: ["localStorage"],
    },

    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
