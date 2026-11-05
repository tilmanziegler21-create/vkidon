type PriceDisplayProps = {
  amount: string;
};

export function PriceDisplay({ amount }: PriceDisplayProps) {
  return <span className="vk-price">{amount}</span>;
}
