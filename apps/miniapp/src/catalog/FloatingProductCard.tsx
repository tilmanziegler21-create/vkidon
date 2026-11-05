import { PriceDisplay, ProductImage } from "@vkidon/ui";

type FloatingProductCardProps = {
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
  index?: number;
  onOpen?: () => void;
};

export function FloatingProductCard({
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
  index = 0,
  onOpen,
}: FloatingProductCardProps) {
  return (
    <button
      type="button"
      className="vk-product vk-float-card"
      style={{ animationDelay: `${Math.min(index, 5) * 40}ms` }}
      onClick={onOpen}
    >
      <span className="vk-float-card-stage">
        <span className="vk-float-card-glow" />
        <ProductImage src={imageUrl} alt={imageAlt} emptyLabel={emptyImageLabel} />
        <span className="vk-float-card-shadow" />
      </span>
      <div className="vk-product-brand">{brand}</div>
      <h3 className="vk-product-line">{line}</h3>
      <p className="vk-product-variant">{variant}</p>
      {specs.length > 0 ? (
        <ul className="vk-product-specs">
          {specs.map((spec, specIndex) => (
            <li key={`${spec}-${specIndex}`}>{spec}</li>
          ))}
        </ul>
      ) : null}
      <div className="vk-product-foot">
        <PriceDisplay amount={price} />
        <span className={available ? "vk-stock" : "vk-stock is-out"}>{availability}</span>
      </div>
    </button>
  );
}
