import { CITIES, detectLocale, isCityId, type Locale } from "@vkidon/domain";

const STATUS: Record<Locale, Record<string, string>> = {
  ru: {
    CREATED: "Создан",
    CONFIRMED: "Подтверждён",
    READY: "Готов",
    COMPLETED: "Завершён",
    CANCELLED: "Отменён",
    EXPIRED: "Истёк",
    FAILED: "Ошибка",
  },
  uk: {
    CREATED: "Створено",
    CONFIRMED: "Підтверджено",
    READY: "Готово",
    COMPLETED: "Завершено",
    CANCELLED: "Скасовано",
    EXPIRED: "Минув",
    FAILED: "Помилка",
  },
  en: {
    CREATED: "Created",
    CONFIRMED: "Confirmed",
    READY: "Ready",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
    EXPIRED: "Expired",
    FAILED: "Failed",
  },
  de: {
    CREATED: "Erstellt",
    CONFIRMED: "Bestätigt",
    READY: "Bereit",
    COMPLETED: "Abgeschlossen",
    CANCELLED: "Storniert",
    EXPIRED: "Abgelaufen",
    FAILED: "Fehlgeschlagen",
  },
};

const LEAD: Record<Locale, string> = {
  ru: "Заказ",
  uk: "Замовлення",
  en: "Order",
  de: "Bestellung",
};

const PAYMENT: Record<Locale, string> = {
  ru: "Оплата не подключена.",
  uk: "Оплату не підключено.",
  en: "Payment is not connected.",
  de: "Zahlung ist nicht verbunden.",
};

export function noticeText(
  locale: string | null,
  payload: { number: string; status: string; cityId: string },
): string {
  const language = detectLocale(locale);
  const status = STATUS[language][payload.status] ?? payload.status;
  const city = isCityId(payload.cityId) ? CITIES[payload.cityId].name : payload.cityId;
  return `${LEAD[language]} ${payload.number}: ${status}. ${city}. ${PAYMENT[language]}`;
}
