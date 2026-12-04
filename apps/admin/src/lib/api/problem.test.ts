import { describe, expect, it } from "vitest";
import { ApiError, describeError, parseProblem } from "./problem";

describe("problem+json", () => {
  it("parses an RFC 9457 body", () => {
    expect(parseProblem(409, { type: "urn:conflict", title: "Booking conflict", status: 409, code: "booking_version" })).toMatchObject({
      title: "Booking conflict",
      code: "booking_version",
    });
  });

  it("falls back for non-problem bodies", () => {
    expect(parseProblem(429, "<html>")).toEqual({ type: "about:blank", title: "Too many requests", status: 429 });
    expect(parseProblem(503, undefined).title).toBe("Backend error");
  });

  it("shows only the title and request id, never the detail", () => {
    const err = new ApiError({ type: "x", title: "Not found", status: 404, detail: "user +919876543210 missing" }, "req-1");
    expect(describeError(err)).toEqual({ message: "Not found", requestId: "req-1" });
    expect(describeError(new Error("db password=..."))).toEqual({ message: "Something went wrong", requestId: null });
  });
});
