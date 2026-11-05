import type { ElementType, ReactNode } from "react";

export type BottomNavItem = {
  id: string;
  to: string;
  label: string;
  icon: ReactNode;
  active: boolean;
  badge?: number;
};

type BottomNavigationProps = {
  items: BottomNavItem[];
  linkComponent?: ElementType;
  label: string;
};

export function BottomNavigation({ items, linkComponent, label }: BottomNavigationProps) {
  const LinkComponent = linkComponent ?? "a";
  return (
    <nav className="vk-nav" aria-label={label}>
      {items.map((item) => (
        <LinkComponent
          key={item.id}
          to={item.to}
          href={item.to}
          className="vk-nav-item"
          aria-current={item.active ? "page" : undefined}
        >
          <span className="vk-nav-icon">{item.icon}</span>
          <span className="vk-nav-label">{item.label}</span>
          {item.badge && item.badge > 0 ? <span className="vk-nav-badge">{item.badge}</span> : null}
        </LinkComponent>
      ))}
    </nav>
  );
}
