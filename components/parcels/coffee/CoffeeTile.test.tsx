import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { BrewOfTheDay } from "@/lib/parcels/coffee/types";
import { CoffeeTile } from "./CoffeeTile";

const brew: BrewOfTheDay = {
  log: {
    id: "log-1",
    beanId: "bean-1",
    brewedAt: "2025-12-23T00:14:00Z",
    brewMethod: "pourover",
    brewTimeSeconds: 180,
    doseG: 18,
    outputG: 36,
    ratio: 2,
    rating: 4,
    acidity: 5,
    sweetness: 3,
    body: 2,
    aroma: 4,
    fragrance: 3,
    aftertaste: 1,
    tagIds: [],
  },
  bean: {
    id: "bean-1",
    name: "Kenya AA",
    roaster: "Yardstick",
    originType: "single-origin",
    roastProfile: "light",
    createdAt: "2025-12-01T00:00:00Z",
  },
};

describe("CoffeeTile", () => {
  it("links the title to the parcel and the rest to the brew", () => {
    render(<CoffeeTile brew={brew} />);
    expect(screen.getByRole("link", { name: "Coffee" })).toHaveAttribute(
      "href",
      "/coffee",
    );
    expect(screen.getByRole("link", { name: /Kenya AA/ })).toHaveAttribute(
      "href",
      "/coffee/log-1",
    );
  });

  it("shows the brew's details", () => {
    render(<CoffeeTile brew={brew} />);
    const link = screen.getByRole("link", { name: /Kenya AA/ });
    for (const text of [
      "rating4",
      "light · single-origin",
      "18g / 36g",
      "1:2.0",
      "dec 23, 2025, 08:14",
    ])
      expect(link).toHaveTextContent(text);
  });

  it("draws the radar with icons, and names the scores for screen readers", () => {
    render(<CoffeeTile brew={brew} />);
    const radar = screen.getByRole("img", {
      name: "acidity 5, sweetness 3, body 2, aroma 4, fragrance 3, aftertaste 1",
    });
    expect(radar.querySelectorAll("svg")).toHaveLength(6);
    expect(radar.querySelector("text")).toBeNull();
    expect(screen.queryByTestId("average-shape")).toBeNull();
  });

  it.each([
    [null, "no brews yet"],
    ["unavailable" as const, "couldn't load the brew"],
  ])("keeps the title link without a brew (%s)", (value, message) => {
    render(<CoffeeTile brew={value} />);
    expect(screen.getByText(message)).toBeVisible();
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Coffee" })).toBeVisible();
  });
});
