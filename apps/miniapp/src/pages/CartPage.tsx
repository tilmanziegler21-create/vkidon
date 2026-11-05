import { formatEuro, quoteOffers } from "@vkidon/domain";
import { EmptyState, ErrorState, PriceDisplay, PrimaryButton, ProductImage, QuantitySelector, SecondaryButton, Skeleton } from "@vkidon/ui";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { productImage } from "../catalog/images";
import { useCityCatalog } from "../catalog/use-offers";
import { usePreferences } from "../preferences";

export function CartPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const cityId = usePreferences((state) => state.cityId);
  const locale = usePreferences((state) => state.locale);
  const lines = usePreferences((state) => state.carts[cityId]);
  const setQty = usePreferences((state) => state.setQty);
  const catalog = useCityCatalog(cityId);
  const quote = quoteOffers(catalog.items, lines);
  const payable = !catalog.loading && !catalog.error && quote.rows.some((row) => row.purchasable);

  return (
    <>
      <h1 className="vk-page-title">{t("cart.title")}</h1>
      {lines.length === 0 ? (
        <EmptyState title={t("cart.emptyTitle")} text={t("cart.emptyText")} />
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
          {catalog.preview ? <p className="vk-banner">{t("cart.preview")}</p> : null}
          <div className="vk-stack">
            {lines.map((line) => {
              const item = catalog.items.find((entry) => entry.variant.id === line.variantId) ?? null;
              const row = quote.rows.find((entry) => entry.variantId === line.variantId);
              const title = item?.variant.line ?? line.variantId;
              const stock = item?.offer.available;
              const max = stock != null && stock > 0 ? stock : line.qty;
              return (
                <article key={line.variantId} className="vk-line">
                  <div className="vk-line-main">
                    <div className="vk-line-image">
                      <ProductImage src={item ? productImage(item.variant.id) : null} alt="" emptyLabel={t("common.notSpecified")} />
                    </div>
                    <div className="vk-line-copy">
                      <p className="vk-product-brand">{item?.variant.brand ?? t("common.notSpecified")}</p>
                      <h2 className="vk-product-line">{title}</h2>
                      <p className="vk-product-variant">{item?.variant.name ?? line.variantId}</p>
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
