import { formatEuro, type Locale } from "@vkidon/domain";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { canLabel, variantLabel } from "../storefront/labels";
import { BUNDLE_PACKS, TINS, type TinPack } from "../storefront/tins";
import { usePreferences } from "../preferences";

const SLIDES = ["open", "taste", "packs"] as const;

export function HomePage() {
  const { t } = useTranslation();
  const locale = usePreferences((state) => state.locale);
  const [slide, setSlide] = useState(0);

  return (
    <div className="vk-shop">
      <div
        className="vk-slides"
        onScroll={(event) => {
          const node = event.currentTarget;
          const next = Math.round(node.scrollLeft / Math.max(node.clientWidth, 1));
          setSlide(Math.min(SLIDES.length - 1, Math.max(0, next)));
        }}
      >
        <OpeningSlide locale={locale} />
        <TasteSlide />
        <PacksSlide locale={locale} />
      </div>
      <div className="vk-slide-dots" aria-hidden="true">
        {SLIDES.map((id, index) => (
          <span key={id} className={index === slide ? "is-on" : ""} />
        ))}
      </div>

      <section className="vk-shop-block">
        <div className="vk-shop-head">
          <h2>{t("shop.bundles")}</h2>
          <span>{variantLabel(locale, BUNDLE_PACKS.length, t)}</span>
        </div>
        <div className="vk-pack-row">
          {BUNDLE_PACKS.map((pack) => (
            <Link key={pack.qty} className="vk-pack-tile" to="/bundles">
              <img src={TINS[Math.min(pack.qty, TINS.length) - 1]?.image ?? TINS[0].image} alt="" />
              <strong>{canLabel(locale, pack.qty, t)}</strong>
              <span>{formatEuro(pack.cents, locale)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="vk-shop-block">
        <div className="vk-shop-head">
          <h2>{t("shop.tins")}</h2>
          <span>{variantLabel(locale, TINS.length, t)}</span>
        </div>
        <div className="vk-tin-grid">
          {TINS.map((tin) => (
            <Link key={tin.id} className="vk-tin-card" to={`/product/${tin.id}`}>
              <span className="vk-tin-photo">
                <img src={tin.image} alt="" />
              </span>
              <strong>{tin.brand}</strong>
              <em>{tin.name}</em>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function OpeningSlide({ locale }: { locale: Locale }) {
  const { t } = useTranslation();
  return (
    <article className="vk-slide vk-slide-open">
      <p className="vk-slide-kicker">{t("shop.openingKicker")}</p>
      <h2>{t("shop.openingTitle")}</h2>
      <div className="vk-slide-offer">
        <span>{canLabel(locale, 4, t)}</span>
        <s>{formatEuro(2800, locale)}</s>
        <strong>{formatEuro(2000, locale)}</strong>
      </div>
      <div className="vk-slide-tins">
        {TINS.slice(0, 4).map((tin) => (
          <img key={tin.id} src={tin.image} alt="" />
        ))}
      </div>
      <Link className="vk-slide-more" to="/product/iceberg-cherry?pack=4">
        {t("shop.more")}
      </Link>
    </article>
  );
}

function TasteSlide() {
  const { t } = useTranslation();
  return (
    <article className="vk-slide vk-slide-taste">
      <p className="vk-slide-kicker">{t("shop.tasteKicker")}</p>
      <h2>{t("shop.tasteTitle")}</h2>
      <div className="vk-strength-pills">
        {[10, 20, 30, 50, 70].map((mg) => (
          <span key={mg} className={mg === 30 ? "is-on" : ""}>
            {t("shop.mg", { value: mg })}
          </span>
        ))}
      </div>
      <Link className="vk-slide-more" to="/taste">
        {t("shop.more")}
      </Link>
    </article>
  );
}

function PacksSlide({ locale }: { locale: Locale }) {
  const { t } = useTranslation();
  return (
    <article className="vk-slide vk-slide-packs">
      <p className="vk-slide-kicker">{t("shop.packsKicker")}</p>
      <h2>{t("shop.packsTitle")}</h2>
      <p className="vk-slide-note">{t("shop.packsNote")}</p>
      <div className="vk-slide-packs-grid">
        {BUNDLE_PACKS.map((pack) => (
          <PackChip key={pack.qty} pack={pack} locale={locale} label={canLabel(locale, pack.qty, t)} />
        ))}
      </div>
      <Link className="vk-slide-more" to="/bundles">
        {t("shop.more")}
      </Link>
    </article>
  );
}

function PackChip({ pack, locale, label }: { pack: TinPack; locale: Locale; label: string }) {
  return (
    <span>
      <em>{label}</em>
      <strong>{formatEuro(pack.cents, locale)}</strong>
    </span>
  );
}
