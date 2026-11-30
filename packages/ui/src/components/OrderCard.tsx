import { PriceDisplay } from "./PriceDisplay";
import { StatusBadge, type StatusTone } from "./StatusBadge";

type OrderCardProps = {
  number: string;
  statusLabel: string;
  tone?: StatusTone;
  meta?: string;
  summary: string;
  itemsLabel?: string;
  itemsCount?: number;
  totalLabel?: string;
  total: string;
  datetime: string;
  onOpen?: () => void;
};

export function OrderCard({
  number,
  statusLabel,
  tone = "neutral",
  meta,
  summary,
  itemsLabel,
  itemsCount,
  totalLabel,
  total,
  datetime,
  onOpen,
}: OrderCardProps) {
  const hasMetrics = itemsLabel !== undefined && itemsCount !== undefined && totalLabel !== undefined;

  return (
    <button type="button" className="vk-order" onClick={onOpen}>
      <div className="vk-order-top">
        <h3 className="vk-order-title">{number}</h3>
        <StatusBadge label={statusLabel} tone={tone} />
      </div>
      {meta ? <p className="vk-order-meta">{meta}</p> : null}
      <p className="vk-product-variant">{summary}</p>
      {hasMetrics ? (
        <div className="vk-order-metrics">
          <div>
            <span className="vk-order-meta">{itemsLabel}</span>
            <strong className="vk-order-metric-val">{itemsCount}</strong>
          </div>
          <div className="vk-order-metric-end">
            <span className="vk-order-meta">{totalLabel}</span>
            <PriceDisplay amount={total} />
          </div>
        </div>
      ) : (
        <div className="vk-order-foot">
          <PriceDisplay amount={total} />
          <span className="vk-order-meta">{datetime}</span>
        </div>
      )}
    </button>
  );
}
