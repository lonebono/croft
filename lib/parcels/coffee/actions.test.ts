import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteBrew,
  editBean,
  logBrew,
  removeBean,
  updateBrew,
} from "./actions";
import {
  BeanDeletedError,
  BeanInUseError,
  CoffeeLogWriteError,
} from "./errors";
import {
  deleteBean,
  deleteCoffeeLog,
  saveCoffeeLog,
  updateBean,
  updateCoffeeLog,
} from "./queries";
import type { NewBrewInput } from "./schemas";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("./queries", () => ({
  deleteBean: vi.fn(),
  deleteCoffeeLog: vi.fn(),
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
    name: "deleteBrew",
    action: deleteBrew,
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

  it("deletes, refreshes the list, then replaces the page with /coffee", async () => {
    await expect(action(id)).rejects.toEqual(toCoffee);
    expect(query).toHaveBeenCalledExactlyOnceWith(id);
    expect(revalidatePath).toHaveBeenCalledWith("/coffee");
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

const brew: NewBrewInput = {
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

describe("refreshing the dashboard", () => {
  beforeEach(() => {
    vi.mocked(revalidatePath).mockReset();
    for (const query of [
      saveCoffeeLog,
      updateCoffeeLog,
      updateBean,
      deleteCoffeeLog,
    ])
      vi.mocked(query).mockReset();
  });

  it.each([
    ["logBrew", () => logBrew(brew)],
    ["updateBrew", () => updateBrew(brew)],
    [
      "editBean",
      () =>
        editBean({
          id,
          name: "Kenya AA",
          roaster: "Yardstick",
          originType: "single-origin",
          roastProfile: "light",
        }),
    ],
  ])("%s refreshes it", async (_name, save) => {
    expect(await save()).toEqual({ ok: true, error: null });
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("deleteBrew refreshes it", async () => {
    await expect(deleteBrew(id)).rejects.toEqual(toCoffee);
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });
});

describe("saving a brew whose bean was deleted", () => {
  it.each([
    [logBrew, vi.mocked(saveCoffeeLog), "/coffee/new"],
    [updateBrew, vi.mocked(updateCoffeeLog), `/coffee/${id}`],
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
