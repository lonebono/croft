import { describe, expect, it } from "vitest";
import { formatBrewedAt, pickTags } from "./format";

describe("formatBrewedAt", () => {
  const now = new Date("2026-12-25T00:00:00Z");

  it("shows the Manila day and time, not the UTC ones", () => {
    expect(formatBrewedAt("2026-12-22T23:30:00Z", now)).toBe("dec 23, 07:30");
  });

  it("shows midnight as 00, not 24", () => {
    expect(formatBrewedAt("2026-12-22T16:00:00Z", now)).toBe("dec 23, 00:00");
  });

  it("adds the year for a brew from another year", () => {
    expect(formatBrewedAt("2025-12-23T00:14:00Z", now)).toBe(
      "dec 23, 2025, 08:14",
    );
  });

  it("compares years in Manila time", () => {
    // already 2026 in Manila, still 2025 in UTC
    expect(formatBrewedAt("2025-12-31T16:30:00Z", now)).toBe("jan 1, 00:30");
  });
});

describe("pickTags", () => {
  const names = ["nutty", "fruity", "floral", "citrus", "berry"];
  const idStartingAt = (n: number) => `0000000${n}-7d4a-4e6b-9c0d-1a2b3c4d5e6f`;

  it("returns nothing for a brew without tags", () => {
    expect(pickTags(idStartingAt(1), [], 3)).toEqual({
      shown: [],
      hiddenCount: 0,
    });
  });

  it("shows every tag when they fit", () => {
    expect(pickTags(idStartingAt(1), ["c", "a", "b"], 3)).toEqual({
      shown: ["a", "b", "c"],
      hiddenCount: 0,
    });
  });

  it("shows three different tags and counts the rest", () => {
    // starts at the last tag, so the pick has to wrap around
    const { shown, hiddenCount } = pickTags(idStartingAt(4), names, 3);
    expect(shown).toEqual(["berry", "citrus", "nutty"]);
    expect(hiddenCount).toBe(2);
  });

  it("picks the same tags for a brew whatever order they arrive in", () => {
    expect(pickTags(idStartingAt(2), [...names].reverse(), 3)).toEqual(
      pickTags(idStartingAt(2), names, 3),
    );
  });

  it("varies the pick between brews", () => {
    expect(pickTags(idStartingAt(0), names, 3).shown).not.toEqual(
      pickTags(idStartingAt(1), names, 3).shown,
    );
  });
});
