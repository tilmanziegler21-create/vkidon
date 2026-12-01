import { cartCount } from "@vkidon/domain";
import { BottomNavigation } from "@vkidon/ui";
import { House, Layers, ShoppingBag, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { usePreferences } from "../preferences";

const iconProps = { strokeWidth: 1.75, size: 22 };

export function TabBar() {
  const { t } = useTranslation();
  const location = useLocation();
  const cityId = usePreferences((state) => state.cityId);
  const count = usePreferences((state) => cartCount(state.carts[cityId]));
  const current = location.pathname;

  const items = [
    { id: "home", to: "/", label: t("nav.home"), icon: <House {...iconProps} />, active: current === "/" },
    {
      id: "bundles",
      to: "/bundles",
      label: t("nav.bundles"),
      icon: <Layers {...iconProps} />,
      active: current.startsWith("/bundles"),
    },
    {
      id: "cart",
      to: "/cart",
      label: t("nav.cart"),
      icon: <ShoppingBag {...iconProps} />,
      active: current.startsWith("/cart"),
      badge: count,
    },
    {
      id: "profile",
      to: "/profile",
      label: t("nav.profile"),
      icon: <UserRound {...iconProps} />,
      active: current.startsWith("/profile"),
    },
  ];

  return <BottomNavigation label={t("nav.label")} items={items} linkComponent={Link} />;
}
