import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { changeType, toDraft, toInput } from "./drafts";
import { describeLaundry } from "./format";
import {
  clothingItemSchema,
  itemIdsSchema,
  type ClothingItemInput,
} from "./schemas";
import { COLOURS, type ClothingItem } from "./types";

const id = "3f2b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f";
const polo: ClothingItemInput = {
  id,
  name: "Knit polo",
  brand: "Uniqlo",
  type: "top",
  kind: "polo",
  colour: "cream",
  pattern: "solid",
  sleeve: "short",
  length: null,
  fit: "relaxed",
  material: "cotton",
  size: "M",
};
const errorOf = (input: unknown) =>
  clothingItemSchema.safeParse(input).error?.issues[0].message;

describe("clothingItemSchema", () => {
  it("accepts a complete piece", () => {
    expect(clothingItemSchema.parse(polo)).toEqual(polo);
  });

  it("names a piece after its colour and kind when the name is empty", () => {
    expect(clothingItemSchema.parse({ ...polo, name: "  " }).name).toBe(
      "cream polo",
    );
  });

  it("saves an empty brand as none", () => {
    expect(clothingItemSchema.parse({ ...polo, brand: " " }).brand).toBeNull();
  });

  it("refuses a choice that belongs to another type", () => {
    expect(errorOf({ ...polo, fit: "bootcut" })).toBe(
      "this fit doesn't fit a polo",
    );
    expect(errorOf({ ...polo, length: "full" })).toBe(
      "this length doesn't fit a polo",
    );
    expect(errorOf({ ...polo, kind: "jeans" })).toBe("pick a kind");
  });

  it("refuses an unknown colour or type", () => {
    expect(errorOf({ ...polo, colour: "mauve" })).toBeDefined();
    expect(errorOf({ ...polo, type: "dress" })).toBeDefined();
  });
});

it("itemIdsSchema needs at least one real id", () => {
  expect(itemIdsSchema.safeParse([id]).success).toBe(true);
  expect(itemIdsSchema.safeParse([]).success).toBe(false);
  expect(itemIdsSchema.safeParse(["1"]).success).toBe(false);
});

describe("changeType", () => {
  const draft = toDraft({ ...polo, awaySince: null } as ClothingItem);

  it("keeps what the new type also has and clears the rest", () => {
    expect(changeType(draft, "layer")).toEqual({
      ...draft,
      type: "layer",
      kind: null,
      sleeve: null,
    });
  });

  it("leaves nothing the new type would refuse", () => {
    const shoes = { ...changeType(draft, "shoes"), kind: "loafers" };
    expect(shoes).toMatchObject({ fit: null, material: null, size: null });
    expect(clothingItemSchema.safeParse(toInput(id, shoes)).success).toBe(true);
  });
});

it("toInput waits for a kind and a colour", () => {
  const draft = toDraft({ ...polo, awaySince: null } as ClothingItem);
  expect(toInput(id, draft)).toEqual(polo);
  expect(toInput(id, { ...draft, kind: null })).toBeNull();
  expect(toInput(id, { ...draft, colour: null })).toBeNull();
});

it("describeLaundry counts days in Manila", () => {
  // 23:30 on jan 1 in Manila
  const sent = "2027-01-01T15:30:00Z";
  const jan1 = Date.UTC(2027, 0, 1) / 86_400_000;
  expect(describeLaundry(sent, jan1)).toBe("in laundry, today");
  expect(describeLaundry(sent, jan1 + 1)).toBe("in laundry, 1 day");
  expect(describeLaundry(sent, jan1 + 9)).toBe("in laundry, 9 days");
});

it("every colour has its color in globals.css", () => {
  const css = readFileSync("app/globals.css", "utf8");
  const missing = COLOURS.filter(
    (colour) => !css.includes(`--cloth-${colour.replaceAll(" ", "-")}: #`),
  );
  expect(missing).toEqual([]);
});
