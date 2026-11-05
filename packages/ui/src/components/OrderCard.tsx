import { PriceDisplay } from "./PriceDisplay";
import { StatusBadge, type StatusTone } from "./StatusBadge";

type OrderCardProps = {
  number: string;
  statusLabel: string;
  tone?: StatusTone;
  summary: string;
  total: string;
  datetime: string;
  onOpen?: () => void;
};

export function OrderCard({
  number,
  statusLabel,
  tone = "neutral",
  summary,
  total,
  datetime,
  onOpen,
}: OrderCardProps) {
  return (
    <button type="button" className="vk-order" onClick={onOpen}>
      <div className="vk-order-top">
        <h3 className="vk-order-title">{number}</h3>
        <StatusBadge label={statusLabel} tone={tone} />
      </div>
      <p className="vk-product-variant">{summary}</p>
      <div className="vk-order-foot">
        <PriceDisplay amount={total} />
        <span className="vk-order-meta">{datetime}</span>
      </div>
    </button>
  );
}
