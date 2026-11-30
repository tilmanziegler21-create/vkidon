import { CITIES } from "@vkidon/domain";
import { Bell, ChevronRight, Globe, Headset, MapPin, Send, SunMoon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePreferences } from "../preferences";
import { useShellActions } from "../shell-actions";
import { telegramUser } from "../telegram";

export function ProfilePage() {
  const { t } = useTranslation();
  const { openCity, openLanguage } = useShellActions();
  const cityId = usePreferences((state) => state.cityId);
  const locale = usePreferences((state) => state.locale);
  const theme = usePreferences((state) => state.theme);
  const setTheme = usePreferences((state) => state.setTheme);
  const user = telegramUser();
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ");

  return (
    <>
      <h1 className="vk-page-title">{t("profile.title")}</h1>
      {user && name ? (
        <div className="vk-profile-card">
          {user.photo_url ? (
            <img className="vk-avatar" src={user.photo_url} alt="" width={48} height={48} />
          ) : (
            <span className="vk-avatar vk-avatar-fallback" aria-hidden="true">
              {name.slice(0, 1)}
            </span>
          )}
          <span className="vk-profile-meta">
            <span className="vk-city-name">{name}</span>
            {user.username ? <span className="vk-city-code">@{user.username}</span> : null}
          </span>
        </div>
      ) : (
        <EmptyProfile />
      )}
      <div className="vk-stack">
        <button type="button" className="vk-row vk-setting-row" onClick={openCity}>
          <span className="vk-setting-lead">
            <span className="vk-row-icon" aria-hidden="true">
              <MapPin size={16} strokeWidth={1.9} />
            </span>
            <span>{t("profile.city")}</span>
          </span>
          <span className="vk-setting-trail">
            <strong>{CITIES[cityId].name}</strong>
            <ChevronRight size={16} strokeWidth={1.9} aria-hidden="true" />
          </span>
        </button>
        <button type="button" className="vk-row vk-setting-row" onClick={openLanguage}>
          <span className="vk-setting-lead">
            <span className="vk-row-icon" aria-hidden="true">
              <Globe size={16} strokeWidth={1.9} />
            </span>
            <span>{t("profile.language")}</span>
          </span>
          <span className="vk-setting-trail">
            <strong>{t(`language.${locale}`)}</strong>
            <ChevronRight size={16} strokeWidth={1.9} aria-hidden="true" />
          </span>
        </button>
        <button
          type="button"
          className="vk-row vk-setting-row"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          <span className="vk-setting-lead">
            <span className="vk-row-icon" aria-hidden="true">
              <SunMoon size={16} strokeWidth={1.9} />
            </span>
            <span>{t("profile.theme")}</span>
          </span>
          <span className="vk-setting-trail">
            <strong>{theme === "dark" ? t("profile.themeDark") : t("profile.themeLight")}</strong>
            <ChevronRight size={16} strokeWidth={1.9} aria-hidden="true" />
          </span>
        </button>
      </div>
      <section className="vk-static vk-info-card">
        <span className="vk-info-icon" aria-hidden="true">
          <Headset size={18} strokeWidth={1.85} />
        </span>
        <div>
          <h2>{t("profile.supportTitle")}</h2>
          <p>{t("profile.supportText")}</p>
        </div>
      </section>
      <section className="vk-static vk-info-card">
        <span className="vk-info-icon" aria-hidden="true">
          <Bell size={18} strokeWidth={1.85} />
        </span>
        <div>
          <h2>{t("profile.notificationsTitle")}</h2>
          <p>{t("profile.notificationsText")}</p>
        </div>
      </section>
    </>
  );
}

function EmptyProfile() {
  const { t } = useTranslation();
  return (
    <section className="vk-static vk-info-card is-ice">
      <span className="vk-info-icon is-ice" aria-hidden="true">
        <Send size={18} strokeWidth={1.85} />
      </span>
      <div>
        <h2>{t("profile.telegramMissingTitle")}</h2>
        <p>{t("profile.telegramMissingText")}</p>
      </div>
    </section>
  );
}
