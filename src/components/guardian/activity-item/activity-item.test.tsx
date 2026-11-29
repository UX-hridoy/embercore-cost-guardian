import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ActivityItem, ActivityList } from "./activity-item";

function slot(item: HTMLElement, name: string): HTMLElement {
  const element = item.querySelector<HTMLElement>(`[data-slot=${name}]`);
  if (!element) throw new Error(`The entry has no ${name}`);
  return element;
}

function renderItem(props: Partial<Parameters<typeof ActivityItem>[0]> = {}) {
  render(
    <ActivityList>
      <ActivityItem
        actor="guardian"
        time="08:14"
        dateTime="2026-11-24T08:14:00Z"
        message="Stopped 3 H100s in training-cluster-2"
        {...(props as object)}
      />
    </ActivityList>,
  );
  return screen.getByRole("listitem");
}

describe("ActivityList", () => {
  it("is an ordered list whose items are the entries, in the order given", () => {
    const { container } = render(
      <ActivityList>
        <ActivityItem
          actor="system"
          time="08:15"
          dateTime="2026-11-24T08:15:00Z"
          message="Billing stopped for training-cluster-2"
        />
        <ActivityItem
          actor="guardian"
          time="08:14"
          dateTime="2026-11-24T08:14:00Z"
          message="Stopped 3 H100s in training-cluster-2"
        />
      </ActivityList>,
    );

    const list = screen.getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(list).toHaveAttribute("role", "list");
    expect(Array.from(container.querySelectorAll("ol > *")).map((item) => item.tagName)).toEqual([
      "LI",
      "LI",
    ]);
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => slot(item, "activity-time").textContent),
    ).toEqual(["08:15", "08:14"]);
  });
});

describe("ActivityList bleed", () => {
  it("sets the bleed to nothing by default", () => {
    render(<ActivityList />);

    expect(screen.getByRole("list").style.getPropertyValue("--activity-row-bleed")).toBe(
      "calc(var(--spacing) * 0)",
    );
  });

  it("sets the bleed from the spacing scale", () => {
    render(<ActivityList bleed={6} />);

    expect(screen.getByRole("list").style.getPropertyValue("--activity-row-bleed")).toBe(
      "calc(var(--spacing) * 6)",
    );
  });

  it("keeps other inline styles it is given", () => {
    render(<ActivityList bleed={4} style={{ maxHeight: "10rem" }} />);

    const list = screen.getByRole("list");
    expect(list.style.maxHeight).toBe("10rem");
    expect(list.style.getPropertyValue("--activity-row-bleed")).toBe("calc(var(--spacing) * 4)");
  });
});

