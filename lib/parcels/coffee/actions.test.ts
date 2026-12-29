import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordChange } from "@/lib/last-change/queries";
import {
  deleteCoffee,
  editBean,
  logCoffee,
  removeBean,
  updateCoffee,
} from "./actions";
import {
  BeanDeletedError,
  BeanInUseError,
  CoffeeLogWriteError,
} from "./errors";
import { manilaDay, shiftDay } from "./format";
import {
  deleteBean,
  deleteCoffeeLog,
  getCoffeeLog,
  saveCoffeeLog,
  updateBean,
  updateCoffeeLog,
} from "./queries";
import type { NewLogInput, UpdateBeanInput } from "./schemas";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/last-change/queries", () => ({ recordChange: vi.fn() }));
vi.mock("./queries", () => ({
  deleteBean: vi.fn(),
  deleteCoffeeLog: vi.fn(),
  getCoffeeLog: vi.fn(),
  saveCoffeeLog: vi.fn(),
  updateBean: vi.fn(),
  updateCoffeeLog: vi.fn(),
}));

const id = "9a1b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f";

// redirect() is the real one: it throws an error whose digest says where to go
const toCoffee = expect.objectContaining({
  digest: expect.stringMatching(/^NEXT_REDIRECT;replace;\/coffee;/),
});

describe.each([
  {
    name: "deleteCoffee",
    action: deleteCoffee,
    query: vi.mocked(deleteCoffeeLog),
    refusal: new CoffeeLogWriteError("fetch failed"),
  },
  {
    name: "removeBean",
    action: removeBean,
    query: vi.mocked(deleteBean),
    refusal: new BeanInUseError(),
  },
])("$name", ({ action, query, refusal }) => {
  beforeEach(() => {
    vi.mocked(revalidatePath).mockReset();
    query.mockReset();
  });

  it("deletes, then replaces the page with /coffee", async () => {
    await expect(action(id)).rejects.toEqual(toCoffee);
    expect(query).toHaveBeenCalledExactlyOnceWith(id);
  });

  it("rejects a malformed id without touching the database", async () => {
    expect(await action("not-a-uuid")).toMatchObject({ ok: false });
    expect(query).not.toHaveBeenCalled();
  });

  it("returns an expected failure as a message and stays on the page", async () => {
    query.mockRejectedValue(refusal);
    expect(await action(id)).toEqual({ ok: false, error: refusal.message });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("lets an unexpected error through", async () => {
    const bug = new TypeError("bug");
    query.mockRejectedValue(bug);
    await expect(action(id)).rejects.toBe(bug);
  });
});

const brew: NewLogInput = {
  kind: "brew",
  id,
  bean: { kind: "existing", id: "3f2b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f" },
  brewMethod: "espresso",
  brewTimeSeconds: null,
  doseG: 18,
  outputG: 36,
  rating: 3,
  acidity: 3,
  sweetness: 3,
  body: 3,
  aroma: 3,
  fragrance: 3,
  aftertaste: 3,
  tagNames: [],
};

const cup: NewLogInput = {
  kind: "cup",
  id,
  shop: "Corner Cafe",
  drink: "latte",
  price: 180,
  day: "2026-12-27",
  rating: 3,
  acidity: 3,
  sweetness: 3,
  body: 3,
  aroma: 3,
  fragrance: 3,
  aftertaste: 3,
  tagNames: ["nutty"],
};

const bean: UpdateBeanInput = {
  id,
  name: "Kenya AA",
  roaster: "Yardstick",
  originType: "single-origin",
  roastProfile: "light",
};

describe.each([
  ["logCoffee", () => logCoffee(brew), vi.mocked(saveCoffeeLog)],
  ["updateCoffee", () => updateCoffee(brew), vi.mocked(updateCoffeeLog)],
  ["editBean", () => editBean(bean), vi.mocked(updateBean)],
  ["deleteCoffee", () => deleteCoffee(id), vi.mocked(deleteCoffeeLog)],
  ["removeBean", () => removeBean(id), vi.mocked(deleteBean)],
])("the last change date after %s", (name, run, query) => {
  beforeEach(() => {
    vi.mocked(revalidatePath).mockReset();
    vi.mocked(recordChange).mockReset();
    query.mockReset();
  });

  it("is recorded after the write, then everything is refreshed", async () => {
    // the deletes end in a redirect, which throws
    if (name === "deleteCoffee" || name === "removeBean")
      await expect(run()).rejects.toEqual(toCoffee);
    else expect(await run()).toEqual({ ok: true, error: null });

    expect(recordChange).toHaveBeenCalledOnce();
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/", "layout");
    expect(query).toHaveBeenCalledBefore(vi.mocked(recordChange));
    expect(recordChange).toHaveBeenCalledBefore(vi.mocked(revalidatePath));
  });

  it("is not recorded when the write fails", async () => {
    query.mockRejectedValue(new CoffeeLogWriteError("fetch failed"));
    expect(await run()).toMatchObject({ ok: false });
    expect(recordChange).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("saving a brew whose bean was deleted", () => {
  it.each([
    [logCoffee, vi.mocked(saveCoffeeLog), "/coffee/new"],
    [updateCoffee, vi.mocked(updateCoffeeLog), `/coffee/${id}`],
  ])("says so and refreshes the picker", async (action, query, openPage) => {
    vi.mocked(revalidatePath).mockReset();
    query.mockRejectedValue(new BeanDeletedError());

    expect(await action(brew)).toEqual({
      ok: false,
      error: "this bean was deleted. pick another",
    });
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith(openPage);
  });
});

describe("a cup's date", () => {
  const save = vi.mocked(saveCoffeeLog);
  const update = vi.mocked(updateCoffeeLog);

  beforeEach(() => {
    save.mockReset();
    update.mockReset();
    vi.mocked(getCoffeeLog).mockReset();
  });

  it("is the chosen day at the current time", async () => {
    const now = new Date();
    const yesterday = shiftDay(manilaDay(now), -1);
    expect(await logCoffee({ ...cup, day: yesterday })).toMatchObject({
      ok: true,
    });

    const [log, tagNames] = save.mock.calls[0];
    const brewedAt = new Date(log.brewedAt!);
    expect(manilaDay(brewedAt)).toBe(yesterday);
    const agoMs = now.getTime() - brewedAt.getTime();
    expect(Math.abs(agoMs - 24 * 60 * 60 * 1000)).toBeLessThan(5000);
    expect(tagNames).toEqual(["nutty"]);
  });

  it("keeps the saved time when an edit moves the day", async () => {
    const saved = { brewedAt: "2026-12-27T10:15:00.000Z" };
    vi.mocked(getCoffeeLog).mockResolvedValue(saved as never);

    await updateCoffee(cup);
    await updateCoffee({ ...cup, day: "2026-12-20" });
    expect(update.mock.calls.map(([log]) => log.brewedAt)).toEqual([
      "2026-12-27T10:15:00.000Z",
      "2026-12-20T10:15:00.000Z",
    ]);
  });

  it("does not bring back a deleted cup", async () => {
    vi.mocked(getCoffeeLog).mockResolvedValue(null);
    expect(await updateCoffee(cup)).toMatchObject({ ok: false });
    expect(update).not.toHaveBeenCalled();
  });

  it("is left to the database for a brew", async () => {
    await logCoffee(brew);
    expect(save.mock.calls[0][0]).not.toHaveProperty("brewedAt");
  });
});
