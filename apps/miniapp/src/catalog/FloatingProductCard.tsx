import { PriceDisplay, ProductImage } from "@vkidon/ui";
import { useEffect, useRef } from "react";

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
  pending?: boolean;
  pendingLabel?: string;
  index?: number;
  onOpen?: () => void;
};

const FLOAT_TIME = ["5.2s", "6.1s", "4.8s"];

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
  pending = false,
  pendingLabel = "",
  index = 0,
  onOpen,
}: FloatingProductCardProps) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const syncHidden = () => node.classList.toggle("is-paused", document.hidden);
    syncHidden();
    const observer = new IntersectionObserver(
      ([entry]) => node.classList.toggle("is-off", !entry.isIntersecting),
      { threshold: 0.25 },
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", syncHidden);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncHidden);
    };
  }, []);

  return (
    <button
      ref={ref}
      type="button"
      className="vk-product vk-float-card"
      style={{
        animationDelay: `${Math.min(index, 5) * 40}ms`,
        ["--vk-card-phase" as string]: `${(index % 3) * -1.15}s`,
        ["--vk-card-time" as string]: FLOAT_TIME[index % 3],
      }}
      onClick={onOpen}
    >
      <span className="vk-float-card-stage">
        <span className="vk-float-card-glow" />
        <ProductImage src={imageUrl} alt={imageAlt} emptyLabel={emptyImageLabel} />
        <span className="vk-float-card-shadow" />
      </span>
      <div className="vk-product-brand">{brand}</div>
      <h3 className="vk-product-line">{line}</h3>
      {variant !== line ? <p className="vk-product-variant">{variant}</p> : null}
      {specs.length > 0 ? (
        <ul className="vk-product-specs">
          {specs.map((spec, specIndex) => (
            <li key={`${spec}-${specIndex}`}>{spec}</li>
          ))}
        </ul>
      ) : null}
      {pending ? (
        <p className="vk-pending">{pendingLabel}</p>
      ) : (
        <div className="vk-product-foot">
          <PriceDisplay amount={price} />
          <span className={available ? "vk-stock" : "vk-stock is-out"}>{availability}</span>
        </div>
      )}
    </button>
  );
}
