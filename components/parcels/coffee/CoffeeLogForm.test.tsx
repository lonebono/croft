import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { redirect, RedirectType } from "next/navigation";
import { Component, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteCoffee,
  logCoffee,
  updateCoffee,
} from "@/lib/parcels/coffee/actions";
import type { Bean } from "@/lib/parcels/coffee/types";
import { CoffeeLogForm, type EditableLog } from "./CoffeeLogForm";

vi.mock("@/lib/parcels/coffee/actions", () => ({
  deleteCoffee: vi.fn(),
  logCoffee: vi.fn(),
  updateCoffee: vi.fn(),
}));
const mockLogCoffee = vi.mocked(logCoffee);
const mockUpdateCoffee = vi.mocked(updateCoffee);
const mockDeleteCoffee = vi.mocked(deleteCoffee);

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
// the rest stays real: the form needs Next's own check for redirect errors
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push }),
}));

const bean: Bean = {
  id: "3f2b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f",
  name: "Kenya AA",
  roaster: "Yardstick",
  originType: "single-origin",
  roastProfile: "light",
  createdAt: "2026-12-01T00:00:00Z",
};

const cupProps = {
  suggestions: {
    shops: ["Corner Cafe", "Station Coffee"],
    drinks: ["latte", "flat white"],
  },
  today: "2026-12-29",
};

const METRICS = [
  "rating",
  "acidity",
  "sweetness",
  "body",
  "aroma",
  "fragrance",
  "aftertaste",
];

const pickBean = () => {
  fireEvent.focus(screen.getByPlaceholderText("bean name"));
  fireEvent.click(screen.getByRole("button", { name: /Kenya AA/ }));
};

const setScores = () => {
  for (const metric of METRICS)
    fireEvent.click(screen.getByRole("button", { name: `${metric}: 3 of 5` }));
};

const fillMeasurements = () => {
  fireEvent.change(screen.getByPlaceholderText("dose (g)"), {
    target: { value: "15" },
  });
  fireEvent.change(screen.getByPlaceholderText("output (g)"), {
    target: { value: "250" },
  });
  setScores();
};

const fillForm = () => {
  pickBean();
  fillMeasurements();
};

// Waits for the button: after a failed save, the error can render just before
// the transition settles and re-enables it
const submit = async () => {
  const button = screen.getByRole("button", { name: "log brew" });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
};

const sentIds = () => mockLogCoffee.mock.calls.map(([payload]) => payload.id);

describe("CoffeeLogForm", () => {
  beforeEach(() => {
    mockLogCoffee.mockReset();
    push.mockReset();
  });

  it("keeps the entries and the log id when the connection drops", async () => {
    mockLogCoffee.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    mockLogCoffee.mockResolvedValueOnce({ ok: true, error: null });
    render(<CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} />);
    fillForm();

    await submit();
    await screen.findByText(/couldn't confirm the save/);
    expect(screen.getByPlaceholderText("dose (g)")).toHaveValue("15");
    expect(push).not.toHaveBeenCalled();

    await submit();
    await waitFor(() =>
      expect(screen.getByPlaceholderText("dose (g)")).toHaveValue(""),
    );
    expect(sentIds()).toHaveLength(2);
    expect(sentIds()[1]).toBe(sentIds()[0]);
  });

  it("keeps the log id when the action reports a failure", async () => {
    mockLogCoffee.mockResolvedValue({ ok: false, error: "database said no" });
    render(<CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} />);
    fillForm();

    await submit();
    await screen.findByText("database said no");
    await submit();
    await waitFor(() => expect(sentIds()).toHaveLength(2));
    await screen.findByText("database said no");
    expect(sentIds()[1]).toBe(sentIds()[0]);
    expect(push).not.toHaveBeenCalled();
  });

  it("uses a new log id after a successful save", async () => {
    mockLogCoffee.mockResolvedValue({ ok: true, error: null });
    render(<CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} />);

    for (const count of [1, 2]) {
      fillForm();
      await submit();
      await waitFor(() => {
        expect(sentIds()).toHaveLength(count);
        expect(screen.getByPlaceholderText("dose (g)")).toHaveValue("");
      });
    }
    expect(sentIds()[1]).not.toBe(sentIds()[0]);
  });

  it("clears the bean name and opens the history after a save", async () => {
    mockLogCoffee.mockResolvedValue({ ok: true, error: null });
    render(<CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} />);
    fillForm();
    expect(screen.getByPlaceholderText("bean name")).toHaveValue("Kenya AA");

    await submit();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/coffee"));
    expect(screen.getByPlaceholderText("bean name")).toHaveValue("");
  });

  it("can create a bean whose name another roaster already uses", async () => {
    mockLogCoffee.mockResolvedValue({ ok: true, error: null });
    render(<CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} />);

    fireEvent.change(screen.getByPlaceholderText("bean name"), {
      target: { value: "Kenya AA" },
    });
    fireEvent.click(screen.getByRole("button", { name: /\+ create/ }));
    fireEvent.change(screen.getByPlaceholderText("roaster"), {
      target: { value: "Other Roaster" },
    });
    fillMeasurements();

    await submit();
    await waitFor(() => expect(mockLogCoffee).toHaveBeenCalled());
    expect(mockLogCoffee.mock.calls[0][0]).toMatchObject({
      kind: "brew",
      bean: { kind: "new", name: "Kenya AA", roaster: "Other Roaster" },
    });
  });

  it("offers no delete and no chart on a new brew", () => {
    render(<CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("button", { name: "delete brew" })).toBeNull();
  });

  it("can be cancelled without logging anything", () => {
    render(<CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} />);
    expect(screen.getByRole("link", { name: "cancel" })).toHaveAttribute(
      "href",
      "/coffee",
    );
  });

  it("lowercases a tag as it is added", () => {
    render(<CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} />);
    const input = screen.getByPlaceholderText("add tags");
    fireEvent.change(input, { target: { value: "Earl Grey" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(
      screen.getByRole("button", { name: "remove earl grey" }),
    ).toBeInTheDocument();
  });
});

