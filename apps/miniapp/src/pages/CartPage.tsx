import { formatEuro } from "@vkidon/domain";
import { EmptyState, ErrorState, PriceDisplay, PrimaryButton, ProductImage, QuantitySelector, SecondaryButton, Skeleton } from "@vkidon/ui";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { cityLogos } from "../brand";
import { productImage, productTone } from "../catalog/images";
import { useCityCatalog } from "../catalog/use-offers";
import { CartEmptyVisual } from "../layout/EmptyVisuals";
import { usePreferences } from "../preferences";
import { quoteTinOffers } from "../storefront/quote";

export function CartPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const cityId = usePreferences((state) => state.cityId);
  const locale = usePreferences((state) => state.locale);
  const lines = usePreferences((state) => state.carts[cityId]);
  const setQty = usePreferences((state) => state.setQty);
  const catalog = useCityCatalog(cityId);
  const quote = quoteTinOffers(catalog.items, lines);
  const payable = !catalog.loading && !catalog.error && quote.rows.some((row) => row.purchasable);

  return (
    <>
      <div className="vk-page-head-row">
        <h1 className="vk-page-title">{t("cart.title")}</h1>
        {lines.length > 0 && catalog.preview ? <p className="vk-banner">{t("cart.preview")}</p> : null}
      </div>
      {lines.length === 0 ? (
        <EmptyState
          centered
          visual={<CartEmptyVisual logoSrc={cityLogos[cityId]} />}
          title={t("cart.emptyTitle")}
          text={t("cart.emptyText")}
          action={
            <PrimaryButton block onClick={() => navigate("/catalog")}>
              <ShoppingBag size={17} strokeWidth={1.9} aria-hidden="true" />
              <span>{t("home.openCatalog")}</span>
              <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
            </PrimaryButton>
          }
        />
      ) : catalog.loading ? (
        <Skeleton height="160px" />
      ) : catalog.error ? (
        <ErrorState
          title={t("catalog.loadErrorTitle")}
          text={t("catalog.loadErrorText")}
          retryLabel={t("common.retry")}
          onRetry={catalog.reload}
        />
      ) : (
        <>
          <div className="vk-stack">
            {lines.map((line) => {
              const item = catalog.items.find((entry) => entry.variant.id === line.variantId) ?? null;
              const row = quote.rows.find((entry) => entry.variantId === line.variantId);
              const title = item?.variant.line ?? line.variantId;
              const stock = item?.offer.available;
              const max = stock != null && stock > 0 ? stock : line.qty;
              const tone = item ? productTone(item.variant) : "graphite";
              return (
                <article key={line.variantId} className="vk-line">
                  <div className="vk-line-main">
                    <div className="vk-line-image" data-tone={tone}>
                      <ProductImage src={item ? productImage(item.variant.id) : null} alt="" emptyLabel={t("common.notSpecified")} />
                    </div>
                    <div className="vk-line-copy">
                      <p className="vk-product-brand">{item?.variant.brand ?? t("common.notSpecified")}</p>
                      <h2 className="vk-product-line">{title}</h2>
                      {item && item.variant.name !== title ? (
                        <p className="vk-product-variant">{item.variant.name}</p>
                      ) : null}
                      {row?.purchasable && row.unitCents !== null ? (
                        <p className="vk-muted">
                          {formatEuro(row.unitCents, locale)} × {line.qty}
                        </p>
                      ) : (
                        <p className="vk-stock is-out">{t("cart.unavailable")}</p>
                      )}
                    </div>
                  </div>
                  <div className="vk-line-foot">
                    <QuantitySelector
                      value={line.qty}
                      min={1}
                      max={max}
                      onChange={(qty) => setQty(line.variantId, qty, stock ?? 0)}
                      label={t("product.quantity")}
                      decreaseLabel={t("product.decrease")}
                      increaseLabel={t("product.increase")}
                    />
                    <SecondaryButton onClick={() => setQty(line.variantId, 0)}>{t("cart.remove")}</SecondaryButton>
                    <PriceDisplay
                      amount={row?.purchasable && row.lineCents !== null ? formatEuro(row.lineCents, locale) : "—"}
                    />
                  </div>
                </article>
              );
            })}
          </div>
          <div className="vk-cart-bar">
            <div className="vk-cart-total">
              <span>{t("cart.total")}</span>
              <PriceDisplay amount={formatEuro(quote.totalCents, locale)} />
            </div>
            <PrimaryButton block disabled={!payable} onClick={() => navigate("/checkout")}>
              {t("cart.checkout")}
            </PrimaryButton>
          </div>
        </>
      )}
    </>
  );
}
