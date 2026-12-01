import { formatEuro } from "@vkidon/domain";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { canLabel, variantLabel } from "../storefront/labels";
import { BUNDLE_PACKS, TINS } from "../storefront/tins";
import { usePreferences } from "../preferences";

const COPY = {
  1: "shop.packBasic",
  3: "shop.packOptimal",
  5: "shop.packPopular",
  10: "shop.packMax",
} as const;

export function BundlesPage() {
  const { t } = useTranslation();
  const locale = usePreferences((state) => state.locale);

  return (
    <div className="vk-shop">
      <article className="vk-slide vk-slide-packs is-static">
        <p className="vk-slide-kicker">{t("shop.packsKicker")}</p>
        <h2>{t("shop.packsTitle")}</h2>
        <p className="vk-slide-note">{t("shop.packsNote")}</p>
      </article>
      <section className="vk-shop-block">
        <div className="vk-shop-head">
          <h2>{t("shop.bundles")}</h2>
          <span>{variantLabel(locale, BUNDLE_PACKS.length, t)}</span>
        </div>
        <div className="vk-bundle-list">
          {BUNDLE_PACKS.map((pack, index) => {
            const tin = TINS[index % TINS.length];
            return (
              <Link key={pack.qty} className={pack.qty === 5 ? "vk-bundle is-hot" : "vk-bundle"} to={`/catalog?pack=${pack.qty}`}>
                <img src={tin.image} alt="" />
                <span className="vk-bundle-copy">
                  {pack.qty === 5 ? <em className="vk-hot-flag">{t("shop.bestValue")}</em> : null}
                  <strong>{canLabel(locale, pack.qty, t)}</strong>
                  <small>{t(COPY[pack.qty as keyof typeof COPY])}</small>
                </span>
                <span className="vk-bundle-price">
                  {pack.wasCents ? <s>{formatEuro(pack.wasCents, locale)}</s> : null}
                  <b>{formatEuro(pack.cents, locale)}</b>
                  {pack.saveCents > 0 ? <em>{t("shop.save", { amount: formatEuro(pack.saveCents, locale) })}</em> : null}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
