import type { Locale } from "@vkidon/domain";

export type BotCopy = {
  start: string;
  helpCustomer: string;
  helpStaff: string;
  shopReady: string;
  shopMissing: string;
  ordersEmpty: string;
  ordersTitle: string;
  myId: string;
  noAccess: string;
  courierEmpty: string;
  courierTitle: string;
  unchanged: string;
  confirm: string;
  ready: string;
  complete: string;
};

export const BOT_COPY: Record<Locale, BotCopy> = {
  ru: {
    start: "VKIDON. Это не продажа: оплата не подключена.",
    helpCustomer: "Команды: /start, /shop, /orders, /help.",
    helpStaff: "Команды: /start, /courier, /myid, /help.",
    shopReady: "Магазин:",
    shopMissing: "Адрес магазина не задан. Откройте VKIDON внутри Telegram.",
    ordersEmpty: "Сохранённых заказов нет.",
    ordersTitle: "Ваши заказы:",
    myId: "Telegram ID:",
    noAccess: "Нет доступа к заказам города. Ничего не изменено.",
    courierEmpty: "Нет заказов, которые можно провести.",
    courierTitle: "Заказы города:",
    unchanged: "Заказ не изменён.",
    confirm: "Подтвердить",
    ready: "Готов",
    complete: "Завершить",
  },
  uk: {
    start: "VKIDON. Це не продаж: оплату не підключено.",
    helpCustomer: "Команди: /start, /shop, /orders, /help.",
    helpStaff: "Команди: /start, /courier, /myid, /help.",
    shopReady: "Магазин:",
    shopMissing: "Адресу магазину не задано. Відкрийте VKIDON усередині Telegram.",
    ordersEmpty: "Збережених замовлень немає.",
    ordersTitle: "Ваші замовлення:",
    myId: "Telegram ID:",
    noAccess: "Немає доступу до замовлень міста. Нічого не змінено.",
    courierEmpty: "Немає замовлень, які можна провести.",
    courierTitle: "Замовлення міста:",
    unchanged: "Замовлення не змінено.",
    confirm: "Підтвердити",
    ready: "Готово",
    complete: "Завершити",
  },
  en: {
    start: "VKIDON. This is not a sale: payment is not connected.",
    helpCustomer: "Commands: /start, /shop, /orders, /help.",
    helpStaff: "Commands: /start, /courier, /myid, /help.",
    shopReady: "Shop:",
    shopMissing: "The shop address is not set. Open VKIDON inside Telegram.",
    ordersEmpty: "There are no saved orders.",
    ordersTitle: "Your orders:",
    myId: "Telegram ID:",
    noAccess: "No access to this city's orders. Nothing was changed.",
    courierEmpty: "There are no orders to move.",
    courierTitle: "City orders:",
    unchanged: "The order was not changed.",
    confirm: "Confirm",
    ready: "Ready",
    complete: "Complete",
  },
  de: {
    start: "VKIDON. Das ist kein Verkauf: Zahlung ist nicht verbunden.",
    helpCustomer: "Befehle: /start, /shop, /orders, /help.",
    helpStaff: "Befehle: /start, /courier, /myid, /help.",
    shopReady: "Shop:",
    shopMissing: "Die Shop-Adresse ist nicht gesetzt. Öffnen Sie VKIDON in Telegram.",
    ordersEmpty: "Es gibt keine gespeicherten Bestellungen.",
    ordersTitle: "Ihre Bestellungen:",
    myId: "Telegram-ID:",
    noAccess: "Kein Zugriff auf die Bestellungen dieser Stadt. Nichts wurde geändert.",
    courierEmpty: "Es gibt keine Bestellungen zum Weiterleiten.",
    courierTitle: "Bestellungen der Stadt:",
    unchanged: "Die Bestellung wurde nicht geändert.",
    confirm: "Bestätigen",
    ready: "Bereit",
    complete: "Abschließen",
  },
};
