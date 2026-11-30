import { CITIES, categoriesIn, type ProductCategory } from "@vkidon/domain";
import { CategoryChip, EmptyState, ErrorState, PrimaryButton, Skeleton } from "@vkidon/ui";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { cityLogos } from "../brand";
import { OfferCard } from "../catalog/OfferCard";
import { useCityCatalog } from "../catalog/use-offers";
import { openCategory } from "../catalog-view";
import { FloatingSamples } from "../layout/FloatingSamples";
import { usePreferences } from "../preferences";

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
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
      <section className="vk-hero vk-hero-home" aria-label={city.name}>
        <div>
          <h1 key={cityId} className="vk-hero-title">
            {city.name}
          </h1>
          <p>{t("home.heroText")}</p>
          <PrimaryButton
            onClick={() => {
              openCategory(null);
              navigate("/catalog");
            }}
          >
            <span>{t("home.openCatalog")}</span>
            <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
          </PrimaryButton>
        </div>
        <img key={cityId} className="vk-mark" src={cityLogos[cityId]} alt="" width={54} height={54} />
      </section>
      <FloatingSamples />
      <section className="vk-stack">
        <div className="vk-section-head">
          <h2 className="vk-section-label">{t("home.catalogTitle")}</h2>
          {catalog.preview ? <p className="vk-banner">{t("catalog.preview")}</p> : null}
        </div>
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
