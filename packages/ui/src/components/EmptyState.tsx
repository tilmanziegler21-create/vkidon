import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  text: string;
  action?: ReactNode;
};

export function EmptyState({ title, text, action }: EmptyStateProps) {
  return (
    <div className="vk-state">
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}
