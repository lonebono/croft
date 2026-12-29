import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newLogSchema, type NewLogInput, updateBeanSchema } from "./schemas";

const valid: NewLogInput = {
  kind: "brew",
  id: "8d3c1f52-0b7e-4c39-a6d4-5e9f7a2b1c80",
  bean: { kind: "existing", id: "3f2b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f" },
  brewMethod: "pourover",
  brewTimeSeconds: 180,
  doseG: 15,
  outputG: 250,
  rating: 4,
  acidity: 3,
  sweetness: 4,
  body: 2,
  aroma: 5,
  fragrance: 4,
  aftertaste: 3,
  tagNames: [],
};

const errorFor = (input: unknown) => {
  const result = newLogSchema.safeParse(input);
  return result.success ? null : result.error.issues[0].message;
};

describe("newLogSchema", () => {
  it("accepts a brew with an existing bean", () => {
    expect(newLogSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts a brew with a new bean and trims its fields", () => {
    const result = newLogSchema.parse({
      ...valid,
      bean: {
        kind: "new",
        name: "  Kenya AA ",
        roaster: " Yardstick",
        originType: "single-origin",
        roastProfile: "light",
      },
    });
    expect(result).toHaveProperty("bean", {
      kind: "new",
      name: "Kenya AA",
      roaster: "Yardstick",
      originType: "single-origin",
      roastProfile: "light",
    });
  });

  it("accepts a null brew time", () => {
    expect(errorFor({ ...valid, brewTimeSeconds: null })).toBeNull();
  });

  it.each([0, 6, 2.5])("rejects rating %s", (rating) => {
    expect(errorFor({ ...valid, rating })).toMatch(/rating/);
  });

  it("rejects a zero dose", () => {
    expect(errorFor({ ...valid, doseG: 0 })).toBe("dose must be more than 0");
  });

  it("rejects an output that overflows numeric(5,2)", () => {
    expect(errorFor({ ...valid, outputG: 1000 })).toBe(
      "output must be under 1000 g",
    );
  });

  it("rejects a non-integer brew time", () => {
    expect(errorFor({ ...valid, brewTimeSeconds: 12.5 })).toBe(
      "brew time must be whole seconds",
    );
  });

  it("rejects a whitespace-only new bean name", () => {
    expect(
      errorFor({
        ...valid,
        bean: {
          kind: "new",
          name: "   ",
          roaster: "Yardstick",
          originType: "blend",
          roastProfile: "dark",
        },
      }),
    ).toBe("bean name is required");
  });

  it("rejects an unknown brew method", () => {
    expect(errorFor({ ...valid, brewMethod: "siphon" })).not.toBeNull();
  });

  it("rejects an existing bean with a malformed id", () => {
    expect(
      errorFor({ ...valid, bean: { kind: "existing", id: "not-a-uuid" } }),
    ).toBe("invalid bean");
  });

  it("rejects a malformed log id", () => {
    expect(errorFor({ ...valid, id: "1" })).toBe("invalid log id");
  });

  it("rejects a missing field, as a raw POST might send", () => {
    const withoutRating: Partial<NewLogInput> = { ...valid };
    delete withoutRating.rating;
    expect(errorFor(withoutRating)).not.toBeNull();
  });

  it("trims, lowercases and dedupes tags", () => {
    const result = newLogSchema.parse({
      ...valid,
      tagNames: ["Fruity", " fruity ", "floral"],
    });
    expect(result.tagNames).toEqual(["fruity", "floral"]);
  });

  it("rejects an empty tag", () => {
    expect(errorFor({ ...valid, tagNames: ["  "] })).not.toBeNull();
  });
});

describe("newLogSchema for a cup", () => {
  const cup = {
    kind: "cup",
    id: valid.id,
    shop: " Corner Cafe ",
    drink: " Spanish Latte",
    price: 180,
    day: "2026-12-29",
    rating: 5,
    acidity: 2,
    sweetness: 5,
    body: 4,
    aroma: 4,
    fragrance: 3,
    aftertaste: 4,
    tagNames: [],
  };

  beforeEach(() => {
    // the first second of dec 29 in Manila
    vi.useFakeTimers({ now: new Date("2026-12-28T16:00:00Z") });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("trims both names, keeps the shop's capitals and lowercases the drink", () => {
    expect(newLogSchema.parse(cup)).toMatchObject({
      shop: "Corner Cafe",
      drink: "spanish latte",
    });
  });

  it("accepts no price, and a free cup", () => {
    expect(errorFor({ ...cup, price: null })).toBeNull();
    expect(errorFor({ ...cup, price: 0 })).toBeNull();
  });

  it("allows today in Manila, but not tomorrow", () => {
    expect(errorFor(cup)).toBeNull();
    expect(errorFor({ ...cup, day: "2026-12-30" })).toBe(
      "day can't be in the future",
    );
    vi.setSystemTime(new Date("2026-12-28T15:59:59Z"));
    expect(errorFor(cup)).toBe("day can't be in the future");
  });

  it.each([
    [{ shop: "  " }, "shop is required"],
    [{ drink: "" }, "drink is required"],
    [{ price: -1 }, "price can't be negative"],
    [{ price: NaN }, "price must be a number"],
    [{ price: 1_000_000 }, "price must be under a million"],
    [{ day: "2026-02-30" }, "invalid day"],
    [{ rating: 6 }, "rating must be 1-5"],
  ])("rejects %o", (change, message) => {
    expect(errorFor({ ...cup, ...change })).toBe(message);
  });

  it("rejects a missing score and an unknown kind", () => {
    expect(errorFor({ ...cup, aroma: undefined })).not.toBeNull();
    expect(errorFor({ ...cup, kind: "tea" })).not.toBeNull();
  });

  it("drops a bean sent along with a cup", () => {
    expect(newLogSchema.parse({ ...cup, bean: valid })).not.toHaveProperty(
      "bean",
    );
  });
});

describe("updateBeanSchema", () => {
  const bean = {
    id: "3f2b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f",
    name: " Kenya AA ",
    roaster: "Yardstick",
    originType: "single-origin",
    roastProfile: "light",
  };

  it("trims the name", () => {
    expect(updateBeanSchema.parse(bean).name).toBe("Kenya AA");
  });

  it.each([{ name: "  " }, { roaster: "" }, { id: "nope" }])(
    "rejects %o",
    (change) => {
      expect(updateBeanSchema.safeParse({ ...bean, ...change }).success).toBe(
        false,
      );
    },
  );
});
