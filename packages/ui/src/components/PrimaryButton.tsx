import type { ReactNode } from "react";
import { cx } from "../cx";

type PrimaryButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  loading?: boolean;
  block?: boolean;
};

export function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled = false,
  loading = false,
  block = false,
}: PrimaryButtonProps) {
  return (
    <button
      type={type}
      className={cx("vk-btn", "vk-btn-primary", block && "vk-btn-block")}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? <span className="vk-spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
