import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { logBrew } from "@/lib/parcels/coffee/actions";
import type { Bean } from "@/lib/parcels/coffee/types";
import { CoffeeLogForm } from "./CoffeeLogForm";

vi.mock("@/lib/parcels/coffee/actions", () => ({ logBrew: vi.fn() }));
const mockLogBrew = vi.mocked(logBrew);

const bean: Bean = {
  id: "3f2b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f",
  name: "Kenya AA",
  roaster: "Yardstick",
  originType: "single-origin",
  roastProfile: "light",
  createdAt: "2026-12-01T00:00:00Z",
};

const METRICS = [
  "Rating",
  "Acidity",
  "Sweetness",
  "Body",
  "Aroma",
  "Fragrance",
  "Aftertaste",
];

const fillForm = () => {
  fireEvent.focus(screen.getByPlaceholderText("Bean name"));
  fireEvent.click(screen.getByRole("button", { name: /Kenya AA/ }));
  fireEvent.change(screen.getByPlaceholderText("Dose (g)"), {
    target: { value: "15" },
  });
  fireEvent.change(screen.getByPlaceholderText("Output (g)"), {
    target: { value: "250" },
  });
  for (const metric of METRICS)
    fireEvent.click(screen.getByRole("button", { name: `${metric}: 3 of 5` }));
};

// Waits for the button: after a failed save, the error can render just before
// the transition settles and re-enables it
const submit = async () => {
  const button = screen.getByRole("button", { name: "Log brew" });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
};

const sentIds = () => mockLogBrew.mock.calls.map(([payload]) => payload.id);

describe("CoffeeLogForm", () => {
  beforeEach(() => {
    mockLogBrew.mockReset();
  });

  it("keeps the entries and the log id when the connection drops", async () => {
    mockLogBrew.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    mockLogBrew.mockResolvedValueOnce({ ok: true, error: null });
    render(<CoffeeLogForm beans={[bean]} tags={[]} />);
    fillForm();

    await submit();
    await screen.findByText(/Couldn't confirm the save/);
    expect(screen.getByPlaceholderText("Dose (g)")).toHaveValue("15");

    await submit();
    await waitFor(() =>
      expect(screen.getByPlaceholderText("Dose (g)")).toHaveValue(""),
    );
    expect(sentIds()).toHaveLength(2);
    expect(sentIds()[1]).toBe(sentIds()[0]);
  });

  it("keeps the log id when the action reports a failure", async () => {
    mockLogBrew.mockResolvedValue({ ok: false, error: "database said no" });
    render(<CoffeeLogForm beans={[bean]} tags={[]} />);
    fillForm();

    await submit();
    await screen.findByText("database said no");
    await submit();
    await waitFor(() => expect(sentIds()).toHaveLength(2));
    await screen.findByText("database said no");
    expect(sentIds()[1]).toBe(sentIds()[0]);
  });

  it("uses a new log id after a successful save", async () => {
    mockLogBrew.mockResolvedValue({ ok: true, error: null });
    render(<CoffeeLogForm beans={[bean]} tags={[]} />);

    for (const count of [1, 2]) {
      fillForm();
      await submit();
      await waitFor(() => {
        expect(sentIds()).toHaveLength(count);
        expect(screen.getByPlaceholderText("Dose (g)")).toHaveValue("");
      });
    }
    expect(sentIds()[1]).not.toBe(sentIds()[0]);
  });
});
