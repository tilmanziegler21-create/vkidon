import { createHash } from "node:crypto";

export type OrderRequest = {
  cityId: string;
  fulfillment: string;
  lines: Array<{ variantId: string; qty: number }>;
};

export function requestHash(input: OrderRequest): string {
  const lines = [...input.lines].sort((left, right) => left.variantId.localeCompare(right.variantId));
  return createHash("sha256")
    .update(JSON.stringify({ cityId: input.cityId, fulfillment: input.fulfillment, lines }))
    .digest("hex");
}
