import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { MetaChip } from "./meta-chip";

const LONG_EMAIL = "maya.fernandez-oyelaran@research.acme-labs.ai";

/**
 * jsdom lays nothing out, so every element measures 0 wide and no label is
 * ever "cut off". This makes each label report a content width of 300px in
 * a 120px box, as a long label in a narrow card would.
 */
function pretendLabelsAreCutOff() {
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(120);
}

describe("MetaChip", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders its label", () => {
    render(<MetaChip kind="region" label="us-east" />);

    expect(screen.getByText("us-east")).toBeInTheDocument();
  });

  it.each([
    ["region", "lucide-map-pin"],
    ["capacity", "lucide-zap"],
    ["project", "lucide-folder"],
    ["date", "lucide-calendar"],
    ["time", "lucide-clock"],
    ["gpu", "lucide-cpu"],
  ] as const)("draws the %s kind with its icon, hidden from screen readers", (kind, iconClass) => {
    const { container } = render(<MetaChip kind={kind} label="Label" />);

    const icon = container.querySelector("svg");
    expect(container.querySelector("[data-slot=meta-chip]")).toHaveAttribute("data-kind", kind);
    expect(icon).toHaveClass(iconClass);
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("draws an owner with an initial instead of an icon", () => {
    const { container } = render(<MetaChip kind="owner" label="maya@acme.ai" initial="M" />);

    const avatar = container.querySelector("[data-slot=meta-chip-avatar]");
    expect(avatar).toHaveTextContent("M");
    expect(avatar).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("is plain text when the label fits: no Tab stop and no tooltip", async () => {
    const user = userEvent.setup();
    render(<MetaChip kind="region" label="us-east" />);

    expect(screen.getByText("us-east")).not.toHaveAttribute("tabindex");

    await user.hover(screen.getByText("us-east"));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows the full label in a tooltip on hover when it is cut off", async () => {
    pretendLabelsAreCutOff();
    const user = userEvent.setup();
    render(<MetaChip kind="owner" label={LONG_EMAIL} initial="M" />);

    await user.hover(screen.getByText(LONG_EMAIL));

    expect(await screen.findByRole("tooltip")).toHaveTextContent(LONG_EMAIL);
  });

  it("can be reached with Tab when cut off, and closes on Escape", async () => {
    pretendLabelsAreCutOff();
    const user = userEvent.setup();
    render(<MetaChip kind="owner" label={LONG_EMAIL} initial="M" />);

    await user.tab();
    expect(screen.getByText(LONG_EMAIL, { selector: "[data-slot=meta-chip-label]" })).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("lets a caller add a class name", () => {
    const { container } = render(<MetaChip kind="region" label="us-east" className="ml-2" />);

    expect(container.querySelector("[data-slot=meta-chip]")).toHaveClass("ml-2");
  });
});
