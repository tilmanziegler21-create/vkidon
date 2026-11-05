import { resources } from "@vkidon/i18n";
import i18n from "i18next";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initReactI18next } from "react-i18next";
import { App } from "./App";
import "./admin.css";
import "@vkidon/ui/styles.css";

const stored = readPrefs();

void i18n.use(initReactI18next).init({
  resources,
  lng: stored.locale,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

const root = document.getElementById("root");
if (!root) throw new Error("Root element is missing");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

function readPrefs(): { locale: string } {
  try {
    const raw = localStorage.getItem("vkidon-admin-preferences");
    const locale = raw ? (JSON.parse(raw) as { locale?: string }).locale : undefined;
    return { locale: locale || "ru" };
  } catch {
    return { locale: "ru" };
  }
}
