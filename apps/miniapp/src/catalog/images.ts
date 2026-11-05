import berry from "../assets/float/berry.webp";
import citrus from "../assets/float/citrus.webp";
import mint from "../assets/float/mint.webp";
import garant from "../assets/products/garant.webp";

const IMAGES: Record<string, string> = {
  "sample-mint": mint,
  "sample-berry": berry,
  "sample-citrus": citrus,
  "garant-extreme": garant,
};

export function productImage(variantId: string): string | null {
  return IMAGES[variantId] ?? null;
}
