import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

function Example({ onValueChange }: { onValueChange?: (value: string) => void }) {
  return (
    <Tabs defaultValue="all" onValueChange={onValueChange}>
      <TabsList aria-label="Filter findings">
        <TabsTrigger value="all">All findings</TabsTrigger>
        <TabsTrigger value="needs-you">Needs you · 2</TabsTrigger>
        <TabsTrigger value="watching" disabled>
          Watching · 0
        </TabsTrigger>
        <TabsTrigger value="done">Done · 14</TabsTrigger>
      </TabsList>
      <TabsContent value="all">All panel</TabsContent>
      <TabsContent value="needs-you">Needs you panel</TabsContent>
      <TabsContent value="watching">Watching panel</TabsContent>
      <TabsContent value="done">Done panel</TabsContent>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("renders a named tab list with one tab per trigger", () => {
    render(<Example />);

    expect(screen.getByRole("tablist", { name: "Filter findings" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(4);
  });

  it("keeps the count in the tab's accessible name", () => {
    render(<Example />);

    expect(screen.getByRole("tab", { name: "Needs you · 2" })).toBeInTheDocument();
  });

  it("opens the default tab and shows only its panel", () => {
    render(<Example />);

    expect(screen.getByRole("tab", { name: "All findings" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tabpanel")).toHaveTextContent("All panel");
    expect(screen.queryByText("Needs you panel")).not.toBeInTheDocument();
  });

  it("links the open tab and its panel for screen readers", () => {
    render(<Example />);

    const tab = screen.getByRole("tab", { name: "All findings" });
    const panel = screen.getByRole("tabpanel");
    expect(tab).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toHaveAttribute("aria-labelledby", tab.id);
  });

  it("opens a tab when it is clicked and reports the change", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);

    await user.click(screen.getByRole("tab", { name: "Needs you · 2" }));

    expect(screen.getByRole("tab", { name: "Needs you · 2" })).toHaveAttribute(
      "data-state",
      "active",
    );
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Needs you panel");
    expect(onValueChange).toHaveBeenCalledWith("needs-you");
  });

  it("moves between tabs with the arrow keys, skipping a disabled tab", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    expect(screen.getByRole("tab", { name: "All findings" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Needs you · 2" })).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Needs you panel");

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Done · 14" })).toHaveFocus();

    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "All findings" })).toHaveFocus();

    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Done · 14" })).toHaveFocus();
  });

  it("does not open a disabled tab", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);

    const disabled = screen.getByRole("tab", { name: "Watching · 0" });
    await user.click(disabled);

    expect(disabled).toBeDisabled();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("All panel");
  });

  it("lets the keyboard reach the open panel after the tabs", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    await user.tab();

    expect(screen.getByRole("tabpanel")).toHaveFocus();
  });
});
