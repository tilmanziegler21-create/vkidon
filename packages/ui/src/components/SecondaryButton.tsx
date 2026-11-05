import type { ReactNode } from "react";
import { cx } from "../cx";

type SecondaryButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  block?: boolean;
};

export function SecondaryButton({
  children,
  onClick,
  type = "button",
  disabled = false,
  block = false,
}: SecondaryButtonProps) {
  return (
    <button
      type={type}
      className={cx("vk-btn", "vk-btn-secondary", block && "vk-btn-block")}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
