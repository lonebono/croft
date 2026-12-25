import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { BeanAggregate } from "@/lib/parcels/coffee/types";
import { BrewComparison } from "./BrewComparison";

const scores = {
  acidity: 5,
  sweetness: 0,
  body: 0,
  aroma: 5,
  fragrance: 0,
  aftertaste: 0,
};
const aggregate: BeanAggregate = {
  ...scores,
  beanId: "bean-1",
  brewCount: 1,
  rating: 3,
};

const points = (testId: string) =>
  screen
    .getByTestId(testId)
    .getAttribute("points")!
    .split(" ")
    .map((point) => point.split(",").map(Number));

describe("BrewComparison", () => {
  it("draws the first axis up, the fourth down, and 0 at the center", () => {
    render(<BrewComparison scores={scores} rating={3} aggregate={aggregate} />);
    const [acidity, sweetness, , aroma] = points("brew-shape");
    expect(acidity).toEqual([148, 26]);
    expect(sweetness).toEqual([148, 102]);
    expect(aroma).toEqual([148, 178]);
  });

  it("puts both shapes in the same place for a bean's only brew", () => {
    render(<BrewComparison scores={scores} rating={3} aggregate={aggregate} />);
    expect(points("average-shape")).toEqual(points("brew-shape"));
    expect(screen.getByTestId("average-mark")).toHaveAttribute(
      "y1",
      screen.getByTestId("brew-mark").getAttribute("y1"),
    );
  });

  it("draws only the brew when the bean has no average", () => {
    render(<BrewComparison scores={scores} rating={3} aggregate={undefined} />);
    expect(screen.queryByTestId("average-shape")).toBeNull();
    expect(screen.queryByTestId("average-mark")).toBeNull();
    expect(screen.getByRole("img", { name: "rating 3" })).toBeVisible();
  });

  it("puts a cleared score at the center and drops a cleared rating", () => {
    render(
      <BrewComparison
        scores={{ ...scores, acidity: null }}
        rating={null}
        aggregate={aggregate}
      />,
    );
    expect(points("brew-shape")[0]).toEqual([148, 102]);
    expect(screen.queryByTestId("brew-mark")).toBeNull();
    expect(screen.getByRole("img", { name: "rating - / 3.0" })).toBeVisible();
  });
});
