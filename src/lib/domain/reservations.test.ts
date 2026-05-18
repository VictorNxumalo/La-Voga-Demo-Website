import { describe, expect, it } from "vitest";
import { overlaps } from "./reservations";

describe("reservation overlap", () => {
  it("detects conflicting windows", () => {
    const a = {
      start: new Date("2026-01-10T18:00:00.000Z"),
      end: new Date("2026-01-10T19:00:00.000Z")
    };
    const b = {
      start: new Date("2026-01-10T18:30:00.000Z"),
      end: new Date("2026-01-10T19:30:00.000Z")
    };
    expect(overlaps(a, b)).toBe(true);
  });

  it("allows back-to-back windows", () => {
    const a = {
      start: new Date("2026-01-10T18:00:00.000Z"),
      end: new Date("2026-01-10T19:00:00.000Z")
    };
    const b = {
      start: new Date("2026-01-10T19:00:00.000Z"),
      end: new Date("2026-01-10T20:00:00.000Z")
    };
    expect(overlaps(a, b)).toBe(false);
  });
});
