import { describe, expect, it } from "vitest";
import { canApplyTransition, canTransition, stockEffect } from "../apps/api/src/orders/machine";

describe("order state machine", () => {
  it("follows the documented path and blocks skips", () => {
    expect(canTransition("CREATED", "CONFIRMED")).toBe(true);
    expect(canTransition("CONFIRMED", "READY")).toBe(true);
    expect(canTransition("READY", "COMPLETED")).toBe(true);
    expect(canTransition("CREATED", "COMPLETED")).toBe(false);
    expect(canTransition("COMPLETED", "CANCELLED")).toBe(false);
  });

  it("keeps customers, couriers and expiry on separate actions", () => {
    expect(canApplyTransition("customer", "CREATED", "CANCELLED")).toBe(true);
    expect(canApplyTransition("customer", "CREATED", "CONFIRMED")).toBe(false);
    expect(canApplyTransition("courier", "READY", "COMPLETED")).toBe(true);
    expect(canApplyTransition("courier", "CREATED", "CONFIRMED")).toBe(false);
    expect(canApplyTransition("city_manager", "CREATED", "EXPIRED")).toBe(false);
    expect(canApplyTransition("admin", "CONFIRMED", "READY")).toBe(true);
  });

  it("releases a reserve on cancel and consumes it only when completed", () => {
    expect(stockEffect("CREATED", "CANCELLED")).toBe("release");
    expect(stockEffect("CONFIRMED", "READY")).toBe("none");
    expect(stockEffect("READY", "COMPLETED")).toBe("consume");
    expect(stockEffect("READY", "FAILED")).toBe("release");
  });
});
