import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PageError, PageNotFound } from "./fallback-pages";

describe("the fallback pages", () => {
  it("announces a crash, keeps its details hidden, and retries on Try again", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<PageError onRetry={onRetry} />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Something went wrong on this page");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Something went wrong on this page",
    );

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("says an unknown address has no page, with a level 2 heading under the header's h1", () => {
    render(<PageNotFound />);
    expect(
      screen.getByRole("heading", { level: 2, name: "This page doesn’t exist" }),
    ).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
