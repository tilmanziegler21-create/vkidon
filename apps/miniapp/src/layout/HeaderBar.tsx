import { CITIES } from "@vkidon/domain";
import { AppHeader, IconButton } from "@vkidon/ui";
import { ChevronDown, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cityLogos } from "../brand";
import { usePreferences } from "../preferences";
import { useShellActions } from "../shell-actions";

const LOCALE_CODE = {
  ru: "RU",
  uk: "UK",
  en: "EN",
  de: "DE",
} as const;

export function HeaderBar() {
  const { t } = useTranslation();
  const { openCity, openLanguage } = useShellActions();
  const cityId = usePreferences((state) => state.cityId);
  const locale = usePreferences((state) => state.locale);
  const theme = usePreferences((state) => state.theme);
  const setTheme = usePreferences((state) => state.setTheme);
  const nextTheme = theme === "dark" ? "light" : "dark";

  return (
    <AppHeader
      title="VKIDON"
      logo={<img className="vk-mark" src={cityLogos[cityId]} alt="" width={36} height={36} />}
      subtitle={
        <button type="button" className="vk-header-city" onClick={openCity}>
          <span>{CITIES[cityId].name}</span>
          <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
        </button>
      }
      actions={
        <>
          <IconButton label={t("header.language")} onClick={openLanguage}>
            {LOCALE_CODE[locale]}
          </IconButton>
          <IconButton
            label={nextTheme === "light" ? t("header.switchToLight") : t("header.switchToDark")}
            pressed={theme === "light"}
            onClick={() => setTheme(nextTheme)}
          >
            {theme === "dark" ? <Sun strokeWidth={1.75} /> : <Moon strokeWidth={1.75} />}
          </IconButton>
        </>
      }
    />
  );
}
