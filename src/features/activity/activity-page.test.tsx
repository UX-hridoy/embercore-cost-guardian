import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ApiError, type ActivityEvent } from "@/api";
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
const toasts = vi.hoisted(() => ({ show: vi.fn(), error: vi.fn() }));
vi.mock("@/components/guardian/toast/toast", () => ({ showToast: toasts.show }));
vi.mock("@/components/ui/sonner", () => ({ toast: { error: toasts.error } }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.search),
  usePathname: () => "/activity",
  useRouter: () => ({ replace: vi.fn(), push: navigation.push }),
}));

beforeEach(() => {
  navigation.search = "";
  navigation.push.mockClear();
  toasts.show.mockClear();
  toasts.error.mockClear();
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

describe("Activity · Export (decision 79)", () => {
  /** What the browser was handed to save: the file's name and its text. */
  const downloads: { name: string; blob: Blob }[] = [];
  let lastUrl = "";

  beforeEach(() => {
    downloads.length = 0;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      lastUrl = `blob:test/${downloads.length}`;
      downloads.push({ name: "", blob });
      return lastUrl;
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      const download = downloads.at(-1);
      if (download && this.href === lastUrl) download.name = this.download;
    });
  });

  afterEach(() => vi.restoreAllMocks());

  /** Reads a Blob's text (jsdom's Blob may lack `text()`). */
  const blobText = (blob: Blob) =>
    new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(blob);
    });

  it("downloads every row of the view, not only the loaded page, and reports the count", async () => {
    const user = userEvent.setup();
    const test = createTestApi();
    for (let index = 0; index < 30; index += 1) {
      await test.api.updateAutonomy("notify", index % 2 ? "automatic" : "ask-first");
    }
    navigation.search = "period=month";
    renderWithData(<ActivityContent />, "monday-morning", test);
    const log = await screen.findByRole("region", { name: "Activity log" });
    expect(within(log).getAllByRole("listitem")).toHaveLength(20);

    await user.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() => expect(toasts.show).toHaveBeenCalled());
    expect(toasts.show.mock.calls[0]?.[0]).toEqual({
      title: "Exported 47 activity rows",
      detail: "cost-guardian-activity-all-this-month.csv",
    });
    expect(downloads).toHaveLength(1);
    expect(downloads[0]?.name).toBe("cost-guardian-activity-all-this-month.csv");
    const text = await blobText(downloads[0]!.blob);
    const lines = text.replace(/^\uFEFF/, "").split("\r\n");
    expect(lines[0]).toBe("Date,Time,Actor,Event,Message,Detail,Amount,Link");
    expect(lines.filter(Boolean)).toHaveLength(48);
    await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith(lastUrl));
    expect(toasts.error).not.toHaveBeenCalled();
  });

  it("says 1 row in the singular", async () => {
    const user = userEvent.setup();
    const test = createTestApi();
    const [only] = await test.api.getActivity({ limit: 1 });
    // The log and the export both see a view of exactly one row.
    vi.spyOn(test.api, "getActivity").mockResolvedValue([only as ActivityEvent]);
    renderWithData(<ActivityContent />, "monday-morning", test);
    await screen.findByRole("region", { name: "Activity log" });
    await user.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() => expect(toasts.show).toHaveBeenCalled());
    expect(toasts.show.mock.calls[0]?.[0].title).toBe("Exported 1 activity row");
  });

  it("shows the kit's loading state while the rows are gathered", async () => {
    const user = userEvent.setup();
    const test = createTestApi();
    const read = test.api.getActivity.bind(test.api);
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    vi.spyOn(test.api, "getActivity").mockImplementation(async (filter) => {
      if (filter?.limit === 500) await gate;
      return read(filter);
    });
    renderWithData(<ActivityContent />, "monday-morning", test);
    await screen.findByRole("region", { name: "Activity log" });
    const button = screen.getByRole("button", { name: "Export" });
    expect(button).toBeEnabled();
    expect(button).not.toHaveAttribute("aria-disabled");

    await user.click(button);
    // Busy and off for presses, but still focusable: focus stays on Export.
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Preparing the export");
    // A second press while busy does nothing.
    await user.keyboard("{Enter}");

    release();
    await waitFor(() => expect(button).not.toHaveAttribute("aria-busy"));
    expect(button).not.toHaveAttribute("aria-disabled");
    expect(button).toHaveFocus();
    await waitFor(() => expect(toasts.show).toHaveBeenCalledTimes(1));
    expect(downloads).toHaveLength(1);
  });

  it("is switched off with its reason when the view has no rows", async () => {
    const user = userEvent.setup();
    navigation.search = "scenario=all-clear&who=system&period=today";
    renderWithData(<ActivityContent />, "all-clear");
    await screen.findByRole("heading", { name: "No activity from the system today" });
    const button = screen.getByRole("button", { name: "Export" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    await user.tab();
    while (document.activeElement !== button) await user.tab();
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Nothing to export for this view.",
    );
    await user.click(button);
    expect(downloads).toHaveLength(0);
  });

  it("shows the API's message in an error toast and downloads nothing when reading fails", async () => {
    const user = userEvent.setup();
    const test = createTestApi();
    const read = test.api.getActivity.bind(test.api);
    vi.spyOn(test.api, "getActivity").mockImplementation(async (filter) => {
      if (filter?.limit === 500) throw new ApiError("network");
      return read(filter);
    });
    renderWithData(<ActivityContent />, "monday-morning", test);
    await screen.findByRole("region", { name: "Activity log" });
    await user.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() => expect(toasts.error).toHaveBeenCalled());
    expect(toasts.error).toHaveBeenCalledWith("Couldn’t export the activity", {
      description: "Couldn’t reach Embercore. Check your connection and try again.",
    });
    expect(downloads).toHaveLength(0);
    expect(toasts.show).not.toHaveBeenCalled();
  });
});
