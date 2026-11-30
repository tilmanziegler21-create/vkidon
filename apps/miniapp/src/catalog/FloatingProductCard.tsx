import { PriceDisplay, ProductImage } from "@vkidon/ui";
import { ShoppingCart } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ProductTone } from "./images";

type FloatingProductCardProps = {
  brand: string;
  line: string;
  variant: string;
  imageUrl?: string | null;
  imageAlt: string;
  emptyImageLabel: string;
  tone?: ProductTone;
  specs: string[];
  price: string;
  availability: string;
  available: boolean;
  pending?: boolean;
  pendingLabel?: string;
  canQuickAdd?: boolean;
  quickAddLabel?: string;
  onQuickAdd?: () => void;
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
  tone = "graphite",
  specs,
  price,
  availability,
  available,
  pending = false,
  pendingLabel = "",
  canQuickAdd = false,
  quickAddLabel = "",
  onQuickAdd,
  index = 0,
  onOpen,
}: FloatingProductCardProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const syncHidden = () => node.classList.toggle("is-paused", document.hidden);
    syncHidden();
    const observer = new IntersectionObserver(
      ([entry]) => node.classList.toggle("is-off", !entry.isIntersecting),
      { threshold: 0.2 },
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", syncHidden);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncHidden);
    };
  }, []);

  const statusTone = available ? "is-in" : "is-out";
  const statusText = pending ? "" : availability;

  return (
    <article
      ref={ref}
      className="vk-product vk-float-card"
      style={{
        animationDelay: `${Math.min(index, 5) * 40}ms`,
        ["--vk-card-phase" as string]: `${(index % 3) * -1.15}s`,
        ["--vk-card-time" as string]: FLOAT_TIME[index % 3],
      }}
    >
      <button type="button" className="vk-product-open" onClick={onOpen}>
        <span className="vk-float-card-stage" data-tone={tone}>
          {statusText ? (
            <span className={`vk-status-pill ${statusTone}`}>
              <span className="vk-status-dot" aria-hidden="true" />
              <span>{statusText}</span>
            </span>
          ) : null}
          <span className="vk-float-card-glow" />
          <ProductImage src={imageUrl} alt={imageAlt} emptyLabel={emptyImageLabel} />
          <span className="vk-float-card-shadow" />
        </span>
        <span className="vk-product-body">
          <span className="vk-product-brand">{brand}</span>
          <span className="vk-product-line">{line}</span>
          {variant !== line ? <span className="vk-product-variant">{variant}</span> : null}
          {specs.length > 0 ? (
            <span className="vk-product-specs">
              {specs.map((spec, specIndex) => (
                <span key={`${spec}-${specIndex}`} className="vk-spec-pill">
                  {spec}
                </span>
              ))}
            </span>
          ) : null}
        </span>
      </button>
      <div className="vk-product-foot">
        {pending ? (
          <p className="vk-pending">{pendingLabel}</p>
        ) : (
          <>
            <PriceDisplay amount={price} />
            {available && onQuickAdd ? (
              <button
                type="button"
                className="vk-quick-add"
                aria-label={quickAddLabel}
                disabled={!canQuickAdd}
                onClick={onQuickAdd}
              >
                <ShoppingCart size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            ) : !statusText ? (
              <span className={available ? "vk-stock" : "vk-stock is-out"}>{availability}</span>
            ) : null}
          </>
        )}
      </div>
    </article>
  );
}
