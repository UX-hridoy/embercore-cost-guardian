import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithData } from "../shared/test-utils";
import { DashboardContent } from "./dashboard-content";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(""),
  usePathname: () => "/cost-guardian",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

describe("Dashboard, first use (01.2)", () => {
  it("shows Guardian getting started, no budget and no findings", async () => {
    renderWithData(<DashboardContent />, "first-use");
    expect(
      await screen.findByRole("heading", { level: 3, name: "Guardian is getting started" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Measurements so far" })).toHaveAttribute(
      "aria-valuetext",
      "30 min of 2 hours measured",
    );
    expect(screen.getByRole("heading", { level: 3, name: "No budget yet" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "No findings yet" })).toBeInTheDocument();
  });
});

describe("Dashboard, all clear (01.4)", () => {
  it("says all clear and on track, and Needs you is empty", async () => {
    const user = userEvent.setup();
    renderWithData(<DashboardContent />, "all-clear");
    expect(await screen.findByRole("heading", { level: 3, name: "All clear" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "On track for November" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Needs you · 0" }));
    expect(screen.getByRole("heading", { name: "Nothing needs you" })).toBeInTheDocument();
  });
});

describe("Dashboard, stale data (01.5)", () => {
  it("shows the banner and disables every Review, pointing at the reason", async () => {
    renderWithData(<DashboardContent />, "stale-data");
    const banner = await screen.findByText(
      "Data is 12 minutes old. Guardian won’t act until it is fresh.",
    );
    const bannerBox = banner.closest("[data-slot=page-banner]");
    expect(bannerBox).not.toBeNull();
    const reviewFix = screen.getByRole("button", { name: "Review & fix" });
    expect(reviewFix).toBeDisabled();
    expect(reviewFix).toHaveAttribute("aria-describedby", bannerBox?.id);
    expect(screen.getByRole("button", { name: "Review pause rule" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Review: 3 H100s look idle" })).toBeDisabled();
    expect(screen.queryByRole("link", { name: "Review & fix" })).not.toBeInTheDocument();
    expect(screen.getByText("Waiting for fresh data.")).toBeInTheDocument();
  });
});

describe("Dashboard, paused (01.6)", () => {
  it("resumes Guardian from the banner and the banner goes", async () => {
    const user = userEvent.setup();
    const { test } = renderWithData(<DashboardContent />, "paused");
    expect(
      await screen.findByText("Paused by Sam at 07:14. No new findings until you resume."),
    ).toBeInTheDocument();
    const spy = vi.spyOn(test.api, "updateGuardianSettings");
    await user.click(screen.getByRole("button", { name: "Resume" }));
    expect(spy).toHaveBeenCalledWith({ paused: false });
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Resume" })).not.toBeInTheDocument(),
    );
    // The focused button went with the banner: focus lands on the Overview heading, not the page.
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 2, name: "Overview" })).toHaveFocus(),
    );
  });
});

describe("Dashboard, spend card states (01.10)", () => {
  it("over budget: red overrun and Review & pause", async () => {
    renderWithData(<DashboardContent />, "over-budget");
    expect(
      await screen.findByRole("heading", { level: 3, name: "Over budget by $12.40" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Review & pause" })).toBeInTheDocument();
    expect(screen.getByText("Nothing was stopped.")).toBeInTheDocument();
  });

  it("Monday: the idle fix moves the forecast to Thursday (C12)", async () => {
    renderWithData(<DashboardContent />);
    expect(
      await screen.findByText(
        "At the current $31.20 an hour. Stopping the idle cluster moves this to Thursday.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Idle fix moves this to Thu.")).toBeInTheDocument();
    const spend = screen.getByRole("table", { name: "What is driving spend" });
    expect(within(spend).getByText("Started Thursday · pause target")).toBeInTheDocument();
  });
});
