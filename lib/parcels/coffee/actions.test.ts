import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordChange } from "@/lib/last-change/queries";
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
import type { NewBrewInput, UpdateBeanInput } from "./schemas";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/last-change/queries", () => ({ recordChange: vi.fn() }));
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

const bean: UpdateBeanInput = {
  id,
  name: "Kenya AA",
  roaster: "Yardstick",
  originType: "single-origin",
  roastProfile: "light",
};

describe.each([
  ["logBrew", () => logBrew(brew), vi.mocked(saveCoffeeLog)],
  ["updateBrew", () => updateBrew(brew), vi.mocked(updateCoffeeLog)],
  ["editBean", () => editBean(bean), vi.mocked(updateBean)],
  ["deleteBrew", () => deleteBrew(id), vi.mocked(deleteCoffeeLog)],
  ["removeBean", () => removeBean(id), vi.mocked(deleteBean)],
])("the last change date after %s", (name, run, query) => {
  beforeEach(() => {
    vi.mocked(revalidatePath).mockReset();
    vi.mocked(recordChange).mockReset();
    query.mockReset();
  });

  it("is recorded after the write, then everything is refreshed", async () => {
    // the deletes end in a redirect, which throws
    if (name === "deleteBrew" || name === "removeBean")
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
