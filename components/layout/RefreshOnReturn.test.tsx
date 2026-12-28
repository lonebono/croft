import { fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshPage } from "@/lib/refresh/actions";
import { RefreshOnReturn } from "./RefreshOnReturn";

vi.mock("@/lib/refresh/actions", () => ({ refreshPage: vi.fn() }));

describe("RefreshOnReturn", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(refreshPage).mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("doesn't refresh a page that just loaded", () => {
    render(<RefreshOnReturn />);
    expect(refreshPage).not.toHaveBeenCalled();
  });

  it("refreshes when the tab is shown again", () => {
    render(<RefreshOnReturn />);
    fireEvent(document, new Event("visibilitychange"));
    expect(refreshPage).toHaveBeenCalledOnce();
  });

  it("refreshes when the window is focused again", () => {
    render(<RefreshOnReturn />);
    fireEvent.focus(window);
    expect(refreshPage).toHaveBeenCalledOnce();
  });

  it("refreshes once when both happen together, and again next time", () => {
    render(<RefreshOnReturn />);
    fireEvent(document, new Event("visibilitychange"));
    fireEvent.focus(window);
    expect(refreshPage).toHaveBeenCalledOnce();

    vi.advanceTimersByTime(1000);
    fireEvent.focus(window);
    expect(refreshPage).toHaveBeenCalledTimes(2);
  });

  it("does nothing when the tab is being hidden", () => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    render(<RefreshOnReturn />);
    fireEvent(document, new Event("visibilitychange"));
    expect(refreshPage).not.toHaveBeenCalled();
  });

  it("does nothing offline", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    render(<RefreshOnReturn />);
    fireEvent.focus(window);
    expect(refreshPage).not.toHaveBeenCalled();
  });

  it("keeps the page when the refresh can't reach the server", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const dropped = new TypeError("Failed to fetch");
    vi.mocked(refreshPage).mockRejectedValue(dropped);
    render(<RefreshOnReturn />);
    fireEvent.focus(window);
    await vi.waitFor(() =>
      expect(log).toHaveBeenCalledExactlyOnceWith(dropped),
    );
  });

  it("stops listening when the page is left", () => {
    render(<RefreshOnReturn />).unmount();
    fireEvent(document, new Event("visibilitychange"));
    fireEvent.focus(window);
    expect(refreshPage).not.toHaveBeenCalled();
  });
});
