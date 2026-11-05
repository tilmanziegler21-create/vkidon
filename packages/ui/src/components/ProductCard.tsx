import { PriceDisplay } from "./PriceDisplay";
import { ProductImage } from "./ProductImage";
import { cx } from "../cx";

export type ProductCardProps = {
  brand: string;
  line: string;
  variant: string;
  imageUrl?: string | null;
  imageAlt: string;
  emptyImageLabel: string;
  specs: string[];
  price: string;
  availability: string;
  available: boolean;
  onOpen?: () => void;
};

export function ProductCard({
  brand,
  line,
  variant,
  imageUrl,
  imageAlt,
  emptyImageLabel,
  specs,
  price,
  availability,
  available,
  onOpen,
}: ProductCardProps) {
  return (
    <button type="button" className="vk-product" onClick={onOpen}>
      <ProductImage src={imageUrl} alt={imageAlt} emptyLabel={emptyImageLabel} />
      <div className="vk-product-brand">{brand}</div>
      <h3 className="vk-product-line">{line}</h3>
      <p className="vk-product-variant">{variant}</p>
      {specs.length > 0 ? (
        <ul className="vk-product-specs">
          {specs.map((spec, index) => (
            <li key={`${spec}-${index}`}>{spec}</li>
          ))}
        </ul>
      ) : null}
      <div className="vk-product-foot">
        <PriceDisplay amount={price} />
        <span className={cx("vk-stock", !available && "is-out")}>{availability}</span>
      </div>
    </button>
  );
}
