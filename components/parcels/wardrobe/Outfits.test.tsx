import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeItem } from "@/lib/parcels/wardrobe/test-clothes";
import type { TodaysOutfit } from "@/lib/parcels/wardrobe/types";
import { refreshPage } from "@/lib/refresh/actions";
import { RefillIdeas } from "./RefillIdeas";
import { TodaysOutfitPanel } from "./TodaysOutfitPanel";
import { WardrobeTile } from "./WardrobeTile";

vi.mock("@/lib/refresh/actions", () => ({ refreshPage: vi.fn() }));

const today: TodaysOutfit = {
  outfit: {
    vibe: "slow sunday",
    scene: "coffee, then a walk",
    pieces: [
      makeItem("top", "top", { name: "Cream polo" }),
      makeItem("shoes", "shoes", { name: "Old loafers", colour: "brown" }),
    ],
  },
  hasIdeas: true,
  needsIdeas: false,
};
const fetchMock = vi.fn<typeof fetch>();
const answer = (ok: boolean, error: string | null = null) =>
  fetchMock.mockImplementation(async () => Response.json({ ok, error }));

beforeEach(() => {
  localStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.mocked(refreshPage).mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("WardrobeTile", () => {
  it("shows the vibe and the pieces, naming each colour once", () => {
    render(<WardrobeTile today={today} />);
    expect(screen.getByText("slow sunday")).toBeVisible();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(
      ["Cream polo", "brown Old loafers"],
    );
  });

  it.each([
    ["no ideas yet", { outfit: null, hasIdeas: false, needsIdeas: true }],
    ["nothing clean fits", { outfit: null, hasIdeas: true, needsIdeas: false }],
    ["couldn't load this", "unavailable" as const],
  ])("says %s", (text, state) => {
    render(<WardrobeTile today={state} />);
    expect(screen.getByText(text)).toBeVisible();
  });
});

describe("the new ideas button", () => {
  const ask = () =>
    fireEvent.click(screen.getByRole("button", { name: "new ideas" }));

  it("asks once, then refreshes the page", async () => {
    answer(true);
    render(<TodaysOutfitPanel today={today} />);
    ask();
    expect(screen.getByRole("button", { name: "asking..." })).toBeDisabled();
    await waitFor(() => expect(refreshPage).toHaveBeenCalledOnce());
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith("/wardrobe/ideas", {
      method: "POST",
    });
    expect(screen.getByRole("button", { name: "new ideas" })).toBeEnabled();
  });

  it("shows why it failed and keeps the outfit", async () => {
    answer(false, "the stylist took too long. try again.");
    render(<TodaysOutfitPanel today={today} />);
    ask();
    expect(await screen.findByRole("alert")).toHaveTextContent("took too long");
    expect(screen.getByText("slow sunday")).toBeVisible();
    expect(refreshPage).not.toHaveBeenCalled();
  });

  it("explains a reply that isn't ours, like the login page", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValue(new Response("<html>"));
    render(<TodaysOutfitPanel today={today} />);
    ask();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "couldn't get new ideas",
    );
    log.mockRestore();
  });
});

describe("RefillIdeas", () => {
  it("tries at most once an hour, even when it fails", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: 1_800_000_000_000 });
    answer(false, "no");
    render(<RefillIdeas />).unmount();
    render(<RefillIdeas />).unmount();
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      "/wardrobe/ideas?auto=1",
      { method: "POST" },
    );

    vi.setSystemTime(1_800_000_000_000 + 60 * 60 * 1000);
    answer(true);
    render(<RefillIdeas />);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(refreshPage).toHaveBeenCalledOnce());
  });
});
