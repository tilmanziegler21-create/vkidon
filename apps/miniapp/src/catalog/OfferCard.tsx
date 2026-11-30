import {
  formatEuro,
  type CityOffer,
  type Locale,
  type PreviewVariant,
} from "@vkidon/domain";
import { useToast } from "@vkidon/ui";
import type { TFunction } from "i18next";
import { usePreferences } from "../preferences";
import { FloatingProductCard } from "./FloatingProductCard";
import { productImage, productTone } from "./images";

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
  const toast = useToast();
  const cityId = usePreferences((state) => state.cityId);
  const inCartQty = usePreferences(
    (state) => state.carts[cityId].find((line) => line.variantId === item.variant.id)?.qty ?? 0,
  );
  const addToCart = usePreferences((state) => state.addToCart);

  const stock = item.offer.available;
  const pending = item.offer.priceCents === null || stock === null;
  const inStock = stock !== null && stock > 0;
  const room = stock === null ? 0 : Math.max(0, stock - inCartQty);

  return (
    <FloatingProductCard
      brand={item.variant.brand}
      line={item.variant.line}
      variant={item.variant.name}
      imageUrl={productImage(item.variant.id)}
      imageAlt={item.variant.brand}
      emptyImageLabel={t("common.notSpecified")}
      tone={productTone(item.variant)}
      specs={cardSpecs(item.variant, t)}
      price={item.offer.priceCents === null ? "" : formatEuro(item.offer.priceCents, locale)}
      availability={stock === null ? "" : inStock ? t("catalog.inStockLabel") : t("catalog.outOfStock")}
      available={inStock}
      pending={pending}
      pendingLabel={t("common.pendingData")}
      canQuickAdd={!pending && room > 0}
      quickAddLabel={`${t("product.add")}: ${item.variant.line}`}
      onQuickAdd={() => {
        if (stock === null || room <= 0) return;
        addToCart(item.variant.id, 1, stock);
        toast.push(t("product.added"));
      }}
      index={index}
      onOpen={onOpen}
    />
  );
}
