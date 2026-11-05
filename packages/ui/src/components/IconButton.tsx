import type { ReactNode } from "react";

type IconButtonProps = {
  label: string;
  children: ReactNode;
  onClick?: () => void;
  pressed?: boolean;
};

export function IconButton({ label, children, onClick, pressed }: IconButtonProps) {
  return (
    <button
      type="button"
      className="vk-icon-btn"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
