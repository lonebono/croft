import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addItem,
  bringBack,
  deleteItem,
  editItem,
  sendToLaundry,
} from "@/lib/parcels/wardrobe/actions";
import type { ClothingItem } from "@/lib/parcels/wardrobe/types";
import { Wardrobe } from "./Wardrobe";

vi.mock("@/lib/parcels/wardrobe/actions", () => ({
  addItem: vi.fn(),
  bringBack: vi.fn(),
  deleteItem: vi.fn(),
  editItem: vi.fn(),
  sendToLaundry: vi.fn(),
}));
vi.mock("@/lib/refresh/actions", () => ({ refreshPage: vi.fn() }));

// Next re-renders on pushState and replaceState; jsdom alone doesn't tell
vi.mock("next/navigation", () => ({
  useSearchParams: () =>
    new URLSearchParams(
      useSyncExternalStore(
        (notify) => {
          const { pushState, replaceState } = window.history;
          window.history.pushState = (...args) => {
            pushState.apply(window.history, args);
            notify();
          };
          window.history.replaceState = (...args) => {
            replaceState.apply(window.history, args);
            notify();
          };
          window.addEventListener("popstate", notify);
          return () => {
            Object.assign(window.history, { pushState, replaceState });
            window.removeEventListener("popstate", notify);
          };
        },
        () => window.location.search,
      ),
    ),
}));

const done = { ok: true, error: null };
const today = Date.UTC(2027, 0, 3) / 86_400_000;

const polo: ClothingItem = {
  id: "polo",
  name: "Knit polo",
  brand: "Uniqlo",
  type: "top",
  kind: "polo",
  colour: "cream",
  pattern: null,
  sleeve: "short",
  length: null,
  fit: "relaxed",
  material: "cotton",
  size: "M",
  awaySince: null,
};
const jeans: ClothingItem = {
  ...polo,
  id: "jeans",
  name: "Old jeans",
  brand: null,
  type: "bottom",
  kind: "jeans",
  colour: "navy",
  sleeve: null,
  awaySince: "2027-01-01T04:00:00Z",
};

const setup = (items = [polo, jeans]) =>
  render(<Wardrobe items={items} today={today} aside={null} />);
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const dialog = () => screen.getByRole("dialog");
const expectClosed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

beforeEach(() => {
  window.history.replaceState(null, "", "/wardrobe");
  // jsdom has no showModal()
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  for (const action of [
    addItem,
    bringBack,
    deleteItem,
    editItem,
    sendToLaundry,
  ])
    vi.mocked(action).mockReset().mockResolvedValue(done);
});

