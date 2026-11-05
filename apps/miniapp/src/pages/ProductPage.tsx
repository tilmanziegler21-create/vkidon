import { formatEuro } from "@vkidon/domain";
import { ErrorState, PriceDisplay, PrimaryButton, ProductImage, QuantitySelector, Skeleton, useToast } from "@vkidon/ui";
import { ChevronLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { productImage } from "../catalog/images";
import { useCityCatalog } from "../catalog/use-offers";
import { usePreferences } from "../preferences";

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
  const item = catalog.items.find((entry) => entry.variant.id === variantId) ?? null;
  const current = lines.find((line) => line.variantId === variantId)?.qty ?? 0;
  const room = item?.offer.available == null ? 0 : Math.max(0, item.offer.available - current);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
    const main = document.querySelector(".vk-shell-main");
    if (main instanceof HTMLElement) main.scrollTop = 0;
  }, [variantId, cityId]);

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
  const value = (text: string | null) => text ?? t("common.notSpecified");
  const rows = [
    {
      label: t("product.nicotinePouch"),
      value:
        variant.nicotineMgPerPouch === null
          ? t("common.notSpecified")
          : t("catalog.mgPerPouch", { value: variant.nicotineMgPerPouch }),
    },
    {
      label: t("product.nicotineGram"),
      value:
        variant.nicotineMgPerG === null
          ? t("common.notSpecified")
          : t("catalog.mgPerG", { value: variant.nicotineMgPerG }),
    },
    {
      label: t("product.pouches"),
      value: variant.pouchesPerCan === null ? t("common.notSpecified") : t("catalog.pouchesCount", { count: variant.pouchesPerCan }),
    },
    {
      label: t("product.weight"),
      value: variant.netWeightG === null ? t("common.notSpecified") : t("catalog.weight", { value: variant.netWeightG }),
    },
    { label: t("product.format"), value: value(variant.format) },
    { label: t("product.flavor"), value: value(variant.flavor) },
    { label: t("product.sku"), value: variant.sku },
  ];

  return (
    <>
      <BackButton label={t("product.back")} onClick={() => navigate("/catalog")} />
      {catalog.preview ? <p className="vk-banner">{t("catalog.preview")}</p> : null}
      <div className="vk-product-hero">
        <ProductImage src={productImage(variant.id)} alt={variant.brand} emptyLabel={t("common.notSpecified")} />
      </div>
      <div>
        <p className="vk-product-brand">{variant.brand}</p>
        <h1 className="vk-page-title">{variant.line}</h1>
        <p className="vk-product-variant">{variant.name}</p>
      </div>
      <dl className="vk-specs">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      <div className="vk-product-buy">
        <PriceDisplay amount={offer.priceCents === null ? t("common.notSpecified") : formatEuro(offer.priceCents, locale)} />
        <span className={offer.available != null && offer.available > 0 ? "vk-stock" : "vk-stock is-out"}>
          {offer.available == null
            ? t("common.notSpecified")
            : offer.available > 0
              ? t("catalog.inStockLabel")
              : t("catalog.outOfStock")}
        </span>
      </div>
      <QuantitySelector
        value={Math.min(qty, Math.max(room, 1))}
        min={1}
        max={Math.max(room, 1)}
        onChange={setQty}
        label={t("product.quantity")}
        decreaseLabel={t("product.decrease")}
        increaseLabel={t("product.increase")}
      />
      <PrimaryButton
        block
        disabled={room <= 0}
        onClick={() => {
          if (offer.available != null) addToCart(variant.id, qty, offer.available);
          toast.push(t("product.added"));
        }}
      >
        {room > 0 ? t("product.add") : t("catalog.outOfStock")}
      </PrimaryButton>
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
