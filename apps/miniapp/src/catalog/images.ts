import berry from "../assets/float/berry.webp";
import citrus from "../assets/float/citrus.webp";
import mint from "../assets/float/mint.webp";
import garant from "../assets/products/garant.webp";
import { tinImage } from "../storefront/tins";

export type ProductTone = "mint" | "berry" | "citrus" | "graphite";

const IMAGES: Record<string, string> = {
  "sample-mint": mint,
  "sample-berry": berry,
  "sample-citrus": citrus,
  "garant-extreme": garant,
};

export function productImage(variantId: string): string | null {
  return tinImage(variantId) ?? IMAGES[variantId] ?? null;
}

export function productTone(variant: { id: string; flavor: string | null; name: string }): ProductTone {
  const probe = `${variant.id} ${variant.flavor ?? ""} ${variant.name}`.toLowerCase();
  if (probe.includes("mint")) return "mint";
  if (probe.includes("berry")) return "berry";
  if (probe.includes("citrus")) return "citrus";
  return "graphite";
}
