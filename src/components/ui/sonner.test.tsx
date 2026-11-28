import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { toast, Toaster } from "./sonner";

afterEach(() => {
  act(() => {
    toast.dismiss();
  });
});

describe("Toaster", () => {
  it("renders a polite live region, so toasts never interrupt a screen reader", () => {
    render(<Toaster />);

    const region = screen.getByRole("region", { name: /Notifications/ });
    expect(region).toHaveAttribute("aria-live", "polite");
  });

  it("shows a toast with its title and description", async () => {
    render(<Toaster />);

    act(() => {
      toast("Guardrails saved", { description: "The monthly limit is now $14,000." });
    });

    const item = await screen.findByRole("listitem");
    expect(within(item).getByText("Guardrails saved")).toBeInTheDocument();
    expect(within(item).getByText("The monthly limit is now $14,000.")).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: /Notifications/ })).getByRole("list"),
    ).toContainElement(item);
  });

  it("uses our surface, not Sonner's own look, in the bottom right", async () => {
    render(<Toaster />);

    act(() => {
      toast("Link copied");
    });

    const item = await screen.findByRole("listitem");
    expect(item).toHaveAttribute("data-styled", "false");
    expect(item).toHaveClass("bg-secondary", "border-primary-border", "rounded-lg");
    expect(item).toHaveAttribute("data-y-position", "bottom");
    expect(item).toHaveAttribute("data-x-position", "right");
    expect(screen.getByRole("list")).toHaveAttribute("data-sonner-theme", "dark");
  });

  it("has an action button that is reached with Tab and runs with Enter", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    render(<Toaster />);

    act(() => {
      toast("3 H100s stopped", { action: { label: "Undo", onClick: onUndo } });
    });

    const undo = await screen.findByRole("button", { name: "Undo" });
    await user.tab();
    await user.tab();
    expect(undo).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(onUndo).toHaveBeenCalledOnce();
  });

  it("runs the action when its button is clicked", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    render(<Toaster />);

    act(() => {
      toast("3 H100s stopped", { action: { label: "Undo", onClick: onUndo } });
    });

    await user.click(await screen.findByRole("button", { name: "Undo" }));

    expect(onUndo).toHaveBeenCalledOnce();
  });

  it("draws status icons from our icon set, hidden from screen readers", async () => {
    render(<Toaster />);

    act(() => {
      toast.success("3 H100s stopped");
    });

    const item = await screen.findByRole("listitem");
    const icon = item.querySelector("svg");
    expect(icon).toHaveClass("lucide", "text-status-success");
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("removes a toast when it is dismissed", async () => {
    render(<Toaster />);

    let id: string | number = "";
    act(() => {
      id = toast("Link copied");
    });
    expect(await screen.findByText("Link copied")).toBeInTheDocument();

    act(() => {
      toast.dismiss(id);
    });

    await vi.waitFor(() => {
      expect(screen.queryByText("Link copied")).not.toBeInTheDocument();
    });
  });
});
