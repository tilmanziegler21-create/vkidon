import { formatEuro } from "@vkidon/domain";
import { ErrorState, PriceDisplay, PrimaryButton, ProductImage, QuantitySelector, Skeleton, useToast } from "@vkidon/ui";
import { ChevronLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { productImage, productTone } from "../catalog/images";
import { useCityCatalog } from "../catalog/use-offers";
import { usePreferences } from "../preferences";
import { tinById } from "../storefront/tins";
import { TinProduct } from "./TinProduct";

export function ProductPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const params = useParams();
  const variantId = params.variantId ?? "";
  const cityId = usePreferences((state) => state.cityId);
  const locale = usePreferences((state) => state.locale);
  const lines = usePreferences((state) => state.carts[cityId]);
  const addToCart = usePreferences((state) => state.addToCart);
  const catalog = useCityCatalog(cityId);
  const tin = tinById(variantId);
  const item = catalog.items.find((entry) => entry.variant.id === variantId) ?? null;
  const current = lines.find((line) => line.variantId === variantId)?.qty ?? 0;
  const room = item?.offer.available == null ? 0 : Math.max(0, item.offer.available - current);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
    const main = document.querySelector(".vk-shell-main");
    if (main instanceof HTMLElement) main.scrollTop = 0;
  }, [variantId, cityId]);

  if (tin) return <TinProduct key={tin.id} tin={tin} />;

  if (catalog.loading) {
    return (
      <>
        <BackButton label={t("product.back")} onClick={() => navigate("/catalog")} />
        <Skeleton height="220px" />
      </>
    );
  }

  if (catalog.error) {
    return (
      <>
        <BackButton label={t("product.back")} onClick={() => navigate("/catalog")} />
        <ErrorState
          title={t("catalog.loadErrorTitle")}
          text={t("catalog.loadErrorText")}
          retryLabel={t("common.retry")}
          onRetry={catalog.reload}
        />
      </>
    );
  }

  if (!item) {
    return (
      <>
        <BackButton label={t("product.back")} onClick={() => navigate("/catalog")} />
        <ErrorState title={t("product.missingTitle")} text={t("product.missingText")} />
      </>
    );
  }

  const { variant, offer } = item;
  const pending = offer.priceCents === null || offer.available === null;
  const tone = productTone(variant);
  const rows = [
    variant.nicotineMgPerPouch === null
      ? null
      : { label: t("product.nicotinePouch"), value: t("catalog.mgPerPouch", { value: variant.nicotineMgPerPouch }) },
    variant.nicotineMgPerG === null
      ? null
      : { label: t("product.nicotineGram"), value: t("catalog.mgPerG", { value: variant.nicotineMgPerG }) },
    variant.pouchesPerCan === null
      ? null
      : { label: t("product.pouches"), value: t("catalog.pouchesCount", { count: variant.pouchesPerCan }) },
    variant.netWeightG === null ? null : { label: t("product.weight"), value: t("catalog.weight", { value: variant.netWeightG }) },
    variant.format ? { label: t("product.format"), value: variant.format } : null,
    variant.flavor ? { label: t("product.flavor"), value: variant.flavor } : null,
    { label: t("product.sku"), value: variant.sku },
  ].filter((row): row is { label: string; value: string } => row !== null);

  return (
    <>
      <div className="vk-subbar">
        <BackButton label={t("product.back")} onClick={() => navigate("/catalog")} />
        {catalog.preview ? <p className="vk-banner">{t("catalog.preview")}</p> : null}
      </div>
      <div className="vk-product-hero" data-tone={tone}>
        <ProductImage src={productImage(variant.id)} alt={variant.brand} emptyLabel={t("common.notSpecified")} />
      </div>
      <div>
        <p className="vk-product-brand">{variant.brand}</p>
        <h1 className="vk-page-title">{variant.line}</h1>
        {variant.name !== variant.line ? <p className="vk-product-variant">{variant.name}</p> : null}
      </div>
      <dl className="vk-specs vk-specs-card">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      <div className="vk-buy-bar">
        {pending ? (
          <p className="vk-pending">{t("common.pendingData")}</p>
        ) : (
          <div className="vk-product-buy">
            <PriceDisplay amount={offer.priceCents === null ? "" : formatEuro(offer.priceCents, locale)} />
            <span className={room > 0 ? "vk-stock" : "vk-stock is-out"}>
              {room > 0 ? t("catalog.inStockLabel") : t("catalog.outOfStock")}
            </span>
          </div>
        )}
        {pending || room <= 0 ? null : (
          <QuantitySelector
            value={Math.min(qty, Math.max(room, 1))}
            min={1}
            max={Math.max(room, 1)}
            onChange={setQty}
            label={t("product.quantity")}
            decreaseLabel={t("product.decrease")}
            increaseLabel={t("product.increase")}
          />
        )}
        <PrimaryButton
          block
          disabled={pending || room <= 0}
          onClick={() => {
            if (offer.available == null) return;
            addToCart(variant.id, qty, offer.available);
            toast.push(t("product.added"));
          }}
        >
          {pending ? t("common.pendingData") : room > 0 ? t("product.add") : t("catalog.outOfStock")}
        </PrimaryButton>
      </div>
    </>
  );
}

function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="vk-back" onClick={onClick}>
      <ChevronLeft size={18} strokeWidth={1.75} />
      {label}
    </button>
  );
}
