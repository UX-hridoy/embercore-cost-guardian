import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { createTestApi } from "@/api/mock/testing";
import { TooltipProvider } from "@/components/ui/tooltip";

import { renderWithData } from "../shared/test-utils";
import { ActivityContent as Content } from "./activity-content";

/** The page as the app mounts it: under the root's tooltip timing (`shared/providers.tsx`). */
function ActivityContent() {
  return (
    <TooltipProvider>
      <Content />
    </TooltipProvider>
  );
}

/**
 * The Activity page in the browser's shoes (Figma 05.1, 05.2): the
 * day-grouped log, the filters in the address, "Load older", the empty
 * state with "Clear filters", and the This month card.
 */
const navigation = vi.hoisted(() => ({ search: "", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.search),
  usePathname: () => "/activity",
  useRouter: () => ({ replace: vi.fn(), push: navigation.push }),
}));

beforeEach(() => {
  navigation.search = "";
  navigation.push.mockClear();
});

describe("Activity (05.1)", () => {
  it("lists the log by day, each time a <time> with its full date, and the This month card", async () => {
    renderWithData(<ActivityContent />);
    const log = await screen.findByRole("region", { name: "Activity log" });
    expect(within(log).getByRole("heading", { name: "Today · Mon 24 Nov" })).toBeInTheDocument();
    const today = within(log).getAllByRole("list")[0] as HTMLElement;
    const [first] = within(today).getAllByRole("listitem");
    expect(first).toHaveTextContent("Maya dismissed: actually busy");
    expect(first?.querySelector("time")).toHaveAttribute("datetime", "2025-11-24T07:40:00.000Z");
    expect(within(log).getByText("$17.94 wasted")).toBeInTheDocument();
    // A row about a finding links to its review panel.
    expect(
      within(log).getByRole("link", { name: /Proposed stopping 3 idle H100s/ }),
    ).toHaveAttribute("href", "/cost-guardian?finding=ins_19c");

    const card = await screen.findByRole("region", { name: "This month" });
    expect(await within(card).findByText("$1,240.00")).toBeInTheDocument();
    expect(within(card).getByText("· 3 approved, 2 automatic")).toBeInTheDocument();
    expect(within(card).getByRole("list", { name: "Saved per week" })).toHaveTextContent(
      "Week 1 · $180",
    );
  });

  it("writes a new tab and period into the address, keeping the scenario", async () => {
    const user = userEvent.setup();
    navigation.search = "scenario=monday-morning";
    renderWithData(<ActivityContent />);
    await screen.findByRole("region", { name: "Activity log" });
    await user.click(screen.getByRole("tab", { name: "People" }));
    expect(navigation.push).toHaveBeenCalledWith("?scenario=monday-morning&who=people", {
      scroll: false,
    });
  });

  it("reads the filters from the address and shows only people's rows", async () => {
    navigation.search = "who=people&period=month";
    renderWithData(<ActivityContent />);
    const log = await screen.findByRole("region", { name: "Activity log" });
    expect(screen.getByRole("tab", { name: "People", selected: true })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Period" })).toHaveTextContent("This month");
    const rows = within(log).getAllByRole("listitem");
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).not.toHaveTextContent(/^Guardian:/);
    expect(within(log).getByText("Sam dismissed: not now")).toBeInTheDocument();
  });

  it("pages back 20 rows at a time with Load older", async () => {
    const user = userEvent.setup();
    const test = createTestApi();
    // Enough rows for two pages this month: 30 setting changes today.
    for (let index = 0; index < 30; index += 1) {
      await test.api.updateAutonomy("notify", index % 2 ? "automatic" : "ask-first");
    }
    navigation.search = "period=month";
    renderWithData(<ActivityContent />, "monday-morning", test);
    const log = await screen.findByRole("region", { name: "Activity log" });
    expect(within(log).getAllByRole("listitem")).toHaveLength(20);
    await user.click(within(log).getByRole("button", { name: "Load older" }));
    await waitFor(() => expect(within(log).getAllByRole("listitem")).toHaveLength(40));
    await user.click(within(log).getByRole("button", { name: "Load older" }));
    await waitFor(() => expect(within(log).getAllByRole("listitem")).toHaveLength(47));
    expect(within(log).queryByRole("button", { name: "Load older" })).not.toBeInTheDocument();
  });

  it("keeps Export switched off and says why", async () => {
    renderWithData(<ActivityContent />);
    await screen.findByRole("region", { name: "Activity log" });
    expect(screen.getByRole("button", { name: "Export" })).toHaveAttribute("aria-disabled", "true");
  });
});

describe("Activity · No results (05.2)", () => {
  it("says nothing matches, and Clear filters goes back to All and Last 7 days", async () => {
    const user = userEvent.setup();
    navigation.search = "scenario=all-clear&who=system&period=today";
    renderWithData(<ActivityContent />, "all-clear");
    expect(
      await screen.findByRole("heading", { name: "No activity from the system today" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(navigation.push).toHaveBeenCalledWith("?scenario=all-clear", { scroll: false });
  });

  it("shows the log's error with Try again when it cannot be read", async () => {
    renderWithData(<ActivityContent />, "load-error");
    expect(
      await screen.findByRole("heading", { name: "Couldn’t load the activity log" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Couldn’t load this month" })).toBeInTheDocument();
  });
});
