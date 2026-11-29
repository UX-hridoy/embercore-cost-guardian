import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithData } from "../../shared/test-utils";
import { SnoozeMenu } from "./snooze-menu";

/** The Snooze menu of board 06.1: each choice shows when it ends, and calls `snoozeInsight`. */
describe("Snooze menu", () => {
  it("snoozes until the exact end of the chosen option", async () => {
    const user = userEvent.setup();
    const snoozed = vi.fn();
    const { test } = renderWithData(
      <SnoozeMenu insightId="ins_19c" onSnoozed={snoozed} onError={vi.fn()} />,
    );
    const snooze = vi.spyOn(test.api, "snoozeInsight");
    await user.click(screen.getByRole("button", { name: "Snooze" }));
    expect(screen.getByRole("group", { name: "Hide until" })).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Tomorrow morning Tue 08:00" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "In 1 week Mon 1 Dec" })).toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "In 1 hour 09:04" }));
    expect(snooze).toHaveBeenCalledWith("ins_19c", "2025-11-24T09:04:00.000Z");
    await waitFor(() => expect(snoozed).toHaveBeenCalled());
    const { insight } = await test.api.getInsight("ins_19c");
    expect(insight.status).toBe("snoozed");
  });

  it("says why when the snooze is refused", async () => {
    const user = userEvent.setup();
    const failed = vi.fn();
    const { test } = renderWithData(<SnoozeMenu insightId="ins_19c" onError={failed} />);
    await test.api.dismissInsight("ins_19c", "not-now");
    await user.click(screen.getByRole("button", { name: "Snooze" }));
    await user.click(screen.getByRole("menuitem", { name: "In 1 hour 09:04" }));
    await waitFor(() =>
      expect(failed).toHaveBeenCalledWith("Only an open finding can be snoozed."),
    );
  });
});
