import { describe, expect, it } from "vitest";
import { MODULE_ROUTES, type ModuleKey } from "@/lib/data/modules";
import { mockContact, mockModule } from "./modules";
import { formatAgo } from "@/lib/format";

describe("mock module data", () => {
  it("has data for every module", () => {
    for (const key of Object.keys(MODULE_ROUTES) as ModuleKey[]) expect(mockModule(key)).toBeTruthy();
  });

  it("never exposes full phone numbers in user rows", () => {
    for (const u of mockModule("users").rows) {
      expect(u.phoneMasked).toMatch(/•{5}/);
      expect(u.phoneMasked).not.toContain(mockContact(u.id).phone);
    }
  });

  it("keeps money in integer paise", () => {
    for (const b of mockModule("bookings").rows) expect(Number.isInteger(b.amountPaise)).toBe(true);
    for (const r of mockModule("payments").recon) expect(Number.isInteger(r.providerPaise)).toBe(true);
  });

  it("never bypasses 'asks me first'", () => {
    expect(mockModule("aiClone").askFirst.every((a) => a.bypassed === 0)).toBe(true);
  });

  it("uses reserved example domain for synthetic emails", () => {
    expect(mockContact("usr_abcd1234").email.endsWith("@example.invalid")).toBe(true);
  });
});

describe("formatAgo", () => {
  it("formats minutes, hours and days", () => {
    expect(formatAgo(5)).toBe("5 min ago");
    expect(formatAgo(180)).toBe("3 h ago");
    expect(formatAgo(2880)).toBe("2 d ago");
  });
});
