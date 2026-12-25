import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Bean, BeanAggregate } from "@/lib/parcels/coffee/types";
import { BeanList } from "./BeanList";

const brewed: Bean = {
  id: "bean-1",
  name: "Kenya AA",
  roaster: "Yardstick",
  originType: "single-origin",
  roastProfile: "light",
  createdAt: "2026-12-01T00:00:00Z",
};
const unbrewed: Bean = { ...brewed, id: "bean-2", name: "House Blend" };

const aggregate: BeanAggregate = {
  beanId: "bean-1",
  brewCount: 2,
  rating: 4.5,
  acidity: 3,
  sweetness: 3,
  body: 3,
  aroma: 3,
  fragrance: 3,
  aftertaste: 3,
};

describe("BeanList", () => {
  it("links each bean to its page", () => {
    render(<BeanList beans={[brewed]} aggregates={[]} />);
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/coffee/beans/bean-1",
    );
  });

  it("shows averages only for beans that have brews", () => {
    render(<BeanList beans={[brewed, unbrewed]} aggregates={[aggregate]} />);
    const [first, second] = screen.getAllByRole("listitem");

    expect(first).toHaveTextContent("2 brews · avg 4.5");
    expect(first).toHaveTextContent("Yardstick · light");

    expect(within(second).getByText("House Blend")).toBeInTheDocument();
    expect(within(second).getByText("no brews yet")).toBeInTheDocument();
  });
});
