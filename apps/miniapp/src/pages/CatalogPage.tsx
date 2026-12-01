import {
  brandsIn,
  categoriesIn,
  filterOffers,
  formatsIn,
  pouchCountsIn,
  strengthsIn,
  type CatalogFilters,
  type CityOffer,
} from "@vkidon/domain";
import { BottomSheet, CategoryChip, EmptyState, ErrorState, SearchField, SecondaryButton, Skeleton } from "@vkidon/ui";
import { SlidersHorizontal } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router";
import { OfferCard } from "../catalog/OfferCard";
import { useCityCatalog } from "../catalog/use-offers";
import { readCatalogView, shellMain, writeCatalogView, type CatalogViewState } from "../catalog-view";
import { usePreferences } from "../preferences";

export function CatalogPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pack = searchParams.get("pack");
  const cityId = usePreferences((state) => state.cityId);
  const locale = usePreferences((state) => state.locale);
  const initial = useRef(readCatalogView());
  const [view, setView] = useState<CatalogViewState>(initial.current);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const chipRow = useRef<HTMLDivElement>(null);
  const [chipsOverflow, setChipsOverflow] = useState(false);
  const snapshot = useRef(view);
  snapshot.current = view;
  const seenFilters = useRef<string | null>(null);

  useLayoutEffect(() => {
    const main = shellMain();
    if (main) main.scrollTop = initial.current.scrollTop;
  }, []);

  useEffect(() => {
    const key = JSON.stringify([
      view.query,
      view.category,
      view.brand,
      view.format,
      view.nicotineMgPerPouch,
      view.pouchesPerCan,
      view.inStockOnly,
    ]);
    if (seenFilters.current === key) return;
    const first = seenFilters.current === null;
    seenFilters.current = key;
    if (first) {
      writeCatalogView(snapshot.current);
      return;
    }
    const main = shellMain();
    if (main) main.scrollTop = 0;
    writeCatalogView({ ...snapshot.current, scrollTop: 0 });
  }, [
    view.query,
    view.category,
    view.brand,
    view.format,
    view.nicotineMgPerPouch,
    view.pouchesPerCan,
    view.inStockOnly,
  ]);

  useEffect(() => {
    return () => {
      const main = shellMain();
      writeCatalogView({
        ...snapshot.current,
        scrollTop: main ? main.scrollTop : snapshot.current.scrollTop,
      });
    };
  }, []);

  const catalog = useCityCatalog(cityId);
  const applied = applyFilters(catalog.items, view);
  const items = filterOffers(catalog.items, applied);
  const filters: CatalogFilters = applied;
  const extra =
    Number(filters.brand !== null) +
    Number(filters.format !== null) +
    Number(filters.nicotineMgPerPouch !== null) +
    Number(filters.pouchesPerCan !== null);

  useEffect(() => {
    const row = chipRow.current;
    if (!row) return;
    const measure = () => setChipsOverflow(row.scrollWidth > row.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [catalog.items, view.category, view.inStockOnly]);

  const patch = (next: Partial<CatalogViewState>) => setView((current) => ({ ...current, ...next }));

  return (
    <>
      <div className="vk-page-head">
        <div className="vk-page-head-row">
          <h1 className="vk-page-title">{t("catalog.title")}</h1>
          {catalog.preview ? <p className="vk-banner">{t("catalog.preview")}</p> : null}
        </div>
        <p className="vk-page-sub">{t("catalog.subtitle")}</p>
      </div>
      {catalog.loading ? <Skeleton height="180px" /> : null}
      {catalog.error ? (
        <ErrorState
          title={t("catalog.loadErrorTitle")}
          text={t("catalog.loadErrorText")}
          retryLabel={t("common.retry")}
          onRetry={catalog.reload}
        />
      ) : null}
      <SearchField
        value={view.query}
        onChange={(query) => patch({ query })}
        label={t("catalog.search")}
        placeholder={t("catalog.searchPlaceholder")}
        clearLabel={t("common.clear")}
      />
      <div className="vk-filter-bar">
        <div ref={chipRow} className={chipsOverflow ? "vk-chip-row is-overflow" : "vk-chip-row"}>
          <CategoryChip
            label={t("catalog.all")}
            selected={view.category === null}
            onClick={() => patch({ category: null })}
          />
          {categoriesIn(catalog.items).map((category) => (
            <CategoryChip
              key={category}
              label={t(`catalog.category.${category}`)}
              selected={view.category === category}
              onClick={() => patch({ category })}
            />
          ))}
          <CategoryChip
            label={t("catalog.inStock")}
            selected={view.inStockOnly}
            onClick={() => patch({ inStockOnly: !view.inStockOnly })}
          />
        </div>
        <div className="vk-filter-pin">
          <button
            type="button"
            className="vk-chip vk-filter-trigger"
            aria-pressed={extra > 0}
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>{extra > 0 ? `${t("catalog.filters")} ${extra}` : t("catalog.filters")}</span>
          </button>
        </div>
      </div>
      {!catalog.loading && !catalog.error && items.length === 0 ? (
        <EmptyState title={t("catalog.emptyTitle")} text={t("catalog.emptyText")} />
      ) : null}
      {!catalog.loading && !catalog.error && items.length > 0 ? (
        <div className="vk-grid-2">
          {items.map((item, index) => (
            <OfferCard
              key={item.variant.id}
              index={index}
              item={item}
              locale={locale}
              t={t}
              onOpen={() => {
                const main = shellMain();
                writeCatalogView({ ...snapshot.current, scrollTop: main ? main.scrollTop : 0 });
                navigate(pack ? `/product/${item.variant.id}?pack=${pack}` : `/product/${item.variant.id}`);
              }}
            />
          ))}
        </div>
      ) : null}
      <BottomSheet
        open={filtersOpen}
        title={t("catalog.filters")}
        closeLabel={t("common.close")}
        onClose={() => setFiltersOpen(false)}
      >
        <FilterGroup
          title={t("catalog.brand")}
          options={brandsIn(catalog.items).map((brand) => ({ id: brand, label: brand }))}
          selected={filters.brand}
          anyLabel={t("catalog.any")}
          onSelect={(brand) => patch({ brand })}
        />
        <FilterGroup
          title={t("catalog.format")}
          options={formatsIn(catalog.items).map((format) => ({ id: format, label: format }))}
          selected={filters.format}
          anyLabel={t("catalog.any")}
          onSelect={(format) => patch({ format })}
        />
        <FilterGroup
          title={t("catalog.strength")}
          options={strengthsIn(catalog.items).map((value) => ({
            id: String(value),
            label: t("catalog.mgPerPouch", { value }),
          }))}
          selected={filters.nicotineMgPerPouch === null ? null : String(filters.nicotineMgPerPouch)}
          anyLabel={t("catalog.any")}
          onSelect={(value) => patch({ nicotineMgPerPouch: value === null ? null : Number(value) })}
        />
        <FilterGroup
          title={t("catalog.pouches")}
          options={pouchCountsIn(catalog.items).map((value) => ({
            id: String(value),
            label: t("catalog.pouchesCount", { count: value }),
          }))}
          selected={filters.pouchesPerCan === null ? null : String(filters.pouchesPerCan)}
          anyLabel={t("catalog.any")}
          onSelect={(value) => patch({ pouchesPerCan: value === null ? null : Number(value) })}
        />
        <SecondaryButton
          block
          onClick={() =>
            patch({
              brand: null,
              format: null,
              nicotineMgPerPouch: null,
              pouchesPerCan: null,
            })
          }
        >
          {t("common.clear")}
        </SecondaryButton>
      </BottomSheet>
    </>
  );
}

function applyFilters(items: readonly CityOffer[], view: CatalogViewState): CatalogFilters {
  return {
    ...view,
    brand: view.brand && brandsIn(items).includes(view.brand) ? view.brand : null,
    format: view.format && formatsIn(items).includes(view.format) ? view.format : null,
    nicotineMgPerPouch:
      view.nicotineMgPerPouch !== null && strengthsIn(items).includes(view.nicotineMgPerPouch)
        ? view.nicotineMgPerPouch
        : null,
    pouchesPerCan:
      view.pouchesPerCan !== null && pouchCountsIn(items).includes(view.pouchesPerCan) ? view.pouchesPerCan : null,
  };
}

function FilterGroup({
  title,
  options,
  selected,
  anyLabel,
  onSelect,
}: {
  title: string;
  options: Array<{ id: string; label: string }>;
  selected: string | null;
  anyLabel: string;
  onSelect: (id: string | null) => void;
}) {
  if (options.length === 0) return null;
  return (
    <div className="vk-stack">
      <h3 className="vk-section-label">{title}</h3>
      <div className="vk-chip-row">
        <CategoryChip label={anyLabel} selected={selected === null} onClick={() => onSelect(null)} />
        {options.map((option) => (
          <CategoryChip
            key={option.id}
            label={option.label}
            selected={selected === option.id}
            onClick={() => onSelect(option.id)}
          />
        ))}
      </div>
    </div>
  );
}
