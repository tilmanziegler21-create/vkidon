import { CITIES, categoriesIn, type ProductCategory } from "@vkidon/domain";
import { CategoryChip, EmptyState, ErrorState, PrimaryButton, Skeleton } from "@vkidon/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { cityLogos } from "../brand";
import { OfferCard } from "../catalog/OfferCard";
import { useCityCatalog } from "../catalog/use-offers";
import { openCategory } from "../catalog-view";
import { FloatingSamples } from "../layout/FloatingSamples";
import { usePreferences } from "../preferences";
import { useShellActions } from "../shell-actions";

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { openCity } = useShellActions();
  const cityId = usePreferences((state) => state.cityId);
  const locale = usePreferences((state) => state.locale);
  const city = CITIES[cityId];
  const catalog = useCityCatalog(cityId);
  const [category, setCategory] = useState<ProductCategory | null>(null);
  const categories = categoriesIn(catalog.items);
  const selected = category !== null && categories.includes(category) ? category : null;
  const items = catalog.items.filter((item) => selected === null || item.variant.category === selected);

  return (
    <>
      <section className="vk-hero" aria-label={city.name}>
        <div>
          <p className="vk-wordmark">VKIDON</p>
          <h1 key={cityId} className="vk-hero-title">{city.name}</h1>
          <p>{t("home.heroText")}</p>
          <PrimaryButton
            onClick={() => {
              openCategory(null);
              navigate("/catalog");
            }}
          >
            {t("home.openCatalog")}
          </PrimaryButton>
        </div>
        <img key={cityId} className="vk-mark" src={cityLogos[cityId]} alt="" width={76} height={76} />
      </section>
      <FloatingSamples />
      <section>
        <h2 className="vk-section-label">{t("home.cityTitle")}</h2>
        <button type="button" className="vk-city is-current" onClick={openCity}>
          <img className="vk-mark" src={cityLogos[cityId]} alt="" width={48} height={48} />
          <span>
            <span className="vk-city-name">{city.name}</span>
            <span className="vk-city-code">{city.code}</span>
          </span>
          <span className="vk-city-mark">{t("home.cityChange")}</span>
        </button>
      </section>
      <section className="vk-stack">
        <h2 className="vk-section-label">{t("home.catalogTitle")}</h2>
        {catalog.loading ? (
          <Skeleton height="180px" />
        ) : catalog.error ? (
          <ErrorState
            title={t("catalog.loadErrorTitle")}
            text={t("catalog.loadErrorText")}
            retryLabel={t("common.retry")}
            onRetry={catalog.reload}
          />
        ) : items.length === 0 ? (
          <EmptyState title={t("home.catalogEmptyTitle")} text={t("home.catalogEmptyText")} />
        ) : (
          <>
            {catalog.preview ? <p className="vk-banner">{t("catalog.preview")}</p> : null}
            <div className="vk-chip-row">
              <CategoryChip label={t("catalog.all")} selected={selected === null} onClick={() => setCategory(null)} />
              {categories.map((item) => (
                <CategoryChip
                  key={item}
                  label={t(`catalog.category.${item}`)}
                  selected={selected === item}
                  onClick={() => setCategory(item)}
                />
              ))}
            </div>
            <div className="vk-grid-2">
              {items.map((item, index) => (
                <OfferCard
                  key={item.variant.id}
                  index={index}
                  item={item}
                  locale={locale}
                  t={t}
                  onOpen={() => navigate(`/product/${item.variant.id}`)}
                />
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
