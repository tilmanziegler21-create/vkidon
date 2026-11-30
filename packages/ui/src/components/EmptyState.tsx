import type { ReactNode } from "react";
import { cx } from "../cx";

type EmptyStateProps = {
  title: string;
  text: string;
  visual?: ReactNode;
  centered?: boolean;
  action?: ReactNode;
};

export function EmptyState({ title, text, visual, centered = false, action }: EmptyStateProps) {
  return (
    <div className={cx("vk-state", centered && "is-centered")}>
      {visual ? <div className="vk-state-visual">{visual}</div> : null}
      <h2>{title}</h2>
      <p>{text}</p>
      {action ? <div className="vk-state-action">{action}</div> : null}
    </div>
  );
}
