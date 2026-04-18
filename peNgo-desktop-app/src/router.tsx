import { Outlet, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { Toaster } from "sonner";

import { useTheme } from "@/lib/theme-context";
import { CouponsPage } from "@/pages/coupons";
import { CustomersPage } from "@/pages/customers";
import { DashboardPage } from "@/pages/dashboard";
import { InventoryPage } from "@/pages/inventory";
import { KioskPage } from "@/pages/kiosk";
import { LoginPage } from "@/pages/login";
import { NotFoundPage } from "@/pages/not-found";
import { NotificationsPage } from "@/pages/notifications";
import { OrdersPage } from "@/pages/orders";
import { PaymentsPage } from "@/pages/payments";
import { ProductsPage } from "@/pages/products";
import { ReviewsPage } from "@/pages/reviews";
import { SecurityPage } from "@/pages/security";
import { SignupPage } from "@/pages/signup";
import { StorePage } from "@/pages/store";
import { VerificationPage } from "@/pages/verification";

function RootShell() {
  const { mode } = useTheme();
  return (
    <>
      <Outlet />
      <Toaster richColors position="top-right" theme={mode} />
    </>
  );
}

const rootRoute = createRootRoute({
  component: RootShell,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const signupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/signup",
  component: SignupPage,
});

const verificationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/verification",
  component: VerificationPage,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: DashboardPage,
});

const productsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/products",
  component: ProductsPage,
});

const ordersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/orders",
  component: OrdersPage,
});

const couponsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/coupons",
  component: CouponsPage,
});

const customersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/customers",
  component: CustomersPage,
});

const inventoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/inventory",
  component: InventoryPage,
});

const paymentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/payments",
  component: PaymentsPage,
});

const storeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/store",
  component: StorePage,
});

const securityRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/security",
  component: SecurityPage,
});

const reviewsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/reviews",
  component: ReviewsPage,
});

const notificationsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/notifications",
  component: NotificationsPage,
});

const kioskRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/kiosk",
  component: KioskPage,
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  signupRoute,
  indexRoute,
  verificationRoute,
  productsRoute,
  ordersRoute,
  couponsRoute,
  customersRoute,
  inventoryRoute,
  paymentsRoute,
  storeRoute,
  securityRoute,
  reviewsRoute,
  notificationsRoute,
  kioskRoute,
]);

export const router = createRouter({
  routeTree,
  defaultNotFoundComponent: NotFoundPage,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
