import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { DeleteControl } from "./DeleteControl";

const setup = (disabled = false) => {
  const onDelete = vi.fn();
  render(
    <DeleteControl
      label="delete brew"
      question="for good?"
      disabled={disabled}
      onDelete={onDelete}
    />,
  );
  return onDelete;
};
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

it("asks first, and only delete deletes", () => {
  const onDelete = setup();
  expect(screen.getByRole("button", { name: "delete brew" })).not.toHaveFocus();
  click("delete brew");
  expect(screen.getByText("for good?")).toBeVisible();
  expect(onDelete).not.toHaveBeenCalled();
  click("delete");
  expect(onDelete).toHaveBeenCalledOnce();
});

it("backs out on keep, moving focus along", () => {
  const onDelete = setup();
  click("delete brew");
  expect(screen.getByRole("button", { name: "keep" })).toHaveFocus();
  click("keep");
  expect(screen.getByRole("button", { name: "delete brew" })).toHaveFocus();
  expect(screen.queryByText("for good?")).toBeNull();
  expect(onDelete).not.toHaveBeenCalled();
});

it("can't be opened while disabled", () => {
  setup(true);
  expect(screen.getByRole("button", { name: "delete brew" })).toBeDisabled();
});
