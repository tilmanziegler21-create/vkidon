export const ORDER_STATUSES = [
  "CREATED",
  "CONFIRMED",
  "READY",
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
  "FAILED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ROLES = ["customer", "courier", "city_manager", "admin", "superadmin"] as const;
export type Role = (typeof ROLES)[number];

const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  CREATED: ["CONFIRMED", "CANCELLED", "EXPIRED", "FAILED"],
  CONFIRMED: ["READY", "CANCELLED", "FAILED"],
  READY: ["COMPLETED", "CANCELLED", "FAILED"],
  COMPLETED: [],
  CANCELLED: [],
  EXPIRED: [],
  FAILED: [],
};

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return NEXT[from].includes(to);
}

export function canApplyTransition(role: Role, from: OrderStatus, to: OrderStatus): boolean {
  if (!canTransition(from, to) || to === "EXPIRED") return false;
  if (role === "customer") return from === "CREATED" && to === "CANCELLED";
  if (role === "courier") return from === "READY" && to === "COMPLETED";
  return role === "city_manager" || role === "admin" || role === "superadmin";
}

export function stockEffect(from: OrderStatus, to: OrderStatus): "release" | "consume" | "none" {
  const holding = from === "CREATED" || from === "CONFIRMED" || from === "READY";
  if (!holding) return "none";
  if (to === "CANCELLED" || to === "EXPIRED" || to === "FAILED") return "release";
  if (to === "COMPLETED") return "consume";
  return "none";
}

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}
