import { useSyncExternalStore } from "react";
import { apiEnabled, login } from "./api";
import { isTelegramMiniApp, telegramWebApp } from "./telegram";

const KEY = "vkidon.session";
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

export function sessionToken(): string | null {
  return read();
}

export function useSession(): string | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => null,
  );
}

export async function ensureSession(): Promise<void> {
  if (!apiEnabled() || read()) return;
  const app = telegramWebApp();
  if (!isTelegramMiniApp(app) || !app.initData) return;
  const token = await login(app.initData);
  sessionStorage.setItem(KEY, token);
  emit();
}
