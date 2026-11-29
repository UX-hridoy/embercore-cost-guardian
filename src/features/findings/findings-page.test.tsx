import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithData } from "../shared/test-utils";
import { FindingsContent } from "./findings-content";

const navigation = vi.hoisted(() => ({ search: "", push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.search),
  usePathname: () => "/cost-guardian/findings",
  useRouter: () => ({ replace: vi.fn(), push: navigation.push }),
}));

beforeEach(() => {
  navigation.push.mockClear();
});

describe("Findings page, Watching (01.8)", () => {
  it("opens the tab named in the address, with Why and Guardian will", async () => {
    navigation.search = "scenario=blocked-findings&tab=watching";
    renderWithData(<FindingsContent />, "blocked-findings");
    const table = await screen.findByRole("table", { name: "Guardian findings: Watching" });
    expect(screen.getByRole("tab", { name: "Watching · 5", selected: true })).toBeInTheDocument();
    expect(
      screen.getByText("Quiet resources Guardian is watching but will not touch, and why."),
    ).toBeInTheDocument();
    for (const heading of ["Why", "Guardian will"]) {
      expect(within(table).getByRole("columnheader", { name: heading })).toBeInTheDocument();
    }
    expect(within(table).getByText("Check again at 09:00")).toBeInTheDocument();
    expect(within(table).getByText("Never act")).toBeInTheDocument();
    expect(screen.getByText("5 of 5 findings")).toBeInTheDocument();
  });

  it("writes a new tab into the address, keeping the scenario", async () => {
    const user = userEvent.setup();
    navigation.search = "scenario=blocked-findings&tab=watching";
    renderWithData(<FindingsContent />, "blocked-findings");
    await user.click(await screen.findByRole("tab", { name: "Done · 14" }));
    expect(navigation.push).toHaveBeenCalledWith("?scenario=blocked-findings&tab=done", {
      scroll: false,
    });
  });
});

describe("Findings page, Done (01.9)", () => {
  it("shows outcomes and results, telling automatic stops from approved ones", async () => {
    navigation.search = "tab=done";
    renderWithData(<FindingsContent />);
    const table = await screen.findByRole("table", { name: "Guardian findings: Done" });
    expect(await within(table).findAllByText("Automatic")).not.toHaveLength(0);
    expect(within(table).getAllByText("Stopped")).not.toHaveLength(0);
    expect(screen.getByText("10 of 14 findings")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });
});

describe("Findings page, load error", () => {
  it("shows the error with Try again and no rows", async () => {
    navigation.search = "";
    renderWithData(<FindingsContent />, "load-error");
    const alert = await screen.findByRole("alert", {}, { timeout: 3000 });
    expect(within(alert).getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
