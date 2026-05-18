import { describe, expect, it } from "vitest";
import { calculateSubtotal, calculateTotal } from "./billing";

describe("order to bill flow", () => {
  it("calculates subtotal from meal items", () => {
    const subtotal = calculateSubtotal([
      { quantity: 2, unitPrice: 12.5 },
      { quantity: 1, unitPrice: 8.0 }
    ]);
    expect(subtotal).toBe(33);
  });

  it("applies tax and discount safely", () => {
    const total = calculateTotal(100, 15, 10);
    expect(total).toBe(105);
  });
});
