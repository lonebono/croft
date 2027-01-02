import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CoffeeLogReadError } from "@/lib/parcels/coffee/errors";
import { getCoffeeOfTheDay } from "@/lib/parcels/coffee/queries";
import { getClothingItems, getOutfits } from "@/lib/parcels/wardrobe/queries";
import { OutfitReadError } from "@/lib/parcels/wardrobe/errors";
import { HomePage } from "./page";

vi.mock("@/lib/parcels/coffee/queries", () => ({ getCoffeeOfTheDay: vi.fn() }));
vi.mock("@/lib/parcels/wardrobe/queries", () => ({
  getClothingItems: vi.fn(),
  getOutfits: vi.fn(),
}));

describe("HomePage", () => {
  beforeEach(() => {
    vi.mocked(getCoffeeOfTheDay).mockReset().mockResolvedValue(null);
    vi.mocked(getClothingItems).mockReset().mockResolvedValue([]);
    vi.mocked(getOutfits).mockReset().mockResolvedValue([]);
  });

  it("still shows every tile when the brew can't be read", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getCoffeeOfTheDay).mockRejectedValue(
      new CoffeeLogReadError("fetch failed"),
    );
    render(await HomePage());

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Calendar", "Finance", "Wardrobe", "Coffee"]);
    expect(screen.getByText("couldn't load this")).toBeVisible();
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("still shows the coffee when the outfits can't be read", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getOutfits).mockRejectedValue(new OutfitReadError("offline"));
    render(await HomePage());

    expect(screen.getByText("couldn't load this")).toBeVisible();
    expect(screen.getByText("nothing logged yet")).toBeVisible();
    log.mockRestore();
  });

  it("lets an unexpected error through", async () => {
    const bug = new TypeError("bug");
    vi.mocked(getCoffeeOfTheDay).mockRejectedValue(bug);
    await expect(HomePage()).rejects.toBe(bug);
  });
});
