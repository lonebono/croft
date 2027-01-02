import { describe, expect, it } from "vitest";
import { describeToday, findOutfitOfTheDay, isWearable } from "./outfits";
import { AWAY, makeItem, makeOutfit } from "./test-clothes";

const top = makeItem("top", "top");
const otherTop = makeItem("other-top", "top");
const bottom = makeItem("bottom", "bottom");
const shoes = makeItem("shoes", "shoes");
const cap = makeItem("cap", "headwear");
const belt = makeItem("belt", "accessory");
const items = [top, otherTop, bottom, shoes, cap, belt];

const a = makeOutfit("a", ["shoes", "belt", "bottom", "top", "cap"]);
const b = makeOutfit("b", ["other-top", "bottom", "shoes"]);
const c = makeOutfit("c", ["top", "bottom", "shoes"]);

// 2027-01-03 00:00 in Manila
const midnight = new Date("2027-01-02T16:00:00Z");
const hours = (n: number) => new Date(midnight.getTime() + n * 3_600_000);
const vibeAt = (date: Date, clothes = items) =>
  findOutfitOfTheDay([a, b, c], clothes, date)?.vibe;
const sendAway = (...ids: string[]) =>
  items.map((item) => (ids.includes(item.id) ? { ...item, ...AWAY } : item));

describe("isWearable", () => {
  it.each([
    ["no top", [bottom, shoes]],
    ["no bottom", [top, shoes]],
    ["no shoes", [top, bottom]],
    ["two bottoms", [top, bottom, bottom, shoes]],
    ["a piece in the laundry", [{ ...top, ...AWAY }, bottom, shoes]],
    ["too many pieces", [top, top, bottom, shoes, cap, belt, belt, belt]],
  ])("refuses %s", (_name, pieces) => {
    expect(isWearable(pieces)).toBe(false);
  });
});

describe("findOutfitOfTheDay", () => {
  it("stays the same all day and changes at midnight in Manila", () => {
    expect(vibeAt(hours(23.9))).toBe(vibeAt(midnight));
    expect(vibeAt(hours(-0.1))).not.toBe(vibeAt(midnight));
  });

  it("shows every outfit before any repeats", () => {
    const days = [0, 24, 48].map((n) => vibeAt(hours(n)));
    expect(new Set(days).size).toBe(3);
  });

  it("lists the pieces head to toe", () => {
    const pieces = findOutfitOfTheDay([a], items, midnight)?.pieces;
    expect(pieces?.map((piece) => piece.id)).toEqual([
      "cap",
      "top",
      "belt",
      "bottom",
      "shoes",
    ]);
  });

  it("never shows an outfit with a piece in the laundry", () => {
    for (const n of [0, 24, 48])
      expect(vibeAt(hours(n), sendAway("top"))).toBe("vibe b");
    expect(vibeAt(midnight, sendAway("shoes"))).toBeUndefined();
  });

  it("keeps today's outfit when a piece it doesn't use is sent away", () => {
    // the day that shows b: only a and c lose a piece
    const day = [0, 24, 48].map(hours).find((d) => vibeAt(d) === "vibe b");
    expect(vibeAt(day!, sendAway("cap", "top"))).toBe("vibe b");
  });

  it("skips an outfit with a deleted piece", () => {
    const left = items.filter((item) => item.id !== "other-top");
    for (const n of [0, 24, 48])
      expect(vibeAt(hours(n), left)).not.toBe("vibe b");
    expect(findOutfitOfTheDay([b], left, midnight)).toBeNull();
  });
});

describe("describeToday", () => {
  const needsIdeas = (...args: Parameters<typeof describeToday>) =>
    describeToday(...args).needsIdeas;
  const DAY = 24;

  it("asks for ideas when there are none, or none can be worn", () => {
    expect(describeToday([], items, midnight)).toEqual({
      outfit: null,
      hasIdeas: false,
      needsIdeas: true,
    });
    expect(needsIdeas([a], sendAway("cap"), midnight)).toBe(true);
    expect(needsIdeas([a, b], sendAway("cap"), midnight)).toBe(false);
  });

  it("asks again once the ideas are over 7 days old", () => {
    const fresh = makeOutfit("fresh", a.itemIds, {
      createdAt: midnight.toISOString(),
    });
    expect(needsIdeas([fresh], items, hours(7 * DAY))).toBe(false);
    expect(needsIdeas([fresh], items, hours(7 * DAY + 1))).toBe(true);
  });

  it("doesn't ask when the clothes at home can't make an outfit", () => {
    expect(describeToday([a], sendAway("shoes"), midnight)).toEqual({
      outfit: null,
      hasIdeas: true,
      needsIdeas: false,
    });
  });
});
