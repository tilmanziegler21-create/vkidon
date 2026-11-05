import type { ReactNode } from "react";

type AppShellProps = {
  header: ReactNode;
  nav: ReactNode;
  children: ReactNode;
};

export function AppShell({ header, nav, children }: AppShellProps) {
  return (
    <div className="vk-shell">
      {header}
      <main className="vk-shell-main">{children}</main>
      {nav}
    </div>
  );
}