describe("ActivityItem", () => {
  it("puts the time in a time element with its machine-readable date", () => {
    const item = renderItem();

    const time = slot(item, "activity-time");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveTextContent("08:14");
    expect(time).toHaveAttribute("datetime", "2026-11-24T08:14:00Z");
  });

  it("renders the message, the second line and the amount", () => {
    const item = renderItem({ meta: "GPUs held for undo until 08:25", amount: "−$8.97/hr" });

    expect(slot(item, "activity-message")).toHaveTextContent(
      "Stopped 3 H100s in training-cluster-2",
    );
    expect(slot(item, "activity-meta")).toHaveTextContent("GPUs held for undo until 08:25");
    expect(slot(item, "activity-amount")).toHaveTextContent("−$8.97/hr");
    expect(slot(item, "activity-amount")).toHaveClass("whitespace-nowrap");
  });

  it("leaves out the second line and the amount when they are not given", () => {
    const item = renderItem();

    expect(item.querySelector("[data-slot=activity-meta]")).toBeNull();
    expect(item.querySelector("[data-slot=activity-amount]")).toBeNull();
  });

  it.each([
    ["guardian", "lucide-shield-check", "text-data-primary", "Guardian"],
    ["system", "lucide-server", "text-muted-foreground", "System"],
  ] as const)(
    "draws %s with its icon and names it for screen readers",
    (actor, icon, color, name) => {
      const item = renderItem({ actor });

      expect(item).toHaveAttribute("data-actor", actor);
      expect(slot(item, "activity-badge").querySelector("svg")).toHaveClass(icon, color);
      expect(slot(item, "activity-message")).toHaveTextContent(
        `${name}: Stopped 3 H100s in training-cluster-2`,
      );
      expect(within(slot(item, "activity-message")).getByText(`${name}:`)).toHaveClass("sr-only");
    },
  );

  it("draws a person with initials instead of an icon", () => {
    const item = renderItem({
      actor: "person",
      initials: "SM",
      message: "Sam approved: snapshot & stop",
    });

    expect(slot(item, "activity-badge")).toHaveTextContent("SM");
    expect(slot(item, "activity-badge").querySelector("svg")).toBeNull();
    expect(slot(item, "activity-message")).toHaveTextContent(/^Sam approved: snapshot & stop$/);
  });

  it("reads a person's name ahead of a message that does not name them", () => {
    const item = renderItem({
      actor: "person",
      initials: "MY",
      actorName: "Maya Young",
      message: "Dismissed: actually busy",
    });

    expect(slot(item, "activity-message")).toHaveTextContent(
      "Maya Young: Dismissed: actually busy",
    );
  });

  it("hides the badge and the joining line from screen readers", () => {
    const item = renderItem();

    expect(slot(item, "activity-rail")).toHaveAttribute("aria-hidden", "true");
    expect(slot(item, "activity-rail")).toContainElement(slot(item, "activity-badge"));
    expect(slot(item, "activity-rail")).toContainElement(slot(item, "activity-connector"));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("hides the joining line on the last entry of the list by its position", () => {
    const item = renderItem();

    expect(item).toHaveClass("group/activity");
    expect(slot(item, "activity-connector")).toHaveClass("group-last/activity:hidden");
  });

  it("passes a class to the list item", () => {
    const item = renderItem({ className: "mt-2" });

    expect(item).toHaveClass("mt-2");
  });
});

describe("ActivityItem with href", () => {
  function renderLinkedDay() {
    render(
      <ActivityList>
        <ActivityItem
          actor="guardian"
          time="08:14"
          dateTime="2026-11-24T08:14:00Z"
          message="Stopped 3 H100s in training-cluster-2"
          meta="GPUs held for undo until 08:25"
          amount="−$8.97/hr"
          href="/cost-guardian?finding=f-1"
        />
        <ActivityItem
          actor="person"
          initials="SM"
          time="08:11"
          dateTime="2026-11-24T08:11:00Z"
          message="Sam approved: snapshot & stop"
          href="/cost-guardian?finding=f-2"
        />
      </ActivityList>,
    );
    const items = screen.getAllByRole("listitem");
    const first = items[0];
    if (!first) throw new Error("The list has no entries");
    return { items, first };
  }

  it("turns the message into a link named by who acted and what happened", () => {
    renderLinkedDay();

    const link = screen.getByRole("link", {
      name: "Guardian: Stopped 3 H100s in training-cluster-2",
    });
    expect(link).toHaveAttribute("href", "/cost-guardian?finding=f-1");
    expect(link).toHaveAttribute("data-slot", "activity-link");
    expect(screen.getByRole("link", { name: "Sam approved: snapshot & stop" })).toHaveAttribute(
      "href",
      "/cost-guardian?finding=f-2",
    );
  });

  it("stretches the link's click area over the entry, reaching out by the bleed", () => {
    const { first: item } = renderLinkedDay();

    expect(item).toHaveClass("relative", "isolate");
    expect(within(item).getByRole("link")).toHaveClass(
      "after:absolute",
      "after:inset-y-0",
      "after:-inset-x-(--activity-row-bleed)",
    );
  });

  it("draws the hover fill and focus ring behind the text, on the same bleed", () => {
    const { first: item } = renderLinkedDay();

    expect(within(item).getByRole("link")).toHaveClass(
      "before:absolute",
      "before:-inset-x-(--activity-row-bleed)",
      "before:-z-1",
      "group-hover/activity:before:bg-muted",
      "focus-visible:before:bg-muted",
      "focus-visible:before:inset-ring-2",
      "focus-visible:before:inset-ring-ring",
    );
  });

  it("keeps the time, the second line and the amount as plain text outside the link", () => {
    const { first: item } = renderLinkedDay();
    const link = within(item).getByRole("link");

    for (const name of ["activity-time", "activity-meta", "activity-amount"]) {
      expect(link).not.toContainElement(slot(item, name));
    }
    expect(slot(item, "activity-amount")).toHaveTextContent("−$8.97/hr");
  });

  it("has one Tab stop per entry, in list order", async () => {
    const user = userEvent.setup();
    renderLinkedDay();
    const [first, second] = screen.getAllByRole("link");

    await user.tab();
    expect(first).toHaveFocus();
    await user.tab();
    expect(second).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it("puts no interactive element inside another", () => {
    const { items } = renderLinkedDay();

    for (const item of items) {
      const interactive = item.querySelectorAll("a, button, input, select, textarea, [tabindex]");
      expect(interactive).toHaveLength(1);
      expect(
        interactive[0]?.querySelector("a, button, input, select, textarea, [tabindex]"),
      ).toBeNull();
    }
  });

  it("renders no link and no hover look without href", () => {
    const item = renderItem();

    expect(within(item).queryByRole("link")).not.toBeInTheDocument();
    expect(item).not.toHaveClass("relative");
    expect(item).not.toHaveClass("isolate");
  });
});
