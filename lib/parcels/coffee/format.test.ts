import { describe, expect, it } from "vitest";
import { formatPrice, pickTags } from "./format";

describe("formatPrice", () => {
  it("shows centavos only when there are some", () => {
    expect(formatPrice(180)).toBe("P180");
    expect(formatPrice(180.5)).toBe("P180.50");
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