describe("CoffeeLogForm logging a cup", () => {
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByRole("textbox", { name: label }), {
      target: { value },
    });
  const pickKind = (kind: "brew" | "cup") =>
    fireEvent.click(screen.getByRole("button", { name: kind }));
  const saveButton = () => screen.getByRole("button", { name: "log cup" });

  beforeEach(() => {
    mockLogCoffee.mockReset();
    push.mockReset();
    render(<CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} />);
  });

  it("sends only the cup's fields", async () => {
    mockLogCoffee.mockResolvedValue({ ok: true, error: null });
    pickKind("cup");
    type("shop", "Corner Cafe");
    type("drink", "Spanish Latte");
    type("price (optional)", "180");
    fireEvent.click(screen.getByRole("button", { name: "earlier day" }));
    setScores();

    fireEvent.click(saveButton());
    await waitFor(() => expect(push).toHaveBeenCalledWith("/coffee"));
    expect(mockLogCoffee).toHaveBeenCalledExactlyOnceWith({
      kind: "cup",
      id: expect.any(String),
      shop: "Corner Cafe",
      drink: "spanish latte",
      price: 180,
      day: "2026-12-28",
      rating: 3,
      acidity: 3,
      sweetness: 3,
      body: 3,
      aroma: 3,
      fragrance: 3,
      aftertaste: 3,
      tagNames: [],
    });
  });

  it("needs a shop, a drink, every score and a sensible price", () => {
    pickKind("cup");
    setScores();
    type("shop", "Corner Cafe");
    expect(saveButton()).toBeDisabled();
    type("drink", "latte");
    expect(saveButton()).toBeEnabled();
    type("price (optional)", "abc");
    expect(saveButton()).toBeDisabled();
    type("price (optional)", "");
    expect(saveButton()).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "body: 3 of 5" }));
    expect(saveButton()).toBeDisabled();
  });

  it("keeps everything typed when switching back and forth", () => {
    fillForm();
    pickKind("cup");
    type("shop", "Corner Cafe");
    expect(
      screen.getByRole("button", { name: "rating: 3 of 5" }),
    ).toHaveAttribute("aria-pressed", "true");

    pickKind("brew");
    expect(screen.getByPlaceholderText("bean name")).toHaveValue("Kenya AA");
    expect(screen.getByPlaceholderText("dose (g)")).toHaveValue("15");
    expect(screen.getByRole("button", { name: "log brew" })).toBeEnabled();

    pickKind("cup");
    expect(screen.getByRole("textbox", { name: "shop" })).toHaveValue(
      "Corner Cafe",
    );
  });

  it("offers earlier shops that match, and fills in the picked one", () => {
    pickKind("cup");
    const shop = screen.getByRole("textbox", { name: "shop" });
    fireEvent.focus(shop);
    expect(screen.getByRole("button", { name: "Corner Cafe" })).toBeVisible();

    type("shop", "stat");
    expect(screen.queryByRole("button", { name: "Corner Cafe" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Station Coffee" }));
    expect(shop).toHaveValue("Station Coffee");
    expect(screen.queryByRole("button", { name: "Station Coffee" })).toBeNull();
  });

  it("starts on today and can't go past it", () => {
    pickKind("cup");
    const later = screen.getByRole("button", { name: "later day" });
    expect(screen.getByText("tue, dec 29")).toBeVisible();
    expect(later).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "earlier day" }));
    expect(screen.getByText("mon, dec 28")).toBeVisible();
    fireEvent.click(later);
    expect(screen.getByText("tue, dec 29")).toBeVisible();
  });
});

