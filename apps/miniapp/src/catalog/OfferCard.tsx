import {
  formatEuro,
  type CityOffer,
  type Locale,
  type PreviewVariant,
} from "@vkidon/domain";
import type { TFunction } from "i18next";
import { FloatingProductCard } from "./FloatingProductCard";
import { productImage } from "./images";

export function cardSpecs(variant: PreviewVariant, t: TFunction): string[] {
  const specs: string[] = [];
  if (variant.nicotineMgPerPouch !== null) {
    specs.push(t("catalog.mgPerPouch", { value: variant.nicotineMgPerPouch }));
  }
  if (variant.pouchesPerCan !== null) {
    specs.push(t("catalog.pouchesCount", { count: variant.pouchesPerCan }));
  }
  if (variant.format) specs.push(variant.format);
  return specs;
}

export function OfferCard({
  item,
  locale,
  t,
  index = 0,
  onOpen,
}: {
  item: CityOffer;
  locale: Locale;
  t: TFunction;
  index?: number;
  onOpen: () => void;
}) {
  const stock = item.offer.available;
  const pending = item.offer.priceCents === null || stock === null;
  const inStock = stock !== null && stock > 0;
  return (
    <FloatingProductCard
      brand={item.variant.brand}
      line={item.variant.line}
      variant={item.variant.name}
      imageUrl={productImage(item.variant.id)}
      imageAlt={item.variant.brand}
      emptyImageLabel={t("common.notSpecified")}
      specs={cardSpecs(item.variant, t)}
      price={item.offer.priceCents === null ? "" : formatEuro(item.offer.priceCents, locale)}
      availability={stock === null ? "" : inStock ? t("catalog.inStockLabel") : t("catalog.outOfStock")}
      available={inStock}
      pending={pending}
      pendingLabel={t("common.pendingData")}
      index={index}
      onOpen={onOpen}
    />
  );
}
