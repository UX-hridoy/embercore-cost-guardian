import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { createTestApi } from "@/api/mock/testing";

import { renderWithData } from "../shared/test-utils";
import { DashboardContent } from "./dashboard-content";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("scenario=monday-morning"),
  usePathname: () => "/cost-guardian",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

describe("Dashboard, Monday morning (01.1)", () => {
  it("shows the headings, the figures and the findings", async () => {
    renderWithData(<DashboardContent />);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Idle Watchdog" }),
    ).toBeInTheDocument();
    for (const name of ["Overview", "Spend Guardrails", "Guardian findings"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
    expect(
      screen.getByRole("heading", { level: 3, name: "3 H100s look idle" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Budget runs out Wednesday afternoon" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Wasted right now · 3 idle GPUs")).toBeInTheDocument();
    expect(screen.getByText("Budget used · 82%")).toBeInTheDocument();
    expect(screen.getByText("Burn rate · 9 of 12 GPUs working")).toBeInTheDocument();

    expect(screen.getByRole("img", { name: /GPU use of training-cluster-2/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Daily spend of llm-research/ })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Clusters" })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "What is driving spend" })).toBeInTheDocument();
  });

  it("opens a review through a real link that keeps the scenario", async () => {
    renderWithData(<DashboardContent />);
    const review = await screen.findByRole("link", { name: "Review & fix" });
    expect(review).toHaveAttribute("href", "?scenario=monday-morning&finding=ins_19c");
    expect(screen.getByRole("link", { name: "Review pause rule" })).toHaveAttribute(
      "href",
      "?scenario=monday-morning&finding=ins_20a",
    );
  });

  it("filters the findings by tab and pages through them", async () => {
    const user = userEvent.setup();
    renderWithData(<DashboardContent />);
    const table = await screen.findByRole("table", { name: "Guardian findings: All findings" });
    expect(within(table).getAllByRole("row")).toHaveLength(11); // the header and 10 rows
    expect(screen.getByText("10 of 17 findings")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByText("7 of 17 findings")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Needs you · 2" }));
    const needsYou = screen.getByRole("table", { name: "Guardian findings: Needs you" });
    expect(within(needsYou).getAllByRole("link", { name: /^Review:/ })).toHaveLength(2);
    expect(screen.getByRole("tab", { name: "Done · 14" })).toBeInTheDocument();
  });
});

describe("Dashboard, loading (01.3)", () => {
  it("shows skeletons and announces the loading once, then the figures", async () => {
    renderWithData(<DashboardContent />, "loading-slow");
    expect(screen.getByRole("status")).toHaveTextContent("Loading Cost Guardian");
    expect(screen.getByRole("heading", { level: 2, name: "Overview" })).toBeInTheDocument();
    expect(screen.queryByText("$214.20")).not.toBeInTheDocument();
    expect(await screen.findAllByText("$214.20")).not.toHaveLength(0);
  });

  it("stays on the skeletons while a read is on its way", () => {
    const test = createTestApi("loading-slow");
    test.api.getBudget = () => new Promise(() => {});
    renderWithData(<DashboardContent />, "loading-slow", test);
    expect(screen.getByRole("status")).toHaveTextContent("Loading Cost Guardian");
  });
});

describe("Dashboard, load error (01.7)", () => {
  it("shows the error with no figures, and Try again refetches", async () => {
    const user = userEvent.setup();
    const { test } = renderWithData(<DashboardContent />, "load-error");
    const alert = await screen.findByRole("alert", {}, { timeout: 3000 });
    expect(
      within(alert).getByRole("heading", { name: "Couldn’t load Cost Guardian" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();

    const spy = vi.spyOn(test.api, "getBudget");
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(spy).toHaveBeenCalled());
  });
});
