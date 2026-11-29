import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { createTestApi } from "@/api/mock/testing";

import { renderWithData } from "../shared/test-utils";
import { Notifications } from "./notifications";
import { notificationEvents, unreadCount } from "./notifications-model";

/** The bell's Notifications popover (board 06.1). */
const HOUR = 3_600_000;

describe("which rows are notifications", () => {
  it("keeps the last day's rows by Guardian and people, newest first", async () => {
    const { api, clock } = createTestApi();
    const events = notificationEvents(await api.getActivity({ limit: 50 }), clock.now());
    expect(events.map((event) => event.message)).toEqual([
      "Maya dismissed: actually busy",
      "Forecast: budget runs out Wednesday afternoon",
      "Proposed stopping 3 idle H100s",
      "Noticed training-cluster-2 went quiet",
    ]);
    expect(unreadCount(events, null)).toBe(4);
    expect(unreadCount(events, Date.parse("2025-11-23T12:00:00Z"))).toBe(2);
    expect(notificationEvents(events, clock.now() + 2 * 24 * HOUR)).toEqual([]);
  });
});

describe("the popover", () => {
  it("opens from the bell with the latest three, Mark all read and a link to Activity", async () => {
    const user = userEvent.setup();
    renderWithData(<Notifications />);
    const bell = await screen.findByRole("button", { name: "Notifications, 4 unread" });
    await user.click(bell);
    const popover = await screen.findByRole("dialog", { name: "Notifications" });
    const items = within(popover).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("07:40");
    expect(items[1]).toHaveTextContent("Sun");
    expect(within(popover).getByRole("link", { name: "View all activity" })).toHaveAttribute(
      "href",
      "/activity",
    );
    await user.click(within(popover).getByRole("button", { name: "Mark all read" }));
    expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();
    expect(within(popover).getByRole("button", { name: "Mark all read" })).toBeDisabled();
  });
});
