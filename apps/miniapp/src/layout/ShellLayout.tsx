import { LOCALES, type Locale } from "@vkidon/domain";
import { AppShell, BottomSheet, useToast } from "@vkidon/ui";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router";
import { i18n } from "../i18n";
import { ensureSession } from "../session";
import { usePreferences } from "../preferences";
import { ShellActionsProvider } from "../shell-actions";
import { isTelegramMiniApp, telegramWebApp } from "../telegram";
import { useTelegramViewport } from "../viewport";
import { CityList } from "./CityList";
import { HeaderBar } from "./HeaderBar";
import { Splash } from "./Splash";
import { TabBar } from "./TabBar";

export function ShellLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const theme = usePreferences((state) => state.theme);
  const locale = usePreferences((state) => state.locale);
  const setLocale = usePreferences((state) => state.setLocale);
  const [cityOpen, setCityOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const toast = useToast();
  useTelegramViewport();

  useEffect(() => {
    toast.clear();
  }, [location.pathname, toast]);

  useEffect(() => {
    void ensureSession();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.documentElement.lang = locale;
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", theme === "light" ? "#F3F2F4" : "#050506");
    void i18n.changeLanguage(locale);
    const app = telegramWebApp();
    if (!isTelegramMiniApp(app)) return;
    const background = theme === "light" ? "#F3F2F4" : "#050506";
    app.setHeaderColor?.(background);
    app.setBackgroundColor?.(background);
  }, [theme, locale]);

  const actions = useMemo(
    () => ({
      openCity: () => {
        setLanguageOpen(false);
        setCityOpen(true);
      },
      openLanguage: () => {
        setCityOpen(false);
        setLanguageOpen(true);
      },
    }),
    [],
  );

  return (
    <ShellActionsProvider value={actions}>
      <AppShell header={<HeaderBar />} nav={<TabBar />}>
        <div key={location.pathname} className="vk-page">
          <Outlet />
        </div>
      </AppShell>
      <BottomSheet
        open={cityOpen}
        title={t("home.citySheetTitle")}
        closeLabel={t("common.close")}
        onClose={() => setCityOpen(false)}
      >
        <CityList selectedLabel={t("common.selected")} onPicked={() => setCityOpen(false)} />
      </BottomSheet>
      <BottomSheet
        open={languageOpen}
        title={t("language.title")}
        closeLabel={t("common.close")}
        onClose={() => setLanguageOpen(false)}
      >
        <div className="vk-city-list">
          {LOCALES.map((code) => (
            <LanguageRow
              key={code}
              code={code}
              label={t(`language.${code}`)}
              selected={code === locale}
              selectedLabel={t("common.selected")}
              onSelect={() => {
                setLocale(code);
                setLanguageOpen(false);
              }}
            />
          ))}
        </div>
      </BottomSheet>
      <Splash />
    </ShellActionsProvider>
  );
}

function LanguageRow({
  code,
  label,
  selected,
  selectedLabel,
  onSelect,
}: {
  code: Locale;
  label: string;
  selected: boolean;
  selectedLabel: string;
  onSelect: () => void;
}) {
  return (
    <button type="button" className="vk-city" aria-pressed={selected} onClick={onSelect}>
      <span>
        <span className="vk-city-name">{label}</span>
        <span className="vk-city-code">{code}</span>
      </span>
      {selected ? <span className="vk-city-mark">{selectedLabel}</span> : null}
    </button>
  );
}
