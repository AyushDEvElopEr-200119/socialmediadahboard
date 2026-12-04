import { describe, expect, it } from "vitest";
import { maskAadhaarLast4, maskEmail, maskPhone } from "./mask";

describe("masking", () => {
  it("masks Indian phone numbers to the last three digits", () => {
    expect(maskPhone("+919876543210")).toBe("+91 ••••• ••210");
    expect(maskPhone("9876543210")).toBe("••••• ••210");
    expect(maskPhone("12")).toBe("••••");
  });

  it("never leaks more than the first characters of an email", () => {
    const masked = maskEmail("aanya.sharma@example.com");
    expect(masked).toBe("a•••••@e••••••.com");
    expect(masked).not.toContain("sharma");
    expect(maskEmail("bad")).toBe("••••••");
  });

  it("shows only the last four Aadhaar digits", () => {
    expect(maskAadhaarLast4("1234")).toBe("XXXX XXXX 1234");
  });
});