describe("CoffeeLogForm editing a cup", () => {
  const saved: EditableLog = {
    kind: "cup",
    log: {
      kind: "cup",
      id: "7c1b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f",
      brewedAt: "2026-12-27T10:15:00Z",
      shop: "Corner Cafe",
      drink: "latte",
      price: 180.5,
      rating: 5,
      acidity: 1,
      sweetness: 2,
      body: 3,
      aroma: 4,
      fragrance: 5,
      aftertaste: 3,
      tagIds: ["tag-1"],
    },
    dateText: "dec 27",
    tagNames: ["nutty"],
    day: "2026-12-27",
  };

  it("starts filled in, charts only the cup and saves it back exactly", async () => {
    push.mockReset();
    mockUpdateCoffee.mockReset();
    mockUpdateCoffee.mockResolvedValue({ ok: true, error: null });
    render(
      <CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} saved={saved} />,
    );
    expect(screen.getByRole("heading", { name: "Edit cup" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "brew" })).toBeNull();
    expect(screen.getByRole("img", { name: "rating 5" })).toBeVisible();
    expect(screen.getByText("this cup")).toBeVisible();
    expect(screen.queryByText(/average/)).toBeNull();
    expect(screen.getByRole("button", { name: "delete cup" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "save changes" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/coffee"));
    const { id, shop, drink, price, rating } = saved.log as Extract<
      EditableLog,
      { kind: "cup" }
    >["log"];
    expect(mockUpdateCoffee).toHaveBeenCalledExactlyOnceWith({
      kind: "cup",
      id,
      shop,
      drink,
      price,
      day: "2026-12-27",
      rating,
      acidity: 1,
      sweetness: 2,
      body: 3,
      aroma: 4,
      fragrance: 5,
      aftertaste: 3,
      tagNames: ["nutty"],
    });
  });
});

// Stands in for Next's redirect boundary
class CatchError extends Component<{
  children: ReactNode;
  onError: (error: unknown) => void;
}> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

describe("CoffeeLogForm editing a brew", () => {
  // every value differs from the form's defaults, so a missed one shows up
  const brew: Extract<EditableLog, { kind: "brew" }> = {
    kind: "brew",
    log: {
      kind: "brew",
      id: "9a1b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f",
      beanId: bean.id,
      brewedAt: "2026-12-23T00:14:00Z",
      brewMethod: "pourover",
      brewTimeSeconds: 185,
      doseG: 15,
      outputG: 250,
      ratio: 16.67,
      rating: 4,
      acidity: 1,
      sweetness: 2,
      body: 3,
      aroma: 4,
      fragrance: 5,
      aftertaste: 3,
      tagIds: ["tag-1"],
    },
    dateText: "dec 23, 08:14",
    tagNames: ["fruity"],
    aggregates: [
      {
        beanId: bean.id,
        brewCount: 2,
        rating: 3.5,
        acidity: 1.5,
        sweetness: 2.5,
        body: 3.5,
        aroma: 4.5,
        fragrance: 4.5,
        aftertaste: 3.5,
      },
    ],
  };
  const renderEdit = () =>
    render(
      <CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} saved={brew} />,
    );

  const save = async () => {
    const button = screen.getByRole("button", { name: "save changes" });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
  };

  beforeEach(() => {
    mockLogCoffee.mockReset();
    mockUpdateCoffee.mockReset();
    mockDeleteCoffee.mockReset();
    push.mockReset();
  });

  it("starts filled in and saves an unchanged brew back exactly", async () => {
    mockUpdateCoffee.mockResolvedValue({ ok: true, error: null });
    renderEdit();
    expect(screen.getByPlaceholderText("bean name")).toHaveValue("Kenya AA");
    expect(screen.getByText("dec 23, 08:14")).toBeInTheDocument();
    expect(screen.getByText("dose (g)")).toBeInTheDocument();

    await save();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/coffee"));
    expect(mockUpdateCoffee).toHaveBeenCalledExactlyOnceWith({
      kind: "brew",
      id: brew.log.id,
      bean: { kind: "existing", id: bean.id },
      brewMethod: "pourover",
      brewTimeSeconds: 185,
      doseG: 15,
      outputG: 250,
      rating: 4,
      acidity: 1,
      sweetness: 2,
      body: 3,
      aroma: 4,
      fragrance: 5,
      aftertaste: 3,
      tagNames: ["fruity"],
    });
    expect(mockLogCoffee).not.toHaveBeenCalled();
  });

  it("charts the brew as it is edited, against the saved average", () => {
    renderEdit();
    expect(screen.getByRole("img", { name: "rating 4 / 3.5" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "acidity: 5 of 5" }));
    fireEvent.click(screen.getByRole("button", { name: "rating: 2 of 5" }));
    expect(
      screen.getByRole("img", {
        name: /^acidity 5 \/ 1\.5, sweetness 2 \/ 2\.5/,
      }),
    ).toBeVisible();
    expect(screen.getByRole("img", { name: "rating 2 / 3.5" })).toBeVisible();
    expect(screen.getByText("bean average, 2 brews")).toBeVisible();
  });

  it("switches the average with the bean", () => {
    const other = { ...bean, id: "bean-2", name: "Gesha" };
    render(
      <CoffeeLogForm
        beans={[bean, other]}
        tags={[]}
        {...cupProps}
        saved={{
          ...brew,
          aggregates: [
            ...brew.aggregates,
            {
              ...brew.aggregates[0],
              beanId: "bean-2",
              brewCount: 1,
              rating: 1,
            },
          ],
        }}
      />,
    );
    const picker = screen.getByPlaceholderText("bean name");
    fireEvent.change(picker, { target: { value: "Gesha" } });
    expect(screen.getByText("no bean average yet")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /^Gesha · / }));
    expect(screen.getByText("bean average, 1 brew")).toBeVisible();
    expect(screen.getByRole("img", { name: "rating 4 / 1.0" })).toBeVisible();
  });

  it("keeps the changes when a save fails", async () => {
    mockUpdateCoffee.mockResolvedValueOnce({ ok: false, error: "no luck" });
    mockUpdateCoffee.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    renderEdit();
    fireEvent.click(screen.getByRole("button", { name: "rating: 2 of 5" }));

    await save();
    await screen.findByText("no luck");
    await save();
    await screen.findByText("couldn't confirm the save. try again.");
    expect(mockUpdateCoffee.mock.calls[1][0]).toMatchObject({
      id: brew.log.id,
      rating: 2,
    });
    expect(push).not.toHaveBeenCalled();
  });

  it("keeps the changes when a delete fails, and can retry", async () => {
    mockDeleteCoffee.mockResolvedValueOnce({ ok: false, error: "no luck" });
    mockDeleteCoffee.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    renderEdit();
    fireEvent.click(screen.getByRole("button", { name: "rating: 2 of 5" }));
    fireEvent.click(screen.getByRole("button", { name: "delete brew" }));
    expect(mockDeleteCoffee).not.toHaveBeenCalled();

    const confirm = screen.getByRole("button", { name: "delete" });
    fireEvent.click(confirm);
    await screen.findByText("no luck");
    await waitFor(() => expect(confirm).toBeEnabled());
    fireEvent.click(confirm);
    await screen.findByText("couldn't confirm the delete. try again.");

    expect(mockDeleteCoffee.mock.calls).toEqual([[brew.log.id], [brew.log.id]]);
    expect(
      screen.getByRole("button", { name: "rating: 3 of 5" }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("hands the redirect after a delete to Next, not to the error text", async () => {
    mockDeleteCoffee.mockImplementation(async () =>
      redirect("/coffee", RedirectType.replace),
    );
    const onError = vi.fn();
    render(
      <CatchError onError={onError}>
        <CoffeeLogForm beans={[bean]} tags={[]} {...cupProps} saved={brew} />
      </CatchError>,
      { onCaughtError: () => {} },
    );
    fireEvent.click(screen.getByRole("button", { name: "delete brew" }));
    fireEvent.click(screen.getByRole("button", { name: "delete" }));

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ message: "NEXT_REDIRECT" }),
      ),
    );
  });

  it("goes back to the history on cancel", () => {
    renderEdit();
    expect(screen.getByRole("link", { name: "cancel" })).toHaveAttribute(
      "href",
      "/coffee",
    );
  });
});
