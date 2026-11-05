import de from "./locales/de.json";
import en from "./locales/en.json";
import ru from "./locales/ru.json";
import uk from "./locales/uk.json";

export const resources = {
  ru: { translation: ru },
  uk: { translation: uk },
  en: { translation: en },
  de: { translation: de },
} as const;

export type TranslationSchema = typeof ru;
