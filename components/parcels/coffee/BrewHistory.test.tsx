import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Bean, CoffeeLog } from "@/lib/parcels/coffee/types";
import { BrewHistory } from "./BrewHistory";

const bean: Bean = {
  id: "bean-1",
  name: "Kenya AA",
  roaster: "Yardstick",
  originType: "single-origin",
  roastProfile: "light",
  createdAt: "2026-12-01T00:00:00Z",
};

const log: CoffeeLog = {
  id: "3f2b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f",
  beanId: "bean-1",
  brewedAt: "2026-12-23T00:14:00Z",
  brewMethod: "pourover",
  brewTimeSeconds: null,
  doseG: 15,
  outputG: 250,
  ratio: 16.67,
  rating: 4,
  acidity: 3,
  sweetness: 3,
  body: 3,
  aroma: 3,
  fragrance: 3,
  aftertaste: 3,
  tagIds: [],
};

const tags = ["a", "b", "c", "d"].map((name) => ({ id: `tag-${name}`, name }));

describe("BrewHistory", () => {
  it("shows a brew with its bean name, measurements and rating", () => {
    render(
      <BrewHistory logs={[log]} hasMore={false} beans={[bean]} tags={[]} />,
    );
    expect(screen.getByText("Kenya AA")).toBeInTheDocument();
    const row = screen.getByRole("listitem");
    expect(row).toHaveTextContent("pourover · 4/5");
    expect(row).toHaveTextContent("15g / 250g · 1:16.7");
    expect(screen.queryByText(/showing the latest/)).not.toBeInTheDocument();
  });

  it("links each brew to its page", () => {
    render(
      <BrewHistory logs={[log]} hasMore={false} beans={[bean]} tags={[]} />,
    );
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      `/coffee/${log.id}`,
    );
  });

  it("counts the tags it leaves out", () => {
    render(
      <BrewHistory
        logs={[{ ...log, tagIds: tags.map((tag) => tag.id) }]}
        hasMore={false}
        beans={[bean]}
        tags={tags}
      />,
    );
    expect(screen.getByRole("listitem")).toHaveTextContent(
      /[a-d], [a-d], [a-d], \+1$/,
    );
  });

  it("says when older brews are left out", () => {
    render(<BrewHistory logs={[log]} hasMore beans={[bean]} tags={[]} />);
    expect(screen.getByText("showing the latest 1")).toBeInTheDocument();
  });

  it("says when there are no brews", () => {
    render(<BrewHistory logs={[]} hasMore={false} beans={[]} tags={[]} />);
    expect(screen.getByText("no brews yet")).toBeInTheDocument();
  });
});
