import { describe, expect, it } from "vitest";
import { formatCompact, formatDelta, formatDuration, formatPaise, formatPaiseCompact } from "./format";

describe("format", () => {
  it("formats integer paise as rupees", () => {
    expect(formatPaise(42)).toBe("₹0.42");
    expect(formatPaise(129_900)).toBe("₹1,299.00");
    expect(formatPaise(BigInt(10_000_000))).toContain("1,00,000");
  });

  it("refuses non-integer money", () => {
    expect(() => formatPaise(12.5)).toThrow();
  });

  it("uses Indian grouping and compact notation", () => {
    expect(formatCompact(9_999)).toBe("9,999");
    expect(formatCompact(182_400)).toBe("1.8L");
  });

  it("signs deltas", () => {
    expect(formatDelta(110, 100)).toBe("+10.0%");
    expect(formatDelta(90, 100)).toBe("−10.0%");
    expect(formatDelta(1, 0)).toBe("n/a");
  });

  it("formats durations", () => {
    expect(formatDuration(250)).toBe("250 ms");
    expect(formatDuration(4600)).toBe("4.6 s");
    expect(formatDuration(38 * 60_000)).toBe("38 min");
  });
});

describe("formatPaiseCompact", () => {
  it("uses lakh and crore", () => {
    expect(formatPaiseCompact(3_54_20_600_00)).toBe("₹3.5Cr");
    expect(formatPaiseCompact(12_00_000_00)).toBe("₹12L");
  });
});