describe("the list", () => {
  it("groups by type and marks only what is away", () => {
    setup();
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
    ).toEqual(["tops", "bottoms"]);
    expect(screen.getByRole("button", { name: /Old jeans/ })).toHaveTextContent(
      "in laundry, 2 days",
    );
    expect(
      screen.getByRole("button", { name: /Knit polo/ }),
    ).not.toHaveTextContent("laundry");
  });

  it("says so when it is empty, with nothing to select", () => {
    setup([]);
    expect(screen.getByText("no clothes yet")).toBeVisible();
    expect(screen.queryByRole("button", { name: "select" })).toBeNull();
  });

  it("sends and brings back a mixed selection separately", async () => {
    setup();
    click("select");
    click(/Knit polo/);
    click(/Old jeans/);
    expect(screen.queryByRole("dialog")).toBeNull();

    click("bring 1 back");
    await waitFor(() => expect(bringBack).toHaveBeenCalledWith(["jeans"]));
    expect(sendToLaundry).not.toHaveBeenCalled();
    await screen.findByRole("button", { name: "select" });
  });

  it("keeps the selection when sending fails", async () => {
    vi.mocked(sendToLaundry).mockRejectedValue(new TypeError("fetch failed"));
    setup();
    click("select");
    click(/Knit polo/);
    click("send 1 to laundry");
    expect(
      await screen.findByText("couldn't confirm the change. try again."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: /Knit polo/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

describe("the card", () => {
  it("shows only the attributes that are set", () => {
    setup();
    click(/Knit polo/);
    expect(window.location.search).toBe("?item=polo");
    expect(within(dialog()).getByText("relaxed")).toBeVisible();
    expect(within(dialog()).queryByText("pattern")).toBeNull();
    expect(within(dialog()).queryByText(/in laundry/)).toBeNull();
  });

  it.each([
    ["close", () => click("close")],
    [
      "Esc",
      () => fireEvent(dialog(), new Event("cancel", { cancelable: true })),
    ],
    ["a click outside", () => fireEvent.click(dialog())],
    ["Back", () => window.history.back()],
  ])("closes on %s", async (_name, leave) => {
    setup();
    click(/Knit polo/);
    leave();
    await expectClosed();
    expect(window.location.search).toBe("");
  });

  it("closes without going back when it was opened by a link", async () => {
    window.history.replaceState(null, "", "/wardrobe?item=polo");
    const back = vi.spyOn(window.history, "back");
    setup();
    click("close");
    await expectClosed();
    expect(back).not.toHaveBeenCalled();
    back.mockRestore();
  });

  it("shows just the list for a piece that doesn't exist", () => {
    window.history.replaceState(null, "", "/wardrobe?item=gone");
    setup();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("offers the laundry move that fits, and deletes after asking", async () => {
    setup();
    click(/Old jeans/);
    expect(
      screen.queryByRole("button", { name: "send to laundry" }),
    ).toBeNull();
    click("bring back");
    await waitFor(() => expect(bringBack).toHaveBeenCalledWith(["jeans"]));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "delete item" })).toBeEnabled(),
    );
    click("delete item");
    expect(deleteItem).not.toHaveBeenCalled();
    click("delete");
    await expectClosed();
    expect(deleteItem).toHaveBeenCalledWith("jeans");
  });
});

describe("the form", () => {
  it("adds a piece once the required choices are made", async () => {
    setup();
    click("new item");
    expect(screen.getByRole("button", { name: "add item" })).toBeDisabled();
    click("tank");
    click("black");
    click("add item");
    await expectClosed();
    expect(addItem).toHaveBeenCalledWith(
      expect.objectContaining({ name: "", kind: "tank", colour: "black" }),
    );
  });

  it("clears an optional choice when it is picked again", async () => {
    setup();
    click(/Knit polo/);
    click("edit");
    click("relaxed");
    click("save changes");
    await waitFor(() =>
      expect(editItem).toHaveBeenCalledWith(
        expect.objectContaining({ id: "polo", fit: null, sleeve: "short" }),
      ),
    );
    // back on the card, not the list
    expect(await screen.findByRole("button", { name: "edit" })).toBeVisible();
  });

  it("stays open with everything in it on a click outside or a failed save", async () => {
    vi.mocked(addItem).mockRejectedValueOnce(new TypeError("fetch failed"));
    setup();
    click("new item");
    fireEvent.change(screen.getByLabelText("name (optional)"), {
      target: { value: "Gym tank" },
    });
    click("tank");
    click("black");
    fireEvent.click(dialog());
    click("add item");
    await screen.findByText(/it won't add it twice/);
    expect(screen.getByLabelText("name (optional)")).toHaveValue("Gym tank");

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "add item" })).toBeEnabled(),
    );
    click("add item");
    await expectClosed();
    const ids = vi.mocked(addItem).mock.calls.map(([input]) => input.id);
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe(ids[1]);
  });

  it("opens the card, not the form, after Back during an edit", async () => {
    setup();
    click(/Knit polo/);
    click("edit");
    window.history.back();
    await expectClosed();
    click(/Knit polo/);
    expect(screen.getByRole("button", { name: "edit" })).toBeVisible();
  });
});
