export type TelegramInsets = {
  top: number;
  bottom: number;
  left: number;
  right: number;
};

export type TelegramUser = {
  language_code?: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
};

export type TelegramWebApp = {
  ready: () => void;
  expand: () => void;
  platform: string;
  initData: string;
  initDataUnsafe?: { user?: TelegramUser };
  viewportHeight: number;
  viewportStableHeight: number;
  safeAreaInset?: TelegramInsets;
  contentSafeAreaInset?: TelegramInsets;
  onEvent: (event: string, callback: () => void) => void;
  offEvent: (event: string, callback: () => void) => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export function telegramWebApp(): TelegramWebApp | null {
  return window.Telegram?.WebApp ?? null;
}

export function isTelegramMiniApp(app: TelegramWebApp | null = telegramWebApp()): app is TelegramWebApp {
  if (!app) return false;
  if (app.initData) return true;
  return Boolean(app.platform && app.platform !== "unknown");
}

export function telegramUser(): TelegramUser | null {
  const app = telegramWebApp();
  if (!isTelegramMiniApp(app)) return null;
  return app.initDataUnsafe?.user ?? null;
}
