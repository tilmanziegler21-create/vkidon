import { createContext, useContext } from "react";

type ShellActions = {
  openCity: () => void;
  openLanguage: () => void;
};

const ShellActionsContext = createContext<ShellActions | null>(null);

export const ShellActionsProvider = ShellActionsContext.Provider;

export function useShellActions(): ShellActions {
  const value = useContext(ShellActionsContext);
  if (!value) throw new Error("Shell actions are unavailable");
  return value;
}
