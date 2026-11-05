import { useEffect } from "react";
import { resolveAppHeight, resolveChromeInsets, type ChromeInsets } from "@vkidon/domain";
import { isTelegramMiniApp, telegramWebApp, type TelegramInsets, type TelegramWebApp } from "./telegram";

const EMPTY_INSETS: ChromeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

function readInsets(value: TelegramInsets | undefined): ChromeInsets {
  return {
    top: value?.top ?? 0,
    right: value?.right ?? 0,
    bottom: value?.bottom ?? 0,
    left: value?.left ?? 0,
  };
}

function applyViewport(app: TelegramWebApp | null): void {
  const root = document.documentElement;
  const chrome = resolveChromeInsets({
    inTelegram: app !== null,
    safeArea: app ? readInsets(app.safeAreaInset) : EMPTY_INSETS,
    contentSafeArea: app ? readInsets(app.contentSafeAreaInset) : EMPTY_INSETS,
  });
  if (chrome.applyCssEnv) {
    root.style.setProperty("--vk-inset-top", "env(safe-area-inset-top)");
    root.style.setProperty("--vk-inset-right", "env(safe-area-inset-right)");
    root.style.setProperty("--vk-inset-bottom", "env(safe-area-inset-bottom)");
    root.style.setProperty("--vk-inset-left", "env(safe-area-inset-left)");
  } else {
    root.style.setProperty("--vk-inset-top", `${chrome.insets.top}px`);
    root.style.setProperty("--vk-inset-right", `${chrome.insets.right}px`);
    root.style.setProperty("--vk-inset-bottom", `${chrome.insets.bottom}px`);
    root.style.setProperty("--vk-inset-left", `${chrome.insets.left}px`);
  }
  const height = resolveAppHeight({
    telegramViewportHeight: app ? app.viewportHeight : null,
    visualViewportHeight: window.visualViewport?.height,
    innerHeight: window.innerHeight,
  });
  root.style.setProperty("--vk-app-height", `${Math.round(height)}px`);
}

export function useTelegramViewport(): void {
  useEffect(() => {
    const found = telegramWebApp();
    const app = isTelegramMiniApp(found) ? found : null;
    const apply = () => applyViewport(app);
    if (app) {
      app.ready();
      app.expand();
      app.onEvent("viewportChanged", apply);
      app.onEvent("safeAreaChanged", apply);
      app.onEvent("contentSafeAreaChanged", apply);
    }
    apply();
    window.addEventListener("resize", apply);
    window.visualViewport?.addEventListener("resize", apply);
    return () => {
      window.removeEventListener("resize", apply);
      window.visualViewport?.removeEventListener("resize", apply);
      app?.offEvent("viewportChanged", apply);
      app?.offEvent("safeAreaChanged", apply);
      app?.offEvent("contentSafeAreaChanged", apply);
    };
  }, []);
}
