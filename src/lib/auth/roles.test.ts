import { describe, expect, it } from "vitest";
import { isRole } from "./roles";

describe("role validation", () => {
  it("allows valid employee roles", () => {
    expect(isRole("manager")).toBe(true);
    expect(isRole("receptionist")).toBe(true);
    expect(isRole("waiter")).toBe(true);
    expect(isRole("chef")).toBe(true);
  });

  it("rejects unknown roles", () => {
    expect(isRole("customer")).toBe(false);
  });
});
