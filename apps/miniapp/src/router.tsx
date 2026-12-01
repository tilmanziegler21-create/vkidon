import { createBrowserRouter, type RouteObject } from "react-router";
import { ShellLayout } from "./layout/ShellLayout";
import { CartPage } from "./pages/CartPage";
import { CatalogPage } from "./pages/CatalogPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { DesignPage } from "./pages/DesignPage";
import { HomePage } from "./pages/HomePage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { OrdersPage } from "./pages/OrdersPage";
import { BundlesPage } from "./pages/BundlesPage";
import { ProductPage } from "./pages/ProductPage";
import { ProfilePage } from "./pages/ProfilePage";
import { TastePage } from "./pages/TastePage";

const routes: RouteObject[] = [
  { index: true, element: <HomePage /> },
  { path: "catalog", element: <CatalogPage /> },
  { path: "bundles", element: <BundlesPage /> },
  { path: "taste", element: <TastePage /> },
  { path: "product/:variantId", element: <ProductPage /> },
  { path: "cart", element: <CartPage /> },
  { path: "checkout", element: <CheckoutPage /> },
  { path: "orders", element: <OrdersPage /> },
  { path: "orders/:number", element: <OrderDetailPage /> },
  { path: "profile", element: <ProfilePage /> },
];

if (import.meta.env.DEV) {
  routes.push({ path: "design", element: <DesignPage /> });
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <ShellLayout />,
    children: routes,
  },
]);
