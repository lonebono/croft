import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LastChangeReadError } from "@/lib/last-change/errors";
import { getLastChange } from "@/lib/last-change/queries";
import { SurveyStatus } from "./SurveyStatus";

vi.mock("@/lib/last-change/queries", () => ({ getLastChange: vi.fn() }));

describe("SurveyStatus", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows when the data last changed", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-28T12:00:00Z") });
    vi.mocked(getLastChange).mockResolvedValue("2026-12-28T11:05:00+00:00");
    render(await SurveyStatus());
    expect(screen.getByText("surveyed dec 28, 19:05")).toBeVisible();
  });

  it("says so when the date can't be read", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getLastChange).mockRejectedValue(
      new LastChangeReadError("fetch failed"),
    );
    render(await SurveyStatus());

    expect(screen.getByText("survey unavailable")).toBeVisible();
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("lets an unexpected error through", async () => {
    const bug = new TypeError("bug");
    vi.mocked(getLastChange).mockRejectedValue(bug);
    await expect(SurveyStatus()).rejects.toBe(bug);
  });
});
