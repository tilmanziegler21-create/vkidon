import { CITIES } from "@vkidon/domain";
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
          <span>
            <span className="vk-city-name">{name}</span>
            {user.username ? <span className="vk-city-code">@{user.username}</span> : null}
          </span>
        </div>
      ) : (
        <EmptyProfile />
      )}
      <div className="vk-stack">
        <button type="button" className="vk-row" onClick={openCity}>
          <span>{t("profile.city")}</span>
          <strong>{CITIES[cityId].name}</strong>
        </button>
        <button type="button" className="vk-row" onClick={openLanguage}>
          <span>{t("profile.language")}</span>
          <strong>{t(`language.${locale}`)}</strong>
        </button>
        <button
          type="button"
          className="vk-row"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          <span>{t("profile.theme")}</span>
          <strong>{theme === "dark" ? t("profile.themeDark") : t("profile.themeLight")}</strong>
        </button>
      </div>
      <section className="vk-static">
        <h2>{t("profile.supportTitle")}</h2>
        <p>{t("profile.supportText")}</p>
      </section>
      <section className="vk-static">
        <h2>{t("profile.notificationsTitle")}</h2>
        <p>{t("profile.notificationsText")}</p>
      </section>
    </>
  );
}

function EmptyProfile() {
  const { t } = useTranslation();
  return (
    <section className="vk-static">
      <h2>{t("profile.telegramMissingTitle")}</h2>
      <p>{t("profile.telegramMissingText")}</p>
    </section>
  );
}
