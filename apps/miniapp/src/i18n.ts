import { resources } from "@vkidon/i18n";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { usePreferences } from "./preferences";

void i18n.use(initReactI18next).init({
  resources,
  lng: usePreferences.getState().locale,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export { i18n };
