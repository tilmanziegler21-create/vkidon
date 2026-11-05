import type { ReactNode } from "react";

type AppHeaderProps = {
  logo: ReactNode;
  title: string;
  subtitle: ReactNode;
  actions: ReactNode;
};

export function AppHeader({ logo, title, subtitle, actions }: AppHeaderProps) {
  return (
    <header className="vk-header">
      <div className="vk-header-brand">
        {logo}
        <div className="vk-header-copy">
          <p className="vk-wordmark">{title}</p>
          {subtitle}
        </div>
      </div>
      <div className="vk-header-actions">{actions}</div>
    </header>
  );
}
