import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SnoozeMenu } from "../review/menus/snooze-menu";
import { renderWithData } from "../shared/test-utils";
import { AppShell } from "./app-shell";

/**
 * The shell places floating content opened on the page inside `main`, so
 * it sits in a landmark (axe rule `region`, Phase 6).
 */
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(""),
  usePathname: () => "/cost-guardian",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

// jsdom has no media queries; the shell asks whether the window is wide.
beforeAll(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});
afterAll(() => vi.unstubAllGlobals());

describe("the app shell", () => {
  it("renders a page-level menu inside main, and Escape returns focus to its trigger", async () => {
    const user = userEvent.setup();
    renderWithData(
      <AppShell>
        <SnoozeMenu insightId="ins_19c" onError={vi.fn()} />
      </AppShell>,
    );
    const trigger = screen.getByRole("button", { name: "Snooze" });
    await user.click(trigger);
    const menu = await screen.findByRole("menu");
    expect(screen.getByRole("main")).toContainElement(menu);
    expect(within(menu).getAllByRole("menuitem").length).toBeGreaterThan(0);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveFocus();
  });
});
