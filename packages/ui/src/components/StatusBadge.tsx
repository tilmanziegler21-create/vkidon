import { cx } from "../cx";

export type StatusTone = "neutral" | "success" | "warning" | "danger";

type StatusBadgeProps = {
  label: string;
  tone?: StatusTone;
};

export function StatusBadge({ label, tone = "neutral" }: StatusBadgeProps) {
  return <span className={cx("vk-badge", tone !== "neutral" && `vk-badge-${tone}`)}>{label}</span>;
}
