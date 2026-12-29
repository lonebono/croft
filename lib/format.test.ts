import { describe, expect, it } from "vitest";
import { formatDateTime, formatDay } from "./format";

describe("formatDateTime", () => {
  const now = new Date("2026-12-25T00:00:00Z");

  it("shows the Manila day and time, not the UTC ones", () => {
    expect(formatDateTime("2026-12-22T23:30:00Z", now)).toBe("dec 23, 07:30");
  });

  it("shows midnight as 00, not 24", () => {
    expect(formatDateTime("2026-12-22T16:00:00Z", now)).toBe("dec 23, 00:00");
  });

  it("adds the year for a date in another year", () => {
    expect(formatDateTime("2025-12-23T00:14:00Z", now)).toBe(
      "dec 23, 2025, 08:14",
    );
  });

  it("compares years in Manila time", () => {
    // already 2026 in Manila, still 2025 in UTC
    expect(formatDateTime("2025-12-31T16:30:00Z", now)).toBe("jan 1, 00:30");
  });
});

describe("formatDay", () => {
  const now = new Date("2026-12-25T00:00:00Z");

  it("shows the Manila day without a time", () => {
    expect(formatDay("2026-12-22T16:00:00Z", now)).toBe("dec 23");
    expect(formatDay("2026-12-22T15:59:59Z", now)).toBe("dec 22");
  });

  it("adds the year for a date in another year", () => {
    expect(formatDay("2025-12-23T00:14:00Z", now)).toBe("dec 23, 2025");
  });
});
