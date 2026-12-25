import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { editBean, removeBean } from "@/lib/parcels/coffee/actions";
import type { Bean } from "@/lib/parcels/coffee/types";
import { BeanForm } from "./BeanForm";

vi.mock("@/lib/parcels/coffee/actions", () => ({
  editBean: vi.fn(),
  removeBean: vi.fn(),
}));
const mockEditBean = vi.mocked(editBean);
const mockRemoveBean = vi.mocked(removeBean);

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
// the rest stays real: the form needs Next's own check for redirect errors
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push }),
}));

const bean: Bean = {
  id: "bean-1",
  name: "Kenay AA",
  roaster: "Yardstick",
  originType: "blend",
  roastProfile: "dark",
  createdAt: "2026-12-01T00:00:00Z",
};

const rename = (name: string) =>
  fireEvent.change(screen.getByPlaceholderText("bean name"), {
    target: { value: name },
  });

const save = async () => {
  const button = screen.getByRole("button", { name: "save changes" });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
};

describe("BeanForm", () => {
  beforeEach(() => {
    mockEditBean.mockReset();
    mockRemoveBean.mockReset();
    push.mockReset();
  });

  it("starts filled in and sends the changed bean", async () => {
    mockEditBean.mockResolvedValue({ ok: true, error: null });
    render(<BeanForm bean={bean} brewCount={3} />);
    expect(screen.getByPlaceholderText("roaster")).toHaveValue("Yardstick");
    expect(screen.getByText("changes apply to all 3 brews")).toBeVisible();

    rename("Kenya AA");
    fireEvent.click(screen.getByRole("button", { name: "light" }));
    await save();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/coffee"));
    expect(mockEditBean).toHaveBeenCalledExactlyOnceWith({
      id: "bean-1",
      name: "Kenya AA",
      roaster: "Yardstick",
      originType: "blend",
      roastProfile: "light",
    });
  });

  it("keeps the entries when a save fails", async () => {
    mockEditBean.mockResolvedValueOnce({ ok: false, error: "already there" });
    mockEditBean.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    render(<BeanForm bean={bean} brewCount={1} />);
    rename("Kenya AA");

    await save();
    await screen.findByText("already there");
    await save();
    await screen.findByText("couldn't confirm the save. try again.");
    expect(screen.getByPlaceholderText("bean name")).toHaveValue("Kenya AA");
    expect(push).not.toHaveBeenCalled();
  });

  it("can't save without a name", () => {
    render(<BeanForm bean={bean} brewCount={0} />);
    rename("  ");
    expect(screen.getByRole("button", { name: "save changes" })).toBeDisabled();
  });

  it("offers delete only without brews, and shows why it was refused", async () => {
    mockRemoveBean.mockResolvedValue({ ok: false, error: "has brews" });
    const { unmount } = render(<BeanForm bean={bean} brewCount={1} />);
    expect(screen.queryByRole("button", { name: "delete bean" })).toBeNull();
    unmount();

    render(<BeanForm bean={bean} brewCount={0} />);
    fireEvent.click(screen.getByRole("button", { name: "delete bean" }));
    fireEvent.click(screen.getByRole("button", { name: "delete" }));
    await screen.findByText("has brews");
    expect(mockRemoveBean).toHaveBeenCalledExactlyOnceWith("bean-1");
  });

  it("goes back to coffee on cancel", () => {
    render(<BeanForm bean={bean} brewCount={0} />);
    expect(screen.getByRole("link", { name: "cancel" })).toHaveAttribute(
      "href",
      "/coffee",
    );
  });
});
