import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CoffeeLogReadError } from "@/lib/parcels/coffee/errors";
import { getBrewOfTheDay } from "@/lib/parcels/coffee/queries";
import { HomePage } from "./page";

vi.mock("@/lib/parcels/coffee/queries", () => ({ getBrewOfTheDay: vi.fn() }));

describe("HomePage", () => {
  beforeEach(() => {
    vi.mocked(getBrewOfTheDay).mockReset();
  });

  it("still shows every tile when the brew can't be read", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getBrewOfTheDay).mockRejectedValue(
      new CoffeeLogReadError("fetch failed"),
    );
    render(await HomePage());

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Calendar", "Finance", "Wardrobe", "Coffee"]);
    expect(screen.getByText("couldn't load the brew")).toBeVisible();
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("lets an unexpected error through", async () => {
    const bug = new TypeError("bug");
    vi.mocked(getBrewOfTheDay).mockRejectedValue(bug);
    await expect(HomePage()).rejects.toBe(bug);
  });
});
