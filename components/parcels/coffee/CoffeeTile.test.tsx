import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { CoffeeOfTheDay } from "@/lib/parcels/coffee/types";
import { CoffeeTile } from "./CoffeeTile";

const brew: CoffeeOfTheDay = {
  log: {
    kind: "brew",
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

const cup: CoffeeOfTheDay = {
  log: {
    kind: "cup",
    id: "log-2",
    brewedAt: "2025-12-27T10:00:00Z",
    shop: "Corner Cafe",
    drink: "spanish latte",
    price: 180,
    rating: 5,
    acidity: 2,
    sweetness: 5,
    body: 4,
    aroma: 4,
    fragrance: 3,
    aftertaste: 4,
    tagIds: [],
  },
  bean: null,
};

describe("CoffeeTile", () => {
  it("shows a cup's details, with the day but no time", () => {
    render(<CoffeeTile coffee={cup} />);
    const link = screen.getByRole("link", { name: /Corner Cafe/ });
    expect(link).toHaveAttribute("href", "/coffee/log-2");
    expect(link).toHaveTextContent(
      /^Corner Caferating5spanish lattedec 27, 2025P180$/,
    );
    expect(
      screen.getByRole("img", { name: /^acidity 2, sweetness 5/ }),
    ).toBeInTheDocument();
  });

  it("links the title to the parcel and the rest to the brew", () => {
    render(<CoffeeTile coffee={brew} />);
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
    render(<CoffeeTile coffee={brew} />);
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
    render(<CoffeeTile coffee={brew} />);
    const radar = screen.getByRole("img", {
      name: "acidity 5, sweetness 3, body 2, aroma 4, fragrance 3, aftertaste 1",
    });
    expect(radar.querySelectorAll("svg")).toHaveLength(6);
    expect(radar.querySelector("text")).toBeNull();
    expect(screen.queryByTestId("average-shape")).toBeNull();
  });

  it.each([
    [null, "nothing logged yet"],
    ["unavailable" as const, "couldn't load this"],
  ])("keeps the title link without a brew (%s)", (value, message) => {
    render(<CoffeeTile coffee={value} />);
    expect(screen.getByText(message)).toBeVisible();
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Coffee" })).toBeVisible();
  });
});
